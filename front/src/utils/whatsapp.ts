import { normalizarTelefone } from "./validacao"

import { Producer } from "../types"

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
