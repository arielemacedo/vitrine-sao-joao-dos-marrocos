# Vitrine Rural — Backend

API da **Vitrine de Produtos Rurais da Associação São João dos Marrocos**, implementada conforme o [`ESPECIFICACAO.md`](ESPECIFICACAO.md).

O cliente navega pela vitrine, monta o carrinho (no frontend) e gera **um pedido por produtor**, com o link do WhatsApp já preenchido. Os produtores se autocadastram, são aprovados por um administrador e gerenciam os próprios produtos. O sistema **não** processa pagamentos, **não** controla estoque e **não** guarda pedidos.

**Stack:** Node.js 20+ · TypeScript (strict) · Express 5 · Zod · Supabase (PostgreSQL, Auth e Storage) · Multer · file-type · sharp · helmet · cors · Vitest.

---

## 1. Estrutura do projeto

```
├── db/
│   ├── esquema_inicial.sql       # tabelas produtores e produtos
│   └── rls_politicas.sql         # RLS, privilégios, políticas e buckets do Storage
├── postman/
│   └── vitrine-rural.postman_collection.json
├── scripts/
│   └── criar-admin.ts            # cria o primeiro administrador
├── src/
│   ├── server.ts                 # sobe o servidor HTTP
│   ├── app.ts                    # monta o Express: helmet, cors, JSON, rotas e erros
│   ├── routes.ts                 # TODAS as rotas: caminho → middlewares → service
│   ├── config/
│   │   ├── env.ts                # variáveis de ambiente validadas com Zod
│   │   └── supabase.ts           # clientes supabaseAdmin e supabasePublico, buckets e URL pública
│   ├── middlewares/
│   │   ├── autenticacao.ts       # autenticar, exigirAutorizado, exigirAdmin
│   │   ├── upload.ts             # Multer (imagem em memória, 1 arquivo)
│   │   └── tratamentoErros.ts    # 404 de rota e resposta de erro padronizada
│   ├── services/
│   │   ├── vitrineService.ts     # RF01–RF05: vitrine pública
│   │   ├── authService.ts        # RF06–RF09: cadastro, login, renovação e logout
│   │   ├── produtorService.ts    # tabela produtores + RF10 (meu perfil)
│   │   ├── produtoService.ts     # tabela produtos + RF11–RF12 (meus produtos)
│   │   ├── adminService.ts       # RF13: solicitações e produtores
│   │   ├── pedidoService.ts      # RF14: pedido via WhatsApp
│   │   ├── calculoPedidoService.ts # regras do pedido, sem banco (testadas em tests/)
│   │   ├── imagemService.ts      # validação, reprocessamento (sharp) e Storage
│   │   └── saudeService.ts       # GET /saude
│   ├── dto/
│   │   ├── esquemas.ts           # esquemas Zod que validam as requisições
│   │   ├── produtorDto.ts        # tipos *DbDto, *RequestDto e *ResponseDto
│   │   ├── produtoDto.ts         # tipos de produto, categorias, unidades e situações
│   │   ├── authDto.ts
│   │   └── pedidoDto.ts
│   └── utils/
│       ├── erros.ts              # ErroApi e os códigos de erro
│       └── validacao.ts          # validar(esquema, dados) → 400 se inválido
└── tests/
    └── unidade/                  # esquemas e regras do pedido (sem Supabase)
```

#### Como uma requisição percorre o código

```
routes.ts → middlewares → service → Supabase
```

- **`routes.ts`** liga cada rota aos middlewares (autenticação, upload) e à função do service.
- **Os services fazem todo o trabalho**: validam a entrada com Zod, consultam o banco com o `supabaseAdmin`, aplicam as regras de negócio e respondem.
- O acesso a cada tabela fica no service dela: **`produtorService`** tem as consultas à tabela `produtores` e **`produtoService`**, as da tabela `produtos`. Os outros services (vitrine, auth, admin) reaproveitam essas funções. A única consulta fora deles é a do pedido (`pedidoService`), que só ele usa.
- Cada um desses dois services também converte a linha do banco (snake_case, `*DbDto`) para o formato da API (camelCase, `*ResponseDto`), trocando os caminhos do Storage por URLs públicas.
- Erros lançados em qualquer ponto (`throw erros.naoEncontrado(...)`) chegam ao `tratamentoErros.ts`, que responde no formato padrão (seção 9).

