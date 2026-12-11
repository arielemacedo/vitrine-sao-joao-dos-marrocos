import { EstadoCatalogo } from "./EstadoCatalogo"
import { obterItensDisponiveis, agruparItensPorProdutor } from "../utils/sacola"
import { QuantityValue } from "./QuantityValue"
import { passoQuantidade, somarValoresMonetarios } from "../utils/quantidades"
import React, { useEffect, useRef, useState } from "react"
import { Product, Producer } from "../types"
import { formatUnit, formatCurrency } from "../utils/format"
import { gerarPedidoWhatsApp } from "../services/pedidos"
import { ErroApi } from "../services/api"
import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  MessageCircle,
  ChevronRight,
  CheckCircle2,
} from "lucide-react"

interface CartDrawerProps {
  validandoCatalogo?: boolean
  erroCatalogo?: string
  onRetry?: () => void
  isOpen: boolean
  onClose: () => void
  cart: Record<string, number>
  products: Product[]
  producers: Producer[]
  onUpdateQuantity: (productId: string, delta: number) => void
  onRemoveItem: (productId: string) => void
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
  validandoCatalogo = false, erroCatalogo = "", onRetry,
}) => {
  const nameDialog = useRef<HTMLDialogElement>(null)
  const [nameError, setNameError] = useState(false)
  const [pendingRecipient, setPendingRecipient] = useState<Producer | null>(null)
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
  const [aviso, setAviso] = useState<string | null>(null)
  const [enviandoId, setEnviandoId] = useState<string | null>(null)

  const cartItems = React.useMemo(() => {
    const producerIds = new Set(producers.map(producer => producer.id))
    return obterItensDisponiveis(cart, products).filter(item => producerIds.has(item.product.producerId))
  }, [cart, products, producers])

  const totalItemsCount = cartItems.length
  const producerGroups = React.useMemo(() => agruparItensPorProdutor(cartItems, producers), [cartItems, producers])
  const grandTotal = somarValoresMonetarios(producerGroups.map(grupo => grupo.subtotal))

  /**
   * RF14: o pedido é montado pelo backend com o preço atual do banco. O front
   * envia só produtoId e quantidade e abre o link devolvido pela API.
   */
  const handleSendIndividualWhatsApp = async (producer: Producer) => {
    if (validandoCatalogo || enviandoId) return
    const nome = clientName.trim()
    if (nome.length < 2) {
      setPendingRecipient(producer)
      setNameError(pendingRecipient !== null)
      return
    }
    setNameError(false)
    setPendingRecipient(null)
    const grupo = producerGroups.find(item => item.producer.id === producer.id)
    if (!grupo) return

    // Abre a aba ainda no clique: depois do await o navegador bloquearia o pop-up.
    const janela = window.open("", "_blank")
    if (!janela) {
      setAviso("O navegador bloqueou o WhatsApp. Permita pop-ups e tente novamente. Os itens continuam na sacola.")
      return
    }
    janela.opener = null
    const removerItensDoGrupo = () => grupo.items.forEach(item => onRemoveItem(item.product.id))
    setEnviandoId(producer.id)
    setAviso(null)
    try {
      const { pedidos, itensIndisponiveis } = await gerarPedidoWhatsApp(
        nome,
        grupo.items.map(item => ({ produtoId: item.product.id, quantidade: item.quantity })),
      )
      const pedido = pedidos.find(item => item.produtor.id === producer.id)
      if (!pedido) throw new Error("Não foi possível montar o pedido deste produtor. Tente novamente.")
      janela.location.href = pedido.urlWhatsapp
      removerItensDoGrupo()

      const avisos: string[] = []
      if (itensIndisponiveis.length > 0) {
        const nomes = itensIndisponiveis
          .map(item => grupo.items.find(cartItem => cartItem.product.id === item.produtoId)?.product.name)
          .filter(Boolean)
        avisos.push(`${nomes.length > 0 ? nomes.join(", ") : "Alguns itens"} não ${nomes.length === 1 ? "está mais disponível e não foi incluído" : "estão mais disponíveis e não foram incluídos"} no pedido.`)
      }
      if (pedido.total !== grupo.subtotal) {
        avisos.push(`O total foi atualizado com os preços atuais: ${formatCurrency(pedido.total)}.`)
      }
      if (avisos.length > 0) setAviso(avisos.join(" "))
    } catch (error) {
      janela.close()
      if (error instanceof ErroApi && error.codigo === "NENHUM_ITEM_VALIDO") {
        removerItensDoGrupo()
        setAviso(`Os itens de ${producer.name} não estão mais disponíveis e foram removidos da sacola.`)
      } else {
        setAviso(error instanceof Error ? error.message : "Não foi possível gerar o pedido. Tente novamente.")
      }
    } finally {
      setEnviandoId(null)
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
        aria-hidden={!isOpen}
        inert={!isOpen}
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
          {validandoCatalogo && <EstadoCatalogo carregando={!erroCatalogo} erro={erroCatalogo} onRetry={onRetry} />}
          {cartItems.length === 0 ? validandoCatalogo ? null : (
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
              {aviso && (
                <div role="status" className="p-3 bg-amber-50 border border-amber-200 text-amber-900 text-xs rounded-lg flex items-center gap-2 animate-in fade-in">
                  <CheckCircle2 size={16} className="text-green-600 shrink-0" />
                  <span>{aviso}</span>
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
                                onClick={() => quantity <= passoQuantidade(product.unit) ? onRemoveItem(product.id) : onUpdateQuantity(product.id, -passoQuantidade(product.unit))}
                                className="w-5 h-5 rounded flex items-center justify-center bg-white text-[#18231d] hover:bg-gray-200 transition"
                                title={quantity <= passoQuantidade(product.unit) ? "Remover item" : "Diminuir"}
                                aria-label={quantity <= passoQuantidade(product.unit) ? `Remover ${product.name}` : `Diminuir quantidade de ${product.name}`}
                              >
                                {quantity <= passoQuantidade(product.unit) ? <Trash2 size={13} /> : <Minus size={11} />}
                              </button>
                              <QuantityValue quantity={quantity} unit={product.unit} name={product.name} className="cart-quantity-count"
                                onCommit={value => onUpdateQuantity(product.id, value - quantity)} />
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity(product.id, passoQuantidade(product.unit))}
                                className="w-5 h-5 rounded flex items-center justify-center bg-white text-[#18231d] hover:bg-gray-200 transition"
                                title="Aumentar"
                                disabled={quantity + passoQuantidade(product.unit) > 999}
                              >
                                <Plus size={11} />
                              </button>

                            </div>
                              {quantity > passoQuantidade(product.unit) && <button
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

                      {/* Subtotal e envio do pedido deste produtor */}
                      <div className="bg-[#fffdf8] border-t border-[#dfe4dc] px-3.5 py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <span className="block text-[11px] text-[#677269] leading-tight">
                            Subtotal · {group.items.length} {group.items.length === 1 ? "item" : "itens"}
                          </span>
                          <strong className="block font-serif text-lg font-bold text-[#173f2a] leading-tight whitespace-nowrap">
                            {formatCurrency(group.subtotal)}
                          </strong>
                        </div>

                        {/* Cada produtor recebe o seu pedido, montado pelo backend */}
                        <button
                          type="button"
                          disabled={validandoCatalogo || enviandoId !== null}
                          aria-busy={enviandoId === group.producer.id}
                          onClick={() => handleSendIndividualWhatsApp(group.producer)}
                          style={{ color: "#ffffff" }}
                          className="inline-flex shrink-0 items-center gap-1.5 bg-[#2E7D32] hover:bg-[#245F28] disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold px-3.5 py-2 rounded-lg shadow-sm text-xs cursor-pointer transition-colors"
                          title={`Enviar pedido para ${group.producer.name}`}
                        >
                          <MessageCircle size={15} />
                          <span>{enviandoId === group.producer.id ? "Enviando..." : "Enviar pedido"}</span>
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </div>

        {/* Drawer Footer: total geral (o envio é feito em cada pedido) */}
        {cartItems.length > 0 && (
          <div className="drawer-footer border-t border-[#dfe4dc] bg-[#fffdf8] px-5 pt-3.5 shadow-[0_-8px_20px_rgba(23,63,42,0.06)]">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-[#cbdcc3] bg-[#f0f5ed] px-4 py-3">
              <div className="min-w-0">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-[#3f7449]">
                  Total
                </span>
                <span className="block text-[11px] text-[#677269]">
                  {producerGroups.length} {producerGroups.length === 1 ? "pedido" : "pedidos"} · {totalItemsCount} {totalItemsCount === 1 ? "item" : "itens"}
                </span>
              </div>
              <strong className="font-serif text-2xl font-bold text-[#173f2a] whitespace-nowrap">
                {formatCurrency(grandTotal)}
              </strong>
            </div>
          </div>
        )}
      </aside>
      <dialog ref={nameDialog} className="cart-name-dialog" aria-labelledby="cart-name-title"
        onCancel={() => { setPendingRecipient(null); setNameError(false) }}
        onClick={event => { if (event.target === event.currentTarget) { setPendingRecipient(null); setNameError(false) } }}>
        <form className="cart-name-form" onSubmit={event => {
          event.preventDefault()
          if (pendingRecipient) handleSendIndividualWhatsApp(pendingRecipient)
        }}>
          <h2 id="cart-name-title">Como você se chama?</h2>
          <p>Seu nome acompanha o pedido enviado ao produtor.</p>
          <label htmlFor="client-name-input">Seu nome</label>
          <input id="client-name-input" type="text" autoComplete="name" autoFocus
            placeholder="Digite seu nome" maxLength={80} value={clientName} aria-required="true" aria-invalid={nameError}
            aria-describedby={nameError ? "cart-name-error" : undefined}
            onChange={event => { setClientName(event.target.value); setNameError(false) }} />
          {nameError && <p id="cart-name-error" role="alert" className="cart-name-error">Informe seu nome (pelo menos 2 letras) para continuar.</p>}
          <button type="submit" className="cart-name-confirm"><MessageCircle size={17} />Continuar no WhatsApp</button>
          <button type="button" className="cart-name-cancel" onClick={() => { setPendingRecipient(null); setNameError(false) }}>Cancelar</button>
        </form>
      </dialog>
    </>
  )
}
