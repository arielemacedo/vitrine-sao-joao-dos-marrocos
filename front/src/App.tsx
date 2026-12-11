import { useCatalogoPublico } from "./hooks/useCatalogoPublico"
import { EstadoCatalogo } from "./components/EstadoCatalogo"
import { useCatalogoManager } from "./hooks/useCatalogoManager"

import { useFiltrosCatalogo } from "./hooks/useFiltrosCatalogo"

import { useSacola } from "./hooks/useSacola"

import { AssociationDashboard } from "./components/AssociationDashboard"
import { AguardandoAprovacao } from "./components/AguardandoAprovacao"

import { CATEGORIAS_PRODUTO } from "./data/tiposProduto"

import associationLogo from "./assets/logo-associacao.png"

import { useState, useEffect, useMemo, useRef } from "react"

import { Producer, Product, ProductCategory } from "./types"

import { Header } from "./components/Header"

import { ShowcaseView } from "./components/ShowcaseView"

import { ProductDetailModal } from "./components/ProductDetailModal"

import { ProducerPage } from "./components/ProducerPage"

import { ProducersListView } from "./components/ProducersListView"

import { CartDrawer } from "./components/CartDrawer"

import { FloatingCartButton } from "./components/FloatingCartButton"

import { ProducerLoginModal } from "./components/ProducerLoginModal"

import { ProducerDashboard } from "./components/ProducerDashboard"

import { ProductFormModal } from "./components/ProductFormModal"

import { Check } from "lucide-react"

import { carregarSessao, EVENTO_SESSAO_ENCERRADA } from "./services/sessao"
import { recuperarPerfil } from "./services/autenticacao"

const CATEGORIAS_FILTRO: ("Todos" | ProductCategory)[] = [
  "Todos",
  ...CATEGORIAS_PRODUTO,
]

