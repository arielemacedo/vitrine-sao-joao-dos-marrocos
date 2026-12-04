import React, { useEffect } from "react"

import { X, Plus, Minus, ShoppingBag, User } from "lucide-react"

import { Product, Producer } from "../types"

import { formatUnit, formatCurrency } from "../utils/whatsapp"

const FALLBACK_DETAIL_IMAGE =
  "https://images.unsplash.com/photo-1622206151226-18ca2c9ab4a1?auto=format&fit=crop&w=800&q=80"

interface ProductDetailModalProps {
  product: Product | null

  producer: Producer | null

  currentQuantityInCart: number

  onClose: () => void

  onSetCartQuantity: (productId: string, quantity: number) => void

  onSelectProducer: (producerId: string) => void

  onOpenCart: () => void
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,

  producer,

  currentQuantityInCart,

  onClose,

  onSetCartQuantity,

  onSelectProducer,

  onOpenCart,
}) => {
  useEffect(() => {
    if (!product) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }

    window.addEventListener("keydown", handleKeyDown)

    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [product, onClose])

  if (!product) return null

  return (
    <div
      className="product-detail-backdrop"
      onClick={onClose}
      role="presentation"
    >
      <section
        aria-labelledby="product-detail-title"
        aria-modal="true"
        className="product-detail-modal"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <button
          aria-label="Fechar detalhes do produto"
          className="product-detail-close"
          onClick={onClose}
          type="button"
        >
          <X size={20} />
        </button>
        <div className="product-detail-image-wrap">
          <img
            className="product-detail-image"
            src={product.image}
            alt={product.name}
            onError={(event) => {
              const image = event.currentTarget

              if (image.dataset.fallbackApplied !== "true") {
                image.dataset.fallbackApplied = "true"

                image.src = FALLBACK_DETAIL_IMAGE
              }
            }}
          />
          {product.imageAttribution && (
            <div className="product-detail-image-attribution">
              <a
                href={product.imageAttribution.sourceUrl}
                rel="noreferrer"
                target="_blank"
              >
                Foto: {product.imageAttribution.author}
              </a>
              <span aria-hidden="true"> · </span>
              <a
                href={product.imageAttribution.licenseUrl}
                rel="noreferrer"
                target="_blank"
              >
                {product.imageAttribution.license}
              </a>
            </div>
          )}
        </div>
        <div className="product-detail-content">
          <p className="product-detail-category">{product.type}</p>
          <h2 id="product-detail-title">{product.name}</h2>
          <p className="product-detail-price">
            <strong>{formatCurrency(product.price)}</strong> / {formatUnit(product.unit)}
          </p>
          {product.description ? (
            <p className="product-detail-description">{product.description}</p>
          ) : (
            <p className="product-detail-description">
              Descrição não informada para este produto.
            </p>
          )}
          <button
            className="product-detail-producer"
            onClick={() => {
              onClose()

              onSelectProducer(product.producerId)
            }}
            type="button"
          >
            <User size={16} />
            {producer?.name || "Produtor Local"}
          </button>
          <div className="product-detail-actions">
            {currentQuantityInCart === 0 ? (
              <button
                className="product-detail-add"
                onClick={() => onSetCartQuantity(product.id, 1)}
                type="button"
              >
                <Plus size={16} />
                Adicionar à sacola
              </button>
            ) : (
              <div className="product-detail-quantity">
                <button
                  aria-label="Diminuir quantidade"
                  onClick={() =>
                    onSetCartQuantity(product.id, currentQuantityInCart - 1)
                  }
                  type="button"
                >
                  <Minus size={16} />
                </button>
                <span>{currentQuantityInCart}</span>
                <button
                  aria-label="Aumentar quantidade"
                  onClick={() =>
                    onSetCartQuantity(product.id, currentQuantityInCart + 1)
                  }
                  type="button"
                >
                  <Plus size={16} />
                </button>
              </div>
            )}
            {currentQuantityInCart > 0 && (
              <button
                className="product-detail-cart"
                onClick={onOpenCart}
                type="button"
              >
                <ShoppingBag size={16} />
                Ver sacola
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
