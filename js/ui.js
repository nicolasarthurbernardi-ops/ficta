// Ficta — componentes de interface compartilhados

import { unreadNotifications, fmtMoney, parseMoney, currentCurrency } from './store.js';

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const ICONS = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  bitcoin: '<path d="M11.767 19.089c4.924.868 6.14-6.025 1.216-6.894m-1.216 6.894L5.86 18.047m5.908 1.042-.347 1.97m1.563-8.864c4.924.869 6.14-6.025 1.215-6.893m-1.215 6.893-3.94-.694m5.155-6.2L8.29 4.26m5.908 1.042.348-1.97M7.48 20.364l3.126-17.727"/>',
  chart: '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2.5"/><line x1="2" y1="10" x2="22" y2="10"/>',
  bag: '<path d="M5.5 7h13l1.2 14H4.3z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/>',
  settings: '<line x1="4" y1="6" x2="20" y2="6"/><circle cx="9" cy="6" r="2.4"/><line x1="4" y1="12" x2="20" y2="12"/><circle cx="15" cy="12" r="2.4"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="7" cy="18" r="2.4"/>',
  send: '<path d="M22 2 11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>',
  bill: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="9" y1="12" x2="15" y2="12"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  eye: '<path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M1.5 12S5.5 5 12 5c2 0 3.8.7 5.3 1.6M22.5 12s-4 7-10.5 7c-2 0-3.8-.7-5.3-1.6"/><path d="M3 3l18 18"/>',
  pencil: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.7l6.8-4.2M8.6 13.3l6.8 4.2"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  faceId: '<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16"/><path d="M9 10v1.2M15 10v1.2M9.3 14.6c1.4 1.5 4 1.5 5.4 0"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  swap: '<path d="M7 3L3 7l4 4"/><path d="M3 7h18"/><path d="M17 21l4-4-4-4"/><path d="M21 17H3"/>',
  arrowUpRight: '<path d="M7 17L17 7"/><path d="M7 7h10v10"/>',
  arrowDownLeft: '<path d="M17 7 7 17"/><path d="M17 17H7V7"/>',
  arrowLeft: '<path d="M15 5l-7 7 7 7"/>',
  arrowRight: '<path d="M5 12h14"/><path d="M12 5l7 7-7 7"/>',
  refresh: '<path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.5 9a9 9 0 0 1 14.85-3.36L23 10"/><path d="M1 14l4.65 4.36A9 9 0 0 0 20.5 15"/>',
  trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/>',
  wallet: '<rect x="2" y="5" width="20" height="15" rx="2.5"/><path d="M2 9h20"/><circle cx="16.5" cy="14" r="1.4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-5"/><circle cx="12" cy="8" r="0.6" fill="currentColor" stroke="none"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
  sparkles: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 16l.9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  chevronRight: '<path d="M9 5l7 7-7 7"/>',
  chevronDown: '<path d="M5 9l7 7 7-7"/>',
  arrowDown: '<path d="M12 5v14"/><path d="M19 12l-7 7-7-7"/>',
  arrowUp: '<path d="M12 19V5"/><path d="M5 12l7-7 7 7"/>',
  bolt: '<path d="M13 2 3 14h8l-1 8 10-12h-8z"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  play: '<path d="M8 5v14l11-7z"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14h1M14 20h1M18 18h3v3h-3z"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.2-3.2"/>',
  snowflake: '<path d="M12 2v20M3.8 6.5l16.4 11M20.2 6.5L3.8 17.5"/><path d="M8.5 3.8 12 7.2l3.5-3.4M8.5 20.2 12 16.8l3.5 3.4M3.9 10.1l4.8 1.7-1.7 4.7M20.1 10.1l-4.8 1.7 1.7 4.7"/>',
  contactless: '<path d="M8.5 8.5a5 5 0 0 1 0 7"/><path d="M11.5 6a9 9 0 0 1 0 12"/><path d="M14.5 3.5a13 13 0 0 1 0 17"/>',
  award: '<circle cx="12" cy="9" r="5"/><path d="M8.5 13.5 7 22l5-2.6L17 22l-1.5-8.5"/>',
  layers: '<path d="M12 2 2 7l10 5 10-5z"/><path d="M2 12l10 5 10-5"/><path d="M2 17l10 5 10-5"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
  alert: '<path d="M12 3 2.7 20h18.6z"/><path d="M12 9v5"/><circle cx="12" cy="17.2" r=".7" fill="currentColor" stroke="none"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.1-1.55 1.7 1.7 0 0 0-1.88.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.55-1.1 1.7 1.7 0 0 0-.34-1.88l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.88-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9v.09a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1z"/>',
  dots: '<circle cx="5" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.3" fill="currentColor" stroke="none"/>',
  sliders: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
};

