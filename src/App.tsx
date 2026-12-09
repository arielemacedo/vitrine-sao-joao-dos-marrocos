import { ordenarPorMaisRecentes } from "./utils/ordenacao"
import { carregarSacola, chaveDaSacola, carregarNomeCliente, chaveNomeCliente, definirQuantidadeNaSacola, alterarQuantidadeNaSacola, ItensSacola } from "./utils/sacola"
import { AssociationDashboard } from "./components/AssociationDashboard"
import { DEMO_ADMIN } from "./data/adminDemo"
import { categoryForType, PRODUCT_CATEGORIES } from "./data/productTypes"
import { itemSubtotal } from "./utils/quantity"
import associationLogo from "./assets/logo-associacao.png"
import { normalizePhone } from "./utils/validation"
import { removeUnavailableItems } from "./utils/cart"
import { useState, useEffect, useMemo, useRef } from "react"
import { Producer, Product, ProductCategory, ProductStatus } from "./types"
import { loadProducts, loadProducers } from "./data/localCatalog"
import { Header } from "./components/Header"
import { ProductCard } from "./components/ProductCard"
import { ProductDetailModal } from "./components/ProductDetailModal"
import { ProducerPage } from "./components/ProducerPage"
import { ProducersListView } from "./components/ProducersListView"
import { CartDrawer } from "./components/CartDrawer"
import { FloatingCartButton } from "./components/FloatingCartButton"
import { ProducerLoginModal } from "./components/ProducerLoginModal"
import { ProducerDashboard } from "./components/ProducerDashboard"
import { ProductFormModal } from "./components/ProductFormModal"
import {
  Search,
  ShoppingBag,
  Check,
  SlidersHorizontal,
  ChevronDown,
  Store,
} from "lucide-react"

const CATEGORIES: ("Todos" | ProductCategory)[] = ["Todos", ...PRODUCT_CATEGORIES]

