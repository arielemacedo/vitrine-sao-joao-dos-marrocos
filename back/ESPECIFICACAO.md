# Especificação de Requisitos — Backend

**Projeto:** Vitrine de Produtos Rurais da Associação São João dos Marrocos

## 1. Visão Geral do Sistema

O sistema é uma Vitrine Digital Interativa de Produtos Rurais para a Associação São João dos Marrocos. O objetivo é conectar diretamente clientes e consumidores aos produtores rurais locais, simplificando a visualização dos produtos, a escolha de itens e a montagem de pedidos.

O sistema **não processa pagamentos, não controla estoque e não gerencia logística** de entrega ou retirada. O cliente navega, monta o carrinho e gera pedidos estruturados agrupados por produtor; o atendimento é redirecionado para o WhatsApp do respectivo produtor para o acerto final de valores, pagamento e entrega.

### 1.1. Responsabilidades do Backend

- Persistir produtores e produtos no banco de dados do Supabase (PostgreSQL).
- Expor a vitrine pública com filtros por tipo e categoria.
- Expor o perfil público de cada produtor autorizado.
- Receber o autocadastro de produtores e permitir que o administrador aprove ou rejeite cada solicitação.
- Autenticar produtores via Supabase Auth e proteger as rotas de gestão.
- Receber, validar e armazenar imagens (foto do produto e foto do produtor) no Supabase Storage.
- Montar os pedidos agrupados por produtor e gerar os links do WhatsApp, recalculando preços a partir do banco de dados.

### 1.2. Responsabilidades do Frontend

- Manter o carrinho (`ItemCarrinho[]`) no cliente (ex.: `localStorage`). O backend não guarda carrinhos nem pedidos.
- Formatar visualmente preços e exibir os cards.
- Guardar os tokens de sessão e enviá-los no cabeçalho `Authorization`.

### 1.3. Arquitetura

```
[Frontend] ──HTTPS──> [Backend Express] ──supabase-js──> [Supabase]
                                                          ├── PostgreSQL (dados)
                                                          ├── Auth (contas e sessões)
                                                          └── Storage (imagens)
```

O frontend **não acessa o banco de dados do Supabase diretamente**. Toda leitura e escrita de dados passa pelo backend, que aplica as validações e regras de negócio. O frontend só carrega as imagens pelas URLs públicas do Storage.

#### Organização do código

Uma requisição percorre:

```
routes.ts → middlewares → service → Supabase
```

Não há camada de model: os services acessam o banco diretamente.

| Pasta / arquivo    | Responsabilidade                                                                                                                                         |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/routes.ts`    | **Único arquivo de rotas**: liga cada método + caminho aos middlewares (autenticação, upload) e à função do service                                      |
| `src/services/`    | Recebem a requisição, validam com Zod, consultam o banco, aplicam as regras de negócio (Supabase Auth, Storage, cálculo do pedido) e respondem           |
| `src/dto/`         | Tipos de dados e esquemas Zod (ver nomenclatura abaixo)                                                                                                  |
| `src/middlewares/` | `autenticar`, `exigirAutorizado`, `exigirAdmin`, upload e tratamento de erros (`tratamentoErros.ts`)                                                     |
| `src/config/`      | Variáveis de ambiente validadas e clientes do Supabase                                                                                                   |
| `src/utils/`       | Erros no formato do RNF01 e a função `validar`                                                                                                           |
| `db/`              | SQL do banco: `esquema_inicial.sql` (tabelas) e `rls_politicas.sql` (RLS e buckets)                                                                      |
| `scripts/`         | `criar-admin.ts`, que cria o primeiro administrador                                                                                                      |

Cada tabela tem um service dono das suas consultas e da conversão da linha do banco para o DTO de resposta:

| Service                   | Responsabilidade                                                                                           |
| ------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `produtorService.ts`      | Consultas à tabela `produtores`, conversão para os DTOs de produtor e rotas do perfil (RF10)               |
| `produtoService.ts`       | Consultas à tabela `produtos`, conversão para os DTOs de produto e rotas dos próprios produtos (RF11–RF12) |
| `vitrineService.ts`       | Vitrine pública (RF01–RF05), usando as consultas dos dois services acima                                   |
| `authService.ts`          | Cadastro, login, renovação e logout (RF06–RF09)                                                            |
| `adminService.ts`         | Solicitações e produtores (RF13)                                                                           |
| `pedidoService.ts`        | Pedido via WhatsApp (RF14), com a consulta dos produtos do pedido                                          |
| `calculoPedidoService.ts` | Regras puras do pedido (RN08), sem banco, cobertas pelos testes de unidade                                 |
| `imagemService.ts`        | Validação, reprocessamento e envio/remoção de imagens no Storage                                           |
| `saudeService.ts`         | `GET /saude`                                                                                               |

Arquivos em camelCase (`produtoService.ts`, `produtoDto.ts`). Nomenclatura dos DTOs:

| Sufixo           | Significado                                         | Exemplos                                                        |
| ---------------- | --------------------------------------------------- | --------------------------------------------------------------- |
| `DbDto`          | Linha de uma tabela do banco (snake_case)           | `ProdutorDbDto`, `ProdutoDbDto`                                 |
| `RequestDto`     | Dados que chegam na requisição (gerados pelo Zod)   | `CadastroRequestDto`, `CriarProdutoRequestDto`                  |
| `ResponseDto`    | Dados que a API devolve (camelCase)                 | `ProdutorResponseDto`, `ProdutoPublicoResponseDto`              |

---

## 2. Stack Técnica

| Item                | Escolha                                                                     |
| ------------------- | --------------------------------------------------------------------------- |
| Runtime             | Node.js 20 LTS ou superior                                                  |
| Linguagem           | TypeScript (modo `strict`)                                                  |
| Framework HTTP      | Express.js                                                                  |
| Validação           | Zod (schemas derivados dos tipos)                                           |
| Banco de dados      | Supabase PostgreSQL, acessado com `@supabase/supabase-js`                   |
| Scripts SQL         | `db/esquema_inicial.sql` e `db/rls_politicas.sql`, versionados no repositório |
| Autenticação        | Supabase Auth (e-mail e senha), tokens JWT enviados como Bearer             |
| Armazenamento       | Supabase Storage (buckets `produtos` e `produtores`)                        |
| Upload de arquivos  | Multer com `memoryStorage` (o arquivo vai da memória direto para o Storage) |
| Verificação de tipo | `file-type` (checa os bytes do arquivo, não só a extensão)                  |
| Segurança           | helmet, cors                                                                |
| Testes              | Vitest (testes de unidade: validações e cálculo do pedido)                  |

---

## 3. Modelo de Dados

**Convenção de nomes:** no banco de dados, tabelas e colunas usam `snake_case` (padrão do PostgreSQL e do Supabase). Na API (JSON e tipos TypeScript), os campos usam `camelCase`. A conversão é feita na camada de repositório do backend.

### 3.1. Tipos Enumerados

```ts
type CategoriaProduto =
  | "Verdura"
  | "Fruta"
  | "Doces"
  | "Hortaliças"
  | "Polpas"
  | "Cereais";

