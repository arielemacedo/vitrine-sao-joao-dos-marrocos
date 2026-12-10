import { chamarApi, ErroApi } from "./api";
import type { Producer } from "../types";
import { carregarSessao, removerSessao, salvarSessao, invalidarSessao } from "./sessao";

export interface PerfilApi {
  id: string;
  nome: string;
  email: string;
  telefone: string;
  bio: string | null;
  fotoUrl: string;
  admin: boolean;
  autorizado: boolean;
  criadoEm: string;
}

interface RespostaLogin {
  tokenAcesso: string;
  tokenRenovacao: string;
  expiraEm: number;
  produtor: PerfilApi;
}

export function converterPerfil(perfil: PerfilApi): Producer {
  return {
    id: perfil.id,
    name: perfil.nome,
    email: perfil.email,
    phone: perfil.telefone,
    bio: perfil.bio ?? undefined,
    avatar: perfil.fotoUrl,
    admin: perfil.admin,
    authorized: perfil.autorizado,
    createdAt: perfil.criadoEm,
  };
}

export async function entrar(email: string, senha: string) {
  const resposta = await chamarApi<RespostaLogin>("/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
      senha,
    }),
  });

  salvarSessao({
    tokenAcesso: resposta.tokenAcesso,
    tokenRenovacao: resposta.tokenRenovacao,
    expiraEm: resposta.expiraEm,
  });

  return resposta;
}

export async function sair() {
  try {
    if (carregarSessao()) await chamarApiAutenticada<void>("/auth/logout", { method: "POST" })
  } finally {
    removerSessao()
  }
}

export async function recuperarPerfil(): Promise<Producer | null> {
  if (!carregarSessao()) return null
  return converterPerfil(await chamarApiAutenticada<PerfilApi>("/meu-perfil"))
}

export interface DadosCadastro {
  nome: string
  email: string
  telefone: string
  senha: string
  bio?: string
}

export function cadastrarProdutor(dados: DadosCadastro) {
  return chamarApi<{ mensagem: string }>("/auth/cadastro", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...dados, nome: dados.nome.trim(), email: dados.email.trim().toLowerCase() }),
  })
}

export interface OpcoesChamadaAutenticada {
  /**
   * Identifica respostas 401 que são do próprio pedido (ex.: "Senha atual incorreta")
   * e não de sessão expirada: nesses casos não há renovação nem encerramento da sessão.
   */
  erroDoPedido?: (erro: ErroApi) => boolean
}

export async function chamarApiAutenticada<T>(
  caminho: string,
  opcoes: RequestInit = {},
  { erroDoPedido }: OpcoesChamadaAutenticada = {},
): Promise<T> {
  const inicial = carregarSessao()
  if (!inicial) throw new ErroApi("Entre na sua conta novamente.", 401)
  const mesmaConta = () => carregarSessao()?.idSessao === inicial.idSessao
  async function enviar() {
    const sessao = carregarSessao()
    if (!sessao || !mesmaConta()) throw new Error("A sessão mudou. Tente novamente.")
    const headers = new Headers(opcoes.headers)
    headers.set("Authorization", `Bearer ${sessao.tokenAcesso}`)
    return chamarApi<T>(caminho, { ...opcoes, headers })
  }
  try {
    return await enviar()
  } catch (erro) {
    if (!(erro instanceof ErroApi) || erro.status !== 401 || erroDoPedido?.(erro)) throw erro
  }
  try {
    if (!mesmaConta()) throw new Error("A sessão mudou. Tente novamente.")
    // Outra chamada pode já ter renovado o token enquanto esta aguardava a resposta.
    if (carregarSessao()?.tokenAcesso === inicial.tokenAcesso) await renovarSessao()
    return await enviar()
  } catch (erro) {
    if (erro instanceof ErroApi && erro.status === 401 && !erroDoPedido?.(erro) && mesmaConta()) invalidarSessao()
    throw erro
  }
}

interface RespostaRenovacao {
  tokenAcesso: string;
  tokenRenovacao: string;
  expiraEm: number;
}

let renovacaoEmAndamento: Promise<void> | null = null;

export function renovarSessao(): Promise<void> {
  if (renovacaoEmAndamento) {
    return renovacaoEmAndamento;
  }

  renovacaoEmAndamento = executarRenovacao().finally(() => {
    renovacaoEmAndamento = null;
  });

  return renovacaoEmAndamento;
}

async function executarRenovacao(): Promise<void> {
  const sessao = carregarSessao();

  if (!sessao) {
    throw new Error("Entre na sua conta novamente.");
  }

  const resposta = await chamarApi<RespostaRenovacao>("/auth/renovar", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      tokenRenovacao: sessao.tokenRenovacao,
    }),
  });

  if (carregarSessao()?.tokenRenovacao !== sessao.tokenRenovacao) {
    throw new Error("A sessão mudou. Tente novamente.")
  }

  salvarSessao({
    idSessao: sessao.idSessao,
    tokenAcesso: resposta.tokenAcesso,
    tokenRenovacao: resposta.tokenRenovacao,
    expiraEm: resposta.expiraEm,
  });
}
