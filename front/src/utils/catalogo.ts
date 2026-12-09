import { Product, Producer, ProductCategory } from "../types"

function ordenarPorMaisRecentes(produtos: Product[]): Product[] {
  const dataCadastro = (produto: Product) => {
    const data = produto.createdAt ? Date.parse(produto.createdAt) : NaN
    return Number.isFinite(data) ? data : -Infinity
  }

  // Registros antigos sem data mantêm sua ordem após os produtos datados.
  return [...produtos].sort((a, b) => {
    const dataA = dataCadastro(a)
    const dataB = dataCadastro(b)
    return dataA === dataB ? 0 : dataB > dataA ? 1 : -1
  })
}

export type OrdemProdutos = "recent" | "price-ascending" | "price-descending"

export interface FiltrosCatalogo {
  categorias: ProductCategory[]

  busca: string

  precoMinimo: string

  precoMaximo: string
}

export function produtorPublico(produtor: Producer): boolean {
  return !produtor.admin && produtor.authorized !== false
}

export function listarProdutosPublicos(
  produtos: Product[],
  produtores: Producer[],
): Product[] {
  const autorizados = new Set(
    produtores.filter(produtorPublico).map((produtor) => produtor.id),
  )

  return produtos.filter(
    (produto) =>
      produto.status === "Ativo" && autorizados.has(produto.producerId),
  )
}

export function filtrarProdutos(
  produtos: Product[],
  produtores: Producer[],
  filtros: FiltrosCatalogo,
): Product[] {
  const busca = filtros.busca.toLowerCase().trim()

  const porId = new Map(produtores.map((produtor) => [produtor.id, produtor]))

  const minimo =
    filtros.precoMinimo === ""
      ? -Infinity
      : Number(filtros.precoMinimo.replace(",", "."))

  const maximo =
    filtros.precoMaximo === ""
      ? Infinity
      : Number(filtros.precoMaximo.replace(",", "."))

  return produtos.filter(
    (produto) =>
      (filtros.categorias.length === 0 ||
        filtros.categorias.includes(produto.category)) &&
      produto.price >= minimo &&
      produto.price <= maximo &&
      (!busca ||
        [
          produto.name,
          produto.type,
          produto.category,
          porId.get(produto.producerId)?.name || "",
        ]

          .some((texto) => texto.toLowerCase().includes(busca))),
  )
}

export function ordenarProdutos(
  produtos: Product[],
  ordem: OrdemProdutos,
): Product[] {
  if (ordem === "price-ascending")
    return [...produtos].sort((a, b) => a.price - b.price)

  if (ordem === "price-descending")
    return [...produtos].sort((a, b) => b.price - a.price)

  return ordenarPorMaisRecentes(produtos)
}
