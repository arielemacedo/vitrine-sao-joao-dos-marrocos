export type CodigoErro =
  | "ERRO_VALIDACAO"
  | "NAO_AUTENTICADO"
  | "PRODUTOR_NAO_AUTORIZADO"
  | "ACESSO_NEGADO"
  | "NAO_ENCONTRADO"
  | "ARQUIVO_MUITO_GRANDE"
  | "MIDIA_NAO_SUPORTADA"
  | "NENHUM_ITEM_VALIDO"
  | "ERRO_INTERNO"
  | "SERVICO_INDISPONIVEL";

export interface DetalheErro {
  campo: string;
  mensagem: string;
}

/** Erro de aplicação já no formato do RNF01. */
export class ErroApi extends Error {
  constructor(
    public readonly status: number,
    public readonly codigo: CodigoErro,
    mensagem: string,
    public readonly detalhes?: unknown,
  ) {
    super(mensagem);
    this.name = "ErroApi";
  }
}

export const erros = {
  validacao: (detalhes: DetalheErro[], mensagem = "Dados inválidos") =>
    new ErroApi(400, "ERRO_VALIDACAO", mensagem, detalhes),
  naoAutenticado: (mensagem = "Não autenticado") => new ErroApi(401, "NAO_AUTENTICADO", mensagem),
  naoAutorizado: () =>
    new ErroApi(
      403,
      "PRODUTOR_NAO_AUTORIZADO",
      "Seu cadastro ainda não foi aprovado pela associação",
    ),
  acessoNegado: (mensagem = "Acesso negado") => new ErroApi(403, "ACESSO_NEGADO", mensagem),
  naoEncontrado: (mensagem = "Recurso não encontrado") =>
    new ErroApi(404, "NAO_ENCONTRADO", mensagem),
  arquivoMuitoGrande: (mensagem = "Arquivo acima do tamanho permitido") =>
    new ErroApi(413, "ARQUIVO_MUITO_GRANDE", mensagem),
  midiaNaoSuportada: () =>
    new ErroApi(415, "MIDIA_NAO_SUPORTADA", "Formato de imagem não aceito. Use JPEG, PNG ou WebP"),
  interno: () => new ErroApi(500, "ERRO_INTERNO", "Erro interno do servidor"),
  indisponivel: () =>
    new ErroApi(503, "SERVICO_INDISPONIVEL", "Serviço temporariamente indisponível"),
};

/**
 * Converte um erro vindo do Supabase em ErroApi, sem repassar detalhes ao cliente.
 * O detalhe original só aparece no console do servidor (RNF01).
 * Sem conexão com o Supabase → 503; qualquer outro → 500.
 */
export function erroDoSupabase(erro: unknown, contexto: string): ErroApi {
  const e = (erro ?? {}) as { message?: string; code?: string; status?: number; name?: string };
  console.error(`Falha no Supabase (${contexto}):`, e.code ?? e.status, e.message);

  const semConexao =
    e.name === "AuthRetryableFetchError" ||
    (e.status ?? 0) >= 500 ||
    /fetch failed|network|timeout|ECONNREFUSED|ENOTFOUND/i.test(e.message ?? "");
  return semConexao ? erros.indisponivel() : erros.interno();
}
