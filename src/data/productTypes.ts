export const PRODUCT_CATEGORIES = ["Verdura", "Fruta", "Artesanal", "Hortaliças", "Cereais", "Grãos"] as const
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number]

// Lista da versão 73840c5 do backend da equipe; sem conexão com a API.
export const CATEGORY_BY_TYPE = {
  Milho: "Cereais",
  Maracujá: "Fruta",
  Quiabo: "Hortaliças",
  Feijão: "Grãos",
  "Cheiro-verde": "Verdura",
  Farinha: "Cereais",
  "Polpa de fruta": "Artesanal",
  Banana: "Fruta",
  Macaxeira: "Hortaliças",
  Pimenta: "Hortaliças",
  Doce: "Artesanal",
} as const satisfies Record<string, ProductCategory>
export const PRODUCT_TYPES = Object.keys(CATEGORY_BY_TYPE) as (keyof typeof CATEGORY_BY_TYPE)[]

export function categoryForType(type: string): ProductCategory | undefined {
  return Object.prototype.hasOwnProperty.call(CATEGORY_BY_TYPE, type)
    ? CATEGORY_BY_TYPE[type as keyof typeof CATEGORY_BY_TYPE] : undefined
}