---

## 2. Configurar um projeto Supabase novo

1. Crie um projeto em <https://supabase.com/dashboard>.
2. Abra **SQL Editor → New query** e execute, **nesta ordem**:
   1. [`db/esquema_inicial.sql`](db/esquema_inicial.sql): tabelas `produtores` e `produtos`.
   2. [`db/rls_politicas.sql`](db/rls_politicas.sql): RLS, revogação de privilégios e criação dos buckets `produtos` e `produtores`.
3. Envie a **foto padrão** dos produtores: em **Storage → produtores**, crie a pasta `padrao` e envie uma imagem chamada `foto.webp` (ou outro caminho, desde que seja o mesmo de `FOTO_PADRAO_PATH` no `.env`). Todo produtor novo começa com essa foto, e a API nunca a apaga.
4. Em **Authentication → Sign In / Providers**:
   - desative **Allow new users to sign up** (o cadastro só acontece pela API);
   - deixe só o provedor **Email** habilitado (a API já cria os usuários com e-mail confirmado);
   - em **Sessions / Refresh tokens**, mantenha ligada a rotação de tokens de renovação com detecção de reuso.
5. Em **Project Settings → API Keys**, copie a **Publishable key** e a **Secret key** para o `.env`.
6. Recomendado: em **Project Settings → JWT Keys**, migre para **chaves de assinatura assimétricas**, para o backend validar os tokens localmente.
7. Abra **Advisors → Security Advisor** e confira que não há avisos de RLS.
8. Crie o primeiro administrador:

   ```powershell
   npm run criar-admin
   ```

   O script lê `ADMIN_NOME`, `ADMIN_EMAIL`, `ADMIN_TELEFONE` e `ADMIN_SENHA` do `.env` ou pergunta no terminal (sem mostrar a senha).

Depois disso, os produtores se cadastram pela API (`POST /auth/cadastro`) e o administrador os aprova.

#### O que o `rls_politicas.sql` faz

| Proteção                                  | O que faz                                                                                                                                                  |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `enable row level security`               | RLS ligada em `produtores` e `produtos`.                                                                                                                   |
| `revoke all ... from anon, authenticated` | A chave publishable não tem nenhum privilégio nas tabelas.                                                                                                 |
| Políticas `RESTRICTIVE ... using (false)` | Negam qualquer `select/insert/update/delete` para `anon` e `authenticated`, mesmo que alguém crie uma política permissiva por engano depois.               |
| Buckets públicos só para leitura          | `produtos` e `produtores` com limite de 5 MB e só `image/jpeg`, `image/png` e `image/webp`. Listagem, envio e exclusão ficam bloqueados para esses papéis. |

O backend usa a **chave secreta** (que ignora a RLS) e aplica as regras de negócio. O frontend nunca acessa o banco diretamente.

---

## 3. Variáveis de ambiente

| Variável                   | Obrigatória | Exemplo / descrição                                                |
| -------------------------- | ----------- | ------------------------------------------------------------------ |
| `PORT`                     | Não         | `3000`                                                             |
| `NODE_ENV`                 | Sim         | `development`, `test` ou `production`                              |
| `CORS_ORIGIN`              | Sim         | `http://localhost:5173` (várias, separadas por vírgula)            |
| `SUPABASE_URL`             | Sim         | `https://<projeto>.supabase.co`                                    |
| `SUPABASE_PUBLISHABLE_KEY` | Sim         | `sb_publishable_...` (ou a antiga `anon`)                          |
| `SUPABASE_SECRET_KEY`      | Sim         | `sb_secret_...` (ou a antiga `service_role`): **só no backend**    |
| `UPLOAD_MAX_MB`            | Não         | `5`                                                                |
| `FOTO_PADRAO_PATH`         | Sim         | `padrao/foto.webp` (caminho da foto padrão no bucket `produtores`) |
| `ADMIN_*`                  | Não         | Usadas só pelo `npm run criar-admin`                               |

