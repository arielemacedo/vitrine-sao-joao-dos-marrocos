import React, { useState } from "react"
import { Product, Producer, CartItem } from "../types"
import { formatUnit, formatCurrency, generateProducerWhatsAppUrl } from "../utils/whatsapp"
import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  MessageCircle,
  AlertCircle,
  User,
  ChevronRight,
  Info,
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
  clientName,
  setClientName,
  onSelectProducer,
}) => {
  const [nameError, setNameError] = useState(false)
  const [batchSentStatus, setBatchSentStatus] = useState<string | null>(null)

  // Build CartItems list
  const cartItems: CartItem[] = Object.entries(cart)
    .map(([productId, quantity]) => {
      const product = products.find((p) => p.id === productId)
      if (!product || quantity <= 0) return null
      return { product, quantity }
    })
    .filter((item): item is CartItem => item !== null)

  const totalItemsCount = cartItems.reduce((acc, item) => acc + item.quantity, 0)
  const grandTotal = cartItems.reduce(
    (acc, item) => acc + item.product.price * item.quantity,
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
          (sum, ci) => sum + ci.product.price * ci.quantity,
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

  // Handle WhatsApp dispatch for an individual producer (RF07, RF08)
  const handleSendIndividualWhatsApp = (producer: Producer) => {
    if (!clientName.trim()) {
      setNameError(true)
      const inputEl = document.getElementById("client-name-input")
      inputEl?.focus()
      return
    }

    setNameError(false)
    const url = generateProducerWhatsAppUrl(producer, clientName, cartItems)
    window.open(url, "_blank")
  }

  // Handle Global "Enviar Todos os Pedidos"
  const handleSendAllOrders = () => {
    if (!clientName.trim()) {
      setNameError(true)
      const inputEl = document.getElementById("client-name-input")
      inputEl?.focus()
      return
    }

    setNameError(false)

    // Open WhatsApp tab for each producer with sequential delay
    producerGroups.forEach((group, index) => {
      setTimeout(() => {
        const url = generateProducerWhatsAppUrl(group.producer, clientName, cartItems)
        window.open(url, "_blank")
      }, index * 450)
    })

    setBatchSentStatus(
      `✓ Abrindo WhatsApp para enviar os pedidos para: ${producerGroups
        .map((g) => g.producer.name.split(" ")[0])
        .join(", ")}`,
    )
    setTimeout(() => setBatchSentStatus(null), 5000)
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
              {/* RF07 - Identificação Obrigatória do Cliente */}
              <div
                className={`p-3.5 rounded-xl border transition-all ${
                  nameError
                    ? "bg-red-50 border-red-300 ring-2 ring-red-200"
                    : "bg-[#f8f4eb] border-[#dfe4dc]"
                }`}
              >
                <div className="flex items-center gap-1.5 mb-1">
                  <User size={14} className={nameError ? "text-red-600" : "text-[#173f2a]"} />
                  <label
                    htmlFor="client-name-input"
                    className="text-xs font-bold uppercase tracking-wider text-[#18231d]"
                  >
                    Seu Nome Completo <span className="text-red-500">* (Obrigatório)</span>
                  </label>
                </div>
                <input
                  id="client-name-input"
                  type="text"
                  placeholder="Digite seu nome (ex: Maria Silva)"
                  value={clientName}
                  onChange={(e) => {
                    setClientName(e.target.value)
                    if (e.target.value.trim()) setNameError(false)
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-[#dfe4dc] bg-white text-xs sm:text-sm text-[#18231d] placeholder-[#a0aba2] focus:outline-none focus:ring-2 focus:ring-[#3f7449]"
                />
                {nameError ? (
                  <p className="text-xs text-red-600 font-semibold mt-1 flex items-center gap-1">
                    <AlertCircle size={12} />
                    Por favor, digite seu nome antes de enviar o pedido.
                  </p>
                ) : (
                  <p className="text-[10px] text-[#677269] mt-1">
                    O produtor saberá quem está fazendo o pedido no WhatsApp.
                  </p>
                )}
              </div>

              {batchSentStatus && (
                <div className="p-3 bg-green-50 border border-green-200 text-green-800 text-xs rounded-lg flex items-center gap-2 animate-in fade-in">
                  <CheckCircle2 size={16} className="text-green-600 shrink-0" />
                  <span>{batchSentStatus}</span>
                </div>
              )}

              {/* RF06 - Grupos de Pedidos por Produtor */}
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-[#dfe4dc] pb-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#677269]">
                    {producerGroups.length}{" "}
                    {producerGroups.length === 1 ? "Produtor Selecionado" : "Produtores Diferentes"}
                  </span>
                  <span className="text-xs text-[#173f2a] font-bold">
                    Total: {formatCurrency(grandTotal)}
                  </span>
                </div>

                {producerGroups.map((group, index) => {
                  return (
                    <div
                      key={group.producer.id}
                      className="bg-white rounded-xl border border-[#dfe4dc] shadow-xs overflow-hidden"
                    >
                      {/* Producer Order Header */}
                      <div className="bg-[#faf7f2] border-b border-[#dfe4dc] px-3.5 py-2.5 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <img
                            src={group.producer.avatar}
                            alt={group.producer.name}
                            className="w-7 h-7 rounded-full object-cover border border-white"
                          />
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[9px] font-bold bg-[#173f2a] text-white px-1.5 py-0.2 rounded">
                                Pedido #{index + 1}
                              </span>
                              <strong className="text-xs font-bold text-[#18231d]">
                                {group.producer.name}
                              </strong>
                            </div>
                            <span className="text-[10px] text-[#677269]">
                              WhatsApp: {group.producer.phone}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            onClose()
                            onSelectProducer(group.producer.id)
                          }}
                          className="text-[11px] text-[#3f7449] hover:underline flex items-center gap-0.5 font-semibold"
                          title="Ver página deste produtor"
                        >
                          <span>Loja</span>
                          <ChevronRight size={12} />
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
                                {formatCurrency(product.price)}/{formatUnit(product.unit)} •{" "}
                                <span className="font-semibold text-[#3f7449]">
                                  {product.type}
                                </span>
                              </p>
                              <p className="text-[11px] font-bold text-[#173f2a]">
                                Subtotal: {formatCurrency(product.price * quantity)}
                              </p>
                            </div>

                            {/* Quantity Controls */}
                            <div className="flex items-center gap-1 bg-[#f8f4eb] border border-[#dfe4dc] rounded-md p-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity(product.id, -1)}
                                className="w-5 h-5 rounded flex items-center justify-center bg-white text-[#18231d] hover:bg-gray-200 transition"
                                title="Diminuir"
                              >
                                <Minus size={11} />
                              </button>
                              <span className="w-5 text-center text-xs font-bold">
                                {quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity(product.id, 1)}
                                className="w-5 h-5 rounded flex items-center justify-center bg-white text-[#18231d] hover:bg-gray-200 transition"
                                title="Aumentar"
                              >
                                <Plus size={11} />
                              </button>
                              <button
                                type="button"
                                onClick={() => onRemoveItem(product.id)}
                                className="w-5 h-5 ml-0.5 rounded flex items-center justify-center text-red-500 hover:bg-red-50 transition"
                                title="Remover item"
                              >
                                <Trash2 size={11} />
                              </button>
                            </div>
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

                        {/* Botão MENOR de Envio Individual via WhatsApp */}
                        <button
                          type="button"
                          onClick={() => handleSendIndividualWhatsApp(group.producer)}
                          className="inline-flex items-center gap-1.5 bg-[#f0f2f2] hover:bg-[#e3e6e6] text-[#0f1111] border border-[#d5d9d9] font-bold px-2.5 py-1 rounded-md shadow-2xs text-[11px] cursor-pointer transition-colors"
                          title={`Enviar pedido para ${group.producer.name}`}
                        >
                          <MessageCircle size={13} className="text-[#25D366]" />
                          <span>Enviar p/ {group.producer.name.split(" ")[0]}</span>
                        </button>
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
              className="w-full bg-[#2E7D32] hover:bg-[#245F28] text-white py-3 px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer hover:shadow-lg active:scale-[0.99]"
            >
              <Send size={15} />
              <span>
                Finalizar e Enviar Todos ({producerGroups.length}{" "}
                {producerGroups.length === 1 ? "Produtor" : "Produtores"})
              </span>
            </button>

            <p className="text-[10px] text-[#677269] text-center leading-tight">
              Abre diretamente o WhatsApp de cada produtor com a lista dos itens formatada.
            </p>
          </div>
        )}
      </aside>
    </>
  )
}
