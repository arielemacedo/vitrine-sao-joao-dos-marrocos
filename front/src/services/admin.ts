import { chamarApiAutenticada, converterPerfil, type PerfilApi } from "./autenticacao"
import type { Producer } from "../types"

type SolicitacaoApi = Omit<PerfilApi, "admin" | "autorizado">

export async function listarSolicitacoesAdmin(): Promise<Producer[]> {
  const resposta = await chamarApiAutenticada<{ dados: SolicitacaoApi[] }>("/admin/solicitacoes")
  return resposta.dados.map(perfil => converterPerfil({ ...perfil, admin: false, autorizado: false }))
}

export async function listarProdutoresAdmin(): Promise<Producer[]> {
  const resposta = await chamarApiAutenticada<{ dados: PerfilApi[] }>("/admin/produtores")
  return resposta.dados.map(converterPerfil)
}

export async function aprovarSolicitacaoAdmin(id: string): Promise<void> {
  await chamarApiAutenticada(`/admin/solicitacoes/${encodeURIComponent(id)}/aprovar`, { method: "PATCH" })
}