type TipoProduto =
  | "Milho"
  | "Maracujá"
  | "Quiabo"
  | "Feijão"
  | "Cheiro-verde"
  | "Farinha"
  | "Polpa de fruta"
  | "Banana"
  | "Macaxeira"
  | "Pimenta";

type UnidadeProduto = "KG" | "UN";

type SituacaoProduto = "Ativo" | "Inativo";
```

No banco de dados, os quatro são colunas `text` comuns; os valores permitidos são garantidos pela validação do backend (Zod).

Cada `TipoProduto` está ligado a uma `CategoriaProduto` (`CATEGORIA_POR_TIPO` em `src/dto/produtoDto.ts`). **A categoria nunca é enviada pelo frontend**: o backend a define a partir do tipo (RN12).

| Tipo           | Categoria  |
| -------------- | ---------- |
| Milho          | Cereais    |
| Maracujá       | Fruta      |
| Quiabo         | Hortaliças |
| Feijão         | Cereais    |
| Cheiro-verde   | Verdura    |
| Farinha        | Cereais    |
| Polpa de fruta | Polpas     |
| Banana         | Fruta      |
| Macaxeira      | Hortaliças |
| Pimenta        | Hortaliças |

Nenhum tipo está ligado a `Doces` hoje; a categoria continua na lista por causa dos produtos já cadastrados antes desta regra.

### 3.2. Produtor

Tabela `produtores`. Cada linha corresponde a um usuário do Supabase Auth (`auth.users`) com o mesmo `id`. **A senha não fica nesta tabela**: ela é guardada e protegida pelo Supabase Auth.

| Campo (API)    | Coluna (BD)     | Tipo          | Obrigatório | Regras                                                                                  |
| -------------- | --------------- | ------------- | ----------- | --------------------------------------------------------------------------------------- |
| `id`           | `id`            | string (UUID) | Sim         | Igual ao `id` do usuário em `auth.users`; gerado pelo Supabase Auth                     |
| `nome`         | `nome`          | string        | Sim         | 2 a 100 caracteres, sem espaços nas pontas                                              |
| `email`        | `email`         | string        | Sim         | E-mail válido, único, armazenado em minúsculas; usado no login                          |
| `telefone`     | `telefone`      | string        | Sim         | Somente dígitos, DDD + número, 10 ou 11 dígitos (ex.: `89999123456`) — RN09             |
| `bio`          | `bio`           | string        | Não         | Até 500 caracteres. Opcional no cadastro; pode ser adicionada depois da autorização     |
| `fotoUrl`      | `foto_path`     | string (URL)  | Sim         | Foto opcional para o produtor: no cadastro recebe a **foto padrão** e só pode ser trocada depois da autorização. A API sempre devolve uma URL (sem foto própria, a da foto padrão). O BD guarda o caminho no Storage |
| `admin`        | `admin`         | boolean       | Sim         | Padrão `false`. **Nunca pode ser alterado pela API** (RN01)                             |
| `autorizado`   | `autorizado`    | boolean       | Sim         | Padrão `false`. Só o administrador altera para `true` (RN01)                            |
| `criadoEm`     | `criado_em`     | string (ISO)  | Sim         | Gerado pelo banco                                                                       |

### 3.3. Produto

Tabela `produtos`.

| Campo (API)    | Coluna (BD)     | Tipo             | Obrigatório | Regras                                                                                            |
| -------------- | --------------- | ---------------- | ----------- | ------------------------------------------------------------------------------------------------- |
| `id`           | `id`            | string (UUID)    | Sim         | Gerado pelo banco (`gen_random_uuid()`)                                                           |
| `produtorId`   | `produtor_id`   | string (UUID)    | Sim         | **Sempre definido pelo token**, nunca aceito do corpo da requisição (RN04)                        |
| `nome`         | `nome`          | string           | Sim         | 2 a 100 caracteres                                                                                |
| `tipo`         | `tipo`          | TipoProduto      | Sim         | Um dos dez valores pré-definidos (seção 3.1). Aceito sem diferenciar maiúsculas, acentos nem hífen e gravado com o nome oficial (ex.: `maracuja` → `Maracujá`) |
| `categoria`    | `categoria`     | CategoriaProduto | Sim         | **Definida pelo backend a partir do `tipo`** (seção 3.1); se enviada no corpo, é ignorada         |
| `preco`        | `preco`         | number           | Sim         | Maior que zero, no máximo 2 casas decimais, até 99.999.999,99 (`NUMERIC(10,2)`)                   |
| `unidade`      | `unidade`       | UnidadeProduto   | Sim         | `KG` ou `UN`                                                                                      |
| `descricao`    | `descricao`     | string           | Não         | Até 500 caracteres                                                                                |
| `imagemUrl`    | `imagem_path`   | string (URL)     | Sim         | Obtida via upload. O BD guarda o caminho no Storage; a API devolve a URL pública                  |
| `situacao`     | `situacao`      | SituacaoProduto  | Sim         | Padrão `Ativo` na criação                                                                         |
| `criadoEm`     | `criado_em`     | string (ISO)     | Sim         | Gerado pelo banco                                                                                 |

### 3.4. ItemCarrinho

```ts
interface ItemCarrinho {
  produto: ProdutoPublicoResponseDto;
  quantidade: number;
}
```

Existe apenas no frontend. Ao enviar o pedido para a API, o frontend envia somente `produtoId` e `quantidade` (RF14), e o backend busca os dados atuais do produto.

### 3.5. DTOs de Resposta

Os tipos ficam em `src/dto/` (nomenclatura na seção 1.3). Para não expor dados sensíveis, a API nunca devolve o produtor completo em rotas públicas:

```ts
// Perfil do produtor autenticado (inclui e-mail, admin e autorizado)
type ProdutorResponseDto = Produtor;

