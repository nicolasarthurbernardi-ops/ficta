// Ficta — Cripto: carteira simulada, mercado, envio, troca e rendimento

import {
  getState, cryptoTotal, cryptoDelta, fmtMoney, fmtShort, fmtQty, fmtPct, parseMoney, plainNumber,
  tickCrypto, setCryptoTotal, setCoinValues, addCustomCoin, removeCoin,
  cryptoSend, cryptoReceive, cryptoBuy, cryptoTrade, cryptoStake, cryptoUnstake,
  setCryptoCash, save, toggleHideBalances,
} from '../store.js';
import {
  topbar, icon, esc, bindTap, openSheet, openConfirm, showSuccess, toast,
  amountInput, errorIn, parseField, copyText, valueTone, sparkline,
} from '../ui.js';
import { COIN_LOGOS, COIN_CATALOG, COIN_META, COIN_COUNT } from '../coin-logos.js';

function refresh() { document.dispatchEvent(new CustomEvent('ficta:refresh')); }

// estado da busca, da ordenação e das abas (mantido enquanto a sessão durar)
let coinView = { query: '', sort: 'value', tab: 'wallet', market: 'all' };
const COIN_SORTS = [
  { id: 'value', label: 'Valor' },
  { id: 'change', label: 'Variação' },
  { id: 'name', label: 'Nome' },
];

function normText(s) {
  return String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function sortCoins(list) {
  const arr = [...list];
  if (coinView.sort === 'value') arr.sort((a, b) => (b.amount * b.price) - (a.amount * a.price));
  else if (coinView.sort === 'change') arr.sort((a, b) => b.change24h - a.change24h);
  else arr.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  return arr;
}

function matchesQuery(h, terms) {
  if (!terms.length) return true;
  const hay = normText(`${h.name} ${h.symbol}`);
  return terms.every((term) => hay.includes(term));
}

function queryTerms() {
  return normText(coinView.query).trim().split(/\s+/).filter(Boolean);
}

function filterCoins(holdings) {
  return sortCoins(holdings.filter((h) => matchesQuery(h, queryTerms())));
}

// Aba Mercado: catálogo completo (483 moedas) + tokens personalizados.
// Preços e variações das moedas fora da carteira são gerados localmente e de forma determinística.
function marketQuote(meta) {
  const rng = seededRandom(hashSeed(`market-quote|${meta.symbol}`));
  const bucket = rng();
  let price;
  if (bucket < 0.55) price = 0.08 + rng() * 2.4;
  else if (bucket < 0.82) price = 2.5 + rng() * 90;
  else if (bucket < 0.95) price = 90 + rng() * 900;
  else price = 1000 + rng() * 210000;
  price = Math.max(0.01, Math.round(price * 100) / 100);
  const change = Math.round((rng() * 16 - 8) * 100) / 100;
  const cap = price * (2e6 + rng() * 4e11);
  return { price, change, cap };
}

function marketEntries() {
  const holdings = getState().crypto.holdings;
  const bySymbol = new Map(
    holdings.map((h) => [String(h.symbol || '').toUpperCase(), h]).filter(([symbol]) => symbol)
  );
  const list = COIN_CATALOG.map((meta) => {
    const holding = bySymbol.get(meta.symbol) || null;
    if (holding) bySymbol.delete(meta.symbol);
    const quote = marketQuote(meta);
    return {
      meta,
      holding,
      name: meta.name,
      symbol: meta.symbol,
      color: meta.color,
      price: holding ? holding.price : quote.price,
      change: holding ? holding.change24h : quote.change,
      cap: quote.cap,
    };
  });
  // Tokens personalizados que não existem no catálogo continuam aparecendo no mercado.
  bySymbol.forEach((holding) => {
    const meta = { name: holding.name, symbol: holding.symbol, color: holding.color };
    const quote = marketQuote(meta);
    list.push({
      meta,
      holding,
      name: holding.name,
      symbol: holding.symbol,
      color: holding.color,
      price: holding.price,
      change: holding.change24h,
      cap: quote.cap,
    });
  });
  return list;
}

function filterMarket(entries) {
  const terms = queryTerms();
  let arr = entries.filter((e) => matchesQuery(e, terms));
  if (coinView.market === 'up') {
    arr = arr.filter((e) => e.change >= 0);
    arr.sort((a, b) => b.change - a.change);
  } else if (coinView.market === 'down') {
    arr = arr.filter((e) => e.change < 0);
    arr.sort((a, b) => a.change - b.change);
  }
  return arr;
}

function coinCountLabel(shown, total, filtered = false, noun = 'token') {
  if (filtered || coinView.query.trim()) return `${shown} de ${total}`;
  return `${total} ${noun}${total === 1 ? '' : 's'}`;
}

function coinEmptyMarkup() {
  const q = coinView.query.trim();
  return `<div class="coin-empty">
    <span class="coin-empty-ic">${icon('search', 22)}</span>
    <strong>Nenhum token encontrado</strong>
    <p>Nada por aqui com “${esc(q)}”. Tente outro nome ou símbolo.</p>
    <div class="coin-empty-actions">
      <button type="button" class="coin-sort-btn" data-clear-query>Limpar busca</button>
      <button type="button" class="coin-sort-btn coin-sort-primary" data-add-coin-empty>Adicionar token</button>
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Gráfico de desempenho da carteira (série ilustrativa, offline)      */
/* ------------------------------------------------------------------ */

// período do gráfico (mantido enquanto a sessão durar)
let pfRange = '1D';
const PF_RANGES = [
  { id: '1D', label: '1D', desc: 'no dia', vol: 0.012, anchor: true },
  { id: '1S', label: '1S', desc: 'na semana', vol: 0.03, lo: -0.03, hi: 0.09 },
  { id: '1M', label: '1M', desc: 'no mês', vol: 0.065, lo: -0.08, hi: 0.24 },
  { id: '1A', label: '1A', desc: 'no ano', vol: 0.16, lo: -0.22, hi: 0.9 },
  { id: 'Tudo', label: 'Tudo', desc: 'no total', vol: 0.28, lo: -0.3, hi: 2.2 },
];

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function holdingsKey(holdings) {
  return holdings.map((h) => `${h.symbol}:${Number(h.amount || 0).toFixed(5)}`).sort().join('|');
}

function pfSeries(holdings, range, total, deltaPct) {
  const key = holdingsKey(holdings);
  let ret = deltaPct;
  if (!range.anchor) {
    const pick = seededRandom(hashSeed(`${key}|ret|${range.id}`))();
    ret = (range.lo + (range.hi - range.lo) * pick) * 100;
  }
  const rng = seededRandom(hashSeed(`${key}|shape|${range.id}`));
  const n = 46;
  let walk = 0;
  const noise = [];
  for (let i = 0; i < n; i++) {
    walk += (rng() - 0.5) * 2;
    noise.push(walk);
  }
  const a = noise[0];
  const b = noise[n - 1];
  const shaped = noise.map((x, i) => x - (a + (b - a) * (i / (n - 1))));
  const maxAbs = Math.max(...shaped.map(Math.abs)) || 1;
  const start = total / (1 + ret / 100);
  const amp = total * range.vol;
  let values = shaped.map((x, i) => {
    const base = start + (total - start) * (i / (n - 1));
    return Math.max(total * 0.015, base + (x / maxAbs) * amp);
  });
  // suaviza o ruído sem mover as pontas (o fim continua sendo o total atual)
  for (let pass = 0; pass < 2; pass++) {
    const prev = values;
    values = prev.map((v, i) => (i === 0 || i === prev.length - 1 ? v : (prev[i - 1] + v * 2 + prev[i + 1]) / 4));
  }
  values[0] = start;
  values[values.length - 1] = total;
  return { values, ret };
}

function pfSmooth(pts) {
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2;
    const my = (pts[i][1] + pts[i + 1][1]) / 2;
    d += ` Q${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)}, ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  const last = pts[pts.length - 1];
  return `${d} L${last[0].toFixed(1)} ${last[1].toFixed(1)}`;
}

