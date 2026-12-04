import React from "react"
import { Product, Producer } from "../types"
import { formatUnit, formatCurrency } from "../utils/whatsapp"
import { Plus, Minus, Trash2, UserRound } from "lucide-react"

const FALLBACK_PRODUCT_IMAGE =
  "https://images.unsplash.com/photo-1622206151226-18ca2c9ab4a1?auto=format&fit=crop&w=800&q=80"
const FALLBACK_HERB_IMAGE =
  "https://images.unsplash.com/photo-1518843875459-f738682238a6?auto=format&fit=crop&w=800&q=80"
const FALLBACK_LEAFY_IMAGE =
  "https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=800&q=80"

interface ProductCardProps {
  product: Product
  producer?: Producer
  onSelectProducer: (producerId: string) => void
  onAddToCart: (product: Product) => void
  onUpdateQuantity: (productId: string, delta: number) => void
  onRemoveItem: (productId: string) => void
  onOpenDetail: (product: Product) => void
  cartQuantity: number
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  producer,
  onSelectProducer,
  onAddToCart,
  onUpdateQuantity,
  onRemoveItem,
  onOpenDetail,
  cartQuantity,
}) => {
  const isAdded = cartQuantity > 0

  return (
    <article
      onClick={() => onOpenDetail(product)}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          onOpenDetail(product)
        }
      }}
      role="button"
      tabIndex={0}
      className={`product-card group flex flex-col justify-between bg-white rounded-xl border transition-all ${
        isAdded
          ? "border-[#2E7D32] ring-2 ring-[#2E7D32]/25 shadow-xs"
          : "border-[#dfe4dc] hover:border-[#c96742]/50 hover:shadow-md"
      }`}
    >
      <div>
        <div className="product-image-wrap relative overflow-hidden aspect-[4/3] bg-[#f0f5ed]">
          <img
            alt={product.name}
            className="product-image w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            src={product.image}
            loading="lazy"
            onError={(event) => {
              const image = event.currentTarget
              if (image.dataset.fallbackApplied !== "true") {
                image.dataset.fallbackApplied = "true"
                const normalizedType = product.type.toLowerCase()
                image.src =
                  normalizedType.includes("coentro") ||
                  normalizedType.includes("cebolinha")
                    ? FALLBACK_HERB_IMAGE
                    : normalizedType.includes("couve") ||
                        normalizedType.includes("folha")
                      ? FALLBACK_LEAFY_IMAGE
                      : FALLBACK_PRODUCT_IMAGE
              }
            }}
          />
          {product.imageAttribution && (
            <div className="product-image-attribution">
              <a
                href={product.imageAttribution.sourceUrl}
                onClick={(event) => event.stopPropagation()}
                rel="noreferrer"
                target="_blank"
              >
                Foto: {product.imageAttribution.author}
              </a>
              <span aria-hidden="true"> · </span>
              <a
                href={product.imageAttribution.licenseUrl}
                onClick={(event) => event.stopPropagation()}
                rel="noreferrer"
                target="_blank"
              >
                {product.imageAttribution.license}
              </a>
            </div>
          )}
        </div>

        <div className="product-info px-3.5 py-3 sm:px-4 sm:py-3.5">
          <h3 className="mb-1 h-11 overflow-hidden font-sans text-base sm:text-lg font-bold uppercase text-[#18231d] leading-tight break-words line-clamp-2">
            {product.name}
          </h3>

          <div className="flex items-baseline gap-1">
            <strong className="text-xl sm:text-2xl text-[#2E7D32] font-sans font-bold">
              {formatCurrency(product.price)}
            </strong>
            <span className="text-xs text-[#677269]">
              / {formatUnit(product.unit)}
            </span>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onSelectProducer(product.producerId)
            }}
            className="producer-link mt-1 flex h-5 max-w-full items-center gap-1.5 text-left font-bold text-[#9e4624] underline underline-offset-2 hover:text-[#173f2a] transition-colors cursor-pointer truncate"
            title={`Ver loja de ${producer?.name || "Produtor"}`}
          >
            <UserRound size={14} className="shrink-0 text-[#2E7D32]" />
            <span className="truncate">
              {producer?.name || "Produtor Local"}
            </span>
          </button>
        </div>
      </div>

      <div className="px-3.5 pb-3.5 pt-1 sm:px-4 sm:pb-4">
        <div className="product-bottom flex flex-col gap-2">
          {!isAdded ? (
            <div className="flex justify-center w-full">
              <button
                type="button"
                className="w-full py-1.5 px-3 rounded-lg font-bold text-xs bg-[#2E7D32] hover:bg-[#245F28] text-white flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer active:scale-98 tracking-wide"
                onClick={(e) => {
                  e.stopPropagation()
                  onAddToCart(product)
                }}
                title="Adicionar à sacola"
              >
                <span className="text-white">Adicionar</span>
              </button>
            </div>
          ) : (
            /* Controles no estilo da Sacola (CartDrawer) */
            <div className="flex justify-center w-full">
              <div className="product-quantity-picker"
                role="group" aria-label={`Quantidade de ${product.name}`}
                onClick={event => event.stopPropagation()}>
                <div className="product-quantity-stepper">
                  <button type="button"
                    onClick={() => cartQuantity === 1 ? onRemoveItem(product.id) : onUpdateQuantity(product.id, -1)}
                    className="product-quantity-action"
                    aria-label={cartQuantity === 1 ? `Remover ${product.name}` : `Diminuir quantidade de ${product.name}`}>
                    {cartQuantity === 1 ? <Trash2 size={14} /> : <Minus size={12} strokeWidth={2.5} />}
                  </button>
                  <span className="product-quantity-count" aria-live="polite">{cartQuantity}</span>
                  <button type="button" onClick={() => onUpdateQuantity(product.id, 1)}
                    className="product-quantity-action"
                    aria-label={`Aumentar quantidade de ${product.name}`}>
                    <Plus size={12} strokeWidth={2.5} />
                  </button>
                </div>
                {cartQuantity > 1 && <button type="button" onClick={() => onRemoveItem(product.id)}
                  className="product-quantity-action product-quantity-remove"
                  aria-label={`Remover ${product.name}`}>
                  <Trash2 size={14} className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </button>}
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  )
}