// Perfil público (página do produtor)
type ProdutorPublicoResponseDto = Pick<
  Produtor,
  "id" | "nome" | "telefone" | "bio" | "fotoUrl"
>;

// Resumo do produtor dentro do card do produto
type ProdutorResumoResponseDto = Pick<Produtor, "id" | "nome" | "fotoUrl">;

// Produto na vitrine pública
type ProdutoPublicoResponseDto = ProdutoResponseDto & { produtor: ProdutorResumoResponseDto };

// Solicitação de cadastro vista pelo administrador
type SolicitacaoResponseDto = Pick<
  Produtor,
  "id" | "nome" | "email" | "telefone" | "bio" | "fotoUrl" | "criadoEm"
>;

// Resposta de listagem (sem paginação: o volume de dados é pequeno)
interface RespostaLista<T> {
  dados: T[];
}
```

---

## 4. Perfis de Usuário

### 4.1. Cliente / Consumidor

- **Acesso:** Público, sem cadastro nem login.
- **Ações:** Visualizar produtos ativos de produtores autorizados, filtrar por tipo e categoria, acessar a página do produtor, montar o carrinho, informar o nome e gerar os pedidos via WhatsApp.

### 4.2. Produtor Rural

- **Acesso:** Privado, autenticado por e-mail e senha.
- **Antes da autorização** (`autorizado = false`): pode entrar no sistema e ver o próprio perfil e a situação da solicitação. Todas as demais ações retornam `403`.
- **Depois da autorização** (`autorizado = true`): gerencia o perfil (nome, telefone/WhatsApp, bio, foto e senha) e cadastra, edita, ativa/inativa e remove os próprios produtos.

### 4.3. Produtor Administrador

- **Acesso:** Privado, autenticado por e-mail e senha. É um produtor com `admin = true` (e sempre `autorizado = true`).
- **Ações:** Tudo o que um produtor autorizado faz, mais: listar as solicitações de cadastro pendentes, aprovar (define `autorizado = true`) ou rejeitar (exclui o produtor do banco de dados e do Supabase Auth) e também apagar produtores.
- **Criação:** O primeiro administrador é criado pelo script `npm run criar-admin` (`scripts/criar-admin.ts`), executado pela equipe técnica.

---

## 5. Requisitos Funcionais e Endpoints

Todas as rotas usam o prefixo **`/api`**. Nas tabelas abaixo, o prefixo é omitido para facilitar a leitura.

### 5.1. Vitrine Pública

**RF01 — Listagem de categorias**

`GET /api/categorias`

Retorna a lista fixa de valores de `CategoriaProduto`.

```json
{ "dados": ["Verdura", "Fruta", "Doces", "Hortaliças", "Polpas", "Cereais"] }
```

`GET /api/tipos`

Retorna a lista fixa de valores de `TipoProduto` (tipos de produto vendidos), no mesmo formato.

```json
{ "dados": ["Milho", "Maracujá", "Quiabo", "Feijão", "Cheiro-verde", "Farinha", "Polpa de fruta", "Banana", "Macaxeira", "Pimenta"] }
```

**RF02 — Listagem da vitrine**

`GET /api/produtos`

Retorna somente produtos com `situacao = "Ativo"` cujo produtor tenha `autorizado = true`.

Parâmetros de consulta (todos opcionais):

| Parâmetro    | Tipo             | Descrição                                                                 |
| ------------ | ---------------- | ------------------------------------------------------------------------- |
| `tipo`       | TipoProduto      | Filtra pelo tipo do produto (não pelo nome); aceita sem diferenciar maiúsculas, acentos nem hífen. Tipo fora da lista → `400` |
| `categoria`  | CategoriaProduto | Filtra por categoria                                                      |
| `produtorId` | string (UUID)    | Filtra por produtor                                                       |

Resposta `200`

```json
{
  "dados": [
    {
      "id": "b1f2...",
      "produtorId": "a9c3...",
      "nome": "Banana Prata",
      "tipo": "Banana",
      "categoria": "Fruta",
      "preco": 5.0,
      "unidade": "KG",
      "descricao": "Colhida na semana",
      "imagemUrl": "https://<projeto>.supabase.co/storage/object/public/produtos/a9c3.../7e1d....webp",
      "situacao": "Ativo",
      "criadoEm": "2026-11-01T12:00:00Z",
      "produtor": {
        "id": "a9c3...",
        "nome": "Maria da Silva",
        "fotoUrl": "https://..."
      }
    }
  ]
}
```

Ordenação padrão: `nome` em ordem alfabética.

**RF03 — Detalhe do produto**

`GET /api/produtos/:id`

Retorna um `ProdutoPublicoResponseDto`. Produto inexistente, inativo ou de produtor não autorizado retorna `404`.

**RF04 — Página do produtor**

`GET /api/produtores/:id`

Retorna o `ProdutorPublicoResponseDto` (nome, telefone, bio e foto), sem e-mail, `admin` nem `autorizado`. Produtor inexistente ou não autorizado retorna `404`.

**RF05 — Produtos do produtor**

`GET /api/produtores/:id/produtos`

Retorna somente os produtos ativos daquele produtor, com os mesmos filtros (exceto `produtorId`) e formato de RF02. Produtor inexistente ou não autorizado retorna `404`.

### 5.2. Cadastro e Autenticação

**RF06 — Autocadastro de produtor**

`POST /api/auth/cadastro`

Cadastro **simplificado**: só `nome`, `email`, `senha` e `telefone` são obrigatórios. A `bio` é opcional e **não se envia foto** (o corpo é JSON). Depois de autorizado, o produtor pode adicionar a foto e a bio pelo perfil (RF10), se quiser.

```json
{
  "nome": "Maria da Silva",
  "email": "maria@exemplo.org",
  "senha": "********",
  "telefone": "(89) 99912-3456"
}
```

Com bio (opcional): acrescente `"bio": "Produzo frutas e doces caseiros."`.

O backend:

1. Valida o corpo com Zod (regras das seções 3.2 e RN10). O telefone é normalizado antes da validação (RN09) e o e-mail é convertido para minúsculas.
2. Cria o usuário no Supabase Auth com `auth.admin.createUser` (seção 8.4).
3. Insere a linha em `produtores` com `admin = false`, `autorizado = false` e a foto padrão. Se essa inserção falhar, o usuário criado no passo 2 é excluído, para não deixar contas sem perfil.

Resposta `201`, sempre com a mesma mensagem, inclusive quando o e-mail já existe (para não revelar quais e-mails estão cadastrados):

```json
{
  "mensagem": "Solicitação de cadastro recebida. Aguarde a aprovação da associação."
}
```

Campos `admin`, `autorizado`, `id` e de foto enviados no corpo são ignorados.

**RF07 — Login**

`POST /api/auth/login`

```json
{ "email": "maria@exemplo.org", "senha": "********" }
```

Resposta `200`:

```json
{
  "tokenAcesso": "eyJhbGciOi...",
  "tokenRenovacao": .Mr5...",
  "expiraEm": 3600,
  "produtor": {
    /* ProdutorResponseDto, incluindo admin e autorizado */
  }
}
```

Credenciais inválidas retornam `401` com mensagem genérica (sem indicar se o e-mail existe). O login é permitido para produtores ainda não autorizados, para que o frontend mostre a tela "Aguardando aprovação"; o campo `autorizado` da resposta indica isso.

O `tokenAcesso` é enviado nas demais rotas restritas no cabeçalho `Authorization: Bearer <tokenAcesso>`.

**RF08 — Renovação da sessão**

`POST /api/auth/renovar`

```json
{ "tokenRenovacao": .Mr5..." }
```

Retorna um novo par de tokens, no mesmo formato de RF07 (sem o objeto `produtor`). Token de renovação inválido ou já usado retorna `401`.

**RF09 — Logout**

`POST /api/auth/logout` (requer token)

Encerra a sessão no Supabase Auth, invalidando o token de renovação. Retorna `204`.

### 5.3. Área do Produtor (Autenticada)

Todas as rotas abaixo exigem token válido. O `produtorId` é sempre extraído do token (RN04). Exceto onde indicado, exigem também `autorizado = true`; caso contrário, retornam `403 PRODUTOR_NAO_AUTORIZADO`.

**RF10 — Perfil do produtor**

| Método   | Rota                | Exige autorização | Descrição                                                                |
| -------- | ------------------- | ----------------- | ------------------------------------------------------------------------ |
| `GET`    | `/meu-perfil`       | Não               | Retorna o `ProdutorResponseDto` (inclui `autorizado` e `admin`)               |
| `PATCH`  | `/meu-perfil`       | Sim               | Atualiza `nome`, `telefone`e `bio`                                       |
| `PUT`    | `/meu-perfil/foto`  | Sim               | Envia a foto (`multipart/form-data`, campo `foto`); substitui a anterior |
| `DELETE` | `/meu-perfil/foto`  | Sim               | Remove a foto própria e volta à foto padrão (`204`; se já estiver na padrão, também `204`) |
| `PATCH`  | `/meu-perfil/senha` | Sim               | `{ "senhaAtual": "...", "novaSenha": "..." }`                            |

Regras:

- `id`, `email`, `admin` e `autorizado` não podem ser alterados por essas rotas; se enviados, são ignorados.
- Foto e bio são **opcionais** e só podem ser adicionadas depois da autorização. Sem foto própria, o perfil usa a foto padrão (`DELETE /meu-perfil/foto` remove a foto e volta a ela; a foto padrão nunca é apagada do Storage); enviar `"bio": ""` ou `null` remove a bio.
- O telefone é normalizado (remoção de espaços, parênteses e traços) antes de validar (RN09).
- Na troca de senha, o backend confirma a `senhaAtual` com o Supabase Auth antes de aplicar a `novaSenha`. Senha atual errada retorna `401`. A nova senha segue a RN10.
- Respostas de sucesso: `200` com o `ProdutorResponseDto` atualizado (`DELETE` e troca de senha retornam `204`).

**RF11 — Gestão de produtos (CRUD)**

| Método   | Rota                          | Descrição                                                                                                           |
| -------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/meus-produtos`              | Lista todos os produtos do produtor, ativos e inativos. Aceita `situacao`, `tipo`, `categoria`                  |
| `GET`    | `/meus-produtos/:id`          | Detalhe de um produto próprio                                                                                       |
| `POST`   | `/meus-produtos`              | Cria produto (`multipart/form-data` com campo `imagem`)                                                             |
| `PATCH`  | `/meus-produtos/:id`          | Edição parcial; a imagem é opcional (se enviada, substitui a anterior)                                              |
| `PATCH`  | `/meus-produtos/:id/situacao` | `{ "situacao": "Ativo" \| "Inativo" }`                                                                              |
| `DELETE` | `/meus-produtos/:id`          | Remove o produto e a imagem associada                                                                               |

Campos aceitos no cadastro: `nome`, `tipo`, `preco`, `unidade`, `descricao`, `situacao` e o arquivo `imagem`. Campos como `id`, `produtorId` e `categoria` enviados no corpo são ignorados: a `categoria` é definida pelo backend a partir do `tipo` (RN12), inclusive na edição quando o `tipo` muda. Em `multipart/form-data`, `preco` chega como texto e é convertido para número antes da validação (aceitando `5.50` e `5,50`).

Respostas: criação retorna `201` com o `Produto`; edição retorna `200` com o `Produto`; remoção retorna `204`.

**RF12 — Ativação e inativação**

O produtor alterna a `situacao` entre `Ativo` e `Inativo`. Produtos inativos desaparecem imediatamente da vitrine e da página pública do produtor, mas continuam no painel.

### 5.4. Administração de Cadastros

Todas as rotas abaixo exigem token de um produtor com `admin = true`. Qualquer outro produtor recebe `403 ACESSO_NEGADO`.

**RF13 — Solicitações de cadastro**

| Método   | Rota                              | Descrição                                                                                                |
| -------- | --------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `GET`    | `/admin/solicitacoes`             | Lista produtores com `autorizado = false`, do mais antigo para o mais recente                         |
| `PATCH`  | `/admin/solicitacoes/:id/aprovar` | Define `autorizado = true`. Retorna `200` com a `SolicitacaoResponseDto` aprovada                           |
| `DELETE` | `/admin/solicitacoes/:id`         | Rejeita: exclui o produtor do banco, do Supabase Auth e apaga suas imagens do Storage. Retorna `204`     |

Regras:

- As duas ações só valem para produtores com `autorizado = false`. Se o `id` não existir ou o produtor já estiver autorizado, retorna `404`.
- A rejeição exclui o usuário com `auth.admin.deleteUser`; a linha em `produtores` é removida em cascata (`ON DELETE CASCADE`, seção 8.3). Em seguida, os arquivos da pasta do produtor nos buckets são apagados.
- O administrador não pode rejeitar a si mesmo.

**RF15 — Gestão de produtores**

| Método   | Rota                    | Descrição                                                                                                       |
| -------- | ----------------------- | --------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/admin/produtores`     | Lista todos os produtores (`ProdutorResponseDto`), em ordem alfabética                                               |
| `DELETE` | `/admin/produtores/:id` | Apaga um produtor (autorizado ou não): exclui do Supabase Auth, do banco (em cascata) e do Storage. Retorna `204` |

Regras: o administrador não pode apagar a si mesmo nem outro administrador (`403 ACESSO_NEGADO`); `id` inexistente retorna `404`.

### 5.5. Pedidos via WhatsApp

**RF14 — Agrupamento e geração dos links**

`POST /api/pedidos/whatsapp`

O frontend envia o conteúdo do carrinho e o nome do cliente:

```json
{
  "nomeCliente": "João Pereira",
  "itens": [
    { "produtoId": "b1f...", "quantidade": 2.5 },
    { "produtoId": "c7d...", "quantidade": 3 }
  ]
}
```

Limites da requisição: de 1 a 100 itens.

O backend:

1. Valida `nomeCliente` (obrigatório, 2 a 80 caracteres, sem espaços nas pontas) — RN07.
2. Soma itens repetidos do mesmo produto (RN08).
3. Busca todos os produtos em uma única consulta, usando **o preço atual do banco** e não um valor enviado pelo cliente.
4. Separa os itens indisponíveis em `itensIndisponiveis`, sem bloquear os demais. São indisponíveis: produto inexistente, inativo, de produtor não autorizado ou com quantidade inválida para a unidade (RN08).
5. Agrupa os itens válidos por `produtorId`, formando um pedido por produtor.
6. Calcula o subtotal de cada item (`preco × quantidade`, arredondado em 2 casas) e o total de cada pedido. Os cálculos são feitos em centavos (inteiros) para evitar erros de arredondamento.
7. Monta a mensagem e a URL do WhatsApp de cada produtor.

Resposta `200`:

```json
{
  "pedidos": [
    {
      "produtor": { "id": "a9c3...", "nome": "Maria da Silva" },
      "itens": [
        {
          "produtoId": "b1f...",
          "nome": "Banana",
          "tipo": "Banana Prata",
          "unidade": "KG",
          "preco": 5.0,
          "quantidade": 2.5,
          "subtotal": 12.5
        }
      ],
      "total": 12.5,
      "mensagem": "Olá, Maria da Silva! ...",
      "urlWhatsapp": "https://api.whatsapp.com/send?phone=5589999123456&text=Ol%C3%A1!..."
    }
  ],
  "itensIndisponiveis": [
    { "produtoId": "c7d...", "quantidade": 3, "motivo": "INATIVO" }
  ]
}
```

Valores possíveis de `motivo`: `INEXISTENTE`, `INATIVO`, `QUANTIDADE_INVALIDA`. (Produto de produtor não autorizado é informado como `INEXISTENTE`, para não revelar a situação do produtor.)

Se nenhum item for válido, retorna `422 NENHUM_ITEM_VALIDO`, com `itensIndisponiveis` em `detalhes`. O backend não grava o pedido (RN06).

**Formato da mensagem:**

```
Olá! Tudo bem? 😊

Gostaria de fazer um pedido:

*Nome:* João Pereira

━━━━━━━━━━━━━━
*RESUMO DO PEDIDO*

2,5 kg Banana ................. R$ 12,50
3x Doce de Buriti ............. R$ 24,00

━━━━━━━━━━━━━━
*TOTAL: R$ 36,50*

Como podemos combinar a entrega ou retirada e o pagamento?

Obrigada pela atenção! 💚
```

Cada linha do resumo traz a quantidade (`Nx` para UN, `N kg` para KG), o nome e o subtotal, separados por pontos até completar 30 caracteres (no mínimo 3 pontos). O frontend envia um pedido por vez, só com os itens de um produtor, e apenas abre o `urlWhatsapp` devolvido.

Valores em formato brasileiro (`R$ 1.234,56`, via `Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })`), quantidades com vírgula decimal e sem zeros à direita. A URL usa `https://api.whatsapp.com/send?phone=55{telefone}&text={mensagem codificada com encodeURIComponent}`. Não use `wa.me`: o redirecionamento dele corrompe emojis da mensagem.

