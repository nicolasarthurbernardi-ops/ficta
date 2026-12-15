// Ficta — núcleo: rotas, shell, onboarding, bloqueio, drawer e PWA

import {
  getState, createState, completeOldPending, completeAutoPending, CURRENT_VERSION, parseMoney, unreadNotifications,
} from './store.js';
import {
  icon, esc, topbar, wordmark, openSheet, closeSheet,
} from './ui.js';
import { bankHome, accountsView, accountView, transactionsView, transferView } from './views/bank.js';
import { cryptoHome, openQuickActions } from './views/crypto.js';
import { stocksHome } from './views/stocks.js';
import { pnlView } from './views/pnl.js';
import { ecomHome } from './views/ecom.js';
import { notifyView } from './views/notify.js';
import { settingsView } from './views/settings.js';
import { initPwa, applyAppIcon, installFlow, isInstalled, isAndroid, isIos } from './pwa.js';

initPwa();

const device = document.getElementById('device');
device.innerHTML = '<main id="view" class="view" tabindex="-1"></main><nav id="tabbar" class="tabbar" hidden aria-label="Navegação principal"></nav>';
const viewEl = document.getElementById('view');
const tabbar = document.getElementById('tabbar');

const ROUTES = {
  bank: { mode: 'bank', active: 'bank', render: bankHome },
  accounts: { mode: 'bank', active: 'accounts', render: accountsView },
  account: { mode: 'bank', active: 'accounts', render: (param) => accountView(param) },
  transactions: { mode: 'bank', active: 'bank', render: transactionsView },
  transfer: { mode: 'bank', active: 'transfer', render: () => transferView({ mode: 'transfer' }) },
  pay: { mode: 'bank', active: 'pay', render: () => transferView({ mode: 'pay' }) },
  crypto: { mode: 'crypto', active: 'crypto', render: cryptoHome },
  stocks: { mode: 'stocks', active: 'stocks', render: stocksHome },
  pnl: { mode: 'pnl', active: null, render: pnlView },
  ecom: { mode: 'ecom', active: 'ecom', render: ecomHome },
  notify: { mode: 'notify', active: null, render: notifyView },
  settings: { mode: 'settings', active: null, render: settingsView },
};

// No banco, a barra imita as quatro abas do LarpBank; no resto do Ficta ela
// continua sendo a navegação principal do simulador.
const TABS_MAIN = [
  { id: 'bank', label: 'Início', iconName: 'home', route: '#/bank' },
  { id: 'crypto', label: 'Cripto', iconName: 'bitcoin', route: '#/crypto' },
  { id: 'stocks', label: 'Ações', iconName: 'chart', route: '#/stocks' },
  { id: 'ecom', label: 'Loja', iconName: 'bag', route: '#/ecom' },
];
const TABS_BANK = [
  { id: 'bank', label: 'Início', iconName: 'home', route: '#/bank' },
  { id: 'accounts', label: 'Contas', iconName: 'card', route: '#/accounts' },
  { id: 'transfer', label: 'Transferências', iconName: 'swap', route: '#/transfer' },
  { id: 'pay', label: 'Pagar', iconName: 'send', route: '#/pay' },
];
const BANK_ROUTES = new Set(['bank', 'accounts', 'account', 'transactions', 'transfer', 'pay']);

// No LarpBank só cripto (e o PnL, que também é trading) fica no preto;
// banco, ações, loja e utilitários usam o fundo claro.
const DARK_MODES = new Set(['crypto', 'pnl', 'onboard', 'lock']);

const MODE_THEME_COLOR = {
  crypto: '#050506',
  pnl: '#050506',
  onboard: '#07145C',
  lock: '#07145C',
  stocks: '#FFFFFF',
  ecom: '#FFFFFF',
};

