export function interpretarPrecoProduto(value: string): number {
  const normalized = value.trim().replace(",", ".")

  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return NaN

  const price = Number(normalized)

  return Number.isFinite(price) &&
    price > 0 &&
    Number.isSafeInteger(Math.round(price * 100))
    ? price
    : NaN
}

export function normalizarTelefone(value: string): string {
  const digits = value.replace(/\D/g, "")

  const local =
    digits.length >= 12 && digits.startsWith("55") ? digits.slice(2) : digits

  if (!/^[1-9]{2}(?:[2-5]\d{7}|9\d{8})$/.test(local)) {
    throw new Error(
      "Informe um WhatsApp válido com DDD, por exemplo (86) 99441-9240.",
    )
  }

  return `55${local}`
}