---

## 6. Regras de Negócio

- **RN01 — Cadastro e autorização de produtores:** Os produtores da associação se autocadastram (RF06). Todo novo cadastro nasce com `autorizado = false` e `admin = false`. Enquanto não for autorizado, o produtor pode apenas entrar no sistema e consultar o próprio perfil; não pode cadastrar produtos, editar o perfil nem aparecer na vitrine. O produtor administrador (`admin = true`) vê as solicitações pendentes e decide: se aprovar, `autorizado` passa a `true`; se rejeitar, o cadastro é **excluído automaticamente** do banco de dados, do Supabase Auth e do Storage. Os campos `admin` e `autorizado` nunca são aceitos do corpo de nenhuma requisição; `autorizado` só muda pela rota de aprovação e `admin` só pelo script `criar-admin` ou diretamente no banco pela equipe técnica.
- **RN02 — Visibilidade pública:** Só aparecem publicamente (vitrine, página do produtor, pedidos) produtos com `situacao = "Ativo"` de produtores com `autorizado = true`.
- **RN03 — Cadastro de produto:** Imagem (upload), nome, tipo, preço positivo e unidade são obrigatórios (a categoria vem do tipo, RN12); descrição é opcional; situação padrão `Ativo`. Validações conforme a seção 3.3.
- **RN04 — Isolamento de dados:** O produtor só lê, edita, inativa ou remove os próprios produtos. O filtro por `produtorId` vem do token em todas as consultas. Tentativa de acessar um produto de outro produtor retorna `404` (e não `403`), para não revelar que o recurso existe.
- **RN05 — Unicidade do e-mail:** Não podem existir dois produtores com o mesmo e-mail (comparação em minúsculas). A tentativa de recadastro não revela que o e-mail já existe (RF06).
- **RN06 — Sem transação financeira nem estoque:** O sistema não controla estoque, não cobra e não guarda pedidos. Todo o acerto ocorre no WhatsApp.
- **RN07 — Identificação do cliente:** O nome do cliente é obrigatório para gerar qualquer pedido.
- **RN08 — Quantidades:** Para `UN`, a quantidade é um inteiro de 1 a 999. Para `KG`, um número maior que zero, até 999, com no máximo 3 casas decimais (ex.: `0,5`). Itens repetidos do mesmo produto na requisição são somados antes da validação.
- **RN09 — Telefone:** Armazenado só com dígitos, DDD + número (10 ou 11 dígitos), sem o código do país; o `55` é acrescentado apenas na geração do link do WhatsApp.
- **RN10 — Senhas:** Mínimo de 8 caracteres, máximo de 72. São armazenadas e verificadas exclusivamente pelo Supabase Auth (que usa bcrypt). Nenhuma senha ou hash passa pelos logs ou sai da API.
- **RN11 — Imagens:** Aceitos JPEG, PNG e WebP, até `UPLOAD_MAX_MB`. O tipo é confirmado pelos bytes do arquivo, não pela extensão nem pelo `Content-Type` informado. O arquivo é renomeado com UUID; o nome original é descartado. Ao substituir uma imagem ou remover um produto, a imagem anterior é apagada do Storage. A imagem padrão do produtor nunca é apagada.
- **RN12 — Tipo e categoria do produto:** O `tipo` é um dos valores fixos de `TipoProduto` (listados em `GET /tipos`). A `categoria` não é informada pelo frontend: o backend a define pela tabela tipo → categoria da seção 3.1, ao criar o produto e ao trocar o tipo na edição. Produtos gravados antes desta regra mantêm o tipo e a categoria que já tinham no banco; eles não aparecem no filtro por `tipo` e, se o tipo for alterado, passam a seguir a regra.

