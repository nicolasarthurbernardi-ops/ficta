// Ficta — Ações: portfólio, gráfico, ordens e posições

import {
  getState, stocksTotal, stocksDelta, fmtMoney, fmtShort, fmtPct, fmtQty, parseMoney,
  tickStocks, setCash, setStocksTotal, setStockPosition, stockQuote, stockBuy, stockSell,
  rangeDelta, STOCK_RANGES, STOCK_MARKET, save,
} from '../store.js';
import {
  topbar, icon, esc, bindTap, openSheet, showSuccess, toast,
  amountInput, errorIn, parseField, sectionHead, valueTone, sparkline,
} from '../ui.js';

let currentRange = '1M';

function refresh() { document.dispatchEvent(new CustomEvent('ficta:refresh')); }
function go(hash) { location.hash = hash; }

// avatar circular com fundo pastel derivado da cor da marca (estilo LarpBank)
function softTone(hex) {
  const h = String(hex || '#3B82F6').replace('#', '');
  const r = parseInt(h.slice(0, 2), 16) || 59, g = parseInt(h.slice(2, 4), 16) || 130, b = parseInt(h.slice(4, 6), 16) || 246;
  const mix = (c, t, w) => Math.round(c + (t - c) * w);
  return {
    bg: `rgb(${mix(r, 255, .84)}, ${mix(g, 255, .84)}, ${mix(b, 255, .84)})`,
    fg: `rgb(${mix(r, 15, .3)}, ${mix(g, 25, .3)}, ${mix(b, 45, .3)})`,
  };
}

function tickerAvatar(color, label, size = 42) {
  const t = softTone(color);
  return `<span class="stock-ic" style="width:${size}px;height:${size}px;background:${t.bg};color:${t.fg};font-size:${size > 30 ? 15 : 11}px">${esc(String(label).slice(0, 1))}</span>`;
}

