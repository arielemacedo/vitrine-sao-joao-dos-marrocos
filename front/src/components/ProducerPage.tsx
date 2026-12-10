import associationLogo from "../assets/logo-associacao.png"
import { applyImageFallback } from "../utils/imageFallback"
import React from "react"
import { Producer, Product } from "../types"
import { ProductCard } from "./ProductCard"
import { ArrowLeft, Phone, MessageCircle, Sparkles, CheckCircle2 } from "lucide-react"
import { gerarLinkContatoWhatsApp } from "../utils/whatsapp"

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

  return (
    <div className="producer-page animate-in fade-in duration-300 pb-20">
      {/* Top Breadcrumb navigation */}
      <div className="bg-[#f0f5ed] border-b border-[#dfe4dc] py-3.5">
        <div className="shell flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#173f2a] hover:text-[#0b2d1d] transition-colors cursor-pointer"
          >
            <ArrowLeft size={16} />
            <span>Voltar para a vitrine principal</span>
          </button>
        </div>
      </div>

      {/* Producer Hero Profile Header */}
      <section className="bg-gradient-to-b from-[#f8f4eb] to-[#fffdf8] border-b border-[#dfe4dc] py-8 sm:py-10">
        <div className="shell">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-6 sm:gap-8">
            {/* Avatar / Portrait */}
            <div className="relative shrink-0">
              <img
                src={producer.avatar}
                onError={e => applyImageFallback(e.currentTarget, producer.avatar, associationLogo)}
                alt={producer.name}
                className="w-24 h-24 sm:w-32 sm:h-32 rounded-full object-cover shadow-md border-4 border-white"
              />
              <span
                className="absolute bottom-1 right-1 bg-[#3f7449] text-white p-1 rounded-full shadow"
                title="Produtor Verificado"
              >
                <CheckCircle2 size={16} />
              </span>
            </div>

            {/* Info */}
            <div className="flex-1 text-center md:text-left">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-[#dfe9dc] text-[#173f2a] text-[11px] font-bold rounded-full uppercase tracking-wider mb-2">
                <Sparkles size={12} />
                Produtor Rural Associado
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#0b2d1d] mb-1.5">
                {producer.name}
              </h1>
              {producer.bio && (
                <p className="text-[#677269] max-w-2xl text-xs sm:text-sm leading-relaxed mb-3">
                  {producer.bio}
                </p>
              )}

              {/* Contact info (RF04) */}
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 text-xs mt-2">
                <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-lg border border-[#dfe4dc] text-[#18231d]">
                  <Phone size={14} className="text-[#3f7449]" />
                  <span className="font-medium">WhatsApp:</span>
                  <span className="font-bold text-[#173f2a]">{producer.phone}</span>
                </div>

                <a
                  href={directWhatsAppUrl || undefined}
                  aria-disabled={!directWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 bg-[#25D366] hover:bg-[#20ba59] text-white font-bold px-3 py-1.5 rounded-lg shadow-xs transition-transform hover:scale-[1.02]"
                >
                  <MessageCircle size={15} />
                  <span>Conversar no WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Producer's Product Listing (RF04) */}
      <section className="shell py-8">
        <div className="flex flex-col sm:flex-row items-baseline justify-between gap-2 mb-6 pb-3 border-b border-[#dfe4dc]">
          <div>
            <span className="kicker">Catálogo Exclusivo</span>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#173f2a]">
              Colheita e Produtos de {producer.name}
            </h2>
          </div>
          <span className="text-xs font-medium text-[#677269]">
            {producerActiveProducts.length}{" "}
            {producerActiveProducts.length === 1 ? "produto ativo disponível" : "produtos ativos disponíveis"}
          </span>
        </div>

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
              />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
