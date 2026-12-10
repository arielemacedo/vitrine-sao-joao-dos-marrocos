import type { Request, Response } from "express";
import {
  BUCKET_PRODUTORES,
  BUCKET_PRODUTOS,
  supabaseAdmin,
  urlPublica,
} from "../config/supabase.js";
import {
  esquemaAtualizarProduto,
  esquemaCriarProduto,
  esquemaFiltroMeusProdutos,
  esquemaId,
  esquemaSituacao,
} from "../dto/esquemas.js";
import {
  CATEGORIA_POR_TIPO,
  type CategoriaProduto,
  type ProdutoComProdutorDbDto,
  type ProdutoDbDto,
  type ProdutoPublicoResponseDto,
  type ProdutoResponseDto,
  type SituacaoProduto,
  type TipoProduto,
} from "../dto/produtoDto.js";
import { erroDoSupabase, erros } from "../utils/erros.js";
import { validar } from "../utils/validacao.js";
import { enviarImagem, removerImagem } from "./imagemService.js";

export interface FiltroProdutos {
  tipo?: TipoProduto;
  categoria?: CategoriaProduto;
  produtorId?: string;
  situacao?: SituacaoProduto;
  /** true = só produtos ativos de produtores autorizados (RN02). */
  somentePublicos?: boolean;
}

const COM_PRODUTOR =
  "*, produtor:produtores!inner(id, nome, foto_path, autorizado, admin)";

/**
 * Lista produtos ordenados por nome, com o produtor junto (uma única consulta).
 */
export async function listarProdutos(
  filtro: FiltroProdutos,
): Promise<ProdutoComProdutorDbDto[]> {
  let consulta = supabaseAdmin.from("produtos").select(COM_PRODUTOR);
  if (filtro.somentePublicos)
    consulta = consulta
      .eq("situacao", "Ativo")
      .eq("produtor.autorizado", true)
      .eq("produtor.admin", false);
  if (filtro.tipo) consulta = consulta.eq("tipo", filtro.tipo);
  if (filtro.categoria) consulta = consulta.eq("categoria", filtro.categoria);
  if (filtro.produtorId)
    consulta = consulta.eq("produtor_id", filtro.produtorId);
  if (filtro.situacao) consulta = consulta.eq("situacao", filtro.situacao);

  if (filtro.somentePublicos) {
    const produtos: ProdutoComProdutorDbDto[] = [];
    const tamanhoPagina = 1000;
    consulta = consulta.order("nome").order("id");
    for (let inicio = 0; ; inicio += tamanhoPagina) {
      const { data, error } = await consulta.range(
        inicio,
        inicio + tamanhoPagina - 1,
      );
      if (error) throw erroDoSupabase(error, "listar produtos públicos");
      const pagina = data ?? [];
      produtos.push(...pagina);
      if (pagina.length < tamanhoPagina) return produtos;
    }
  }
  const { data, error } = await consulta.order("nome");
  if (error) throw erroDoSupabase(error, "listar produtos");
  return data ?? [];
}

/** Produto ativo de produtor autorizado (vitrine). */
export async function buscarPublico(
  id: string,
): Promise<ProdutoComProdutorDbDto | null> {
  const { data, error } = await supabaseAdmin
    .from("produtos")
    .select(COM_PRODUTOR)
    .eq("id", id)
    .eq("situacao", "Ativo")
    .eq("produtor.autorizado", true)
    .eq("produtor.admin", false)
    .maybeSingle();
  if (error) throw erroDoSupabase(error, "buscar produto");
  return data;
}

/** Produto do próprio produtor (RN04); null se não existir ou for de outro. */
async function buscarDoProdutor(
  id: string,
  produtorId: string,
): Promise<ProdutoDbDto | null> {
  const { data, error } = await supabaseAdmin
    .from("produtos")
    .select("*")
    .eq("id", id)
    .eq("produtor_id", produtorId)
    .maybeSingle();
  if (error) throw erroDoSupabase(error, "buscar produto");
  return data;
}

async function inserir(
  produto: Omit<ProdutoDbDto, "id" | "criado_em">,
): Promise<ProdutoDbDto> {
  const { data, error } = await supabaseAdmin
    .from("produtos")
    .insert(produto)
    .select("*")
    .single();
  if (error) throw erroDoSupabase(error, "criar produto");
  return data;
}

async function atualizarNoBanco(
  id: string,
  produtorId: string,
  campos: Partial<ProdutoDbDto>,
): Promise<ProdutoDbDto | null> {
  const { data, error } = await supabaseAdmin
    .from("produtos")
    .update(campos)
    .eq("id", id)
    .eq("produtor_id", produtorId)
    .select("*")
    .maybeSingle();
  if (error) throw erroDoSupabase(error, "atualizar produto");
  return data;
}

async function removerDoBanco(
  id: string,
  produtorId: string,
): Promise<ProdutoDbDto | null> {
  const { data, error } = await supabaseAdmin
    .from("produtos")
    .delete()
    .eq("id", id)
    .eq("produtor_id", produtorId)
    .select("*")
    .maybeSingle();
  if (error) throw erroDoSupabase(error, "remover produto");
  return data;
}

// ---------- Conversão para a API ----------

