import { Product } from "../types"
import { removeUnavailableItems } from "./cart"
import { roundQuantity, validQuantity } from "./quantity"

export type ItensSacola = Record<string, number>
export function chaveDaSacola(contaId: string | null): string {
  return contaId ? `marrocos_cart:conta:${contaId}` : "marrocos_cart"
}
export function carregarSacola(contaId: string | null, produtos: Product[]): ItensSacola {
  try {
    const dados = JSON.parse(localStorage.getItem(chaveDaSacola(contaId)) || "{}")
    return dados && typeof dados === "object" && !Array.isArray(dados) ? removeUnavailableItems(dados, produtos) : {}
  } catch { return {} }
}
export function definirQuantidadeNaSacola(sacola: ItensSacola, produto: Product, quantidade: number): ItensSacola {
  if (produto.status !== "Ativo" || !Number.isFinite(quantidade)) return sacola
  if (quantidade > 0 && !validQuantity(quantidade, produto.unit)) return sacola
  if (quantidade > 0) return { ...sacola, [produto.id]: quantidade }
  const atualizada = { ...sacola }
  delete atualizada[produto.id]
  return atualizada
}
export function alterarQuantidadeNaSacola(sacola: ItensSacola, produto: Product, variacao: number): ItensSacola {
  if (!Number.isFinite(variacao)) return sacola
  return definirQuantidadeNaSacola(sacola, produto, roundQuantity((sacola[produto.id] || 0) + variacao))
}

export function chaveNomeCliente(contaId: string | null): string {
  return contaId ? `marrocos_client_name:conta:${contaId}` : "marrocos_client_name"
}
export function carregarNomeCliente(contaId: string | null): string {
  try { return localStorage.getItem(chaveNomeCliente(contaId)) || "" } catch { return "" }
}