Se alguma variável obrigatória faltar ou estiver errada, a API não sobe e mostra qual é (sem mostrar os valores).

---

## 4. Scripts do npm

| Comando               | O que faz                                               |
| --------------------- | ------------------------------------------------------- |
| `npm run dev`         | Sobe a API em modo desenvolvimento (reinicia ao salvar) |
| `npm run build`       | Compila o TypeScript para `dist/`                       |
| `npm start`           | Roda a versão compilada (produção)                      |
| `npm run typecheck`   | Confere os tipos sem gerar arquivos                     |
| `npm test`            | Testes de unidade (não precisam do Supabase)            |
| `npm run criar-admin` | Cria um administrador (seção 3, passo 8)                |

---

## 5. Dados de teste

| Perfil         | E-mail              | Senha          | Situação          | ID                                     |
| -------------- | ------------------- | -------------- | ----------------- | -------------------------------------- |
| Administrador  | `admin@exemplo.org` | `Admin@123456` | admin, autorizado | `11111111-1111-4111-8111-111111111111` |
| Maria da Silva | `maria@exemplo.org` | `Senha@123456` | autorizada        | `22222222-2222-4222-8222-222222222222` |
| José Ferreira  | `jose@exemplo.org`  | `Senha@123456` | autorizado        | `33333333-3333-4333-8333-333333333333` |
| Ana Souza      | `ana@exemplo.org`   | `Senha@123456` | **pendente**      | `44444444-4444-4444-8444-444444444444` |
| Pedro Lima     | `pedro@exemplo.org` | `Senha@123456` | **pendente**      | `55555555-5555-4555-8555-555555555555` |

---

## 6. Testar a API pelo Postman

#### Importar a coleção

1. Suba a API (`npm run dev`).
2. No Postman: **Import** → selecione [`postman/vitrine-rural.postman_collection.json`](postman/vitrine-rural.postman_collection.json).
3. Abra a coleção **Vitrine Rural — São João dos Marrocos** → aba **Variables** e confira `baseUrl` (`http://localhost:3000/api`).

| Variável da coleção              | Para que serve                                     |
| -------------------------------- | -------------------------------------------------- |
| `baseUrl`                        | Endereço da API                                    |
| `tokenAcesso` / `tokenRenovacao` | Preenchidas automaticamente pelo **Login - Maria** |
| `tokenAdmin`                     | Preenchida pelo **Login - Admin**                  |
| `tokenPendente`                  | Preenchida pelo **Login - Ana (pendente)**         |
| `produtoId`                      | Preenchida ao **Criar produto**                    |

A coleção usa **Bearer Token** `{{tokenAcesso}}` por padrão; a pasta de administração usa `{{tokenAdmin}}` e as rotas públicas usam **No Auth**. Cada requisição tem um teste simples de status (aba **Test Results**).

#### Roteiro sugerido

| Pasta                          | O que testar                                                                                                                                   | Resultado esperado                                                              |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| **00 - Saúde**                 | `GET /saude`                                                                                                                                   | `200`                                                                           |
| **01 - Vitrine pública**       | categorias, tipos, vitrine com filtros (tipo, categoria, produtor), detalhe, página do produtor                                                | `200`; tipo fora da lista → `400`; produto inativo e produtora pendente → `404` |
| **02 - Autenticação**          | cadastro, logins (salvam tokens), login errado, renovação                                                                                      | `201`, `200`, `401`, `200`                                                      |
| **03 - Meu perfil**            | ver/editar perfil, foto, trocar senha (e voltar à original)                                                                                    | `200` / `204`                                                                   |
| **04 - Meus produtos**         | criar (multipart; categoria vem do tipo), tipo fora da lista, detalhar, editar (troca de tipo recalcula a categoria), inativar/ativar, excluir | `201`, `400`, `200` / `204`                                                     |
| **05 - Cenários de segurança** | sem token, produtor pendente, produtor comum em rota admin, produto de outro produtor                                                          | `401`, `403`, `403`, `404`                                                      |
| **06 - Pedido via WhatsApp**   | pedido válido, sem itens válidos, quantidade inválida                                                                                          | `200`, `422`, `200` com `itensIndisponiveis`                                    |
| **07 - Administração**         | listar solicitações, aprovar Ana, rejeitar Pedro, listar produtores                                                                            | `200`, `200`, `204`, `200`                                                      |
| **08 - Logout**                | encerrar a sessão da Maria                                                                                                                     | `204`                                                                           |

