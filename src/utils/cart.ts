import { Product } from "../types"

export function removeUnavailableItems(cart: Record<string, number>, products: Product[]): Record<string, number> {
  const activeIds = new Set(products.filter(product => product.status === "Ativo").map(product => product.id))
  const entries = Object.entries(cart).filter(([id, quantity]) => activeIds.has(id) && Number.isSafeInteger(quantity) && quantity > 0)
  return entries.length === Object.keys(cart).length ? cart : Object.fromEntries(entries)
}
