const test = require('node:test')
const assert = require('node:assert/strict')
const { load, render, reset, runEffects, nodes } = require('./helpers/runtime.cjs')
const auth = load('src/services/autenticacao.ts')
const sessao = load('src/services/sessao.ts')
const admin = load('src/services/admin.ts')
const { useCatalogoManager } = load('src/hooks/useCatalogoManager.ts')
const { INITIAL_PRODUCERS, INITIAL_PRODUCTS } = load('src/data/mockData.ts')
const { ProducerLoginModal } = load('src/components/ProducerLoginModal.tsx')
const perfil = { id: 'real-1', nome: 'Produtora Teste', email: 'teste@example.com', telefone: '86999999999', fotoUrl: 'foto.webp', bio: null, admin: false, autorizado: false, criadoEm: '2026-12-09T00:00:00Z' }
const json = (value, status=200) => new Response(JSON.stringify(value), { status })
const erro = (status) => json({ erro: { mensagem: 'Falha simulada', codigo: 'TESTE' } }, status)
const tick = () => new Promise(resolve => setImmediate(resolve))
function iniciar() {
  reset()
  const events = new EventTarget()
  global.window = events
  global.localStorage = { getItem: () => null, setItem() {} }
  sessao.salvarSessao({ tokenAcesso: 'antigo', tokenRenovacao: 'refresh-antigo', expiraEm: 3600 })
}

test('listas administrativas leem dados e pendentes recebem autorização falsa', async () => {
  iniciar()
  const { admin: _, autorizado: __, ...solicitacao } = perfil
  global.fetch = async url => json({ dados: url.endsWith('/solicitacoes') ? [solicitacao] : [perfil] })
  const pendentes = await admin.listarSolicitacoesAdmin()
  assert.equal(pendentes[0].authorized, false)
  assert.equal(pendentes[0].admin, false)
  assert.equal((await admin.listarProdutoresAdmin())[0].id, perfil.id)
})

test('painel carrega uma lista completa sem duplicar nem alterar catálogo público', async () => {
  iniciar()
  let approved = false
  let aprovacoes = 0
  global.fetch = async (url, options) => {
    if (options.method === 'PATCH') { aprovacoes++; approved = true; return json(perfil) }
    return json({ dados: [{ ...perfil, autorizado: approved }] })
  }
  const options = { onToast() {}, onAccountSwitch() {}, onRemoveFromCart() {} }
  const hook = () => render(() => useCatalogoManager(options))[0]
  let state = hook()
  const produtosAntes = state.activeProducts.map(p => p.id)
  const publicosAntes = state.publicProducers.map(p => p.id)
  state.entrarNaConta({ id: 'admin-real', admin: true, name: 'Admin' })
  state = hook()
  const cleanups = runEffects()
  await tick()
  state = hook()
  assert.equal(state.produtoresAdmin.length, 1)
  assert.equal(state.produtoresAdmin[0].authorized, false)
  assert.deepEqual(state.activeProducts.map(p => p.id), produtosAntes)
  assert.deepEqual(state.publicProducers.map(p => p.id), publicosAntes)
  assert.ok(produtosAntes.length > 0)
  await state.aprovarCadastro(perfil.id)
  state = hook()
  assert.equal(state.produtoresAdmin[0].authorized, true)
  await assert.rejects(state.aprovarCadastro(perfil.id), /já está aprovado/)
  assert.equal(aprovacoes, 1)
  assert.deepEqual(state.publicProducers.map(p => p.id), publicosAntes)
  cleanups.forEach(fn => fn())
})

test('falha na aprovação mantém pendência e não grava no armazenamento local', async () => {
  iniciar()
  global.localStorage.setItem = () => { throw new Error('não deve gravar') }
  global.fetch = async (url, options) => options.method === 'PATCH' ? erro(503) : json({ dados: [perfil] })
  const options = { onToast() {}, onAccountSwitch() {}, onRemoveFromCart() {} }
  const hook = () => render(() => useCatalogoManager(options))[0]
  hook().entrarNaConta({ id: 'admin', admin: true, name: 'Admin' })
  hook(); const cleanups = runEffects(); await tick()
  await assert.rejects(hook().aprovarCadastro(perfil.id), /Falha simulada/)
  assert.equal(hook().produtoresAdmin[0].authorized, false)
  cleanups.forEach(fn => fn())
})

