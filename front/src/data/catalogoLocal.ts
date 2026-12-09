import { DEMO_APPLICATIONS } from "./adminDemo"

import { Product, Producer } from "../types"

import { INITIAL_PRODUCTS, INITIAL_PRODUCERS } from "./mockData"

import { obterCategoriaDoTipo } from "./tiposProduto"

import { localCatalogImage } from "./catalogImages"

const LEGACY_DEFAULT_IMAGES: Record<string, string> = {
  "p-1":
    "https://images.unsplash.com/photo-1524179091875-bf99a9a6fa57?auto=format&fit=crop&w=800&q=80",

  "p-4":
    "https://images.unsplash.com/photo-1588879462716-16057ceec585?auto=format&fit=crop&w=800&q=80",

  "p-6":
    "https://images.unsplash.com/photo-1550258987-190a2d41a8ba?auto=format&fit=crop&w=800&q=80",

  "p-7":
    "https://images.unsplash.com/photo-1617112848923-cc2234396a8d?auto=format&fit=crop&w=800&q=80",

  "p-8":
    "https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?auto=format&fit=crop&w=800&q=80",

  "p-9":
    "https://images.unsplash.com/photo-1582293041079-7814c2f12063?auto=format&fit=crop&w=800&q=80",

  "p-10":
    "https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=800&q=80",

  "p-11":
    "https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&w=800&q=80",

  "p-12":
    "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80",

  "p-13":
    "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=80",

  "p-14":
    "https://images.unsplash.com/photo-1627483262268-9c2b5b2834b5?auto=format&fit=crop&w=800&q=80",
}

const LEGACY_PRODUCER_AVATARS: Record<string, string[]> = {
  "prod-1": [
    "https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=400&q=80",

    "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80",

    "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/70/Farmer_%28202116649%29.jpeg/500px-Farmer_%28202116649%29.jpeg",
  ],

  "prod-2": [
    "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80",

    "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80",

    "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a6/Agricultora_da_Baixada_Maranhense.jpg/500px-Agricultora_da_Baixada_Maranhense.jpg",
  ],

  "prod-3": [
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",

    "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80",

    "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/91/Campesino_Venezolano%2C_Edo._Yaracuy.jpg/500px-Campesino_Venezolano%2C_Edo._Yaracuy.jpg",
  ],
}

export function salvarProdutos(products: Product[]): void {
  localStorage.setItem("marrocos_products", JSON.stringify(products))
}

export function salvarProdutores(producers: Producer[]): void {
  localStorage.setItem("marrocos_producers", JSON.stringify(producers))
}

export function carregarProdutos(): Product[] {
  try {
    const saved = localStorage.getItem("marrocos_products")

    if (!saved) return INITIAL_PRODUCTS

    let migrated = false

    const products = (JSON.parse(saved) as Product[]).map((product) => {
      // Migra apenas categorias; preserva os produtos e tipos antigos.

      const category =
        obterCategoriaDoTipo(product.type) ||
        (["Doces", "Polpas"].includes(product.category)
          ? "Artesanal"
          : product.type.toLocaleLowerCase("pt-BR").startsWith("feijão")
            ? "Grãos"
            : product.category)

      if (category !== product.category) {
        migrated = true
        product = { ...product, category }
      }

      const initialProduct = INITIAL_PRODUCTS.find(
        (initial) => initial.id === product.id,
      )

      if (
        initialProduct &&
        LEGACY_DEFAULT_IMAGES[product.id] === product.image
      ) {
        migrated = true

        return {
          ...product,

          image: initialProduct.image,

          imageAttribution: initialProduct.imageAttribution,
        }
      }

      const image = localCatalogImage(product.image)

      if (image !== product.image) {
        migrated = true
        return { ...product, image }
      }

      return product
    })

    if (migrated) {
      try {
        localStorage.setItem("marrocos_products", JSON.stringify(products))
      } catch {
        /* Mantém os dados carregados se o armazenamento estiver cheio. */
      }
    }

    return products
  } catch {
    return INITIAL_PRODUCTS
  }
}

export function carregarProdutores(): Producer[] {
  try {
    const saved = localStorage.getItem("marrocos_producers")

    if (!saved) return [...INITIAL_PRODUCERS, ...DEMO_APPLICATIONS]

    let migrated = false

    const producers = (JSON.parse(saved) as Producer[]).map((producer) => {
      const legacyPhones: Record<string, string> = {
        "prod-1": "89999123456",

        "prod-3": "89994433221",
      }

      if (producer.phone === legacyPhones[producer.id]) {
        const updatedPhone = INITIAL_PRODUCERS.find(
          (initial) => initial.id === producer.id,
        )?.phone

        if (updatedPhone) {
          producer = { ...producer, phone: updatedPhone }

          migrated = true
        }
      }

      const initialProducer = INITIAL_PRODUCERS.find(
        (initial) => initial.id === producer.id,
      )

      const legacyAvatars = LEGACY_PRODUCER_AVATARS[producer.id]

      const avatarLocal = localCatalogImage(producer.avatar)

      const coverImage = producer.coverImage
        ? localCatalogImage(producer.coverImage)
        : undefined

      if (
        avatarLocal !== producer.avatar ||
        coverImage !== producer.coverImage
      ) {
        migrated = true

        producer = { ...producer, avatar: avatarLocal, coverImage }
      }

      if (!initialProducer || !legacyAvatars) return producer

      const avatarWasUpdated = legacyAvatars.includes(producer.avatar)

      const avatar = avatarWasUpdated ? initialProducer.avatar : producer.avatar

      if (!avatarWasUpdated) {
        return producer
      }

      migrated = true

      const updatedProducer = { ...producer, avatar }

      delete updatedProducer.avatarAttribution

      return updatedProducer
    })

    const seededProducer = INITIAL_PRODUCERS.find(
      (producer) => producer.id === "prod-4",
    )

    if (
      seededProducer &&
      !producers.some((producer) => producer.id === seededProducer.id)
    ) {
      producers.push(seededProducer)

      migrated = true
    }

    for (const application of DEMO_APPLICATIONS) {
      if (!producers.some((producer) => producer.id === application.id)) {
        producers.push(application)
        migrated = true
      }
    }

    if (migrated) {
      try {
        localStorage.setItem("marrocos_producers", JSON.stringify(producers))
      } catch {
        /* Preserva os dados carregados. */
      }
    }

    return producers
  } catch {
    return [...INITIAL_PRODUCERS, ...DEMO_APPLICATIONS]
  }
}
