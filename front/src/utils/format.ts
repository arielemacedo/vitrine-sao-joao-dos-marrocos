import { ProductUnit } from "../types"

export function formatUnit(unit: ProductUnit): string {
  return unit === "KG" ? "kg" : "un."
}

export function formatCurrency(value: number): string {
  return value.toLocaleString("pt-BR", {
    style: "currency",

    currency: "BRL",
  })
}

export function obterIniciais(nome: string): string {
  return nome

    .trim()

    .split(/\s+/)

    .slice(0, 2)

    .map((parte) => parte[0] || "")

    .join("")

    .toLocaleUpperCase("pt-BR")
}
