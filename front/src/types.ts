import type { ProductCategory } from "./data/tiposProduto"

export type { ProductCategory } from "./data/tiposProduto"

export type ProductUnit = "KG" | "UN"

export type ProductStatus = "Ativo" | "Inativo"

export interface ProductImageAttribution {
  author: string

  license: string

  sourceUrl: string

  licenseUrl: string
}

export interface Producer {
  admin?: boolean

  authorized?: boolean

  createdAt?: string

  id: string

  name: string

  email?: string

  password?: string

  phone: string // Formato WhatsApp com DDD, ex: "89999123456"


  bio?: string

  avatar: string

  avatarAttribution?: ProductImageAttribution

  coverImage?: string

  location?: string // Opcional: localidade/comunidade, exibida no perfil se existir
}

export interface Product {
  createdAt?: string

  id: string

  producerId: string

  name: string

  type: string // ex: "Banana Prata", "Couve Folha", "Doce de Buriti"

  category: ProductCategory

  price: number

  unit: ProductUnit

  description?: string

  image: string

  imageAttribution?: ProductImageAttribution

  status: ProductStatus
}

export interface CartItem {
  product: Product

  quantity: number
}
