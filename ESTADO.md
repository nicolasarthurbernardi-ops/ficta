# Ficta — estado do projeto

Última atualização: 2026-12-15 · versão **0.9.6**

## Visão geral

O Ficta é um app de finanças fictícias, mobile-first e offline, feito com HTML, CSS e
módulos ES puros. Não há build, dependência, fonte carregada da rede, CDN, paywall nem
qualquer chamada de rede depois do primeiro carregamento. Todo saldo, token, ordem,
pedido e notificação é inventado e fica apenas no `localStorage` do aparelho
(`ficta_state_v1`).

A versão 0.9.6 tem duas formas de uso:

- **Android:** APK assinado, com os arquivos web embutidos no aplicativo e sem
  permissão de internet.
- **iPhone e navegador:** PWA publicado em HTTPS, instalável pela Tela de Início.

## Entregue nesta etapa (0.9.6)

- **Interface de cripto mais parecida com a Phantom**: topo com título “Carteira”,
  seletor Cripto/Mercado e sino; linha de conta com avatar, nome e chevron; saldo
  grande com centavos em cinza e olho ao lado; variação do dia em dinheiro + pílula de
  percentual; **gráfico de portfólio** com períodos 1D/1S/1M/1A/Tudo; **cinco ações
  rápidas** logo abaixo (Comprar, Trocar, Enviar, Receber e Render); cartão
  “Dinheiro”; lista de tokens em cards com quantidade, valor, variação de 24h e seta
  de alta/baixa; e a busca flutuante. Tudo continua fictício.
- **Mercado** com catálogo de 483 moedas CC0, filtros Todos/Em alta/Em baixa, busca e
  o FAB de ações sobreposto à doca. A barra inferior some no Mercado e volta na
  Carteira.
- **FAB central roxo** como único item da barra na área Cripto, abrindo o sheet de
  ações rápidas; os cinco atalhos também funcionam direto na home.
- **App Android 0.9.6**: pacote `com.ficta.app`, `versionCode 906`, `minSdk 28`
  (Android 9), `targetSdk 34`, retrato, offline. O WebView carrega `assets/www` pela
  origem virtual `https://appassets.androidplatform.net`; o Service Worker não é
  usado no modo nativo. O APK final tem **2,16 MB**, foi alinhado com `zipalign` e
  assinado com o esquema v3 (compatível com o `minSdk 28`). O certificado é de
  demonstração, gerado localmente.
- **Ponte nativa**: `FictaNative.isNative()`, `setIcon(id)` e `saveFile(nome, mime,
  base64)`. A troca de ícone liga só o alias escolhido (Azul, Roxo, Verde ou
  Grafite); o backup é gravado em **Downloads** via MediaStore (Android 10+) ou
  armazenamento externo (Android 9, com permissão pedida na hora). O seletor de
  arquivo do “Importar backup” também funciona no app.
- **PWA mantido como fallback**: a versão web continua publicada em
  `https://nicolasarthurbernardi-ops.github.io/ficta/`, com os quatro ícones e o
  service worker. No iPhone, a instalação é Safari › Compartilhar › Adicionar à Tela
  de Início; não existe IPA nativo.
- **Download no site**: existe uma página própria em
  `https://nicolasarthurbernardi-ops.github.io/ficta/baixar.html`, com o botão
  **Baixar o APK**, QR code do site, requisitos, passo a passo de instalação e as
  instruções de PWA para iPhone e Android. O link **Baixar o APK para Android**
  aparece no onboarding (antes de entrar) e no rodapé do menu lateral. No Android
  rodando como PWA/navegador, **Ajustes › Aplicativo** também mostra o botão
  **Baixar o APK (Android 9+)**.
- **Link fixo para o APK mais recente**: o release tem o anexo
  `ficta-0.9.6.apk` e uma cópia chamada `ficta.apk`; o site usa
  `releases/latest/download/ficta.apk`, então o botão continua válido nas próximas
  versões desde que cada release publique o mesmo nome.
- **Face ID simulado e controles ocultos** preservados: sem câmera, PIN local;
  toque triplo ou long-press (~650 ms) nos saldos, tokens, cartões e títulos edita os
  dados; o FAB abre as ações rápidas; o gráfico do topo abre a alocação.
- **Cache offline atualizado** para `ficta-v0.9.6`, com rede-primeiro e reserva de
  cache; o app nativo lê os assets direto do APK.

## App Android

### Como gerar

O projeto nativo fica em `ficta/android/`:

```
android/
  AndroidManifest.xml
  build-apk.ps1
  src/com/ficta/app/MainActivity.java
  src/com/ficta/app/NativeBridge.java
  res/values/{colors,strings,styles}.xml
  res/mipmap-*/ic_launcher_{azul,roxo,verde,grafite}.png
  res/mipmap-*/ic_launcher_*_fore.png
  res/mipmap-anydpi-v26/ic_launcher_*.xml
  tools/normalize_zip.py
```

```powershell
powershell -ExecutionPolicy Bypass -File ficta\android\build-apk.ps1
```

