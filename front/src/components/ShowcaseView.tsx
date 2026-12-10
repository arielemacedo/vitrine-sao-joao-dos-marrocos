import { EstadoCatalogo } from "./EstadoCatalogo"
import React from "react"
import { Producer, Product, ProductCategory } from "../types"
import { CATEGORIAS_PRODUTO } from "../data/tiposProduto"
import { OrdemProdutos } from "../utils/catalogo"
import { ProductCard } from "./ProductCard"
import {
  ChevronDown,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Store,
} from "lucide-react"

interface ShowcaseViewProps {
  semProdutos?: boolean
  carregando?: boolean
  erro?: string
  onRetry?: () => void
  sortedProducts: Product[]
  producerById: Map<string, Producer>
  cart: Record<string, number>
  searchQuery: string
  setSearchQuery: (value: string) => void
  sortOrder: OrdemProdutos
  setSortOrder: (value: OrdemProdutos) => void
  filtersOpen: boolean
  setFiltersOpen: React.Dispatch<React.SetStateAction<boolean>>
  filtrosRef: React.RefObject<HTMLDivElement | null>
  minimumPrice: string
  setMinimumPrice: (value: string) => void
  maximumPrice: string
  setMaximumPrice: (value: string) => void
  categoriasSelecionadas: ("Todos" | ProductCategory)[]
  alternarCategoria: (categoria: "Todos" | ProductCategory) => void
  onLimparPreco: () => void
  onLimparFiltros: () => void
  onAbrirProdutores: () => void
  onAbrirProdutor: (producerId: string) => void
  onAdicionarProdutoNaSacola: (product: Product) => void
  onAlterarQuantidade: (productId: string, delta: number) => void
  onRemoverDaSacola: (productId: string) => void
  onAbrirDetalhe: (product: Product) => void
}

