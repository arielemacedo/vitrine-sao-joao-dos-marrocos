import { ErroApi } from "./api"
import { chamarApiAutenticada, converterPerfil, type PerfilApi } from "./autenticacao"
import type { Producer } from "../types"

export interface DadosPerfil {
  nome: string
  /** DDD + número, 10 ou 11 dígitos. */
  telefone: string
  bio?: string
}

export async function atualizarMeuPerfil(dados: DadosPerfil): Promise<Producer> {
  return converterPerfil(
    await chamarApiAutenticada<PerfilApi>("/meu-perfil", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      // Bio vazia vira null, que remove a bio no backend.
      body: JSON.stringify({ nome: dados.nome, telefone: dados.telefone, bio: dados.bio?.trim() || null }),
    }),
  )
}

export async function trocarMinhaFoto(foto: Blob): Promise<Producer> {
  const formulario = new FormData()
  formulario.set("foto", foto, "foto.jpg")
  return converterPerfil(
    await chamarApiAutenticada<PerfilApi>("/meu-perfil/foto", { method: "PUT", body: formulario }),
  )
}

/** Volta para a foto padrão; devolve o perfil atualizado (com a URL da foto padrão). */
export async function removerMinhaFoto(): Promise<Producer> {
  await chamarApiAutenticada<void>("/meu-perfil/foto", { method: "DELETE" })
  return converterPerfil(await chamarApiAutenticada<PerfilApi>("/meu-perfil"))
}

export async function trocarMinhaSenha(senhaAtual: string, novaSenha: string): Promise<void> {
  await chamarApiAutenticada<void>(
    "/meu-perfil/senha",
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ senhaAtual, novaSenha }),
    },
    // O backend responde 401 para senha atual errada; não é sessão expirada.
    { erroDoPedido: erro => erro instanceof ErroApi && erro.message === "Senha atual incorreta" },
  )
}