export default function App() {
  // Local storage persistence
  const [producers, setProducers] = useState<Producer[]>(loadProducers)

  const [products, setProducts] = useState<Product[]>(loadProducts)

  const [estadoSacola, setEstadoSacola] = useState<{ contaId: string | null; itens: ItensSacola }>(() => ({ contaId: null, itens: carregarSacola(null, products) }))
  const cart = estadoSacola.itens
  const setCart = (atualizar: ItensSacola | ((itens: ItensSacola) => ItensSacola)) => {
    setEstadoSacola(atual => ({ ...atual, itens: typeof atualizar === "function" ? atualizar(atual.itens) : atualizar }))
  }
  const trocarSacola = (contaId: string | null) => {
    setEstadoSacola({ contaId, itens: carregarSacola(contaId, products) })
    setClientName(carregarNomeCliente(contaId))
    setCartOpen(false)
    setSelectedProductForDetail(null)
  }

  const [clientName, setClientName] = useState<string>(() => carregarNomeCliente(null))

  useEffect(() => {
    setCart(current => removeUnavailableItems(current, products))
  }, [products])

  // Alterações de produtos e perfis são persistidas antes de atualizar a tela.
  useEffect(() => {
    try { localStorage.setItem(chaveDaSacola(estadoSacola.contaId), JSON.stringify(cart)) }
    catch { setToast("Não foi possível salvar a sacola neste navegador.") }
  }, [estadoSacola])

  useEffect(() => {
    try { localStorage.setItem(chaveNomeCliente(estadoSacola.contaId), clientName) }
    catch { setToast("Não foi possível salvar seu nome neste navegador.") }
  }, [clientName, estadoSacola.contaId])

  // Navigation & View state
  const [currentView, setCurrentView] =
    useState<"showcase" | "producers-list" | "producer-page" | "dashboard">(
      "showcase",
    )
  const [selectedProducerId, setSelectedProducerId] = useState<string | null>(
    null,
  )
  const [authenticatedProducer, setAuthenticatedProducer] =
    useState<Producer | null>(null)

  // Modals state
  const [selectedProductForDetail, setSelectedProductForDetail] =
    useState<Product | null>(null)
  const [cartOpen, setCartOpen] = useState(false)
  const [loginModalOpen, setLoginModalOpen] = useState(false)
  const [productModalOpen, setProductModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)

  const [categoriasSelecionadas, setCategoriasSelecionadas] = useState<ProductCategory[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [minimumPrice, setMinimumPrice] = useState("")
  const [maximumPrice, setMaximumPrice] = useState("")
  const [filtersOpen, setFiltersOpen] = useState(false)
  const filtrosRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!filtersOpen) return
    const fecharAoClicarFora = (evento: PointerEvent) => {
      if (!filtrosRef.current?.contains(evento.target as Node)) setFiltersOpen(false)
    }
    const fecharComEscape = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") {
        setFiltersOpen(false)
        filtrosRef.current?.querySelector<HTMLButtonElement>(".filter-toggle")?.focus()
      }
    }
    document.addEventListener("pointerdown", fecharAoClicarFora)
    document.addEventListener("keydown", fecharComEscape)
    return () => {
      document.removeEventListener("pointerdown", fecharAoClicarFora)
      document.removeEventListener("keydown", fecharComEscape)
    }
  }, [filtersOpen])
  const [sortOrder, setSortOrder] = useState("recent")
  const [toast, setToast] = useState<string | null>(null)
  const [cartShake, setCartShake] = useState(false)

  // Toast Auto-clear
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 2800)
    return () => clearTimeout(timer)
  }, [toast])

  const showToast = (message: string) => {
    setToast(message)
  }

  // Cart operations
  const availableCart = removeUnavailableItems(cart, products)
  const cartCount = Object.keys(availableCart).length
  const cartTotal = products.reduce(
    (total, p) => total + itemSubtotal(p.price, availableCart[p.id] || 0),
    0,
  )

  const handleAddToCart = (product: Product) => {
    if (!products.some(item => item.id === product.id && item.status === "Ativo")) return
    setCart(atual => definirQuantidadeNaSacola(atual, product, Math.min(999, (atual[product.id] || 0) + 1)))
    showToast(`"${product.name}" adicionado à sacola!`)
    // Trigger shake animation on floating cart
    setCartShake(false)
    requestAnimationFrame(() => setCartShake(true))
    setTimeout(() => setCartShake(false), 600)
  }

  const definirQuantidade = (produtoId: string, quantidade: number) => {
    const produto = products.find(item => item.id === produtoId)
    if (produto) setCart(atual => definirQuantidadeNaSacola(atual, produto, quantidade))
  }

  const alterarQuantidade = (produtoId: string, variacao: number) => {
    const produto = products.find(item => item.id === produtoId)
    if (produto) setCart(atual => alterarQuantidadeNaSacola(atual, produto, variacao))
  }

  const handleRemoveCartItem = (productId: string) => {
    setCart((curr) => {
      const updated = { ...curr }
      delete updated[productId]
      return updated
    })
    showToast("Item removido da sacola.")
  }

  const handleClearCart = () => {
    setCart({})
  }

  // Navigation handlers
  const handleSelectProducer = (producerId: string) => {
    setSelectedProducerId(producerId)
    setCurrentView("producer-page")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const handleNavigateHome = () => {
    setSelectedProducerId(null)
    setCurrentView("showcase")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const handleNavigateProducers = () => {
    setSelectedProducerId(null)
    setCurrentView("producers-list")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  // Producer Auth & Management Handlers
  const handleLoginSuccess = (producer: Producer) => {
    const account = producer.id === DEMO_ADMIN.id ? DEMO_ADMIN : producers.find(item => item.id === producer.id)
    if (!account) return
    trocarSacola(account.id)
    setAuthenticatedProducer(account)
    setCurrentView("dashboard")
    window.scrollTo({ top: 0, behavior: "auto" })
    showToast(`Bem-vindo(a), ${producer.name}!`)
  }

  const handleApproveProducer = (id: string) => {
    if (!authenticatedProducer?.admin) throw new Error("Apenas a administração pode aprovar cadastros.")
    const producer = producers.find(item => item.id === id && !item.admin)
    if (!producer) throw new Error("Cadastro não encontrado.")
    if (producer.authorized !== false) throw new Error("Este produtor já está aprovado.")
    const updated = producers.map(item => item.id === id ? { ...item, authorized: true } : item)
    try { localStorage.setItem("marrocos_producers", JSON.stringify(updated)) }
    catch { throw new Error("Não foi possível salvar a aprovação. Tente novamente.") }
    setProducers(updated)
  }

  const handleLogout = () => {
    trocarSacola(null)
    setProductModalOpen(false)
    setEditingProduct(null)
    setAuthenticatedProducer(null)
    setCurrentView("showcase")
    window.scrollTo({ top: 0, behavior: "auto" })
    showToast("Sessão encerrada.")
  }

  const handleUpdateProducer = (updated: Producer) => {
    if (!authenticatedProducer || authenticatedProducer.admin || authenticatedProducer.authorized === false || updated.id !== authenticatedProducer.id) throw new Error("Entre com o perfil deste produtor para editar seus dados.")
    if (!updated.name.trim()) throw new Error("Informe o nome do produtor.")
    const nextProducer = { ...updated, name: updated.name.trim(), phone: normalizePhone(updated.phone).slice(2) }
    const nextProducers = producers.map(producer => producer.id === updated.id ? nextProducer : producer)
    try { localStorage.setItem("marrocos_producers", JSON.stringify(nextProducers)) }
    catch { throw new Error("Não foi possível salvar o perfil. O armazenamento do navegador pode estar cheio.") }
    setProducers(nextProducers)
    setAuthenticatedProducer(nextProducer)
    showToast("Perfil atualizado com sucesso!")
  }

  const persistProducts = (nextProducts: Product[]) => {
    try { localStorage.setItem("marrocos_products", JSON.stringify(nextProducts)) }
    catch { throw new Error("O armazenamento do navegador está cheio. Escolha uma foto menor ou remova produtos que não usa.") }
    setProducts(nextProducts)
  }

  const ownsProduct = (productId: string) => Boolean(authenticatedProducer && !authenticatedProducer.admin && authenticatedProducer.authorized !== false && products.some(product => product.id === productId && product.producerId === authenticatedProducer.id))

  const handleToggleProductStatus = (productId: string) => {
    if (!ownsProduct(productId)) return
    const product = products.find(item => item.id === productId)!
    const status: ProductStatus = product.status === "Ativo" ? "Inativo" : "Ativo"
    try {
      persistProducts(products.map(item => item.id === productId ? { ...item, status } : item))
      showToast(`Produto agora está ${status.toLowerCase()} na vitrine.`)
    } catch (error) { showToast((error as Error).message) }
  }

  const handleDeleteProduct = (productId: string) => {
    if (!ownsProduct(productId)) return
    try {
      persistProducts(products.filter(product => product.id !== productId))
      setCart(current => { const updated = { ...current }; delete updated[productId]; return updated })
      showToast("Produto excluído.")
    } catch (error) { showToast((error as Error).message) }
  }

  const handleSaveProduct = (product: Product) => {
    if (!authenticatedProducer || authenticatedProducer.admin || authenticatedProducer.authorized === false || product.producerId !== authenticatedProducer.id) throw new Error("Entre com o perfil deste produtor para salvar o produto.")
    const exists = products.some(item => item.id === product.id)
    if (exists && !ownsProduct(product.id)) throw new Error("Você só pode editar seus próprios produtos.")
    if (!product.name.trim() || !product.type.trim() || !product.image.trim() || !Number.isFinite(product.price) || product.price <= 0) throw new Error("Confira nome, tipo, foto e preço do produto.")
    if (!CATEGORIES.includes(product.category) || !["KG", "UN"].includes(product.unit) || !["Ativo", "Inativo"].includes(product.status)) throw new Error("Confira a categoria, a unidade e a situação do produto.")
    const category = categoryForType(product.type)
    if (!category) throw new Error("Selecione um tipo da lista de produtos.")
    const original = products.find(item => item.id === product.id)
    const savedProduct = { ...product, category, createdAt: original ? original.createdAt : new Date().toISOString(), status: exists ? product.status : "Ativo" as ProductStatus }
    persistProducts(exists ? products.map(item => item.id === product.id ? savedProduct : item) : [savedProduct, ...products])
    showToast(exists ? `Produto "${product.name}" atualizado!` : `Novo produto "${product.name}" cadastrado!`)
    setProductModalOpen(false)
    setEditingProduct(null)
  }

  // Public Showcase Products (RN01: Somente produtos "Ativo")
  const publicProducers = useMemo(() => producers.filter(producer => !producer.admin && producer.authorized !== false), [producers])
  const publicProducerIds = useMemo(() => new Set(publicProducers.map(producer => producer.id)), [publicProducers])

  const activeProducts = useMemo(() => {
    return products.filter((p) => p.status === "Ativo" && publicProducerIds.has(p.producerId))
  }, [products, publicProducerIds])

  const producerById = useMemo(() => new Map(publicProducers.map(producer => [producer.id, producer])), [publicProducers])

  const filteredProducts = useMemo(() => {
    const query = searchQuery.toLowerCase().trim()
    return activeProducts.filter((product) => {
      const matchesCategory =
        categoriasSelecionadas.length === 0 || categoriasSelecionadas.includes(product.category)
      const matchesMinimumPrice =
        minimumPrice === "" || product.price >= Number(minimumPrice.replace(",", "."))
      const matchesMaximumPrice =
        maximumPrice === "" || product.price <= Number(maximumPrice.replace(",", "."))

      const producer = producerById.get(product.producerId)
      const producerName = producer?.name || ""

      const matchesQuery =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.type.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query) ||
        producerName.toLowerCase().includes(query)

      return (
        matchesCategory &&
        matchesMinimumPrice &&
        matchesMaximumPrice &&
        matchesQuery
      )
    })
  }, [
    activeProducts,
    categoriasSelecionadas,
    minimumPrice,
    maximumPrice,
    searchQuery,
    producerById,
  ])

  const sortedProducts = useMemo(() => {
    const result = [...filteredProducts]
    switch (sortOrder) {
      case "price-ascending":
        return result.sort((a, b) => a.price - b.price)
      case "price-descending":
        return result.sort((a, b) => b.price - a.price)
      default:
        return ordenarPorMaisRecentes(result)
    }
  }, [filteredProducts, sortOrder])

  // Selected producer for Tela 02
  const selectedProducer = useMemo(() => {
    if (!selectedProducerId) return null
    return producerById.get(selectedProducerId) || null
  }, [selectedProducerId, producerById])

  const currentDetailProduct = products.find(product => product.id === selectedProductForDetail?.id && product.status === "Ativo") || null

  const alternarCategoria = (categoria: "Todos" | ProductCategory) => {
    setCategoriasSelecionadas(atuais => categoria === "Todos" ? [] : atuais.includes(categoria)
      ? atuais.filter(item => item !== categoria) : [...atuais, categoria])
  }
  const renderizarCategorias = (classe: string) => <div className={classe} role="group" aria-label="Categorias de produtos">
    {CATEGORIES.map(categoria => {
      const selecionada = categoria === "Todos" ? categoriasSelecionadas.length === 0 : categoriasSelecionadas.includes(categoria)
      return <button key={categoria} type="button" aria-pressed={selecionada}
        className={selecionada ? "active" : ""} onClick={() => alternarCategoria(categoria)}>
        {categoria}
      </button>
    })}
  </div>

  return (
    <div className="app min-h-screen bg-[#fffdf8] text-[#18231d]">
      {/* Header com produtor no menu e sem botão de sacola (agora flutuante) */}
      <Header
        currentProducer={authenticatedProducer}
        onOpenLogin={() => setLoginModalOpen(true)}
        onOpenDashboard={() => setCurrentView("dashboard")}
        onNavigateHome={handleNavigateHome}
        onNavigateProducers={handleNavigateProducers}
        currentView={currentView}
      />

      {currentView === "showcase" && renderizarCategorias("categories shell")}

      {/* VIEW SWITCHER */}
      {currentView === "dashboard" && authenticatedProducer ? (
        /* Tela 05 - Painel do Produtor */
        authenticatedProducer.admin ? <AssociationDashboard producers={producers} onApprove={handleApproveProducer} onLogout={handleLogout} onViewShowcase={handleNavigateHome} /> : authenticatedProducer.authorized === false ? <section className="shell association-empty"><h1>Aguardando aprovação</h1><p>A associação precisa aprovar seu cadastro para liberar o painel.</p><button type="button" className="button button-ghost" onClick={handleLogout}>Sair</button></section> : <ProducerDashboard
          currentProducer={authenticatedProducer}
          products={products}
          onUpdateProducer={handleUpdateProducer}
          onToggleStatus={handleToggleProductStatus}
          onDeleteProduct={handleDeleteProduct}
          onOpenCreateProduct={() => {
            setEditingProduct(null)
            setProductModalOpen(true)
          }}
          onOpenEditProduct={(prod) => {
            setEditingProduct(prod)
            setProductModalOpen(true)
          }}
          onLogout={handleLogout}
          onViewShowcase={handleNavigateHome}
        />
      ) : currentView === "producer-page" && selectedProducer ? (
        /* Tela 02 - Página Individual do Produtor */
        <ProducerPage
          producer={selectedProducer}
          products={products}
          cart={availableCart}
          onBack={handleNavigateHome}
          onAddToCart={handleAddToCart}
          onUpdateQuantity={alterarQuantidade}
          onRemoveItem={handleRemoveCartItem}
          onSelectProducer={handleSelectProducer}
          onOpenDetail={(product) => setSelectedProductForDetail(product)}
        />
      ) : currentView === "producers-list" ? (
        /* Tela de Lojas dos Produtores (separada da tela inicial) */
        <ProducersListView
          producers={publicProducers}
          products={activeProducts}
          onSelectProducer={handleSelectProducer}
          onBackToShowcase={handleNavigateHome}
        />
      ) : (
        /* Tela 01 - Vitrine Principal */
        <main>
          {/* Vitrine de Produtos */}
          <section className="section home-products shell" id="produtos">
            <div className="compact-banner home-showcase-banner">
              <div className="compact-banner-inner">
                <div className="compact-banner-content">
                  <div className="home-banner-brand-space" aria-hidden="true" />
                  <h1>Sabores da nossa terra</h1>
                  <p>
                    Conheça os produtos da agricultura familiar e compre direto
                    dos produtores da associação.
                  </p>
                </div>
                <button type="button" className="producer-back-button" onClick={handleNavigateProducers}>
                  <Store size={16} aria-hidden="true" /> Ver produtores
                </button>
              </div>
              <div className="compact-banner-bg" aria-hidden="true" />
            </div>
            <div className="section-heading flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 mb-4 sm:mb-6">
              <div>
                <h2 style={{ fontSize: "clamp(24px, 3vw, 30px)" }}>Nossos Produtos</h2>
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
                        onChange={(event) => setSortOrder(event.target.value)}
                      >
                        <option value="recent">Mais recentes</option>
                        <option value="price-ascending">Menor preço</option>
                        <option value="price-descending">Maior preço</option>
                      </select>
                      <ChevronDown className="sort-chevron" size={15} aria-hidden="true" />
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
                          <span>{categoriasSelecionadas.length === 0 ? "Todas" : categoriasSelecionadas.length === 1 ? categoriasSelecionadas[0] : `${categoriasSelecionadas.length} categorias selecionadas`}</span>
                          <ChevronDown size={15} aria-hidden="true" />
                        </summary>
                        <div className="category-checkbox-list" role="group" aria-label="Selecionar uma ou mais categorias">
                          <label><input type="checkbox" aria-label="Todas as categorias" checked={categoriasSelecionadas.length === 0} onChange={() => alternarCategoria("Todos")} />Todas</label>
                          {PRODUCT_CATEGORIES.map(categoria => <label key={categoria}>
                            <input type="checkbox" aria-label={categoria} checked={categoriasSelecionadas.includes(categoria)} onChange={() => alternarCategoria(categoria)} />
                            {categoria}
                          </label>)}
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
                      <button type="button" className="clear-filters" onClick={() => {
                        setMinimumPrice("")
                        setMaximumPrice("")
                      }}>Limpar preço</button>
                      <button type="button" className="filter-apply" onClick={() => setFiltersOpen(false)}>Aplicar</button>
                    </div>
                  </div>
                )}

                </div>

                {/* Grade de Produtos (2 POR TELA NO CELULAR) */}
                <div key={categoriasSelecionadas.join("|")} className="catalog-products-transition">
                {sortedProducts.length === 0 ? (
                  <div className="empty bg-[#f8f4eb] rounded-xl p-10 text-center border border-dashed border-[#dfe4dc]">
                    <ShoppingBag
                      size={36}
                      className="mx-auto text-[#677269] mb-2"
                    />
                    <h3 className="font-serif text-lg font-bold text-[#18231d] mb-1">
                      Nenhum produto encontrado
                    </h3>
                    <p className="text-xs text-[#677269] max-w-sm mx-auto mb-3">
                      Tente alterar a categoria ou o termo da busca.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setCategoriasSelecionadas([])
                        setMinimumPrice("")
                        setMaximumPrice("")
                        setSearchQuery("")
                      }}
                      className="button button-ghost text-xs px-3.5 py-1.5"
                    >
                      Limpar Filtros
                    </button>
                  </div>
                ) : (
                  <div className="product-grid">
                    {sortedProducts.map((product) => {
                      const producer = producers.find(
                        (p) => p.id === product.producerId,
                      )
                      return (
                        <ProductCard
                          key={product.id}
                          product={product}
                          producer={producer}
                          cartQuantity={cart[product.id] || 0}
                          onAddToCart={handleAddToCart}
                          onUpdateQuantity={alterarQuantidade}
                          onRemoveItem={handleRemoveCartItem}
                          onSelectProducer={handleSelectProducer}
                          onOpenDetail={(product) =>
                            setSelectedProductForDetail(product)
                          }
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
      )}

      <footer className="site-footer">
        <div className="shell site-footer-row">
          <div className="site-footer-identity">
            <img src={associationLogo} alt="" />
            <span>Associação de Produtores São João dos Marrocos</span>
          </div>
          <nav className="site-footer-links" aria-label="Navegação do rodapé">
            <button type="button" onClick={handleNavigateHome}>Produtos</button>
            <button type="button" onClick={handleNavigateProducers}>Produtores</button>
            <button type="button" onClick={() => authenticatedProducer ? setCurrentView("dashboard") : setLoginModalOpen(true)}>
              {authenticatedProducer ? "Meu painel" : "Área do produtor"}
            </button>
            <a href="https://www.instagram.com/povsaojoaodosmarrocos/" target="_blank" rel="noopener noreferrer" aria-label="Instagram da associação: @povsaojoaodosmarrocos">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
              </svg>
              Instagram
            </a>
          </nav>
          <span className="site-footer-credit">Projeto de extensão · IFPI</span>
        </div>
      </footer>

      {/* BOTÃO FLUTUANTE DE SACOLA / CARRINHO (Fixado na tela quando há itens) */}
      {currentView !== "dashboard" && !authenticatedProducer?.admin && <FloatingCartButton
        cartCount={cartCount}
        cartTotal={cartTotal}
        onOpenCart={() => setCartOpen(true)}
        shouldShake={cartShake}
      />}

      {/* Tela 03 - Carrinho e Finalização */}
      <CartDrawer
        isOpen={cartOpen && currentView !== "dashboard" && !authenticatedProducer?.admin}
        onClose={() => setCartOpen(false)}
        cart={availableCart}
        products={activeProducts}
        producers={publicProducers}
        onUpdateQuantity={alterarQuantidade}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={handleClearCart}
        clientName={clientName}
        setClientName={setClientName}
        onSelectProducer={handleSelectProducer}
      />

      <ProductDetailModal
        product={currentDetailProduct}
        producer={
          selectedProductForDetail
            ? producers.find(
                (producer) =>
                  producer.id === selectedProductForDetail.producerId,
              ) || null
            : null
        }
        currentQuantityInCart={
          selectedProductForDetail ? cart[selectedProductForDetail.id] || 0 : 0
        }
        onClose={() => setSelectedProductForDetail(null)}
        onSetCartQuantity={definirQuantidade}
        onSelectProducer={handleSelectProducer}
        onOpenCart={() => {
          setSelectedProductForDetail(null)
          setCartOpen(true)
        }}
      />

      {/* Tela 04 - Login do Produtor */}
      <ProducerLoginModal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        producers={producers}
        onLoginSuccess={handleLoginSuccess}
      />

      {/* Tela 06 - Cadastro / Edição de Produto */}
      {authenticatedProducer && productModalOpen && (
        <ProductFormModal
          isOpen={productModalOpen}
          onClose={() => {
            setProductModalOpen(false)
            setEditingProduct(null)
          }}
          producerId={authenticatedProducer.id}
          editingProduct={editingProduct}
          onSaveProduct={handleSaveProduct}
        />
      )}

      {/* Notificação Flutuante de Confirmação Suave e Corrigida */}
      {toast && (
        <div
          className="toast animate-in fade-in slide-in-from-top-3 duration-300"
          role="status"
          aria-live="polite"
        >
          <span className="toast-icon">
            <Check size={14} strokeWidth={3} />
          </span>
          <span className="toast-message">{toast}</span>
        </div>
      )}
    </div>
  )
}
