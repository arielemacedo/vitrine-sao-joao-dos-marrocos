import { formatCurrency } from "./format"
import { formatQuantity, itemSubtotal, validQuantity } from "./quantity"
import { normalizePhone } from "./validation"
import { CartItem, Producer } from "../types"

export function generateProducerWhatsAppUrl(
  producer: Producer,
  clientName: string,
  items: CartItem[],
): string {
  const producerItems = items.filter((item) => item.product.producerId === producer.id && item.product.status === "Ativo" && validQuantity(item.quantity, item.product.unit))
  if (producerItems.length === 0) return ""

  const total = producerItems.reduce(
    (sum, item) => sum + itemSubtotal(item.product.price, item.quantity),
    0,
  )

  const itemsText = producerItems
    .map((item) => {
      const subtotal = itemSubtotal(item.product.price, item.quantity)
      const quantity = item.product.unit === "KG" ? `${formatQuantity(item.quantity)} kg` : `${item.quantity}x`
      const label = `${quantity} ${item.product.name}`
      const dots = ".".repeat(Math.max(3, 30 - label.length))
      return `${label} ${dots} ${formatCurrency(subtotal)}`
    })
    .join("\n")

  const fullPhone = normalizePhone(producer.phone)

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

export function generateDirectContactWhatsAppUrl(producer: Producer): string {
  let fullPhone: string
  try { fullPhone = normalizePhone(producer.phone) } catch { return "" }
  const msg = `Olá, *${producer.name}*! Vim através da Vitrine da *Associação São João dos Marrocos* e gostaria de informações sobre seus produtos rurais.`
  return `https://wa.me/${fullPhone}?text=${encodeURIComponent(msg)}`
}
