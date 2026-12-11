const test = require('node:test')
const assert = require('node:assert/strict')
const { load, render, reset, runEffects } = require('./helpers/runtime.cjs')
const sessao = load('src/services/sessao.ts')
const { useCatalogoManager } = load('src/hooks/useCatalogoManager.ts')
const { ProducerDashboard } = load('src/components/ProducerDashboard.tsx')

const conta = { id: 'prod-real', name: 'Produtora Teste', email: 'teste@example.com', phone: '86999999999', bio: 'Bio antiga', avatar: 'https://cdn.test/foto.jpg', admin: false, authorized: true }
const perfilApi = { id: conta.id, nome: conta.name, email: conta.email, telefone: conta.phone, bio: conta.bio, fotoUrl: conta.avatar, admin: false, autorizado: true, criadoEm: '2026-12-01T00:00:00Z' }
const json = (value, status = 200) => new Response(JSON.stringify(value), { status })
const erro = (status, mensagem = 'Falha simulada') => json({ erro: { mensagem, codigo: status === 401 ? 'NAO_AUTENTICADO' : 'TESTE' } }, status)
const vazio = () => new Response(null, { status: 204 })
const tick = () => new Promise(resolve => setImmediate(resolve))

function iniciar(rotas) {
  reset()
  global.window = new EventTarget()
  const removidos = []
  global.localStorage = { getItem: () => null, setItem() {}, removeItem: key => removidos.push(key) }
  sessao.salvarSessao({ tokenAcesso: 'token', tokenRenovacao: 'refresh', expiraEm: 3600 })
  const chamadas = []
  let encerramentos = 0
  window.addEventListener(sessao.EVENTO_SESSAO_ENCERRADA, () => encerramentos++)
  global.fetch = async (url, options = {}) => {
    const chamada = { url: url.replace('http://api.test/api', ''), method: options.method || 'GET', body: options.body, headers: new Headers(options.headers) }
    chamadas.push(chamada)
    if (chamada.url === '/meus-produtos') return json({ dados: [] })
    return rotas(chamada)
  }
  const avisos = []
  let alteracoes = 0
  const options = { onToast: m => avisos.push(m), onAccountSwitch() {}, onRemoveFromCart() {}, onVitrineAlterada: () => alteracoes++ }
  const hook = () => render(() => useCatalogoManager(options))[0]
  return { hook, chamadas, avisos, removidos, alteracoes: () => alteracoes, encerramentos: () => encerramentos }
}

async function entrar(ctx, perfil = conta) {
  ctx.hook().entrarNaConta(perfil)
  ctx.hook()
  const cleanups = runEffects()
  await tick()
  return () => cleanups.forEach(fn => fn())
}

const semApi = c => erro(500, `Rota não esperada: ${c.method} ${c.url}`)
const naoGet = ctx => ctx.chamadas.filter(c => c.url !== '/meus-produtos')

test('editar perfil envia só nome, telefone e bio e aplica o perfil devolvido pela API', async () => {
  const ctx = iniciar(c => c.method === 'PATCH' && c.url === '/meu-perfil'
    ? json({ ...perfilApi, nome: 'Nome novo', telefone: '86988887777', bio: null })
    : semApi(c))
  const sair = await entrar(ctx)
  await ctx.hook().atualizarPerfil({ ...conta, name: '  Nome novo ', phone: '(86) 98888-7777', bio: '   ', admin: true, authorized: false, email: 'outro@example.com', password: 'x' })
  const patch = ctx.chamadas.find(c => c.method === 'PATCH')
  assert.equal(patch.headers.get('Authorization'), 'Bearer token')
  assert.deepEqual(JSON.parse(patch.body), { nome: 'Nome novo', telefone: '86988887777', bio: null })
  const atual = ctx.hook().authenticatedProducer
  assert.equal(atual.name, 'Nome novo')
  assert.equal(atual.phone, '86988887777')
  assert.equal(atual.bio, undefined)
  assert.equal(atual.admin, false)
  assert.equal(atual.authorized, true)
  assert.equal(atual.email, conta.email)
  assert.equal(ctx.alteracoes(), 1)
  assert.ok(ctx.avisos.includes('Perfil atualizado com sucesso!'))
  assert.ok(ctx.removidos.includes('marrocos_producers'))
  sair()
})

