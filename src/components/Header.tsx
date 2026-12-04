import React, { useState } from "react"
import { Producer } from "../types"
import associationLogo from "../assets/logo-associacao.png"
import { Lock, Menu, X, Store, Grid, LogOut, User } from "lucide-react"

interface HeaderProps {
  currentProducer: Producer | null
  onOpenLogin: () => void
  onOpenDashboard: () => void
  onNavigateHome: () => void
  onNavigateProducers: () => void
  currentView: "showcase" | "producers-list" | "producer-page" | "dashboard"
}

export const Header: React.FC<HeaderProps> = ({
  currentProducer,
  onOpenLogin,
  onOpenDashboard,
  onNavigateHome,
  onNavigateProducers,
  currentView,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <header className="header sticky top-0 z-30 bg-[#fffdf8]/95 backdrop-blur-md border-b border-[#173f2a]/10 transition-all">
      <div className="shell header-inner flex items-center justify-between h-16 sm:h-20">
        {/* Brand - Logo e nome */}
        <button
          type="button"
          onClick={onNavigateHome}
          className="brand flex items-center gap-2.5 text-left p-0 border-0 bg-transparent cursor-pointer group"
        >
          <img
            src={associationLogo}
            alt=""
            className="h-10 w-10 shrink-0 object-contain transition-transform group-hover:scale-105 sm:h-12 sm:w-12"
          />
          <div>
            <strong className="block text-[#0b2d1d] font-serif text-sm sm:text-lg font-bold leading-tight">
              Associação São João dos Marrocos
            </strong>
            <small className="block text-[#677269] text-[9px] sm:text-[10px] tracking-wider uppercase font-semibold">
              Vitrine de Produtos Rurais
            </small>
          </div>
        </button>

        {/* Desktop Navigation (Incluindo Área do Produtor no menu conforme solicitado) */}
        <nav
          className="hidden md:flex items-center gap-6 text-xs sm:text-sm font-semibold text-[#34443a]"
          aria-label="Navegação principal"
        >
          <button
            type="button"
            onClick={onNavigateHome}
            className={`flex items-center gap-1.5 transition-colors cursor-pointer py-1.5 border-b-2 ${
              currentView === "showcase"
                ? "border-[#173f2a] text-[#173f2a]"
                : "border-transparent text-[#677269] hover:text-[#173f2a]"
            }`}
          >
            <Grid size={15} />
            <span>Vitrine</span>
          </button>

          <button
            type="button"
            onClick={onNavigateProducers}
            className={`flex items-center gap-1.5 transition-colors cursor-pointer py-1.5 border-b-2 ${
              currentView === "producers-list" || currentView === "producer-page"
                ? "border-[#173f2a] text-[#173f2a]"
                : "border-transparent text-[#677269] hover:text-[#173f2a]"
            }`}
          >
            <Store size={15} />
            <span>Lojas dos Produtores</span>
          </button>

          {/* Opção do Produtor no menu de navegação */}
          {currentProducer ? (
            <button
              type="button"
              onClick={onOpenDashboard}
              className={`flex items-center gap-1.5 transition-colors cursor-pointer py-1.5 border-b-2 ${
                currentView === "dashboard"
                  ? "border-[#173f2a] text-[#173f2a]"
                  : "border-transparent text-[#677269] hover:text-[#173f2a]"
              }`}
            >
              <User size={15} className="text-[#3f7449]" />
              <span>Painel ({currentProducer.name.split(" ")[0]})</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="flex items-center gap-1.5 transition-colors cursor-pointer py-1.5 border-b-2 border-transparent text-[#677269] hover:text-[#173f2a]"
            >
              <Lock size={14} className="text-[#3f7449]" />
              <span>Área do Produtor</span>
            </button>
          )}
        </nav>

        {/* Mobile Hamburger Button */}
        <button
          type="button"
          className="md:hidden w-9 h-9 flex items-center justify-center rounded-lg text-[#18231d] hover:bg-gray-100 transition"
          onClick={() => setMobileMenuOpen((open) => !open)}
          aria-label="Menu"
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#fffdf8] border-b border-[#dfe4dc] px-4 py-3 space-y-2 animate-in slide-in-from-top-1">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false)
              onNavigateHome()
            }}
            className={`w-full text-left py-2 px-3 rounded-lg text-xs font-bold flex items-center gap-2 ${
              currentView === "showcase"
                ? "bg-[#173f2a] text-white"
                : "text-[#18231d] hover:bg-gray-100"
            }`}
          >
            <Grid size={15} />
            <span>Vitrine de Produtos</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false)
              onNavigateProducers()
            }}
            className={`w-full text-left py-2 px-3 rounded-lg text-xs font-bold flex items-center gap-2 ${
              currentView === "producers-list"
                ? "bg-[#173f2a] text-white"
                : "text-[#18231d] hover:bg-gray-100"
            }`}
          >
            <Store size={15} />
            <span>Lojas dos Produtores Rurais</span>
          </button>

          <div className="pt-2 border-t border-[#dfe4dc]">
            {currentProducer ? (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false)
                  onOpenDashboard()
                }}
                className="w-full button button-primary text-xs py-2 rounded-lg flex items-center justify-center gap-1.5"
              >
                <span>Acessar Meu Painel ({currentProducer.name.split(" ")[0]})</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false)
                  onOpenLogin()
                }}
                className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg border border-[#173f2a] text-[#173f2a] text-xs font-bold"
              >
                <Lock size={13} />
                <span>Entrar como Produtor</span>
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