---

## 7. Requisitos Não Funcionais

**RNF01 — Padrão de erros:** Todas as respostas de erro seguem o formato:

```json
{
  "erro": {
    "codigo": "ERRO_VALIDACAO",
    "mensagem": "Dados inválidos",
    "detalhes": [{ "campo": "preco", "mensagem": "Deve ser maior que zero" }]
  }
}
```

| Status | Código                    | Situação                                                          |
| ------ | ------------------------- | ----------------------------------------------------------------- |
| 400    | `ERRO_VALIDACAO`          | Corpo, query ou parâmetros inválidos                              |
| 401    | `NAO_AUTENTICADO`         | Token ausente/inválido/expirado ou login incorreto                |
| 403    | `PRODUTOR_NAO_AUTORIZADO` | Produtor ainda não aprovado pelo administrador                    |
| 403    | `ACESSO_NEGADO`           | Rota de administrador acessada por produtor comum                 |
| 404    | `NAO_ENCONTRADO`          | Recurso inexistente, inativo, não autorizado ou de outro produtor |
| 413    | `ARQUIVO_MUITO_GRANDE`    | Imagem acima do limite                                            |
| 415    | `MIDIA_NAO_SUPORTADA`     | Formato de imagem não aceito                                      |
| 422    | `NENHUM_ITEM_VALIDO`      | Pedido sem nenhum item disponível                                 |
| 500    | `ERRO_INTERNO`            | Erro inesperado (sem detalhes internos)                           |
| 503    | `SERVICO_INDISPONIVEL`    | Supabase fora do ar ou sem resposta                               |

