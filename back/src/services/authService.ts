import type { Request, Response } from "express";
import { env } from "../config/env.js";
import { supabaseAdmin, supabasePublico } from "../config/supabase.js";
import type { LoginResponseDto, TokensResponseDto } from "../dto/authDto.js";
import { esquemaCadastro, esquemaLogin, esquemaRenovar } from "../dto/esquemas.js";
import { erroDoSupabase, erros } from "../utils/erros.js";
import { validar } from "../utils/validacao.js";
import * as produtorService from "./produtorService.js";

/** Cadastro, login, renovação e logout (RF06 a RF09) com o Supabase Auth. */

const MENSAGEM_CADASTRO = "Solicitação de cadastro recebida. Aguarde a aprovação da associação.";

/** Erro de rede ou do servidor do Supabase (vira 503, e não 401). */
function falhaDeConexao(erro: { name?: string; status?: number } | null): boolean {
  return !!erro && (erro.name === "AuthRetryableFetchError" || (erro.status ?? 0) >= 500);
}

/**
 * RF06 — POST /auth/cadastro. Cadastro simplificado: nome, e-mail, senha e
 * telefone. A bio é opcional e a foto começa sempre com a foto padrão.
 * Responde a mesma mensagem mesmo se o e-mail já existir (RN05).
 */
export async function cadastrar(req: Request, res: Response) {
  // admin, autorizado, id e foto enviados no corpo são descartados pelo esquema (RN01).
  const dados = validar(esquemaCadastro, req.body);

  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email: dados.email,
    password: dados.senha,
    email_confirm: true,
  });

  if (error?.code === "weak_password") {
    throw erros.validacao([{ campo: "senha", mensagem: "Senha muito fraca ou já exposta em vazamentos" }]);
  }
  if (error && error.code !== "email_exists" && error.code !== "user_already_exists") {
    throw erroDoSupabase(error, "criar usuário no Auth");
  }

  if (data.user) {
    const erroInsercao = await produtorService.inserir({
      id: data.user.id,
      nome: dados.nome,
      email: dados.email,
      telefone: dados.telefone,
      bio: dados.bio ?? null,
      foto_path: env.FOTO_PADRAO_PATH,
      admin: false,
      autorizado: false,
    });
    if (erroInsercao) {
      // Desfaz a conta no Auth para não deixar usuário sem perfil.
      await supabaseAdmin.auth.admin.deleteUser(data.user.id);
      if (erroInsercao.code !== "23505") throw erroDoSupabase(erroInsercao, "inserir produtor");
    }
  }

  res.status(201).json({ mensagem: MENSAGEM_CADASTRO });
}

/** RF07 — POST /auth/login. Permitido também para quem aguarda aprovação. */
export async function entrar(req: Request, res: Response) {
  const { email, senha } = validar(esquemaLogin, req.body);

  const { data, error } = await supabasePublico.auth.signInWithPassword({ email, password: senha });
  if (falhaDeConexao(error)) throw erroDoSupabase(error, "login");
  if (error || !data.session) throw erros.naoAutenticado("E-mail ou senha inválidos");

  const produtor = await produtorService.buscarPorId(data.user.id);
  if (!produtor) {
    await supabaseAdmin.auth.admin.signOut(data.session.access_token, "local");
    throw erros.naoAutenticado("E-mail ou senha inválidos");
  }

  const resposta: LoginResponseDto = {
    tokenAcesso: data.session.access_token,
    tokenRenovacao: data.session.refresh_token,
    expiraEm: data.session.expires_in,
    produtor: produtorService.paraResponseDto(produtor),
  };
  res.json(resposta);
}

/** RF08 — POST /auth/renovar */
export async function renovar(req: Request, res: Response) {
  const { tokenRenovacao } = validar(esquemaRenovar, req.body);

  const { data, error } = await supabasePublico.auth.refreshSession({ refresh_token: tokenRenovacao });
  if (falhaDeConexao(error)) throw erroDoSupabase(error, "renovar sessão");
  if (error || !data.session) throw erros.naoAutenticado("Token de renovação inválido ou expirado");

  const resposta: TokensResponseDto = {
    tokenAcesso: data.session.access_token,
    tokenRenovacao: data.session.refresh_token,
    expiraEm: data.session.expires_in,
  };
  res.json(resposta);
}

/** RF09 — POST /auth/logout (invalida o token de renovação desta sessão). */
export async function sair(req: Request, res: Response) {
  const { error } = await supabaseAdmin.auth.admin.signOut(req.tokenAcesso!, "local");
  if (falhaDeConexao(error)) throw erroDoSupabase(error, "logout");
  res.status(204).end();
}
