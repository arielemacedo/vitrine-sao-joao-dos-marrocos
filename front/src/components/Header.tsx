import React, { useEffect, useRef, useState } from "react"
import { Producer } from "../types"
import associationLogo from "../assets/logo-associacao-branca.svg"
import { Lock, Menu, X, Store, Grid, User } from "lucide-react"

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
  const headerRef = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!mobileMenuOpen) return
    const dismiss = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) setMobileMenuOpen(false)
    }
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setMobileMenuOpen(false) }
    const desktop = window.matchMedia("(min-width: 768px)")
    const closeOnDesktop = () => { if (desktop.matches) setMobileMenuOpen(false) }
    closeOnDesktop()
    desktop.addEventListener("change", closeOnDesktop)
    document.addEventListener("pointerdown", dismiss)
    document.addEventListener("keydown", escape)
    return () => {
      desktop.removeEventListener("change", closeOnDesktop)
      document.removeEventListener("pointerdown", dismiss)
      document.removeEventListener("keydown", escape)
    }
  }, [mobileMenuOpen])


  return (
    <header ref={headerRef} style={mobileMenuOpen ? { zIndex: 60, backdropFilter: "none", WebkitBackdropFilter: "none" } : undefined} className="header sticky top-0 z-30 transition-all">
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
            className="h-12 w-12 shrink-0 object-contain transition-transform group-hover:scale-105 sm:h-14 sm:w-14"
          />
          <div className="min-w-0">
            {/* Celular: nome curto em 1 linha; telas maiores: nome completo */}
            <strong className="block max-w-[440px] text-[#0b2d1d] font-serif text-[15px] sm:text-base font-bold leading-tight whitespace-nowrap sm:whitespace-normal">
              <span className="sm:hidden">São João dos Marrocos</span>
              <span className="hidden sm:inline">Associação dos Produtores São João dos Marrocos</span>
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
            aria-current={currentView === "showcase" ? "page" : undefined}
            className={`flex items-center gap-1.5 transition-colors cursor-pointer py-1.5 border-b-2 ${
              currentView === "showcase"
                ? "border-[#173f2a] text-[#173f2a]"
                : "border-transparent text-[#677269] hover:text-[#173f2a]"
            }`}
          >
            <Grid size={15} />
            <span>Produtos</span>
          </button>

          <button
            type="button"
            onClick={onNavigateProducers}
            aria-current={currentView === "producers-list" || currentView === "producer-page" ? "page" : undefined}
            className={`flex items-center gap-1.5 transition-colors cursor-pointer py-1.5 border-b-2 ${
              currentView === "producers-list" || currentView === "producer-page"
                ? "border-[#173f2a] text-[#173f2a]"
                : "border-transparent text-[#677269] hover:text-[#173f2a]"
            }`}
          >
            <Store size={15} />
            <span>Produtores</span>
          </button>

          {/* Opção do Produtor no menu de navegação */}
          {currentProducer ? (
            <button
              type="button"
              onClick={onOpenDashboard}
              aria-current={currentView === "dashboard" ? "page" : undefined}
              className={`flex items-center gap-1.5 transition-colors cursor-pointer py-1.5 border-b-2 ${
                currentView === "dashboard"
                  ? "border-[#173f2a] text-[#173f2a]"
                  : "border-transparent text-[#677269] hover:text-[#173f2a]"
              }`}
            >
              <User size={15} className="text-[#3f7449]" />
              <span>Meu painel</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="flex items-center gap-1.5 transition-colors cursor-pointer py-1.5 border-b-2 border-transparent text-[#677269] hover:text-[#173f2a]"
            >
              <Lock size={14} className="text-[#3f7449]" />
              <span>Área do produtor</span>
            </button>
          )}
        </nav>

        {/* Mobile Hamburger Button */}
        <button
          type="button"
          className="md:hidden w-11 h-11 flex items-center justify-center rounded-lg text-[#18231d] hover:bg-gray-100 transition"
          onClick={() => setMobileMenuOpen((open) => !open)}
          aria-label="Menu"
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-menu"
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <>
        <button type="button" className="mobile-menu-backdrop" aria-label="Fechar menu" onClick={() => setMobileMenuOpen(false)} />
        <nav id="mobile-menu" aria-label="Navegação do celular" className="mobile-dropdown md:hidden bg-[#fffdf8] px-3 py-3 space-y-2">
          <div className="mobile-menu-heading">
            <strong>Menu</strong>
            <button type="button" aria-label="Fechar menu" onClick={() => setMobileMenuOpen(false)}><X size={20} /></button>
          </div>
          <button
            type="button"
            aria-current={currentView === "showcase" ? "page" : undefined}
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
            <span>Produtos</span>
          </button>

          <button
            type="button"
            aria-current={currentView === "producers-list" || currentView === "producer-page" ? "page" : undefined}
            onClick={() => {
              setMobileMenuOpen(false)
              onNavigateProducers()
            }}
            className={`w-full text-left py-2 px-3 rounded-lg text-xs font-bold flex items-center gap-2 ${
              currentView === "producers-list" || currentView === "producer-page"
                ? "bg-[#173f2a] text-white"
                : "text-[#18231d] hover:bg-gray-100"
            }`}
          >
            <Store size={15} />
            <span>Produtores</span>
          </button>

          <div className="pt-2 border-t border-[#dfe4dc]">
            {currentProducer ? (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false)
                  onOpenDashboard()
                }}
                style={{ color: "#ffffff" }}
                className="w-full button button-primary text-xs py-2 rounded-lg flex items-center justify-center gap-1.5"
              >
                <span>Meu painel</span>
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
                <span>Área do produtor</span>
              </button>
            )}
          </div>
        </nav>
        </>
      )}
    </header>
  )
}
