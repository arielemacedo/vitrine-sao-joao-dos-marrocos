import { validQuantity } from "./quantity"
import { CartItem, Product } from "../types"

export function getAvailableCartItems(cart: Record<string, number>, products: Product[]): CartItem[] {
  const productsById = new Map(products.map(product => [product.id, product]))
  return Object.entries(cart).flatMap(([id, quantity]) => {
    const product = productsById.get(id)
    return product?.status === "Ativo" && validQuantity(quantity, product.unit) ? [{ product, quantity }] : []
  })
}

export function removeUnavailableItems(cart: Record<string, number>, products: Product[]): Record<string, number> {
  const items = getAvailableCartItems(cart, products)
  return items.length === Object.keys(cart).length ? cart : Object.fromEntries(items.map(item => [item.product.id, item.quantity]))
}
