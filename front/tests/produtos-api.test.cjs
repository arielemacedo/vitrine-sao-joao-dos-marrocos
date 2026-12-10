const test = require('node:test')
const assert = require('node:assert/strict')
const { load, render, reset, runEffects } = require('./helpers/runtime.cjs')
const sessao = load('src/services/sessao.ts')
const { useCatalogoManager } = load('src/hooks/useCatalogoManager.ts')

const conta = { id: 'prod-real', name: 'Produtora Teste', phone: '86999999999', avatar: '', admin: false, authorized: true }
const produtoApi = { id: 'uuid-1', produtorId: conta.id, nome: 'Banana prata', tipo: 'Banana', categoria: 'Fruta', preco: 5.5, unidade: 'KG', descricao: null, imagemUrl: 'https://cdn.test/banana.jpg', situacao: 'Ativo', criadoEm: '2026-12-10T10:00:00Z' }
const json = (value, status = 200) => new Response(JSON.stringify(value), { status })
const erro = (status, mensagem = 'Falha simulada') => json({ erro: { mensagem, codigo: 'TESTE' } }, status)
const tick = () => new Promise(resolve => setImmediate(resolve))
const foto = new Blob(['jpeg'], { type: 'image/jpeg' })

function iniciar(rotas) {
  reset()
  global.window = new EventTarget()
  const removidos = []
  global.localStorage = { getItem: () => null, setItem() {}, removeItem: key => removidos.push(key) }
  sessao.salvarSessao({ tokenAcesso: 'token', tokenRenovacao: 'refresh', expiraEm: 3600 })
  const chamadas = []
  global.fetch = async (url, options = {}) => {
    const chamada = { url: url.replace('http://api.test/api', ''), method: options.method || 'GET', body: options.body, headers: new Headers(options.headers) }
    chamadas.push(chamada)
    return rotas(chamada)
  }
  const avisos = [], removidosSacola = []
  let alteracoes = 0
  const options = { onToast: m => avisos.push(m), onAccountSwitch() {}, onRemoveFromCart: id => removidosSacola.push(id), onProdutosAlterados: () => alteracoes++ }
  const hook = () => render(() => useCatalogoManager(options))[0]
  return { hook, chamadas, avisos, removidosSacola, removidos, alteracoes: () => alteracoes }
}

async function entrar(ctx, perfil = conta) {
  ctx.hook().entrarNaConta(perfil)
  ctx.hook()
  const cleanups = runEffects()
  await tick()
  return () => cleanups.forEach(fn => fn())
}

const listaPadrao = c => c.method === 'GET' && c.url === '/meus-produtos' ? json({ dados: [produtoApi] }) : erro(500, 'Rota não esperada')

test('painel do produtor lista /meus-produtos com token e limpa produtos antigos do navegador', async () => {
  const ctx = iniciar(listaPadrao)
  const sair = await entrar(ctx)
  const state = ctx.hook()
  assert.equal(ctx.chamadas[0].headers.get('Authorization'), 'Bearer token')
  assert.equal(state.carregandoProdutos, false)
  assert.equal(state.products.length, 1)
  assert.equal(state.products[0].id, 'uuid-1')
  assert.equal(state.products[0].image, produtoApi.imagemUrl)
  assert.ok(ctx.removidos.includes('marrocos_products'))
  sair()
})

test('erro ao listar mostra mensagem e permite tentar de novo', async () => {
  let falhar = true
  const ctx = iniciar(c => falhar ? erro(503, 'API fora do ar') : listaPadrao(c))
  const sair = await entrar(ctx)
  assert.match(ctx.hook().erroProdutos, /API fora do ar/)
  assert.deepEqual(ctx.hook().products, [])
  falhar = false
  ctx.hook().recarregarProdutos()
  ctx.hook(); const novos = runEffects(); await tick()
  assert.equal(ctx.hook().erroProdutos, '')
  assert.equal(ctx.hook().products.length, 1)
  sair(); novos.forEach(fn => fn())
})

test('conta pendente ou administradora não busca produtos', async () => {
  for (const perfil of [{ ...conta, authorized: false }, { ...conta, admin: true }]) {
    const ctx = iniciar(c => c.url.startsWith('/admin') ? json({ dados: [] }) : listaPadrao(c))
    const sair = await entrar(ctx, perfil)
    assert.ok(!ctx.chamadas.some(c => c.url.startsWith('/meus-produtos')))
    sair()
  }
})

