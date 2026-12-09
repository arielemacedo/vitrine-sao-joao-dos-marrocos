import type { Request, Response } from "express";
import { supabaseAdmin } from "../config/supabase.js";
import { esquemaId } from "../dto/esquemas.js";
import { erroDoSupabase, erros } from "../utils/erros.js";
import { validar } from "../utils/validacao.js";
import { removerPastaDoProdutor } from "./imagemService.js";
import * as produtorService from "./produtorService.js";

/** Administração de cadastros (RF13). Exige admin = true. */

/**
 * Exclui o produtor do Supabase Auth (a linha em `produtores` e os produtos
 * caem em cascata) e depois apaga as imagens dele no Storage.
 */
async function excluir(id: string) {
  const { error } = await supabaseAdmin.auth.admin.deleteUser(id);
  if (error) throw erroDoSupabase(error, "excluir usuário do Auth");
  await removerPastaDoProdutor(id);
}

/** Busca uma solicitação pendente; 404 se não existir ou já estiver autorizada. */
async function buscarSolicitacao(id: string) {
  const produtor = await produtorService.buscarPorId(id);
  if (!produtor || produtor.autorizado) throw erros.naoEncontrado("Solicitação não encontrada");
  return produtor;
}

/** GET /admin/solicitacoes — pendentes, do mais antigo para o mais recente. */
export async function listarSolicitacoes(_req: Request, res: Response) {
  const pendentes = await produtorService.listar(false);
  res.json({ dados: pendentes.map(produtorService.paraSolicitacaoResponseDto) });
}

/** PATCH /admin/solicitacoes/:id/aprovar */
export async function aprovarSolicitacao(req: Request, res: Response) {
  const { id } = validar(esquemaId, req.params);
  await buscarSolicitacao(id);
  const produtor = await produtorService.atualizar(id, { autorizado: true });
  res.json(produtorService.paraSolicitacaoResponseDto(produtor!));
}

/** DELETE /admin/solicitacoes/:id — rejeita e exclui o cadastro (RN01). */
export async function rejeitarSolicitacao(req: Request, res: Response) {
  const { id } = validar(esquemaId, req.params);
  if (id === req.produtor!.id) throw erros.acessoNegado("O administrador não pode rejeitar a si mesmo");
  await buscarSolicitacao(id);
  await excluir(id);
  res.status(204).end();
}

/** GET /admin/produtores — todos os produtores. */
export async function listarProdutores(_req: Request, res: Response) {
  const produtores = await produtorService.listar();
  res.json({ dados: produtores.map(produtorService.paraResponseDto) });
}

/** DELETE /admin/produtores/:id — apaga um produtor (autorizado ou não). */
export async function excluirProdutor(req: Request, res: Response) {
  const { id } = validar(esquemaId, req.params);
  if (id === req.produtor!.id) throw erros.acessoNegado("O administrador não pode excluir a si mesmo");
  const produtor = await produtorService.buscarPorId(id);
  if (!produtor) throw erros.naoEncontrado("Produtor não encontrado");
  if (produtor.admin) throw erros.acessoNegado("Administradores só podem ser removidos pela equipe técnica");
  await excluir(id);
  res.status(204).end();
}