const DRAWER_ITEMS = [
  { id: 'bank', route: '#/bank', label: 'Início', desc: 'contas e cartão', iconName: 'home', tone: 'blue', match: ['bank', 'accounts', 'account', 'transactions', 'transfer', 'pay'] },
  { id: 'crypto', route: '#/crypto', label: 'Cripto', desc: 'carteira e mercado', iconName: 'bitcoin', tone: 'lav', match: ['crypto'] },
  { id: 'stocks', route: '#/stocks', label: 'Ações', desc: 'corretora', iconName: 'chart', tone: 'green', match: ['stocks'] },
  { id: 'pnl', route: '#/pnl', label: 'Cartões PnL', desc: 'imagem de resultado', iconName: 'card', tone: 'amber', match: ['pnl'] },
  { id: 'ecom', route: '#/ecom', label: 'E-commerce', desc: 'painel de vendas', iconName: 'bag', tone: 'pink', match: ['ecom'] },
  { id: 'notify', route: '#/notify', label: 'Notificações', desc: 'avisos e rajada', iconName: 'bell', tone: 'sky', match: ['notify'] },
  { id: 'settings', route: '#/settings', label: 'Configurações', desc: 'identidade e dados', iconName: 'settings', tone: 'slate', match: ['settings'] },
];

// Menu agrupado por área, como as seções FINANCE / TRADING do LarpBank.
const DRAWER_SECTIONS = [
  { label: 'Financeiro', ids: ['bank', 'crypto'] },
  { label: 'Investimentos', ids: ['stocks', 'pnl'] },
  { label: 'Negócios', ids: ['ecom', 'notify'] },
  { label: 'Sistema', ids: ['settings'] },
];

let locked = false;
let cleanup = null;
let currentRoute = { name: 'bank', param: null };
let activeTab = 'bank';
let navStack = [];
let suppressPush = false;
let lockTimer = null;
let drawerLayer = null;
let drawerPushed = false;

/* ------------------------------------------------------------------ */
/* Utilidades de rota                                                  */
/* ------------------------------------------------------------------ */

function currentHash() { return location.hash || '#/bank'; }

