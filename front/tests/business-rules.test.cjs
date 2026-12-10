const test = require("node:test")
const assert = require("node:assert/strict")
const fs = require("node:fs")
const { load, nodes, render, reset } = require("./helpers/runtime.cjs")
const { interpretarPrecoProduto, normalizarTelefone } = load("src/utils/validacao.ts")
const { removerItensIndisponiveis } = load("src/utils/sacola.ts")
const { gerarLinkPedidoWhatsApp } = load("src/utils/whatsapp.ts")
const producer = { id: "prod-1", name: "João", phone: "86994419240" }
const other = { id: "prod-2", name: "Maria", phone: "99985071314" }
const product = { id: "a", name: "Alface", type: "Crespa", price: 3.5, unit: "UN", category: "Hortaliças", image: "photo", status: "Ativo", producerId: producer.id }
const second = { ...product, id: "b", name: "Banana", producerId: other.id }

test("preço aceita vírgula/ponto e rejeita texto, infinitos e mais de dois decimais", () => {
  assert.equal(interpretarPrecoProduto(" 3,50 "), 3.5)
  assert.equal(interpretarPrecoProduto("3.5"), 3.5)
  for (const value of ["", "0", "-1", "3,50abc", "3.2.1", "Infinity", "1e3", "0,001"]) assert.ok(Number.isNaN(interpretarPrecoProduto(value)), value)
})
test("telefone distingue DDD 55 de código do país e valida números", () => {
  assert.equal(normalizarTelefone("(86) 99441-9240"), "5586994419240")
  assert.equal(normalizarTelefone("+55 99 98507-1314"), "5599985071314")
  assert.equal(normalizarTelefone("(55) 99999-1234"), "5555999991234")
  for (const value of ["", "123", "00000000000", "86994419240000"]) assert.throws(() => normalizarTelefone(value))
})
test("sacola exclui inativos, apagados e quantidades inválidas sem remover ativos", () => {
  const products = [product, { ...second, status: "Inativo" }]
  assert.deepEqual(removerItensIndisponiveis({ a: 2, b: 1, deleted: 5 }, products), { a: 2 })
  assert.deepEqual(removerItensIndisponiveis({ a: 2 }, [{ ...product, status: "Inativo" }]), {})
  for (const quantity of [NaN, Infinity, -1, 0, 1.5, "2"]) assert.deepEqual(removerItensIndisponiveis({ a: quantity }, [product]), {})
  const cart = { a: 2 }
  assert.equal(removerItensIndisponiveis(cart, [product]), cart)
})
test("pedido contém só produtos ativos do destinatário e soma o total correto", () => {
  const url = gerarLinkPedidoWhatsApp(producer, " Ana ", [
    { product, quantity: 2 }, { product: second, quantity: 5 },
    { product: { ...product, id: "c", name: "Couve", status: "Inativo" }, quantity: 1 },
  ])
  const message = new URL(url).searchParams.get("text")
  assert.ok(url.startsWith("https://wa.me/5586994419240?"))
  assert.ok(message.includes("*Nome:* Ana"))
  assert.ok(message.includes("7,00"))
  assert.ok(!message.includes("Banana") && !message.includes("Couve"))
  assert.equal(gerarLinkPedidoWhatsApp(producer, "", [{ product, quantity: 1 }]), "")
  assert.equal(gerarLinkPedidoWhatsApp(other, "Ana", [{ product, quantity: 1 }]), "")
})
const { CartDrawer } = load("src/components/CartDrawer.tsx")
function setupCart(open) {
  reset()
  const removed = [], opened = []
  let cleared = 0
  global.window = { open: url => { opened.push(url); return open(opened.length) } }
  const props = { isOpen: true, cart: { a: 1, b: 2 }, products: [product, second], producers: [producer, other], clientName: "Ana", onClose() {}, setClientName() {}, onUpdateQuantity() {}, onSelectProducer() {}, onRemoveItem: id => removed.push(id), onClearCart: () => cleared++ }
  return { props, removed, opened, cleared: () => cleared, tree: render(CartDrawer, props) }
}
const allButton = tree => tree.find(node => node.type === "button" && node.props.style?.color === "#ffffff")
test("envio individual remove apenas os itens do destinatário", () => {
  const state = setupCart(() => ({}))
  state.tree.find(node => node.props.title === "Enviar pedido para João").props.onClick()
  assert.deepEqual(state.removed, ["a"])
  assert.equal(state.cleared(), 0)
})
test("envio geral bem-sucedido limpa toda a sacola", () => {
  const state = setupCart(() => ({}))
  allButton(state.tree).props.onClick()
  assert.equal(state.opened.length, 2)
  assert.equal(state.cleared(), 1)
})
test("pop-ups bloqueados não apagam os itens; envio parcial remove somente os abertos", () => {
  let state = setupCart(() => null)
  allButton(state.tree).props.onClick()
  assert.equal(state.cleared(), 0)
  assert.deepEqual(state.removed, [])
  state = setupCart(index => index === 1 ? {} : null)
  allButton(state.tree).props.onClick()
  assert.equal(state.cleared(), 0)
  assert.deepEqual(state.removed, ["a"])
})
test("nome vazio não envia nem limpa; um produtor não mostra envio duplicado", () => {
  const state = setupCart(() => ({}))
  reset()
  const tree = render(CartDrawer, { ...state.props, clientName: "  ", cart: { a: 1 } })
  assert.ok(!tree.some(node => node.props.title === "Enviar pedido para João"))
  allButton(tree).props.onClick()
  assert.equal(state.opened.length, 0)
  assert.equal(state.cleared(), 0)
})
const { default: App } = load("src/App.tsx")
const { INITIAL_PRODUCERS, INITIAL_PRODUCTS } = load("src/data/mockData.ts")
const { ProducerLoginModal } = load("src/components/ProducerLoginModal.tsx")
const { ProducerDashboard } = load("src/components/ProducerDashboard.tsx")
function setupApp(initial = {}) {
  reset()
  const data = new Map(Object.entries(initial))
  let fail = false
  global.localStorage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => { if (fail) throw Error("quota"); data.set(key, value) } }
  global.window = { scrollTo() {} }
  let tree = render(App)
  tree.find(node => node.type === ProducerLoginModal).props.onLoginSuccess(INITIAL_PRODUCERS[0])
  tree = render(App)
  return { data, tree, dashboard: tree.find(node => node.type === ProducerDashboard).props, fail: () => { fail = true } }
}
test("produto inicial excluído não reaparece ao carregar os dados salvos", () => {
  const saved = INITIAL_PRODUCTS.filter(item => item.id !== "p-15")
  const state = setupApp({ marrocos_products: JSON.stringify(saved) })
  assert.ok(!state.dashboard.products.some(item => item.id === "p-15"))
})
test("ações do produtor não alteram produtos de outro perfil", () => {
  const state = setupApp()
  const foreign = INITIAL_PRODUCTS.find(item => item.producerId !== INITIAL_PRODUCERS[0].id)
  state.dashboard.onToggleStatus(foreign.id)
  state.dashboard.onDeleteProduct(foreign.id)
  assert.equal(state.data.has("marrocos_products"), false)
})
test("falha ao persistir desativação não altera os produtos na tela", () => {
  const state = setupApp()
  const own = INITIAL_PRODUCTS.find(item => item.producerId === INITIAL_PRODUCERS[0].id)
  state.fail()
  state.dashboard.onToggleStatus(own.id)
  const tree = render(App)
  assert.equal(tree.find(node => node.type === ProducerDashboard).props.products.find(item => item.id === own.id).status, own.status)
})
test("login consulta a API, preserva erro e não oferece acesso demonstrativo", async () => {
  reset()
  let logged = null
  const props = { isOpen: true, onClose() {}, onLoginSuccess(value) { logged = value } }
  let tree = render(ProducerLoginModal, props)
  assert.ok(!tree.some(node => node.children.includes("Acesso Rápido para Avaliação (1 Clique)")))
  tree.find(node => node.props.id === "login-email").props.onChange({ target: { value: "admin@example.com" } })
  tree.find(node => node.props.id === "login-password").props.onChange({ target: { value: "incorreta" } })
  global.fetch = async () => new Response(JSON.stringify({ erro: { mensagem: "E-mail ou senha inválidos" } }), { status: 401 })
  tree = render(ProducerLoginModal, props)
  await tree.find(node => node.type === "form").props.onSubmit({ preventDefault() {} })
  assert.equal(logged, null)
  assert.ok(render(ProducerLoginModal, props).some(node => node.props.role === "alert"))
  global.fetch = async () => new Response(JSON.stringify({ tokenAcesso: "a", tokenRenovacao: "r", expiraEm: 3600, produtor: { id: "real", nome: "Admin", telefone: "86999999999", fotoUrl: "foto", admin: true, autorizado: true } }))
  await render(ProducerLoginModal, props).find(node => node.type === "form").props.onSubmit({ preventDefault() {} })
  assert.equal(logged.id, "real")
})

