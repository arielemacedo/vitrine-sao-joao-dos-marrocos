import { Producer } from "../types"

import { INITIAL_PRODUCERS } from "./mockData"

import { localCatalogImage } from "./catalogImages"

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

export function salvarProdutores(producers: Producer[]): void {
  localStorage.setItem("marrocos_producers", JSON.stringify(producers))
}

export function carregarProdutores(): Producer[] {
  try {
    const saved = localStorage.getItem("marrocos_producers")

    if (!saved) return INITIAL_PRODUCERS

    let migrated = false

    const dados = JSON.parse(saved) as Producer[]
    const semDemosAdmin = dados.filter(producer =>
      !["demo-admin", "demo-pending-1", "demo-pending-2"].includes(producer.id),
    )
    migrated = semDemosAdmin.length !== dados.length
    const producers = semDemosAdmin.map((producer) => {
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

    if (migrated) {
      try {
        localStorage.setItem("marrocos_producers", JSON.stringify(producers))
      } catch {
        /* Preserva os dados carregados. */
      }
    }

    return producers
  } catch {
    return INITIAL_PRODUCERS
  }
}
