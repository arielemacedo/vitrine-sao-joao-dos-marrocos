const test = require("node:test")
const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const ts = require("typescript")

// Executa os módulos TypeScript e os handlers React sem instalar outro test runner.
let cells = [], cursor = 0
const react = {
  createElement: (type, props, ...children) => ({ type, props: props || {}, children }),
  useState(initial) {
    const index = cursor++
    if (!(index in cells)) cells[index] = typeof initial === "function" ? initial() : initial
    return [cells[index], value => { cells[index] = typeof value === "function" ? value(cells[index]) : value }]
  },
  useEffect() {}, useMemo: fn => fn(), useRef: () => ({ current: null }),
}
const modules = new Map()
function load(file) {
  file = path.resolve(file)
  if (modules.has(file)) return modules.get(file)
  const exports = {}
  modules.set(file, exports)
  const code = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, esModuleInterop: true },
  }).outputText
  new Function("require", "exports", code)(name => {
    if (name === "react") return react
    if (name === "lucide-react") return {}
    if (/\.(png|webp|css)$/.test(name)) return "asset"
    const base = path.resolve(path.dirname(file), name)
    return load([base + ".ts", base + ".tsx"].find(fs.existsSync))
  }, exports)
  return exports
}
function nodes(node) {
  if (!node || typeof node !== "object") return []
  if (Array.isArray(node)) return node.flatMap(nodes)
  return [node, ...(node.children || []).flatMap(nodes)]
}
function render(component, props) { cursor = 0; return nodes(component(props)) }
function reset() { cells = []; cursor = 0 }
const { parseProductPrice, normalizePhone } = load("src/utils/validation.ts")
const { removeUnavailableItems } = load("src/utils/cart.ts")
const { generateProducerWhatsAppUrl } = load("src/utils/whatsapp.ts")
const producer = { id: "prod-1", name: "João", phone: "86994419240" }
const other = { id: "prod-2", name: "Maria", phone: "99985071314" }
const product = { id: "a", name: "Alface", type: "Crespa", price: 3.5, unit: "UN", category: "Hortaliças", image: "photo", status: "Ativo", producerId: producer.id }
const second = { ...product, id: "b", name: "Banana", producerId: other.id }

test("preço aceita vírgula/ponto e rejeita texto, infinitos e mais de dois decimais", () => {
  assert.equal(parseProductPrice(" 3,50 "), 3.5)
  assert.equal(parseProductPrice("3.5"), 3.5)
  for (const value of ["", "0", "-1", "3,50abc", "3.2.1", "Infinity", "1e3", "0,001"]) assert.ok(Number.isNaN(parseProductPrice(value)), value)
})
test("telefone distingue DDD 55 de código do país e valida números", () => {
  assert.equal(normalizePhone("(86) 99441-9240"), "5586994419240")
  assert.equal(normalizePhone("+55 99 98507-1314"), "5599985071314")
  assert.equal(normalizePhone("(55) 99999-1234"), "5555999991234")
  for (const value of ["", "123", "00000000000", "86994419240000"]) assert.throws(() => normalizePhone(value))
})
test("sacola exclui inativos, apagados e quantidades inválidas sem remover ativos", () => {
  const products = [product, { ...second, status: "Inativo" }]
  assert.deepEqual(removeUnavailableItems({ a: 2, b: 1, deleted: 5 }, products), { a: 2 })
  assert.deepEqual(removeUnavailableItems({ a: 2 }, [{ ...product, status: "Inativo" }]), {})
  for (const quantity of [NaN, Infinity, -1, 0, 1.5, "2"]) assert.deepEqual(removeUnavailableItems({ a: quantity }, [product]), {})
  const cart = { a: 2 }
  assert.equal(removeUnavailableItems(cart, [product]), cart)
})
test("pedido contém só produtos ativos do destinatário e soma o total correto", () => {
  const url = generateProducerWhatsAppUrl(producer, " Ana ", [
    { product, quantity: 2 }, { product: second, quantity: 5 },
    { product: { ...product, id: "c", name: "Couve", status: "Inativo" }, quantity: 1 },
  ])
  const message = new URL(url).searchParams.get("text")
  assert.ok(url.startsWith("https://wa.me/5586994419240?"))
  assert.ok(message.includes("*Nome:* Ana"))
  assert.ok(message.includes("7,00"))
  assert.ok(!message.includes("Banana") && !message.includes("Couve"))
  assert.equal(generateProducerWhatsAppUrl(producer, "", [{ product, quantity: 1 }]), "")
  assert.equal(generateProducerWhatsAppUrl(other, "Ana", [{ product, quantity: 1 }]), "")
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
test("login manual exige email ou nome completo, sem aceitar nome parcial ou vazio", () => {
  reset()
  let logged = false
  const props = { isOpen: true, producers: INITIAL_PRODUCERS, onClose() {}, onLoginSuccess() { logged = true } }
  let tree = render(ProducerLoginModal, props)
  const inputs = tree.filter(node => node.type === "input")
  inputs[0].props.onChange({ target: { value: "Seu" } })
  inputs[1].props.onChange({ target: { value: "123" } })
  tree = render(ProducerLoginModal, props)
  tree.find(node => node.type === "form").props.onSubmit({ preventDefault() {} })
  assert.equal(logged, false)
  tree.filter(node => node.type === "input")[0].props.onChange({ target: { value: INITIAL_PRODUCERS[0].email } })
  tree = render(ProducerLoginModal, props)
  tree.find(node => node.type === "form").props.onSubmit({ preventDefault() {} })
  assert.equal(logged, true)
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
  formNode.props.onSaveProduct({ ...product, status: "Inativo" })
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
  const url = generateProducerWhatsAppUrl({ ...producer, name: "Dona Ariele" }, "Ariele", [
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