> A pasta **07 - Administração** aprova a Ana e **apaga o Pedro de vez** (veja o aviso da seção 6). Depois de rodá-la uma vez, essas duas requisições passam a responder `404`.

Nas requisições com upload, selecione um arquivo de imagem antes de enviar (veja 7.4).

#### Autenticação passo a passo (sem a coleção)

1. `POST {{baseUrl}}/auth/login` → **Body → raw → JSON**:

   ```json
   { "email": "maria@exemplo.org", "senha": "Senha@123456" }
   ```

   Resposta `200`:

   ```json
   {
     "tokenAcesso": "eyJhbGciOi...",
     "tokenRenovacao": "v1.Mr5...",
     "expiraEm": 3600,
     "produtor": {
       "id": "2222...",
       "nome": "Maria da Silva",
       "admin": false,
       "autorizado": true,
       "...": "..."
     }
   }
   ```

2. Nas rotas restritas, aba **Authorization → Type: Bearer Token → Token**: cole o `tokenAcesso` (ou envie o cabeçalho `Authorization: Bearer <tokenAcesso>`).
3. Quando o token expirar (1 hora), use `POST /auth/renovar` com `{ "tokenRenovacao": "..." }`. Cada token de renovação só pode ser usado uma vez.

#### Exemplos de requisições

**Tipos de produto**: `GET {{baseUrl}}/tipos` devolve a lista fixa de tipos vendidos, no mesmo formato de `GET /categorias`:

```json
{
  "dados": [
    "Milho",
    "Maracujá",
    "Quiabo",
    "Feijão",
    "Cheiro-verde",
    "Farinha",
    "Polpa de fruta",
    "Banana",
    "Macaxeira",
    "Pimenta"
  ]
}
```

Cada tipo está ligado a uma categoria, definida pelo backend (`CATEGORIA_POR_TIPO` em `src/dto/produtoDto.ts`):

| Tipo           | Categoria  |
| -------------- | ---------- |
| Milho          | Cereais    |
| Maracujá       | Fruta      |
| Quiabo         | Hortaliças |
| Feijão         | Cereais    |
| Cheiro-verde   | Verdura    |
| Farinha        | Cereais    |
| Polpa de fruta | Artesanal  |
| Banana         | Fruta      |
| Macaxeira      | Hortaliças |
| Pimenta        | Hortaliças |
| Doce           | Artesanal  |

**Vitrine com filtros**: `GET {{baseUrl}}/produtos?tipo=Banana` (filtra pelo **tipo** do produto, não pelo nome; aceita também `categoria` e `produtorId`)

```json
{
  "dados": [
    {
      "id": "7e1d...",
      "produtorId": "22222222-2222-4222-8222-222222222222",
      "nome": "Banana Nanica",
      "tipo": "Banana",
      "categoria": "Fruta",
      "preco": 5,
      "unidade": "KG",
      "descricao": "Colhida hoje",
      "imagemUrl": "https://<projeto>.supabase.co/storage/v1/object/public/produtos/2222.../7e1d....webp",
      "situacao": "Ativo",
      "criadoEm": "2026-11-20T18:00:00+00:00",
      "produtor": {
        "id": "2222...",
        "nome": "Maria da Silva",
        "fotoUrl": "https://..."
      }
    }
  ]
}
```

**Autocadastro**: `POST {{baseUrl}}/auth/cadastro`. A `bio` é opcional e não há foto (o produtor começa com a foto padrão; depois de aprovado, pode mudar foto e bio pelo perfil).

```json
{
  "nome": "Carlos Rocha",
  "email": "carlos@exemplo.org",
  "senha": "Senha@123456",
  "telefone": "(89) 99111-2233"
}
```

