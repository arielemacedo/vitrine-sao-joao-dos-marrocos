import { normalizePhone } from "./validation"
import { CartItem, Producer, ProductUnit } from "../types"

export function formatUnit(unit: ProductUnit): string {
  return unit === "KG" ? "kg" : "un."
}

export function formatCurrency(value: number): string {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  })
}

export function cleanPhone(phone: string): string {
  return phone.replace(/\D/g, "")
}

export function generateProducerWhatsAppUrl(
  producer: Producer,
  clientName: string,
  items: CartItem[],
): string {
  const producerItems = items.filter((item) => item.product.producerId === producer.id && item.product.status === "Ativo" && Number.isSafeInteger(item.quantity) && item.quantity > 0)
  if (producerItems.length === 0) return ""

  const total = producerItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  )

  const itemsText = producerItems
    .map((item) => {
      const subtotal = item.product.price * item.quantity
      const quantity = item.product.unit === "KG" ? `${item.quantity} kg` : `${item.quantity}x`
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
