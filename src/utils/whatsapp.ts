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
      return `• ${item.quantity} ${formatUnit(item.product.unit)} de ${item.product.name} — ${formatCurrency(subtotal)}`
    })
    .join("\n")

  const fullPhone = normalizePhone(producer.phone)

  if (!clientName.trim()) return ""
  const message = `Olá, ${producer.name}! Tudo bem? Meu nome é *${clientName.trim()}*. Vi seus produtos na vitrine da associação e tenho interesse em:

*Meu pedido*
${itemsText}

*Total: ${formatCurrency(total)}*

Está disponível? Como funciona a entrega ou retirada e quais são as formas de pagamento?`

  return `https://wa.me/${fullPhone}?text=${encodeURIComponent(message)}`
}

export function generateDirectContactWhatsAppUrl(producer: Producer): string {
  let fullPhone: string
  try { fullPhone = normalizePhone(producer.phone) } catch { return "" }
  const msg = `Olá, *${producer.name}*! Vim através da Vitrine da *Associação São João dos Marrocos* e gostaria de informações sobre seus produtos rurais.`
  return `https://wa.me/${fullPhone}?text=${encodeURIComponent(msg)}`
}
