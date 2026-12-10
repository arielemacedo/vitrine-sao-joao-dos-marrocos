const test = require("node:test")
const assert = require("node:assert/strict")
const { load, nodes, render, reset } = require("./helpers/runtime.cjs")
const { INITIAL_PRODUCTS, INITIAL_PRODUCERS } = load("src/data/mockData.ts")
const { DEMO_APPLICATIONS } = load("tests/fixtures/admin.ts")
const { default: App } = load("src/App.tsx")
const { ProductFormModal } = load("src/components/ProductFormModal.tsx")
const { ProducerDashboard } = load("src/components/ProducerDashboard.tsx")
const { ProducerLoginModal } = load("src/components/ProducerLoginModal.tsx")
const { CartDrawer } = load("src/components/CartDrawer.tsx")

const conta = INITIAL_PRODUCERS[0]
const produto = { ...INITIAL_PRODUCTS[0], type: "Banana", category: "Fruta" }

test("fotos de versões anteriores são resolvidas sem substituir uploads ou URLs personalizadas", () => {
  const { localCatalogImage, catalogImages } = load("src/data/catalogImages.ts")
  assert.equal(
    localCatalogImage("/src/assets/catalogo/lettuce.jpg"),
    catalogImages.lettuce,
  )
  assert.equal(
    localCatalogImage("/assets/lettuce-hashAntigo123.jpg"),
    catalogImages.lettuce,
  )
  assert.equal(
    localCatalogImage("/EXTENSAO/assets/joao-avatar-buildAnterior.jpg"),
    catalogImages.joaoAvatar,
  )
  for (const source of [
    "https://exemplo.com/lettuce.jpg",
    "//exemplo.com/assets/lettuce.jpg",
    "data:image/jpeg;base64,uploaded",
    "/uploads/lettuce.jpg",
  ])
    assert.equal(localCatalogImage(source), source)
})

test("edição do perfil preserva permissões, e-mail e credenciais da conta", () => {
  reset()
  const data = new Map()
  global.localStorage = {
    getItem: () => null,
    setItem: (key, value) => data.set(key, value),
  }
  global.window = { scrollTo() {} }
  let tree = render(App)
  tree
    .find((node) => node.type === ProducerLoginModal)
    .props.onLoginSuccess(conta)
  tree = render(App)
  tree
    .find((node) => node.type === ProducerDashboard)
    .props.onUpdateProducer({
      ...conta,
      name: "Nome atualizado",
      admin: true,
      authorized: false,
      email: "outro@example.com",
      password: "alterada",
    })
  const saved = JSON.parse(data.get("marrocos_producers")).find(
    (item) => item.id === conta.id,
  )
  assert.equal(saved.name, "Nome atualizado")
  for (const key of ["admin", "authorized", "email", "password"])
    assert.equal(saved[key], conta[key])
})

test("catálogo ainda não carregado não apaga a sacola armazenada", () => {
  reset()
  const pendente = { ...produto, producerId: DEMO_APPLICATIONS[0].id }
  const data = new Map([
    ["marrocos_products", JSON.stringify([pendente])],
    ["marrocos_cart", JSON.stringify({ [pendente.id]: 1 })],
  ])
  global.localStorage = {
    getItem: (key) => data.get(key) || null,
    setItem: (key, value) => data.set(key, value),
  }
  global.window = { scrollTo() {} }
  let tree = render(App)
  assert.deepEqual(tree.find((node) => node.type === CartDrawer).props.cart, { [pendente.id]: 1 })
  assert.deepEqual(
    tree.find((node) => node.type === CartDrawer).props.products,
    [],
  )
  tree
    .find((node) => node.props.onSetCartQuantity)
    .props.onSetCartQuantity(pendente.id, 1)
  tree = render(App)
  assert.deepEqual(tree.find((node) => node.type === CartDrawer).props.cart, { [pendente.id]: 1 })
})

test("filtros e ordenação não alteram os dados originais e combinam categoria, preço e produtor", () => {
  const { filtrarProdutos, ordenarProdutos, listarProdutosPublicos } = load(
    "src/utils/catalogo.ts",
  )
  const produtos = [
    { ...produto, id: "novo", price: 6.5, createdAt: "2026-12-09" },
    { ...produto, id: "antigo", price: 4.5, createdAt: "2026-12-01" },
    { ...produto, id: "inativo", status: "Inativo" },
  ]
  const publicos = listarProdutosPublicos(produtos, [conta])
  const filtrados = filtrarProdutos(publicos, [conta], {
    categorias: ["Fruta"],
    busca: conta.name,
    precoMinimo: "4,50",
    precoMaximo: "7",
  })
  assert.deepEqual(
    ordenarProdutos(filtrados, "price-ascending").map((p) => p.id),
    ["antigo", "novo"],
  )
  assert.equal(produtos[0].id, "novo")
  assert.deepEqual(
    filtrarProdutos(publicos, [conta], {
      categorias: [],
      busca: "",
      precoMinimo: "inválido",
      precoMaximo: "",
    }),
    [],
  )
})

