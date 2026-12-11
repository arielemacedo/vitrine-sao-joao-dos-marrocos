# Catálogo da Associação São João dos Marrocos

Projeto de extensão do IFPI: vitrine de produtos rurais da Associação São João dos Marrocos, desenvolvido com React, TypeScript, Vite e Tailwind CSS.

## Estrutura do repositório

- `front/`: frontend React, testes, arquivos públicos e configurações do Vite.
- `back/`: API Express, integração com Supabase, testes e scripts de banco.
- `.gitignore` e `.gitattributes`: regras compartilhadas do Git.

Os caminhos de código citados abaixo são relativos a `front/`.

## Executar localmente

Requisito: Node.js 22 atualizado e npm. O projeto utiliza npm e versiona o `package-lock.json`.

```sh
cd front
npm ci
npm run dev
```

Abra o endereço exibido pelo Vite (normalmente http://localhost:5173).

Os comandos abaixo também devem ser executados dentro de `front/`.

## Validar e gerar a versão de produção

```sh
npm test
npx tsc --noEmit
npm run build
npm run preview
```

O build é gerado em `front/dist/` (ou `dist/` a partir da pasta `front`). Essa pasta e `node_modules/` são ignoradas pelo Git. Para hospedar, publique o conteúdo de `dist/`. O GitHub Pages está desativado; não há etapas de publicação automática.

## Funcionalidades

- Consulta de produtos e produtores, com busca e filtros.
- Carrinho e preparação de pedidos pelo WhatsApp.
- Área demonstrativa do produtor para gerenciamento do catálogo.

## Estado da integração

Vitrine, listagem e páginas dos produtores, login, cadastro, sessão e administração já usam a API de `back/`. A gestão privada de produtos e perfil ainda usa a camada local e será integrada na etapa da Pessoa 3. Não há acesso rápido demonstrativo no login nem fallback para mockData na vitrine.

A sacola continua local e separada por conta/visitante. O catálogo público e a lista administrativa têm estados separados, ambos vindos da API. A sessão guarda tokens no `sessionStorage`, sem salvar a senha. A camada demonstrativa permanece apenas para a gestão privada ainda não integrada e para testes.

## Imagens e publicação

- `src/assets/logo-associacao.png`: logo importada pelos componentes.
- `public/associacao-produtores.webp`: imagem do banner principal.
- `public/favicon.png`: ícone da aba derivado da logo.
- `src/assets/catalogo/`: fotos locais dos produtos, produtores, capas e fundo do banner. São cópias das mesmas imagens anteriormente carregadas de Unsplash e Wikimedia.
- `src/assets/catalogo/sources.json`: origem e SHA-256 de cada foto. Os créditos e links de licença dos produtos foram preservados.
- `src/data/catalogImages.ts`: reúne os imports das fotos e converte as URLs conhecidas de versões anteriores para arquivos locais. Fotos personalizadas e uploads são preservados.
- Links de créditos, Instagram e WhatsApp continuam externos; as fotos padrão não dependem desses sites para carregar.

A pasta `public/` contém somente arquivos destinados à publicação. Referências de layout e originais de imagens devem ficar fora dela.

O projeto não inclui `robots.txt` nem estabelece restrições de rastreamento por esse arquivo.

## Regras verificadas

- Novos produtos entram ativos; somente o próprio produtor pode editá-los, excluí-los ou mudar a situação pelo aplicativo.
- Produtos inativos ou excluídos saem da sacola e não entram nos pedidos do WhatsApp.
- Preços aceitam vírgula ou ponto, com até duas casas decimais. Unidades aceitam inteiros de 1 a 999; kg aceita de 0,001 a 999, com até três casas decimais.
- O pedido é separado por produtor e cada um tem o seu botão de envio. O botão chama `POST /pedidos/whatsapp` só com `produtoId` e `quantidade`; o backend recalcula preços, descarta itens indisponíveis e devolve a mensagem e o link. Ao abrir o WhatsApp, somente os itens daquele produtor são removidos; pop-ups bloqueados ou falhas da API mantêm os itens na sacola. A abertura não confirma o envio da mensagem.
- O nome do cliente (2 a 80 caracteres) é solicitado antes do envio. Telefones brasileiros são validados com DDD e normalizados para o WhatsApp.
- Alterações de produtos e perfis só são confirmadas na tela após persistência local; erros de armazenamento são apresentados ao usuário.

`npm test` cobre regressões de regras e handlers com simulações de navegador. Esses testes não substituem a verificação visual e de pop-ups em um celular real. A API valida as permissões das ações administrativas; as operações de produtos e perfil ainda são locais e aguardam integração.

As verificações automáticas do GitHub foram removidas. Antes de enviar alterações, execute `npm test`, `npm run check` e `npm run build` dentro de `front/`.

## Quantidades

Produtos por kg aceitam de 0,001 a 999, com até três casas decimais. Unidades aceitam inteiros de 1 a 999.

## Tipos e categorias

O formulário usa a lista fixa de 11 tipos da versão 73840c5 do backend da equipe, registrada em src/data/tiposProduto.ts. A categoria é derivada do tipo e apenas exibida para leitura; a gravação também calcula essa associação. Doces e polpas pertencem a Artesanal, e feijão pertence a Grãos.

Produtos antigos são preservados. Ao editar um produto cujo tipo não consta da lista atual, é necessário escolher um tipo válido antes de salvar. Categorias antigas salvas neste navegador são atualizadas sem excluir produtos.

As quantidades fracionadas foram mantidas. A autenticação, a administração e o catálogo público usam dados reais.


## Organização do código

- `App.tsx`: coordena navegação, telas e operações demonstrativas; não implementa mais a persistência da sacola nem as regras de filtragem.
- `components/`: telas e componentes visuais; classes e layout preservados na revisão.
- `data/catalogoLocal.ts`: leitura e migração dos dados demonstrativos do navegador. As migrações antigas continuam necessárias para preservar alterações já salvas.
- `data/tiposProduto.ts`: lista única de categorias, tipos e associação entre eles; os tipos TypeScript são derivados dessa lista.
- `utils/format.ts`: formatação compartilhada de preços e unidades; `whatsapp.ts` fica responsável pelas mensagens e URLs de contato.
- `hooks/useSacola.ts`: estado, persistência e troca de sacola/nome por conta, usando apenas os produtos públicos disponíveis.
- `hooks/useFiltrosCatalogo.ts`: estado de categorias, busca, preço, ordenação e abertura/fechamento do painel.
- `utils/catalogo.ts`: disponibilidade pública, combinação de filtros e ordenação.
- `utils/sacola.ts` e `quantidades.ts`: itens disponíveis, agrupamento por produtor, quantidade e cálculos em centavos.
- `utils/permissoes.ts`: regras de acesso da demonstração.
- `utils/validacao.ts`: leitura do preço e normalização do WhatsApp.
- `utils/imageFallback.ts`: tratamento compartilhado de falha das fotos, sem repetir URLs nos componentes.

Use `npm run check` para verificar o TypeScript e imports/parâmetros sem uso, `npm test` para as regras e `npm run build` para gerar a versão publicável. A revisão não adicionou dependências nem reconectou o backend.

## Acesso e painel da associação

Configure `front/.env` com `VITE_API_URL=http://localhost:3000/api` para a API local. Reinicie o Vite após alterar o ambiente. A origem do frontend deve ser permitida em `CORS_ORIGIN` do backend.

O formulário permite entrar por e-mail e senha ou solicitar cadastro. Novos produtores aguardam aprovação. Administradores consultam os produtores reais e aprovam solicitações pela API; a lista administrativa não substitui a lista pública demonstrativa. Erros de carregamento oferecem nova tentativa.

A sessão é recuperada ao recarregar a mesma aba. Chamadas protegidas compartilham renovação ao receber 401 e repetem a chamada apenas uma vez. Falha temporária de rede preserva os tokens; credenciais inválidas encerram a sessão. O logout limpa os tokens locais mesmo se a API estiver indisponível.

Os testes usam respostas simuladas e não criam contas reais no Supabase. Para validar com o banco, teste cadastro, login pendente, aprovação administrativa, restauração e logout com contas próprias de desenvolvimento.

## Sacola e nomenclatura

A sacola e o nome do cliente são separados por conta, mantendo a chave anterior para visitantes. Entrar em outra conta carrega somente os dados dela; sair recupera a sacola do visitante. A barra de compras fica oculta nos painéis e para a administração. Os itens existentes não são apagados ao trocar de conta.

As rotinas novas de domínio usam português, seguindo o padrão do backend: `carregarSacola`, `definirQuantidadeNaSacola`, `alterarQuantidadeNaSacola` e `obterIniciais`. A validação e a alteração de quantidades ficam em `utils/sacola.ts`, reaproveitadas pelos controles da interface. Os nomes públicos existentes dos componentes e suas propriedades foram mantidos para evitar uma renomeação geral junto da correção.


## Revisão antes da integração

Revisão feita sobre o frontend atual e os contratos do backend da equipe no commit `73840c5`. Nenhum endpoint de escrita foi chamado e o repositório da colega não foi alterado.

- Regras da sacola anteriormente espalhadas por `cart.ts`, `sacola.ts` e pelo App foram reunidas. As chaves do localStorage foram preservadas, inclusive a sacola de visitantes.
- Produtos de cadastros pendentes ou administradores são excluídos do catálogo, dos detalhes e da sacola de forma consistente.
- Edição de perfil altera somente nome, telefone e bio; preserva identidade, permissões, e-mail, senha demonstrativa e data do cadastro.
- Formulários de produto e perfil aceitam callbacks síncronos ou assíncronos. Aguardam o resultado, impedem envios duplicados e mantêm os dados visíveis quando a gravação falha.
- Fotos padrão salvas com caminhos do desenvolvimento ou hashes de builds anteriores são resolvidas para os arquivos atuais. URLs personalizadas e uploads são preservados.
- Foram removidas 23 regras CSS antigas sem referências nas telas atuais. Estilos em uso e dependências foram mantidos. A sacola fechada usa `inert`/`aria-hidden`, impedindo foco e interação nos controles que estão fora da tela.
- O carregador de testes está em `tests/helpers/runtime.cjs`, compartilhado pelos testes de regras e de revisão. Ele simula React e não substitui testes no navegador.

Nomenclatura: português para regras de negócio (`carregarProdutos`, `obterCategoriaDoTipo`, `quantidadeValida`, `normalizarTelefone`, `gerarPedidoWhatsApp`); inglês para componentes e termos comuns (`Header`, `ProductCard`, `props`, `onClick`, `fallback`). Os modelos `Product`/`Producer` e as propriedades dos componentes foram mantidos. Dados públicos não exigem e-mail nem senha; credenciais continuam presentes somente nas contas fictícias de demonstração.

### Pontos ainda necessários na integração

| Ponto | Situação atual / trabalho necessário |
| --- | --- |
| Acesso e aprovação | Login e permissões ainda são demonstrativos. Conectar tokens, renovação, logout e rotas protegidas; decisões de autorização pertencem ao servidor. |
| Contratos | Converter `nome`, `produtorId`, `imagemUrl`, `situacao`, `criadoEm`, `autorizado` para os modelos usados na interface. Não enviar senhas em DTOs públicos. |
| IDs e dados iniciais | IDs `p-...` e contas fictícias não são UUIDs da API. Usar os IDs retornados pelo servidor e não inserir mocks no banco automaticamente. |
| Carregamento inicial | Ao conectar a API, distinguir catálogo ainda não carregado de catálogo vazio antes de reconciliar a sacola. A implementação atual recebe dados locais já carregados. |
| Imagens | A demonstração grava prévias base64 e permite 10 MB. A API espera arquivo multipart `imagem`/`foto` e tem limite padrão configurável de 5 MB. Alinhar isso na integração. |
| Tipos/categorias | A tabela local corresponde ao backend atual. `/tipos` retorna nomes; a relação com categoria precisa ser mantida coerente ou disponibilizada pela API. |
| Lista de produtores | Falta `GET /api/produtores` público, com apenas produtores autorizados e seus campos públicos. Não usar a rota administrativa na vitrine. |
| Filtros múltiplos | A interface aceita várias categorias; a consulta da API aceita uma categoria por vez. Manter a combinação no frontend inicialmente ou combinar uma ampliação do contrato. |
| Pedidos | Concluído: cada pedido usa `/pedidos/whatsapp`, que revalida preço e disponibilidade; a aba é aberta no clique para evitar bloqueio de pop-up após a chamada assíncrona. |
| Mensagem | Concluído: o texto aprovado (resumo pontilhado) passou a ser montado só no backend. |

A revisão não reativou a integração, não modificou a API hospedada e não incluiu recursos de rejeição/exclusão administrativa que não fazem parte da tela atual.


Validação desta revisão: 51 testes automatizados, TypeScript e build; conferência no navegador em 1366 px e 375 px, categorias múltiplas com preço em vírgula, fotos locais, quantidade fracionada, entrada/saída da administração e preservação da sacola do visitante. Nenhum pedido de WhatsApp foi enviado e não houve login em contas reais do backend.

## Backend

O backend foi importado de [Trabalho-Extensao-Backend](https://github.com/vitoria-barbosa/Trabalho-Extensao-Backend), versão `73840c5`, sem alterações no código original e sem modificar o repositório da autora. Não foram trazidos `.git`, credenciais locais ou arquivos gerados da cópia de revisão.

Para preparar e executar, em outro terminal:

```sh
cd back
npm ci
```

Copie `back/.env.example` para `back/.env` e configure seu Supabase conforme as instruções de [back/README.md](back/README.md). Depois execute `npm run dev` dentro de `back/`. As credenciais devem ficar apenas no `.env`, que é ignorado pelo Git. Não coloque chaves secretas no frontend.

Para validar o backend, execute `npm test`, `npm run typecheck` e `npm run build` dentro de `back/`. Os testes de unidade não exigem conexão com o Supabase.

A importação organiza os dois projetos no mesmo repositório; a integração da gestão de produtos/perfil e da validação dos pedidos continua na etapa da Pessoa 3. A autenticação, a administração e o catálogo público já usam a API.

## Catálogo público e sacola

`hooks/useCatalogoPublico.ts` carrega `GET /produtos` e `GET /produtores` de forma conjunta, por meio de `services/catalogo.ts`. Os adaptadores convertem os campos para Product/Producer sem inventar campos privados. Categorias múltiplas, preços, busca e ordenação são aplicados sobre a lista completa retornada pela API. Produtores sem produtos também aparecem no diretório.

Não há retorno silencioso aos produtos demonstrativos: falhas mostram uma mensagem e nova tentativa; um banco sem produtos mostra uma vitrine vazia. A lista é atualizada ao voltar à aba, a cada minuto enquanto visível, ao navegar entre as telas públicas, após aprovação e ao abrir a sacola. Isso não equivale a atualização em tempo real.

A sacola só remove produtos apagados, inativos ou indisponíveis após receber um catálogo completo bem-sucedido. Carregamento e erros preservam o armazenamento. Itens antigos de demonstração são removidos nessa confirmação, com aviso, sem apagar outras chaves do navegador. Quantidades e subtotais usam os preços/unidades atuais. O aviso de carregamento e o bloqueio do envio só aparecem na primeira carga (ou na nova tentativa após um erro). Com o catálogo já na tela, as atualizações são silenciosas: os cards continuam visíveis e uma falha mantém a última lista, sem aviso; preço e disponibilidade são revalidados pelo backend no envio do pedido.

O envio de cada pedido usa o endpoint `/pedidos/whatsapp`, que revalida preço e disponibilidade no momento do pedido. O front não monta mais a mensagem nem calcula os valores enviados ao produtor; se o total mudar ou algum item for descartado, a sacola mostra um aviso.

No backend do grupo foi adicionada a rota pública de produtores e a leitura completa por páginas. Use essa versão local para testar; o Render original não recebe essas alterações automaticamente. Não houve migração do banco nem alteração no repositório da colega.

Os administradores e solicitações fictícias ficam apenas em `front/tests/fixtures/admin.ts`. O aplicativo não cria solicitações de demonstração. A migração local remove somente os três IDs reservados da antiga administração demonstrativa; os demais registros locais são preservados para a etapa da Pessoa 3.