export function icon(name, size = 20) {
  return `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.info}</svg>`;
}

// minigráfico determinístico: o mesmo ativo gera sempre a mesma linha,
// sem depender de rede ou de números que mudam a cada render.
export function sparkline(seed, positive = true, w = 68, h = 26, dark = false) {
  let hash = 2166136261;
  const text = String(seed ?? 'ficta');
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const n = 22;
  const vals = [];
  let v = 0.5;
  for (let i = 0; i < n; i++) {
    hash ^= hash >>> 13;
    hash = Math.imul(hash, 1274126177);
    hash ^= hash >>> 16;
    const r = (hash >>> 0) / 4294967296;
    v = clamp01(v + (r - 0.49) * 0.16);
    vals.push(v + (positive ? 1 : -1) * (i / (n - 1)) * 0.07);
  }
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = max - min || 1;
  const pts = vals.map((val, i) => [
    1 + (i / (n - 1)) * (w - 2),
    h - 2 - ((val - min) / span) * (h - 4),
  ]);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
  const area = `${line} L${w} ${h} L0 ${h} Z`;
  const color = positive ? (dark ? '#2BD576' : '#0EA371') : (dark ? '#FF6B6B' : '#E5484D');
  return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <path d="${area}" fill="${color}" opacity=".08"/>
    <path d="${line}" fill="none" stroke="${color}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
  </svg>`;
}

function clamp01(v) { return Math.min(1, Math.max(0, v)); }

export function wordmark(dark = false) {
  return `<span class="wordmark ${dark ? 'is-dark' : ''}">ficta<span>.</span></span>`;
}

export function topbar({ dark = false, title = '', back = false, right = true, center = '', actions = '', after = '' } = {}) {
  const unread = unreadNotifications();
  return `<header class="topbar ${dark ? 'is-dark' : ''}">
    <div class="topbar-side">
      ${back
        ? `<button class="icon-btn" data-back aria-label="Voltar">${icon('arrowLeft', 22)}</button>`
        : `<button class="icon-btn" data-open-menu aria-label="Abrir menu">${icon('menu', 22)}</button>`}
    </div>
    <div class="topbar-center">${center || (title ? `<span class="topbar-title">${esc(title)}</span>` : '')}</div>
    <div class="topbar-side right">
      ${actions}
      ${right ? `<button class="icon-btn bell" data-route="#/notify" aria-label="Notificações">${icon('bell', 21)}${unread ? '<span class="bell-dot"></span>' : ''}</button>` : ''}
      ${after}
    </div>
  </header>`;
}

/* ------------------------------------------------------------------ */
/* Sheets                                                              */
/* ------------------------------------------------------------------ */

let sheetEl = null;
let escBound = false;

function bindEscape() {
  if (escBound) return;
  escBound = true;
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (sheetEl) closeSheet();
      document.dispatchEvent(new CustomEvent('ficta:escape'));
    }
  });
}

// registra desde o início: Esc também fecha drawer e prévia de bloqueio,
// mesmo antes de qualquer sheet ser aberto.
bindEscape();

export function openSheet({ title = '', subtitle = '', body = '', footer = '', onMount, dark = false, head = true, className = '' }) {
  bindEscape();
  closeSheet(true);
  // remove sheets antigos ainda em animação de saída para nunca haver dois no DOM
  document.querySelectorAll('.sheet-backdrop').forEach((el) => el.remove());
  const root = document.getElementById('overlay-root');
  const wrap = document.createElement('div');
  wrap.className = `sheet-backdrop${dark ? ' dark' : ''}`;
  wrap.innerHTML = `
    <div class="sheet ${className}" role="dialog" aria-modal="true" aria-label="${esc(title || 'Janela')}">
      <div class="sheet-grab"></div>
      ${head ? `<header class="sheet-head">
        <div>
          <h2>${esc(title)}</h2>
          ${subtitle ? `<p>${esc(subtitle)}</p>` : ''}
        </div>
        <button class="icon-btn" data-close aria-label="Fechar">${icon('close', 20)}</button>
      </header>` : ''}
      <div class="sheet-body">${body}</div>
      ${footer ? `<footer class="sheet-foot">${footer}</footer>` : ''}
    </div>`;
  root.appendChild(wrap);
  requestAnimationFrame(() => wrap.classList.add('open'));
  wrap.addEventListener('click', (e) => { if (e.target === wrap) closeSheet(); });
  wrap.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => closeSheet()));
  sheetEl = wrap;
  document.body.classList.add('has-sheet');
  if (onMount) onMount(wrap, closeSheet);
  // leva o foco para o diálogo (leitores de tela); não abre teclado no celular
  const sheet = wrap.querySelector('.sheet');
  if (sheet) { sheet.setAttribute('tabindex', '-1'); sheet.focus({ preventScroll: true }); }
  return wrap;
}

export function closeSheet(immediate = false) {
  if (!sheetEl) return;
  const el = sheetEl;
  sheetEl = null;
  document.body.classList.remove('has-sheet');
  if (immediate) { el.remove(); return; }
  el.classList.remove('open');
  setTimeout(() => el.remove(), 240);
}

export function isSheetOpen() { return !!sheetEl; }

export function openConfirm({ title, text, confirmLabel = 'Confirmar', cancelLabel = 'Cancelar', danger = false, onConfirm }) {
  return openSheet({
    title,
    head: true,
    body: `<p class="sheet-text">${esc(text)}</p>`,
    footer: `<div class="btn-row">
      <button class="btn btn-ghost" data-cancel>${esc(cancelLabel)}</button>
      <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-confirm>${esc(confirmLabel)}</button>
    </div>`,
    onMount: (scope, close) => {
      scope.querySelector('[data-cancel]').onclick = () => close();
      scope.querySelector('[data-confirm]').onclick = () => {
        close();
        if (onConfirm) onConfirm();
      };
    },
  });
}

export function showSuccess({ title, text, actionLabel = 'Concluir', onAction }) {
  openSheet({
    head: false,
    className: 'success-sheet',
    body: `<div class="success-block">
      <span class="success-check">${icon('check', 30)}</span>
      <h3>${esc(title)}</h3>
      <p>${esc(text)}</p>
    </div>`,
    footer: `<button class="btn btn-primary btn-block" data-done>${esc(actionLabel)}</button>`,
    onMount: (scope, close) => {
      scope.querySelector('[data-done]').onclick = () => { close(); if (onAction) onAction(); };
    },
  });
}

/* ------------------------------------------------------------------ */
/* Feedback                                                            */
/* ------------------------------------------------------------------ */

export function toast(msg, { iconName = 'check', tone = 'default' } = {}) {
  const root = document.getElementById('toast-root');
  const t = document.createElement('div');
  t.className = `toast ${tone}`;
  t.innerHTML = `<span class="toast-ic">${icon(iconName, 16)}</span><span>${esc(msg)}</span>`;
  root.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => {
    t.classList.remove('show');
    setTimeout(() => t.remove(), 250);
  }, 2800);
}

export function showBanner({ app = 'Avisos', title, body, time = new Date().toISOString() }, onClick) {
  const root = document.getElementById('overlay-root');
  // um banner por vez: o novo substitui o anterior
  root.querySelectorAll('.notif-banner').forEach((old) => old.remove());
  const el = document.createElement('div');
  el.className = 'notif-banner';
  el.innerHTML = `<span class="notif-app-ic">${icon('sparkles', 16)}</span>
    <div class="notif-banner-body">
      <div class="notif-banner-top"><strong>${esc(app)}</strong><span>agora</span></div>
      <b>${esc(title)}</b>
      <p>${esc(body)}</p>
    </div>`;
  root.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  const dismiss = () => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 260);
  };
  const timer = setTimeout(dismiss, 5200);
  el.addEventListener('click', () => { clearTimeout(timer); dismiss(); if (onClick) onClick(); });
}

let audioCtx = null;
export function playChime() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime;
    const play = (freq, start, dur, vol = 0.08) => {
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0, t + start);
      g.gain.linearRampToValueAtTime(vol, t + start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + start + dur);
      o.connect(g).connect(audioCtx.destination);
      o.start(t + start);
      o.stop(t + start + dur + 0.02);
    };
    play(880, 0, 0.16);
    play(1318.5, 0.09, 0.22);
  } catch (e) { /* áudio bloqueado pelo navegador */ }
}

/* ------------------------------------------------------------------ */
/* Interações                                                          */
/* ------------------------------------------------------------------ */

export function bindTap(el, { onTap, onGod, delay = 300, hold = 650 } = {}) {
  let count = 0;
  let timer = null;
  let holdTimer = null;
  let longFired = false;
  // elementos com role="button" (cartões, títulos) também respondem ao teclado
  if (el.tagName !== 'BUTTON' && el.tagName !== 'A') {
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); }
    });
  }
  // Ajuste escondido: segurar o saldo por ~0,65 s também abre o editor.
  if (onGod) {
    el.style.webkitUserSelect = 'none';
    el.style.userSelect = 'none';
    el.style.webkitTouchCallout = 'none';
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      longFired = false;
      clearTimeout(holdTimer);
      holdTimer = setTimeout(() => {
        longFired = true;
        count = 0;
        clearTimeout(timer);
        onGod();
      }, hold);
    });
    const cancelHold = () => clearTimeout(holdTimer);
    el.addEventListener('pointerup', cancelHold);
    el.addEventListener('pointerleave', cancelHold);
    el.addEventListener('pointercancel', cancelHold);
  }
  el.addEventListener('click', (e) => {
    if (longFired) {
      longFired = false;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    count += 1;
    clearTimeout(timer);
    if (count === 3) {
      count = 0;
      e.preventDefault();
      e.stopPropagation();
      if (onGod) onGod();
      return;
    }
    timer = setTimeout(() => {
      const c = count;
      count = 0;
      if (c === 1 && onTap) onTap();
    }, onGod ? delay : 0);
  });
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast('Copiado', { iconName: 'copy' });
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); toast('Copiado', { iconName: 'copy' }); }
    catch (err) { toast('Não foi possível copiar', { iconName: 'info', tone: 'warn' }); }
    ta.remove();
  }
}

export function downloadBlob(filename, blob) {
  if (window.__FICTA_NATIVE__ && window.FictaNative && typeof window.FictaNative.saveFile === 'function') {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const result = String(reader.result || '');
        const comma = result.indexOf(',');
        if (comma > -1) {
          window.FictaNative.saveFile(filename, blob.type || 'application/octet-stream', result.slice(comma + 1));
        }
      } catch (e) { /* sem ponte de download */ }
    };
    reader.readAsDataURL(blob);
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function money(v, opts = {}) {
  return fmtMoney(v, opts);
}

export function valueTone(v) {
  return v > 0.004 ? 'up' : v < -0.004 ? 'down' : 'flat';
}

// `unit` troca o prefixo de moeda por uma unidade (ex.: BTC, PETR4).
// Passe unit: '' para não mostrar prefixo nenhum.
export function amountInput({ id = 'amount', value = '', label = 'Valor', placeholder = '0,00', unit = null }) {
  const prefix = unit !== null ? unit : (currentCurrency() === 'BRL' ? 'R$' : currentCurrency() === 'USD' ? 'US$' : '€');
  return `<label class="field">
    <span>${esc(label)}</span>
    <div class="input-money">${prefix ? `<span data-unit>${esc(prefix)}</span>` : ''}<input id="${id}" inputmode="decimal" autocomplete="off" placeholder="${esc(placeholder)}" value="${esc(value)}"></div>
  </label>`;
}

export function parseField(scope, selector) {
  const el = scope.querySelector(selector);
  return el ? parseMoney(el.value) : NaN;
}

export function errorIn(scope, msg) {
  let box = scope.querySelector('.form-error');
  if (!box) {
    box = document.createElement('p');
    box.className = 'form-error';
    const body = scope.querySelector('.sheet-body') || scope;
    body.appendChild(box);
  }
  box.textContent = msg;
  box.classList.add('show');
  setTimeout(() => box.classList.remove('show'), 4000);
}

/* ------------------------------------------------------------------ */
/* Componentes                                                         */
/* ------------------------------------------------------------------ */

export function sectionHead(title, action = '') {
  return `<div class="section-head"><h2>${esc(title)}</h2>${action}</div>`;
}

export function accountIcon(type) {
  return type === 'credit' ? icon('card', 19) : type === 'savings' ? icon('shield', 19) : icon('wallet', 19);
}

export function avatar(text, color = '#3A3F35') {
  return `<span class="avatar" style="--av:${color}">${esc(String(text).slice(0, 2).toUpperCase())}</span>`;
}

export function categoryBadge(category, emojiMap) {
  const emoji = (emojiMap && emojiMap[category]?.emoji) || '•';
  return `<span class="tx-emoji">${emoji}</span>`;
}