test('erro administrativo permite nova tentativa e não exibe dados demonstrativos', async () => {
  iniciar()
  global.fetch = async () => erro(503)
  const options = { onToast() {}, onAccountSwitch() {}, onRemoveFromCart() {} }
  const hook = () => render(() => useCatalogoManager(options))[0]
  hook().entrarNaConta({ id: 'admin', admin: true, name: 'Admin' })
  hook(); const cleanups = runEffects(); await tick()
  assert.equal(hook().produtoresAdmin.length, 0)
  assert.match(hook().erroAdmin, /Falha simulada/)
  global.fetch = async () => json({ dados: [perfil] })
  hook().recarregarAdmin()
  hook(); const retryCleanups = runEffects(); await tick()
  assert.equal(hook().erroAdmin, '')
  assert.equal(hook().produtoresAdmin.length, 1)
  ;[...cleanups, ...retryCleanups].forEach(fn => fn())
})

test('várias chamadas 401 compartilham uma renovação e preservam cabeçalhos', async () => {
  iniciar()
  let renovacoes = 0
  global.fetch = async (url, options) => {
    if (url.endsWith('/auth/renovar')) {
      renovacoes++
      return json({ tokenAcesso: 'novo', tokenRenovacao: 'refresh-novo', expiraEm: 3600 })
    }
    const headers = new Headers(options.headers)
    assert.equal(headers.get('X-Teste'), 'preservado')
    return headers.get('Authorization') === 'Bearer novo' ? json({ ok: true }) : erro(401)
  }
  const results = await Promise.all([1,2].map(() => auth.chamarApiAutenticada('/protegido', { headers: { 'X-Teste': 'preservado' } })))
  assert.equal(renovacoes, 1)
  assert.ok(results.every(r => r.ok))
})

test('renovação inválida encerra a sessão sem ciclo de chamadas', async () => {
  iniciar()
  let calls = 0, encerramentos = 0
  window.addEventListener(sessao.EVENTO_SESSAO_ENCERRADA, () => encerramentos++)
  global.fetch = async () => { calls++; return erro(401) }
  await assert.rejects(auth.recuperarPerfil())
  assert.equal(calls, 2)
  assert.equal(sessao.carregarSessao(), null)
  assert.equal(encerramentos, 1)
})

test('401 mesmo após renovação encerra sessão e só repete perfil uma vez', async () => {
  iniciar()
  let consultas = 0
  global.fetch = async url => url.endsWith('/auth/renovar')
    ? json({ tokenAcesso: 'novo', tokenRenovacao: 'refresh-novo', expiraEm: 3600 })
    : (consultas++, erro(401))
  await assert.rejects(auth.recuperarPerfil())
  assert.equal(consultas, 2)
  assert.equal(sessao.carregarSessao(), null)
})

test('falha temporária na renovação não apaga os tokens', async () => {
  iniciar()
  global.fetch = async url => erro(url.endsWith('/auth/renovar') ? 503 : 401)
  await assert.rejects(auth.recuperarPerfil())
  assert.equal(sessao.carregarSessao().tokenRenovacao, 'refresh-antigo')
})

test('renovação atrasada não restaura sessão depois do logout local', async () => {
  iniciar()
  let finish
  global.fetch = () => new Promise(resolve => { finish = resolve })
  const pending = auth.renovarSessao()
  sessao.removerSessao()
  finish(json({ tokenAcesso: 'novo', tokenRenovacao: 'refresh-novo', expiraEm: 3600 }))
  await assert.rejects(pending, /sessão mudou/)
  assert.equal(sessao.carregarSessao(), null)
})

test('logout aceita resposta 204 e sempre remove a sessão', async () => {
  iniciar()
  global.fetch = async () => new Response(null, { status: 204 })
  await auth.sair()
  assert.equal(sessao.carregarSessao(), null)
  iniciar()
  global.fetch = async () => { throw new Error('offline') }
  await assert.rejects(auth.sair(), /conectar/)
  assert.equal(sessao.carregarSessao(), null)
})