test("perfil vazio ou telefone inválido não é salvo", () => {
  const state = setupApp()
  const own = INITIAL_PRODUCERS[0]
  assert.throws(() => state.dashboard.onUpdateProducer({ ...own, name: "   " }), /nome/)
  assert.throws(() => state.dashboard.onUpdateProducer({ ...own, phone: "123" }), /WhatsApp/)
  assert.equal(state.data.has("marrocos_producers"), false)
})
test("formulário exige foto e preço válido; criação é sempre ativa", () => {
  const state = setupApp()
  state.dashboard.onOpenCreateProduct()
  const formNode = render(App).find(node => node.props.onSaveProduct)
  assert.throws(() => formNode.props.onSaveProduct({ ...product, image: "" }), /foto/)
  assert.throws(() => formNode.props.onSaveProduct({ ...product, price: NaN }), /preço/)
  formNode.props.onSaveProduct({ ...product, type: "Banana", status: "Inativo" })
  assert.equal(JSON.parse(state.data.get("marrocos_products")).find(item => item.id === "a").status, "Ativo")
})
test("quantidade dos detalhes não recoloca produto inativo na sacola", () => {
  const state = setupApp()
  const own = INITIAL_PRODUCTS.find(item => item.producerId === INITIAL_PRODUCERS[0].id)
  state.dashboard.onToggleStatus(own.id)
  let tree = render(App)
  const details = tree.find(node => node.props.onSetCartQuantity)
  details.props.onSetCartQuantity(own.id, 1)
  tree = render(App)
  assert.equal(tree.find(node => node.type === CartDrawer).props.cart[own.id], undefined)
})
test("cancelar perfil descarta rascunho ao reabrir", () => {
  reset()
  const props = { currentProducer: INITIAL_PRODUCERS[0], products: INITIAL_PRODUCTS, onUpdateProducer() {}, onToggleStatus() {}, onDeleteProduct() {}, onOpenCreateProduct() {}, onOpenEditProduct() {}, onLogout() {}, onViewShowcase() {} }
  let tree = render(ProducerDashboard, props)
  tree.find(node => node.type === "button" && node.props.className?.includes("producer-profile-edit")).props.onClick()
  tree = render(ProducerDashboard, props)
  tree.filter(node => node.type === "input")[0].props.onChange({ target: { value: "Rascunho" } })
  tree.find(node => node.type === "button" && node.children.includes("Cancelar")).props.onClick()
  tree = render(ProducerDashboard, props)
  tree.find(node => node.type === "button" && node.props.className?.includes("producer-profile-edit")).props.onClick()
  tree = render(ProducerDashboard, props)
  assert.equal(tree.filter(node => node.type === "input")[0].props.value, INITIAL_PRODUCERS[0].name)
})