export const ShowcaseView: React.FC<ShowcaseViewProps> = ({
  sortedProducts,
  producerById,
  cart,
  searchQuery,
  setSearchQuery,
  sortOrder,
  setSortOrder,
  filtersOpen,
  setFiltersOpen,
  filtrosRef,
  minimumPrice,
  setMinimumPrice,
  maximumPrice,
  setMaximumPrice,
  categoriasSelecionadas,
  alternarCategoria,
  onLimparPreco,
  onLimparFiltros,
  onAbrirProdutores,
  onAbrirProdutor,
  onAdicionarProdutoNaSacola,
  onAlterarQuantidade,
  onRemoverDaSacola,
  onAbrirDetalhe,
  semProdutos = false, carregando = false, erro = "", onRetry,
}) => {
  return (
    <main>
      {/* Vitrine de Produtos */}
      <section className="section home-products shell" id="produtos">
        <div className="compact-banner home-showcase-banner">
          <div className="compact-banner-inner">
            <div className="compact-banner-content">
              <div className="home-banner-brand-space" aria-hidden="true" />
              <h1>Sabores da nossa terra</h1>
              <p>
                Conheça os produtos da agricultura familiar e compre direto dos
                produtores da associação.
              </p>
            </div>
            <button
              type="button"
              className="producer-back-button"
              onClick={onAbrirProdutores}
            >
              <Store size={16} aria-hidden="true" /> Ver produtores
            </button>
          </div>
          <div className="compact-banner-bg" aria-hidden="true" />
        </div>
        <div className="section-heading flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 mb-4 sm:mb-6">
          <div>
            <h2 style={{ fontSize: "clamp(24px, 3vw, 30px)" }}>
              Nossos Produtos
            </h2>
          </div>
        </div>

        <div className="catalog-layout">
          <div className="catalog-results">
            <div className="catalog-results-bar" ref={filtrosRef}>
              <div className="catalog-search-group">
                <label className="search-box">
                  <Search size={16} />
                  <input
                    aria-label="Buscar produtos ou produtores"
                    placeholder="Buscar alimento ou produtor..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </label>
                <span className="catalog-result-count">
                  {sortedProducts.length}{" "}
                  {sortedProducts.length === 1 ? "resultado" : "resultados"}
                </span>
              </div>
              <div className="catalog-toolbar-actions">
                <label className="sort-control">
                  <span>Ordenar por:</span>
                  <select
                    aria-label="Ordenar produtos"
                    value={sortOrder}
                    onChange={(event) =>
                      setSortOrder(event.target.value as OrdemProdutos)
                    }
                  >
                    <option value="recent">Mais recentes</option>
                    <option value="price-ascending">Menor preço</option>
                    <option value="price-descending">Maior preço</option>
                  </select>
                  <ChevronDown
                    className="sort-chevron"
                    size={15}
                    aria-hidden="true"
                  />
                </label>
                <button
                  type="button"
                  className={`filter-toggle${filtersOpen ? " active" : ""}`}
                  aria-expanded={filtersOpen}
                  aria-controls="catalog-filter-options"
                  onClick={() => setFiltersOpen((open) => !open)}
                >
                  <SlidersHorizontal size={15} />
                  Filtros
                  {(categoriasSelecionadas.length > 0 ||
                    minimumPrice !== "" ||
                    maximumPrice !== "") && (
                    <span
                      className="filter-active-indicator"
                      aria-label="Filtros ativos"
                    />
                  )}
                  <ChevronDown
                    size={15}
                    className={filtersOpen ? "rotate-180" : ""}
                  />
                </button>
              </div>
              {filtersOpen && (
                <div className="catalog-filters" id="catalog-filter-options">
                  <fieldset className="filter-category-group">
                    <legend>Categorias</legend>
                    <details className="category-select">
                      <summary aria-label="Selecionar categorias">
                        <span>
                          {categoriasSelecionadas.length === 0
                            ? "Todas"
                            : categoriasSelecionadas.length === 1
                              ? categoriasSelecionadas[0]
                              : `${categoriasSelecionadas.length} categorias selecionadas`}
                        </span>
                        <ChevronDown size={15} aria-hidden="true" />
                      </summary>
                      <div
                        className="category-checkbox-list"
                        role="group"
                        aria-label="Selecionar uma ou mais categorias"
                      >
                        <label>
                          <input
                            type="checkbox"
                            aria-label="Todas as categorias"
                            checked={categoriasSelecionadas.length === 0}
                            onChange={() => alternarCategoria("Todos")}
                          />
                          Todas
                        </label>
                        {CATEGORIAS_PRODUTO.map((categoria) => (
                          <label key={categoria}>
                            <input
                              type="checkbox"
                              aria-label={categoria}
                              checked={categoriasSelecionadas.includes(
                                categoria,
                              )}
                              onChange={() => alternarCategoria(categoria)}
                            />
                            {categoria}
                          </label>
                        ))}
                      </div>
                    </details>
                  </fieldset>
                  <fieldset className="filter-group">
                    <legend className="sr-only">Faixa de preço</legend>
                    <div className="price-filter">
                      <label>
                        <span>Mínimo (R$)</span>
                        <input
                          aria-label="Preço mínimo"
                          type="text"
                          inputMode="decimal"
                          placeholder="0,00"
                          value={minimumPrice}
                          onChange={(event) =>
                            setMinimumPrice(event.target.value)
                          }
                        />
                      </label>
                      <label>
                        <span>Máximo (R$)</span>
                        <input
                          aria-label="Preço máximo"
                          type="text"
                          inputMode="decimal"
                          placeholder="Sem limite"
                          value={maximumPrice}
                          onChange={(event) =>
                            setMaximumPrice(event.target.value)
                          }
                        />
                      </label>
                    </div>
                  </fieldset>
                  <div className="filter-panel-actions">
                    <button
                      type="button"
                      className="clear-filters"
                      onClick={onLimparPreco}
                    >
                      Limpar preço
                    </button>
                    <button
                      type="button"
                      className="filter-apply"
                      onClick={() => setFiltersOpen(false)}
                    >
                      Aplicar
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Grade de Produtos (2 POR TELA NO CELULAR) */}
            <div
              key={categoriasSelecionadas.join("|")}
              className="catalog-products-transition"
            >
              {carregando || erro ? <EstadoCatalogo carregando={carregando} erro={erro} onRetry={onRetry} /> : sortedProducts.length === 0 ? (
                <div className="empty bg-[#f8f4eb] rounded-xl p-10 text-center border border-dashed border-[#dfe4dc]">
                  <ShoppingBag
                    size={36}
                    className="mx-auto text-[#677269] mb-2"
                  />
                  <h3 className="font-serif text-lg font-bold text-[#18231d] mb-1">
                    {semProdutos ? "Nenhum produto disponível" : "Nenhum produto encontrado"}
                  </h3>
                  <p className="text-xs text-[#677269] max-w-sm mx-auto mb-3">
                    {semProdutos ? "Os produtos aparecerão aqui quando forem cadastrados e ativados pelos produtores." : "Tente alterar a categoria ou o termo da busca."}
                  </p>
                  <button
                    type="button"
                    onClick={onLimparFiltros}
                    className="button button-ghost text-xs px-3.5 py-1.5"
                  >
                    Limpar Filtros
                  </button>
                </div>
              ) : (
                <div className="product-grid">
                  {sortedProducts.map((product) => {
                    const producer = producerById.get(product.producerId)

                    return (
                      <ProductCard
                        key={product.id}
                        product={product}
                        producer={producer}
                        cartQuantity={cart[product.id] || 0}
                        onAddToCart={onAdicionarProdutoNaSacola}
                        onUpdateQuantity={onAlterarQuantidade}
                        onRemoveItem={onRemoverDaSacola}
                        onSelectProducer={onAbrirProdutor}
                        onOpenDetail={onAbrirDetalhe}
                      />
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