test("formulário aguarda a gravação e bloqueia envios e fechamento durante o processo", async () => {
  reset()
  let concluir,
    chamadas = 0,
    fechou = false
  const props = {
    isOpen: true,
    producerId: conta.id,
    editingProduct: produto,
    onClose: () => (fechou = true),
    onSaveProduct: () => {
      chamadas++
      return new Promise((resolve) => (concluir = resolve))
    },
  }
  let tree = render(ProductFormModal, props)
  const envio = tree
    .find((node) => node.type === "form")
    .props.onSubmit({ preventDefault() {} })
  tree = render(ProductFormModal, props)
  assert.equal(
    tree.find((node) => node.props.type === "submit").props.disabled,
    true,
  )
  await tree
    .find((node) => node.type === "form")
    .props.onSubmit({ preventDefault() {} })
  tree
    .find((node) => node.props["aria-label"] === "Fechar cadastro de produto")
    .props.onClick()
  assert.equal(chamadas, 1)
  assert.equal(fechou, false)
  concluir()
  await envio
  assert.equal(fechou, true)
})

test("erro assíncrono de gravação mantém o formulário aberto e permite tentar novamente", async () => {
  reset()
  let fechou = false
  const props = {
    isOpen: true,
    producerId: conta.id,
    editingProduct: produto,
    onClose: () => (fechou = true),
    onSaveProduct: async () => {
      throw new Error("Serviço indisponível")
    },
  }
  let tree = render(ProductFormModal, props)
  await tree
    .find((node) => node.type === "form")
    .props.onSubmit({ preventDefault() {} })
  tree = render(ProductFormModal, props)
  assert.equal(fechou, false)
  assert.equal(
    tree.find((node) => node.props.type === "submit").props.disabled,
    false,
  )
  assert.ok(
    tree.some(
      (node) =>
        node.props.role === "alert" &&
        node.children.includes("Serviço indisponível"),
    ),
  )
})

test("erro assíncrono ao salvar perfil não fecha o editor", async () => {
  reset()
  const props = {
    currentProducer: conta,
    products: [],
    onUpdateProducer: async () => {
      throw new Error("Falha ao salvar")
    },
  }
  let tree = render(ProducerDashboard, props)
  tree
    .find((node) => node.props.className?.includes("producer-profile-edit"))
    .props.onClick()
  tree = render(ProducerDashboard, props)
  await tree
    .find((node) => node.type === "form")
    .props.onSubmit({ preventDefault() {} })
  tree = render(ProducerDashboard, props)
  assert.ok(tree.some((node) => node.type === "form"))
  assert.ok(
    tree.some(
      (node) =>
        node.props.role === "alert" &&
        node.children.includes("Falha ao salvar"),
    ),
  )
})

test("grupos da sacola preservam ordem e totais são somados em centavos", () => {
  const { agruparItensPorProdutor } = load("src/utils/sacola.ts")
  const { somarValoresMonetarios } = load("src/utils/quantidades.ts")
  const grupos = agruparItensPorProdutor(
    [
      { product: { ...produto, price: 0.1 }, quantity: 1 },
      { product: { ...produto, id: "outro", price: 0.2 }, quantity: 1 },
    ],
    [conta],
  )
  assert.equal(grupos[0].subtotal, 0.3)
  assert.equal(somarValoresMonetarios([0.1, 0.2]), 0.3)
})

test('carregamento local não cria cadastros administrativos fictícios e preserva registros próprios', () => {
  reset()
  const { carregarProdutores } = load('src/data/catalogoLocal.ts')
  global.localStorage = { getItem: () => null, setItem() {} }
  assert.ok(carregarProdutores().every(p => !p.id.startsWith('demo-')))
  const real = { id: 'uuid-proprio', name: 'Perfil próprio', phone: '86999999999', avatar: 'foto-propria' }
  const saved = new Map([['marrocos_producers', JSON.stringify([real, { ...real, id: 'demo-pending-1' }, { ...real, id: 'demo-pending-2' }, { ...real, id: 'demo-admin' }])]])
  global.localStorage = { getItem: key => saved.get(key) ?? null, setItem: (key,value) => saved.set(key,value) }
  const result = carregarProdutores()
  assert.ok(result.some(p => p.id === real.id && p.avatar === real.avatar))
  assert.ok(result.every(p => !p.id.startsWith('demo-')))
  assert.ok(JSON.parse(saved.get('marrocos_producers')).every(p => !p.id.startsWith('demo-')))
})
