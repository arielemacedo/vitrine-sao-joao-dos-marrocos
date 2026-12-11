import React, { useState } from "react"
import { Producer, Product } from "../types"
import { ProductCard } from "./ProductCard"
import { ArrowLeft, MapPin } from "lucide-react"
import { gerarLinkContatoWhatsApp } from "../utils/whatsapp"
import { iniciais, primeiroNome, semFotoPropria } from "../utils/produtor"

interface ProducerPageProps {
  producer: Producer
  products: Product[]
  cart: Record<string, number>
  onBack: () => void
  onAddToCart: (product: Product) => void
  onUpdateQuantity: (productId: string, delta: number) => void
  onRemoveItem: (productId: string) => void
  onSelectProducer: (producerId: string) => void
  onOpenDetail: (product: Product) => void
}

export const ProducerPage: React.FC<ProducerPageProps> = ({
  producer,
  products,
  cart,
  onBack,
  onAddToCart,
  onUpdateQuantity,
  onRemoveItem,
  onSelectProducer,
  onOpenDetail,
}) => {
  // Only active products belonging to this producer (RN01, RF04)
  const producerActiveProducts = products.filter(
    (p) => p.producerId === producer.id && p.status === "Ativo",
  )

  const directWhatsAppUrl = gerarLinkContatoWhatsApp(producer)
  const firstName = primeiroNome(producer.name)

  // Falhas de carregamento caem no visual padrão (iniciais / gradiente)
  const [failedAvatar, setFailedAvatar] = useState<string | null>(null)
  const [failedCover, setFailedCover] = useState<string | null>(null)
  const showPhoto = !semFotoPropria(producer.avatar) && failedAvatar !== producer.avatar
  const showCover = !!producer.coverImage && failedCover !== producer.coverImage

  const location = producer.location?.trim()

  return (
    <div className="producer-page animate-in fade-in duration-300 pb-20">
      {/* Topo do perfil: banner no estilo do hero da vitrine + avatar sobreposto */}
      <section className="producer-hero">
        <div className="shell">
          <div className="compact-banner producer-hero-banner">
            {showCover ? (
              <>
                <img src={producer.coverImage} alt="" onError={() => setFailedCover(producer.coverImage ?? null)} />
                <div className="producer-hero-banner-shade" aria-hidden="true" />
              </>
            ) : (
              <div className="compact-banner-bg" aria-hidden="true" />
            )}
            {/* Mesmo botão do banner da página de produtores */}
            <div className="compact-banner-inner">
              <button type="button" onClick={onBack} className="producer-back-button">
                <ArrowLeft size={16} aria-hidden="true" />
                Voltar à vitrine
              </button>
            </div>
          </div>

          <div className="producer-hero-body">
            <div className="producer-hero-avatar">
              {showPhoto ? (
                <img
                  src={producer.avatar}
                  onError={() => setFailedAvatar(producer.avatar)}
                  alt={producer.name}
                />
              ) : (
                <span className="producer-hero-initials" role="img" aria-label={producer.name}>
                  {iniciais(producer.name)}
                </span>
              )}
            </div>

            <div className="producer-hero-info">
              <h1 className="producer-hero-name">{producer.name}</h1>

              {/* Informações opcionais: só aparecem se existirem no cadastro */}
              {location && (
                <p className="producer-hero-location">
                  <MapPin size={15} aria-hidden="true" />
                  <span>{location}</span>
                </p>
              )}
              {producer.bio && <p className="producer-hero-bio">{producer.bio}</p>}

              {/* Contact info (RF04) */}
              <a
                href={directWhatsAppUrl || undefined}
                aria-disabled={!directWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="producer-card-action producer-hero-whatsapp"
              >
                <span className="producer-hero-whatsapp-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                    <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z" />
                    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.83 9.83 0 0 0 12.04 2Zm0 18.15h-.01a8.23 8.23 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.23 8.25-8.23a8.2 8.2 0 0 1 5.83 2.42 8.18 8.18 0 0 1 2.41 5.83c0 4.54-3.7 8.23-8.24 8.23Z" />
                  </svg>
                </span>
                <span>{directWhatsAppUrl ? `Falar com ${firstName} no WhatsApp` : "WhatsApp indisponível"}</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Producer's Product Listing (RF04) */}
      <section className="shell producer-catalog">
        <h2 className="text-xl sm:text-2xl font-bold text-[#173f2a] mb-4 sm:mb-5">
          Produtos de {firstName}
        </h2>

        {producerActiveProducts.length === 0 ? (
          <div className="empty bg-[#f8f4eb] rounded-xl p-10 text-center border border-dashed border-[#dfe4dc]">
            <p className="text-xs text-[#677269] font-medium mb-3">
              No momento este produtor não possui outros produtos ativos na vitrine.
            </p>
            <button
              type="button"
              onClick={onBack}
              className="button button-primary text-xs inline-flex items-center gap-1.5"
            >
              <ArrowLeft size={14} />
              Ver produtos de outros produtores
            </button>
          </div>
        ) : (
          <div className="product-grid">
            {producerActiveProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                producer={producer}
                cartQuantity={cart[product.id] || 0}
                onAddToCart={onAddToCart}
                onUpdateQuantity={onUpdateQuantity}
                onRemoveItem={onRemoveItem}
                onSelectProducer={onSelectProducer}
                onOpenDetail={onOpenDetail}
                showProducer={false}
                compact
              />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