Resposta `201`, com a mesma mensagem mesmo se o e-mail já existir:

```json
{
  "mensagem": "Solicitação de cadastro recebida. Aguarde a aprovação da associação."
}
```

Depois, entre como admin, veja o Carlos em `GET /admin/solicitacoes` e aprove com `PATCH /admin/solicitacoes/<id>/aprovar`.

**Editar produto (JSON)**: `PATCH {{baseUrl}}/meus-produtos/{{produtoId}}`

```json
{ "preco": 5.25, "descricao": "Promoção da semana" }
```

**Ativar/Inativar**: `PATCH {{baseUrl}}/meus-produtos/{{produtoId}}/situacao`

```json
{ "situacao": "Inativo" }
```

**Trocar senha**: `PATCH {{baseUrl}}/meu-perfil/senha` → `204`

```json
{ "senhaAtual": "Senha@123456", "novaSenha": "OutraSenha@2026" }
```

**Pedido via WhatsApp** (público): `POST {{baseUrl}}/pedidos/whatsapp`

```json
{
  "nomeCliente": "João Pereira",
  "itens": [
    { "produtoId": "b0000000-0000-4000-8000-000000000001", "quantidade": 2.5 },
    { "produtoId": "b0000000-0000-4000-8000-000000000003", "quantidade": 3 },
    { "produtoId": "b0000000-0000-4000-8000-000000000006", "quantidade": 2 },
    { "produtoId": "b0000000-0000-4000-8000-000000000005", "quantidade": 1 }
  ]
}
```

Resposta `200` (resumida): dois pedidos (Maria: total `36.5`; José: total `5`) e o Doce de Leite em `itensIndisponiveis` com `motivo: "INATIVO"`. Abra o `urlWhatsapp` no navegador para ver a mensagem montada.

---

## 7. Referência dos endpoints

Prefixo: `/api`. 🔓 público · 🔑 token · ✅ token + produtor autorizado · 👑 token + administrador.

| Método | Rota                              | Acesso | Service           | Descrição                                               |
| ------ | --------------------------------- | ------ | ----------------- | ------------------------------------------------------- |
| GET    | `/saude`                          | 🔓     | `saudeService`    | API e Supabase respondendo                              |
| GET    | `/categorias`                     | 🔓     | `vitrineService`  | RF01: lista fixa de categorias                          |
| GET    | `/tipos`                          | 🔓     | `vitrineService`  | RF01: lista fixa de tipos de produto                    |
| GET    | `/produtos`                       | 🔓     | `vitrineService`  | RF02: vitrine (`tipo`, `categoria`, `produtorId`)       |
| GET    | `/produtos/:id`                   | 🔓     | `vitrineService`  | RF03: detalhe do produto                                |
| GET    | `/produtores/:id`                 | 🔓     | `vitrineService`  | RF04: perfil público do produtor                        |
| GET    | `/produtores/:id/produtos`        | 🔓     | `vitrineService`  | RF05: produtos ativos do produtor (`tipo`, `categoria`) |
| POST   | `/auth/cadastro`                  | 🔓     | `authService`     | RF06: autocadastro                                      |
| POST   | `/auth/login`                     | 🔓     | `authService`     | RF07: login                                             |
| POST   | `/auth/renovar`                   | 🔓     | `authService`     | RF08: renovação da sessão                               |
| POST   | `/auth/logout`                    | 🔑     | `authService`     | RF09: encerra a sessão                                  |
| GET    | `/meu-perfil`                     | 🔑     | `produtorService` | RF10: perfil completo (funciona para pendentes)         |
| PATCH  | `/meu-perfil`                     | ✅     | `produtorService` | RF10: `nome`, `telefone`, `bio`                         |
| PUT    | `/meu-perfil/foto`                | ✅     | `produtorService` | RF10: multipart, campo `foto`                           |
| DELETE | `/meu-perfil/foto`                | ✅     | `produtorService` | RF10: remove a foto e volta à foto padrão               |
| PATCH  | `/meu-perfil/senha`               | ✅     | `produtorService` | RF10: `senhaAtual`, `novaSenha`                         |
| GET    | `/meus-produtos`                  | ✅     | `produtoService`  | RF11: `situacao`, `tipo`, `categoria`                   |
| GET    | `/meus-produtos/:id`              | ✅     | `produtoService`  | RF11: detalhe                                           |
| POST   | `/meus-produtos`                  | ✅     | `produtoService`  | RF11: multipart, campo `imagem` (categoria vem do tipo) |
| PATCH  | `/meus-produtos/:id`              | ✅     | `produtoService`  | RF11: edição parcial (JSON ou multipart)                |
| PATCH  | `/meus-produtos/:id/situacao`     | ✅     | `produtoService`  | RF12: `Ativo`/`Inativo`                                 |
| DELETE | `/meus-produtos/:id`              | ✅     | `produtoService`  | RF11: remove produto e imagem                           |
| GET    | `/admin/solicitacoes`             | 👑     | `adminService`    | RF13: cadastros pendentes                               |
| PATCH  | `/admin/solicitacoes/:id/aprovar` | 👑     | `adminService`    | RF13: aprova                                            |
| DELETE | `/admin/solicitacoes/:id`         | 👑     | `adminService`    | RF13: rejeita e exclui (Auth, banco e Storage)          |
| GET    | `/admin/produtores`               | 👑     | `adminService`    | lista todos os produtores                               |
| DELETE | `/admin/produtores/:id`           | 👑     | `adminService`    | apaga um produtor (exceto administradores)              |
| POST   | `/pedidos/whatsapp`               | 🔓     | `pedidoService`   | RF14: pedidos por produtor + links do WhatsApp          |