function parseRoute() {
  const raw = (location.hash || '#/bank').replace(/^#\/?/, '');
  const [path] = raw.split('?');
  const parts = path.split('/').filter(Boolean);
  return { name: parts[0] || 'bank', param: parts[1] || null };
}

function navigate(hash) {
  if (!hash) return;
  if (currentHash() === hash) {
    viewEl.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  location.hash = hash;
}

function goBack() {
  if (navStack.length > 1) {
    navStack.pop();
    const target = navStack[navStack.length - 1];
    suppressPush = true;
    if (currentHash() === target) {
      suppressPush = false;
      renderView();
    } else {
      location.hash = target;
    }
  } else {
    navigate('#/bank');
  }
}

/* ------------------------------------------------------------------ */
/* Tabbar e drawer                                                     */
/* ------------------------------------------------------------------ */

function renderTabbar(active) {
  activeTab = active;
  const bank = BANK_ROUTES.has(currentRoute.name);
  const tabs = bank ? TABS_BANK : TABS_MAIN;
  const showFab = currentRoute.name === 'crypto';
  tabbar.dataset.context = bank ? 'bank' : 'main';
  tabbar.dataset.fab = showFab ? 'true' : 'false';
  const fab = `<button type="button" class="tab-fab" data-tab-fab aria-label="Ações rápidas">${icon('swap', 24)}</button>`;
  if (showFab) {
    tabbar.innerHTML = fab;
    const fabBtn = tabbar.querySelector('[data-tab-fab]');
    if (fabBtn) fabBtn.onclick = () => openQuickActions();
    return;
  }
  tabbar.innerHTML = tabs.map((t) => `<button class="tab ${active === t.id ? 'active' : ''}" data-go="${t.route}" aria-label="${t.label}" ${active === t.id ? 'aria-current="page"' : ''}>
    <span class="tab-ic">${icon(t.iconName, 20)}</span><span>${t.label}</span>
  </button>`).join('');
}

function closeDrawer() {
  if (!drawerLayer) return;
  const el = drawerLayer;
  drawerLayer = null;
  el.classList.remove('open');
  document.removeEventListener('keydown', drawerKeyHandler);
  setTimeout(() => el.remove(), 300);
}

function drawerKeyHandler(e) {
  if (e.key === 'Escape') closeDrawer();
}

function openDrawer() {
  if (drawerLayer) return;
  const s = getState();
  if (!s) return;
  const unread = unreadNotifications();
  const initial = String(s.profile.name || 'Você').trim().charAt(0).toUpperCase() || 'F';
  const itemById = Object.fromEntries(DRAWER_ITEMS.map((it) => [it.id, it]));
  const downloadLabel = isAndroid() ? 'Baixar o APK para Android' : isIos() ? 'Instalar no iPhone ou iPad' : 'Baixar o app no celular';
  const layer = document.createElement('div');
  layer.className = 'drawer-layer';
  layer.innerHTML = `<aside class="drawer" role="dialog" aria-modal="true" aria-label="Menu">
    <div class="drawer-head">
      ${wordmark(false)}
      <button class="icon-btn" data-drawer-close aria-label="Fechar menu">${icon('close', 20)}</button>
    </div>
    <button class="drawer-profile" data-go="#/settings">
      <span class="drawer-avatar" aria-hidden="true">${esc(initial)}</span>
      <span class="drawer-profile-main">
        <strong>${esc(s.profile.name)}</strong>
        <small>${esc(s.profile.bankName)} · conta fictícia</small>
      </span>
      ${icon('chevronRight', 17)}
    </button>
    <nav class="drawer-nav">
      ${DRAWER_SECTIONS.map((sec) => `<div class="drawer-label">${sec.label}</div>
        ${sec.ids.map((id) => itemById[id]).filter(Boolean).map((it) => `<button class="drawer-item ${it.match.includes(currentRoute.name) ? 'active' : ''}" data-go="${it.route}" data-tone="${it.tone}">
          ${icon(it.iconName, 19)}
          <span>${it.label}</span>
          ${it.id === 'notify' && unread ? `<small class="drawer-count" aria-label="${unread} não lida${unread > 1 ? 's' : ''}">${unread}</small>` : ''}
        </button>`).join('')}`).join('')}
    </nav>
    <div class="drawer-foot">
      ${isInstalled() ? '' : `<button class="drawer-install" data-install-app>${icon('download', 15)} Instalar o Ficta</button>`}
      ${window.__FICTA_NATIVE__ ? '' : `<a class="drawer-download" href="baixar.html">${icon('download', 14)} ${downloadLabel}</a>`}
      <span class="drawer-badge">${icon('shield', 15)} 100% fictício · 100% local</span>
      <p>Simulador para LARP, RPG de mesa, conteúdo e diversão. Nenhum valor é real e nada é enviado para a internet.</p>
      <p style="opacity:.75">Ficta ${CURRENT_VERSION} · protótipo</p>
    </div>
  </aside>`;
  document.body.appendChild(layer);
  drawerLayer = layer;
  requestAnimationFrame(() => layer.classList.add('open'));
  const drawerInstall = layer.querySelector('[data-install-app]');
  if (drawerInstall) drawerInstall.onclick = () => { closeDrawer(); installFlow(); };
  layer.addEventListener('click', (e) => {
    if (e.target === layer) { closeDrawer(); return; }
    if (e.target.closest('[data-drawer-close]')) { closeDrawer(); return; }
    const go = e.target.closest('[data-go]');
    if (go) {
      closeDrawer();
      navigate(go.dataset.go);
    }
  });
  document.addEventListener('keydown', drawerKeyHandler);
}
document.addEventListener('ficta:escape', () => {
  closeDrawer();
  document.querySelectorAll('.lock-preview').forEach((el) => el.remove());
});

/* ------------------------------------------------------------------ */
/* Render principal                                                    */
/* ------------------------------------------------------------------ */

function setMode(mode) {
  device.dataset.mode = mode;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', MODE_THEME_COLOR[mode] || '#EEF3FB');
}

function stopCleanup() {
  if (cleanup) {
    try { cleanup(); } catch (e) { /* noop */ }
    cleanup = null;
  }
}

function errorView(err) {
  console.error(err);
  return `<div class="page" style="padding-top:40px;text-align:center">
    <h1 class="h1">Ops, algo saiu do trilho.</h1>
    <p class="muted mt-8" style="line-height:1.5">O Ficta encontrou um erro ao desenhar esta tela. Seus dados continuam salvos neste aparelho.</p>
    <button class="btn btn-primary mt-20" data-go="#/bank">Voltar ao início</button>
  </div>`;
}

function renderView({ preserveScroll = false } = {}) {
  stopCleanup();
  const state = getState();

  if (!state) {
    setMode('onboard');
    tabbar.hidden = true;
    tabbar.innerHTML = '';
    viewEl.innerHTML = onboardingHtml();
    mountOnboarding();
    viewEl.scrollTop = 0;
    return;
  }

  if (locked) {
    renderLock();
    return;
  }

  const { name, param } = parseRoute();
  if (name === 'onboard') {
    suppressPush = true;
    location.hash = '#/bank';
    return;
  }
  const route = ROUTES[name] || ROUTES.bank;
  const routeChanged = currentRoute.name !== name || currentRoute.param !== param;
  currentRoute = { name, param };
  setMode(route.mode);
  tabbar.hidden = false;
  const scroll = preserveScroll ? viewEl.scrollTop : 0;
  let result;
  try {
    result = route.render(param);
  } catch (err) {
    result = { html: topbar({ dark: DARK_MODES.has(route.mode) }) + errorView(err) };
  }
  viewEl.innerHTML = result.html;
  viewEl.classList.remove('view-enter');
  if (routeChanged) {
    void viewEl.offsetWidth;
    viewEl.classList.add('view-enter');
  }
  renderTabbar(route.active);
  try {
    if (result.mount) cleanup = result.mount(viewEl) || null;
  } catch (err) {
    console.error(err);
  }
  viewEl.scrollTop = preserveScroll ? scroll : 0;
}

function dismissOverlays() {
  closeSheet(true);
  document.querySelectorAll('.lock-preview').forEach((el) => el.remove());
}

function onHashChange() {
  const h = currentHash();
  // navegar (inclusive pelo botão voltar do navegador) fecha sheets e prévias abertos
  dismissOverlays();
  if (suppressPush) {
    suppressPush = false;
  } else if (navStack[navStack.length - 1] !== h) {
    navStack.push(h);
  }
  renderView();
}

/* ------------------------------------------------------------------ */
/* Cliques globais                                                     */
/* ------------------------------------------------------------------ */

document.addEventListener('click', (e) => {
  const target = e.target instanceof Element ? e.target : null;
  if (!target) return;

  const go = target.closest('[data-go], [data-route]');
  if (go) {
    const hash = go.dataset.go || go.dataset.route;
    if (go.closest('.drawer-layer')) return; // drawer trata e fecha
    navigate(hash);
    return;
  }
  if (target.closest('[data-back]')) { goBack(); return; }
  if (target.closest('[data-open-menu]')) { openDrawer(); return; }
});

document.addEventListener('ficta:refresh', () => renderView({ preserveScroll: true }));
document.addEventListener('ficta:lock', () => {
  if (getState()) {
    locked = true;
    renderView();
  }
});

/* ------------------------------------------------------------------ */
/* Onboarding                                                          */
/* ------------------------------------------------------------------ */

const CURRENCY_PREFIX = { BRL: 'R$', USD: 'US$', EUR: '€' };

function onboardingHtml() {
  return `<div class="onboard">
    <div class="onboard-top">
      ${wordmark(true)}
      <span class="tag-local">100% fictício</span>
    </div>
    <h1>Crie seu banco<br><em>dos sonhos.</em></h1>
    <p class="lead">Conta, cartão, cripto, ações, loja e notificações que parecem reais. Nada disso é real — e tudo fica só neste aparelho.</p>

    <div class="onboard-form">
      <div class="row-2">
        <label class="field"><span>Seu nome</span><input id="ob-name" placeholder="Como te chamar" maxlength="30" autocomplete="off"></label>
        <label class="field"><span>Nome do banco</span><input id="ob-bank" value="Ficta" maxlength="24" autocomplete="off"></label>
      </div>
      <label class="field"><span>Saldo inicial</span>
        <div class="input-money"><span data-ob-prefix>R$</span><input id="ob-balance" inputmode="decimal" value="50.000,00" autocomplete="off"></div>
      </label>
      <div class="presets" data-presets>
        <button type="button" class="preset" data-bal="0">R$ 0</button>
        <button type="button" class="preset" data-bal="5000">R$ 5 mil</button>
        <button type="button" class="preset on" data-bal="50000">R$ 50 mil</button>
        <button type="button" class="preset" data-bal="500000">R$ 500 mil</button>
        <button type="button" class="preset" data-bal="1000000">R$ 1 milhão</button>
      </div>
      <label class="field"><span>Moeda</span>
        <select id="ob-currency">
          <option value="BRL">Real brasileiro (R$)</option>
          <option value="USD">Dólar americano (US$)</option>
          <option value="EUR">Euro (€)</option>
        </select>
      </label>
      <p class="form-error" data-ob-error></p>
      <button type="button" class="btn btn-primary btn-block" data-start>Entrar no meu banco</button>
    </div>

    <div class="disclaimer">
      ${icon('shield', 17)}
      <span>Tudo aqui é simulado: saldos, cartões, mercado, loja e notificações. O Ficta não conecta a bancos reais, não movimenta dinheiro e não envia seus dados para lugar nenhum.</span>
    </div>
    <div class="onboard-foot" style="text-align:center">
      <button type="button" class="text-btn" data-tour>Ver o que tem dentro ${icon('chevronRight', 12)}</button>
      <div style="margin-top:12px"><a class="text-btn" href="baixar.html">${icon('download', 12)} ${isAndroid() ? 'Baixar o APK para Android' : isIos() ? 'Instalar no iPhone ou iPad' : 'Baixar o app no celular'}</a></div>
    </div>
  </div>`;
}

function mountOnboarding() {
  const nameInput = viewEl.querySelector('#ob-name');
  const balanceInput = viewEl.querySelector('#ob-balance');
  const currencySel = viewEl.querySelector('#ob-currency');
  const prefix = viewEl.querySelector('[data-ob-prefix]');
  const errorEl = viewEl.querySelector('[data-ob-error]');
  const presets = viewEl.querySelector('[data-presets]');

  const showError = (msg) => {
    errorEl.textContent = msg;
    errorEl.classList.add('show');
    setTimeout(() => errorEl.classList.remove('show'), 4000);
  };

  const PRESET_SUFFIX = { 0: '0', 5000: '5 mil', 50000: '50 mil', 500000: '500 mil', 1000000: '1 milhão' };
  const fmtPresetValue = (num) => num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const paintPresets = () => {
    const cur = currencySel.value;
    prefix.textContent = CURRENCY_PREFIX[cur];
    presets.querySelectorAll('[data-bal]').forEach((b) => {
      b.textContent = `${CURRENCY_PREFIX[cur]} ${PRESET_SUFFIX[b.dataset.bal] || b.dataset.bal}`;
    });
  };

  presets.querySelectorAll('[data-bal]').forEach((b) => {
    b.onclick = () => {
      presets.querySelectorAll('.preset').forEach((x) => x.classList.toggle('on', x === b));
      balanceInput.value = fmtPresetValue(Number(b.dataset.bal), currencySel.value);
    };
  });
  balanceInput.addEventListener('input', () => presets.querySelectorAll('.preset').forEach((x) => x.classList.remove('on')));
  currencySel.onchange = () => {
    paintPresets();
    const active = presets.querySelector('.preset.on');
    if (active) balanceInput.value = fmtPresetValue(Number(active.dataset.bal), currencySel.value);
  };

  viewEl.querySelector('.onboard-form').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
      e.preventDefault();
      viewEl.querySelector('[data-start]').click();
    }
  });

  viewEl.querySelector('[data-start]').onclick = () => {
    const name = nameInput.value.trim();
    if (!name) { showError('Me diga como você quer ser chamado.'); nameInput.focus(); return; }
    const balance = parseMoney(balanceInput.value);
    if (!Number.isFinite(balance) || balance < 0) { showError('Informe um saldo inicial válido (ou zero).'); return; }
    const bankName = viewEl.querySelector('#ob-bank').value.trim() || 'Ficta';
    createState({ name, bankName, currency: currencySel.value, startingBalance: balance });
    navStack = ['#/bank'];
    if (location.hash === '#/bank') renderView();
    else { suppressPush = true; location.hash = '#/bank'; }
  };

  viewEl.querySelector('[data-tour]').onclick = () => {
    openSheet({
      dark: true,
      title: 'O que tem dentro',
      subtitle: 'Seis apps de ficção em um só. Sem paywall.',
      body: `<div class="mini-list">
        ${[
          ['🏦', 'Banco', 'Conta corrente, poupança, cartão de crédito, PIX, extrato de 90 dias e ofertas.'],
          ['₿', 'Cripto', 'Carteira com BTC, ETH, SOL, DOGE e USDC, mercado que mexe sozinho e tokens novos.'],
          ['📈', 'Ações', 'Portfólio com gráfico por período, poder de compra e ordens de compra e venda.'],
          ['🃏', 'Cartões PnL', 'Gera uma imagem estilo exchange com par, alavancagem e PnL — marcada como simulação.'],
          ['🛍️', 'E-commerce', 'Painel de vendas com métricas editáveis, produtos, pedidos e vendas simuladas.'],
          ['🔔', 'Notificações', 'Avisos fake com contador de pedidos, som, rajada de vendas e tela de bloqueio.'],
        ].map(([e, t, d]) => `<div class="mini-item"><span class="tx-emoji">${e}</span><span class="row-main"><strong>${t}</strong><small style="line-height:1.45;display:block">${d}</small></span></div>`).join('')}
      </div>`,
      footer: `<button class="btn btn-primary btn-block" data-close>Começar</button>`,
    });
  };

  nameInput.focus({ preventScroll: true });
}

