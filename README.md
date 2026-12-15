# Ficta

App de finanças fictícias para LARP, RPG de mesa e conteúdo — banco, cripto, ações,
cartões de PnL e e-commerce em um único app. Tudo é inventado, local e grátis.

## Rodar

Não precisa de build nem de dependências. Sirva a pasta `ficta/` por HTTP (o
service worker e os módulos ES não funcionam abrindo o arquivo direto):

```powershell
cd ficta
python -m http.server 4182 --bind 127.0.0.1
```

Abra `http://127.0.0.1:4182/`.

Para ver no celular na mesma rede, troque para `--bind 0.0.0.0` e abra o IP do
computador no aparelho. A navegação e a arte funcionam; para instalar como PWA, use a
versão publicada em HTTPS.

## App publicado

**https://nicolasarthurbernardi-ops.github.io/ficta/**

A versão 0.9.6 está no GitHub Pages, em HTTPS. No iPhone e no navegador ela é um
PWA instalável; no Android há também o APK assinado **0.9.6**. O repositório fica em
`https://github.com/nicolasarthurbernardi-ops/ficta`; a pasta `ficta/` é a fonte e o
repositório contém uma cópia publicada dela.

**Página de download:** **https://nicolasarthurbernardi-ops.github.io/ficta/baixar.html**
— tem o botão direto do APK, o QR code do site e o passo a passo para Android, iPhone
e PWA. O link **Baixar o APK para Android** também aparece no onboarding e no rodapé
do menu lateral.

Para abrir no celular, aponte a câmera para o código:

![QR code do Ficta publicado](assets/ficta-pages-qr.png)

## O que tem dentro

- **Banco** — conta corrente, poupança, cartão, PIX, transferências, pagamentos,
  extrato, ofertas e cartão de débito.
- **Cripto** — home com perfil, saldo e centavos, variação do dia, gráfico do
  portfólio com períodos, cinco ações rápidas, cartão Dinheiro, tokens em cards com P&L
  de 24h e busca flutuante; alocação pelo ícone de gráfico; envio, recebimento, troca,
  rendimento e mercado com 483 moedas CC0.
- **Ações** — portfólio, gráfico por período, ordens simuladas e poder de compra.
- **Cartões PnL** — imagem de resultado no estilo exchange, sempre marcada como
  simulação.
- **E-commerce** — painel de vendas, produtos, pedidos, métricas e notificações.
- **Ajustes** — identidade, tema do cartão, bloqueio por PIN, Face ID simulado,
  prévia do app no celular, troca da imagem do app, instalação PWA, download do APK
  no Android, exportar/importar backup e apagar dados.
- **Tipografia** — SF Pro variável embutida (`fonts/sf-pro-var.woff2`), na optical
  size Text (opsz 17) em toda a Carteira, inclusive no saldo, com algarismos
  proporcionais e centavos no mesmo tamanho, como no print. O subtítulo “perfil
  fictício” saiu da linha do perfil; o aviso de simulação continua no sheet do perfil,
  nos Ajustes e nas demais telas.

## Imagem do app e instalação

![Ficta em um celular](assets/ficta-no-celular.jpg)

Em **Ajustes › Aplicativo**:

- **Ficta no celular** abre a imagem de divulgação em tamanho grande, com opção de
  **baixar** o arquivo (`assets/ficta-no-celular.jpg`).
- **Imagem do app** oferece quatro ícones — Azul, Roxo, Verde e Grafite. A escolha é
  salva no aparelho e troca o manifest e o `apple-touch-icon` usados na próxima
  instalação.
- **Instalar o Ficta** usa o convite nativo do Chrome quando disponível. No iPhone e
  em navegadores sem o convite, abre o passo a passo de “Adicionar à Tela de Início”
  ou “Instalar app”.
- O botão também aparece no rodapé do menu lateral.

O Ficta funciona de duas formas: **APK Android** e **PWA**. O APK é um app nativo
instalável (Android 9+), com o site embutido e sem permissão de internet; o PWA é
instalado pelo navegador no iPhone e também no Android, sem passar pela App Store ou
Play Store. A versão publicada já está em **HTTPS**; localhost também serve para testar
no computador. Qualquer host estático funciona, por exemplo GitHub Pages, Netlify ou
Cloudflare Pages: basta enviar o conteúdo de `ficta/` (sem a pasta `android/`).

