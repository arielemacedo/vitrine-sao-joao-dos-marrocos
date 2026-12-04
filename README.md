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
npx tsc --noEmit
npm run build
npm run preview
```

O build é gerado em `dist/`. Essa pasta e `node_modules/` são ignoradas pelo Git. Para hospedar, publique o conteúdo de `dist/`. A configuração atual pressupõe hospedagem na raiz do domínio; para um subdiretório, ajuste `base` em `vite.config.ts` e os caminhos absolutos dos arquivos públicos.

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
