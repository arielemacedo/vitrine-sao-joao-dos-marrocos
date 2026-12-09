import { useEffect, useState } from "react"
import { ProductUnit } from "../types"
import { formatQuantity, validQuantity } from "../utils/quantity"

interface Props {
  quantity: number
  unit: ProductUnit
  name: string
  onCommit: (value: number) => void
  className?: string
}
export function QuantityValue({ quantity, unit, name, onCommit, className }: Props) {
  const [draft, setDraft] = useState(formatQuantity(quantity))
  useEffect(() => { setDraft(formatQuantity(quantity)) }, [quantity])
  if (unit === "UN") return <span className={className} aria-live="polite">{quantity}</span>
  const commit = () => {
    const text = draft.trim().replace(",", ".")
    const value = Number(text)
    if (/^\d+(?:\.\d{1,3})?$/.test(text) && validQuantity(value, unit)) onCommit(value)
    else setDraft(formatQuantity(quantity))
  }
  return <input type="text" inputMode="decimal" aria-label={`Quantidade em kg de ${name}`}
    title="Quantidade em kg, de 0,001 a 999, com até três casas decimais"
    className={`quantity-kg-input ${className || ""}`} value={draft}
    onChange={event => setDraft(event.target.value)} onBlur={commit}
    onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); event.currentTarget.blur() } }} />
}
