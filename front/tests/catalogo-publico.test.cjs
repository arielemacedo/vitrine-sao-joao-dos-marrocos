const test = require('node:test')
const assert = require('node:assert/strict')
const { load, render, reset, runEffects } = require('./helpers/runtime.cjs')
const api = load('src/services/catalogo.ts')
const { useSacola } = load('src/hooks/useSacola.ts')
const { useCatalogoPublico } = load('src/hooks/useCatalogoPublico.ts')
const { CartDrawer } = load('src/components/CartDrawer.tsx')
const { filtrarProdutos, ordenarProdutos } = load('src/utils/catalogo.ts')
const produtor = { id: '11111111-1111-4111-8111-111111111111', nome: 'Produtora Real', telefone: '86999999999', fotoUrl: 'https://exemplo.com/foto.webp', bio: null }
const produto = { id: '22222222-2222-4222-8222-222222222222', produtorId: produtor.id, nome: 'Tomate Real', tipo: 'Quiabo', categoria: 'Hortaliças', preco: 7, unidade: 'KG', descricao: null, imagemUrl: 'https://exemplo.com/tomate.webp', situacao: 'Ativo', criadoEm: '2026-12-09T12:00:00Z' }
const json = (body, status=200) => new Response(JSON.stringify(body), { status })
const tick = () => new Promise(resolve => setImmediate(resolve))
function iniciar(cart={}) {
  reset()
  const storage = new Map([['marrocos_cart', JSON.stringify(cart)]])
  global.window = new EventTarget()
  global.localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key,value) => storage.set(key,value) }
  return storage
}

test('catálogo público converte campos e preserva produtor sem produtos, sem campos privados', async () => {
  iniciar()
  global.fetch = async url => json({ dados: url.endsWith('/produtos') ? [produto] : [{ ...produtor, email: 'privado', admin: true }, { ...produtor, id: 'sem-produtos' }] })
  const result = await api.carregarCatalogo()
  assert.equal(result.activeProducts[0].id, produto.id)
  assert.equal(result.activeProducts[0].price, 7)
  assert.equal(result.activeProducts[0].description, undefined)
  assert.equal(result.publicProducers.length, 2)
  assert.equal(result.publicProducers[0].email, undefined)
  assert.equal(result.publicProducers[0].admin, false)
  assert.equal(result.publicProducers[0].coverImage, undefined)
})

test('catálogo não mostra inativo nem produto cujo produtor deixou de ser público', async () => {
  iniciar()
  global.fetch = async url => json({ dados: url.endsWith('/produtos') ? [{ ...produto, situacao: 'Inativo' }, { ...produto, id: 'orfao', produtorId: 'ausente' }] : [produtor] })
  assert.deepEqual((await api.carregarCatalogo()).activeProducts, [])
})

test('resposta parcial, inválida ou erro não é aceita como catálogo vazio confirmado', async () => {
  iniciar()
  global.fetch = async url => url.endsWith('/produtores') ? json({ erro: { mensagem: 'Falha' } }, 503) : json({ dados: [produto] })
  await assert.rejects(api.carregarCatalogo(), /Falha/)
  global.fetch = async () => json({ dados: null })
  await assert.rejects(api.carregarCatalogo(), /completo/)
  global.fetch = async url => json({ dados: url.endsWith('/produtos') ? [{ ...produto, preco: '7' }] : [produtor] })
  await assert.rejects(api.carregarCatalogo(), /inválido/)
})

test('catálogo real combina categorias, preço com vírgula, nome do produtor e data', async () => {
  iniciar()
  const fruta = { ...produto, id: 'fruta', tipo: 'Banana', categoria: 'Fruta', preco: 5, criadoEm: '2026-12-08T00:00:00Z' }
  const cereal = { ...produto, id: 'cereal', tipo: 'Milho', categoria: 'Cereais', preco: 10 }
  global.fetch = async url => json({ dados: url.endsWith('/produtos') ? [fruta, cereal, produto] : [produtor] })
  const { activeProducts, publicProducers } = await api.carregarCatalogo()
  const found = filtrarProdutos(activeProducts, publicProducers, { categorias: ['Fruta','Hortaliças'], precoMinimo: '4,50', precoMaximo: '7,00', busca: 'Produtora Real' })
  assert.deepEqual(ordenarProdutos(found,'recent').map(p=>p.id), [produto.id, 'fruta'])
  assert.deepEqual(ordenarProdutos(found,'price-ascending').map(p=>p.price), [5,7])
})

test('sacola preserva UUID e itens antigos enquanto catálogo carrega ou falha', () => {
  const raw = { [produto.id]: 0.333, 'p-1': 2 }
  const storage = iniciar(raw)
  const messages = []
  const hook = () => render(() => useSacola([], msg=>messages.push(msg), false))[0]
  let state = hook()
  runEffects()
  assert.deepEqual(JSON.parse(storage.get('marrocos_cart')), raw)
  assert.deepEqual(state.sacola, raw)
  assert.equal(state.adicionarItem(produto.id), false)
  state.definirQuantidade(produto.id, 2)
  assert.deepEqual(hook().sacola, raw)
  assert.equal(messages.length, 0)
})