**Android · APK:** baixe em
`https://github.com/nicolasarthurbernardi-ops/ficta/releases/latest/download/ficta.apk`
(link fixo para o APK mais recente) ou pela página `baixar.html`, e abra o arquivo no
aparelho. O Android pode pedir para permitir a instalação de apps dessa origem; o
Ficta não pede internet e guarda tudo no próprio aparelho. O APK foi assinado com um
keystore de demonstração local — para atualizar, use o mesmo keystore ou desinstale a
versão antiga antes.
**iPhone/iPad:** abra no Safari › Compartilhar › **Adicionar à Tela de Início** ›
Adicionar.
**Android · PWA (alternativa):** abra no Chrome › menu de três pontos › **Instalar app**
› Instalar. No Android, **Ajustes › Aplicativo** também mostra o botão **Baixar o APK**.

O sistema captura o ícone no momento da instalação. Se o Ficta já estiver na tela de
início, remova e adicione de novo depois de trocar a imagem do app.

### Publicar em HTTPS

A versão atual já está publicada em
`https://nicolasarthurbernardi-ops.github.io/ficta/`. Para publicar uma cópia própria,
coloque a pasta em um host estático com HTTPS:

- **Netlify Drop** — arraste a pasta `ficta/` para `app.netlify.com/drop` e use a URL
  gerada.
- **GitHub Pages** — envie o conteúdo de `ficta/` para um repositório e ative
  **Settings › Pages** (branch principal, pasta raiz). O endereço fica
  `https://seu-usuario.github.io/seu-repo/`.
- **Cloudflare Pages** — conecte o repositório ou envie a pasta e use a URL
  `*.pages.dev`.

Depois abra essa URL no Safari (iPhone) ou no Chrome (Android) e use o botão de
instalação em **Ajustes › Aplicativo** (**Como instalar no celular**). Todos os
caminhos são relativos, então o app funciona tanto na raiz do domínio quanto em uma
subpasta.

### Gerar o APK

O código nativo fica em `ficta/android/` e não depende de Gradle:

```powershell
powershell -ExecutionPolicy Bypass -File ficta\android\build-apk.ps1
```

O script precisa do JDK 17 e do Android SDK (`build-tools 35`, `platforms android-35`);
por padrão usa a pasta de ferramentas local do projeto no Windows. Ele gera
`ficta/android/dist/ficta-0.9.6.apk`, assinado com o keystore local de demonstração. O
WebView carrega `assets/www` pela origem virtual
`https://appassets.androidplatform.net`, sem Service Worker e sem permissão de
internet. Detalhes de assinatura, QA e limitações no `ESTADO.md`.

## Bloqueio e Face ID

Em **Ajustes › Segurança**, ative o PIN de 4 dígitos. Com o PIN ativo, o switch de
Face ID libera o botão “Desbloquear com Face ID” na tela de bloqueio, com uma
varredura visual antes de abrir o app. Se o Face ID for ativado antes do PIN, o Ficta
abre a criação do PIN e liga os dois juntos.

Tudo é simulado: nenhuma câmera é acessada e o PIN fica apenas no `localStorage`
deste aparelho, sem criptografia. Serve para a encenação, não para segredos reais.

## Controles escondidos

Não existem botões visíveis de edição nas telas principais. Os gestos são discretos,
pensados para não quebrar a encenação:

- toque **três vezes** ou **segure** um saldo, token, posição ou métrica para editar;
- segure “Minhas contas” (ou “Suas contas”) para abrir outra conta;
- segure o título “Carteira” para cadastrar um token;
- toque no perfil no topo da Carteira para abrir a conta e o atalho de Face ID;
- o cartão **Dinheiro** abre o saldo em caixa;
- o ícone de gráfico abre a alocação da carteira;
- o título **Tokens ›** leva ao Mercado;
- o FAB central da barra abre as ações rápidas.

## Offline e privacidade

- Sem build, sem bibliotecas, sem fontes baixadas da rede e sem CDNs. A fonte SF Pro
  vai embutida no projeto (`fonts/sf-pro-var.woff2`). SF Pro é uma fonte proprietária
  da Apple; aqui ela é usada localmente, sem CDN e sem afiliação com a Apple.
- Todos os dados ficam no `localStorage` (`ficta_state_v1`) do próprio aparelho.
- O service worker (`ficta-v0.9.6`) guarda o app, a fonte, os cinco manifests, os
  ícones e a imagem de divulgação para abrir sem internet.
- O Face ID é uma simulação visual: nenhuma câmera, biometria ou permissão do
  aparelho é usada.
- Os 483 ícones de criptomoedas do pacote CC0 `cryptocurrency-icons` estão
  embutidos no código, não são baixados em tempo de execução.

## Aviso

O Ficta é um simulador de entretenimento. Nenhum saldo, cartão, cotação, pedido ou
notificação é real. O app não conecta com bancos, exchanges ou gateways de pagamento.
Não use para enganar outras pessoas.

Nome, marca, textos e código são próprios. O visual foi inspirado no estilo de apps
de finanças modernos, sem reutilizar logo, arte ou código de terceiros.