test('nome vazio, telefone inválido ou conta pendente não chamam a API', async () => {
  const ctx = iniciar(semApi)
  const sair = await entrar(ctx)
  await assert.rejects(ctx.hook().atualizarPerfil({ ...conta, name: '   ' }), /nome/)
  await assert.rejects(ctx.hook().atualizarPerfil({ ...conta, phone: '123' }), /WhatsApp/)
  await assert.rejects(ctx.hook().atualizarPerfil({ ...conta, id: 'outra-conta' }), /Entre com o perfil/)
  assert.equal(naoGet(ctx).length, 0)
  sair()

  const pendente = iniciar(semApi)
  const sairPendente = await entrar(pendente, { ...conta, authorized: false })
  await assert.rejects(pendente.hook().atualizarPerfil(conta), /Entre com o perfil/)
  await assert.rejects(pendente.hook().trocarSenha('SenhaAtual1', 'SenhaNova12'), /Entre com o perfil/)
  assert.equal(naoGet(pendente).length, 0)
  sairPendente()
})

test('erro da API ao salvar perfil chega ao formulário e mantém os dados', async () => {
  const ctx = iniciar(() => json({ erro: { mensagem: 'Dados inválidos', detalhes: [{ campo: 'nome', mensagem: 'Deve ter entre 2 e 100 caracteres' }] } }, 400))
  const sair = await entrar(ctx)
  await assert.rejects(ctx.hook().atualizarPerfil({ ...conta, name: 'Novo' }), /entre 2 e 100/)
  assert.equal(ctx.hook().authenticatedProducer.name, conta.name)
  assert.equal(ctx.alteracoes(), 0)
  sair()
})

test('trocar foto envia multipart no campo "foto" e atualiza o avatar', async () => {
  const ctx = iniciar(c => c.method === 'PUT' && c.url === '/meu-perfil/foto' ? json({ ...perfilApi, fotoUrl: 'https://cdn.test/nova.jpg' }) : semApi(c))
  const sair = await entrar(ctx)
  await ctx.hook().trocarFotoPerfil(new Blob(['jpeg'], { type: 'image/jpeg' }))
  const put = ctx.chamadas.find(c => c.method === 'PUT')
  assert.ok(put.body instanceof FormData)
  assert.ok(put.body.get('foto') instanceof Blob)
  assert.equal(put.headers.get('Content-Type'), null)
  assert.equal(ctx.hook().authenticatedProducer.avatar, 'https://cdn.test/nova.jpg')
  assert.equal(ctx.alteracoes(), 1)
  sair()
})

test('remover foto chama DELETE e busca o perfil para usar a foto padrão', async () => {
  const ctx = iniciar(c => c.method === 'DELETE' && c.url === '/meu-perfil/foto' ? vazio()
    : c.method === 'GET' && c.url === '/meu-perfil' ? json({ ...perfilApi, fotoUrl: 'https://cdn.test/padrao.png' })
    : semApi(c))
  const sair = await entrar(ctx)
  await ctx.hook().removerFotoPerfil()
  assert.deepEqual(naoGet(ctx).map(c => `${c.method} ${c.url}`), ['DELETE /meu-perfil/foto', 'GET /meu-perfil'])
  assert.equal(ctx.hook().authenticatedProducer.avatar, 'https://cdn.test/padrao.png')
  sair()
})

test('trocar senha envia senha atual e nova', async () => {
  const ctx = iniciar(c => c.method === 'PATCH' && c.url === '/meu-perfil/senha' ? vazio() : semApi(c))
  const sair = await entrar(ctx)
  await ctx.hook().trocarSenha('SenhaAtual1', 'SenhaNova12')
  const patch = ctx.chamadas.find(c => c.url === '/meu-perfil/senha')
  assert.deepEqual(JSON.parse(patch.body), { senhaAtual: 'SenhaAtual1', novaSenha: 'SenhaNova12' })
  assert.ok(ctx.avisos.includes('Senha alterada com sucesso!'))
  sair()
})

