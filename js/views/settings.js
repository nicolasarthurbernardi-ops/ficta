// Ficta — Configurações: identidade, segurança, dados e ajuda

import {
  getState, save, resetAll, exportJSON, importJSON, createState, CARD_THEMES,
  bankTotal, fmtMoney, accountById, CURRENT_VERSION,
} from '../store.js';
import {
  topbar, icon, esc, openSheet, openConfirm, toast, errorIn, downloadBlob,
} from '../ui.js';
import { APP_ICONS, applyAppIcon, installFlow, isInstalled, canPromptInstall, isAndroid } from '../pwa.js';

function refresh() { document.dispatchEvent(new CustomEvent('ficta:refresh')); }

export function settingsView() {
  const s = getState();
  const p = s.profile;
  const chk = accountById('checking') || s.accounts[0];
  const lockOn = !!p.lockEnabled;
  const faceOn = !!p.faceIdEnabled;
  const appIcon = APP_ICONS.some((item) => item.id === p.appIcon) ? p.appIcon : 'azul';
  const appIconLabel = APP_ICONS.find((item) => item.id === appIcon).label;
  const installed = isInstalled();
  const canInstall = canPromptInstall();
  const nativeApp = !!window.__FICTA_NATIVE__;
  const android = isAndroid();
  const apkUrl = `https://github.com/nicolasarthurbernardi-ops/ficta/releases/download/v${CURRENT_VERSION}/ficta-${CURRENT_VERSION}.apk`;

  const html = `
    ${topbar({ title: 'Configurações', back: true })}
    <div class="page">
      <h1 class="h1" style="margin-top:4px">Ajustes</h1>
      <p class="small muted mt-8" style="line-height:1.5;font-weight:500">Seu banco, suas regras. Nada aqui sai deste aparelho.</p>

      <div class="settings-title">Aplicativo</div>
      <div class="settings-block">
        <button type="button" class="app-preview" data-app-preview>
          <img class="app-preview-img" src="assets/ficta-no-celular-thumb.jpg" alt="Prévia do Ficta em um celular" width="76" height="92" loading="lazy">
          <span class="app-preview-body">
            <strong>Ficta no celular</strong>
            <span class="app-preview-sub">Imagem de divulgação com a Carteira aberta.</span>
            <span class="app-preview-link">Abrir imagem ${icon('arrowUpRight', 13)}</span>
          </span>
        </button>

        <div class="app-icon-picker">
          <div class="app-icon-head"><span>Imagem do app</span><small data-app-icon-label>${appIconLabel}</small></div>
          <div class="app-icon-grid" role="group" aria-label="Escolher a imagem do app">
            ${APP_ICONS.map((item) => `<button type="button" class="app-icon-opt ${item.id === appIcon ? 'sel' : ''}" data-app-icon="${item.id}" aria-pressed="${item.id === appIcon ? 'true' : 'false'}">
              <img src="icons/app-${item.id}-180.png" alt="" width="56" height="56" loading="lazy">
              <span>${item.label}</span>
            </button>`).join('')}
          </div>
        </div>

        ${installed
          ? `<div class="install-done">${icon('check', 18)}<span><strong>App instalado</strong><small>${nativeApp ? 'Versão Android, sem navegador.' : 'Abrindo sem a barra do navegador.'}</small></span></div>`
          : `<button class="btn btn-primary btn-block" data-install>${icon(canInstall ? 'download' : 'share', 17)} ${canInstall ? 'Instalar o Ficta' : 'Como instalar no celular'}</button>`}
        ${android && !nativeApp ? `<a class="btn btn-ghost btn-block" style="margin-top:10px" href="${apkUrl}" target="_blank" rel="noopener">${icon('download', 17)} Baixar o APK (Android 9+)</a>` : ''}
        <p class="sheet-note" style="padding:0 4px">${nativeApp ? 'No app Android, a imagem escolhida atualiza o ícone na tela inicial.' : 'O ícone vale para a próxima instalação. Se o Ficta já está na tela de início, remova e adicione de novo para atualizar a imagem.'}</p>
      </div>

      <div class="settings-title">Identidade do banco</div>
      <div class="settings-block">
        <div class="mini-card theme-${esc(p.cardTheme)}" data-mini-card>
          <div class="card-top"><span class="card-bank" data-mini-bank>${esc(p.bankName)}</span><span class="card-chip"></span></div>
          <div class="mc-value" data-mini-value>${fmtMoney(bankTotal())}</div>
          <div class="mc-foot"><span>${esc(String(p.name).toUpperCase())}</span><span>FICTA PAY</span></div>
        </div>
        <div class="list-card">
          <div class="row row-static" style="display:block">
            <label class="field"><span>Seu nome</span><input id="set-name" value="${esc(p.name)}" maxlength="30" autocomplete="off"></label>
          </div>
          <div class="row row-static" style="display:block">
            <label class="field"><span>Nome do banco</span><input id="set-bank" value="${esc(p.bankName)}" maxlength="24" autocomplete="off"></label>
          </div>
          <div class="row row-static" style="display:block">
            <label class="field"><span>Moeda</span>
              <select id="set-currency">
                <option value="BRL" ${p.currency === 'BRL' ? 'selected' : ''}>Real brasileiro (R$)</option>
                <option value="USD" ${p.currency === 'USD' ? 'selected' : ''}>Dólar americano (US$)</option>
                <option value="EUR" ${p.currency === 'EUR' ? 'selected' : ''}>Euro (€)</option>
              </select>
            </label>
          </div>
        </div>
        <div>
          <p class="field" style="margin-bottom:8px"><span>Tema do cartão</span></p>
          <div class="swatches" data-swatches>
            ${CARD_THEMES.map((t) => `<button type="button" class="swatch bg-${t.id} ${t.id === p.cardTheme ? 'sel' : ''}" data-theme="${t.id}" aria-label="Tema ${t.label}"></button>`).join('')}
          </div>
        </div>
        <button class="btn btn-primary btn-block" data-save-identity>Salvar identidade</button>
        <p class="sheet-note" style="text-align:center">A moeda muda só o símbolo — os números continuam fictícios.</p>
      </div>

      <div class="settings-title">Segurança</div>
      <div class="list-card">
        <div class="row row-static">
          <span class="acct-ic">${icon('lock', 19)}</span>
          <span class="row-main"><span class="row-title">Bloqueio por PIN</span><span class="row-sub">${lockOn ? 'Ativo · pede PIN ao abrir o app' : 'Desativado'}</span></span>
          <button class="switch ${lockOn ? 'on' : ''}" data-pin-toggle aria-label="Alternar bloqueio por PIN"></button>
        </div>
        <div class="row row-static">
          <span class="acct-ic">${icon('faceId', 19)}</span>
          <span class="row-main"><span class="row-title">Face ID</span><span class="row-sub">${faceOn && lockOn ? 'Ativo · desbloqueio simulado' : lockOn ? 'Desbloqueio simulado, sem câmera' : 'Crie um PIN para ativar'}</span></span>
          <button class="switch ${faceOn && lockOn ? 'on' : ''}" data-face-toggle aria-label="Alternar Face ID"></button>
        </div>
        ${lockOn ? `<button class="row" data-pin-change>
          <span class="acct-ic">${icon('pencil', 18)}</span>
          <span class="row-main"><span class="row-title">Trocar PIN</span><span class="row-sub">4 dígitos, guardados localmente</span></span>
          ${icon('chevronRight', 18)}
        </button>
        <button class="row" data-lock-now>
          <span class="acct-ic">${icon('lock', 18)}</span>
          <span class="row-main"><span class="row-title">Bloquear agora</span><span class="row-sub">Mostra a tela de bloqueio</span></span>
          ${icon('chevronRight', 18)}
        </button>` : ''}
      </div>
      <p class="sheet-note" style="padding:8px 4px 0">O PIN é uma trava simples de interface, sem criptografia — serve para a brincadeira, não para segredos reais. O Face ID também é simulado: nenhuma câmera é acessada.</p>

      <div class="settings-title">Seus dados</div>
      <div class="list-card">
        <button class="row" data-export>
          <span class="acct-ic">${icon('download', 18)}</span>
          <span class="row-main"><span class="row-title">Exportar backup</span><span class="row-sub">Baixa um arquivo .json com tudo</span></span>
          ${icon('chevronRight', 18)}
        </button>
        <button class="row" data-import>
          <span class="acct-ic">${icon('arrowDown', 18)}</span>
          <span class="row-main"><span class="row-title">Importar backup</span><span class="row-sub">Substitui os dados atuais</span></span>
          ${icon('chevronRight', 18)}
        </button>
        <button class="row" data-restore>
          <span class="acct-ic">${icon('refresh', 18)}</span>
          <span class="row-main"><span class="row-title">Restaurar dados de exemplo</span><span class="row-sub">Recomeça com o banco Ficta e valores cheios</span></span>
          ${icon('chevronRight', 18)}
        </button>
        <button class="row" data-wipe>
          <span class="acct-ic">${icon('trash', 18)}</span>
          <span class="row-main"><span class="row-title">Apagar tudo</span><span class="row-sub">Remove os dados e volta ao início</span></span>
          ${icon('chevronRight', 18)}
        </button>
      </div>
      <input type="file" accept="application/json,.json" data-import-file hidden>

      <div class="settings-title">Ajuda</div>
      <div class="about-box">
        <div class="kbd-hint">
          <span class="triple-badge">${icon('pencil', 13)}</span>
          <span><b>Edição discreta:</b> saldos, posições, tokens e métricas aceitam ajustes por gestos na própria tela.</span>
        </div>
        <div class="kbd-hint">
          <span class="triple-badge">${icon('eye', 13)}</span>
          <span><b>Privacidade:</b> o olho na tela inicial esconde os saldos do banco. O histórico, o mercado e as notificações são gerados aqui.</span>
        </div>
        <div class="about-row"><span>Versão</span><strong>${CURRENT_VERSION} · protótipo</strong></div>
        <div class="about-row"><span>Armazenamento</span><strong>localStorage</strong></div>
        <div class="about-row"><span>Rede</span><strong>nenhuma após carregar</strong></div>
        <div class="about-row"><span>Contas reais</span><strong>não conecta</strong></div>
        <p>O Ficta é um simulador de entretenimento. Todos os saldos, cartões, cotações, pedidos e notificações são fictícios e não movimentam dinheiro de verdade.</p>
        <p style="color:var(--muted)">Nome, marca, textos e código próprios. O visual foi inspirado no estilo do LarpBank, sem usar logo, arte ou marca de terceiros.</p>
      </div>
      <p class="marquee-note">${icon('shield', 13)} ficta · feito para brincar, não para enganar</p>
    </div>`;

  return {
    html,
    mount(root) {
      let theme = p.cardTheme;
      const miniCard = root.querySelector('[data-mini-card]');
      const bankInput = root.querySelector('#set-bank');
      const nameInput = root.querySelector('#set-name');

      // Aplicativo: prévia da imagem, troca do ícone e instalação
      const iconButtons = [...root.querySelectorAll('[data-app-icon]')];
      iconButtons.forEach((btn) => {
        btn.onclick = () => {
          const id = applyAppIcon(btn.dataset.appIcon);
          p.appIcon = id;
          save();
          iconButtons.forEach((item) => {
            const on = item === btn;
            item.classList.toggle('sel', on);
            item.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
          const meta = APP_ICONS.find((item) => item.id === id);
          const label = root.querySelector('[data-app-icon-label]');
          if (label && meta) label.textContent = meta.label;
          toast(`Imagem do app: ${meta ? meta.label : 'Azul'}`, { iconName: 'check' });
        };
      });
      root.querySelector('[data-app-preview]').onclick = openMockupSheet;
      const installBtn = root.querySelector('[data-install]');
      if (installBtn) installBtn.onclick = installFlow;

      // prévia ao vivo
      bankInput.addEventListener('input', () => { root.querySelector('[data-mini-bank]').textContent = bankInput.value || 'Seu banco'; });
      nameInput.addEventListener('input', () => {
        const foot = miniCard.querySelector('.mc-foot span');
        if (foot) foot.textContent = (nameInput.value || 'Você').toUpperCase().slice(0, 22);
      });
      root.querySelectorAll('[data-theme]').forEach((b) => {
        b.onclick = () => {
          theme = b.dataset.theme;
          root.querySelectorAll('[data-theme]').forEach((x) => x.classList.toggle('sel', x === b));
          miniCard.className = `mini-card theme-${theme}`;
        };
      });

      root.querySelector('[data-save-identity]').onclick = () => {
        const name = nameInput.value.trim();
        const bank = bankInput.value.trim();
        if (!name) return toast('Informe seu nome', { iconName: 'info', tone: 'warn' });
        if (!bank) return toast('Informe o nome do banco', { iconName: 'info', tone: 'warn' });
        p.name = name.slice(0, 30);
        p.bankName = bank.slice(0, 24);
        p.currency = root.querySelector('#set-currency').value;
        p.cardTheme = theme;
        save();
        toast('Identidade salva', { iconName: 'check' });
        refresh();
      };

      // PIN
      root.querySelector('[data-pin-toggle]').onclick = () => {
        if (p.lockEnabled) {
          p.lockEnabled = false;
          p.faceIdEnabled = false;
          save();
          toast('Bloqueio por PIN desativado', { iconName: 'lock' });
          refresh();
        } else {
          openPinSheet('Criar PIN', 'Escolha 4 dígitos para desbloquear o Ficta.', (pin) => {
            p.lockPin = pin;
            p.lockEnabled = true;
            save();
            toast('PIN ativado', { iconName: 'lock' });
            refresh();
          });
        }
      };
      const faceToggle = root.querySelector('[data-face-toggle]');
      if (faceToggle) faceToggle.onclick = () => {
        if (!p.lockEnabled || !p.lockPin) {
          openPinSheet('Criar PIN e Face ID', 'O Face ID usa um PIN de reserva. Escolha 4 dígitos.', (pin) => {
            p.lockPin = pin;
            p.lockEnabled = true;
            p.faceIdEnabled = true;
            save();
            toast('PIN e Face ID ativados', { iconName: 'faceId' });
            refresh();
          });
          return;
        }
        p.faceIdEnabled = !p.faceIdEnabled;
        save();
        toast(p.faceIdEnabled ? 'Face ID ativado' : 'Face ID desativado', { iconName: 'faceId' });
        refresh();
      };
      const changePin = root.querySelector('[data-pin-change]');
      if (changePin) changePin.onclick = () => openPinSheet('Trocar PIN', 'Digite os 4 novos dígitos.', (pin) => {
        p.lockPin = pin;
        save();
        toast('PIN atualizado', { iconName: 'lock' });
      });
      const lockNow = root.querySelector('[data-lock-now]');
      if (lockNow) lockNow.onclick = () => document.dispatchEvent(new CustomEvent('ficta:lock'));

      // Dados
      root.querySelector('[data-export]').onclick = () => {
        const blob = new Blob([exportJSON()], { type: 'application/json' });
        downloadBlob(`ficta-backup-${new Date().toISOString().slice(0, 10)}.json`, blob);
        toast('Backup exportado', { iconName: 'download' });
      };

      const fileInput = root.querySelector('[data-import-file]');
      root.querySelector('[data-import]').onclick = () => fileInput.click();
      fileInput.onchange = async () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) return;
        try {
          const text = await file.text();
          importJSON(text);
          toast('Backup importado', { iconName: 'check' });
          location.hash = '#/bank';
          location.reload();
        } catch (e) {
          toast('Arquivo inválido', { iconName: 'info', tone: 'warn' });
        }
      };

      root.querySelector('[data-restore]').onclick = () => {
        openConfirm({
          title: 'Restaurar dados de exemplo?',
          text: 'Seu banco atual será substituído por uma conta Ficta novinha, com 90 dias de extrato e valores de demonstração.',
          confirmLabel: 'Restaurar',
          danger: true,
          onConfirm: () => {
            resetAll();
            createState({ name: 'Você', bankName: 'Ficta', currency: 'BRL', startingBalance: 50000 });
            location.hash = '#/bank';
            location.reload();
          },
        });
      };

      root.querySelector('[data-wipe]').onclick = () => {
        openConfirm({
          title: 'Apagar tudo?',
          text: 'Contas, tokens, pedidos, notificações e configurações serão apagados deste aparelho. Não dá para desfazer.',
          confirmLabel: 'Apagar tudo',
          danger: true,
          onConfirm: () => {
            resetAll();
            location.hash = '';
            location.reload();
          },
        });
      };
    },
  };
}

