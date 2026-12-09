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
- O pedido é separado por produtor. Ao abrir o WhatsApp, somente os itens dos pedidos abertos são removidos; pop-ups bloqueados permanecem na sacola para nova tentativa. A abertura não confirma o envio da mensagem.
- O nome do cliente é solicitado antes do envio. Telefones brasileiros são validados com DDD e normalizados para o WhatsApp.
- Alterações de produtos e perfis só são confirmadas na tela após persistência local; erros de armazenamento são apresentados ao usuário.

`npm test` cobre regressões de regras e handlers com simulações de navegador. Esses testes não substituem a verificação visual e de pop-ups em um celular real. A autorização no frontend organiza o protótipo, mas não oferece segurança de servidor; o login continua demonstrativo e a sincronização entre dispositivos depende de backend.

Enquanto o repositório for privado, o workflow executa as verificações e o build, mas pula a publicação. Se contratar um plano compatível e ativar o Pages, defina a variável de repositório `ENABLE_PRIVATE_PAGES=true` para habilitar o deploy.

## Quantidades

Produtos por kg aceitam de 0,001 a 999, com até três casas decimais. Unidades aceitam inteiros de 1 a 999.

## Tipos e categorias

O formulário usa a lista fixa de 11 tipos da versão 73840c5 do backend da equipe, registrada em src/data/productTypes.ts. A categoria é derivada do tipo e apenas exibida para leitura; a gravação também calcula essa associação. Doces e polpas pertencem a Artesanal, e feijão pertence a Grãos.

Produtos antigos são preservados. Ao editar um produto cujo tipo não consta da lista atual, é necessário escolher um tipo válido antes de salvar. Categorias antigas salvas neste navegador são atualizadas sem excluir produtos.

A integração anterior e a cópia do backend foram retiradas. O projeto funciona novamente em modo demonstrativo local, sem chamadas à API. As quantidades fracionadas foram mantidas.


## Organização do código

- `App.tsx`: navegação, filtros, sessão demonstrativa e operações de produtos/sacola.
- `components/`: telas e componentes visuais; classes e layout preservados na revisão.
- `data/localCatalog.ts`: leitura e migração dos dados demonstrativos do navegador. As migrações antigas continuam necessárias para preservar alterações já salvas.
- `data/productTypes.ts`: lista única de categorias, tipos e associação entre eles; os tipos TypeScript são derivados dessa lista.
- `utils/format.ts`: formatação compartilhada de preços e unidades; `whatsapp.ts` fica responsável pelas mensagens e URLs de contato.
- `utils/cart.ts` e `quantity.ts`: disponibilidade, quantidades válidas e cálculos da sacola.
- `utils/imageFallback.ts`: tratamento compartilhado de falha das fotos, sem repetir URLs nos componentes.

Use `npm run check` para verificar o TypeScript e imports/parâmetros sem uso, `npm test` para as regras e `npm run build` para gerar a versão publicável. A revisão não adicionou dependências nem reconectou o backend.

## Painel da associação (demonstração)

No mesmo formulário de acesso dos produtores, use `admin@marrocos.com`, senha `123`, ou o acesso rápido **Administração da associação**. A conta abre o painel de cadastros, com pendentes/aprovados, busca por nome ou e-mail, dados completos e aprovação. Duas solicitações fictícias (Ana Sousa e Pedro Lima) permitem testar o fluxo.

A aprovação é persistida no localStorage antes de atualizar a interface. Solicitações pendentes não aparecem nas lojas públicas e só veem a tela de espera ao entrar. Os produtores antigos da demonstração continuam aprovados. A conta administradora não aparece como produtora na vitrine. Não há exclusão, rejeição nem suspensão nesta etapa.

Esta tela ainda não chama a API e não administra contas reais. Na integração, a lista, a aprovação e a autorização administrativa deverão usar os endpoints protegidos do backend; os acessos rápidos e as credenciais de demonstração serão removidos.


## Sacola e nomenclatura

A sacola e o nome do cliente são separados por conta, mantendo a chave anterior para visitantes. Entrar em outra conta carrega somente os dados dela; sair recupera a sacola do visitante. A barra de compras fica oculta nos painéis e para a administração. Os itens existentes não são apagados ao trocar de conta.

As rotinas novas de domínio usam português, seguindo o padrão do backend: `carregarSacola`, `definirQuantidadeNaSacola`, `alterarQuantidadeNaSacola` e `obterIniciais`. A validação e a alteração de quantidades ficam em `utils/sacola.ts`, reaproveitadas pelos controles da interface. Os nomes públicos existentes dos componentes e suas propriedades foram mantidos para evitar uma renomeação geral junto da correção.
