import { getAvailableCartItems } from "../utils/cart"
import { QuantityValue } from "./QuantityValue"
import { itemSubtotal, quantityStep } from "../utils/quantity"
import React, { useEffect, useRef, useState } from "react"
import { Product, Producer, CartItem } from "../types"
import { formatUnit, formatCurrency } from "../utils/format"
import { generateProducerWhatsAppUrl } from "../utils/whatsapp"
import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  MessageCircle,
  ChevronRight,
  Send,
  CheckCircle2,
} from "lucide-react"

interface CartDrawerProps {
  isOpen: boolean
  onClose: () => void
  cart: Record<string, number>
  products: Product[]
  producers: Producer[]
  onUpdateQuantity: (productId: string, delta: number) => void
  onRemoveItem: (productId: string) => void
  onClearCart: () => void
  clientName: string
  setClientName: (name: string) => void
  onSelectProducer: (producerId: string) => void
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  cart,
  products,
  producers,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  clientName,
  setClientName,
  onSelectProducer,
}) => {
  const nameDialog = useRef<HTMLDialogElement>(null)
  const [nameError, setNameError] = useState(false)
  const [pendingRecipient, setPendingRecipient] = useState<Producer | "all" | null>(null)
  useEffect(() => {
    if (!isOpen) {
      setPendingRecipient(null)
      setNameError(false)
    }
  }, [isOpen])
  useEffect(() => {
    const dialog = nameDialog.current
    if (pendingRecipient && isOpen) {
      if (dialog && !dialog.open) dialog.showModal()
    } else if (dialog?.open) {
      dialog.close()
    }
  }, [pendingRecipient, isOpen])
  const [batchSentStatus, setBatchSentStatus] = useState<string | null>(null)

  const cartItems = React.useMemo(() => {
    const producerIds = new Set(producers.map(producer => producer.id))
    return getAvailableCartItems(cart, products).filter(item => producerIds.has(item.product.producerId))
  }, [cart, products, producers])

  const totalItemsCount = cartItems.length
  const grandTotal = cartItems.reduce(
    (acc, item) => acc + itemSubtotal(item.product.price, item.quantity),
    0,
  )

  // Group items by Producer (RF06 - Agrupamento de Pedidos por Produtor)
  const producerGroups = React.useMemo(() => {
    const groups: {
      producer: Producer
      items: CartItem[]
      subtotal: number
    }[] = []

    producers.forEach((producer) => {
      const itemsForProducer = cartItems.filter(
        (ci) => ci.product.producerId === producer.id,
      )
      if (itemsForProducer.length > 0) {
        const subtotal = itemsForProducer.reduce(
          (sum, ci) => sum + itemSubtotal(ci.product.price, ci.quantity),
          0,
        )
        groups.push({
          producer,
          items: itemsForProducer,
          subtotal,
        })
      }
    })

    return groups
  }, [cartItems, producers])

  const openProducerOrder = (producer: Producer): boolean => {
    try {
      const url = generateProducerWhatsAppUrl(producer, clientName, cartItems)
      if (!url) return false
      const opened = window.open(url, "_blank")
      if (!opened) {
        setBatchSentStatus("O navegador bloqueou o WhatsApp. Permita pop-ups ou use o envio individual. Os itens não abertos continuam na sacola.")
        return false
      }
      opened.opener = null
      return true
    } catch (error) {
      setBatchSentStatus(error instanceof Error ? error.message : "Não foi possível abrir o WhatsApp.")
      return false
    }
  }

  const handleSendIndividualWhatsApp = (producer: Producer) => {
    if (!clientName.trim()) {
      setPendingRecipient(producer)
      setNameError(pendingRecipient !== null)
      return
    }
    setNameError(false)
    setPendingRecipient(null)
    if (!openProducerOrder(producer)) return
    cartItems.filter(item => item.product.producerId === producer.id).forEach(item => onRemoveItem(item.product.id))
  }

  const handleSendAllOrders = () => {
    if (!clientName.trim()) {
      setPendingRecipient("all")
      setNameError(pendingRecipient !== null)
      return
    }
    setNameError(false)
    setPendingRecipient(null)
    // Abre dentro do clique para preservar a ativação do usuário no navegador.
    const openedGroups = producerGroups.filter(group => openProducerOrder(group.producer))
    if (openedGroups.length === 0) return
    if (openedGroups.length === producerGroups.length) {
      onClearCart()
      setBatchSentStatus(null)
    } else {
      openedGroups.forEach(group => group.items.forEach(item => onRemoveItem(item.product.id)))
    }
  }

  return (
    <>
      {/* Background Overlay */}
      <div
        className={`overlay ${isOpen ? "open" : ""}`}
        onClick={onClose}
        aria-hidden={!isOpen}
      />

      {/* Cart Drawer */}
      <aside
        className={`cart-drawer ${isOpen ? "open" : ""} shadow-2xl z-50`}
        aria-label="Minha cesta de compras"
        style={{ maxWidth: "540px" }}
      >
        {/* Drawer Header */}
        <div className="drawer-header bg-[#fffdf8] border-b border-[#dfe4dc] px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#dfe9dc] text-[#173f2a] flex items-center justify-center shrink-0">
              <ShoppingBag size={18} />
            </div>
            <div>
              <span className="text-[10px] font-bold text-[#c96742] uppercase tracking-wider block">
                Cesta de Produtos
              </span>
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#173f2a]">
                Minha Sacola ({totalItemsCount})
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full border border-[#dfe4dc] flex items-center justify-center text-[#677269] hover:text-[#18231d] hover:bg-gray-100 transition-colors"
            aria-label="Fechar cesta"
          >
            <X size={16} />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="drawer-content flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {cartItems.length === 0 ? (
            <div className="cart-empty py-16 text-center flex flex-col items-center justify-center">
              <div className="w-16 h-16 rounded-full bg-[#f0f5ed] text-[#3f7449] flex items-center justify-center mb-3">
                <ShoppingBag size={28} />
              </div>
              <h3 className="font-serif text-xl font-bold text-[#18231d] mb-1">
                Sua sacola está vazia
              </h3>
              <p className="text-xs text-[#677269] max-w-xs mb-5">
                Navegue pelos produtos e adicione os itens rurais colhidos direto da roça.
              </p>
              <button
                type="button"
                className="button button-primary text-xs px-5 py-2.5 rounded-lg"
                onClick={onClose}
              >
                Explorar Vitrine
              </button>
            </div>
          ) : (
            <>
              {batchSentStatus && (
                <div role="status" className="p-3 bg-amber-50 border border-amber-200 text-amber-900 text-xs rounded-lg flex items-center gap-2 animate-in fade-in">
                  <CheckCircle2 size={16} className="text-green-600 shrink-0" />
                  <span>{batchSentStatus}</span>
                </div>
              )}

              {/* RF06 - Grupos de Pedidos por Produtor */}
              <div className="space-y-4">
                {producerGroups.map((group, index) => {
                  return (
                    <div
                      key={group.producer.id}
                      className="bg-white rounded-xl border border-[#dfe4dc] shadow-xs overflow-hidden"
                    >
                      {/* Producer Order Header */}
                      <div className="bg-[#faf7f2] border-b border-[#dfe4dc] px-3.5 py-2.5 flex items-center justify-between">
                        <div className="flex items-center gap-2">

                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[9px] font-bold bg-[#173f2a] text-white px-1.5 py-0.2 rounded">
                                Pedido #{index + 1}
                              </span>
                              <strong className="text-xs font-bold text-[#18231d]">
                                {group.producer.name}
                              </strong>
                            </div>

                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            onClose()
                            onSelectProducer(group.producer.id)
                          }}
                          className="text-[#3f7449] hover:underline flex items-center gap-0.5 font-normal shrink-0"
                          style={{ fontSize: "11px", lineHeight: "14px" }}
                          title="Ver página deste produtor"
                          aria-label={`Ver loja de ${group.producer.name}`}
                        >
                          <ChevronRight size={16} />
                        </button>
                      </div>

                      {/* Items from this Producer */}
                      <div className="divide-y divide-[#dfe4dc]/50 px-3.5">
                        {group.items.map(({ product, quantity }) => (
                          <div
                            key={product.id}
                            className="py-2.5 flex items-center justify-between gap-2.5"
                          >
                            <img
                              src={product.image}
                              alt={product.name}
                              className="w-11 h-11 rounded-lg object-cover border border-[#dfe4dc] shrink-0"
                            />

                            <div className="flex-1 min-w-0">
                              <h4 className="text-xs font-bold text-[#18231d] truncate">
                                {product.name}
                              </h4>
                              <p className="text-[10px] text-[#677269]">
                                {formatCurrency(product.price)}/{formatUnit(product.unit)}
                              </p>
                            </div>

                            {/* Quantity Controls */}
                            <div className="flex items-center gap-1 bg-[#f8f4eb] border border-[#dfe4dc] rounded-md p-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => quantity <= quantityStep(product.unit) ? onRemoveItem(product.id) : onUpdateQuantity(product.id, -quantityStep(product.unit))}
                                className="w-5 h-5 rounded flex items-center justify-center bg-white text-[#18231d] hover:bg-gray-200 transition"
                                title={quantity <= quantityStep(product.unit) ? "Remover item" : "Diminuir"}
                                aria-label={quantity <= quantityStep(product.unit) ? `Remover ${product.name}` : `Diminuir quantidade de ${product.name}`}
                              >
                                {quantity <= quantityStep(product.unit) ? <Trash2 size={13} /> : <Minus size={11} />}
                              </button>
                              <QuantityValue quantity={quantity} unit={product.unit} name={product.name} className="cart-quantity-count"
                                onCommit={value => onUpdateQuantity(product.id, value - quantity)} />
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity(product.id, quantityStep(product.unit))}
                                className="w-5 h-5 rounded flex items-center justify-center bg-white text-[#18231d] hover:bg-gray-200 transition"
                                title="Aumentar"
                                disabled={quantity + quantityStep(product.unit) > 999}
                              >
                                <Plus size={11} />
                              </button>

                            </div>
                              {quantity > quantityStep(product.unit) && <button
                                type="button"
                                onClick={() => onRemoveItem(product.id)}
                                className="cart-item-remove ml-auto flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-red-500 hover:bg-red-50 transition"
                                title="Remover item"
                                aria-label={`Remover ${product.name}`}
                              >
                                <Trash2 size={14} className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                              </button>}
                          </div>
                        ))}
                      </div>

                      {/* Subtotal & MENOR Botão de Envio Individual */}
                      <div className="bg-[#fffdf8] border-t border-[#dfe4dc] px-3.5 py-2.5 flex items-center justify-between gap-2">
                        <div>
                          <span className="text-[10px] text-[#677269] uppercase font-semibold block leading-tight">
                            Subtotal ({group.items.length}{" "}
                            {group.items.length === 1 ? "item" : "itens"})
                          </span>
                          <strong className="text-sm font-serif font-bold text-[#173f2a]">
                            {formatCurrency(group.subtotal)}
                          </strong>
                        </div>

                        {/* Envio individual disponível para pedidos de vários produtores */}
                        {producerGroups.length > 1 && <button
                          type="button"
                          onClick={() => handleSendIndividualWhatsApp(group.producer)}
                          className="inline-flex items-center gap-1.5 bg-[#edf4e9] hover:bg-[#dfead9] text-[#173f2a] border border-[#cbdcc3] font-bold px-2.5 py-1 rounded-md shadow-2xs text-[11px] cursor-pointer transition-colors"
                          title={`Enviar pedido para ${group.producer.name}`}
                        >
                          <MessageCircle size={13} />
                          <span>Enviar pedido</span>
                        </button>}
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </div>

        {/* Drawer Footer com BOTÃO GERAL DE ENVIO ESTILO AMAZON */}
        {cartItems.length > 0 && (
          <div className="drawer-footer border-t border-[#dfe4dc] bg-[#fffdf8] px-5 py-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#565959]">
                Total de todos os pedidos:
              </span>
              <strong className="font-serif text-xl sm:text-2xl font-bold text-[#0f1111]">
                {formatCurrency(grandTotal)}
              </strong>
            </div>

            {/* BOTÃO GERAL DE ENVIO */}
            <button
              type="button"
              onClick={handleSendAllOrders}
              style={{ color: "#ffffff" }}
              className="w-full bg-[#2E7D32] hover:bg-[#245F28] text-white py-3 px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Send size={15} />
              <span>
                {producerGroups.length === 1 ? "Enviar pedido" : "Enviar pedidos"}
              </span>
            </button>

            <p className="text-[10px] text-[#677269] text-center leading-tight">
              Abre diretamente o WhatsApp de cada produtor com a lista dos itens formatada.
            </p>
          </div>
        )}
      </aside>
      <dialog ref={nameDialog} className="cart-name-dialog" aria-labelledby="cart-name-title"
        onCancel={() => { setPendingRecipient(null); setNameError(false) }}
        onClick={event => { if (event.target === event.currentTarget) { setPendingRecipient(null); setNameError(false) } }}>
        <form className="cart-name-form" onSubmit={event => {
          event.preventDefault()
          if (!pendingRecipient) return
          if (pendingRecipient === "all") handleSendAllOrders()
          else handleSendIndividualWhatsApp(pendingRecipient)
        }}>
          <h2 id="cart-name-title">Como você se chama?</h2>
          <p>Seu nome acompanha o pedido enviado ao produtor.</p>
          <label htmlFor="client-name-input">Seu nome</label>
          <input id="client-name-input" type="text" autoComplete="name" autoFocus
            placeholder="Digite seu nome" value={clientName} aria-required="true" aria-invalid={nameError}
            aria-describedby={nameError ? "cart-name-error" : undefined}
            onChange={event => { setClientName(event.target.value); setNameError(false) }} />
          {nameError && <p id="cart-name-error" role="alert" className="cart-name-error">Informe seu nome para continuar.</p>}
          <button type="submit" className="cart-name-confirm"><MessageCircle size={17} />Continuar no WhatsApp</button>
          <button type="button" className="cart-name-cancel" onClick={() => { setPendingRecipient(null); setNameError(false) }}>Cancelar</button>
        </form>
      </dialog>
    </>
  )
}
