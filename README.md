# Catálogo da Associação São João dos Marrocos

Projeto de extensão do IFPI: vitrine de produtos rurais da Associação São João dos Marrocos, desenvolvido com React, TypeScript, Vite e Tailwind CSS.

## Executar localmente

Requisito: Node.js 22 atualizado e npm. O projeto utiliza npm e versiona o `package-lock.json`.

```sh
npm ci
npm run dev
```

Abra o endereço exibido pelo Vite (normalmente http://localhost:5173).

## Validar e gerar a versão de produção

```sh
npm test
npx tsc --noEmit
npm run build
npm run preview
```

O build é gerado em `dist/`. Essa pasta e `node_modules/` são ignoradas pelo Git. Para hospedar, publique o conteúdo de `dist/`. O desenvolvimento local usa a raiz do domínio. No GitHub Pages, o workflow `.github/workflows/pages.yml` define `GITHUB_PAGES=true` para gerar os caminhos em `/EXTENSAO/`. Habilite Settings → Pages → GitHub Actions no repositório. Repositórios privados precisam de um plano compatível com Pages; a configuração não altera a privacidade do repositório.

## Funcionalidades

- Consulta de produtos e produtores, com busca e filtros.
- Carrinho e preparação de pedidos pelo WhatsApp.
- Área demonstrativa do produtor para gerenciamento do catálogo.

## Dados e acessos de demonstração

Este projeto é um protótipo sem backend ou autenticação real. Os dados iniciais estão em `src/data/mockData.ts`. O login oferece acessos de demonstração; os produtores cadastrados inicialmente usam a senha `123`.

Produtos, produtores e carrinho são armazenados no `localStorage` do navegador. As alterações ficam nesse navegador e não são compartilhadas entre usuários ou dispositivos. As senhas fazem parte dos dados acessíveis pelo frontend: não utilize credenciais reais. Para uso operacional, é necessário implementar autenticação e persistência no servidor.

## Imagens e publicação

- `src/assets/logo-associacao.png`: logo importada pelos componentes.
- `public/associacao-produtores.webp`: imagem do banner principal.
- `public/favicon.png`: ícone da aba derivado da logo.
- As demais imagens incluem URLs externas de Unsplash e Wikimedia; dependem da disponibilidade dessas fontes. Preserve os créditos e as informações de licença existentes no catálogo.

A pasta `public/` contém somente arquivos destinados à publicação. Referências de layout e originais de imagens devem ficar fora dela.

O projeto não inclui `robots.txt` nem estabelece restrições de rastreamento por esse arquivo.

## Regras verificadas

- Novos produtos entram ativos; somente o próprio produtor pode editá-los, excluí-los ou mudar a situação pelo aplicativo.
- Produtos inativos ou excluídos saem da sacola e não entram nos pedidos do WhatsApp.
- Preços aceitam vírgula ou ponto, com até duas casas decimais. Quantidades são inteiros positivos, inclusive para kg nesta versão.
- O pedido é separado por produtor. Ao abrir o WhatsApp, somente os itens dos pedidos abertos são removidos; pop-ups bloqueados permanecem na sacola para nova tentativa. A abertura não confirma o envio da mensagem.
- O nome do cliente é solicitado antes do envio. Telefones brasileiros são validados com DDD e normalizados para o WhatsApp.
- Alterações de produtos e perfis só são confirmadas na tela após persistência local; erros de armazenamento são apresentados ao usuário.

`npm test` cobre regressões de regras e handlers com simulações de navegador. Esses testes não substituem a verificação visual e de pop-ups em um celular real. A autorização no frontend organiza o protótipo, mas não oferece segurança de servidor; o login continua demonstrativo e a sincronização entre dispositivos depende de backend.

Enquanto o repositório for privado, o workflow executa as verificações e o build, mas pula a publicação. Se contratar um plano compatível e ativar o Pages, defina a variável de repositório `ENABLE_PRIVATE_PAGES=true` para habilitar o deploy.
