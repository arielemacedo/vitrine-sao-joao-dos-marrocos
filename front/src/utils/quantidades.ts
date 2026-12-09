import { ProductUnit } from "../types"

export function quantidadeValida(value: number, unit: ProductUnit): boolean {
  if (!Number.isFinite(value) || value <= 0 || value > 999) return false

  return unit === "UN"
    ? Number.isInteger(value)
    : Math.abs(value * 1000 - Math.round(value * 1000)) < 1e-6
}

export function passoQuantidade(unit: ProductUnit): number {
  return unit === "KG" ? 0.5 : 1
}

export function arredondarQuantidade(value: number): number {
  return Math.round(value * 1000) / 1000
}

export function formatarQuantidade(value: number): string {
  return value.toLocaleString("pt-BR", {
    maximumFractionDigits: 3,

    useGrouping: false,
  })
}

export function calcularSubtotal(price: number, quantity: number): number {
  return (
    Math.round((Math.round(price * 100) * Math.round(quantity * 1000)) / 1000) /
    100
  )
}

export function somarValoresMonetarios(valores: number[]): number {
  return (
    valores.reduce((centavos, valor) => centavos + Math.round(valor * 100), 0) /
    100
  )
}