As listagens não são paginadas: retornam todos os registros em `{ "dados": [...] }` (o volume de dados da associação é pequeno).

---

## 8. Formato dos erros

Todas as respostas de erro seguem o mesmo formato:

```json
{
  "erro": {
    "codigo": "ERRO_VALIDACAO",
    "mensagem": "Dados inválidos",
    "detalhes": [{ "campo": "preco", "mensagem": "Deve ser maior que zero" }]
  }
}
```

| Status | Código                    | Quando acontece                                                   |
| ------ | ------------------------- | ----------------------------------------------------------------- |
| 400    | `ERRO_VALIDACAO`          | corpo, query ou ID inválidos                                      |
| 401    | `NAO_AUTENTICADO`         | token ausente/inválido/expirado ou login incorreto                |
| 403    | `PRODUTOR_NAO_AUTORIZADO` | produtor ainda não aprovado                                       |
| 403    | `ACESSO_NEGADO`           | rota de administrador acessada por produtor comum                 |
| 404    | `NAO_ENCONTRADO`          | recurso inexistente, inativo, não autorizado ou de outro produtor |
| 413    | `ARQUIVO_MUITO_GRANDE`    | imagem acima do limite (ou JSON acima de 100 KB)                  |
| 415    | `MIDIA_NAO_SUPORTADA`     | imagem que não é JPEG, PNG ou WebP                                |
| 422    | `NENHUM_ITEM_VALIDO`      | pedido sem nenhum item disponível                                 |
| 500    | `ERRO_INTERNO`            | erro inesperado (o detalhe aparece só no console do servidor)     |
| 503    | `SERVICO_INDISPONIVEL`    | Supabase fora do ar                                               |

## Ajustes locais para a integração da vitrine

A cópia do grupo acrescenta `GET /api/produtores`, sem autenticação, retornando `{ dados: [...] }` com `id`, `nome`, `telefone`, `bio` e `fotoUrl`. Somente produtores autorizados e não administradores são incluídos, mesmo quando não têm produtos cadastrados.

As consultas públicas de produtos e produtores percorrem as páginas do Supabase para não devolver uma lista truncada como catálogo completo. Detalhes e produtos públicos também excluem administradores. Não houve alteração de esquema do banco nem de políticas SQL.

Essas alterações são locais. Para usar um serviço publicado, implante esta versão do backend no serviço correspondente; não é necessário alterar o repositório original da autora.
