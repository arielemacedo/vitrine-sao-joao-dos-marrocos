import { Product } from "../types"

export function ordenarPorMaisRecentes(produtos: Product[]): Product[] {
  const dataCadastro = (produto: Product) => {
    const data = produto.createdAt ? Date.parse(produto.createdAt) : NaN
    return Number.isFinite(data) ? data : -Infinity
  }
  // Registros antigos sem data mantêm sua ordem após os produtos datados.
  return [...produtos].sort((a, b) => {
    const dataA = dataCadastro(a), dataB = dataCadastro(b)
    return dataA === dataB ? 0 : dataB > dataA ? 1 : -1
  })
}