/* ------------------------------------------------------------------ */
/* Tela de bloqueio                                                    */
/* ------------------------------------------------------------------ */

function stopLockClock() {
  if (lockTimer) { clearInterval(lockTimer); lockTimer = null; }
}

function renderLock() {
  stopCleanup();
  stopLockClock();
  const s = getState();
  setMode('lock');
  tabbar.hidden = true;
  tabbar.innerHTML = '';
  const now = new Date();
  const time = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const date = now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const initial = (s.profile.bankName || 'F').trim().charAt(0).toUpperCase();
  const faceOn = !!(s.profile.faceIdEnabled && s.profile.lockEnabled);

  viewEl.innerHTML = `<div class="lock">
    <div class="lock-time" data-lock-time>${time}</div>
    <div class="lock-date" data-lock-date>${esc(date)}</div>
    <div class="lock-bank">
      <span class="lock-logo">${esc(initial)}</span>
      <strong>${esc(s.profile.bankName)}</strong>
    </div>
    <div class="lock-pad">
      <div class="lock-dots">${[0, 1, 2, 3].map(() => '<span class="lock-dot"></span>').join('')}</div>
      <div class="lock-msg" data-lock-msg role="status"></div>
      <div class="lock-keys">
        ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button class="lock-key" data-key="${n}">${n}</button>`).join('')}
        <span></span>
        <button class="lock-key" data-key="0">0</button>
        <button class="lock-key ghost" data-key="del" aria-label="Apagar">⌫</button>
      </div>
      ${faceOn ? `<button class="lock-face" data-face type="button" aria-label="Desbloquear com Face ID">
        <span class="lock-face-ic">${icon('faceId', 21)}</span>
        <span class="lock-face-label">Desbloquear com Face ID</span>
        <span class="lock-face-scan" aria-hidden="true"></span>
      </button>` : ''}
      <p class="lock-foot">${faceOn ? 'Face ID simulado · PIN local, sem criptografia' : 'PIN local, sem criptografia · simulação'}</p>
    </div>
  </div>`;

  let pin = '';
  const dots = viewEl.querySelectorAll('.lock-dot');
  const msg = viewEl.querySelector('[data-lock-msg]');

  const paint = () => dots.forEach((d, i) => d.classList.toggle('on', i < pin.length));
  const unlock = () => {
    stopLockClock();
    document.removeEventListener('keydown', lockKeyHandler);
    locked = false;
    pin = '';
    renderView();
  };
  const attempt = () => {
    if (pin === s.profile.lockPin) {
      unlock();
    } else {
      msg.textContent = 'PIN incorreto. Tente de novo.';
      pin = '';
      setTimeout(() => { paint(); }, 220);
      if (navigator.vibrate) { try { navigator.vibrate(60); } catch (e) { /* noop */ } }
    }
  };
  viewEl.querySelectorAll('[data-key]').forEach((btn) => {
    btn.onclick = () => {
      const k = btn.dataset.key;
      if (k === 'del') pin = pin.slice(0, -1);
      else if (pin.length < 4) pin += k;
      msg.textContent = '';
      paint();
      if (pin.length === 4) setTimeout(attempt, 120);
    };
  });
  const faceBtn = viewEl.querySelector('[data-face]');
  if (faceBtn) faceBtn.onclick = () => {
    if (faceBtn.classList.contains('scanning')) return;
    msg.textContent = '';
    faceBtn.classList.add('scanning');
    faceBtn.setAttribute('aria-busy', 'true');
    const label = faceBtn.querySelector('.lock-face-label');
    if (label) label.textContent = 'Reconhecendo rosto…';
    setTimeout(unlock, 950);
  };

  lockTimer = setInterval(() => {
    const d = new Date();
    const t = viewEl.querySelector('[data-lock-time]');
    const dt = viewEl.querySelector('[data-lock-date]');
    if (t) t.textContent = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    if (dt) dt.textContent = d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  }, 15000);

  viewEl.scrollTop = 0;
  document.addEventListener('keydown', lockKeyHandler);
}
function lockKeyHandler(e) {
  if (!locked) { document.removeEventListener('keydown', lockKeyHandler); return; }
  if (/^[0-9]$/.test(e.key)) {
    const b = viewEl.querySelector(`[data-key="${e.key}"]`);
    if (b) b.click();
  } else if (e.key === 'Backspace') {
    const b = viewEl.querySelector('[data-key="del"]');
    if (b) b.click();
  } else if (e.key === 'Enter') {
    const b = viewEl.querySelector('[data-face]');
    if (b) b.click();
  }
}

/* ------------------------------------------------------------------ */
/* Inicialização                                                       */
/* ------------------------------------------------------------------ */

function init() {
  const state = getState();
  applyAppIcon(state ? state.profile.appIcon : 'azul');
  if (state) {
    completeOldPending();
    completeAutoPending();
    if (state.profile.lockEnabled && state.profile.lockPin) locked = true;
  }
  navStack = [currentHash()];
  window.addEventListener('hashchange', onHashChange);
  renderView();
}

init();

document.addEventListener('ficta:installed', () => renderView());

// Service worker (PWA offline). O APK carrega os arquivos embutidos e não usa SW.
// Falha silenciosa em file:// ou navegadores sem suporte.
if (!window.__FICTA_NATIVE__ && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => { /* sem SW: app continua funcionando */ });
  });
}
