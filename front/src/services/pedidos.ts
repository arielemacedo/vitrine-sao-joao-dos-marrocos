import { chamarApi } from "./api"

export interface ItemPedidoApi {
  produtoId: string
  nome: string
  unidade: "KG" | "UN"
  preco: number
  quantidade: number
  subtotal: number
}

export interface PedidoProdutorApi {
  produtor: { id: string; nome: string }
  itens: ItemPedidoApi[]
  total: number
  mensagem: string
  urlWhatsapp: string
}

export interface ItemIndisponivelApi {
  produtoId: string
  quantidade: number
  motivo: "INEXISTENTE" | "INATIVO" | "QUANTIDADE_INVALIDA"
}

export interface RespostaPedidoApi {
  pedidos: PedidoProdutorApi[]
  itensIndisponiveis: ItemIndisponivelApi[]
}

/**
 * RF14: o backend recalcula preços, valida quantidades e monta a mensagem e o
 * link do WhatsApp. O front envia só `produtoId` e `quantidade`.
 */
export async function gerarPedidoWhatsApp(
  nomeCliente: string,
  itens: { produtoId: string; quantidade: number }[],
): Promise<RespostaPedidoApi> {
  const resposta = await chamarApi<RespostaPedidoApi>("/pedidos/whatsapp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nomeCliente: nomeCliente.trim(), itens }),
  })
  if (!Array.isArray(resposta?.pedidos) || !Array.isArray(resposta.itensIndisponiveis)) {
    throw new Error("A API retornou um pedido inválido. Tente novamente.")
  }
  return resposta
}