test('cadastro envia multipart com a foto, sem categoria, sempre ativo', async () => {
  const criado = { ...produtoApi, id: 'uuid-2', nome: 'Doce de leite', tipo: 'Doce', categoria: 'Artesanal', preco: 12, unidade: 'UN' }
  const ctx = iniciar(c => c.method === 'POST' ? json(criado, 201) : listaPadrao(c))
  const sair = await entrar(ctx)
  await ctx.hook().salvarProduto({ id: 'p-local', producerId: conta.id, name: ' Doce de leite ', type: 'Doce', category: 'Fruta', price: 12, unit: 'UN', description: '  ', image: 'blob:previa', status: 'Inativo' }, foto)
  const post = ctx.chamadas.find(c => c.method === 'POST')
  assert.equal(post.url, '/meus-produtos')
  assert.ok(post.body instanceof FormData)
  assert.equal(post.headers.get('Content-Type'), null)
  assert.equal(post.body.get('nome'), 'Doce de leite')
  assert.equal(post.body.get('tipo'), 'Doce')
  assert.equal(post.body.get('preco'), '12.00')
  assert.equal(post.body.get('unidade'), 'UN')
  assert.equal(post.body.get('descricao'), '')
  assert.equal(post.body.get('situacao'), 'Ativo')
  assert.equal(post.body.get('categoria'), null)
  assert.ok(post.body.get('imagem') instanceof Blob)
  const state = ctx.hook()
  assert.deepEqual(state.products.map(p => p.id), ['uuid-2', 'uuid-1'])
  assert.equal(state.products[0].category, 'Artesanal')
  assert.equal(ctx.alteracoes(), 1)
  assert.ok(ctx.avisos.some(a => a.includes('Doce de leite')))
  sair()
})

test('cadastro sem foto, com tipo inválido ou preço inválido não chama a API', async () => {
  const ctx = iniciar(listaPadrao)
  const sair = await entrar(ctx)
  const base = { id: 'p-local', producerId: conta.id, name: 'Doce', type: 'Doce', category: 'Artesanal', price: 5, unit: 'UN', image: 'blob:previa', status: 'Ativo' }
  await assert.rejects(ctx.hook().salvarProduto(base), /foto/)
  await assert.rejects(ctx.hook().salvarProduto({ ...base, type: 'Inválido' }, foto), /Selecione um tipo/)
  await assert.rejects(ctx.hook().salvarProduto({ ...base, price: NaN }, foto), /preço/)
  await assert.rejects(ctx.hook().salvarProduto({ ...base, producerId: 'outro' }, foto), /Entre com o perfil/)
  assert.equal(ctx.chamadas.filter(c => c.method !== 'GET').length, 0)
  sair()
})

test('erro da API no cadastro chega ao formulário e não altera a lista', async () => {
  const ctx = iniciar(c => c.method === 'POST' ? json({ erro: { mensagem: 'Dados inválidos', detalhes: [{ campo: 'preco', mensagem: 'Deve ser maior que zero' }] } }, 400) : listaPadrao(c))
  const sair = await entrar(ctx)
  await assert.rejects(ctx.hook().salvarProduto({ id: 'p-local', producerId: conta.id, name: 'Doce', type: 'Doce', category: 'Artesanal', price: 5, unit: 'UN', image: 'x', status: 'Ativo' }, foto), /maior que zero/)
  assert.deepEqual(ctx.hook().products.map(p => p.id), ['uuid-1'])
  assert.equal(ctx.alteracoes(), 0)
  sair()
})

test('edição sem foto nova mantém a imagem e envia PATCH do produto', async () => {
  const ctx = iniciar(c => c.method === 'PATCH' ? json({ ...produtoApi, preco: 7, situacao: 'Inativo' }) : listaPadrao(c))
  const sair = await entrar(ctx)
  const atual = ctx.hook().products[0]
  await ctx.hook().salvarProduto({ ...atual, price: 7, status: 'Inativo' })
  const patch = ctx.chamadas.find(c => c.method === 'PATCH')
  assert.equal(patch.url, '/meus-produtos/uuid-1')
  assert.equal(patch.body.get('imagem'), null)
  assert.equal(patch.body.get('preco'), '7.00')
  assert.equal(patch.body.get('situacao'), 'Inativo')
  assert.equal(ctx.hook().products[0].price, 7)
  assert.equal(ctx.hook().products[0].status, 'Inativo')
  sair()
})