test('cadastro envia apenas solicitação, não autentica e bloqueia envio duplicado', async () => {
  iniciar(); sessao.removerSessao()
  let finish, calls = 0, login = 0
  global.fetch = (url, options) => {
    assert.ok(url.endsWith('/auth/cadastro'))
    const body = JSON.parse(options.body)
    assert.equal(body.nome, 'Nova Produtora')
    assert.equal(body.email, 'nova@example.com')
    calls++
    return new Promise(resolve => { finish = resolve })
  }
  const props = { isOpen: true, onClose() {}, onLoginSuccess() { login++ } }
  let tree = render(ProducerLoginModal, props)
  tree.find(n => n.type === 'button' && n.children.includes('Quero me cadastrar como produtor')).props.onClick()
  const fields = { 'acesso-nome': 'Nova Produtora', 'acesso-telefone': '86999999999', 'login-email': 'NOVA@example.com', 'login-password': 'SenhaExemplo123' }
  for (const [id, value] of Object.entries(fields)) {
    tree = render(ProducerLoginModal, props)
    tree.find(n => n.props.id === id).props.onChange({ target: { value } })
  }
  tree = render(ProducerLoginModal, props)
  const submit = tree.find(n => n.type === 'form').props.onSubmit
  const pending = submit({ preventDefault() {} })
  await submit({ preventDefault() {} })
  assert.equal(calls, 1)
  finish(json({ mensagem: 'Aguarde aprovação da associação.' }, 201))
  await pending
  tree = render(ProducerLoginModal, props)
  assert.ok(tree.some(n => n.props.role === 'status' && n.children.includes('Aguarde aprovação da associação.')))
  assert.equal(login, 0)
  assert.equal(sessao.carregarSessao(), null)
})

test('restauração mantém produtor pendente sem liberar autorização', async () => {
  iniciar()
  global.fetch = async () => json(perfil)
  const result = await auth.recuperarPerfil()
  assert.equal(result.authorized, false)
  assert.equal(result.id, perfil.id)
})

test('F5 exibe carregamento antes de restaurar o painel, sem piscar a vitrine', async () => {
  iniciar()
  let finish
  global.fetch = url => url.endsWith("/meu-perfil") ? new Promise(resolve => { finish = resolve }) : Promise.resolve(json({ dados: [] }))
  const { default: App } = load('src/App.tsx')
  const { Header } = load('src/components/Header.tsx')
  const { AssociationDashboard } = load('src/components/AssociationDashboard.tsx')
  let tree = render(App)
  assert.ok(tree.some(n => n.props.role === 'status' && nodes(n).some(x => x.children.includes('Carregando…'))))
  assert.ok(!tree.some(n => n.type === Header))
  const cleanups = runEffects()
  finish(json({ ...perfil, id: 'admin', admin: true, autorizado: true }))
  await tick()
  tree = render(App)
  assert.ok(tree.some(n => n.type === AssociationDashboard))
  assert.ok(tree.some(n => n.type === Header))
  cleanups.forEach(fn => fn())
})

test('falha de conexão na restauração libera a tela sem apagar tokens', async () => {
  iniciar()
  global.fetch = async () => { throw new Error('offline') }
  const { default: App } = load('src/App.tsx')
  const { ShowcaseView } = load('src/components/ShowcaseView.tsx')
  render(App)
  const cleanups = runEffects()
  await tick()
  assert.ok(render(App).some(n => n.type === ShowcaseView))
  assert.ok(sessao.carregarSessao())
  cleanups.forEach(fn => fn())
})

test('401 atrasado usa token já renovado sem renovar novamente', async () => {
  iniciar()
  let responderAntigo, renovacoes = 0
  global.fetch = async (url, options) => {
    if (url.endsWith('/auth/renovar')) {
      renovacoes++
      return json({ tokenAcesso: 'novo', tokenRenovacao: 'refresh-novo', expiraEm: 3600 })
    }
    const token = new Headers(options.headers).get('Authorization')
    if (url.endsWith('/lento') && token === 'Bearer antigo') return new Promise(resolve => { responderAntigo = resolve })
    return token === 'Bearer novo' ? json({ ok: true }) : erro(401)
  }
  const lento = auth.chamarApiAutenticada('/lento')
  assert.deepEqual(await auth.chamarApiAutenticada('/rapido'), { ok: true })
  responderAntigo(erro(401))
  assert.deepEqual(await lento, { ok: true })
  assert.equal(renovacoes, 1)
})