Erros vindos do Supabase nunca são repassados ao cliente como estão: o backend os converte para um dos códigos acima e mostra o detalhe apenas no console do servidor (`console.error`).

**RNF02 — Segurança da API:**

- `helmet` habilitado.
- CORS restrito à(s) origem(ns) em `CORS_ORIGIN`.
- Sem limite de requisições por IP (rate limit): o projeto é pequeno e tem pouco tráfego.
- Corpo JSON limitado a 100 KB; uploads limitados a `UPLOAD_MAX_MB`.
- Sem logger nem log de acesso: o servidor só escreve no console a mensagem de inicialização e os erros inesperados/do Supabase, nunca senhas, tokens, chaves do Supabase ou o cabeçalho `Authorization`.
- Todos os IDs de rota validados como UUID antes de consultar o banco.

**RNF03 — Desempenho:**

- Listagens sem paginação: retornam todos os registros em `{ "dados": [...] }`, pois o projeto tem pouco volume de dados.
- Sem índices extras no banco (além das chaves primárias e do `unique` do e-mail): o volume de dados é pequeno.
- O filtro por `tipo` é feito no próprio `select` (igualdade com o nome oficial do tipo, já normalizado pelo backend).
- Consultas da vitrine feitas com um único `select` com junção do produtor, sem consultas por item (N+1).

**RNF04 — Confiabilidade:**

- Operações que tocam banco e Storage (criar/substituir/remover imagem) seguem a ordem: enviar o novo arquivo → gravar no banco → apagar o arquivo antigo. Se a gravação no banco falhar, o arquivo novo é apagado. Falha ao apagar o arquivo antigo é mostrada no console, mas não desfaz a operação.
- Rota `GET /api/saude` retorna `200` quando a API e o Supabase respondem, para monitoramento.

**RNF05 — Configuração:** Toda configuração vem de variáveis de ambiente, validadas com Zod na inicialização; se alguma obrigatória faltar, a aplicação não sobe.