test('edição com foto nova envia a imagem', async () => {
  const ctx = iniciar(c => c.method === 'PATCH' ? json({ ...produtoApi, imagemUrl: 'https://cdn.test/nova.jpg' }) : listaPadrao(c))
  const sair = await entrar(ctx)
  await ctx.hook().salvarProduto(ctx.hook().products[0], foto)
  assert.ok(ctx.chamadas.find(c => c.method === 'PATCH').body.get('imagem') instanceof Blob)
  assert.equal(ctx.hook().products[0].image, 'https://cdn.test/nova.jpg')
  sair()
})

test('ativar/inativar usa a rota de situação e falha mantém o estado', async () => {
  let falhar = false
  const ctx = iniciar(c => c.url.endsWith('/situacao') ? (falhar ? erro(503, 'Sem conexão') : json({ ...produtoApi, situacao: JSON.parse(c.body).situacao })) : listaPadrao(c))
  const sair = await entrar(ctx)
  await ctx.hook().alternarSituacaoProduto('uuid-1')
  const patch = ctx.chamadas.find(c => c.url.endsWith('/situacao'))
  assert.equal(patch.url, '/meus-produtos/uuid-1/situacao')
  assert.equal(patch.headers.get('Content-Type'), 'application/json')
  assert.deepEqual(JSON.parse(patch.body), { situacao: 'Inativo' })
  assert.equal(ctx.hook().products[0].status, 'Inativo')
  assert.equal(ctx.alteracoes(), 1)
  falhar = true
  await ctx.hook().alternarSituacaoProduto('uuid-1')
  assert.equal(ctx.hook().products[0].status, 'Inativo')
  assert.ok(ctx.avisos.includes('Sem conexão'))
  assert.equal(ctx.alteracoes(), 1)
  sair()
})

test('excluir chama DELETE uma vez, tira da lista e da sacola', async () => {
  let concluir
  const ctx = iniciar(c => c.method === 'DELETE' ? new Promise(resolve => { concluir = () => resolve(new Response(null, { status: 204 })) }) : listaPadrao(c))
  const sair = await entrar(ctx)
  const primeira = ctx.hook().excluirProduto('uuid-1')
  const segunda = ctx.hook().excluirProduto('uuid-1')
  await tick()
  concluir()
  await Promise.all([primeira, segunda])
  assert.equal(ctx.chamadas.filter(c => c.method === 'DELETE').length, 1)
  assert.equal(ctx.chamadas.find(c => c.method === 'DELETE').url, '/meus-produtos/uuid-1')
  assert.deepEqual(ctx.hook().products, [])
  assert.deepEqual(ctx.removidosSacola, ['uuid-1'])
  assert.equal(ctx.alteracoes(), 1)
  sair()
})

test('ações em produto que não está na lista da conta não chamam a API', async () => {
  const ctx = iniciar(listaPadrao)
  const sair = await entrar(ctx)
  await ctx.hook().alternarSituacaoProduto('de-outro')
  await ctx.hook().excluirProduto('de-outro')
  assert.equal(ctx.chamadas.filter(c => c.method !== 'GET').length, 0)
  sair()
})

const { ProductFormModal } = load('src/components/ProductFormModal.tsx')

test('formulário: cadastro novo exige escolher foto; edição sem foto nova não envia imagem', async () => {
  reset()
  let salvo = null
  const props = { isOpen: true, producerId: conta.id, editingProduct: null, onClose() {}, onSaveProduct: (produto, imagem) => { salvo = { produto, imagem } } }
  let tree = render(ProductFormModal, props)
  tree.find(n => n.props.id === 'product-type').props.onChange({ target: { value: 'Banana' } })
  await render(ProductFormModal, props).find(n => n.type === 'form').props.onSubmit({ preventDefault() {} })
  assert.equal(salvo, null)
  assert.ok(render(ProductFormModal, props).some(n => n.children.includes('Foto é obrigatória.')))

  reset()
  const editando = { id: 'uuid-1', producerId: conta.id, name: 'Banana prata', type: 'Banana', category: 'Fruta', price: 5.5, unit: 'KG', image: produtoApi.imagemUrl, status: 'Ativo' }
  const propsEdicao = { ...props, editingProduct: editando }
  await render(ProductFormModal, propsEdicao).find(n => n.type === 'form').props.onSubmit({ preventDefault() {} })
  assert.equal(salvo.produto.id, 'uuid-1')
  assert.equal(salvo.imagem, undefined)
})
