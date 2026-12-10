import type { Request, Response } from "express";
import { env } from "../config/env.js";
import {
  BUCKET_PRODUTORES,
  supabaseAdmin,
  supabasePublico,
  urlPublica,
} from "../config/supabase.js";
import { esquemaAtualizarPerfil, esquemaTrocarSenha } from "../dto/esquemas.js";
import type {
  ProdutorAutenticadoDto,
  ProdutorDbDto,
  ProdutorPublicoResponseDto,
  ProdutorResponseDto,
  SolicitacaoResponseDto,
} from "../dto/produtorDto.js";
import { erroDoSupabase, erros } from "../utils/erros.js";
import { validar } from "../utils/validacao.js";
import { enviarImagem, removerImagem } from "./imagemService.js";

export async function buscarPorId(id: string): Promise<ProdutorDbDto | null> {
  const { data, error } = await supabaseAdmin
    .from("produtores")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw erroDoSupabase(error, "buscar produtor");
  return data;
}

/** Só os campos que o middleware `autenticar` precisa. */
export async function buscarAutenticado(
  id: string,
): Promise<ProdutorAutenticadoDto | null> {
  const { data, error } = await supabaseAdmin
    .from("produtores")
    .select("id, email, admin, autorizado")
    .eq("id", id)
    .maybeSingle();
  if (error) throw erroDoSupabase(error, "buscar produtor autenticado");
  return data;
}

/** Lista produtores por nome. Com `autorizado = false`, só os pendentes, do mais antigo ao mais novo. */
export async function listar(autorizado?: boolean): Promise<ProdutorDbDto[]> {
  let consulta = supabaseAdmin.from("produtores").select("*");
  if (autorizado === false)
    consulta = consulta.eq("autorizado", false).order("criado_em");
  const { data, error } = await consulta.order("nome");
  if (error) throw erroDoSupabase(error, "listar produtores");
  return data ?? [];
}

/** Diretório público completo, inclusive produtores sem produtos. */
export async function listarPublicos(): Promise<ProdutorPublicoResponseDto[]> {
  const produtores: ProdutorPublicoResponseDto[] = [];
  const tamanhoPagina = 1000;
  for (let inicio = 0; ; inicio += tamanhoPagina) {
    const { data, error } = await supabaseAdmin
      .from("produtores")
      .select("id, nome, telefone, bio, foto_path")
      .eq("autorizado", true)
      .eq("admin", false)
      .order("nome")
      .order("id")
      .range(inicio, inicio + tamanhoPagina - 1);
    if (error) throw erroDoSupabase(error, "listar produtores públicos");
    const pagina = data ?? [];
    produtores.push(
      ...pagina.map((produtor) => ({
        id: produtor.id,
        nome: produtor.nome,
        telefone: produtor.telefone,
        bio: produtor.bio,
        fotoUrl: urlPublica(BUCKET_PRODUTORES, produtor.foto_path),
      })),
    );
    if (pagina.length < tamanhoPagina) return produtores;
  }
}

/** Devolve o erro do Supabase (ou null) para quem chamou decidir o que fazer. */
export async function inserir(produtor: Omit<ProdutorDbDto, "criado_em">) {
  const { error } = await supabaseAdmin.from("produtores").insert(produtor);
  return error;
}

export async function atualizar(
  id: string,
  campos: Partial<ProdutorDbDto>,
): Promise<ProdutorDbDto | null> {
  const { data, error } = await supabaseAdmin
    .from("produtores")
    .update(campos)
    .eq("id", id)
    .select("*")
    .maybeSingle();
  if (error) throw erroDoSupabase(error, "atualizar produtor");
  return data;
}

export function paraResponseDto(produtor: ProdutorDbDto): ProdutorResponseDto {
  return {
    id: produtor.id,
    nome: produtor.nome,
    email: produtor.email,
    telefone: produtor.telefone,
    bio: produtor.bio,
    fotoUrl: urlPublica(BUCKET_PRODUTORES, produtor.foto_path),
    admin: produtor.admin,
    autorizado: produtor.autorizado,
    criadoEm: produtor.criado_em,
  };
}

export function paraPublicoResponseDto(
  produtor: ProdutorDbDto,
): ProdutorPublicoResponseDto {
  const { id, nome, telefone, bio, fotoUrl } = paraResponseDto(produtor);
  return { id, nome, telefone, bio, fotoUrl };
}