test("contatos antigos são atualizados sem sobrescrever telefone personalizado", () => {
  const saved = INITIAL_PRODUCERS.map(item => item.id === "prod-1" ? { ...item, phone: "89999123456" } : item.id === "prod-3" ? { ...item, phone: "86999991234" } : item)
  const state = setupApp({ marrocos_producers: JSON.stringify(saved) })
  const migrated = JSON.parse(state.data.get("marrocos_producers"))
  assert.equal(migrated.find(item => item.id === "prod-1").phone, "86994419240")
  assert.equal(migrated.find(item => item.id === "prod-3").phone, "86999991234")
})
test("telefone inválido impede abrir pedido e preserva a sacola", () => {
  const state = setupCart(() => ({}))
  reset()
  const tree = render(CartDrawer, { ...state.props, cart: { a: 1 }, producers: [{ ...producer, phone: "123" }] })
  allButton(tree).props.onClick()
  assert.equal(state.opened.length, 0)
  assert.equal(state.cleared(), 0)
  assert.deepEqual(state.removed, [])
})

test("uma unidade mostra só uma lixeira e remove; acima de uma, diminuir preserva o item", () => {
  const { ProductCard } = load("src/components/ProductCard.tsx")
  let removed = 0, delta = 0
  const props = { product, producer, cartQuantity: 1, onRemoveItem: () => removed++, onUpdateQuantity: (id, value) => delta = value, onAddToCart() {}, onSelectProducer() {}, onOpenDetail() {} }
  let tree = render(ProductCard, props)
  assert.equal(tree.filter(node => node.props["aria-label"] === "Remover Alface").length, 1)
  assert.ok(!tree.some(node => node.props["aria-label"] === "Diminuir quantidade de Alface"))
  tree.find(node => node.props["aria-label"] === "Remover Alface").props.onClick()
  assert.equal(removed, 1)
  tree = render(ProductCard, { ...props, cartQuantity: 2 })
  tree.find(node => node.props["aria-label"] === "Diminuir quantidade de Alface").props.onClick()
  assert.equal(delta, -1)
  const state = setupCart(() => ({}))
  const remove = state.tree.filter(node => node.props["aria-label"] === "Remover Alface")
  assert.equal(remove.length, 1)
  remove[0].props.onClick()
  assert.deepEqual(state.removed, ["a"])
})