function openMockupSheet() {
  openSheet({
    title: 'Ficta no celular',
    subtitle: 'Imagem de divulgação · dados fictícios',
    className: 'app-shot-sheet',
    body: `<img class="app-shot-full" src="assets/ficta-no-celular.jpg" alt="O Ficta em um iPhone, com a Carteira aberta e o ícone azul do app." width="1600" height="2000">
      <p class="sheet-note">A carteira e os valores da imagem são de demonstração. Nada ali é real.</p>`,
    footer: `<a class="btn btn-ghost btn-block" href="assets/ficta-no-celular.jpg" download="ficta-no-celular.jpg">${icon('download', 17)} Baixar imagem</a>`,
  });
}

function openPinSheet(title, subtitle, onSave) {
  openSheet({
    title,
    subtitle,
    body: `<label class="field"><span>PIN de 4 dígitos</span><input id="pin-value" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="••••" style="letter-spacing:.4em;font-size:20px;text-align:center"></label>
      <label class="field"><span>Repita o PIN</span><input id="pin-confirm" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="••••" style="letter-spacing:.4em;font-size:20px;text-align:center"></label>
      <p class="sheet-note">Guardado localmente, sem criptografia. Se esquecer, dá para limpar os dados do site.</p>`,
    footer: `<button class="btn btn-primary btn-block" data-save>Confirmar PIN</button>`,
    onMount(scope, close) {
      const a = scope.querySelector('#pin-value');
      const b = scope.querySelector('#pin-confirm');
      [a, b].forEach((inp) => inp.addEventListener('input', () => { inp.value = inp.value.replace(/\D/g, '').slice(0, 4); }));
      scope.querySelector('[data-save]').onclick = () => {
        if (!/^\d{4}$/.test(a.value)) return errorIn(scope, 'O PIN precisa ter 4 dígitos.');
        if (a.value !== b.value) return errorIn(scope, 'Os PINs não conferem.');
        close();
        onSave(a.value);
      };
    },
  });
}
