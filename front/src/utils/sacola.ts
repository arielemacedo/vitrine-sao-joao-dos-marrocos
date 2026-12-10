import { CartItem, Product, Producer } from "../types"

import {
  arredondarQuantidade,
  quantidadeValida,
  calcularSubtotal,
  somarValoresMonetarios,
} from "./quantidades"

export type ItensSacola = Record<string, number>

export function chaveDaSacola(contaId: string | null): string {
  return contaId ? `marrocos_cart:conta:${contaId}` : "marrocos_cart"
}

export function carregarSacola(
  contaId: string | null,
  produtos?: Product[],
): ItensSacola {
  try {
    const dados = JSON.parse(
      localStorage.getItem(chaveDaSacola(contaId)) || "{}",
    )

    return dados && typeof dados === "object" && !Array.isArray(dados)
      ? produtos ? removerItensIndisponiveis(dados, produtos)
        : Object.fromEntries(Object.entries(dados).filter((entrada): entrada is [string, number] => Boolean(entrada[0]) && typeof entrada[1] === "number" && quantidadeValida(entrada[1], "KG")))
      : {}
  } catch {
    return {}
  }
}

export function definirQuantidadeNaSacola(
  sacola: ItensSacola,
  produto: Product,
  quantidade: number,
): ItensSacola {
  if (produto.status !== "Ativo" || !Number.isFinite(quantidade)) return sacola

  if (quantidade > 0 && !quantidadeValida(quantidade, produto.unit))
    return sacola

  if (quantidade > 0) return { ...sacola, [produto.id]: quantidade }

  const atualizada = { ...sacola }

  delete atualizada[produto.id]

  return atualizada
}

export function alterarQuantidadeNaSacola(
  sacola: ItensSacola,
  produto: Product,
  variacao: number,
): ItensSacola {
  if (!Number.isFinite(variacao)) return sacola

  return definirQuantidadeNaSacola(
    sacola,
    produto,
    arredondarQuantidade((sacola[produto.id] || 0) + variacao),
  )
}

export function chaveNomeCliente(contaId: string | null): string {
  return contaId
    ? `marrocos_client_name:conta:${contaId}`
    : "marrocos_client_name"
}

export function carregarNomeCliente(contaId: string | null): string {
  try {
    return localStorage.getItem(chaveNomeCliente(contaId)) || ""
  } catch {
    return ""
  }
}

export function obterItensDisponiveis(
  cart: Record<string, number>,
  products: Product[],
): CartItem[] {
  const productsById = new Map(products.map((product) => [product.id, product]))

  return Object.entries(cart).flatMap(([id, quantity]) => {
    const product = productsById.get(id)

    return product?.status === "Ativo" &&
      quantidadeValida(quantity, product.unit)
      ? [{ product, quantity }]
      : []
  })
}

export function removerItensIndisponiveis(
  cart: Record<string, number>,
  products: Product[],
): Record<string, number> {
  const items = obterItensDisponiveis(cart, products)

  return items.length === Object.keys(cart).length
    ? cart
    : Object.fromEntries(items.map((item) => [item.product.id, item.quantity]))
}

export interface GrupoSacola {
  producer: Producer
  items: CartItem[]
  subtotal: number
}

export function agruparItensPorProdutor(
  itens: CartItem[],
  produtores: Producer[],
): GrupoSacola[] {
  const porProdutor = new Map<string, CartItem[]>()

  for (const item of itens) {
    const grupo = porProdutor.get(item.product.producerId) || []

    grupo.push(item)

    porProdutor.set(item.product.producerId, grupo)
  }

  return produtores.flatMap((producer) => {
    const items = porProdutor.get(producer.id)

    return items
      ? [
          {
            producer,
            items,
            subtotal: somarValoresMonetarios(
              items.map((item) =>
                calcularSubtotal(item.product.price, item.quantity),
              ),
            ),
          },
        ]
      : []
  })
}
