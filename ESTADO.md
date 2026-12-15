# Ficta — estado do projeto

Última atualização: 2026-12-14 · versão **0.9.5**

## Visão geral

O Ficta é um PWA de finanças fictícias, mobile-first e offline, feito com HTML, CSS e
módulos ES puros. Não há build, dependência, fonte carregada da rede, CDN, paywall nem
qualquer chamada de rede depois do primeiro carregamento. Todo saldo, token, ordem,
pedido e notificação é inventado e fica apenas no `localStorage` do aparelho
(`ficta_state_v1`).

## Entregue nesta etapa

- **Publicação em HTTPS**: a versão 0.9.5 está em
  `https://nicolasarthurbernardi-ops.github.io/ficta/`, publicada a partir do
  repositório público `nicolasarthurbernardi-ops/ficta` no GitHub Pages (branch
  `main`, raiz, com `.nojekyll`). O build terminou como `built`, o site responde 200
  e os caminhos relativos mantêm manifests, ícones e service worker funcionando na
  subpasta `/ficta/`.
- **Imagem do app e instalação**: `assets/ficta-no-celular.jpg` é o mockup de
  divulgação (1600×2000), com a Carteira aberta em um iPhone e a chamada “Troque a
  imagem do app”. Em **Ajustes › Aplicativo**, a imagem abre em um sheet com botão de
  download; o seletor **Imagem do app** oferece quatro ícones — Azul, Roxo, Verde e
  Grafite —, persiste a escolha no `localStorage` e troca na hora o manifest, o
  `apple-touch-icon` e o favicon. O sistema captura o ícone no momento da instalação,
  então a troca vale para a próxima instalação; a interface avisa para remover e
  adicionar de novo o atalho existente.
- **Instalação PWA**: os quatro manifests (`manifest-azul`, `manifest-roxo`,
  `manifest-verde`, `manifest-grafite`) compartilham `id`, `start_url`, `display:
  standalone` e ícones 192/512 com máscara. O botão **Instalar o Ficta** (também no
  rodapé do menu lateral) usa o `beforeinstallprompt` do Chrome quando existe e, no
  iPhone ou em navegadores sem convite nativo, abre o passo a passo de Safari ›
  Compartilhar › Adicionar à Tela de Início e de Chrome › menu de três pontos ›
  Instalar app. O app instalado não mostra o botão de instalação. A versão atual está
  publicada em HTTPS; não há `.apk` nem `.ipa`.
- **Tipografia igual à do print**: a fonte **SF Pro** (variável, subset latino) vai
  embutida em `fonts/sf-pro-var.woff2`, sem CDN. A Carteira usa a **SF Pro Text**
  (opsz 17) em toda a tela — inclusive no saldo grande —, com vírgula curva e letras
  mais abertas como o print. Os algarismos são proporcionais em todo o saldo, Dinheiro,
  tokens e variações — inclusive sem `tabular-nums` nos valores da carteira —, e os
  centavos do saldo têm o mesmo tamanho e branco do restante do valor. Títulos, tokens
  e valores seguem os pesos, o espaçamento e os tamanhos medidos na referência.
- **Home da Carteira fiel à nova referência**: perfil no topo (avatar verde, nome e
  chevron) que abre o sheet “Sua conta”; o subtítulo “perfil fictício” saiu da linha do
  perfil para ficar igual ao print, e o aviso de simulação continua no rodapé do sheet
  “Sua conta”, nos Ajustes e nas demais telas. Saldo grande alinhado à esquerda, com
  centavos brancos no mesmo tamanho; variação do dia em dinheiro e percentual em
  pílula escura; cartão “Dinheiro” que abre o saldo em caixa; título “Tokens ›” que
  leva ao Mercado; e um cartão escuro arredondado por token, com quantidade, valor e
  ganho/perda do dia em dinheiro, como na referência.
- **Busca flutuante na Carteira**: a doca de busca fica fixa sobre a lista, com
  esmaecimento no rodapé e sem FAB duplicado — o FAB central da barra continua sendo
  o único botão de ações rápidas. No Mercado a barra inferior some e a doca ganha o
  FAB sobreposto, como no Explore.
- **Face ID simulado**: em Ajustes › Segurança há uma linha própria de Face ID. Sem
  PIN, o toque abre a criação do PIN de 4 dígitos e ativa PIN + Face ID juntos; com
  PIN ativo, o switch liga e desliga o desbloqueio facial. A tela de bloqueio só
  mostra “Desbloquear com Face ID” quando o recurso está ativo e executa uma
  varredura visual antes de liberar o app. Nenhuma câmera é acessada.
- **Barra inferior da Carteira**: apenas o FAB central roxo elevado, centralizado na
  barra escura; a navegação entre as áreas fica no menu lateral.
- **Mercado**: catálogo completo com 483 moedas CC0 embutidas, linhas planas com
  símbolo primeiro, nome + valor de mercado, preço e variação; busca, filtros Em
  alta/Em baixa e atualização simulada.
- **Banco**: home com cartão azul, linha “Banco seguro”, três pílulas de ação, contas
  em cartões brancos separados, saldo total e barra clara flutuante com quatro abas.
- **Controles escondidos**: não há botões visíveis de “editar” ou “adicionar” nas
  telas principais nem no detalhe do token ou no sheet do cartão. Toque três vezes ou
  segure:
  - no saldo grande da Carteira → ajustar o portfólio inteiro;
  - em um token ou no saldo do detalhe → editar quantidade e preço;
  - no cartão do banco → ajustar o saldo total;
  - em uma conta ou no saldo de detalhe → ajustar a conta;
  - em “Minhas contas” / “Suas contas” → abrir outra conta;
  - no título “Carteira” → adicionar token (além do fluxo normal pelo Mercado).
  O cartão “Dinheiro” abre o saldo em caixa; o ícone de gráfico no topo abre a
  alocação; o FAB central abre as ações rápidas (Comprar, Trocar, Enviar, Receber e
  Render). O gráfico de portfólio e as cinco ações fixas saíram da home para deixá-la
  mais próxima da referência.