export function paraSolicitacaoResponseDto(
  produtor: ProdutorDbDto,
): SolicitacaoResponseDto {
  const { id, nome, email, telefone, bio, fotoUrl, criadoEm } =
    paraResponseDto(produtor);
  return { id, nome, email, telefone, bio, fotoUrl, criadoEm };
}

async function buscarPerfil(id: string): Promise<ProdutorDbDto> {
  const produtor = await buscarPorId(id);
  if (!produtor) throw erros.naoAutenticado("Sessão inválida");
  return produtor;
}

/** GET /meu-perfil — não exige autorização (tela "Aguardando aprovação"). */
export async function obterPerfil(req: Request, res: Response) {
  const produtor = await buscarPerfil(req.produtor!.id);
  res.json(paraResponseDto(produtor));
}

/** PATCH /meu-perfil — nome, telefone e bio (bio vazia ou null remove a bio). */
export async function atualizarPerfil(req: Request, res: Response) {
  // id, email, admin e autorizado são descartados pelo esquema.
  const dados = validar(esquemaAtualizarPerfil, req.body);
  const produtor = await atualizar(req.produtor!.id, dados);
  if (!produtor) throw erros.naoAutenticado("Sessão inválida");
  res.json(paraResponseDto(produtor));
}

/**
 * PUT /meu-perfil/foto — multipart, campo "foto".
 * Ordem segura (RNF04): envia a nova → grava no banco → apaga a antiga.
 */
export async function trocarFoto(req: Request, res: Response) {
  const id = req.produtor!.id;
  const fotoAntiga = (await buscarPerfil(id)).foto_path;
  const fotoNova = await enviarImagem(BUCKET_PRODUTORES, id, req.file, "foto-");

  const produtor = await atualizar(id, { foto_path: fotoNova }).catch(
    async (erro) => {
      await removerImagem(BUCKET_PRODUTORES, fotoNova, id);
      throw erro;
    },
  );
  if (!produtor) throw erros.naoAutenticado("Sessão inválida");

  await removerImagem(BUCKET_PRODUTORES, fotoAntiga, id);
  res.json(paraResponseDto(produtor));
}

/** DELETE /meu-perfil/foto — volta para a foto padrão (a foto padrão nunca é apagada). */
export async function removerFoto(req: Request, res: Response) {
  const id = req.produtor!.id;
  const fotoAntiga = (await buscarPerfil(id)).foto_path;
  if (fotoAntiga !== env.FOTO_PADRAO_PATH) {
    await atualizar(id, { foto_path: env.FOTO_PADRAO_PATH });
    await removerImagem(BUCKET_PRODUTORES, fotoAntiga, id);
  }
  res.status(204).end();
}

/** PATCH /meu-perfil/senha — confirma a senha atual antes de trocar. */
export async function trocarSenha(req: Request, res: Response) {
  const { id, email } = req.produtor!;
  const { senhaAtual, novaSenha } = validar(esquemaTrocarSenha, req.body);

  const { data, error: erroSenhaAtual } =
    await supabasePublico.auth.signInWithPassword({
      email,
      password: senhaAtual,
    });
  if (erroSenhaAtual?.name === "AuthRetryableFetchError")
    throw erroDoSupabase(erroSenhaAtual, "verificar senha");
  if (erroSenhaAtual || !data.session)
    throw erros.naoAutenticado("Senha atual incorreta");
  // Encerra a sessão criada só para conferir a senha.
  await supabaseAdmin.auth.admin.signOut(data.session.access_token, "local");

  const { error } = await supabaseAdmin.auth.admin.updateUserById(id, {
    password: novaSenha,
  });
  if (error?.code === "same_password") {
    throw erros.validacao([
      {
        campo: "novaSenha",
        mensagem: "A nova senha deve ser diferente da atual",
      },
    ]);
  }
  if (error?.code === "weak_password") {
    throw erros.validacao([
      {
        campo: "novaSenha",
        mensagem: "Senha muito fraca ou já exposta em vazamentos",
      },
    ]);
  }
  if (error) throw erroDoSupabase(error, "trocar senha");
  res.status(204).end();
}
