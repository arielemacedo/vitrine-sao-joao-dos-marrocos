import type { Request, Response } from "express";
import {
  esquemaFiltroProdutosDoProdutor,
  esquemaFiltroVitrine,
  esquemaId,
} from "../dto/esquemas.js";
import { CATEGORIAS, TIPOS } from "../dto/produtoDto.js";
import { erros } from "../utils/erros.js";
import { validar } from "../utils/validacao.js";
import * as produtoService from "./produtoService.js";
import * as produtorService from "./produtorService.js";

/** Vitrine pública (RF01 a RF05). Só mostra produtos ativos de produtores autorizados. */

/** RF01 — GET /categorias */
export function listarCategorias(_req: Request, res: Response) {
  res.json({ dados: CATEGORIAS });
}

/** RF01 — GET /tipos: tipos de produto vendidos (cada um ligado a uma categoria). */
export function listarTipos(_req: Request, res: Response) {
  res.json({ dados: TIPOS });
}

/** RF02 — GET /produtos */
export async function listarProdutos(req: Request, res: Response) {
  const filtro = validar(esquemaFiltroVitrine, req.query);
  const produtos = await produtoService.listarProdutos({
    ...filtro,
    somentePublicos: true,
  });
  res.json({ dados: produtos.map(produtoService.paraPublicoResponseDto) });
}

/** Diretório público: sem e-mail, permissões ou credenciais. */
export async function listarProdutores(_req: Request, res: Response) {
  res.json({ dados: await produtorService.listarPublicos() });
}

/** RF03 — GET /produtos/:id */
export async function detalharProduto(req: Request, res: Response) {
  const { id } = validar(esquemaId, req.params);
  const produto = await produtoService.buscarPublico(id);
  if (!produto) throw erros.naoEncontrado("Produto não encontrado");
  res.json(produtoService.paraPublicoResponseDto(produto));
}

/** Busca o produtor; 404 se não existir ou ainda não estiver autorizado. */
async function buscarProdutorAutorizado(id: string) {
  const produtor = await produtorService.buscarPorId(id);
  if (!produtor?.autorizado || produtor.admin)
    throw erros.naoEncontrado("Produtor não encontrado");
  return produtor;
}

/** RF04 — GET /produtores/:id (sem e-mail, admin e autorizado). */
export async function detalharProdutor(req: Request, res: Response) {
  const { id } = validar(esquemaId, req.params);
  res.json(
    produtorService.paraPublicoResponseDto(await buscarProdutorAutorizado(id)),
  );
}

/** RF05 — GET /produtores/:id/produtos */
export async function listarProdutosDoProdutor(req: Request, res: Response) {
  const { id } = validar(esquemaId, req.params);
  const filtro = validar(esquemaFiltroProdutosDoProdutor, req.query);
  await buscarProdutorAutorizado(id);
  const produtos = await produtoService.listarProdutos({
    ...filtro,
    produtorId: id,
    somentePublicos: true,
  });
  res.json({ dados: produtos.map(produtoService.paraPublicoResponseDto) });
}
