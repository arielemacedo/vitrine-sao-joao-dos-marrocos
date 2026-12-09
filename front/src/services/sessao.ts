const CHAVE_SESSAO = "marrocos_sessao";

export interface Sessao {
  idSessao?: string;
  tokenAcesso: string;
  tokenRenovacao: string;
  expiraEm: number;
}

export function salvarSessao(sessao: Sessao) {
  sessionStorage.setItem(CHAVE_SESSAO, JSON.stringify({ ...sessao, idSessao: sessao.idSessao ?? crypto.randomUUID() }));
}

export function carregarSessao(): Sessao | null {
  const texto = sessionStorage.getItem(CHAVE_SESSAO);

  if (!texto) return null;

  try {
    const dados = JSON.parse(texto);

    if (
      !dados || typeof dados !== "object" ||
      typeof dados.tokenAcesso !== "string" || !dados.tokenAcesso ||
      typeof dados.tokenRenovacao !== "string" || !dados.tokenRenovacao ||
      typeof dados.expiraEm !== "number" || !Number.isFinite(dados.expiraEm) || dados.expiraEm <= 0
    ) {
      removerSessao();
      return null;
    }

    if (typeof dados.idSessao !== "string" || !dados.idSessao) {
      dados.idSessao = crypto.randomUUID();
      salvarSessao(dados);
    }
    return dados;
  } catch {
    removerSessao();
    return null;
  }
}

export function removerSessao() {
  sessionStorage.removeItem(CHAVE_SESSAO);
}

export const EVENTO_SESSAO_ENCERRADA = "marrocos:sessao-encerrada"

export function invalidarSessao() {
  removerSessao()
  window.dispatchEvent(new Event(EVENTO_SESSAO_ENCERRADA))
}
