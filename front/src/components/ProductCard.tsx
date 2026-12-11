import { applyImageFallback, productFallbackImage } from "../utils/imageFallback"
import { QuantityValue } from "./QuantityValue"
import { passoQuantidade } from "../utils/quantidades"
import React from "react"
import { Product, Producer } from "../types"
import { formatUnit, formatCurrency } from "../utils/format"
import { Plus, Minus, Trash2, UserRound } from "lucide-react"

interface ProductCardProps {
  product: Product
  producer?: Producer
  onSelectProducer: (producerId: string) => void
  onAddToCart: (product: Product) => void
  onUpdateQuantity: (productId: string, delta: number) => void
  onRemoveItem: (productId: string) => void
  onOpenDetail: (product: Product) => void
  cartQuantity: number
  /** Mostra o link com o nome do produtor (padrão: sim). Na página do produtor é redundante. */
  showProducer?: boolean
  /** Nome sem altura fixa de 2 linhas: preço logo abaixo do nome. */
  compact?: boolean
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
  showProducer = true,
  compact = false,
}) => {
  const estaNaSacola = cartQuantity > 0
  const passo = passoQuantidade(product.unit)
  const removerAoDiminuir = cartQuantity <= passo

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
        estaNaSacola
          ? "border-[#2E7D32] ring-2 ring-[#2E7D32]/25 shadow-xs"
          : "border-[#dfe4dc] hover:border-[#c96742]/50 hover:shadow-md"
      }`}
    >
      <div>
        <div className="product-image-wrap relative overflow-hidden aspect-square bg-[#f0f5ed]">
          <img
            alt={product.name}
            className="product-image w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            src={product.image}
            loading="lazy"
            onError={event => applyImageFallback(event.currentTarget, product.image, productFallbackImage(product.type))}
          />

        </div>

        <div className="product-info px-3.5 py-3 sm:px-4 sm:py-3.5">
          <h3 className={`product-name font-sans font-bold uppercase text-[#18231d] ${compact ? "h-auto!" : ""}`} title={product.name}>
            {product.name}
          </h3>

          <div className="product-price">
            <strong className="font-sans font-bold">
              {formatCurrency(product.price)}
            </strong>
            <span>
              / {formatUnit(product.unit)}
            </span>
          </div>

          {showProducer && <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onSelectProducer(product.producerId)
            }}
            className="producer-link mt-1 flex h-5 max-w-full items-center gap-1.5 text-left font-bold text-[#9e4624] hover:text-[#173f2a] transition-colors cursor-pointer truncate"
            title={`Ver loja de ${producer?.name || "Produtor"}`}
          >
            <UserRound size={14} className="shrink-0 text-[#2E7D32]" />
            <span className="truncate">
              {producer?.name || "Produtor Local"}
            </span>
          </button>}
        </div>
      </div>

      <div className="px-3.5 pb-3.5 pt-1 sm:px-4 sm:pb-4">
        <div className="product-bottom flex flex-col gap-2">
          {!estaNaSacola ? (
            <div className="flex justify-center w-full">
              <button
                type="button"
                className="product-add-button w-full py-1.5 px-3 rounded-sm font-bold text-xs bg-[#e8f3e9] hover:bg-[#dcebdd] text-[#173f2a] flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-98 tracking-wide"
                onClick={(e) => {
                  e.stopPropagation()
                  onAddToCart(product)
                }}
                title="Adicionar à sacola"
              >
                <span className="font-bold text-[#173f2a]">ADICIONAR</span>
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
                    onClick={() => removerAoDiminuir ? onRemoveItem(product.id) : onUpdateQuantity(product.id, -passo)}
                    className="product-quantity-action"
                    aria-label={removerAoDiminuir ? `Remover ${product.name}` : `Diminuir quantidade de ${product.name}`}>
                    {removerAoDiminuir ? <Trash2 size={14} /> : <Minus size={12} strokeWidth={2.5} />}
                  </button>
                  <QuantityValue quantity={cartQuantity} unit={product.unit} name={product.name} className="product-quantity-count"
                    onCommit={value => onUpdateQuantity(product.id, value - cartQuantity)} />
                  <button type="button" onClick={() => onUpdateQuantity(product.id, passo)}
                    className="product-quantity-action"
                    disabled={cartQuantity + passo > 999}
                    aria-label={`Aumentar quantidade de ${product.name}`}>
                    <Plus size={12} strokeWidth={2.5} />
                  </button>
                </div>
                {cartQuantity > passo && <button type="button" onClick={() => onRemoveItem(product.id)}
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
