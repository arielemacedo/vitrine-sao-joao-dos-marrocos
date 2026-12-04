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
  const producerItems = items.filter((item) => item.product.producerId === producer.id)
  if (producerItems.length === 0) return ""

  const total = producerItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  )

  const itemsText = producerItems
    .map((item) => {
      const subtotal = item.product.price * item.quantity
      return `• *${item.product.name}* (${item.product.type || item.product.category})\n  Quant.: ${item.quantity} ${formatUnit(item.product.unit)} × ${formatCurrency(item.product.price)} = *${formatCurrency(subtotal)}*`
    })
    .join("\n\n")

  const rawPhone = cleanPhone(producer.phone)
  // Ensure country code 55
  const fullPhone = rawPhone.startsWith("55") ? rawPhone : `55${rawPhone}`

  const message = `🌿 *Pedido - Associação São João dos Marrocos* 🌿

Olá, *${producer.name}*!
Meu nome é *${clientName.trim()}* e montei o seguinte pedido diretamente pela Vitrine Digital da Associação:

📋 *ITENS ESCOLHIDOS:*
${itemsText}

───────────────────
💰 *VALOR TOTAL DO PEDIDO: ${formatCurrency(total)}*
───────────────────

Gostaria de confirmar a disponibilidade dos itens e combinar os detalhes de retirada/entrega e a forma de pagamento! 😊`

  return `https://wa.me/${fullPhone}?text=${encodeURIComponent(message)}`
}

export function generateDirectContactWhatsAppUrl(producer: Producer): string {
  const rawPhone = cleanPhone(producer.phone)
  const fullPhone = rawPhone.startsWith("55") ? rawPhone : `55${rawPhone}`
  const msg = `Olá, *${producer.name}*! Vim através da Vitrine da *Associação São João dos Marrocos* e gostaria de informações sobre seus produtos rurais.`
  return `https://wa.me/${fullPhone}?text=${encodeURIComponent(msg)}`
}