O script usa o JDK 17 e o Android SDK em
`C:\Users\nicol\AppData\Local\Temp\opencode\ficta-android-tools` por padrão; aceita
`-Jdk` e `-Sdk`. Ele copia o app web para `assets/www`, compila recursos com `aapt2`,
compila o Java, converte com `d8`, normaliza os caminhos do ZIP no Windows, alinha com
`zipalign` e assina com `apksigner`. Saída:
`ficta/android/dist/ficta-0.9.6.apk`.

### Assinatura

O keystore de demonstração fica **apenas no projeto local**, em
`ficta/android/keystore/ficta-release.jks` (PKCS12, alias `ficta`, senha
`ficta-local`). Ele não é publicado no GitHub Pages. Para atualizar um APK já
instalado, use o mesmo keystore; se ele for perdido, será preciso desinstalar a versão
antiga antes de instalar a nova.

### Validação feita

- `aapt dump badging`: pacote `com.ficta.app`, versão `906`/`0.9.6`, `sdkVersion 28`,
  `targetSdkVersion 34`, label “Ficta”, sem permissão de internet.
- `apksigner verify`: assinatura v3 válida; certificado SHA-256
  `d8fb0577c3f42b01092acc9e18cceba48d01bb2d2f5c2fcc93e8b8e48b06538d`.
- `zipalign -c -v 4`: pacote alinhado.
- ZIP: 88 entradas, 41 arquivos em `assets/www/`, nenhuma barra invertida;
  `resources.arsc` armazenado sem compressão (exigência do Android 11+).
- Aliases `LauncherAzul`, `LauncherRoxo`, `LauncherVerde` e `LauncherGrafite`
  presentes, só o Azul habilitado na primeira instalação.
- **Limitação**: não há emulador Android nesta máquina (sem virtualização) nem
  aparelho conectado, então a instalação física e o teste de toque ainda não foram
  feitos. A validação acima é estática, feita sobre o APK assinado.

## Interface de cripto

- Cabeçalho: menu, título “Carteira”/“Mercado”, atalho de alocação e sino.
- Seletor Cripto/Mercado com pílula roxa.
- Conta: avatar verde, nome e chevron, abrindo “Sua conta”.
- Saldo: valor grande, centavos em cinza, olho para ocultar e variação do dia.
- Gráfico de portfólio com áreas e períodos 1D, 1S, 1M, 1A e Tudo; toque no gráfico
  também abre o detalhe.
- Ações: Comprar, Trocar, Enviar, Receber e Render, com os mesmos sheets do FAB.
- Dinheiro: cartão que abre o saldo em caixa.
- Tokens: cartões escuros com ícone CC0, nome, quantidade, valor e variação de 24h
  com seta; “Tokens ›” leva ao Mercado.
- Busca flutuante fixa sobre a lista, com esmaecimento no rodapé.
- Barra inferior: só o FAB central roxo; no Mercado a barra desaparece e o FAB vai
  para a doca de busca.

A Phantom foi usada apenas como referência de composição e hierarquia. Nenhum logo,
arte, ícone proprietário ou código da Phantom (ou do LarpBank) foi copiado.

## QA desta etapa

- `node --check` em `app.js`, `store.js`, `ui.js`, `pwa.js`, `sw.js`,
  `views/crypto.js` e `views/settings.js`: ok.
- 390×844: home com gráfico, 5 ações, Dinheiro, 8 tokens, busca e FAB; todas as cinco
  ações abrem os sheets corretos; FAB abre “Ações rápidas” com 5 atalhos; busca “btc”
  devolve “1 de 8”; detalhe do Bitcoin, “Sua conta” e “Alocação” abrem e fecham;
  Mercado com 483 linhas, filtros e sem barra inferior; zero erros de console e
  `scrollWidth` 390/390.
- 320×700: sem overflow horizontal (320/320); saldo longo usa a classe `is-long` e
  cabe; gráfico sangra até as bordas sem esticar a página.
- Drawer: versão “Ficta 0.9.6 · protótipo”.
- `qa-phantom-096.mjs`, `qa-phantom-320-096.mjs`, `qa-final-096.mjs` e
  `qa-tokens-096.mjs` registraram os resultados acima e as capturas
  `final-096-top.png`, `final-096-tokens2.png` e `final-096-market.png`.
- APK: validação estática descrita acima; instalação física pendente.
- **Publicação validada no domínio real** (15/12/2026): commit
  `510e71e3a32201852846ee52f8fab05890e557c7`, Pages em `built`, service worker
  `ficta-v0.9.6` ativo e caches antigos removidos. Em 390×844: título “Carteira”,
  saldo com centavos, gráfico com os cinco períodos, cinco ações
  (`buy/swap/send/receive/stake`), oito tokens, cartão Dinheiro, FAB e
  `scrollWidth` 390/390; zero erros de console; drawer “Ficta 0.9.6 · protótipo”.
- **Ajustes no Android**: com UA de Android, o botão **Baixar o APK (Android 9+)**
  aparece em Aplicativo com o href fixo do release, sem overflow (390/390) e sem
  erros.