test('primeira carga confirmada migra somente itens indisponíveis e recalcula preço atual', () => {
  const storage = iniciar({ [produto.id]: 0.333, 'p-1': 2, apagado: 1 })
  const messages = []
  let produtos = [], confirmado = false
  const hook = () => render(() => useSacola(produtos, msg=>messages.push(msg), confirmado))[0]
  hook(); runEffects()
  produtos = [api.converterProduto(produto)]; confirmado = true
  let state = hook()
  assert.deepEqual(state.sacola, { [produto.id]: 0.333 })
  assert.equal(state.total, 2.33)
  runEffects()
  assert.deepEqual(JSON.parse(storage.get('marrocos_cart')), { [produto.id]: 0.333 })
  assert.equal(messages.length, 1)
  produtos = [{ ...produtos[0], price: 9 }]
  assert.equal(hook().total, 3)
  produtos = []
  state = hook(); runEffects()
  assert.deepEqual(state.sacola, {})
  assert.deepEqual(JSON.parse(storage.get('marrocos_cart')), {})
})

test('troca de conta durante carregamento preserva sacolas e nomes isolados', () => {
  const storage = iniciar({ [produto.id]: 1 })
  storage.set('marrocos_cart:conta:real', JSON.stringify({ [produto.id]: 2 }))
  storage.set('marrocos_client_name:conta:real', 'Cliente Real')
  const hook = () => render(() => useSacola([],()=>{},false))[0]
  hook().trocarConta('real')
  let state = hook(); runEffects()
  assert.equal(state.nomeCliente, 'Cliente Real')
  assert.deepEqual(state.sacola, { [produto.id]: 2 })
  state.trocarConta(null)
  state = hook()
  assert.deepEqual(state.sacola, { [produto.id]: 1 })
  assert.deepEqual(JSON.parse(storage.get('marrocos_cart:conta:real')), { [produto.id]: 2 })
})

test('atualização em segundo plano não esconde a lista e falha mantém a última sem aviso', async () => {
  iniciar()
  global.fetch = async url => json({ dados: url.endsWith('/produtos') ? [produto] : [produtor] })
  const hook = () => render(useCatalogoPublico)[0]
  assert.equal(hook().confirmado, false)
  const cleanups = runEffects(); await tick()
  let state = hook()
  assert.equal(state.confirmado, true)
  assert.equal(state.activeProducts[0].id, produto.id)
  state.recarregar()
  state = hook()
  // Os cards continuam na tela durante a atualização.
  assert.equal(state.carregando, false)
  assert.equal(state.confirmado, true)
  cleanups.forEach(fn=>fn())
  global.fetch = async () => json({ erro: { mensagem: 'Indisponível' } }, 503)
  const nextCleanups = runEffects(); await tick()
  state = hook()
  assert.equal(state.confirmado, true)
  assert.equal(state.activeProducts.length, 1)
  assert.equal(state.erro, '')
  state.recarregar(); hook()
  nextCleanups.forEach(fn=>fn())
  global.fetch = async () => json({ dados: [] })
  const retryCleanups = runEffects(); await tick()
  state = hook()
  assert.equal(state.confirmado, true)
  assert.deepEqual(state.activeProducts, [])
  retryCleanups.forEach(fn=>fn())
})

test('primeira carga com falha mostra erro e a nova tentativa mostra carregamento', async () => {
  iniciar()
  global.fetch = async () => json({ erro: { mensagem: 'Indisponível' } }, 503)
  const hook = () => render(useCatalogoPublico)[0]
  hook()
  const cleanups = runEffects(); await tick()
  let state = hook()
  assert.equal(state.confirmado, false)
  assert.match(state.erro, /Indisponível/)
  state.recarregar()
  state = hook()
  assert.equal(state.carregando, true)
  assert.equal(state.erro, '')
  cleanups.forEach(fn=>fn())
  global.fetch = async url => json({ dados: url.endsWith('/produtos') ? [produto] : [produtor] })
  const retryCleanups = runEffects(); await tick()
  state = hook()
  assert.equal(state.confirmado, true)
  assert.equal(state.activeProducts.length, 1)
  retryCleanups.forEach(fn=>fn())
})

test('resposta atrasada de uma carga cancelada não sobrescreve catálogo novo', async () => {
  iniciar()
  const pending = []
  global.fetch = () => new Promise(resolve => pending.push(resolve))
  const hook = () => render(useCatalogoPublico)[0]
  hook(); const cleanups = runEffects()
  hook().recarregar(); hook(); cleanups.forEach(fn=>fn())
  global.fetch = async () => json({ dados: [] })
  const retryCleanups = runEffects(); await tick()
  pending[0](json({ dados: [produto] })); pending[1](json({ dados: [produtor] }))
  await tick()
  assert.deepEqual(hook().activeProducts, [])
  retryCleanups.forEach(fn=>fn())
})

test('sacola não abre WhatsApp nem apaga itens durante verificação ou falha do catálogo', () => {
  iniciar()
  let opened = 0, removed = 0
  window.open = () => { opened++ }
  const props = { isOpen: true, cart: { [produto.id]: 1 }, products: [api.converterProduto(produto)], producers: [api.converterProdutorPublico(produtor)], clientName: 'Cliente', validandoCatalogo: true, erroCatalogo: 'Sem conexão', onClose(){}, onUpdateQuantity(){}, onRemoveItem(){removed++}, setClientName(){}, onSelectProducer(){} }
  const tree = render(CartDrawer,props)
  const enviar = tree.find(n => n.type === 'button' && n.props.title?.startsWith('Enviar pedido para'))
  assert.ok(enviar)
  assert.equal(enviar.props.disabled,true)
  enviar.props.onClick()
  assert.equal(opened,0); assert.equal(removed,0)
})