test('senha atual errada mostra o erro sem renovar nem encerrar a sessão', async () => {
  const ctx = iniciar(c => c.url === '/meu-perfil/senha' ? erro(401, 'Senha atual incorreta') : semApi(c))
  const sair = await entrar(ctx)
  await assert.rejects(ctx.hook().trocarSenha('Errada123', 'SenhaNova12'), /Senha atual incorreta/)
  assert.ok(!ctx.chamadas.some(c => c.url === '/auth/renovar'))
  assert.equal(sessao.carregarSessao().tokenAcesso, 'token')
  assert.equal(ctx.encerramentos(), 0)
  assert.ok(ctx.hook().authenticatedProducer)
  sair()
})

test('token expirado na troca de senha renova e repete; senha errada depois disso não encerra a sessão', async () => {
  const ctx = iniciar(c => {
    if (c.url === '/auth/renovar') return json({ tokenAcesso: 'novo', tokenRenovacao: 'refresh-novo', expiraEm: 3600 })
    if (c.headers.get('Authorization') === 'Bearer token') return erro(401, 'Token de acesso inválido ou expirado')
    return erro(401, 'Senha atual incorreta')
  })
  const sair = await entrar(ctx)
  await assert.rejects(ctx.hook().trocarSenha('Errada123', 'SenhaNova12'), /Senha atual incorreta/)
  assert.equal(ctx.chamadas.filter(c => c.url === '/auth/renovar').length, 1)
  assert.equal(sessao.carregarSessao().tokenAcesso, 'novo')
  assert.equal(ctx.encerramentos(), 0)
  sair()
})

test('nova senha curta ou igual à atual é recusada sem chamar a API', async () => {
  const ctx = iniciar(semApi)
  const sair = await entrar(ctx)
  await assert.rejects(ctx.hook().trocarSenha('SenhaAtual1', 'curta'), /8 a 72/)
  await assert.rejects(ctx.hook().trocarSenha('SenhaAtual1', 'SenhaAtual1'), /diferente/)
  await assert.rejects(ctx.hook().trocarSenha('', 'SenhaNova12'), /senha atual/)
  assert.equal(naoGet(ctx).length, 0)
  sair()
})

test('painel: confirmação diferente não envia; erro da API mantém o formulário de senha aberto', async () => {
  reset()
  const enviados = []
  let falhar = false
  const props = { currentProducer: conta, products: [], onUpdateProducer() {}, onChangePassword: async (atual, nova) => { enviados.push([atual, nova]); if (falhar) throw new Error('Senha atual incorreta') }, onToggleStatus() {}, onDeleteProduct() {}, onOpenCreateProduct() {}, onOpenEditProduct() {}, onLogout() {}, onViewShowcase() {} }
  let tree = render(ProducerDashboard, props)
  // O botão de senha fica dentro do "Editar perfil", não no cabeçalho.
  assert.ok(!tree.some(n => n.props.className?.includes('producer-password-edit')))
  tree.find(n => n.props.className?.includes('producer-profile-edit')).props.onClick()
  render(ProducerDashboard, props).find(n => n.props.className?.includes('producer-password-edit')).props.onClick()
  tree = render(ProducerDashboard, props)
  assert.ok(!tree.some(n => n.props.id === 'profile-photo'))
  const preencher = valores => {
    for (const [id, value] of Object.entries(valores)) render(ProducerDashboard, props).find(n => n.props.id === id).props.onChange({ target: { value } })
  }
  const enviar = () => render(ProducerDashboard, props).find(n => n.type === 'form').props.onSubmit({ preventDefault() {} })
  preencher({ 'senha-atual': 'SenhaAtual1', 'senha-nova': 'SenhaNova12', 'senha-confirmar': 'Diferente12' })
  await enviar()
  assert.equal(enviados.length, 0)
  assert.ok(render(ProducerDashboard, props).some(n => n.props.role === 'alert' && n.children.includes('A confirmação não é igual à nova senha.')))

  falhar = true
  preencher({ 'senha-confirmar': 'SenhaNova12' })
  await enviar()
  assert.deepEqual(enviados, [['SenhaAtual1', 'SenhaNova12']])
  tree = render(ProducerDashboard, props)
  assert.ok(tree.some(n => n.props.id === 'senha-atual'))
  assert.ok(tree.some(n => n.props.role === 'alert' && n.children.includes('Senha atual incorreta')))

  falhar = false
  await enviar()
  assert.ok(!render(ProducerDashboard, props).some(n => n.props.id === 'senha-atual'))
})

