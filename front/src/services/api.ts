const API_URL = import.meta.env.VITE_API_URL?.replace(/\/$/, "")

export class ErroApi extends Error {
  constructor(mensagem: string, public status: number, public codigo?: string) {
    super(mensagem)
    this.name = "ErroApi"
  }
}

export async function chamarApi<T>(caminho: string, opcoes: RequestInit = {}): Promise<T> {
  if (!API_URL) throw new Error("Configure VITE_API_URL no ambiente do frontend.")
  let resposta: Response
  try {
    resposta = await fetch(`${API_URL}${caminho}`, {
      ...opcoes,
      signal: opcoes.signal ?? AbortSignal.timeout(15000),
    })
  } catch {
    throw new Error("Não foi possível conectar à API. Confira a conexão e tente novamente.")
  }
  if (resposta.status === 204 && resposta.ok) return undefined as T
  const dados = await resposta.json().catch(() => null)
  if (!resposta.ok) {
    const detalhes = dados?.erro?.detalhes
    const mensagem = Array.isArray(detalhes)
      ? detalhes.map((item: { mensagem?: string }) => item.mensagem).filter(Boolean).join(" ")
      : ""
    throw new ErroApi(mensagem || dados?.erro?.mensagem || "Não foi possível concluir a solicitação.", resposta.status, dados?.erro?.codigo)
  }
  if (dados === null) throw new Error("A API retornou uma resposta inválida. Tente novamente.")
  return dados as T
}