- **Página de download**: em 390×844 e 320×700, `baixar.html` sem overflow
  (390/390 e 320/320), fonte SF Pro carregada, botão do APK visível com o href
  `releases/latest/download/ficta.apk`, QR code carregado e zero erros de console.
  O link do APK aparece no onboarding e no drawer, ambos levando a `baixar.html`.
- **Publicação da página de download** (15/12/2026): commit
  `a7f96ed893e1a23b5ee7399e2a9008217f858e9d`, Pages em `built`. No domínio real,
  `baixar.html` abriu em 390×844 e 320×700 sem overflow (390/390 e 320/320), fonte
  SF Pro carregada, botão do APK visível e apontando para o link fixo do release,
  QR code carregado e zero erros de console. O onboarding e o drawer exibiram
  “Baixar o APK para Android” levando a `baixar.html`, e os Ajustes mantiveram o
  botão direto com o href estável. As capturas públicas são
  `public-download-096-390.png`, `public-download-096-320.png`,
  `public-download-onboard-096.png` e `public-download-drawer-096.png`.
- **Download do release**: `HTTP 200`, `content-type
  application/vnd.android.package-archive`, 2.260.071 bytes; o anexo fixo
  `ficta.apk` tem o mesmo tamanho.
- **Links curtos e iPhone** (15/12/2026): a página passou a usar
  `https://is.gd/fictaapp` (site), `https://is.gd/fictabaixar` (download) e
  `https://is.gd/fictaapk` (APK); o QR code e o botão do APK usam os links
  curtos. Em user agent de iPhone, `baixar.html` esconde os cartões de Android
  e mostra “Instalar no iPhone” com os passos do Safari; em Android, o cartão
  do APK continua. QA em 390×844: iOS e Android sem overflow (390/390), zero
  erros; captura `ios-card-390.png`. A migração para `ficta-app.github.io`
  continua pendente da criação da organização `ficta-app`.

## Publicação

- **Site:** `https://nicolasarthurbernardi-ops.github.io/ficta/` (GitHub Pages,
  branch `main`, raiz, `.nojekyll`). A versão 0.9.6 está no ar com o cache
  `ficta-v0.9.6` e o service worker em rede-primeiro.
- **Repositório:** `https://github.com/nicolasarthurbernardi-ops/ficta`.
- **Página de download:**
  `https://nicolasarthurbernardi-ops.github.io/ficta/baixar.html`.
- **APK:** `ficta/android/dist/ficta-0.9.6.apk` e o anexo do release `v0.9.6`:
  `https://github.com/nicolasarthurbernardi-ops/ficta/releases/tag/v0.9.6`.
  Link fixo para o mais recente:
  `https://github.com/nicolasarthurbernardi-ops/ficta/releases/latest/download/ficta.apk`
  (o anexo versionado `ficta-0.9.6.apk` continua disponível).
- O keystore e a pasta `android/` não fazem parte do site publicado.

## Estrutura

```
ficta/
  index.html
  baixar.html
  manifest.webmanifest
  manifest-azul.webmanifest
  manifest-roxo.webmanifest
  manifest-verde.webmanifest
  manifest-grafite.webmanifest
  sw.js
  README.md
  ESTADO.md
  assets/
    ficta-no-celular.jpg
    ficta-no-celular-thumb.jpg
    ficta-pages-qr.png
  css/app.css
  fonts/sf-pro-var.woff2
  icons/
  js/
    app.js
    store.js
    ui.js
    pwa.js
    coin-logos.js
    views/{bank,crypto,stocks,pnl,ecom,notify,settings}.js
  android/
    AndroidManifest.xml
    build-apk.ps1
    src/com/ficta/app/{MainActivity,NativeBridge}.java
    res/
    tools/normalize_zip.py
    keystore/ficta-release.jks   (local, não publicado)
    dist/ficta-0.9.6.apk
```

## Referências visuais

- `ref-home.png`, `ref-tokenlist.png` e `ref-chart.png` → referências da home, lista e
  gráfico usadas no redesenho da Cripto.
- `ref_home.png` → referência histórica da Carteira.
- `ref_explore.png` → Mercado/Explore.
- `ref_bankhome.png` → home do banco.

Nenhum logo, arte ou código do LarpBank ou da Phantom é usado. A marca, os textos e os
dados são do Ficta. A fonte SF Pro é proprietária da Apple e está embutida apenas para
o uso local deste simulador pessoal; o Ficta não é afiliado à Apple nem serve a fonte
por CDN.

## Próximos passos

1. Instalar o APK em um Android 9+ físico e validar abertura, troca dos quatro
   ícones, backup em Downloads, importação e offline real.
2. Usar um keystore de produção antes de distribuir fora do círculo pessoal; o
   certificado atual é de demonstração.
3. Polir a animação do Face ID e o encaixe da busca com o teclado virtual aberto.
4. Levar o mesmo nível de detalhe visual para Ações e PnL.
