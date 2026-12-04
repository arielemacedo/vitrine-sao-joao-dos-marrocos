import React, { useMemo, useState } from "react"
import { Product, Producer } from "../types"
import { generateDirectContactWhatsAppUrl } from "../utils/whatsapp"
import associationLogo from "../assets/logo-associacao.png"
import {
  ArrowDownAZ,
  ArrowLeft,
  MapPin,
  Phone,
  Search,
  Sparkles,
  Store,
} from "lucide-react"

interface ProducersListViewProps {
  producers: Producer[]
  products: Product[]
  onSelectProducer: (producerId: string) => void
  onBackToShowcase: () => void
}

export const ProducersListView: React.FC<ProducersListViewProps> = ({
  producers,
  products,
  onSelectProducer,
  onBackToShowcase,
}) => {
  const [searchQuery, setSearchQuery] = useState("")
  const [sortOrder, setSortOrder] = useState("name-asc")

  const visibleProducers = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase("pt-BR")
    const matchingProducers = producers.filter((producer) => {
      const matchesQuery =
        !query ||
        [producer.name, producer.community, producer.bio || ""].some((value) =>
          value.toLocaleLowerCase("pt-BR").includes(query),
        )
      return matchesQuery
    })

    return matchingProducers.sort((a, b) => {
      if (sortOrder === "name-desc") {
        return b.name.localeCompare(a.name, "pt-BR")
      }
      if (sortOrder === "products-desc") {
        const aCount = products.filter(
          (product) =>
            product.producerId === a.id && product.status === "Ativo",
        ).length
        const bCount = products.filter(
          (product) =>
            product.producerId === b.id && product.status === "Ativo",
        ).length
        return bCount - aCount || a.name.localeCompare(b.name, "pt-BR")
      }
      return a.name.localeCompare(b.name, "pt-BR")
    })
  }, [producers, products, searchQuery, sortOrder])

  return (
    <div className="producers-view animate-in fade-in duration-300 pb-20">
      <section className="shell producer-directory">
        <div className="compact-banner producers-banner mx-auto max-w-[1200px]">
          <div className="compact-banner-inner">
            <div className="compact-banner-content">
              <span className="compact-banner-tag">
                <img
                  src={associationLogo}
                  alt=""
                  className="h-5 w-5 rounded-full bg-white object-contain p-0.5"
                />
                <Sparkles size={13} />
                Associação São João dos Marrocos
              </span>
              <h1>Lojas dos Produtores Rurais</h1>
              <p>
                Conheça quem cultiva, prepara e leva os sabores da nossa terra
                até você.
              </p>
            </div>
            <button
              type="button"
              onClick={onBackToShowcase}
              className="producer-back-button"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Voltar à vitrine
            </button>
          </div>
          <div className="compact-banner-bg" aria-hidden="true" />
        </div>

        <div className="producer-directory-toolbar">
          <label className="producer-search">
            <Search size={17} aria-hidden="true" />
            <input
              aria-label="Buscar produtores"
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Buscar produtor..."
              type="search"
              value={searchQuery}
            />
          </label>
          <label className="producer-select">
            <ArrowDownAZ size={15} aria-hidden="true" />
            <span>Ordenar</span>
            <select
              aria-label="Ordenar produtores"
              onChange={(event) => setSortOrder(event.target.value)}
              value={sortOrder}
            >
              <option value="name-asc">Nome (A–Z)</option>
              <option value="name-desc">Nome (Z–A)</option>
              <option value="products-desc">Mais produtos ativos</option>
            </select>
          </label>
          <span className="producer-result-count">
            {visibleProducers.length}{" "}
            {visibleProducers.length === 1 ? "produtor" : "produtores"}
          </span>
        </div>

        {visibleProducers.length ? (
          <div className="mx-auto grid max-w-[1200px] grid-cols-2 items-start gap-3 pb-12 sm:gap-6 md:grid-cols-2 lg:grid-cols-4">
            {visibleProducers.map((prod) => {
              const directWhatsApp = generateDirectContactWhatsAppUrl(prod)

              return (
                <div
                  key={prod.id}
                  className="producer-directory-card group mx-auto flex min-w-0 w-full max-w-[260px] flex-col justify-between overflow-hidden rounded-xl border border-[#dfe4dc] bg-[#fffdf8] shadow-xs transition-shadow hover:shadow-md"
                >
                  <div>
                    <button
                      type="button"
                      className="block h-24 sm:h-[104px] w-full cursor-pointer overflow-hidden bg-[#e6eee2] text-left"
                      onClick={() => onSelectProducer(prod.id)}
                      aria-label={`Entrar na loja de ${prod.name}`}
                    >
                      {prod.coverImage && (
                        <img
                          src={prod.coverImage}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      )}
                    </button>

                    <div className="px-3 pb-3">
                      <div className="-mt-9 mb-2">
                        <img
                          src={prod.avatar}
                          alt={prod.name}
                          className="h-[72px] w-[72px] rounded-full border-4 border-[#fffdf8] object-cover shadow-sm"
                        />
                      </div>
                      <h2 className="producer-card-name mb-1 overflow-hidden break-words font-sans text-base font-bold leading-tight text-[#18231d] line-clamp-2 sm:text-lg">
                        {prod.name}
                      </h2>
                      <a
                        href={directWhatsApp || undefined}
                        aria-disabled={!directWhatsApp}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(event) => event.stopPropagation()}
                        className="mb-2 flex items-center gap-1 text-[11px] font-medium text-[#3f7449] hover:underline"
                      >
                        <Phone size={12} className="shrink-0" />
                        <span className="min-w-0 break-all">{prod.phone}</span>
                      </a>

                      {prod.bio && (
                        <p className="producer-card-bio break-words m-0 overflow-hidden text-[11px] leading-[16px] text-[#677269] line-clamp-2">
                          {prod.bio}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex justify-center border-t border-[#dfe4dc]/60 px-3 py-2">
                    <button
                      type="button"
                      onClick={() => onSelectProducer(prod.id)}
                      className="producer-store-button button button-primary w-full max-w-[190px] justify-center text-xs px-3.5 py-2 rounded-lg flex items-center gap-1 cursor-pointer"
                    >
                      <Store size={14} />
                      <span>Entrar na Loja</span>
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="producer-directory-empty">
            <p>Nenhum produtor encontrado com esses filtros.</p>
            <button
              className="button button-ghost text-xs"
              onClick={() => {
                setSearchQuery("")
              }}
              type="button"
            >
              Limpar filtros
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
