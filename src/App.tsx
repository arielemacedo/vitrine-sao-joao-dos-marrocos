import React, { useState, useEffect, useMemo } from "react"
import { Producer, Product, ProductCategory, ProductStatus } from "./types"
import { INITIAL_PRODUCERS, INITIAL_PRODUCTS } from "./data/mockData"
import associationLogo from "./assets/logo-associacao.png"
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
} from "lucide-react"

const CATEGORIES: ("Todos" | ProductCategory)[] = [
  "Todos",
  "Verdura",
  "Fruta",
  "Doces",
  "Hortaliças",
  "Polpas",
  "Cereais",
]

const LEGACY_DEFAULT_IMAGES: Record<string, string> = {
  "p-1":
    "https://images.unsplash.com/photo-1524179091875-bf99a9a6fa57?auto=format&fit=crop&w=800&q=80",
  "p-4":
    "https://images.unsplash.com/photo-1588879462716-16057ceec585?auto=format&fit=crop&w=800&q=80",
  "p-6":
    "https://images.unsplash.com/photo-1550258987-190a2d41a8ba?auto=format&fit=crop&w=800&q=80",
  "p-7":
    "https://images.unsplash.com/photo-1617112848923-cc2234396a8d?auto=format&fit=crop&w=800&q=80",
  "p-8":
    "https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?auto=format&fit=crop&w=800&q=80",
  "p-9":
    "https://images.unsplash.com/photo-1582293041079-7814c2f12063?auto=format&fit=crop&w=800&q=80",
  "p-10":
    "https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=800&q=80",
  "p-11":
    "https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&w=800&q=80",
  "p-12":
    "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80",
  "p-13":
    "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=80",
  "p-14":
    "https://images.unsplash.com/photo-1627483262268-9c2b5b2834b5?auto=format&fit=crop&w=800&q=80",
}

const LEGACY_PRODUCER_AVATARS: Record<string, string[]> = {
  "prod-1": [
    "https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/70/Farmer_%28202116649%29.jpeg/500px-Farmer_%28202116649%29.jpeg",
  ],
  "prod-2": [
    "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a6/Agricultora_da_Baixada_Maranhense.jpg/500px-Agricultora_da_Baixada_Maranhense.jpg",
  ],
  "prod-3": [
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/91/Campesino_Venezolano%2C_Edo._Yaracuy.jpg/500px-Campesino_Venezolano%2C_Edo._Yaracuy.jpg",
  ],
}

function loadProducts(): Product[] {
  try {
    const saved = localStorage.getItem("marrocos_products")
    if (!saved) return INITIAL_PRODUCTS

    let migrated = false
    const products = (JSON.parse(saved) as Product[]).map((product) => {
      const initialProduct = INITIAL_PRODUCTS.find(
        (initial) => initial.id === product.id,
      )
      if (
        initialProduct &&
        LEGACY_DEFAULT_IMAGES[product.id] === product.image
      ) {
        migrated = true
        return {
          ...product,
          image: initialProduct.image,
          imageAttribution: initialProduct.imageAttribution,
        }
      }
      return product
    })
    const seededProduct = INITIAL_PRODUCTS.find(
      (product) => product.id === "p-15",
    )
    if (
      seededProduct &&
      !products.some((product) => product.id === seededProduct.id)
    ) {
      products.push(seededProduct)
      migrated = true
    }

    if (migrated) {
      localStorage.setItem("marrocos_products", JSON.stringify(products))
    }
    return products
  } catch {
    return INITIAL_PRODUCTS
  }
}