export function paraResponseDto(produto: ProdutoDbDto): ProdutoResponseDto {
  return {
    id: produto.id,
    produtorId: produto.produtor_id,
    nome: produto.nome,
    tipo: produto.tipo,
    categoria: produto.categoria,
    preco: Number(produto.preco),
    unidade: produto.unidade,
    descricao: produto.descricao,
    imagemUrl: urlPublica(BUCKET_PRODUTOS, produto.imagem_path),
    situacao: produto.situacao,
    criadoEm: produto.criado_em,
  };
}

export function paraPublicoResponseDto({
  produtor,
  ...produto
}: ProdutoComProdutorDbDto): ProdutoPublicoResponseDto {
  return {
    ...paraResponseDto(produto),
    produtor: {
      id: produtor.id,
      nome: produtor.nome,
      fotoUrl: urlPublica(BUCKET_PRODUTORES, produtor.foto_path),
    },
  };
}

// ---------- Rotas dos próprios produtos (RF11 e RF12) ----------
// O produtorId vem SEMPRE do token (RN04); produto de outro produtor dá 404.

const naoEncontrado = () => erros.naoEncontrado("Produto não encontrado");

/** GET /meus-produtos — ativos e inativos, com filtros. */
export async function listar(req: Request, res: Response) {
  const filtro = validar(esquemaFiltroMeusProdutos, req.query);
  const produtos = await listarProdutos({
    ...filtro,
    produtorId: req.produtor!.id,
  });
  res.json({ dados: produtos.map(paraResponseDto) });
}

/** GET /meus-produtos/:id */
export async function obter(req: Request, res: Response) {
  const { id } = validar(esquemaId, req.params);
  const produto = await buscarDoProdutor(id, req.produtor!.id);
  if (!produto) throw naoEncontrado();
  res.json(paraResponseDto(produto));
}

/**
 * POST /meus-produtos — multipart/form-data com o arquivo "imagem".
 * A categoria é definida pelo tipo (CATEGORIA_POR_TIPO); se vier no corpo, é ignorada.
 */
export async function criar(req: Request, res: Response) {
  const produtorId = req.produtor!.id;
  // id e produtorId enviados no corpo são descartados pelo esquema.
  const dados = validar(esquemaCriarProduto, req.body);
  const imagem = await enviarImagem(BUCKET_PRODUTOS, produtorId, req.file);

  const produto = await inserir({
    ...dados,
    categoria: CATEGORIA_POR_TIPO[dados.tipo],
    descricao: dados.descricao ?? null,
    produtor_id: produtorId,
    imagem_path: imagem,
  }).catch(async (erro) => {
    await removerImagem(BUCKET_PRODUTOS, imagem, produtorId);
    throw erro;
  });
  res.status(201).json(paraResponseDto(produto));
}

/**
 * PATCH /meus-produtos/:id — edição parcial (JSON ou multipart; imagem opcional).
 * Com imagem nova (RNF04): envia a nova → grava no banco → apaga a antiga.
 */
export async function atualizar(req: Request, res: Response) {
  const produtorId = req.produtor!.id;
  const { id } = validar(esquemaId, req.params);
  const dados = validar(esquemaAtualizarProduto, req.body);
  if (Object.values(dados).every((valor) => valor === undefined) && !req.file) {
    throw erros.validacao([
      { campo: "corpo", mensagem: "Informe ao menos um campo para atualizar" },
    ]);
  }

  const atual = await buscarDoProdutor(id, produtorId);
  if (!atual) throw naoEncontrado();

  const imagemNova = req.file
    ? await enviarImagem(BUCKET_PRODUTOS, produtorId, req.file)
    : undefined;
  const produto = await atualizarNoBanco(id, produtorId, {
    ...dados,
    // Trocou o tipo → a categoria acompanha.
    categoria: dados.tipo ? CATEGORIA_POR_TIPO[dados.tipo] : undefined,
    imagem_path: imagemNova,
  }).catch(async (erro) => {
    if (imagemNova)
      await removerImagem(BUCKET_PRODUTOS, imagemNova, produtorId);
    throw erro;
  });
  if (!produto) throw naoEncontrado();

  if (imagemNova)
    await removerImagem(BUCKET_PRODUTOS, atual.imagem_path, produtorId);
  res.json(paraResponseDto(produto));
}

/** PATCH /meus-produtos/:id/situacao — RF12: ativa ou inativa. */
export async function alterarSituacao(req: Request, res: Response) {
  const { id } = validar(esquemaId, req.params);
  const { situacao } = validar(esquemaSituacao, req.body);
  const produto = await atualizarNoBanco(id, req.produtor!.id, { situacao });
  if (!produto) throw naoEncontrado();
  res.json(paraResponseDto(produto));
}

/** DELETE /meus-produtos/:id — remove o produto e a imagem. */
export async function remover(req: Request, res: Response) {
  const produtorId = req.produtor!.id;
  const { id } = validar(esquemaId, req.params);
  const produto = await removerDoBanco(id, produtorId);
  if (!produto) throw naoEncontrado();
  await removerImagem(BUCKET_PRODUTOS, produto.imagem_path, produtorId);
  res.status(204).end();
}