- **PWA**: `sw.js` com cache `ficta-v0.9.5`, pré-cache do shell, da fonte SF Pro,
  dos quatro manifests, dos doze ícones coloridos e da imagem de divulgação;
  rede-primeiro com reserva de cache e funcionamento comprovado em recarga sem rede.

## Referências visuais

- `ref_home.png` → referência principal da home da Carteira (perfil, saldo, Dinheiro,
  cards de token e busca flutuante).
- `ref_carteira.png` → composição anterior da Carteira (histórico).
- `ref_explore.png` → Mercado/Explore.
- `ref_bankhome.png` → home do banco.

Nenhum logo, arte ou código do LarpBank é usado. A marca, os textos e os dados são
do Ficta. A fonte SF Pro é proprietária da Apple e está embutida apenas para o uso
local deste simulador pessoal; o Ficta não é afiliado à Apple nem serve a fonte por
CDN.

## Estrutura

```
ficta/
  index.html
  manifest.webmanifest
  manifest-azul.webmanifest
  manifest-roxo.webmanifest
  manifest-verde.webmanifest
  manifest-grafite.webmanifest
  sw.js
  assets/
    ficta-no-celular.jpg
    ficta-no-celular-thumb.jpg
    ficta-pages-qr.png
  css/app.css
  fonts/sf-pro-var.woff2
  icons/
  js/app.js
  js/store.js
  js/ui.js
  js/pwa.js
  js/coin-logos.js
  js/views/bank.js
  js/views/crypto.js
  js/views/stocks.js
  js/views/pnl.js
  js/views/ecom.js
  js/views/notify.js
  js/views/settings.js
```

## QA desta etapa

- `node --check` em `app.js`, `store.js`, `ui.js`, `pwa.js`, `sw.js`,
  `views/crypto.js` e `views/settings.js`: ok.
- 390×844: sem overflow horizontal; Ajustes › Aplicativo com prévia, quatro ícones,
  botão de instalação e identidade abaixo; saldo com centavos brancos em algarismos
  proporcionais; 8 cards de token; dock e barra inferior preservados.
- 320×700: sem overflow horizontal (320/320 px); prévia de 292 px e grade de ícones
  de 266 px; textos e botão de instalação quebram sem cortar.
- `qa-080.mjs`: 11 rotas sem erro, catálogo com 483 moedas, inclusão/remoção de BAT,
  sheet do perfil, saldo em caixa, alocação com 8 linhas, zero requisições externas,
  cache `ficta-v0.9.5` ativo e versão 0.9.5 nos Ajustes.
- `test-app-095.mjs`: 4 ícones, troca Azul → Roxo aplicada no manifest,
  `apple-touch-icon` e favicon; escolha persistida após recarga; sheet da imagem com
  `ficta-no-celular.jpg` 1600×2000 e download; sheet de instalação com 4 passos;
  `Page.getInstallabilityErrors` vazio, manifest sem erros e
  `application/manifest+json`; shell pré-cacheado com 39 arquivos incluindo `pwa.js`,
  os manifests, os ícones e as duas imagens.
- `test-install-095.mjs`: com user agent de iPhone, o sheet abre em
  “iPhone e iPad · Safari” com os quatro passos de Compartilhar › Adicionar à Tela de
  Início.
- `test-android-095.mjs`: com user agent de Android, o sheet abre em “Android ·
  Chrome” com os quatro passos do menu de três pontos › Instalar app.
- **URL pública** (`https://nicolasarthurbernardi-ops.github.io/ficta/`): contexto
  seguro, manifest azul sem erros, `Page.getInstallabilityErrors` vazio, service
  worker com escopo `/ficta/` ativo e controlando, troca Verde → Azul refletida no
  manifest, `apple-touch-icon` e favicon, recarga offline com Carteira e 46 entradas
  em cache, zero requisições externas e zero erros de console.
- `test-drawer-095.mjs`: menu lateral com o botão “Instalar o Ficta” no rodapé.
- `test-tab-switch.mjs`: Carteira com dock sem FAB e FAB central na barra; Mercado
  com dock + FAB e barra oculta; volta à Carteira sem erros.
- `test-hidden.mjs`: editor de portfólio por toque triplo e long-press, editor de
  token, cadastro de token, nova conta, saldo do banco e cartão — todos acessíveis
  apenas pelos gestos.
- `test-faceid.mjs`: sem Face ID a tela de bloqueio não mostra o botão; com Face ID
  mostra, executa a varredura e desbloqueia; switches dos Ajustes persistem; fluxo
  sem PIN cria PIN + Face ID juntos; estado restaurado ao final.
- Offline real com CDP em modo `offline`: recarga completa com Carteira, perfil,
  cartão Dinheiro, busca, 8 tokens, FAB central e fonte **SF Pro** carregada
  (`test-offline-reload.mjs`); Ajustes, prévia do app, imagem em tamanho grande e
  download também abrem sem rede (`test-offline-095.mjs`).
- Console sem erros de script nas rotas e nos fluxos de ícone, prévia e instruções.

## Próximos passos possíveis

- Polir ainda mais a animação do Face ID (sucesso/erro) e o encaixe da doca em telas
  com teclado virtual aberto.
- Revisar a aba Ações e o PnL com o mesmo nível de detalhe visual.
- Instalar a versão publicada no iPhone e no Android a partir de
  `https://nicolasarthurbernardi-ops.github.io/ficta/` e conferir o ícone escolhido;
  a URL HTTPS já está pronta.