function portfolioChart(crypto, total, delta, hide = false) {
  if (!crypto.holdings.some((h) => h.amount * h.price > 0) || total <= 0) return '';
  const range = PF_RANGES.find((r) => r.id === pfRange) || PF_RANGES[0];
  const { values, ret } = pfSeries(crypto.holdings, range, total, delta.pct);
  const w = 360, h = 118, padX = 6, padY = 11;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => [
    padX + (i / (values.length - 1)) * (w - padX * 2),
    padY + (1 - (v - min) / span) * (h - padY * 2),
  ]);
  const line = pfSmooth(pts);
  const area = `${line} L${(w - padX).toFixed(1)} ${(h - padY).toFixed(1)} L${padX} ${(h - padY).toFixed(1)} Z`;
  const rising = ret >= 0;
  const tone = rising ? 'up' : 'down';
  const color = '#B9A5FF';
  const gid = `pf-grad-${range.id.replace(/\W/g, '')}`;
  const ptsAttr = pts.map((p, i) => `${((p[0] / w) * 100).toFixed(2)},${((p[1] / h) * 100).toFixed(2)},${Math.round(values[i] * 100)}`).join(';');
  const aria = hide
    ? `Gráfico simulado da carteira em ${range.id}, com valores ocultos`
    : `Gráfico simulado da carteira em ${range.id}: variação de ${fmtPct(ret)} no período, de ${fmtMoney(values[0])} a ${fmtMoney(total)}`;
  return `<div class="pf-chart">
    <div class="pf-plot" data-pf-plot data-pf-points="${ptsAttr}" data-pf-masked="${hide ? '1' : '0'}">
      <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="${esc(aria)}">
        <defs>
          <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${color}" stop-opacity=".16"/>
            <stop offset="100%" stop-color="${color}" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <path d="${area}" fill="url(#${gid})"/>
        <path class="pf-line" d="${line}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
      </svg>
      <span class="pf-cursor" data-pf-cursor hidden></span>
      <div class="pf-tip" data-pf-tip hidden></div>
    </div>
    <div class="pf-ranges" role="group" aria-label="Período do gráfico">
      ${PF_RANGES.map((r) => `<button type="button" class="pf-range ${r.id === range.id ? 'on' : ''}" data-pf-range="${r.id}" aria-pressed="${r.id === range.id}">${r.label}</button>`).join('')}
    </div>
  </div>`;
}

function bindPortfolioChart(root) {
  const slot = root.querySelector('[data-pf-slot]');
  const bind = () => {
    const chart = slot && slot.querySelector('.pf-chart');
    if (!chart) return;
    chart.querySelectorAll('[data-pf-range]').forEach((b) => {
      b.onclick = () => {
        if (b.dataset.pfRange === pfRange) return;
        pfRange = b.dataset.pfRange;
        const s = getState();
        slot.innerHTML = portfolioChart(s.crypto, cryptoTotal(), cryptoDelta(), s.ui.hideBalances);
        bind();
      };
    });
    const plot = chart.querySelector('[data-pf-plot]');
    const tip = chart.querySelector('[data-pf-tip]');
    const cursor = chart.querySelector('[data-pf-cursor]');
    if (!plot || !tip || !cursor) return;
    const masked = plot.dataset.pfMasked === '1';
    const pts = plot.dataset.pfPoints.split(';').map((pair) => pair.split(',').map(Number));
    const base = pts[0][2] || pts[pts.length - 1][2] || 0;
    const showAt = (clientX) => {
      const rect = plot.getBoundingClientRect();
      if (!rect.width) return;
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      const [x, y, cents] = pts[Math.round(ratio * (pts.length - 1))];
      cursor.hidden = false;
      cursor.style.left = `${x}%`;
      cursor.style.top = `${y}%`;
      const pct = base > 0 ? ((cents - base) / base) * 100 : 0;
      tip.className = `pf-tip ${pct >= 0 ? 'up' : 'down'}${x > 72 ? ' edge-r' : x < 28 ? ' edge-l' : ''}${y < 32 ? ' low' : ''}`;
      tip.style.left = `${x}%`;
      tip.style.top = `${y}%`;
      tip.innerHTML = masked
        ? '<strong>R$ ••••</strong><span>valores ocultos</span>'
        : `<strong>${fmtMoney(cents / 100)}</strong><span>${fmtPct(pct)} no período</span>`;
      tip.hidden = false;
    };
    const hide = () => {
      cursor.hidden = true;
      tip.hidden = true;
    };
    plot.addEventListener('pointerdown', (e) => showAt(e.clientX));
    plot.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse' || e.buttons > 0) showAt(e.clientX);
    });
    plot.addEventListener('pointerleave', hide);
    plot.addEventListener('pointercancel', hide);
    plot.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') hide(); });
  };
  bind();
}

function textOn(hex) {
  const h = String(hex || '#888888').replace('#', '');
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return lum > 0.62 ? '#0C0E0A' : '#FFFFFF';
}

function coinAvatar(h, size = 40) {
  const sym = String(h.symbol || '').toUpperCase();
  const logo = COIN_LOGOS[sym];
  if (logo) {
    return `<span class="coin-ic has-logo" data-symbol="${esc(sym)}" style="width:${size}px;height:${size}px">${logo}</span>`;
  }
  return `<span class="coin-ic" style="width:${size}px;height:${size}px;background:${esc(h.color)};color:${textOn(h.color)};font-size:${Math.round(size * 0.44)}px">${esc(h.glyph || sym.slice(0, 1))}</span>`;
}

