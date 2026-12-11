import associationLogo from "../assets/logo-associacao.png"
import { applyImageFallback } from "../utils/imageFallback"
import { EstadoCatalogo } from "./EstadoCatalogo"
import React, { useMemo, useState } from "react"
import { Product, Producer } from "../types"
import {
  ArrowLeft,
  ArrowDownUp,
  ChevronDown,
  Search,
  Store,
} from "lucide-react"

interface ProducersListViewProps {
  carregando?: boolean
  erro?: string
  onRetry?: () => void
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
  carregando = false, erro = "", onRetry,
}) => {
  const [searchQuery, setSearchQuery] = useState("")
  const [sortOrder, setSortOrder] = useState("name-asc")

  const activeProductCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const product of products) {
      if (product.status === "Ativo") counts.set(product.producerId, (counts.get(product.producerId) || 0) + 1)
    }
    return counts
  }, [products])

  const visibleProducers = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase("pt-BR")
    const matchingProducers = producers.filter((producer) => {
      const matchesQuery =
        !query ||
        [producer.name, producer.bio || ""].some((value) =>
          value.toLocaleLowerCase("pt-BR").includes(query),
        )
      return matchesQuery
    })

    return matchingProducers.sort((a, b) => {
      if (sortOrder === "name-desc") {
        return b.name.localeCompare(a.name, "pt-BR")
      }
      if (sortOrder === "products-desc") {
        const aCount = activeProductCounts.get(a.id) || 0
        const bCount = activeProductCounts.get(b.id) || 0
        return bCount - aCount || a.name.localeCompare(b.name, "pt-BR")
      }
      return a.name.localeCompare(b.name, "pt-BR")
    })
  }, [producers, activeProductCounts, searchQuery, sortOrder])

  return (
    <div className="producers-view animate-in fade-in duration-300 pb-20">
      <section className="shell producer-directory">
        <div className="compact-banner producers-banner mx-auto max-w-[1200px]">
          <div className="compact-banner-inner">
            <div className="compact-banner-content">
              <div className="home-banner-brand-space" aria-hidden="true" />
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

        <div className="catalog-results-bar producer-catalog-toolbar">
          <div className="catalog-search-group">
            <label className="search-box">
              <Search size={16} aria-hidden="true" />
              <input aria-label="Buscar produtores" placeholder="Buscar produtor..." type="search"
                value={searchQuery} onChange={event => setSearchQuery(event.target.value)} />
            </label>
          </div>
          <div className="catalog-toolbar-actions">
            <label className="sort-control catalog-sort">
              <ArrowDownUp size={14} aria-hidden="true" />
              <select aria-label="Ordenar produtores" value={sortOrder} onChange={event => setSortOrder(event.target.value)}>
                <option value="name-asc">Nome (A–Z)</option>
                <option value="name-desc">Nome (Z–A)</option>
                <option value="products-desc">Mais produtos ativos</option>
              </select>
                      <ChevronDown className="sort-chevron" size={15} aria-hidden="true" />
            </label>
          </div>
        </div>

        {carregando || erro ? <EstadoCatalogo carregando={carregando} erro={erro} onRetry={onRetry} /> : visibleProducers.length ? (
          <div className="producer-grid">
            {visibleProducers.map((prod) => (
              <button
                key={prod.id}
                type="button"
                className="producer-card"
                onClick={() => onSelectProducer(prod.id)}
                aria-label={`Entrar na loja de ${prod.name}`}
              >
                <span className="producer-card-cover">
                  {prod.coverImage && <img src={prod.coverImage} alt="" loading="lazy" />}
                </span>
                <img
                  src={prod.avatar}
                  onError={e => applyImageFallback(e.currentTarget, prod.avatar, associationLogo)}
                  alt=""
                  className="producer-card-avatar"
                />
                <span className="producer-card-name" title={prod.name}>{prod.name}</span>
                <span className="producer-card-bio" title={prod.bio || undefined}>{prod.bio || "Produtor da associação"}</span>
                <span className="producer-card-action" aria-hidden="true">
                  <Store size={14} /> Entrar na loja
                </span>
              </button>
            ))}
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