test('painel sem ações de foto e senha não mostra esses controles', () => {
  reset()
  const props = { currentProducer: conta, products: [], onUpdateProducer() {}, onToggleStatus() {}, onDeleteProduct() {}, onOpenCreateProduct() {}, onOpenEditProduct() {}, onLogout() {}, onViewShowcase() {} }
  let tree = render(ProducerDashboard, props)
  tree.find(n => n.props.className?.includes('producer-profile-edit')).props.onClick()
  tree = render(ProducerDashboard, props)
  assert.ok(!tree.some(n => n.props.className?.includes('producer-password-edit')))
  assert.ok(!tree.some(n => n.props.id === 'profile-photo'))
})

test('painel: foto é trocada pelo menu do avatar e não aparece dentro do "Editar perfil"', async () => {
  reset()
  let confirmar = false
  global.window = { confirm: () => confirmar }
  let removidas = 0
  const props = { currentProducer: conta, products: [], onUpdateProducer() {}, onChangePhoto: async () => {}, onRemovePhoto: async () => { removidas++; throw new Error('Falha ao remover') }, onChangePassword: async () => {}, onToggleStatus() {}, onDeleteProduct() {}, onOpenCreateProduct() {}, onOpenEditProduct() {}, onLogout() {}, onViewShowcase() {} }
  let tree = render(ProducerDashboard, props)
  assert.ok(!tree.some(n => n.props.id === 'profile-photo'))
  tree.find(n => n.props.className?.includes('producer-profile-edit')).props.onClick()
  tree = render(ProducerDashboard, props)
  assert.ok(!tree.some(n => n.props.id === 'profile-photo'))
  assert.ok(tree.some(n => n.props.className?.includes('producer-password-edit')))

  reset()
  global.window = { confirm: () => confirmar }
  tree = render(ProducerDashboard, props)
  tree.find(n => n.props.className?.includes('producer-photo-button')).props.onClick()
  tree = render(ProducerDashboard, props)
  assert.ok(tree.some(n => n.props.id === 'profile-photo'))
  tree.find(n => n.props.className?.includes('producer-photo-remove')).props.onClick()
  assert.equal(removidas, 0)
  render(ProducerDashboard, props).find(n => n.props.className?.includes('producer-photo-button')).props.onClick()
  confirmar = true
  render(ProducerDashboard, props).find(n => n.props.className?.includes('producer-photo-remove')).props.onClick()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(removidas, 1)
  tree = render(ProducerDashboard, props)
  assert.ok(!tree.some(n => n.props.id === 'profile-photo'))
  assert.ok(tree.some(n => n.props.role === 'alert' && n.children.includes('Falha ao remover')))
})

test('atualizar status do cadastro mantém a tela de espera enquanto o cadastro está pendente', async () => {
  const ctx = iniciar(c => c.method === 'GET' && c.url === '/meu-perfil' ? json({ ...perfilApi, autorizado: false }) : semApi(c))
  const sair = await entrar(ctx, { ...conta, authorized: false })
  assert.equal(await ctx.hook().atualizarStatusCadastro(), false)
  assert.deepEqual(naoGet(ctx).map(c => `${c.method} ${c.url}`), ['GET /meu-perfil'])
  assert.equal(ctx.hook().authenticatedProducer.authorized, false)
  assert.ok(!ctx.avisos.some(m => m.includes('aprovado')))
  sair()
})

test('atualizar status do cadastro libera o painel quando a associação já aprovou', async () => {
  const ctx = iniciar(c => c.method === 'GET' && c.url === '/meu-perfil' ? json(perfilApi) : semApi(c))
  const sair = await entrar(ctx, { ...conta, authorized: false })
  assert.equal(await ctx.hook().atualizarStatusCadastro(), true)
  assert.equal(ctx.hook().authenticatedProducer.authorized, true)
  assert.ok(ctx.avisos.includes('Cadastro aprovado! Seu painel foi liberado.'))
  sair()
})

test('atualizar status do cadastro repassa a falha da API sem mudar a conta', async () => {
  const ctx = iniciar(c => erro(500))
  const sair = await entrar(ctx, { ...conta, authorized: false })
  await assert.rejects(ctx.hook().atualizarStatusCadastro())
  assert.equal(ctx.hook().authenticatedProducer.authorized, false)
  sair()
})