export default function App() {
  const [verificandoSessao, setVerificandoSessao] = useState(() => Boolean(carregarSessao()))

  const [toast, setToast] = useState<string | null>(null)
  const [currentView, setCurrentView] =
    useState<"showcase" | "producers-list" | "producer-page" | "dashboard">(
      "showcase",
    )
  const [selectedProducerId, setSelectedProducerId] = useState<string | null>(
    null,
  )
  const [selectedProductForDetail, setSelectedProductForDetail] =
    useState<Product | null>(null)
  const [cartOpen, setCartOpen] = useState(false)
  const [loginModalOpen, setLoginModalOpen] = useState(false)
  const [productModalOpen, setProductModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)

  const showToast = (message: string) => {
    setToast(message)
  }

  let trocarSacolaRef: (contaId: string | null) => void = () => {}
  let removerItemRef: (productId: string) => void = () => {}
  let recarregarCatalogoRef: () => void = () => {}

  const {
    produtoresAdmin, carregandoAdmin, erroAdmin, recarregarAdmin,
    products,
    carregandoProdutos,
    erroProdutos,
    recarregarProdutos,
    authenticatedProducer,
    entrarNaConta: entrarNaContaBase,
    sairDaConta: sairDaContaBase,
    atualizarStatusCadastro,
    aprovarCadastro,
    atualizarPerfil,
    trocarFotoPerfil,
    removerFotoPerfil,
    trocarSenha,
    alternarSituacaoProduto,
    excluirProduto,
    salvarProduto: salvarProdutoBase,
  } = useCatalogoManager({
    onToast: showToast,
    onAccountSwitch: (contaId) => trocarSacolaRef(contaId),
    onRemoveFromCart: (productId) => removerItemRef(productId),
    onVitrineAlterada: () => recarregarCatalogoRef(),
  })

  const {
    publicProducers, activeProducts, producerById,
    carregando: carregandoCatalogo, erro: erroCatalogo,
    confirmado: catalogoConfirmado, recarregar: recarregarCatalogo,
  } = useCatalogoPublico()

  recarregarCatalogoRef = recarregarCatalogo

  const {
    sacola: cart,
    nomeCliente: clientName,
    setNomeCliente: setClientName,
    quantidadeItens: cartCount,
    total: cartTotal,
    definirQuantidade,
    alterarQuantidade,
    adicionarItem,
    removerItem,
    trocarConta,
  } = useSacola(activeProducts, setToast, catalogoConfirmado)

  const trocarSacola = (contaId: string | null) => {
    trocarConta(contaId)
    setCartOpen(false)
    setSelectedProductForDetail(null)
  }

  trocarSacolaRef = trocarSacola
  removerItemRef = removerItem

  const {
    categorias: categoriasSelecionadas,
    busca: searchQuery,
    setBusca: setSearchQuery,

    precoMinimo: minimumPrice,
    setPrecoMinimo: setMinimumPrice,

    precoMaximo: maximumPrice,
    setPrecoMaximo: setMaximumPrice,

    aberto: filtersOpen,
    setAberto: setFiltersOpen,
    refPainel: filtrosRef,

    ordem: sortOrder,
    setOrdem: setSortOrder,
    produtosOrdenados: sortedProducts,

    alternarCategoria,
    limparPreco,
    limparFiltros,
  } = useFiltrosCatalogo(activeProducts, publicProducers)

  const [cartShake, setCartShake] = useState(false)

  // Avisos temporários.

  useEffect(() => {
    if (!toast) return

    const timer = setTimeout(() => setToast(null), 2800)

    return () => clearTimeout(timer)
  }, [toast])

  const adicionarProdutoNaSacola = (product: Product) => {
    if (!adicionarItem(product.id)) return

    showToast(`"${product.name}" adicionado à sacola!`)

    // Trigger shake animation on floating cart

    setCartShake(false)

    requestAnimationFrame(() => setCartShake(true))

    setTimeout(() => setCartShake(false), 600)
  }

  const removerDaSacola = (produtoId: string) => {
    removerItem(produtoId)

    showToast("Item removido da sacola.")
  }

  // Navegação entre telas.

  const abrirProdutor = (producerId: string) => {
    recarregarCatalogo()
    setSelectedProducerId(producerId)

    setCurrentView("producer-page")

    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const abrirVitrine = () => {
    recarregarCatalogo()
    setSelectedProducerId(null)

    setCurrentView("showcase")

    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const abrirProdutores = () => {
    recarregarCatalogo()
    setSelectedProducerId(null)

    setCurrentView("producers-list")

    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const entrarNaConta = (producer: Producer) => {
    if (!entrarNaContaBase(producer)) return
    setCurrentView("dashboard")
    window.scrollTo({ top: 0, behavior: "auto" })
  }

  const sairDaConta = async () => {
    await sairDaContaBase()
    setProductModalOpen(false)
    setEditingProduct(null)
    setCurrentView("showcase")
    window.scrollTo({ top: 0, behavior: "auto" })
  }

  useEffect(() => {
    let cancelado = false

    async function restaurarConta() {
      try {
        const perfil = await recuperarPerfil()
        if (cancelado || !perfil) return

        entrarNaContaBase(perfil)
        setCurrentView("dashboard")
      } catch {
        if (!cancelado) {
          setToast("Não foi possível recuperar sua conta. Tente entrar novamente.")
        }
      } finally {
        if (!cancelado) setVerificandoSessao(false)
      }
    }

    void restaurarConta()
    return () => {
      cancelado = true
    }
  }, [])

  useEffect(() => {
    const aoExpirar = () => {
      setCurrentView("showcase")
      setProductModalOpen(false)
      setEditingProduct(null)
      setLoginModalOpen(true)
    }
    window.addEventListener(EVENTO_SESSAO_ENCERRADA, aoExpirar)
    return () => window.removeEventListener(EVENTO_SESSAO_ENCERRADA, aoExpirar)
  }, [])

  // Cadastro pendente: ao voltar para a aba, busca o status de novo no backend.
  // Se a associação já aprovou, o painel aparece sozinho.
  const atualizarStatusRef = useRef(atualizarStatusCadastro)
  atualizarStatusRef.current = atualizarStatusCadastro
  const idCadastroPendente =
    authenticatedProducer && !authenticatedProducer.admin && authenticatedProducer.authorized === false
      ? authenticatedProducer.id
      : null

  useEffect(() => {
    if (!idCadastroPendente) return
    const INTERVALO_MINIMO = 10_000
    // O status acabou de vir do login ou do carregamento da página.
    let ultimaChecagem = Date.now()
    let emAndamento = false

    const checar = () => {
      if (document.visibilityState !== "visible" || emAndamento) return
      if (Date.now() - ultimaChecagem < INTERVALO_MINIMO) return
      emAndamento = true
      ultimaChecagem = Date.now()
      // Falhas de rede ficam em silêncio; tenta de novo na próxima volta à aba.
      atualizarStatusRef.current().catch(() => {}).finally(() => {
        emAndamento = false
      })
    }

    document.addEventListener("visibilitychange", checar)
    window.addEventListener("focus", checar)
    return () => {
      document.removeEventListener("visibilitychange", checar)
      window.removeEventListener("focus", checar)
    }
  }, [idCadastroPendente])

  const salvarProduto = async (product: Product, imagem?: Blob) => {
    // Se a API recusar, o erro volta para o formulário, que continua aberto.
    await salvarProdutoBase(product, imagem)
    setProductModalOpen(false)
    setEditingProduct(null)
  }

  // Selected producer for Tela 02

  const selectedProducer = useMemo(() => {
    if (!selectedProducerId) return null

    return producerById.get(selectedProducerId) || null
  }, [selectedProducerId, producerById])

  const currentDetailProduct =
    activeProducts.find(
      (product) =>
        product.id === selectedProductForDetail?.id &&
        product.status === "Ativo",
    ) || null

  const renderizarCategorias = (classe: string) => (
    <div className={classe} role="group" aria-label="Categorias de produtos">
      {CATEGORIAS_FILTRO.map((categoria) => {
        const selecionada =
          categoria === "Todos"
            ? categoriasSelecionadas.length === 0
            : categoriasSelecionadas.includes(categoria)

        return (
          <button
            key={categoria}
            type="button"
            aria-pressed={selecionada}
            className={selecionada ? "active" : ""}
            onClick={() => alternarCategoria(categoria)}
          >
            {categoria}
          </button>
        )
      })}
    </div>
  )

  if (verificandoSessao) {
    return (
      <div
        className="min-h-screen flex items-center justify-center bg-[#fffdf8]"
        role="status"
        aria-live="polite"
      >
        <p className="text-sm text-[#173f2a]">Carregando…</p>
      </div>
    )
  }

  return (
    <div className="app min-h-screen flex flex-col bg-[#fffdf8] text-[#18231d]">
      {/* Header com produtor no menu e sem botão de sacola (agora flutuante) */}
      <Header
        currentProducer={authenticatedProducer}
        onOpenLogin={() => setLoginModalOpen(true)}
        onOpenDashboard={() => setCurrentView("dashboard")}
        onNavigateHome={abrirVitrine}
        onNavigateProducers={abrirProdutores}
        currentView={currentView}
      />

      {/* VIEW SWITCHER */}
      {currentView === "dashboard" && authenticatedProducer ? (
        /* Tela 05 - Painel do Produtor */

        authenticatedProducer.admin ? (
          <AssociationDashboard
            producers={produtoresAdmin}
            loading={carregandoAdmin}
            loadError={erroAdmin}
            onRetry={recarregarAdmin}
            onApprove={async id => { await aprovarCadastro(id); recarregarCatalogo() }}
            onLogout={sairDaConta}
            onViewShowcase={abrirVitrine}
          />
        ) : authenticatedProducer.authorized === false ? (
          <AguardandoAprovacao
            producer={authenticatedProducer}
            onSair={sairDaConta}
            onAbrirProdutos={abrirVitrine}
            onAbrirProdutores={abrirProdutores}
          />
        ) : (
          <ProducerDashboard
            currentProducer={authenticatedProducer}
            products={products}
            loadingProducts={carregandoProdutos}
            productsError={erroProdutos}
            onRetryProducts={recarregarProdutos}
            onUpdateProducer={atualizarPerfil}
            onChangePhoto={trocarFotoPerfil}
            onRemovePhoto={removerFotoPerfil}
            onChangePassword={trocarSenha}
            onToggleStatus={alternarSituacaoProduto}
            onDeleteProduct={excluirProduto}
            onOpenCreateProduct={() => {
              setEditingProduct(null)

              setProductModalOpen(true)
            }}
            onOpenEditProduct={(prod) => {
              setEditingProduct(prod)

              setProductModalOpen(true)
            }}
            onLogout={sairDaConta}
            onViewShowcase={abrirVitrine}
          />
        )
      ) : currentView === "producer-page" ? selectedProducer ? (
        /* Tela 02 - Página Individual do Produtor */

        <>
        <EstadoCatalogo carregando={carregandoCatalogo} erro={erroCatalogo} onRetry={recarregarCatalogo} />
        <ProducerPage
          producer={selectedProducer}
          products={activeProducts}
          cart={cart}
          onBack={abrirVitrine}
          onAddToCart={adicionarProdutoNaSacola}
          onUpdateQuantity={alterarQuantidade}
          onRemoveItem={removerDaSacola}
          onSelectProducer={abrirProdutor}
          onOpenDetail={(product) => setSelectedProductForDetail(product)}
        />
        </>
      ) : (
        <section className="shell py-8">
          {carregandoCatalogo || erroCatalogo
            ? <EstadoCatalogo carregando={carregandoCatalogo} erro={erroCatalogo} onRetry={recarregarCatalogo} />
            : <p className="mb-4">Este produtor não está mais disponível.</p>}
          <button className="button button-ghost" onClick={abrirVitrine}>Voltar à vitrine</button>
        </section>
      ) : currentView === "producers-list" ? (
        /* Tela de Lojas dos Produtores (separada da tela inicial) */

        <ProducersListView
          carregando={carregandoCatalogo}
          erro={erroCatalogo}
          onRetry={recarregarCatalogo}
          producers={publicProducers}
          products={activeProducts}
          onSelectProducer={abrirProdutor}
          onBackToShowcase={abrirVitrine}
        />
      ) : (
        /* Tela 01 - Vitrine Principal */
        <ShowcaseView
          categorias={renderizarCategorias("categories")}
          semProdutos={activeProducts.length === 0}
          carregando={carregandoCatalogo}
          erro={erroCatalogo}
          onRetry={recarregarCatalogo}
          sortedProducts={sortedProducts}
          producerById={producerById}
          cart={cart}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          sortOrder={sortOrder}
          setSortOrder={setSortOrder}
          filtersOpen={filtersOpen}
          setFiltersOpen={setFiltersOpen}
          filtrosRef={filtrosRef}
          minimumPrice={minimumPrice}
          setMinimumPrice={setMinimumPrice}
          maximumPrice={maximumPrice}
          setMaximumPrice={setMaximumPrice}
          categoriasSelecionadas={categoriasSelecionadas}
          alternarCategoria={alternarCategoria}
          onLimparPreco={limparPreco}
          onLimparFiltros={limparFiltros}
          onAbrirProdutores={abrirProdutores}
          onAbrirProdutor={abrirProdutor}
          onAdicionarProdutoNaSacola={adicionarProdutoNaSacola}
          onAlterarQuantidade={alterarQuantidade}
          onRemoverDaSacola={removerDaSacola}
          onAbrirDetalhe={(product) => setSelectedProductForDetail(product)}
        />
      )}

      <footer className="site-footer mt-auto">
        <div className="shell site-footer-row">
          <div className="site-footer-identity">
            <img src={associationLogo} alt="" />
            <span>Associação de Produtores São João dos Marrocos</span>
          </div>
          <nav className="site-footer-links" aria-label="Navegação do rodapé">
            <button type="button" onClick={abrirVitrine}>
              Produtos
            </button>
            <button type="button" onClick={abrirProdutores}>
              Produtores
            </button>
            <button
              type="button"
              onClick={() =>
                authenticatedProducer
                  ? setCurrentView("dashboard")
                  : setLoginModalOpen(true)
              }
            >
              {authenticatedProducer ? "Meu painel" : "Área do produtor"}
            </button>
            <a
              href="https://www.instagram.com/povsaojoaodosmarrocos/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram da associação: @povsaojoaodosmarrocos"
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle
                  cx="17.5"
                  cy="6.5"
                  r="1"
                  fill="currentColor"
                  stroke="none"
                />
              </svg>
              Instagram
            </a>
          </nav>
          <span className="site-footer-credit">Projeto de extensão · IFPI</span>
        </div>
      </footer>

      {/* BOTÃO FLUTUANTE DE SACOLA / CARRINHO (Fixado na tela quando há itens) */}
      {currentView !== "dashboard" && !authenticatedProducer?.admin && (
        <FloatingCartButton
          cartCount={cartCount}
          cartTotal={cartTotal}
          onOpenCart={() => { recarregarCatalogo(); setCartOpen(true) }}
          shouldShake={cartShake}
        />
      )}

      {/* Tela 03 - Carrinho e Finalização */}
      <CartDrawer
        validandoCatalogo={!catalogoConfirmado}
        erroCatalogo={erroCatalogo}
        onRetry={recarregarCatalogo}
        isOpen={
          cartOpen &&
          currentView !== "dashboard" &&
          !authenticatedProducer?.admin
        }
        onClose={() => setCartOpen(false)}
        cart={cart}
        products={activeProducts}
        producers={publicProducers}
        onUpdateQuantity={alterarQuantidade}
        onRemoveItem={removerDaSacola}
        clientName={clientName}
        setClientName={setClientName}
        onSelectProducer={abrirProdutor}
      />

      <ProductDetailModal
        product={currentDetailProduct}
        producer={
          selectedProductForDetail
            ? producerById.get(selectedProductForDetail.producerId) || null
            : null
        }
        currentQuantityInCart={
          selectedProductForDetail ? cart[selectedProductForDetail.id] || 0 : 0
        }
        onClose={() => setSelectedProductForDetail(null)}
        onSetCartQuantity={definirQuantidade}
        onSelectProducer={abrirProdutor}
        onOpenCart={() => {
          setSelectedProductForDetail(null)

          recarregarCatalogo()
          setCartOpen(true)
        }}
      />

      {/* Tela 04 - Login do Produtor */}
      <ProducerLoginModal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        onLoginSuccess={entrarNaConta}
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
          onSaveProduct={salvarProduto}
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
