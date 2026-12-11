import associationLogo from "../assets/logo-associacao.png"

// Pronomes de tratamento comuns no cadastro ("Seu João", "Dona Maria").
const TRATAMENTOS = new Set(["seu", "seo", "dona", "sr", "sr.", "sra", "sra.", "dr", "dr.", "dra", "dra."])

function palavras(nome: string): string[] {
  return nome.trim().split(/\s+/).filter(Boolean)
}

/** "Seu João Ferreira" → "Seu João"; "Ana Beatriz Souza" → "Ana". */
export function primeiroNome(nome: string): string {
  const partes = palavras(nome)
  if (partes.length === 0) return ""
  if (partes.length > 1 && TRATAMENTOS.has(partes[0].toLowerCase())) return `${partes[0]} ${partes[1]}`
  return partes[0]
}

/** "Seu João Ferreira" → "JF"; "Ana" → "A". Ignora tratamentos. */
export function iniciais(nome: string): string {
  let partes = palavras(nome)
  if (partes.length > 1 && TRATAMENTOS.has(partes[0].toLowerCase())) partes = partes.slice(1)
  if (partes.length === 0) return "?"
  const primeira = partes[0][0]
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : ""
  return (primeira + ultima).toLocaleUpperCase("pt-BR")
}

/** Sem foto própria: vazio, logo da associação ou a foto padrão do backend (padrao/perfil.webp). */
export function semFotoPropria(avatar: string | undefined): boolean {
  if (!avatar) return true
  if (avatar === associationLogo) return true
  return /\/padrao\/[^/]+$/.test(avatar.split("?")[0])
}
