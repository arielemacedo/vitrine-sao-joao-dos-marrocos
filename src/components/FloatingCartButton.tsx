import React, { useEffect, useRef } from "react"
import { ShoppingBag, ArrowRight } from "lucide-react"
import { formatCurrency } from "../utils/whatsapp"

interface FloatingCartButtonProps {
  cartCount: number
  cartTotal: number
  onOpenCart: () => void
  shouldShake: boolean
}

export const FloatingCartButton: React.FC<FloatingCartButtonProps> = ({
  cartCount,
  cartTotal,
  onOpenCart,
  shouldShake,
}) => {
  const buttonRef = useRef<HTMLButtonElement>(null)

  // Trigger shake animation when shouldShake becomes true
  useEffect(() => {
    if (shouldShake && buttonRef.current) {
      buttonRef.current.classList.remove("cart-shake")
      // Force reflow to restart the animation
      void buttonRef.current.offsetWidth
      buttonRef.current.classList.add("cart-shake")
    }
  }, [shouldShake])

  if (cartCount === 0) return null

  return (
    <aside
      aria-label="Barra de finalização da sacola"
      className="fixed bottom-0 left-0 right-0 z-40 sm:bottom-5 sm:right-5 sm:left-auto sm:w-auto w-full animate-in slide-in-from-bottom-4 duration-300"
    >
      <button
        ref={buttonRef}
        type="button"
        onClick={onOpenCart}
        aria-label="Abrir sacola de compras"
        className="w-full sm:w-auto flex items-center justify-between sm:justify-start sm:gap-3 bg-[#2E7D32] hover:bg-[#245F28] text-white px-4 py-3 sm:px-4 sm:py-2.5 rounded-none sm:rounded-full shadow-2xl transition-all sm:hover:scale-105 active:scale-98 cursor-pointer border-t border-black/10 sm:border-2 sm:border-white/20"
      >
        {/* Esquerda: Ícone + Quantidade + Total */}
        <div className="flex items-center gap-2.5">
          <div className="relative flex items-center justify-center shrink-0">
            <ShoppingBag size={18} className="text-[#dfe9dc] sm:w-4 sm:h-4" />
            <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-0.5 bg-[#c96742] text-white text-[9px] font-bold rounded-full flex items-center justify-center border border-white">
              {cartCount}
            </span>
          </div>

          <div className="text-left leading-tight">
            <span className="text-[9px] sm:text-[10px] uppercase font-bold text-[#dfe9dc] tracking-wider block">
              {cartCount} {cartCount === 1 ? "item na sacola" : "itens na sacola"}
            </span>
            <strong className="font-serif text-sm sm:text-base font-bold text-white block">
              {formatCurrency(cartTotal)}
            </strong>
          </div>
        </div>

        {/* Direita: Ação 'Ver Sacola' com seta */}
        <div className="flex items-center gap-1 bg-white/20 hover:bg-white/30 sm:bg-white/15 px-2.5 py-1 rounded-lg font-bold text-[11px] sm:text-xs text-white transition-colors">
          <span>Ver Sacola</span>
          <ArrowRight size={13} />
        </div>
      </button>
    </aside>
  )
}
