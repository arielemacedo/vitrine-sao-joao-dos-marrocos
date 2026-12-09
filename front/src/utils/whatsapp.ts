import { formatCurrency } from "./format"

import {
  formatarQuantidade,
  calcularSubtotal,
  quantidadeValida,
  somarValoresMonetarios,
} from "./quantidades"

import { normalizarTelefone } from "./validacao"

import { CartItem, Producer } from "../types"

export function gerarLinkPedidoWhatsApp(
  producer: Producer,

  clientName: string,

  items: CartItem[],
): string {
  const producerItems = items.filter(
    (item) =>
      item.product.producerId === producer.id &&
      item.product.status === "Ativo" &&
      quantidadeValida(item.quantity, item.product.unit),
  )

  if (producerItems.length === 0) return ""

  const total = somarValoresMonetarios(
    producerItems.map((item) =>
      calcularSubtotal(item.product.price, item.quantity),
    ),
  )

  const itemsText = producerItems

    .map((item) => {
      const subtotal = calcularSubtotal(item.product.price, item.quantity)

      const quantity =
        item.product.unit === "KG"
          ? `${formatarQuantidade(item.quantity)} kg`
          : `${item.quantity}x`

      const label = `${quantity} ${item.product.name}`

      const dots = ".".repeat(Math.max(3, 30 - label.length))

      return `${label} ${dots} ${formatCurrency(subtotal)}`
    })

    .join("\n")

  const fullPhone = normalizarTelefone(producer.phone)

  if (!clientName.trim()) return ""

  const message = `Olá! Tudo bem? 😊

Gostaria de fazer um pedido:

*Nome:* ${clientName.trim()}

━━━━━━━━━━━━━━
*RESUMO DO PEDIDO*

${itemsText}

━━━━━━━━━━━━━━
*TOTAL: ${formatCurrency(total)}*

Como podemos combinar a entrega ou retirada e o pagamento?

Obrigada pela atenção! 💚`

  return `https://wa.me/${fullPhone}?text=${encodeURIComponent(message)}`
}

export function gerarLinkContatoWhatsApp(producer: Producer): string {
  let fullPhone: string

  try {
    fullPhone = normalizarTelefone(producer.phone)
  } catch {
    return ""
  }

  const msg = `Olá, *${producer.name}*! Vim através da Vitrine da *Associação São João dos Marrocos* e gostaria de informações sobre seus produtos rurais.`

  return `https://wa.me/${fullPhone}?text=${encodeURIComponent(msg)}`
}