function loadProducers(): Producer[] {
  try {
    const saved = localStorage.getItem("marrocos_producers")
    if (!saved) return INITIAL_PRODUCERS

    let migrated = false
    const producers = (JSON.parse(saved) as Producer[]).map((producer) => {
      const initialProducer = INITIAL_PRODUCERS.find(
        (initial) => initial.id === producer.id,
      )
      const legacyAvatars = LEGACY_PRODUCER_AVATARS[producer.id]
      if (!initialProducer || !legacyAvatars) return producer

      const avatarWasUpdated = legacyAvatars.includes(producer.avatar)
      const avatar = avatarWasUpdated ? initialProducer.avatar : producer.avatar

      if (!avatarWasUpdated) {
        return producer
      }

      migrated = true
      const updatedProducer = { ...producer, avatar }
      delete updatedProducer.avatarAttribution
      return updatedProducer
    })
    const seededProducer = INITIAL_PRODUCERS.find(
      (producer) => producer.id === "prod-4",
    )
    if (
      seededProducer &&
      !producers.some((producer) => producer.id === seededProducer.id)
    ) {
      producers.push(seededProducer)
      migrated = true
    }

    if (migrated) {
      localStorage.setItem("marrocos_producers", JSON.stringify(producers))
    }
    return producers
  } catch {
    return INITIAL_PRODUCERS
  }
}

