export type ProductCategory = "Verdura" | "Fruta" | "Doces" | "Hortaliças" | "Polpas" | "Cereais"

export type ProductUnit = "KG" | "UN"

export type ProductStatus = "Ativo" | "Inativo"

export interface ProductImageAttribution {
  author: string
  license: string
  sourceUrl: string
  licenseUrl: string
}

export interface Producer {
  id: string
  name: string
  email: string
  password: string
  phone: string // Formato WhatsApp com DDD, ex: "89999123456"
  community: string
  bio?: string
  avatar: string
  avatarAttribution?: ProductImageAttribution
  coverImage?: string
}

export interface Product {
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
  tag?: string
}

export interface CartItem {
  product: Product
  quantity: number
}