function fakeHash() {
  const chars = '0123456789abcdef';
  let out = '0x';
  for (let i = 0; i < 40; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function coinRow(h) {
  const value = h.amount * h.price;
  const tone = valueTone(h.change24h);
  const staked = (h.staked || 0) > 0;
  const hide = getState().ui.hideBalances;
  const pct = hide ? '••••' : `${icon(tone === 'down' ? 'arrowDownLeft' : 'arrowUpRight', 11)} ${fmtPct(h.change24h)}`;
  return `<button class="row wallet-row" data-coin="${h.id}" aria-label="${esc(h.name)}, ${hide ? 'valor oculto' : fmtMoney(value)}, ${hide ? 'variação oculta' : fmtPct(h.change24h)} em 24 horas. Abrir detalhes.">
    ${coinAvatar(h, 40)}
    <span class="row-main">
      <span class="row-title">${esc(h.name)}</span>
      <span class="row-sub">${fmtQty(h.amount)} ${esc(h.symbol)}${staked ? ' · em rendimento' : ''}</span>
    </span>
    <span class="row-end">
      <span class="row-amount">${hide ? '••••' : fmtMoney(value)}</span>
      <span class="row-pnl ${tone === 'up' ? 'up' : tone === 'down' ? 'down' : ''}">${pct}</span>
    </span>
  </button>`;
}

function marketRow(e) {
  const tone = valueTone(e.change);
  const pct = fmtPct(e.change).replace(/^[+−-]/, '');
  return `<button class="row market-row" data-market-symbol="${esc(e.symbol)}" aria-label="${esc(e.name)}, ${fmtMoney(e.price)}, ${fmtPct(e.change)} em 24 horas. Abrir detalhes.">
    ${coinAvatar(e, 38)}
    <span class="row-main">
      <span class="row-title">${esc(e.symbol)}</span>
      <span class="row-sub">${esc(e.name)} · ${fmtShort(e.cap)}</span>
    </span>
    <span class="row-end">
      <span class="row-amount">${fmtMoney(e.price)}</span>
      <span class="row-pnl ${tone === 'up' ? 'up' : tone === 'down' ? 'down' : ''}">${icon(tone === 'down' ? 'arrowDownLeft' : 'arrowUpRight', 11)} ${pct}</span>
    </span>
  </button>`;
}

function openStakePicker() {
  const holdings = getState().crypto.holdings.filter((h) => h.amount > 0);
  if (!holdings.length) return toast('Adicione um token para render', { iconName: 'info' });
  openSheet({
    dark: true,
    title: 'Render',
    subtitle: 'Escolha um token para colocar em rendimento simulado',
    body: `<div class="mini-list">
      ${holdings.map((h) => `<button class="row" data-stake-coin="${esc(h.id)}">
        ${coinAvatar(h, 36)}
        <span class="row-main">
          <span class="row-title">${esc(h.name)}</span>
          <span class="row-sub">${fmtQty(h.amount)} ${esc(h.symbol)}${(h.staked || 0) > 0 ? ` · ${fmtQty(h.staked)} em rendimento` : ''}</span>
        </span>
        <span class="row-amount ${h.change24h >= 0 ? 'up' : 'down'}">${fmtPct(h.change24h)}</span>
      </button>`).join('')}
    </div>
    <p class="sheet-note">O rendimento é apenas visual. Você pode resgatar quando quiser no detalhe da moeda.</p>`,
    onMount(scope) {
      scope.querySelectorAll('[data-stake-coin]').forEach((b) => {
        b.onclick = () => {
          const ask = b.dataset.stakeCoin;
          if (ask) openStake(ask);
        };
      });
    },
  });
}

function allocationData(holdings) {
  const items = holdings
    .map((h) => ({ h, value: Math.max(0, h.amount * h.price), color: h.barColor || h.color }))
    .filter((x) => x.value > 0)
    .sort((a, b) => b.value - a.value);
  const total = items.reduce((sum, x) => sum + x.value, 0);
  return { items, total };
}

function allocationBar(holdings) {
  const { items, total } = allocationData(holdings);
  if (!items.length || total <= 0) return '';
  const segs = items.slice(0, 4).map((x) => ({ ...x }));
  const rest = items.slice(4);
  if (rest.length) segs.push({ symbol: 'Outros', color: '#71717E', value: rest.reduce((sum, x) => sum + x.value, 0) });
  const pct = (v) => (v / total) * 100;
  return `<div class="alloc-block" role="button" tabindex="0" data-alloc-open aria-label="Alocação da carteira por token. Toque para ver os detalhes.">
    <div class="alloc-head"><span>Alocação da carteira</span><span class="alloc-more">${items.length} tokens ${icon('chevronRight', 12)}</span></div>
    <div class="alloc-bar" role="img" aria-label="Distribuição da carteira por token">
      ${segs.map((x) => `<span style="width:${Math.max(1.5, pct(x.value)).toFixed(1)}%;background:${esc(x.color)}" title="${esc(x.symbol)} · ${pct(x.value).toFixed(1)}%"></span>`).join('')}
    </div>
    <div class="alloc-legend">
      ${items.slice(0, 3).map((x) => `<span class="alloc-item"><i style="background:${esc(x.color)}"></i><strong>${esc(x.h.symbol)}</strong> ${pct(x.value).toFixed(1).replace('.', ',')}%</span>`).join('')}
    </div>
  </div>`;
}

function openAllocation() {
  const { items, total } = allocationData(getState().crypto.holdings);
  if (!items.length || total <= 0) return toast('Adicione um token para ver a alocação', { iconName: 'info' });
  const pctOf = (v) => (v / total) * 100;
  let acc = 0;
  const segs = items.map((x) => {
    const pct = pctOf(x.value);
    const gap = items.length > 1 ? Math.min(0.7, pct * 0.15) : 0;
    const len = Math.max(0.5, pct - gap);
    const seg = `<circle class="donut-seg" cx="100" cy="100" r="74" pathLength="100" fill="none" stroke="${esc(x.color)}" stroke-width="22" stroke-dasharray="${len.toFixed(2)} ${(100 - len).toFixed(2)}" stroke-dashoffset="${(-acc).toFixed(2)}"></circle>`;
    acc += pct;
    return seg;
  }).join('');
  const top = items[0];

  openSheet({
    dark: true,
    title: 'Alocação da carteira',
    subtitle: `${items.length} tokens · ${top.h.symbol} é o maior peso`,
    body: `<div class="alloc-sheet">
      <div class="donut-wrap">
        <svg class="donut" viewBox="0 0 200 200" role="img" aria-label="Gráfico de rosca com a distribuição da carteira">
          <circle cx="100" cy="100" r="74" pathLength="100" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="22"></circle>
          <g transform="rotate(-90 100 100)">${segs}</g>
        </svg>
        <div class="donut-center">
          <small>Total simulado</small>
          <strong>${fmtMoney(total)}</strong>
          <span>${items.length} tokens</span>
        </div>
      </div>
      <div class="alloc-topline">${icon('target', 14)}<span><strong>${esc(top.h.name)}</strong> lidera a carteira com ${pctOf(top.value).toFixed(1).replace('.', ',')}% do total.</span></div>
      <div class="alloc-sheet-list">
        ${items.map((x) => {
          const pct = pctOf(x.value);
          const pctLabel = `${pct.toFixed(1).replace('.', ',')}%`;
          return `<button type="button" class="alloc-row" data-alloc-coin="${esc(x.h.id)}" aria-label="${esc(x.h.name)}: ${pctLabel} da carteira, ${fmtMoney(x.value)}. Abrir detalhes.">
            ${coinAvatar(x.h, 34)}
            <span class="alloc-row-main">
              <span class="alloc-row-top"><strong>${esc(x.h.name)}</strong><span>${pctLabel}</span></span>
              <span class="alloc-row-bar"><i style="width:${Math.max(2, pct).toFixed(1)}%;background:${esc(x.color)}"></i></span>
            </span>
            <span class="alloc-row-end"><strong>${fmtMoney(x.value)}</strong><small>${esc(x.h.symbol)}</small></span>
          </button>`;
        }).join('')}
      </div>
      <p class="sheet-note" style="margin:0">Pesos calculados com os preços simulados deste aparelho. Toque em um token para abrir os detalhes.</p>
    </div>`,
    footer: `<div class="btn-row">
      <button class="btn btn-ghost" data-close>Fechar</button>
      <button class="btn btn-primary" data-add>Novo token</button>
    </div>`,
    onMount(scope) {
      scope.querySelectorAll('[data-alloc-coin]').forEach((b) => {
        b.onclick = () => openCoin(b.dataset.allocCoin);
      });
      scope.querySelector('[data-add]').onclick = () => openAddCoin();
    },
  });
}

/* ------------------------------------------------------------------ */
/* Perfil da carteira                                                 */
/* ------------------------------------------------------------------ */

function openProfile() {
  const p = getState().profile;
  const faceOn = !!p.faceIdEnabled;
  const lockOn = !!p.lockEnabled;
  const initial = (p.name || p.bankName || 'F').trim().charAt(0).toUpperCase();
  openSheet({
    dark: true,
    title: 'Sua conta',
    body: `<div class="profile-sheet-hero">
        <span class="wallet-avatar is-lg">${esc(initial)}</span>
        <span class="profile-sheet-main">
          <strong>${esc(p.name || 'Você')}</strong>
          <small>${esc(p.bankName)} · carteira cripto</small>
        </span>
      </div>
      <div class="mini-list">
        <button class="row" data-profile-settings>
          <span class="acct-ic">${icon('gear', 18)}</span>
          <span class="row-main"><span class="row-title">Configurações</span><span class="row-sub">Identidade, tema do cartão e dados</span></span>
          ${icon('chevronRight', 18)}
        </button>
        <button class="row" data-profile-notify>
          <span class="acct-ic">${icon('bell', 18)}</span>
          <span class="row-main"><span class="row-title">Notificações</span><span class="row-sub">Avisos fictícios do Ficta</span></span>
          ${icon('chevronRight', 18)}
        </button>
        <button class="row" data-profile-face>
          <span class="acct-ic">${icon('faceId', 18)}</span>
          <span class="row-main"><span class="row-title">Face ID</span><span class="row-sub">${faceOn && lockOn ? 'Ativo · desbloqueio simulado' : lockOn ? 'Desativado · configure em Segurança' : 'Crie um PIN para usar'}</span></span>
          ${icon('chevronRight', 18)}
        </button>
        ${lockOn ? `<button class="row" data-profile-lock>
          <span class="acct-ic">${icon('lock', 18)}</span>
          <span class="row-main"><span class="row-title">Bloquear agora</span><span class="row-sub">Volta para a tela de bloqueio</span></span>
          ${icon('chevronRight', 18)}
        </button>` : ''}
      </div>
      <p class="sheet-note">Este perfil e todos os saldos são fictícios. O Face ID é uma simulação local: nenhuma câmera é acessada.</p>`,
    onMount(scope, close) {
      const go = (hash) => {
        close();
        setTimeout(() => { location.hash = hash; }, 120);
      };
      scope.querySelector('[data-profile-settings]').onclick = () => go('#/settings');
      scope.querySelector('[data-profile-notify]').onclick = () => go('#/notify');
      scope.querySelector('[data-profile-face]').onclick = () => go('#/settings');
      const lockNow = scope.querySelector('[data-profile-lock]');
      if (lockNow) lockNow.onclick = () => {
        close();
        setTimeout(() => document.dispatchEvent(new CustomEvent('ficta:lock')), 140);
      };
    },
  });
}

/* ------------------------------------------------------------------ */
/* Home cripto                                                         */
/* ------------------------------------------------------------------ */

function heroBalance(value, hide) {
  if (hide) return 'R$ ••••••';
  const text = fmtMoney(value);
  const match = text.match(/^(.*?)([.,]\d{2})$/);
  if (!match) return esc(text);
  return `${esc(match[1])}<span class="hero-cents">${esc(match[2])}</span>`;
}

export function cryptoHome() {
  const s = getState();
  const c = s.crypto;
  const total = cryptoTotal();
  const delta = cryptoDelta();
  const walletTab = coinView.tab !== 'market';
  const marketAll = walletTab ? [] : marketEntries();
  const shown = walletTab ? filterCoins(c.holdings) : filterMarket(marketAll);
  const listTotal = walletTab ? c.holdings.length : marketAll.length;
  const countLabel = coinCountLabel(shown.length, listTotal, !walletTab && coinView.market !== 'all', walletTab ? 'token' : 'moeda');
  const hide = s.ui.hideBalances;
  const deviceEl = document.getElementById('device');
  if (deviceEl) deviceEl.dataset.cryptotab = coinView.tab;
  const center = `<span class="topbar-title">${walletTab ? 'Carteira' : 'Mercado'}</span>`;
  const deltaTone = valueTone(delta.pct);
  const initial = (s.profile.name || s.profile.bankName || 'F').trim().charAt(0).toUpperCase();
  const balanceText = fmtMoney(total);
  const balanceLong = !hide && balanceText.length > 13;
  // O topo mantém só a alocação e o sino; o olho fica junto do saldo, como no Phantom.
  const topActions = walletTab
    ? `<button class="icon-btn" data-top-action="alloc" aria-label="Ver alocação da carteira">${icon('chart', 20)}</button>`
    : '';
  const chartHtml = walletTab ? portfolioChart(c, total, delta, hide) : '';

  const walletHtml = `
    <button type="button" class="wallet-profile" data-profile aria-label="Abrir perfil de ${esc(s.profile.name || 'Você')}">
      <span class="wallet-avatar">${esc(initial)}</span>
      <span class="wallet-profile-main">
        <strong>${esc(s.profile.name || 'Você')}</strong>
      </span>
      ${icon('chevronDown', 16)}
    </button>

    <div class="wallet-hero">
      <div class="wallet-balance-line">
        <div class="hero-value${balanceLong ? ' is-long' : ''}" data-god-total role="button" tabindex="0" aria-label="Portfólio. Toque três vezes ou segure para editar.">${heroBalance(total, hide)}</div>
        <button type="button" class="hero-eye" data-action="toggle-hide" aria-pressed="${hide}" aria-label="${hide ? 'Mostrar saldos' : 'Ocultar saldos'}">${icon(hide ? 'eyeOff' : 'eye', 18)}</button>
      </div>
      <div class="delta wallet-delta ${deltaTone}">
        <span class="delta-abs">${hide ? '••••' : fmtMoney(delta.abs, { sign: true })}</span>
        <span class="pct-pill">${hide ? '••' : fmtPct(delta.pct)}</span>
      </div>
    </div>

    ${chartHtml ? `<div class="wallet-chart" data-pf-slot>${chartHtml}</div>` : ''}

    <div class="qa-grid wallet-actions" role="group" aria-label="Ações da carteira">
      <button type="button" class="qa" data-wallet-action="buy">${icon('plus', 22)}<span>Comprar</span></button>
      <button type="button" class="qa" data-wallet-action="swap">${icon('swap', 22)}<span>Trocar</span></button>
      <button type="button" class="qa" data-wallet-action="send">${icon('arrowUp', 22)}<span>Enviar</span></button>
      <button type="button" class="qa" data-wallet-action="receive">${icon('arrowDown', 22)}<span>Receber</span></button>
      <button type="button" class="qa" data-wallet-action="stake">${icon('layers', 22)}<span>Render</span></button>
    </div>

    <button type="button" class="crypto-cash" data-cash-row aria-label="Dinheiro ${hide ? 'oculto' : fmtMoney(c.cash)}. Abrir saldo em caixa.">
      <span class="cash-ic">${icon('bill', 20)}</span>
      <span class="cash-main"><strong>Dinheiro</strong></span>
      <span class="cash-value">${hide ? '••••' : fmtMoney(c.cash)}</span>
    </button>

    <div class="wallet-tokens-head">
      <button type="button" class="wallet-tokens-title" data-tokens-market aria-label="Ver mercado de tokens">Tokens ${icon('chevronRight', 17)}</button>
      <span class="token-count" data-coin-count aria-live="polite">${countLabel}</span>
    </div>

    <div class="list-card coin-list wallet-list" data-coin-list>
      ${shown.length ? shown.map(coinRow).join('') : coinEmptyMarkup()}
    </div>
    <button type="button" hidden data-fab-add aria-hidden="true" tabindex="-1">${icon('plus', 20)}</button>`;

  const marketHtml = `
    <div class="market-filters" role="group" aria-label="Filtrar tokens">
      <button type="button" class="coin-sort-btn ${coinView.market === 'all' ? 'on' : ''}" data-market-filter="all" aria-pressed="${coinView.market === 'all'}">Todos</button>
      <button type="button" class="coin-sort-btn ${coinView.market === 'up' ? 'on' : ''}" data-market-filter="up" aria-pressed="${coinView.market === 'up'}">Em alta</button>
      <button type="button" class="coin-sort-btn ${coinView.market === 'down' ? 'on' : ''}" data-market-filter="down" aria-pressed="${coinView.market === 'down'}">Em baixa</button>
      <span class="coin-count" data-coin-count aria-live="polite">${countLabel}</span>
    </div>
    <div class="list-card coin-list market-list" data-coin-list>
      ${shown.length ? shown.map(marketRow).join('') : coinEmptyMarkup()}
    </div>
    <div class="market-note">
      <span>${icon('refresh', 13)} cotações simuladas neste aparelho</span>
      <button data-refresh-market>${icon('refresh', 14)} Atualizar</button>
    </div>
    <p class="marquee-note">${icon('shield', 13)} preços fictícios, nenhuma conexão com exchanges</p>`;

  const html = `
    ${topbar({ dark: true, center, actions: topActions })}
    <div class="dark-page crypto-page ${walletTab ? 'is-wallet' : 'is-market'}">
      <div class="coin-tabs" role="tablist" aria-label="Carteira e mercado">
        <button type="button" class="coin-tab ${walletTab ? 'on' : ''}" data-coin-tab="wallet" role="tab" aria-selected="${walletTab}">Cripto</button>
        <button type="button" class="coin-tab ${!walletTab ? 'on' : ''}" data-coin-tab="market" role="tab" aria-selected="${!walletTab}">Mercado</button>
      </div>
      ${walletTab ? walletHtml : marketHtml}
    </div>`;

  return {
    html,
    mount(root) {
      const deviceEl = document.getElementById('device');
      const godEl = root.querySelector('[data-god-total]');
      if (godEl) bindTap(godEl, { onGod: () => openTotalEditor() });
      root.querySelectorAll('[data-refresh-market]').forEach((b) => {
        b.onclick = () => {
          tickCrypto();
          refresh();
          toast('Mercado atualizado', { iconName: 'refresh' });
        };
      });
      const topAlloc = root.querySelector('[data-top-action="alloc"]');
      if (topAlloc) topAlloc.onclick = () => openAllocation();
      const profileBtn = root.querySelector('[data-profile]');
      if (profileBtn) profileBtn.onclick = () => openProfile();
      bindPortfolioChart(root);
      // Ações rápidas da home, no mesmo espírito da carteira do Phantom.
      const actionCoin = [...c.holdings].sort((a, b) => (b.amount * b.price) - (a.amount * a.price))[0] || null;
      root.querySelectorAll('[data-wallet-action]').forEach((b) => {
        b.onclick = () => {
          if (!actionCoin) return openAddCoin();
          const action = b.dataset.walletAction;
          if (action === 'buy') openBuy(actionCoin.id);
          else if (action === 'swap') openSwap(actionCoin.id);
          else if (action === 'send') openSend(actionCoin.id);
          else if (action === 'receive') openReceive(actionCoin.id);
          else if (action === 'stake') openStakePicker();
        };
      });
      const cashRow = root.querySelector('[data-cash-row]');
      if (cashRow) cashRow.onclick = () => openCashEditor();
      const tokensHead = root.querySelector('[data-tokens-market]');
      if (tokensHead) tokensHead.onclick = () => root.querySelector('[data-coin-tab="market"]')?.click();
      const hideBtn = root.querySelector('[data-action="toggle-hide"]');
      if (hideBtn) {
        // um toque esconde os saldos; três toques (ou segurar) abrem o cadastro de token.
        bindTap(hideBtn, {
          onTap: () => { toggleHideBalances(); refresh(); },
          onGod: () => openAddCoin(),
        });
      }
      root.querySelectorAll('[data-coin-tab]').forEach((b) => {
        b.onclick = () => {
          if (coinView.tab === b.dataset.coinTab) return;
          coinView.tab = b.dataset.coinTab;
          coinView.query = '';
          refresh();
          requestAnimationFrame(() => {
            const v = document.getElementById('view');
            if (v) v.scrollTop = 0;
          });
        };
      });

      const listEl = root.querySelector('[data-coin-list]');
      const countEl = root.querySelector('[data-coin-count]');
      const isMarket = coinView.tab === 'market';

      // A doca de busca flutua nas duas abas. Na Carteira ela não tem FAB:
      // o botão central da barra já abre as ações rápidas. No Mercado, a barra
      // some e o FAB acompanha a doca, como no Explore.
      const floatEl = document.createElement('div');
      let searchEl = null;
      let clearBtn = null;
      floatEl.className = `crypto-float ${isMarket ? 'market-float' : 'wallet-float'}`;
      floatEl.innerHTML = `<div class="search-box crypto-search">
          ${icon('search', 18)}
          <input id="coin-search" type="search" placeholder="Buscar tokens" value="${esc(coinView.query)}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" aria-label="Buscar tokens">
          <button type="button" class="search-clear" data-clear-query aria-label="Limpar busca" ${coinView.query ? '' : 'hidden'}>${icon('close', 13)}</button>
        </div>
        ${isMarket ? `<button type="button" class="crypto-fab" data-quick-actions aria-label="Ações rápidas">${icon('plus', 24)}</button>
        <button type="button" hidden data-fab-add aria-hidden="true">${icon('plus', 20)}</button>` : ''}`;
      deviceEl.appendChild(floatEl);
      searchEl = floatEl.querySelector('#coin-search');
      clearBtn = floatEl.querySelector('[data-clear-query]');
      const quickFab = floatEl.querySelector('[data-quick-actions]');
      if (quickFab) quickFab.onclick = () => openQuickActions();

      const hiddenAdd = root.querySelector('[data-fab-add]') || floatEl.querySelector('[data-fab-add]');
      if (hiddenAdd) hiddenAdd.onclick = () => openAddCoin();

      const bindRows = () => {
        listEl.querySelectorAll('[data-coin]').forEach((row) => {
          const id = row.dataset.coin;
          bindTap(row, { onTap: () => openCoin(id), onGod: () => openCoinEditor(id) });
        });
        listEl.querySelectorAll('[data-market-symbol]').forEach((row) => {
          row.onclick = () => openMarketSymbol(row.dataset.marketSymbol);
        });
        listEl.querySelectorAll('[data-clear-query]').forEach((b) => {
          b.onclick = () => clearSearch(true);
        });
        const addEmpty = listEl.querySelector('[data-add-coin-empty]');
        if (addEmpty) addEmpty.onclick = () => {
          coinView.query = '';
          if (searchEl) searchEl.value = '';
          applyCoins();
          openAddCoin();
        };
      };

      const applyCoins = () => {
        const holdings = getState().crypto.holdings;
        const market = coinView.tab === 'market';
        const all = market ? marketEntries() : holdings;
        const items = market ? filterMarket(all) : filterCoins(all);
        if (countEl) countEl.textContent = coinCountLabel(items.length, all.length, market && coinView.market !== 'all', market ? 'moeda' : 'token');
        listEl.innerHTML = items.length
          ? items.map(market ? marketRow : coinRow).join('')
          : coinEmptyMarkup();
        if (clearBtn) clearBtn.hidden = !coinView.query;
        bindRows();
      };

      function clearSearch(focusInput = false) {
        coinView.query = '';
        if (searchEl) searchEl.value = '';
        applyCoins();
        if (focusInput && searchEl) searchEl.focus();
      }

      if (searchEl) {
        searchEl.addEventListener('input', () => {
          coinView.query = searchEl.value;
          applyCoins();
        });
        searchEl.addEventListener('keydown', (e) => {
          if (e.key === 'Escape' && coinView.query) {
            e.preventDefault();
            e.stopPropagation();
            clearSearch(true);
          }
        });
        clearBtn.onclick = () => clearSearch(true);
      }

      const sortCycle = root.querySelector('[data-sort-cycle]');
      if (sortCycle) {
        sortCycle.onclick = () => {
          const idx = COIN_SORTS.findIndex((o) => o.id === coinView.sort);
          const next = COIN_SORTS[(idx + 1) % COIN_SORTS.length];
          coinView.sort = next.id;
          sortCycle.setAttribute('aria-label', `Ordenar tokens por ${next.label}`);
          applyCoins();
          toast(`Ordenado por ${next.label.toLowerCase()}`, { iconName: 'sliders' });
        };
      }

      root.querySelectorAll('[data-market-filter]').forEach((b) => {
        b.onclick = () => {
          coinView.market = b.dataset.marketFilter;
          root.querySelectorAll('[data-market-filter]').forEach((x) => {
            const on = x === b;
            x.classList.toggle('on', on);
            x.setAttribute('aria-pressed', String(on));
          });
          applyCoins();
        };
      });
      bindRows();

      const timer = setInterval(() => {
        tickCrypto();
        const typing = document.activeElement && document.activeElement.id === 'coin-search';
        if (!typing && !document.body.classList.contains('has-sheet')) refresh();
      }, 50000);
      return () => {
        clearInterval(timer);
        if (floatEl) floatEl.remove();
      };
    },
  };
}

/* ------------------------------------------------------------------ */
/* Sheets                                                              */
/* ------------------------------------------------------------------ */

function coinById(id) {
  return getState().crypto.holdings.find((h) => h.id === id);
}

function openMarketSymbol(symbol) {
  const sym = String(symbol || '').toUpperCase();
  const holding = getState().crypto.holdings.find((h) => String(h.symbol || '').toUpperCase() === sym);
  if (holding) return openCoin(holding.id);
  const meta = COIN_META[sym];
  if (!meta) return;
  const quote = marketQuote(meta);
  const tone = valueTone(quote.change);
  openSheet({
    dark: true,
    title: meta.name,
    subtitle: `${meta.symbol} · cotação simulada do catálogo`,
    body: `<div class="sheet-hero">
        <small>Preço de mercado</small>
        <strong>${fmtMoney(quote.price)}</strong>
        <div class="delta ${tone}">${fmtPct(quote.change)} em 24h</div>
        <div class="sheet-trend">${sparkline(meta.symbol, quote.change >= 0, 300, 70, true)}</div>
        <small>valor de mercado ${fmtShort(quote.cap)} · série ilustrativa</small>
      </div>
      <div class="mini-list">
        <div class="mini-item"><span class="row-main"><strong>Situação</strong><small>Esta moeda ainda não está na sua carteira.</small></span></div>
        <div class="mini-item"><span class="row-main"><strong>Ícone</strong><small>Pacote cryptocurrency-icons · CC0 1.0</small></span></div>
      </div>
      <p class="sheet-note">Preço, variação e valor de mercado são fictícios e gerados neste aparelho. Nada vem de exchanges.</p>`,
    footer: `<button class="btn btn-primary btn-block" data-add-market>Adicionar à carteira</button>`,
    onMount(scope, close) {
      scope.querySelector('[data-add-market]').onclick = () => {
        close();
        openAddCoin({ name: meta.name, symbol: meta.symbol, color: meta.color, price: quote.price });
      };
    },
  });
}

function openCoin(id) {
  const h = coinById(id);
  if (!h) return;
  const value = h.amount * h.price;
  const tone = valueTone(h.change24h);
  const share = (value / Math.max(cryptoTotal(), 0.01)) * 100;
  openSheet({
    dark: true,
    title: h.name,
    subtitle: `${h.symbol} · preço simulado`,
    body: `<div class="sheet-hero" data-god-coin role="button" tabindex="0" aria-label="Saldo do token. Toque três vezes ou segure para editar.">
        <small>Saldo neste token</small>
        <strong>${fmtMoney(value)}</strong>
        <small>${fmtQty(h.amount)} ${esc(h.symbol)} · ${fmtMoney(h.price)}</small>
        <div class="delta ${tone}">${fmtPct(h.change24h)} em 24h</div>
        <div class="sheet-trend">${sparkline(h.symbol, h.change24h >= 0, 300, 70, true)}</div>
        <small>${share.toFixed(1).replace('.', ',')}% da carteira · série ilustrativa</small>
        ${(h.staked || 0) > 0 ? `<small class="up">${fmtQty(h.staked)} em rendimento · ${fmtQty(Math.max(0, h.amount - h.staked))} ${esc(h.symbol)} disponível</small>` : ''}
      </div>
      <div class="qa-grid">
        <button class="qa" data-do="send">${icon('send', 18)}Enviar</button>
        <button class="qa" data-do="receive">${icon('arrowDown', 18)}Receber</button>
        <button class="qa" data-do="buy">${icon('plus', 18)}Comprar</button>
        <button class="qa" data-do="swap">${icon('swap', 18)}Trocar</button>
      </div>
      <div class="mini-list">
        <div class="mini-item"><span class="row-main"><strong>Endereço</strong><small style="word-break:break-all">${esc(h.address)}</small></span><button class="icon-btn" data-copy aria-label="Copiar endereço">${icon('copy', 17)}</button></div>
        ${h.custom ? `<button class="row" data-remove>${icon('trash', 18)}<span class="row-main"><span class="row-title">Remover token</span><span class="row-sub">Só tokens adicionados por você</span></span></button>` : ''}
      </div>`,
    footer: `<button class="btn btn-primary btn-block" data-stake>Rende</button>`,
    onMount(scope, close) {
      scope.querySelector('[data-copy]').onclick = () => copyText(h.address);
      const hero = scope.querySelector('[data-god-coin]');
      if (hero) bindTap(hero, { onGod: () => openCoinEditor(id) });
      scope.querySelector('[data-stake]').onclick = () => openStake(id);
      scope.querySelector('[data-do="send"]').onclick = () => openSend(id);
      scope.querySelector('[data-do="receive"]').onclick = () => openReceive(id);
      scope.querySelector('[data-do="buy"]').onclick = () => openBuy(id);
      scope.querySelector('[data-do="swap"]').onclick = () => openSwap(id);
      const rm = scope.querySelector('[data-remove]');
      if (rm) rm.onclick = () => {
        close();
        openConfirm({
          title: 'Remover token?',
          text: `${h.name} e o saldo fictício dele saem da sua carteira. Não dá para desfazer.`,
          confirmLabel: 'Remover',
          danger: true,
          onConfirm: () => { removeCoin(id); toast('Token removido', { iconName: 'trash' }); refresh(); },
        });
      };
    },
  });
}

function openCoinEditor(id) {
  const h = coinById(id);
  if (!h) return;
  openSheet({
    dark: true,
    title: `Editar ${h.symbol}`,
    subtitle: 'Mude a quantidade e o preço — sem pagar nada.',
    body: `${amountInput({ id: 'coin-amount', label: 'Quantidade', value: String(h.amount).replace('.', ','), unit: h.symbol })}
      ${amountInput({ id: 'coin-price', label: 'Preço unitário', value: h.price.toFixed(2).replace('.', ',') })}
      <p class="sheet-note">O valor do portfólio recalcula na hora.</p>`,
    footer: `<button class="btn btn-primary btn-block" data-save>Salvar</button>`,
    onMount(scope, close) {
      scope.querySelector('[data-save]').onclick = () => {
        const amount = parseMoney(scope.querySelector('#coin-amount').value);
        const price = parseMoney(scope.querySelector('#coin-price').value);
        if (!Number.isFinite(amount) || amount < 0) return errorIn(scope, 'Informe uma quantidade válida.');
        if (!Number.isFinite(price) || price <= 0) return errorIn(scope, 'Informe um preço válido.');
        setCoinValues(id, { amount, price });
        close();
        toast('Token atualizado', { iconName: 'pencil' });
        refresh();
      };
    },
  });
}

function openTotalEditor() {
  const total = cryptoTotal();
  openSheet({
    dark: true,
    title: 'Ajustar portfólio',
    subtitle: 'Defina o total e todos os tokens são reescalados na mesma proporção.',
    body: `${amountInput({ id: 'crypto-total', label: 'Novo valor total', value: total.toFixed(2).replace('.', ',') })}
      <div class="preset-row">
        <button class="preset" data-set="100000">${fmtShort(100000)}</button>
        <button class="preset" data-set="500000">${fmtShort(500000)}</button>
        <button class="preset" data-set="1000000">${fmtShort(1000000)}</button>
      </div>`,
    footer: `<button class="btn btn-primary btn-block" data-save>Reescalar carteira</button>`,
    onMount(scope, close) {
      scope.querySelectorAll('[data-set]').forEach((b) => {
        b.onclick = () => { scope.querySelector('#crypto-total').value = (Number(b.dataset.set)).toFixed(2).replace('.', ','); };
      });
      scope.querySelector('[data-save]').onclick = () => {
        const v = parseField(scope, '#crypto-total');
        if (!Number.isFinite(v) || v < 0) return errorIn(scope, 'Informe um valor válido.');
        setCryptoTotal(v);
        close();
        toast(`Portfólio agora vale ${fmtMoney(cryptoTotal())}`, { iconName: 'sparkles' });
        refresh();
      };
    },
  });
}

function openCashEditor() {
  const c = getState().crypto;
  openSheet({
    dark: true,
    title: 'Saldo em caixa',
    subtitle: 'Dinheiro fictício disponível para comprar tokens.',
    body: `${amountInput({ id: 'cash-value', label: 'Caixa disponível', value: c.cash.toFixed(2).replace('.', ',') })}
      <div class="preset-row">
        <button class="preset" data-set="1000">${fmtShort(1000)}</button>
        <button class="preset" data-set="10000">${fmtShort(10000)}</button>
        <button class="preset" data-set="100000">${fmtShort(100000)}</button>
      </div>`,
    footer: `<button class="btn btn-primary btn-block" data-save>Salvar</button>`,
    onMount(scope, close) {
      scope.querySelectorAll('[data-set]').forEach((b) => {
        b.onclick = () => { scope.querySelector('#cash-value').value = (Number(b.dataset.set)).toFixed(2).replace('.', ','); };
      });
      scope.querySelector('[data-save]').onclick = () => {
        const v = parseField(scope, '#cash-value');
        if (!Number.isFinite(v) || v < 0) return errorIn(scope, 'Informe um valor válido.');
        setCryptoCash(v);
        close();
        toast('Caixa atualizado', { iconName: 'check' });
        refresh();
      };
    },
  });
}

function coinSelect(selectedId, excludeId) {
  return getState().crypto.holdings.filter((h) => h.id !== excludeId).map((h) => `<option value="${h.id}" ${h.id === selectedId ? 'selected' : ''}>${esc(h.name)} (${esc(h.symbol)})</option>`).join('');
}

function openReceive(id) {
  const holdings = getState().crypto.holdings;
  const h = coinById(id) || holdings[0];
  if (!h) return;
  openSheet({
    dark: true,
    title: 'Receber cripto',
    subtitle: 'Endereço fictício para simular uma entrada.',
    body: `<div class="sheet-hero">
        <small>Endereço <span data-recv-sym>${esc(h.symbol)}</span></small>
        <strong data-recv-addr style="font-size:14px;line-height:1.5;word-break:break-all;letter-spacing:.01em">${esc(h.address)}</strong>
        <button class="btn btn-ghost btn-sm" data-copy style="align-self:flex-start;margin-top:6px">${icon('copy', 15)} Copiar endereço</button>
      </div>
      <label class="field"><span>Token</span><select id="recv-coin">${coinSelect(h.id)}</select></label>
      ${amountInput({ id: 'recv-amount', label: 'Quantidade recebida (opcional)', placeholder: '0,00', unit: h.symbol })}
      <p class="sheet-note">Deixe em branco para só visualizar o endereço. Nada trafega na rede.</p>`,
    footer: `<button class="btn btn-primary btn-block" data-do>Simular recebimento</button>`,
    onMount(scope, close) {
      const sel = scope.querySelector('#recv-coin');
      const copyBtn = scope.querySelector('[data-copy]');
      const addrEl = scope.querySelector('[data-recv-addr]');
      const symEl = scope.querySelector('[data-recv-sym]');
      const unitEl = scope.querySelector('[data-unit]');
      copyBtn.onclick = () => copyText((coinById(sel.value) || h).address);
      sel.onchange = () => {
        const nh = coinById(sel.value);
        if (!nh) return;
        addrEl.textContent = nh.address;
        symEl.textContent = nh.symbol;
        if (unitEl) unitEl.textContent = nh.symbol;
      };
      scope.querySelector('[data-do]').onclick = () => {
        const target = coinById(sel.value);
        const raw = scope.querySelector('#recv-amount').value.trim();
        if (!raw) { copyText(target.address); return; }
        const v = parseMoney(raw);
        if (!Number.isFinite(v) || v <= 0) return errorIn(scope, 'Informe uma quantidade válida.');
        cryptoReceive(target.id, v);
        close();
        showSuccess({ title: 'Entrada simulada', text: `${fmtQty(v)} ${target.symbol} chegaram à carteira.`, onAction: refresh });
      };
    },
  });
}

function openSend(id) {
  const holdings = getState().crypto.holdings;
  const h = coinById(id) || holdings[0];
  if (!h) return;
  openSheet({
    dark: true,
    title: 'Enviar cripto',
    subtitle: 'Transferência fictícia para qualquer carteira.',
    body: `<label class="field"><span>Token</span><select id="send-coin">${coinSelect(h.id)}</select></label>
      ${amountInput({ id: 'send-amount', label: 'Quantidade', placeholder: '0,00', unit: h.symbol })}
      <div class="preset-row">
        <button class="preset" data-pct="25">25%</button>
        <button class="preset" data-pct="50">50%</button>
        <button class="preset" data-pct="100">Tudo</button>
      </div>
      <p class="sheet-note" data-fiat></p>
      <label class="field"><span>Endereço de destino</span><input id="send-addr" autocomplete="off" placeholder="cole ou invente um endereço" value="fct1destino${Math.floor(Math.random() * 9000 + 1000)}"></label>
      <p class="sheet-note">Nenhuma rede é usada. Tokens em rendimento precisam ser resgatados antes de enviar.</p>`,
    footer: `<button class="btn btn-primary btn-block" data-do>Enviar</button>`,
    onMount(scope, close) {
      const sel = scope.querySelector('#send-coin');
      const amountInputEl = scope.querySelector('#send-amount');
      const fiatEl = scope.querySelector('[data-fiat]');
      const unitEl = scope.querySelector('[data-unit]');
      const freeOf = (target) => Math.max(0, target.amount - (target.staked || 0));
      const updateFiat = () => {
        const target = coinById(sel.value);
        if (!target) return;
        if (unitEl) unitEl.textContent = target.symbol;
        const v = parseMoney(amountInputEl.value);
        const free = freeOf(target);
        if (Number.isFinite(v) && v > 0) {
          fiatEl.textContent = `≈ ${fmtMoney(v * target.price)} · disponível para envio: ${fmtQty(free)} ${target.symbol}`;
        } else {
          fiatEl.textContent = `${(target.staked || 0) > 0 ? 'Disponível para envio' : 'Disponível'}: ${fmtQty(free)} ${target.symbol} · ≈ ${fmtMoney(free * target.price)}`;
        }
      };
      amountInputEl.addEventListener('input', updateFiat);
      sel.addEventListener('change', updateFiat);
      updateFiat();
      scope.querySelectorAll('[data-pct]').forEach((b) => {
        b.onclick = () => {
          const target = coinById(sel.value);
          const amount = freeOf(target) * (Number(b.dataset.pct) / 100);
          amountInputEl.value = String(amount.toFixed(6)).replace('.', ',');
          updateFiat();
        };
      });
      scope.querySelector('[data-do]').onclick = () => {
        try {
          const target = coinById(sel.value);
          const v = parseField(scope, '#send-amount');
          cryptoSend(target.id, v);
          close();
          showSuccess({ title: 'Envio concluído', text: `${fmtQty(v)} ${target.symbol} saíram da carteira. Hash fictício: ${fakeHash().slice(0, 12)}…`, onAction: refresh });
        } catch (e) { errorIn(scope, e.message); }
      };
    },
  });
}

function openBuy(id) {
  const c = getState().crypto;
  const holdings = c.holdings;
  const h = coinById(id) || holdings[0];
  if (!h) return;
  openSheet({
    dark: true,
    title: 'Comprar cripto',
    subtitle: `Saldo em caixa: ${fmtMoney(c.cash)}`,
    body: `<label class="field"><span>Token</span><select id="buy-coin">${coinSelect(h.id)}</select></label>
      ${amountInput({ id: 'buy-amount', label: 'Valor em dinheiro', placeholder: '0,00' })}
      <div class="preset-row">
        <button class="preset" data-set="100">${fmtShort(100)}</button>
        <button class="preset" data-set="1000">${fmtShort(1000)}</button>
        <button class="preset" data-set="10000">${fmtShort(10000)}</button>
      </div>
      <p class="sheet-note" data-est>Informe um valor para ver a estimativa.</p>`,
    footer: `<button class="btn btn-primary btn-block" data-do>Comprar</button>`,
    onMount(scope, close) {
      const sel = scope.querySelector('#buy-coin');
      const input = scope.querySelector('#buy-amount');
      const est = scope.querySelector('[data-est]');
      const update = () => {
        const v = parseMoney(input.value);
        const target = coinById(sel.value);
        if (Number.isFinite(v) && v > 0 && target) est.textContent = `Você recebe ≈ ${fmtQty(v / target.price)} ${target.symbol} (taxa zero, porque é ficção).`;
        else est.textContent = 'Informe um valor para ver a estimativa.';
      };
      input.addEventListener('input', update);
      sel.addEventListener('change', update);
      scope.querySelectorAll('[data-set]').forEach((b) => {
        b.onclick = () => { input.value = (Number(b.dataset.set)).toFixed(2).replace('.', ','); update(); };
      });
      scope.querySelector('[data-do]').onclick = () => {
        try {
          const target = coinById(sel.value);
          const v = parseField(scope, '#buy-amount');
          cryptoBuy(target.id, v);
          close();
          showSuccess({ title: 'Compra simulada', text: `${fmtMoney(v)} em ${target.symbol} foram adicionados à carteira.`, onAction: refresh });
        } catch (e) { errorIn(scope, e.message); }
      };
    },
  });
}

export function openQuickActions() {
  openSheet({
    dark: true,
    title: 'Ações rápidas',
    subtitle: 'Tudo simulado, tudo neste aparelho.',
    body: `<div class="quick-actions-grid">
      <button type="button" class="quick-action" data-quick="buy">${icon('plus', 22)}<span>Comprar</span></button>
      <button type="button" class="quick-action" data-quick="swap">${icon('swap', 22)}<span>Trocar</span></button>
      <button type="button" class="quick-action" data-quick="send">${icon('send', 22)}<span>Enviar</span></button>
      <button type="button" class="quick-action" data-quick="receive">${icon('arrowDown', 22)}<span>Receber</span></button>
      <button type="button" class="quick-action" data-quick="stake">${icon('layers', 22)}<span>Render</span></button>
    </div>
    <p class="sheet-note">Valores, taxas e endereços são fictícios. Nenhuma transação sai do navegador.</p>`,
    onMount(scope, close) {
      const run = (fn) => {
        close();
        setTimeout(fn, 180);
      };
      scope.querySelectorAll('[data-quick]').forEach((b) => {
        b.onclick = () => {
          const q = b.dataset.quick;
          if (q === 'buy') run(() => openBuy(null));
          else if (q === 'swap') run(() => openSwap(null));
          else if (q === 'send') run(() => openSend(null));
          else if (q === 'receive') run(() => openReceive(null));
          else if (q === 'stake') run(() => openStakePicker());
        };
      });
    },
  });
}

function openSwap(id) {
  const holdings = getState().crypto.holdings;
  if (holdings.length < 2) return toast('Adicione outro token para trocar', { iconName: 'info' });
  const h = coinById(id) || holdings[0];
  const to = holdings.find((x) => x.id !== h.id) || holdings[1];
  openSheet({
    dark: true,
    title: 'Trocar tokens',
    subtitle: 'Conversão usando os preços simulados da carteira.',
    body: `<label class="field"><span>De</span><select id="swap-from">${coinSelect(h.id)}</select></label>
      ${amountInput({ id: 'swap-amount', label: 'Quantidade a trocar', unit: h.symbol })}
      <div class="preset-row">
        <button class="preset" data-pct="25">25%</button>
        <button class="preset" data-pct="50">50%</button>
        <button class="preset" data-pct="100">Tudo</button>
      </div>
      <label class="field"><span>Para</span><select id="swap-to">${coinSelect(to.id, h.id)}</select></label>
      <p class="sheet-note" data-est>Taxa simulada de 0,5%.</p>`,
    footer: `<button class="btn btn-primary btn-block" data-do>Trocar</button>`,
    onMount(scope, close) {
      const fromSel = scope.querySelector('#swap-from');
      const toSel = scope.querySelector('#swap-to');
      const input = scope.querySelector('#swap-amount');
      const est = scope.querySelector('[data-est]');
      const unitEl = scope.querySelector('[data-unit]');
      const update = () => {
        const from = coinById(fromSel.value);
        const target = coinById(toSel.value);
        if (unitEl && from) unitEl.textContent = from.symbol;
        const v = parseMoney(input.value);
        if (Number.isFinite(v) && v > 0 && from && target) {
          const value = v * from.price * 0.995;
          est.textContent = `≈ ${fmtQty(value / target.price)} ${target.symbol} · valor ${fmtMoney(value)} (taxa de 0,5% inclusa)`;
        } else {
          const free = from ? Math.max(0, from.amount - (from.staked || 0)) : 0;
          est.textContent = `Taxa simulada de 0,5%. Disponível: ${fmtQty(free)} ${from ? from.symbol : ''}`;
        }
      };
      // ao trocar o token de origem, o destino nunca pode ser o mesmo
      const rebuildTo = () => {
        const prev = toSel.value;
        const options = holdings.filter((x) => x.id !== fromSel.value);
        toSel.innerHTML = options.map((x) => `<option value="${x.id}" ${x.id === prev ? 'selected' : ''}>${esc(x.name)} (${esc(x.symbol)})</option>`).join('');
        if (options.length && !options.some((x) => x.id === prev)) toSel.value = options[0].id;
      };
      fromSel.onchange = () => { rebuildTo(); update(); };
      toSel.onchange = update;
      input.addEventListener('input', update);
      scope.querySelectorAll('[data-pct]').forEach((b) => {
        b.onclick = () => {
          const from = coinById(fromSel.value);
          if (!from) return;
          const free = Math.max(0, from.amount - (from.staked || 0));
          const amount = free * (Number(b.dataset.pct) / 100);
          input.value = String(amount.toFixed(6)).replace('.', ',');
          update();
        };
      });
      scope.querySelector('[data-do]').onclick = () => {
        try {
          const from = coinById(fromSel.value);
          const target = coinById(toSel.value);
          const v = parseField(scope, '#swap-amount');
          const value = cryptoTrade(from.id, target.id, v);
          close();
          showSuccess({ title: 'Troca feita', text: `${fmtQty(v)} ${from.symbol} viraram ${fmtQty(value / target.price)} ${target.symbol}.`, onAction: refresh });
        } catch (e) { errorIn(scope, e.message); }
      };
    },
  });
}

function openStake(id) {
  const h = coinById(id);
  if (!h) return;
  const staked = h.staked || 0;
  const free = Math.max(0, h.amount - staked);
  openSheet({
    dark: true,
    title: `Rende ${h.symbol}`,
    subtitle: 'Rendimento simulado de 6,2% ao ano. O saldo continua seu.',
    body: `<div class="sheet-hero">
        <small>Saldo total</small>
        <strong>${fmtQty(h.amount)} ${esc(h.symbol)}</strong>
        <small>Disponível: ${fmtQty(free)} · em rendimento: ${fmtQty(staked)} ${esc(h.symbol)}</small>
      </div>
      ${amountInput({ id: 'stake-amount', label: 'Quantidade para render', unit: h.symbol })}
      <div class="preset-row">
        <button class="preset" data-pct="25">25%</button>
        <button class="preset" data-pct="50">50%</button>
        <button class="preset" data-pct="100">Tudo</button>
      </div>`,
    footer: `<div class="btn-row">
      ${staked > 0 ? `<button class="btn btn-ghost" data-unstake>Resgatar</button>` : ''}
      <button class="btn btn-primary" data-do>Render</button>
    </div>`,
    onMount(scope, close) {
      scope.querySelectorAll('[data-pct]').forEach((b) => {
        b.onclick = () => {
          const amount = free * (Number(b.dataset.pct) / 100);
          scope.querySelector('#stake-amount').value = String(amount.toFixed(6)).replace('.', ',');
        };
      });
      scope.querySelector('[data-do]').onclick = () => {
        try {
          const v = parseField(scope, '#stake-amount');
          cryptoStake(id, v);
          close();
          toast('Rendimento ativado', { iconName: 'sparkles' });
          refresh();
        } catch (e) { errorIn(scope, e.message); }
      };
      const un = scope.querySelector('[data-unstake]');
      if (un) un.onclick = () => {
        try {
          cryptoUnstake(id, staked);
          close();
          toast('Resgate concluído', { iconName: 'check' });
          refresh();
        } catch (e) { errorIn(scope, e.message); }
      };
    },
  });
}

function openAddCoin(preset = null) {
  const pre = preset || {};
  const preSymbol = String(pre.symbol || '').toUpperCase();
  const preMeta = COIN_META[preSymbol] || null;
  const preName = pre.name || preMeta?.name || '';
  const prePrice = Number(pre.price);
  const priceValue = Number.isFinite(prePrice) && prePrice > 0
    ? prePrice.toFixed(2).replace('.', ',')
    : '1,00';
  openSheet({
    dark: true,
    title: 'Novo token',
    subtitle: `Escolha no catálogo ou crie um token com qualquer símbolo.`,
    body: `<button type="button" class="catalog-cta" data-open-catalog>
        <span class="catalog-cta-ic">${icon('layers', 20)}</span>
        <span class="catalog-cta-main">
          <strong>Catálogo de moedas</strong>
          <small>${COIN_COUNT} moedas com ícones CC0</small>
        </span>
        ${icon('chevronRight', 18)}
      </button>
      <div class="coin-add-preview" data-add-preview aria-live="polite"></div>
      <div class="row-2">
        <label class="field"><span>Nome</span><input id="coin-name" autocomplete="off" placeholder="Minha Moeda" maxlength="32" value="${esc(preName)}"></label>
        <label class="field"><span>Símbolo</span><input id="coin-symbol" autocomplete="off" placeholder="MIN" maxlength="12" value="${esc(preSymbol)}" style="text-transform:uppercase"></label>
      </div>
      ${amountInput({ id: 'coin-new-price', label: 'Preço unitário', value: priceValue })}
      ${amountInput({ id: 'coin-new-amount', label: 'Quantidade inicial', value: '1000,00', unit: '' })}
      <p class="sheet-note">Preço e quantidade são só seus — nada vem da internet. Os ${COIN_COUNT} ícones do pacote cryptocurrency-icons (CC0) vão junto no app offline.</p>`,
    footer: `<button class="btn btn-primary btn-block" data-do>Adicionar token</button>`,
    onMount(scope, close) {
      const nameEl = scope.querySelector('#coin-name');
      const symbolEl = scope.querySelector('#coin-symbol');
      const previewEl = scope.querySelector('[data-add-preview]');
      let autoName = !!preName;

      const currentMeta = () => COIN_META[symbolEl.value.trim().toUpperCase()] || null;
      const paintPreview = () => {
        const sym = symbolEl.value.trim().toUpperCase();
        const meta = COIN_META[sym] || null;
        const name = nameEl.value.trim() || meta?.name || 'Sua moeda';
        previewEl.innerHTML = `${coinAvatar({ symbol: sym || '?', name, color: meta?.color || '#8B5CF6', glyph: sym.slice(0, 1) || '?' }, 38)}
          <span class="row-main">
            <strong>${esc(name)}</strong>
            <small>${sym ? (meta ? `${esc(sym)} · ícone do catálogo` : `${esc(sym)} · ícone gerado`) : 'Digite ou escolha um símbolo'}</small>
          </span>
          ${meta ? '<span class="catalog-badge">CC0</span>' : ''}`;
      };
      const syncFromSymbol = () => {
        const meta = currentMeta();
        if (autoName) {
          nameEl.value = meta ? meta.name : '';
        } else if (meta && !nameEl.value.trim()) {
          nameEl.value = meta.name;
          autoName = true;
        }
        paintPreview();
      };
      symbolEl.addEventListener('input', syncFromSymbol);
      nameEl.addEventListener('input', () => { autoName = false; paintPreview(); });
      paintPreview();
      scope.querySelector('[data-open-catalog]').onclick = () => openCoinCatalog();
      scope.querySelector('[data-do]').onclick = () => {
        try {
          const name = nameEl.value.trim();
          const symbol = symbolEl.value.trim();
          const price = parseField(scope, '#coin-new-price');
          const amount = parseField(scope, '#coin-new-amount');
          if (!Number.isFinite(price) || price <= 0) throw new Error('Informe um preço válido.');
          if (!Number.isFinite(amount) || amount < 0) throw new Error('Informe uma quantidade válida.');
          addCustomCoin({ name, symbol, price, amount, color: currentMeta()?.color });
          close();
          toast('Token adicionado', { iconName: 'sparkles' });
          refresh();
        } catch (e) { errorIn(scope, e.message); }
      };
    },
  });
}

function openCoinCatalog() {
  let query = '';
  let limit = 60;
  openSheet({
    dark: true,
    title: 'Catálogo de moedas',
    subtitle: `${COIN_COUNT} moedas fictícias com ícones CC0 · toque para escolher`,
    body: `<div class="search-box catalog-search">
        ${icon('search', 18)}
        <input id="catalog-search" type="search" placeholder="Buscar por nome ou símbolo" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" aria-label="Buscar no catálogo">
        <button type="button" class="search-clear" data-catalog-clear aria-label="Limpar busca" hidden>${icon('close', 13)}</button>
      </div>
      <div class="catalog-bar"><span data-catalog-count></span><span>ícones CC0 · offline</span></div>
      <div class="catalog-list" data-catalog-list></div>
      <button type="button" class="btn btn-ghost btn-block catalog-more" data-catalog-more>Mostrar mais</button>
      <p class="sheet-note">Ícones do pacote cryptocurrency-icons (CC0 1.0), embutidos no app e disponíveis offline.</p>`,
    onMount(scope) {
      const input = scope.querySelector('#catalog-search');
      const clearBtn = scope.querySelector('[data-catalog-clear]');
      const listEl = scope.querySelector('[data-catalog-list]');
      const countEl = scope.querySelector('[data-catalog-count]');
      const moreBtn = scope.querySelector('[data-catalog-more]');
      const heldSymbols = new Set(getState().crypto.holdings.map((h) => h.symbol));

      const filtered = () => {
        const terms = normText(query).trim().split(/\s+/).filter(Boolean);
        return COIN_CATALOG.filter((c) => matchesQuery(c, terms));
      };

      const render = () => {
        const items = filtered();
        const shown = items.slice(0, limit);
        const scroll = listEl.scrollTop;
        countEl.textContent = items.length === COIN_COUNT
          ? `${COIN_COUNT} moedas`
          : items.length
            ? `${Math.min(shown.length, items.length)} de ${items.length}`
            : 'Nenhuma moeda';
        listEl.innerHTML = shown.length
          ? shown.map((c) => {
              const held = heldSymbols.has(c.symbol);
              return `<button type="button" class="catalog-row${held ? ' is-held' : ''}" data-catalog-symbol="${esc(c.symbol)}" ${held ? 'disabled aria-label="' + esc(c.name) + ' já está na carteira"' : ''}>
                ${coinAvatar(c, 36)}
                <span class="row-main">
                  <span class="row-title">${esc(c.name)}</span>
                  <span class="row-sub">${esc(c.symbol)}${held ? ' · na carteira' : ''}</span>
                </span>
                <span class="catalog-add">${held ? icon('check', 15) : icon('plus', 16)}</span>
              </button>`;
            }).join('')
          : `<div class="catalog-empty">
              <strong>Nada encontrado</strong>
              <p>Não há moeda com “${esc(query.trim())}” no catálogo.</p>
            </div>`;
        listEl.scrollTop = scroll;
        moreBtn.hidden = items.length <= limit;
        clearBtn.hidden = !query;
        listEl.querySelectorAll('[data-catalog-symbol]').forEach((b) => {
          b.onclick = () => {
            const meta = COIN_META[b.dataset.catalogSymbol];
            if (meta) openAddCoin(meta);
          };
        });
      };

      input.addEventListener('input', () => {
        query = input.value;
        limit = 60;
        render();
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && query) {
          e.preventDefault();
          e.stopPropagation();
          query = '';
          input.value = '';
          limit = 60;
          render();
        }
      });
      clearBtn.onclick = () => {
        query = '';
        input.value = '';
        limit = 60;
        render();
        input.focus();
      };
      moreBtn.onclick = () => {
        limit += 120;
        render();
      };
      render();
    },
  });
}