export default function App() {
  // Local storage persistence
  const [producers, setProducers] = useState<Producer[]>(loadProducers)

  const [products, setProducts] = useState<Product[]>(loadProducts)

  const [cart, setCart] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem("marrocos_cart")
      return saved ? JSON.parse(saved) : {}
    } catch {
      return {}
    }
  })

  const [clientName, setClientName] = useState<string>(() => {
    return localStorage.getItem("marrocos_client_name") || ""
  })

  // Save changes to localStorage
  useEffect(() => {
    localStorage.setItem("marrocos_producers", JSON.stringify(producers))
  }, [producers])

  useEffect(() => {
    localStorage.setItem("marrocos_products", JSON.stringify(products))
  }, [products])

  useEffect(() => {
    localStorage.setItem("marrocos_cart", JSON.stringify(cart))
  }, [cart])

  useEffect(() => {
    localStorage.setItem("marrocos_client_name", clientName)
  }, [clientName])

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

  const [activeCategory, setActiveCategory] =
    useState<"Todos" | ProductCategory>("Todos")
  const [searchQuery, setSearchQuery] = useState("")
  const [minimumPrice, setMinimumPrice] = useState("")
  const [maximumPrice, setMaximumPrice] = useState("")
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [sortOrder, setSortOrder] = useState("recommended")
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
  const cartCount = Object.values(cart).reduce((total, qty) => total + qty, 0)
  const cartTotal = products.reduce(
    (total, p) => total + p.price * (cart[p.id] || 0),
    0,
  )

  const handleAddToCart = (product: Product) => {
    setCart((curr) => ({
      ...curr,
      [product.id]: (curr[product.id] || 0) + 1,
    }))
    showToast(`"${product.name}" adicionado à sacola!`)
    // Trigger shake animation on floating cart
    setCartShake(false)
    requestAnimationFrame(() => setCartShake(true))
    setTimeout(() => setCartShake(false), 600)
  }

  const handleSetCartQuantity = (productId: string, quantity: number) => {
    setCart((curr) => {
      const updated = { ...curr }
      if (quantity <= 0) {
        delete updated[productId]
      } else {
        updated[productId] = quantity
      }
      return updated
    })
  }

  const handleUpdateCartQuantity = (productId: string, delta: number) => {
    setCart((curr) => {
      const next = (curr[productId] || 0) + delta
      const updated = { ...curr }
      if (next <= 0) {
        delete updated[productId]
      } else {
        updated[productId] = next
      }
      return updated
    })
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
    setAuthenticatedProducer(producer)
    setCurrentView("dashboard")
    showToast(`Bem-vindo(a), ${producer.name}!`)
  }

  const handleLogout = () => {
    setAuthenticatedProducer(null)
    setCurrentView("showcase")
    showToast("Sessão encerrada.")
  }

  const handleUpdateProducer = (updated: Producer) => {
    setProducers((list) => list.map((p) => (p.id === updated.id ? updated : p)))
    if (authenticatedProducer?.id === updated.id) {
      setAuthenticatedProducer(updated)
    }
    showToast("Perfil atualizado com sucesso!")
  }

  // Product CRUD (RF11, RF12)
  const handleToggleProductStatus = (productId: string) => {
    setProducts((list) =>
      list.map((p) => {
        if (p.id === productId) {
          const newStatus: ProductStatus =
            p.status === "Ativo" ? "Inativo" : "Ativo"
          showToast(`Produto agora está ${newStatus} na vitrine`)
          return { ...p, status: newStatus }
        }
        return p
      }),
    )
  }

  const handleDeleteProduct = (productId: string) => {
    setProducts((list) => list.filter((p) => p.id !== productId))
    setCart((curr) => {
      const updated = { ...curr }
      delete updated[productId]
      return updated
    })
    showToast("Produto excluído.")
  }

  const handleSaveProduct = (product: Product) => {
    const exists = products.some(item => item.id === product.id)
    const nextProducts = exists
      ? products.map(item => item.id === product.id ? product : item)
      : [product, ...products]
    try {
      localStorage.setItem("marrocos_products", JSON.stringify(nextProducts))
    } catch {
      throw new Error("O armazenamento do navegador está cheio. Escolha uma foto menor ou remova produtos que não usa.")
    }
    setProducts(nextProducts)
    showToast(exists ? `Produto "${product.name}" atualizado!` : `Novo produto "${product.name}" cadastrado!`)
    setProductModalOpen(false)
    setEditingProduct(null)
  }

  // Public Showcase Products (RN01: Somente produtos "Ativo")
  const activeProducts = useMemo(() => {
    return products.filter((p) => p.status === "Ativo")
  }, [products])

  const filteredProducts = useMemo(() => {
    return activeProducts.filter((product) => {
      const matchesCategory =
        activeCategory === "Todos" || product.category === activeCategory
      const matchesMinimumPrice =
        minimumPrice === "" || product.price >= Number(minimumPrice)
      const matchesMaximumPrice =
        maximumPrice === "" || product.price <= Number(maximumPrice)

      const producer = producers.find((pr) => pr.id === product.producerId)
      const producerName = producer?.name || ""

      const query = searchQuery.toLowerCase().trim()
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
    activeCategory,
    minimumPrice,
    maximumPrice,
    searchQuery,
    producers,
  ])

  const sortedProducts = useMemo(() => {
    const result = [...filteredProducts]
    switch (sortOrder) {
      case "price-ascending":
        return result.sort((a, b) => a.price - b.price)
      case "price-descending":
        return result.sort((a, b) => b.price - a.price)
      case "name":
        return result.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
      default:
        return result
    }
  }, [filteredProducts, sortOrder])

  // Selected producer for Tela 02
  const selectedProducer = useMemo(() => {
    if (!selectedProducerId) return null
    return producers.find((p) => p.id === selectedProducerId) || null
  }, [selectedProducerId, producers])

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

      {/* VIEW SWITCHER */}
      {currentView === "dashboard" && authenticatedProducer ? (
        /* Tela 05 - Painel do Produtor */
        <ProducerDashboard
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
          cart={cart}
          onBack={handleNavigateHome}
          onAddToCart={handleAddToCart}
          onUpdateQuantity={handleUpdateCartQuantity}
          onRemoveItem={handleRemoveCartItem}
          onSelectProducer={handleSelectProducer}
          onOpenDetail={(product) => setSelectedProductForDetail(product)}
        />
      ) : currentView === "producers-list" ? (
        /* Tela de Lojas dos Produtores (separada da tela inicial) */
        <ProducersListView
          producers={producers}
          products={products}
          onSelectProducer={handleSelectProducer}
          onBackToShowcase={handleNavigateHome}
        />
      ) : (
        /* Tela 01 - Vitrine Principal */
        <main>
          {/* Vitrine de Produtos */}
          <section className="section home-products shell" id="produtos">
            <div className="compact-banner">
              <div className="compact-banner-inner">
                <div className="compact-banner-content">
                  <span className="compact-banner-tag">
                    <img
                      src={associationLogo}
                      alt=""
                      className="h-5 w-5 rounded-full bg-white object-contain p-0.5"
                    />
                    Associação São João dos Marrocos
                  </span>
                  <h1>Sabores da nossa terra</h1>
                  <p>
                    Conheça os produtos da agricultura familiar e compre direto
                    dos produtores da associação.
                  </p>
                </div>
              </div>
              <div className="compact-banner-bg" aria-hidden="true" />
            </div>
            <div className="section-heading flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 mb-4 sm:mb-6">
              <div>
                <h2>Nossos Produtos</h2>
              </div>
            </div>

            <div className="catalog-layout">
              <div className="catalog-results">
                {/* Categorias Rápidas em formato de Chips/Pills */}
                <div
                  className="categories mb-3 sm:mb-4"
                  role="tablist"
                  aria-label="Categorias de produtos"
                >
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={activeCategory === cat}
                      className={activeCategory === cat ? "active" : ""}
                      onClick={() => setActiveCategory(cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="catalog-results-bar">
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
                        <option value="recommended">Recomendados</option>
                        <option value="price-ascending">Menor preço</option>
                        <option value="price-descending">Maior preço</option>
                        <option value="name">Nome (A–Z)</option>
                      </select>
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
                      {(activeCategory !== "Todos" ||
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
                </div>

                {filtersOpen && (
                  <div className="catalog-filters" id="catalog-filter-options">
                    <label className="filter-category-select">
                      <span>Categoria</span>
                      <select
                        aria-label="Filtrar por categoria"
                        value={activeCategory}
                        onChange={(event) => {
                          const selectedCategory = CATEGORIES.find(
                            (category) => category === event.target.value,
                          )
                          if (selectedCategory)
                            setActiveCategory(selectedCategory)
                        }}
                      >
                        {CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </label>

                    <fieldset className="filter-group">
                      <legend>Preço</legend>
                      <div className="price-filter">
                        <label>
                          <span>Mínimo (R$)</span>
                          <input
                            aria-label="Preço mínimo"
                            type="number"
                            min="0"
                            step="0.01"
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
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="Sem limite"
                            value={maximumPrice}
                            onChange={(event) =>
                              setMaximumPrice(event.target.value)
                            }
                          />
                        </label>
                      </div>
                    </fieldset>
                    <button
                      type="button"
                      className="clear-filters"
                      onClick={() => {
                        setActiveCategory("Todos")
                        setMinimumPrice("")
                        setMaximumPrice("")
                        setSearchQuery("")
                      }}
                    >
                      Limpar filtros
                    </button>
                  </div>
                )}

                {/* Grade de Produtos (2 POR TELA NO CELULAR) */}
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
                        setActiveCategory("Todos")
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
                          onUpdateQuantity={handleUpdateCartQuantity}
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
          </section>
        </main>
      )}

      {/* Footer Compacto */}
      <footer className="bg-[#f8f4eb] border-t border-[#dfe4dc] py-8 mt-12">
        <div className="shell flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div>
            <strong className="font-serif text-base text-[#0b2d1d] block">
              Associação São João dos Marrocos
            </strong>
            <p className="text-xs text-[#677269] mt-0.5">
              Agricultura familiar e conexão direta entre consumidor e produtor
              rural.
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs font-semibold text-[#173f2a]">
            <button
              type="button"
              onClick={handleNavigateHome}
              className="hover:underline cursor-pointer"
            >
              Vitrine
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={handleNavigateProducers}
              className="hover:underline cursor-pointer"
            >
              Lojas dos Produtores
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={() => setLoginModalOpen(true)}
              className="hover:underline text-[#c96742] cursor-pointer"
            >
              Área do Produtor
            </button>
          </div>
        </div>
      </footer>

      {/* BOTÃO FLUTUANTE DE SACOLA / CARRINHO (Fixado na tela quando há itens) */}
      <FloatingCartButton
        cartCount={cartCount}
        cartTotal={cartTotal}
        onOpenCart={() => setCartOpen(true)}
        shouldShake={cartShake}
      />

      {/* Tela 03 - Carrinho e Finalização */}
      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        products={products}
        producers={producers}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={handleClearCart}
        clientName={clientName}
        setClientName={setClientName}
        onSelectProducer={handleSelectProducer}
      />

      <ProductDetailModal
        product={selectedProductForDetail}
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
        onSetCartQuantity={handleSetCartQuantity}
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