test("mensagem mantém o resumo pontilhado aprovado e os valores reais", () => {
  const url = gerarLinkPedidoWhatsApp({ ...producer, name: "Dona Ariele" }, "Ariele", [
    { product: { ...product, name: "Cheiro-verde", price: 2.5 }, quantity: 8 },
    { product: { ...product, id: "c", name: "Tomate", unit: "KG", price: 7 }, quantity: 3 },
    { product: { ...product, id: "d", name: "Couve", price: 4 }, quantity: 1 },
  ])
  const actual = new URL(url).searchParams.get("text").replace(/\u00a0/g, " ")
  assert.ok(actual.startsWith("Olá! Tudo bem? 😊\n\nGostaria de fazer um pedido:"))
  assert.ok(actual.includes("*Nome:* Ariele"))
  assert.match(actual, /8x Cheiro-verde \.{3,} R\$ 20,00/)
  assert.match(actual, /3 kg Tomate \.{3,} R\$ 21,00/)
  assert.match(actual, /1x Couve \.{3,} R\$ 4,00/)
  assert.ok(actual.includes("━━━━━━━━━━━━━━\n*RESUMO DO PEDIDO*"))
  assert.ok(actual.includes("*TOTAL: R$ 45,00*"))
  assert.ok(actual.endsWith("Obrigada pela atenção! 💚"))
})

const quantities = load("src/utils/quantidades.ts")
test("kg admite frações até três casas; unidades e limites seguem as regras do backend", () => {
  for (const quantity of [0.001, 0.125, 0.5, 1.25, 999]) assert.equal(quantities.quantidadeValida(quantity, "KG"), true)
  for (const quantity of [0, -1, 0.0001, 999.001, Infinity, NaN]) assert.equal(quantities.quantidadeValida(quantity, "KG"), false)
  assert.equal(quantities.quantidadeValida(0.5, "UN"), false)
  assert.equal(quantities.quantidadeValida(999, "UN"), true)
  assert.equal(quantities.quantidadeValida(1000, "UN"), false)
  assert.equal(quantities.calcularSubtotal(9.9, 0.333), 3.3)
  assert.equal(quantities.formatarQuantidade(1.25), "1,25")
  assert.deepEqual(removerItensIndisponiveis({ a: 0.125 }, [{ ...product, unit: "KG" }]), { a: 0.125 })
})
test("pedido com fração mantém subtotal arredondado e quantidade em português", () => {
  const url = gerarLinkPedidoWhatsApp(producer, "Ana", [{ product: { ...product, unit: "KG", price: 9.9 }, quantity: 0.333 }])
  const message = new URL(url).searchParams.get("text")
  assert.ok(message.includes("0,333 kg"))
  assert.ok(message.includes("3,30"))
})
test("campo fracionado só confirma valores válidos no blur", () => {
  const { QuantityValue } = load("src/components/QuantityValue.tsx")
  reset()
  let committed = null
  const props = { quantity: 1, unit: "KG", name: "Tomate", onCommit: value => committed = value }
  let tree = render(QuantityValue, props)
  tree.find(node => node.type === "input").props.onChange({ target: { value: "0,125" } })
  tree = render(QuantityValue, props)
  tree.find(node => node.type === "input").props.onBlur()
  assert.equal(committed, 0.125)
  committed = null
  tree.find(node => node.type === "input").props.onChange({ target: { value: "0,0001" } })
  tree = render(QuantityValue, props)
  tree.find(node => node.type === "input").props.onBlur()
  assert.equal(committed, null)
})


const { obterCategoriaDoTipo, TIPOS_PRODUTO } = load("src/data/tiposProduto.ts")
const { ProductFormModal } = load("src/components/ProductFormModal.tsx")
test("tipo define a categoria no formulário e na gravação, sem escolha manual", () => {
  reset()
  let saved
  const props = { isOpen: true, producerId: producer.id, editingProduct: { ...product, type: "Banana", category: "Hortaliças" }, onClose() {}, onSaveProduct: value => saved = value }
  let tree = render(ProductFormModal, props)
  assert.equal(tree.find(node => node.props.id === "product-category").props.readOnly, true)
  assert.equal(tree.find(node => node.props.id === "product-category").props.value, "Fruta")
  tree.find(node => node.props.id === "product-type").props.onChange({ target: { value: "Feijão" } })
  tree = render(ProductFormModal, props)
  assert.equal(tree.find(node => node.props.id === "product-category").props.value, "Grãos")
  tree.find(node => node.type === "form").props.onSubmit({ preventDefault() {} })
  assert.equal(saved.type, "Feijão")
  assert.equal(saved.category, "Grãos")
  assert.equal(TIPOS_PRODUTO.length, 11)
  for (const type of TIPOS_PRODUTO) assert.ok(obterCategoriaDoTipo(type))
  assert.equal(obterCategoriaDoTipo("toString"), undefined)
})

test("tipo antigo fica preservado no produto mas precisa de seleção válida para salvar edição", () => {
  reset()
  let saved = false
  const props = { isOpen: true, producerId: producer.id, editingProduct: product, onClose() {}, onSaveProduct: () => saved = true }
  let tree = render(ProductFormModal, props)
  assert.equal(tree.find(node => node.props.id === "product-type").props.value, "")
  tree.find(node => node.type === "form").props.onSubmit({ preventDefault() {} })
  assert.equal(saved, false)
  tree = render(ProductFormModal, props)
  assert.ok(tree.some(node => node.children.includes("Selecione um tipo da lista.")))
})