function smoothLine(pts) {
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2;
    const my = (pts[i][1] + pts[i + 1][1]) / 2;
    d += ` Q${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)}, ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  const last = pts[pts.length - 1];
  return `${d} L${last[0].toFixed(1)} ${last[1].toFixed(1)}`;
}

function chart(series) {
  const w = 360, h = 154, padX = 4, padY = 12;
  const min = Math.min(...series), max = Math.max(...series);
  const span = max - min || 1;
  const pts = series.map((v, i) => [
    padX + (i / (series.length - 1)) * (w - padX * 2),
    h - padY - ((v - min) / span) * (h - padY * 2),
  ]);
  const line = smoothLine(pts);
  const area = `${line} L${(w - padX).toFixed(1)} ${(h - padY).toFixed(1)} L${padX} ${(h - padY).toFixed(1)} Z`;
  const rising = series[series.length - 1] >= series[0];
  const gid = `fill-${currentRange.replace(/\W/g, '')}`;
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Gráfico simulado do portfólio">
    <defs>
      <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${rising ? '#11B076' : '#E5484D'}" stop-opacity=".2"/>
        <stop offset="100%" stop-color="${rising ? '#11B076' : '#E5484D'}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <path d="${area}" fill="url(#${gid})"/>
    <path d="${line}" fill="none" stroke="${rising ? '#11A56E' : '#E5484D'}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

function holdingRow(h) {
  const value = h.shares * h.price;
  const tone = valueTone(h.change24h);
  return `<button class="row" data-holding="${esc(h.symbol)}">
    ${tickerAvatar(h.color, h.symbol)}
    <span class="row-main">
      <span class="row-title">${esc(h.symbol)}</span>
      <span class="row-sub">${esc(h.name)} · ${fmtQty(h.shares)} cotas</span>
    </span>
    <span class="spark-wrap">${sparkline(h.symbol, h.change24h >= 0, 58, 24)}</span>
    <span class="row-end">
      <span class="row-amount">${fmtMoney(value)}</span>
      <span class="row-sub ${tone === 'up' ? 'up' : tone === 'down' ? 'down' : ''}" style="font-weight:650">${fmtPct(h.change24h)}</span>
    </span>
  </button>`;
}

export function stocksHome() {
  const s = getState();
  const total = stocksTotal();
  const series = s.stocks.charts[currentRange] || s.stocks.charts['1M'];
  const rDelta = rangeDelta(currentRange);
  const rTone = valueTone(rDelta);
  const rAbs = total - total / (1 + rDelta / 100);
  const periodLabel = currentRange === 'Tudo' ? 'tudo' : currentRange.toLowerCase();
  const discover = STOCK_MARKET.filter((m) => !s.stocks.holdings.some((h) => h.symbol === m.symbol));

  const html = `
    ${topbar()}
    <div class="dark-page">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-top:2px">
        <div>
          <h1 class="screen-title">Investindo</h1>
          <div class="hero-value" data-god-total role="button" tabindex="0" aria-label="Portfólio em ações. Toque três vezes para editar.">${fmtMoney(total)}</div>
          <div class="inv-delta ${rTone === 'up' ? 'up' : rTone === 'down' ? 'down' : 'muted'}">
            ${icon(rTone === 'down' ? 'arrowDownLeft' : 'arrowUpRight', 13)}
            ${fmtMoney(Math.abs(rAbs))} (${fmtPct(rDelta)}) <span>· ${periodLabel}</span>
          </div>
        </div>
        <button class="icon-btn" data-refresh-market aria-label="Atualizar cotações">${icon('refresh', 19)}</button>
      </div>

      <div class="chart-box">
        ${chart(series)}
        <div class="ranges">
          ${STOCK_RANGES.map((r) => `<button class="range-btn ${r === currentRange ? 'active' : ''}" data-range="${r}">${r}</button>`).join('')}
        </div>
      </div>

      <button class="cash-row" data-action="cash">
        <span>Poder de compra</span>
        <strong>${fmtMoney(s.stocks.cash)} ${icon('chevronRight', 15)}</strong>
      </button>

      <section class="section">
        ${sectionHead('Ações', `<span class="section-link">${s.stocks.holdings.length} ativos</span>`)}
        <div class="list-card">
          ${s.stocks.holdings.length ? s.stocks.holdings.map(holdingRow).join('') : '<div class="empty">Nenhuma posição. Compre um ativo abaixo.</div>'}
        </div>
      </section>

      ${discover.length ? `<section class="section">
        ${sectionHead('Descobrir', '<span class="section-link">toque para comprar</span>')}
        <div class="list-card">
          ${discover.map((m) => `<button class="row" data-market-stock="${esc(m.symbol)}">
            ${tickerAvatar(m.color, m.symbol)}
            <span class="row-main"><span class="row-title">${esc(m.name)}</span><span class="row-sub">${esc(m.symbol)} · ${fmtMoney(m.price)}</span></span>
            <span class="spark-wrap">${sparkline(m.symbol, m.change24h >= 0, 58, 24)}</span>
            <span class="row-end"><span class="row-amount">${fmtMoney(m.price)}</span><span class="row-sub ${m.change24h > 0 ? 'up' : 'down'}" style="font-weight:650">${fmtPct(m.change24h)}</span></span>
          </button>`).join('')}
        </div>
      </section>` : ''}

      <div class="market-note">
        <span>${icon('refresh', 13)} cotações simuladas neste aparelho</span>
      </div>
      <p class="marquee-note">${icon('shield', 13)} nenhuma ordem chega a uma corretora real</p>
    </div>`;

  return {
    html,
    mount(root) {
      bindTap(root.querySelector('[data-god-total]'), { onGod: () => openTotalEditor() });
      root.querySelector('[data-refresh-market]').onclick = () => {
        tickStocks();
        refresh();
        toast('Cotações atualizadas', { iconName: 'refresh' });
      };
      root.querySelector('[data-action="cash"]').onclick = () => openCashEditor();
      root.querySelectorAll('[data-range]').forEach((b) => {
        b.onclick = () => { currentRange = b.dataset.range; refresh(); };
      });
      root.querySelectorAll('[data-holding]').forEach((row) => {
        const symbol = row.dataset.holding;
        bindTap(row, {
          onTap: () => openStockDetail(symbol),
          onGod: () => openPositionEditor(symbol),
        });
      });
      root.querySelectorAll('[data-market-stock]').forEach((row) => {
        row.onclick = () => openStockDetail(row.dataset.marketStock);
      });

      const timer = setInterval(() => {
        tickStocks();
        if (!document.body.classList.contains('has-sheet')) refresh();
      }, 60000);
      return () => clearInterval(timer);
    },
  };
}

/* ------------------------------------------------------------------ */
/* Detalhe do ativo                                                    */
/* ------------------------------------------------------------------ */

function openStockDetail(symbol) {
  const q = stockQuote(symbol);
  if (!q) return;
  const s = getState();
  const held = s.stocks.holdings.find((x) => x.symbol === symbol);
  const positive = q.change24h >= 0;
  const swing = Math.min(0.12, Math.abs(q.change24h) / 100 * 1.8 + 0.012);
  const low = q.price * (1 - swing);
  const high = q.price * (1 + swing * 0.86);
  const value = held ? held.shares * held.price : 0;

  openSheet({
    title: q.name,
    subtitle: `${q.symbol} · cotação simulada`,
    body: `<div class="stock-detail">
      <div class="sd-head">
        ${tickerAvatar(q.color, q.symbol, 48)}
        <div class="sd-price">
          <strong>${fmtMoney(q.price)}</strong>
          <span class="${positive ? 'up' : 'down'}">${icon(positive ? 'arrowUpRight' : 'arrowDownLeft', 13)} ${fmtPct(q.change24h)} hoje</span>
        </div>
      </div>
      <div class="sd-chart">${sparkline(q.symbol, positive, 320, 86)}</div>
      <div class="sd-stats">
        <div><span>Mín. 24h</span><strong>${fmtMoney(low)}</strong></div>
        <div><span>Máx. 24h</span><strong>${fmtMoney(high)}</strong></div>
      </div>
      ${held ? `<div class="mini-item">
        <span class="row-main"><strong>Sua posição</strong><small>${fmtQty(held.shares)} cotas · ${fmtMoney(value)}</small></span>
        <span class="chip ${held.change24h >= 0 ? 'ok' : 'warn'}">${fmtPct(held.change24h)}</span>
      </div>` : '<p class="sheet-note">Você ainda não tem posição neste ativo. Use “Comprar” para entrar na simulação.</p>'}
      <p class="sheet-note">Cotação, variação e posição são fictícias. Nenhuma ordem chega a uma corretora real.</p>
    </div>`,
    footer: `<div class="btn-row">
      ${held ? `<button class="btn btn-ghost" data-sell>Vender</button>` : ''}
      <button class="btn btn-primary" data-buy>Comprar</button>
    </div>`,
    onMount(scope) {
      scope.querySelector('[data-buy]').onclick = () => openTrade(symbol, 'buy');
      const sell = scope.querySelector('[data-sell]');
      if (sell) sell.onclick = () => openTrade(symbol, 'sell');
    },
  });
}

/* ------------------------------------------------------------------ */
/* Comprar / vender                                                    */
/* ------------------------------------------------------------------ */

function openTrade(symbol, initialSide = 'buy') {
  const q = stockQuote(symbol);
  if (!q) return;
  const s = getState();
  const held = s.stocks.holdings.find((h) => h.symbol === symbol);
  const shares = held ? held.shares : 0;
  let side = initialSide;

  openSheet({
    dark: false,
    title: `${q.symbol} · ${q.name}`,
    subtitle: `Preço simulado ${fmtMoney(q.price)} · ${fmtPct(q.change24h)} hoje`,
    body: `<div class="seg" data-side>
        <button data-side-btn="buy" class="${side === 'buy' ? 'active' : ''}">Comprar</button>
        <button data-side-btn="sell" class="${side === 'sell' ? 'active' : ''}" ${shares <= 0 ? 'disabled style="opacity:.4"' : ''}>Vender</button>
      </div>
      ${amountInput({ id: 'trade-qty', label: 'Quantidade de cotas', placeholder: '0', unit: q.symbol })}
      ${amountInput({ id: 'trade-price', label: 'Preço da ordem', value: q.price.toFixed(2).replace('.', ',') })}
      <div class="mini-item">
        <span class="row-main"><strong data-total>Total: ${fmtMoney(0)}</strong><small data-avail>Poder de compra ${fmtMoney(s.stocks.cash)}${shares > 0 ? ` · você tem ${fmtQty(shares)} cotas` : ''}</small></span>
      </div>
      <div class="preset-row" data-presets>
        <button class="preset" data-qty="1">1 cota</button>
        <button class="preset" data-qty="5">5 cotas</button>
        <button class="preset" data-qty="10">10 cotas</button>
      </div>
      <p class="sheet-note">Ordens são executadas na hora, só dentro do app.</p>`,
    footer: `<button class="btn btn-primary btn-block" data-do>Comprar</button>`,
    onMount(scope, close) {
      const qtyInput = scope.querySelector('#trade-qty');
      const priceInput = scope.querySelector('#trade-price');
      const totalEl = scope.querySelector('[data-total]');
      const doBtn = scope.querySelector('[data-do]');
      const presets = scope.querySelector('[data-presets]');
      const priceLabel = priceInput.closest('.field')?.querySelector('span');
      const marketPrice = () => {
        const live = getState().stocks.holdings.find((x) => x.symbol === symbol);
        return live ? live.price : q.price;
      };
      const update = () => {
        const qty = parseMoney(qtyInput.value) || 0;
        const price = side === 'sell' ? marketPrice() : parseMoney(priceInput.value) || 0;
        if (side === 'sell') priceInput.value = price.toFixed(2).replace('.', ',');
        totalEl.textContent = `Total: ${fmtMoney(qty * price)}`;
      };
      qtyInput.addEventListener('input', update);
      priceInput.addEventListener('input', update);
      presets.querySelectorAll('[data-qty]').forEach((b) => {
        b.onclick = () => { qtyInput.value = b.dataset.qty; update(); };
      });

      const setSide = (next) => {
        side = next;
        scope.querySelectorAll('[data-side-btn]').forEach((b) => b.classList.toggle('active', b.dataset.sideBtn === side));
        doBtn.textContent = side === 'buy' ? 'Comprar' : 'Vender';
        priceInput.disabled = side === 'sell';
        if (priceLabel) priceLabel.textContent = side === 'sell' ? 'Preço de mercado' : 'Preço da ordem';
        presets.innerHTML = side === 'buy'
          ? `<button class="preset" data-qty="1">1 cota</button><button class="preset" data-qty="5">5 cotas</button><button class="preset" data-qty="10">10 cotas</button>`
          : `<button class="preset" data-pct="25">25%</button><button class="preset" data-pct="50">50%</button><button class="preset" data-pct="100">Tudo</button>`;
        presets.querySelectorAll('[data-qty]').forEach((b) => {
          b.onclick = () => { qtyInput.value = b.dataset.qty; update(); };
        });
        presets.querySelectorAll('[data-pct]').forEach((b) => {
          b.onclick = () => {
            qtyInput.value = String((shares * Number(b.dataset.pct)) / 100).replace('.', ',');
            update();
          };
        });
        update();
      };

      scope.querySelectorAll('[data-side-btn]').forEach((b) => {
        if (b.disabled) return;
        b.onclick = () => setSide(b.dataset.sideBtn);
      });
      if (side === 'sell') setSide('sell');

      doBtn.onclick = () => {
        try {
          const qty = parseField(scope, '#trade-qty');
          const price = parseField(scope, '#trade-price');
          if (!Number.isFinite(qty) || qty <= 0) throw new Error('Informe uma quantidade maior que zero.');
          if (!Number.isFinite(price) || price <= 0) throw new Error('Informe um preço válido.');
          const total = side === 'buy' ? stockBuy(symbol, qty, price) : stockSell(symbol, qty);
          close();
          showSuccess({
            title: 'Ordem executada',
            text: side === 'buy'
              ? `Você comprou ${fmtQty(qty)} ${symbol} por ${fmtMoney(total)}.`
              : `Você vendeu ${fmtQty(qty)} ${symbol} por ${fmtMoney(total)}.`,
            onAction: refresh,
          });
        } catch (e) { errorIn(scope, e.message); }
      };
    },
  });
}

function openPositionEditor(symbol) {
  const s = getState();
  const h = s.stocks.holdings.find((x) => x.symbol === symbol);
  if (!h) return;
  openSheet({
    dark: false,
    title: `Editar ${symbol}`,
    subtitle: 'Ajuste sua posição e o preço sem passar por corretora.',
    body: `${amountInput({ id: 'pos-shares', label: 'Quantidade de cotas', value: String(h.shares).replace('.', ','), unit: h.symbol })}
      ${amountInput({ id: 'pos-price', label: 'Preço unitário', value: h.price.toFixed(2).replace('.', ',') })}
      <p class="sheet-note">O valor da posição recalcula na hora.</p>`,
    footer: `<button class="btn btn-primary btn-block" data-save>Salvar posição</button>`,
    onMount(scope, close) {
      scope.querySelector('[data-save]').onclick = () => {
        const shares = parseField(scope, '#pos-shares');
        const price = parseField(scope, '#pos-price');
        if (!Number.isFinite(shares) || shares < 0) return errorIn(scope, 'Informe uma quantidade válida.');
        if (!Number.isFinite(price) || price <= 0) return errorIn(scope, 'Informe um preço válido.');
        setStockPosition(symbol, { shares, price });
        close();
        toast('Posição atualizada', { iconName: 'pencil' });
        refresh();
      };
    },
  });
}

function openTotalEditor() {
  const total = stocksTotal();
  openSheet({
    dark: false,
    title: 'Ajustar portfólio',
    subtitle: 'Defina o total e todas as posições são reescaladas na mesma proporção.',
    body: `${amountInput({ id: 'stocks-total', label: 'Novo valor total', value: total.toFixed(2).replace('.', ',') })}
      <div class="preset-row">
        <button class="preset" data-set="100000">${fmtShort(100000)}</button>
        <button class="preset" data-set="500000">${fmtShort(500000)}</button>
        <button class="preset" data-set="1000000">${fmtShort(1000000)}</button>
      </div>
      <p class="sheet-note">O poder de compra não muda; só o valor das posições.</p>`,
    footer: `<button class="btn btn-primary btn-block" data-save>Reescalar portfólio</button>`,
    onMount(scope, close) {
      scope.querySelectorAll('[data-set]').forEach((b) => {
        b.onclick = () => { scope.querySelector('#stocks-total').value = (Number(b.dataset.set)).toFixed(2).replace('.', ','); };
      });
      scope.querySelector('[data-save]').onclick = () => {
        const v = parseField(scope, '#stocks-total');
        if (!Number.isFinite(v) || v < 0) return errorIn(scope, 'Informe um valor válido.');
        setStocksTotal(v);
        close();
        toast(`Portfólio agora vale ${fmtMoney(stocksTotal())}`, { iconName: 'sparkles' });
        refresh();
      };
    },
  });
}

function openCashEditor() {
  const s = getState();
  openSheet({
    dark: false,
    title: 'Poder de compra',
    subtitle: 'Dinheiro fictício disponível para novas ordens.',
    body: `${amountInput({ id: 'stock-cash', label: 'Valor disponível', value: s.stocks.cash.toFixed(2).replace('.', ',') })}
      <div class="preset-row">
        <button class="preset" data-set="1000">${fmtShort(1000)}</button>
        <button class="preset" data-set="10000">${fmtShort(10000)}</button>
        <button class="preset" data-set="100000">${fmtShort(100000)}</button>
      </div>`,
    footer: `<button class="btn btn-primary btn-block" data-save>Salvar</button>`,
    onMount(scope, close) {
      scope.querySelectorAll('[data-set]').forEach((b) => {
        b.onclick = () => { scope.querySelector('#stock-cash').value = (Number(b.dataset.set)).toFixed(2).replace('.', ','); };
      });
      scope.querySelector('[data-save]').onclick = () => {
        const v = parseField(scope, '#stock-cash');
        if (!Number.isFinite(v) || v < 0) return errorIn(scope, 'Informe um valor válido.');
        setCash(v);
        close();
        toast('Poder de compra atualizado', { iconName: 'check' });
        refresh();
      };
    },
  });
}