| Variável                   | Obrigatória | Descrição                                                                                 |
| -------------------------- | ----------- | ----------------------------------------------------------------------------------------- |
| `PORT`                     | Não         | Porta HTTP, padrão `3000`                                                                 |
| `NODE_ENV`                 | Sim         | `development`, `test` ou `production`                                                     |
| `CORS_ORIGIN`              | Sim         | Origem(ns) permitidas, separadas por vírgula                                              |
| `SUPABASE_URL`             | Sim         | URL do projeto (`https://<projeto>.supabase.co`)                                          |
| `SUPABASE_PUBLISHABLE_KEY` | Sim         | Chave pública (`sb_publishable_...` ou a antiga `anon`). Usada só no login e na renovação |
| `SUPABASE_SECRET_KEY`      | Sim         | Chave secreta (`sb_secret_...` ou a antiga `service_role`). **Só no backend**             |
| `UPLOAD_MAX_MB`            | Não         | Tamanho máximo de imagem, padrão `5`                                                      |
| `FOTO_PADRAO_PATH`         | Sim         | Caminho da foto padrão no bucket `produtores`                                             |

**RNF06 — Testes:**

- Testes de unidade com Vitest (`npm test`), sem depender do Supabase: validações dos esquemas Zod (cadastro simplificado, preço, telefone, filtros) e regras do pedido (RN08: quantidades, soma de itens repetidos, cálculo em centavos e mensagem do WhatsApp).
- Os fluxos que dependem do Supabase (isolamento entre produtores, bloqueio de não autorizado, rotas de administrador, imagens) são conferidos manualmente com a coleção do Postman (`postman/`).

---

## 8. Supabase: Configuração Segura e Confiável

### 8.1. Projetos e ambientes

- Use **projetos Supabase separados** para desenvolvimento/homologação e produção. Nunca aponte o ambiente local para o banco de produção.
- Toda alteração de esquema é registrada nos arquivos SQL de `db/`, versionados no Git, e aplicada pelo SQL Editor do painel em cada projeto (primeiro no de desenvolvimento). Não altere tabelas pela interface visual do painel em produção.
- Depois de criar as tabelas e os buckets, envie a foto padrão ao bucket `produtores` no caminho de `FOTO_PADRAO_PATH` (pelo painel, em Storage).
- Ative a autenticação em dois fatores (MFA) em todas as contas com acesso à organização no painel do Supabase e mantenha o mínimo de pessoas com papel de `Owner`.

### 8.2. Chaves de acesso

| Chave                                     | Onde pode ficar                   | Uso                                                               |
| ----------------------------------------- | --------------------------------- | ----------------------------------------------------------------- |
| Publishable (`sb_publishable_...`/`anon`) | Backend (e, se preciso, frontend) | Login e renovação de sessão. Sujeita à RLS, sem acesso às tabelas |
| Secret (`sb_secret_...`/`service_role`)   | **Somente no backend**            | Leitura/escrita no banco, Storage e `auth.admin`. Ignora a RLS    |

Regras:

- A chave secreta **nunca** vai para o frontend, para o repositório, para logs ou para mensagens de erro. Fica em variável de ambiente ou no gerenciador de segredos da hospedagem.
- Adicione `.env*` ao `.gitignore` e mantenha um `.env.example` sem valores reais.
- Crie dois clientes no backend, em um único módulo (`src/config/supabase.ts`):
  - `supabaseAdmin`: criado com a chave secreta e `auth: { persistSession: false, autoRefreshToken: false }`.
  - `supabasePublico`: criado com a chave publishable, usado apenas para `signInWithPassword` e `refreshSession`.
- Se a chave secreta vazar, gere uma nova no painel (Settings → API Keys), atualize o backend e revogue a antiga imediatamente.

### 8.3. Banco de dados (migração inicial)

O esquema é propositalmente enxuto: só as tabelas, sem extensões, tipos enumerados, índices extras, triggers ou funções. Validações, regras de negócio, busca e ordenação ficam a cargo do backend.

```sql
-- Produtores
create table public.produtores (
  id         uuid primary key references auth.users(id) on delete cascade,
  nome       text not null,
  email      text not null unique,
  telefone   text not null,
  bio        text,
  foto_path  text not null,
  admin      boolean not null default false,
  autorizado boolean not null default false,
  criado_em  timestamptz not null default now()
);

-- Produtos
create table public.produtos (
  id          uuid primary key default gen_random_uuid(),
  produtor_id uuid not null references public.produtores(id) on delete cascade,
  nome        text not null,
  tipo        text not null,
  categoria   text not null,
  preco       numeric(10,2) not null,
  unidade     text not null,
  descricao   text,
  imagem_path text not null,
  situacao    text not null default 'Ativo',
  criado_em   timestamptz not null default now()
);

-- RLS: ligada e sem políticas permissivas = ninguém acessa pela chave publishable.
-- Só o backend (chave secreta) lê e escreve.
alter table public.produtores enable row level security;
alter table public.produtos   enable row level security;

revoke all on public.produtores, public.produtos from anon, authenticated;
```

As políticas de RLS e a configuração dos buckets ficam em um segundo arquivo (`db/rls_politicas.sql`), executado depois do `db/esquema_inicial.sql`.

Pontos importantes:

- **RLS ligada em todas as tabelas, sempre.** Como o frontend não acessa o banco, nenhuma política permissiva é criada para `anon` ou `authenticated`: o acesso pela API REST pública do Supabase fica bloqueado. Toda nova tabela criada no futuro deve vir com `enable row level security` na mesma migração.
- As validações de formato e tamanho (seções 3.2 e 3.3) e os valores permitidos de tipo, unidade e situação (e a categoria derivada do tipo) são aplicados pelo backend com Zod antes de gravar. O banco garante apenas as chaves, o `unique` do e-mail e os campos obrigatórios.
- Rode o **Security Advisor** e o **Performance Advisor** do painel após cada migração e corrija os avisos antes de publicar.

### 8.4. Autenticação (Supabase Auth)

Configuração no painel (Authentication → Settings/Providers):

- **Desative "Allow new users to sign up".** O cadastro só acontece pelo backend (RF06), com `supabaseAdmin.auth.admin.createUser({ email, password, email_confirm: true })`. Isso impede que alguém crie contas direto na API do Supabase com a chave publishable, sem passar pelas validações.
- Provedor **Email** habilitado; demais provedores desabilitados.
- Senha mínima de 8 caracteres e, se disponível no plano, proteção contra senhas vazadas.
- Tempo de expiração do token de acesso: 1 hora (padrão). Ative a rotação de tokens de renovação com detecção de reuso.
- Use **chaves de assinatura JWT assimétricas** (JWT Signing Keys), para que o backend valide tokens pela chave pública, sem depender de um segredo compartilhado.
- Configure as URLs de redirecionamento permitidas (Site URL / Redirect URLs) apenas com os domínios do frontend.
- Configure um SMTP próprio antes de usar recuperação de senha em produção (o SMTP padrão do Supabase tem limites baixos e é só para testes).