test("gravação deriva categoria do tipo e migra categorias antigas sem excluir produtos", () => {
  const state = setupApp({ marrocos_products: JSON.stringify([{ ...product, category: "Polpas", type: "Polpa de Caju Integral" }, { ...product, id: "beans", type: "Feijão Caupi Macassar", category: "Cereais" }]) })
  assert.equal(state.dashboard.products.length, 2)
  assert.equal(state.dashboard.products[0].category, "Artesanal")
  assert.equal(state.dashboard.products[1].category, "Grãos")
  state.dashboard.onOpenCreateProduct()
  const form = render(App).find(node => node.props.onSaveProduct)
  assert.throws(() => form.props.onSaveProduct({ ...product, type: "Inválido" }), /Selecione um tipo/)
  form.props.onSaveProduct({ ...product, type: "Doce", category: "Fruta" })
  assert.equal(JSON.parse(state.data.get("marrocos_products"))[0].category, "Artesanal")
})

test("fotos padrão estão locais e os arquivos mantêm os bytes registrados", () => {
  const { createHash } = require("node:crypto")
  const sources = JSON.parse(fs.readFileSync("src/assets/catalogo/sources.json", "utf8"))
  assert.equal(sources.length, 22)
  for (const source of sources) {
    const bytes = fs.readFileSync(source.path)
    assert.equal(bytes.length, source.bytes)
    assert.equal(createHash("sha256").update(bytes).digest("hex"), source.sha256)
    assert.equal(bytes[0], 0xff)
    assert.equal(bytes[1], 0xd8)
  }
  for (const item of INITIAL_PRODUCTS) assert.ok(!item.image.startsWith("http"))
  for (const producer of INITIAL_PRODUCERS) {
    assert.ok(!producer.avatar.startsWith("http"))
    assert.ok(!producer.coverImage.startsWith("http"))
  }
  assert.ok(!/url\(["']?https?:/.test(fs.readFileSync("src/index.css", "utf8")))
})

test("migração troca só fotos padrão conhecidas e preserva uploads e fotos personalizadas", () => {
  const { carregarProdutos, carregarProdutores } = load("src/data/catalogoLocal.ts")
  const { localCatalogImage } = load("src/data/catalogImages.ts")
  const sources = JSON.parse(fs.readFileSync("src/assets/catalogo/sources.json", "utf8"))
  const source = sources.find(item => item.name === "lettuce").url
  const uploaded = "data:image/jpeg;base64,uploaded-photo"
  const external = "https://example.com/minha-foto.jpg"
  const data = new Map([
    ["marrocos_products", JSON.stringify([{ ...product, image: source }, { ...product, id: "upload", image: uploaded }, { ...product, id: "custom", image: external }])],
    ["marrocos_producers", JSON.stringify([{ ...INITIAL_PRODUCERS[0], avatar: sources[0].url, coverImage: sources[1].url }, { ...producer, id: "custom", avatar: uploaded, coverImage: external }])],
  ])
  global.localStorage = { getItem: key => data.get(key) || null, setItem: (key, value) => data.set(key, value) }
  const products = carregarProdutos()
  assert.equal(products[0].image, localCatalogImage(source))
  assert.equal(products[1].image, uploaded)
  assert.equal(products[2].image, external)
  const producers = carregarProdutores()
  assert.equal(producers[0].avatar, localCatalogImage(sources[0].url))
  assert.equal(producers[0].coverImage, localCatalogImage(sources[1].url))
  assert.equal(producers.find(item => item.id === "custom").avatar, uploaded)
  assert.equal(producers.find(item => item.id === "custom").coverImage, external)
  assert.equal(localCatalogImage("toString"), "toString")
})

test("fallback é local, evita loop e atende outra imagem após troca do produto", () => {
  const { productFallbackImage, applyImageFallback } = load("src/utils/imageFallback.ts")
  const { catalogImages } = load("src/data/catalogImages.ts")
  assert.equal(productFallbackImage("Coentro e Cebolinha"), catalogImages.herbs)
  assert.equal(productFallbackImage("Couve Manteiga"), catalogImages.leafyGreens)
  assert.equal(productFallbackImage("Tomate"), catalogImages.lettuce)
  const image = { dataset: {}, src: "broken" }
  applyImageFallback(image, "first", catalogImages.lettuce)
  assert.equal(image.src, catalogImages.lettuce)
  image.src = "sentinel"
  applyImageFallback(image, "first", catalogImages.herbs)
  assert.equal(image.src, "sentinel")
  applyImageFallback(image, "second", catalogImages.herbs)
  assert.equal(image.src, catalogImages.herbs)
})

test("sacola e limpeza compartilham disponibilidade sem alterar a ordem dos itens", () => {
  const { obterItensDisponiveis } = load("src/utils/sacola.ts")
  const products = [product, { ...product, id: "kg", unit: "KG" }, { ...product, id: "off", status: "Inativo" }]
  const cart = { kg: 0.125, a: 2, off: 1, gone: 1 }
  assert.deepEqual(obterItensDisponiveis(cart, products).map(item => item.product.id), ["kg", "a"])
  assert.deepEqual(removerItensIndisponiveis(cart, products), { kg: 0.125, a: 2 })
  const valid = { a: 2 }
  assert.equal(removerItensIndisponiveis(valid, products), valid)
})

test("ordenação por produtos conta somente ativos e mantém desempate pelo nome", () => {
  const { ProducersListView } = load("src/components/ProducersListView.tsx")
  reset()
  const props = { producers: [{ ...producer, id: "b", name: "Beatriz" }, { ...producer, id: "a", name: "Ana" }, { ...producer, id: "c", name: "Carla" }], products: [{ ...product, producerId: "b" }, { ...product, id: "b2", producerId: "b" }, { ...product, id: "a", producerId: "a" }, { ...product, id: "c", producerId: "c" }, { ...product, id: "c-off", producerId: "c", status: "Inativo" }], onSelectProducer() {}, onBackToShowcase() {} }
  let tree = render(ProducersListView, props)
  tree.find(node => node.type === "select").props.onChange({ target: { value: "products-desc" } })
  tree = render(ProducersListView, props)
  assert.deepEqual(tree.filter(node => node.type === "h2").map(node => node.children[0]), ["Beatriz", "Ana", "Carla"])
})

const { AssociationDashboard } = load("src/components/AssociationDashboard.tsx")
const { DEMO_ADMIN, DEMO_APPLICATIONS } = load("tests/fixtures/admin.ts")
test("conta administradora abre painel próprio; produtor comum não recebe acesso administrativo", () => {
  reset()
  global.localStorage = { getItem: () => null, setItem() {} }
  let tree = render(App)
  tree.find(node => node.type === ProducerLoginModal).props.onLoginSuccess(DEMO_ADMIN)
  tree = render(App)
  assert.ok(tree.some(node => node.type === AssociationDashboard))
  assert.ok(!tree.some(node => node.type === ProducerDashboard))
  const state = setupApp()
  assert.ok(!state.tree.some(node => node.type === AssociationDashboard))
})

const { Header: HeaderComponent } = load("src/components/Header.tsx")

test("painel busca cadastros e preserva detalhes se aprovação falha", async () => {
  reset()
  const props = { producers: [...INITIAL_PRODUCERS, ...DEMO_APPLICATIONS], onApprove: async () => { throw new Error("Falha de rede") }, onLogout() {}, onViewShowcase() {} }
  let tree = render(AssociationDashboard, props)
  assert.equal(tree.filter(node => node.type === "tr").length, 3)
  tree.find(node => node.props['aria-label'] === "Buscar cadastro por nome ou e-mail").props.onChange({ target: { value: "ana.demo" } })
  tree = render(AssociationDashboard, props)
  assert.equal(tree.filter(node => node.type === "tr").length, 2)
  tree.find(node => node.props['aria-label'] === "Ver cadastro de Ana Sousa").props.onClick()
  tree = render(AssociationDashboard, props)
  await tree.find(node => node.type === "button" && node.props.className === "button button-primary").props.onClick()
  tree = render(AssociationDashboard, props)
  assert.ok(tree.some(node => node.props.role === "alert" && node.children.includes("Falha de rede")))
  assert.ok(tree.some(node => node.type === "dialog"))
})

test("aprovação em andamento bloqueia clique repetido", async () => {
  reset()
  let calls = 0, finish
  const props = { producers: DEMO_APPLICATIONS, onApprove: () => { calls++; return new Promise(resolve => finish = resolve) }, onLogout() {}, onViewShowcase() {} }
  let tree = render(AssociationDashboard, props)
  tree.find(node => node.props['aria-label'] === "Ver cadastro de Ana Sousa").props.onClick()
  tree = render(AssociationDashboard, props)
  const button = tree.find(node => node.type === "button" && node.props.className === "button button-primary")
  const first = button.props.onClick()
  await button.props.onClick()
  assert.equal(calls, 1)
  finish()
  await first
})

const sacolaUtils = load("src/utils/sacola.ts")
test("sacolas e nomes do cliente são isolados entre visitante e contas", () => {
  const { chaveDaSacola, carregarSacola, chaveNomeCliente, carregarNomeCliente } = sacolaUtils
  const data = new Map([
    [chaveDaSacola(null), JSON.stringify({ a: 1 })],
    [chaveDaSacola("conta-a"), JSON.stringify({ a: 3 })],
    [chaveNomeCliente(null), "Visitante"],
    [chaveNomeCliente("conta-a"), "Ana"],
  ])
  global.localStorage = { getItem: key => data.get(key) || null }
  assert.deepEqual(carregarSacola(null, [product]), { a: 1 })
  assert.deepEqual(carregarSacola("conta-a", [product]), { a: 3 })
  assert.deepEqual(carregarSacola("conta-b", [product]), {})
  assert.equal(carregarNomeCliente("conta-a"), "Ana")
  assert.equal(carregarNomeCliente("conta-b"), "")
  assert.equal(carregarNomeCliente(null), "Visitante")
})

test("login troca a sacola e administração não mostra a barra de compras", async () => {
  reset()
  const data = new Map([
    ["marrocos_cart", JSON.stringify({ "p-1": 2 })],
    [sacolaUtils.chaveDaSacola(INITIAL_PRODUCERS[0].id), JSON.stringify({ "p-2": 1 })],
  ])
  global.localStorage = { getItem: key => data.get(key) || null, setItem: (key, value) => data.set(key, value) }
  let tree = render(App)
  assert.equal(tree.find(node => node.type === CartDrawer).props.cart["p-1"], 2)
  tree.find(node => node.type === ProducerLoginModal).props.onLoginSuccess(INITIAL_PRODUCERS[0])
  tree = render(App)
  assert.deepEqual(tree.find(node => node.type === CartDrawer).props.cart, { "p-2": 1 })
  await tree.find(node => node.type === ProducerDashboard).props.onLogout()
  tree = render(App)
  assert.deepEqual(tree.find(node => node.type === CartDrawer).props.cart, { "p-1": 2 })
  tree.find(node => node.type === ProducerLoginModal).props.onLoginSuccess(DEMO_ADMIN)
  tree = render(App)
  const { FloatingCartButton } = load("src/components/FloatingCartButton.tsx")
  assert.ok(!tree.some(node => node.type === FloatingCartButton))
  assert.equal(tree.find(node => node.type === CartDrawer).props.isOpen, false)
  assert.deepEqual(tree.find(node => node.type === CartDrawer).props.cart, {})
})

test("operações reutilizadas respeitam frações, remoção e quantidades inválidas", () => {
  const { definirQuantidadeNaSacola, alterarQuantidadeNaSacola } = sacolaUtils
  const kg = { ...product, unit: "KG" }
  assert.deepEqual(alterarQuantidadeNaSacola({ a: 0.125 }, kg, -0.5), {})
  assert.deepEqual(alterarQuantidadeNaSacola({ a: 0.125 }, kg, 0.5), { a: 0.625 })
  const cart = { a: 2 }
  assert.equal(definirQuantidadeNaSacola(cart, product, 0.5), cart)
  assert.equal(alterarQuantidadeNaSacola(cart, product, Infinity), cart)
  assert.equal(definirQuantidadeNaSacola(cart, { ...product, status: "Inativo" }, 1), cart)
})

function renderVitrine() {
  const tree = render(App)
  const { ShowcaseView } = load("src/components/ShowcaseView.tsx")
  const vitrine = tree.find(node => node.type === ShowcaseView)
  assert.ok(vitrine, "A tela inicial deve renderizar ShowcaseView")
  return [...tree, ...nodes(ShowcaseView(vitrine.props))]
}

test("categoria e preços funcionam juntos nas duas ordens, inclusive com vírgula", (t) => {
  const publico = load("src/hooks/useCatalogoPublico.ts")
  const original = publico.useCatalogoPublico
  publico.useCatalogoPublico = () => ({ activeProducts: INITIAL_PRODUCTS, publicProducers: INITIAL_PRODUCERS, producerById: new Map(INITIAL_PRODUCERS.map(p => [p.id, p])), confirmado: true, carregado: true, carregando: false, erro: "", recarregar() {} })
  t.after(() => { publico.useCatalogoPublico = original })

  const { ProductCard } = load("src/components/ProductCard.tsx")
  const iniciar = () => {
    reset()
    global.localStorage = { getItem: () => null, setItem() {} }
    global.window = { scrollTo() {} }
    return renderVitrine()
  }
  const abrir = tree => tree.find(node => node.props.className?.startsWith("filter-toggle")).props.onClick()
  const selecionar = (tree, category) => tree.find(node => node.props["aria-pressed"] !== undefined && node.children.includes(category)).props.onClick()
  const precos = tree => tree.filter(node => node.type === ProductCard).map(node => node.props.product)
  for (const primeiroCategoria of [true, false]) {
    let tree = iniciar()
    if (primeiroCategoria) { selecionar(tree, "Fruta"); tree = renderVitrine() }
    abrir(tree); tree = renderVitrine()
    tree.find(node => node.props['aria-label'] === "Preço mínimo").props.onChange({ target: { value: "4,50" } })
    tree = renderVitrine()
    tree.find(node => node.props['aria-label'] === "Preço máximo").props.onChange({ target: { value: "5,50" } })
    tree = renderVitrine()
    if (!primeiroCategoria) { selecionar(tree, "Fruta"); tree = renderVitrine() }
    const encontrados = precos(tree)
    assert.ok(encontrados.length > 0)
    assert.ok(encontrados.every(p => p.category === "Fruta" && p.price >= 4.5 && p.price <= 5.5))
    tree.find(node => node.props.className === "filter-apply").props.onClick()
    tree = renderVitrine()
    assert.deepEqual(precos(tree), encontrados)
    abrir(tree); tree = renderVitrine()
    tree.find(node => node.type === "button" && node.children.includes("Limpar preço")).props.onClick()
    tree = renderVitrine()
    assert.ok(precos(tree).every(p => p.category === "Fruta"))
    assert.equal(tree.find(node => node.props["aria-pressed"] !== undefined && node.children.includes("Fruta")).props['aria-pressed'], true)
    assert.equal(tree.find(node => node.props['aria-label'] === "Preço mínimo").props.value, "")
  }
})

test("filtros permitem várias categorias junto do preço e removem apenas a opção desmarcada", (t) => {
  const publico = load("src/hooks/useCatalogoPublico.ts")
  const original = publico.useCatalogoPublico
  publico.useCatalogoPublico = () => ({ activeProducts: INITIAL_PRODUCTS, publicProducers: INITIAL_PRODUCERS, producerById: new Map(INITIAL_PRODUCERS.map(p => [p.id, p])), confirmado: true, carregado: true, carregando: false, erro: "", recarregar() {} })
  t.after(() => { publico.useCatalogoPublico = original })

  reset()
  global.localStorage = { getItem: () => null, setItem() {} }
  global.window = { scrollTo() {} }
  const { ProductCard } = load("src/components/ProductCard.tsx")
  let tree = renderVitrine()
  tree.find(node => node.props.className?.startsWith("filter-toggle")).props.onClick()
  const selecionarNoPainel = categoria => {
    tree = renderVitrine()
    const grupo = tree.find(node => node.props.className === "category-checkbox-list")
    nodes(grupo).find(node => node.type === "input" && node.props["aria-label"] === (categoria === "Todos" ? "Todas as categorias" : categoria)).props.onChange()
  }
  selecionarNoPainel("Hortaliças")
  selecionarNoPainel("Cereais")
  tree = renderVitrine()
  tree.find(node => node.props['aria-label'] === "Preço mínimo").props.onChange({ target: { value: "6" } })
  tree = renderVitrine()
  tree.find(node => node.props['aria-label'] === "Preço máximo").props.onChange({ target: { value: "9" } })
  tree = renderVitrine()
  const encontrados = tree.filter(node => node.type === ProductCard).map(node => node.props.product)
  assert.deepEqual([...new Set(encontrados.map(p => p.category))].sort(), ["Cereais", "Hortaliças"])
  assert.ok(encontrados.every(p => p.price >= 6 && p.price <= 9))
  selecionarNoPainel("Hortaliças")
  tree = renderVitrine()
  assert.ok(tree.filter(node => node.type === ProductCard).every(node => node.props.product.category === "Cereais"))
  assert.equal(tree.find(node => node.props['aria-label'] === "Preço mínimo").props.value, "6")
  selecionarNoPainel("Todos")
  tree = renderVitrine()
  assert.ok(tree.filter(node => node.type === ProductCard).some(node => node.props.product.category !== "Cereais"))
  assert.equal(tree.find(node => node.props['aria-label'] === "Preço máximo").props.value, "9")
})

test("mais recentes ordena por cadastro e mantém registros sem data ao final sem inventar datas", () => {
  const { ordenarProdutos } = load("src/utils/catalogo.ts")
  const produtos = [{ ...product, id: "antigo" }, { ...product, id: "ontem", createdAt: "2026-12-08T10:00:00Z" }, { ...product, id: "hoje", createdAt: "2026-12-09T10:00:00Z" }, { ...product, id: "sem-data", createdAt: "inválida" }]
  assert.deepEqual(ordenarProdutos(produtos, "recent").map(item => item.id), ["hoje", "ontem", "antigo", "sem-data"])
  assert.equal(produtos[0].id, "antigo")
})

test("novo produto recebe data de cadastro e edição preserva a data original", () => {
  const original = { ...INITIAL_PRODUCTS[0], type: "Banana", category: "Fruta", createdAt: "2026-12-01T10:00:00Z" }
  const state = setupApp({ marrocos_products: JSON.stringify([original]) })
  state.dashboard.onOpenCreateProduct()
  let tree = render(App)
  let form = tree.find(node => node.props.onSaveProduct)
  form.props.onSaveProduct({ ...original, id: "novo", createdAt: "2000-01-01T00:00:00Z" })
  let saved = JSON.parse(state.data.get("marrocos_products"))
  assert.ok(Date.parse(saved.find(item => item.id === "novo").createdAt) > Date.parse("2026-12-01"))
  tree = render(App)
  tree.find(node => node.type === ProducerDashboard).props.onOpenEditProduct(original)
  form = render(App).find(node => node.props.onSaveProduct)
  form.props.onSaveProduct({ ...original, createdAt: "2099-01-01T00:00:00Z" })
  saved = JSON.parse(state.data.get("marrocos_products"))
  assert.equal(saved.find(item => item.id === original.id).createdAt, original.createdAt)
})