Middleware de autenticação do backend (`autenticar`):

1. Lê o cabeçalho `Authorization: Bearer <token>`. Se faltar, `401`.
2. Valida o token: com `supabaseAdmin.auth.getClaims(token)` (validação local pela chave pública, com chaves assimétricas) ou `supabaseAdmin.auth.getUser(token)` (consulta o servidor do Supabase). **Nunca** use apenas `jwt.decode` sem verificar a assinatura.
3. O `getClaims` já confere a assinatura e a validade (`exp`); token inválido, expirado ou sem `sub` retorna `401`.
4. Carrega a linha de `produtores` pelo `sub` do token. Se não existir (ex.: rejeitado), `401`.
5. Anexa `req.produtor = { id, admin, autorizado }`.

Middlewares complementares: `exigirAutorizado` (retorna `403 PRODUTOR_NAO_AUTORIZADO`) e `exigirAdmin` (retorna `403 ACESSO_NEGADO`).

Os campos `admin` e `autorizado` são sempre lidos da tabela `produtores` a cada requisição, **nunca** de `user_metadata` do token (esse campo pode ser alterado pelo próprio usuário). Assim, aprovar ou rejeitar alguém tem efeito imediato.

### 8.5. Storage (imagens)

Buckets:

| Bucket       | Público | Conteúdo                     | Caminho dos arquivos                                                                                  |
| ------------ | ------- | ---------------------------- | ----------------------------------------------------------------------------------------------------- |
| `produtos`   | Sim     | Imagens dos produtos         | `{produtorId}/{uuid}.{jpg\|png\|webp}`                                                                |
| `produtores` | Sim     | Fotos dos produtores         | `{produtorId}/foto-{uuid}.{ext}`; foto padrão em `padrao/foto.webp`                                    |

- Os buckets são públicos **apenas para leitura** (as imagens já são exibidas na vitrine aberta). Escrita e exclusão só acontecem pelo backend com a chave secreta; não crie políticas de `insert`, `update` ou `delete` em `storage.objects` para `anon` ou `authenticated`.
- Configure em cada bucket: **limite de tamanho** igual a `UPLOAD_MAX_MB` e **tipos MIME permitidos** `image/jpeg`, `image/png`, `image/webp`. Isso é uma segunda barreira, além da validação do backend.
- Fluxo de upload no backend:
  1. Multer com `memoryStorage` e `limits: { fileSize: UPLOAD_MAX_MB * 1024 * 1024, files: 1 }`.
  2. Confirmar o tipo real com `file-type` sobre o buffer; rejeitar com `415` se não for JPEG, PNG ou WebP.
  3. Gerar o nome com `crypto.randomUUID()` e a extensão correspondente ao tipo detectado.
  4. Enviar com `supabaseAdmin.storage.from(bucket).upload(caminho, buffer, { contentType, upsert: false })`.
  5. Gravar apenas o **caminho** no banco; a URL pública é montada na resposta com `getPublicUrl(caminho)`.
- Opcional e recomendado: reprocessar a imagem (ex.: com `sharp`) para remover metadados EXIF (que podem conter localização) e padronizar o tamanho.
- Antes de apagar um arquivo, o backend confirma que o caminho começa com `{produtorId}/` do produtor autenticado.

### 8.7. Criação do primeiro administrador

Script `scripts/criar-admin.ts`, executado manualmente pela equipe técnica com as variáveis de produção:

1. Cria o usuário com `auth.admin.createUser({ email, password, email_confirm: true })`.
2. Insere em `produtores` com `admin = true` e `autorizado = true`.
3. Lê e-mail e senha de variáveis de ambiente ou de entrada interativa, nunca de argumentos de linha de comando (que ficam no histórico do terminal).

Para promover ou rebaixar administradores depois, a equipe técnica altera o campo `admin` diretamente no banco (SQL Editor do painel), registrando a mudança.

---

## 9. Mapeamento Telas × Endpoints

| Identificador | Tela                       | Acesso        | Endpoints utilizados (prefixo `/api`)                                                                                          |
| ------------- | -------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| **Tela 01**   | Vitrine Principal          | Público       | `GET /categorias`, `GET /tipos`, `GET /produtos`, `GET /produtos/:id`                                                          |
| **Tela 02**   | Página do Produtor         | Público       | `GET /produtores/:id`, `GET /produtores/:id/produtos`                                                                          |
| **Tela 03**   | Carrinho e Finalização     | Público       | `POST /pedidos/whatsapp` (carrinho mantido no frontend)                                                                        |
| **Tela 04**   | Login do Produtor          | Público       | `POST /auth/login`, `POST /auth/renovar`                                                                                       |
| **Tela 05**   | Cadastro de Produtor       | Público       | `POST /auth/cadastro`                                                                                                          |
| **Tela 06**   | Aguardando Aprovação       | Restrito      | `GET /meu-perfil`, `POST /auth/logout`                                                                                         |
| **Tela 07**   | Painel do Produtor         | Restrito      | `GET /meu-perfil`, `GET /meus-produtos`, `PATCH /meus-produtos/:id/situacao`, `DELETE /meus-produtos/:id`, `POST /auth/logout` |
| **Tela 08**   | Cadastro/Edição de Produto | Restrito      | `GET /tipos`, `GET /meus-produtos/:id`, `POST /meus-produtos`, `PATCH /meus-produtos/:id`                                      |
| **Tela 09**   | Perfil do Produtor         | Restrito      | `GET /meu-perfil`, `PATCH /meu-perfil`, `PUT`/`DELETE /meu-perfil/foto`, `PATCH /meu-perfil/senha`                                      |
| **Tela 10**   | Solicitações de Cadastro   | Administrador | `GET /admin/solicitacoes`, `PATCH /admin/solicitacoes/:id/aprovar`, `DELETE /admin/solicitacoes/:id`, `GET`/`DELETE /admin/produtores` |

Comportamento de navegação esperado no frontend: após o login, se `autorizado = false`, abrir a Tela 06; se `admin = true`, exibir no painel o acesso à Tela 10.
