// Ficta — E-commerce: dashboard de vendas fictício

import {
  getState, fmtMoney, fmtPct, timeAgo, parseMoney, updateEcomMetric,
  setStoreName, addProduct, removeProduct, simulateSale, save,
} from '../store.js';
import {
  topbar, icon, esc, bindTap, openSheet, openConfirm, toast,
  errorIn, parseField, sectionHead, showBanner, playChime, showSuccess, downloadBlob,
} from '../ui.js';

function refresh() { document.dispatchEvent(new CustomEvent('ficta:refresh')); }
function go(hash) { location.hash = hash; }

function metricCard(key, label, value, foot, { lead = false } = {}) {
  return `<button class="metric ${lead ? 'lead' : ''}" data-metric="${key}">
    <span class="label">${esc(label)} ${icon('pencil', 12)}</span>
    <span class="value">${value}</span>
    <span class="foot">${foot}</span>
  </button>`;
}

function statusChip(status) {
  if (status === 'Pago') return `<span class="chip ok">Pago</span>`;
  if (status === 'Pendente') return `<span class="chip warn">Pendente</span>`;
  return `<span class="chip">${esc(status)}</span>`;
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

function salesChart(series) {
  const w = 342, h = 168, padL = 46, padR = 6, padT = 10, padB = 24;
  const n = series.length;
  const rawMax = Math.max(...series, 1);
  const top = rawMax * 1.18;
  const x = (i) => padL + (i / (n - 1)) * (w - padL - padR);
  const y = (v) => padT + (1 - v / top) * (h - padT - padB);
  const pts = series.map((v, i) => [x(i), y(v)]);
  // linha comparativa ilustrativa (período anterior fictício, derivado dos próprios dados)
  const prev = series.map((v, i) => [x(i), y(v * 0.62 + series[(n - 1 - i + n) % n] * 0.16 + rawMax * 0.04)]);
  const line = smoothLine(pts);
  const linePrev = smoothLine(prev);
  const base = (h - padB).toFixed(1);
  const area = `${line} L${(w - padR).toFixed(1)} ${base} L${padL} ${base} Z`;
  const fmtAxis = (v) => (v >= 1000 ? `${(v / 1000).toFixed(1).replace('.', ',')}k` : String(Math.round(v)));
  const ticks = [top, top / 2, 0];
  const mid = Math.floor((n - 1) / 2);
  return `<svg class="sales-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Gráfico simulado de vendas dos últimos 14 dias">
    <defs>
      <linearGradient id="sales-fill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#2668D9" stop-opacity=".22"/>
        <stop offset="100%" stop-color="#2668D9" stop-opacity="0"/>
      </linearGradient>
    </defs>
    ${ticks.map((v) => `<line class="grid-line" x1="${padL}" x2="${w - padR}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/>
      <text x="${padL - 7}" y="${(y(v) + 3.5).toFixed(1)}" text-anchor="end">${fmtAxis(v)}</text>`).join('')}
    <path d="${area}" fill="url(#sales-fill)"/>
    <path d="${linePrev}" fill="none" stroke="#A9C2EE" stroke-width="1.6" stroke-dasharray="4 5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${line}" fill="none" stroke="#2668D9" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="${padL}" y="${h - 4}" text-anchor="start">há 14 dias</text>
    <text x="${x(mid).toFixed(1)}" y="${h - 4}" text-anchor="middle">7 dias</text>
    <text x="${w - padR}" y="${h - 4}" text-anchor="end">hoje</text>
  </svg>`;
}

export function ecomHome() {
  const s = getState();
  const e = s.ecom;
  const chartTotal = e.chart.reduce((a, b) => a + b, 0);
  const half = Math.floor(e.chart.length / 2);
  const prevSum = e.chart.slice(0, half).reduce((a, b) => a + b, 0) || 1;
  const lastSum = e.chart.slice(half).reduce((a, b) => a + b, 0);
  const trend = ((lastSum / prevSum) - 1) * 100;
  const trendText = `${trend >= 0 ? '↗' : '↘'} ${Math.abs(trend).toFixed(1).replace('.', ',')}%`;
  const trendFoot = `<b class="${trend >= 0 ? '' : 'down'}">${trendText}</b> <span>vs. 7 dias anteriores</span>`;
  const paid = e.orders.filter((o) => o.status === 'Pago').length;
  const pending = e.orders.filter((o) => o.status === 'Pendente').length;
  const stock = e.products.reduce((a, p) => a + p.stock, 0);
  const topProduct = [...e.products].sort((a, b) => b.sold - a.sold)[0];
  const lowStock = e.products.filter((p) => p.stock <= 10).sort((a, b) => a.stock - b.stock);

  const miniMetric = (value, label, ic) => `<div class="mini-metric">
    <span class="mm-value">${value}</span>
    <span class="mm-label">${esc(label)}</span>
    ${ic}
  </div>`;

  const html = `
    ${topbar()}
    <div class="page">
      <div class="store-head">
        <div>
          <h1 data-god-store role="button" tabindex="0" aria-label="Nome da loja. Toque três vezes para editar.">${esc(e.storeName)}</h1>
          <p><span class="live-dot"></span> loja fictícia · painel local</p>
        </div>
        <button class="icon-btn" data-action="edit-store" aria-label="Editar nome da loja">${icon('pencil', 18)}</button>
      </div>

      <div class="dash-filters">
        <button class="filter-pill" data-filter-demo>Últimos 14 dias ${icon('chevronDown', 14)}</button>
        <button class="filter-pill" data-filter-demo><span class="live-dot"></span> Ao vivo</button>
        <button class="filter-pill report" data-report>${icon('bill', 14)} Relatório</button>
      </div>

      <div class="metrics-grid top-metrics">
        ${metricCard('revenue', 'Vendas totais', fmtMoney(e.metrics.revenue), trendFoot, { lead: true })}
        ${metricCard('orders', 'Pedidos', String(e.metrics.orders), 'hoje · toque para editar', { lead: true })}
      </div>

      <section class="section" style="margin-top:16px">
        <div class="panel">
          <div style="display:flex;align-items:baseline;justify-content:space-between;gap:10px">
            <div>
              <p class="h2" style="font-size:15px">Vendas nos últimos 14 dias</p>
              <p class="small muted" style="margin-top:3px">histórico gerado localmente</p>
            </div>
            <strong class="tnum" style="font-size:15px">${fmtMoney(chartTotal)}</strong>
          </div>
          ${salesChart(e.chart)}
          <div class="chart-legend"><span><i></i>Vendas</span><span><i class="dash"></i>Período anterior</span></div>
        </div>

        <div class="mini-metrics">
          <button class="mini-metric" data-metric="conversion">
            <span class="mm-value">${e.metrics.conversion.toFixed(2).replace('.', ',')}%</span>
            <span class="mm-label">Conversão</span>
            ${icon('pencil', 12)}
          </button>
          <button class="mini-metric" data-metric="aov">
            <span class="mm-value">${fmtMoney(e.metrics.aov)}</span>
            <span class="mm-label">Ticket médio</span>
            ${icon('pencil', 12)}
          </button>
          ${miniMetric(paid, 'Pedidos pagos', icon('check', 12))}
          ${miniMetric(pending, 'Pendentes', icon('clock', 12))}
          ${miniMetric(e.products.length, 'Produtos', icon('bag', 12))}
          ${miniMetric(stock, 'Em estoque', `${icon('users', 12)}`)}
        </div>

        <div class="store-actions">
          <button class="btn btn-primary" data-action="sale">${icon('bolt', 17)} Simular venda</button>
          <button class="btn btn-ghost" data-action="add-product">${icon('plus', 17)} Produto</button>
        </div>
      </section>

      <section class="section">
        ${sectionHead('Insights da loja', '<span class="section-link">simulados</span>')}
        <div class="insights">
          <div class="insight-card tint-blue">
            <span class="insight-ic">${icon('award', 18)}</span>
            <strong>${topProduct ? esc(topProduct.name) : 'Sem produtos'}</strong>
            <p>${topProduct ? `${topProduct.sold} vendidos · campeão de vendas` : 'Adicione um produto para começar.'}</p>
          </div>
          <div class="insight-card tint-green">
            <span class="insight-ic">${icon('bag', 18)}</span>
            <strong>${lowStock.length ? `${lowStock.length} em alerta` : 'Estoque saudável'}</strong>
            <p>${lowStock.length ? `${lowStock.slice(0, 2).map((p) => `${esc(p.name)} (${p.stock})`).join(' · ')}` : 'Nenhum produto com 10 unidades ou menos.'}</p>
          </div>
          <div class="insight-card tint-amber">
            <span class="insight-ic">${icon('target', 18)}</span>
            <strong>${e.metrics.conversion.toFixed(2).replace('.', ',')}% de conversão</strong>
            <p>${e.metrics.conversion >= 3 ? 'Acima da meta fictícia de 3%.' : `Meta fictícia de 3% — faltam ${(3 - e.metrics.conversion).toFixed(2).replace('.', ',')} p.p.`}</p>
          </div>
        </div>
        <p class="sheet-note" style="margin:10px 4px 0">Toque em “Simular venda” para gerar um pedido novo — ele aparece aqui, nos pedidos recentes e nas notificações.</p>
      </section>

      <section class="section">
        ${sectionHead('Produtos', `<button class="text-btn" data-action="add-product">${icon('plus', 12)} novo</button>`)}
        <div class="list-card">
          ${e.products.map((p) => `<button class="row" data-product="${p.id}">
            <span class="tx-emoji">${p.emoji || '📦'}</span>
            <span class="row-main">
              <span class="row-title">${esc(p.name)}</span>
              <span class="row-sub ${p.stock <= 10 ? 'low-stock' : ''}">${p.stock} em estoque · ${p.sold} vendidos</span>
            </span>
            <span class="row-amount">${fmtMoney(p.price)}</span>
          </button>`).join('') || '<div class="empty">Nenhum produto. Adicione o primeiro.</div>'}
        </div>
      </section>

      <section class="section">
        ${sectionHead('Pedidos recentes', `<button class="text-btn" data-action="sale">simular</button>`)}
        <div class="list-card">
          ${e.orders.slice(0, 8).map((o) => `<div class="row row-static">
            <span class="tx-emoji">${o.emoji || '📦'}</span>
            <span class="row-main">
              <span class="row-title">${esc(o.product)}</span>
              <span class="tx-meta">${esc(o.id)} · ${timeAgo(o.time)}</span>
            </span>
            <span class="row-end">
              <span class="row-amount">${fmtMoney(o.value)}</span>
              ${statusChip(o.status)}
            </span>
          </div>`).join('') || '<div class="empty">Nenhum pedido ainda.</div>'}
        </div>
      </section>

      <p class="marquee-note">${icon('shield', 13)} vendas, clientes e produtos são fictícios</p>
    </div>`;

  return {
    html,
    mount(root) {
      bindTap(root.querySelector('[data-god-store]'), { onGod: () => editStoreName() });
      root.querySelector('[data-action="edit-store"]').onclick = () => editStoreName();
      root.querySelectorAll('[data-action="sale"]').forEach((b) => { b.onclick = () => doSale(); });
      root.querySelectorAll('[data-action="add-product"]').forEach((b) => { b.onclick = () => openAddProduct(); });
      root.querySelectorAll('[data-metric]').forEach((card) => {
        card.onclick = () => openMetricEditor(card.dataset.metric);
      });
      root.querySelectorAll('[data-filter-demo]').forEach((b) => {
        b.onclick = () => toast('Filtro ilustrativo — o painel mostra sempre os últimos 14 dias', { iconName: 'info' });
      });
      root.querySelector('[data-report]').onclick = () => openReport();
      root.querySelectorAll('[data-product]').forEach((row) => {
        row.onclick = () => openProduct(row.dataset.product);
      });
    },
  };
}

/* ------------------------------------------------------------------ */
/* Relatório em PNG                                                    */
/* ------------------------------------------------------------------ */

function roundRectPath(ctx, x, y, w, h, r) {
  if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); return; }
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function reportCanvas() {
  const e = getState().ecom;
  const paid = e.orders.filter((o) => o.status === 'Pago').length;
  const pending = e.orders.filter((o) => o.status === 'Pendente').length;
  const topProduct = [...e.products].sort((a, b) => b.sold - a.sold)[0];
  const lowStock = e.products.filter((p) => p.stock <= 10).sort((a, b) => a.stock - b.stock);
  const W = 1080, H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const FONT = '"SF Pro", "SF Pro Display", "Segoe UI Variable Display", "Segoe UI", Roboto, Arial, sans-serif';

  const card = (x, y, w, h) => {
    ctx.fillStyle = '#FFFFFF';
    roundRectPath(ctx, x, y, w, h, 26);
    ctx.fill();
    ctx.strokeStyle = 'rgba(16, 34, 64, .07)';
    ctx.lineWidth = 2;
    ctx.stroke();
  };

  ctx.fillStyle = '#F2F6FC';
  ctx.fillRect(0, 0, W, H);

  const head = ctx.createLinearGradient(0, 0, W, 0);
  head.addColorStop(0, '#173F8E');
  head.addColorStop(.52, '#2668D9');
  head.addColorStop(1, '#3B82F6');
  ctx.fillStyle = head;
  ctx.fillRect(0, 0, W, 370);

  ctx.save();
  ctx.globalAlpha = .12;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.arc(W - 90, 80, 220, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(W - 340, 330, 120, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.font = `800 46px ${FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('ficta', 64, 94);
  const brandW = ctx.measureText('ficta').width;
  ctx.fillStyle = '#5EEAD4';
  ctx.fillText('.', 64 + brandW, 94);

  ctx.font = `700 20px ${FONT}`;
  const badge = 'SIMULAÇÃO';
  const badgeW = ctx.measureText(badge).width + 44;
  ctx.strokeStyle = 'rgba(255, 255, 255, .45)';
  ctx.lineWidth = 2;
  roundRectPath(ctx, W - 64 - badgeW, 58, badgeW, 48, 24);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, .85)';
  ctx.textAlign = 'center';
  ctx.fillText(badge, W - 64 - badgeW / 2, 90);
  ctx.textAlign = 'left';

  ctx.font = `600 18px ${FONT}`;
  ctx.fillStyle = 'rgba(255, 255, 255, .68)';
  ctx.fillText('RELATÓRIO DA LOJA · ÚLTIMOS 14 DIAS', 64, 168);
  ctx.font = `800 56px ${FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(e.storeName, 64, 240, W - 128);
  ctx.font = `600 20px ${FONT}`;
  ctx.fillStyle = 'rgba(255, 255, 255, .76)';
  const date = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
  ctx.fillText(`Gerado em ${date} · dados fictícios`, 64, 292);

  const metricCard = (x, label, value, foot) => {
    card(x, 416, 460, 168);
    ctx.font = `600 19px ${FONT}`;
    ctx.fillStyle = '#64748B';
    ctx.fillText(label, x + 28, 462);
    ctx.font = `800 46px ${FONT}`;
    ctx.fillStyle = '#0B1526';
    ctx.fillText(value, x + 28, 528, 404);
    ctx.font = `600 18px ${FONT}`;
    ctx.fillStyle = '#8494AC';
    ctx.fillText(foot, x + 28, 562, 404);
  };
  metricCard(64, 'Vendas totais', fmtMoney(e.metrics.revenue), 'faturamento simulado');
  metricCard(556, 'Pedidos', String(e.metrics.orders), `${paid} pagos · ${pending} pendentes`);

  card(64, 616, 952, 316);
  ctx.font = `700 21px ${FONT}`;
  ctx.fillStyle = '#0B1526';
  ctx.fillText('Vendas nos últimos 14 dias', 96, 660);
  ctx.textAlign = 'right';
  ctx.font = `700 19px ${FONT}`;
  ctx.fillStyle = '#2668D9';
  ctx.fillText(fmtMoney(e.chart.reduce((a, b) => a + b, 0)), W - 96, 660);
  ctx.textAlign = 'left';

  const chartX = 100, chartY = 696, chartW = 880, chartH = 194;
  const maxV = Math.max(...e.chart, 1) * 1.12;
  const xAt = (i) => chartX + (i / (e.chart.length - 1)) * chartW;
  const yAt = (v) => chartY + (1 - v / maxV) * chartH;
  ctx.strokeStyle = 'rgba(38, 104, 217, .1)';
  ctx.lineWidth = 1;
  for (let g = 0; g < 3; g++) {
    const y = chartY + (chartH / 2) * g;
    ctx.beginPath(); ctx.moveTo(chartX, y); ctx.lineTo(chartX + chartW, y); ctx.stroke();
  }
  const pts = e.chart.map((v, i) => [xAt(i), yAt(v)]);
  const fill = ctx.createLinearGradient(0, chartY, 0, chartY + chartH);
  fill.addColorStop(0, 'rgba(38, 104, 217, .22)');
  fill.addColorStop(1, 'rgba(38, 104, 217, 0)');
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.lineTo(chartX + chartW, chartY + chartH);
  ctx.lineTo(chartX, chartY + chartH);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.strokeStyle = '#2668D9';
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();

  const stat = (x, label, value, foot) => {
    card(x, 958, 304, 136);
    ctx.font = `600 17px ${FONT}`;
    ctx.fillStyle = '#64748B';
    ctx.fillText(label, x + 24, 998);
    ctx.font = `800 34px ${FONT}`;
    ctx.fillStyle = '#0B1526';
    ctx.fillText(value, x + 24, 1045, 256);
    ctx.font = `600 16px ${FONT}`;
    ctx.fillStyle = '#8494AC';
    ctx.fillText(foot, x + 24, 1074, 256);
  };
  stat(64, 'Conversão', `${e.metrics.conversion.toFixed(2).replace('.', ',')}%`, 'taxa simulada');
  stat(388, 'Ticket médio', fmtMoney(e.metrics.aov), 'por pedido');
  stat(712, 'Pedidos pagos', String(paid), `de ${e.orders.length} no histórico`);

  card(64, 1118, 460, 150);
  ctx.font = `600 17px ${FONT}`;
  ctx.fillStyle = '#64748B';
  ctx.fillText('PRODUTO CAMPEÃO', 92, 1158);
  ctx.font = `800 30px ${FONT}`;
  ctx.fillStyle = '#0B1526';
  ctx.fillText(topProduct ? topProduct.name : 'Sem produtos', 92, 1200, 404);
  ctx.font = `600 17px ${FONT}`;
  ctx.fillStyle = '#8494AC';
  ctx.fillText(topProduct ? `${topProduct.sold} vendidos · ${fmtMoney(topProduct.price)}` : 'Adicione um produto', 92, 1234, 404);

  card(556, 1118, 460, 150);
  ctx.font = `600 17px ${FONT}`;
  ctx.fillStyle = lowStock.length ? '#B45309' : '#64748B';
  ctx.fillText('ESTOQUE EM ALERTA', 584, 1158);
  ctx.font = `800 30px ${FONT}`;
  ctx.fillStyle = lowStock.length ? '#B45309' : '#0B1526';
  ctx.fillText(lowStock.length ? `${lowStock.length} produto${lowStock.length > 1 ? 's' : ''}` : 'Tudo tranquilo', 584, 1200, 404);
  ctx.font = `600 17px ${FONT}`;
  ctx.fillStyle = '#8494AC';
  ctx.fillText(lowStock.length ? `${lowStock[0].name} · ${lowStock[0].stock} unidades` : 'Nenhum item com 10 unidades ou menos', 584, 1234, 404);

  ctx.strokeStyle = 'rgba(16, 34, 64, .12)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(64, 1300); ctx.lineTo(W - 64, 1300); ctx.stroke();
  ctx.font = `600 17px ${FONT}`;
  ctx.fillStyle = 'rgba(11, 21, 38, .48)';
  ctx.fillText('dados fictícios · sem valor real · feito no Ficta', 64, 1330);
  ctx.textAlign = 'right';
  ctx.fillText('ficta.app', W - 64, 1330);
  ctx.textAlign = 'left';

  return canvas;
}

function openReport() {
  const e = getState().ecom;
  const canvas = reportCanvas();
  const url = canvas.toDataURL('image/png');
  const slug = String(e.storeName).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'loja';
  const filename = `ficta-relatorio-${slug}.png`;

  openSheet({
    title: 'Relatório da loja',
    subtitle: 'Imagem fictícia gerada neste aparelho.',
    body: `<img class="canvas-preview report-preview" src="${url}" alt="Relatório fictício do painel de vendas">
      <div class="mini-list">
        <div class="mini-item">
          <span class="row-main"><strong>${esc(e.storeName)}</strong><small>Últimos 14 dias · ${e.orders.length} pedidos no histórico</small></span>
          <span class="chip">simulação</span>
        </div>
      </div>
      <p class="sheet-note">O rodapé identifica a imagem como simulação. Compartilhe só como ficção.</p>`,
    footer: `<div class="btn-row">
      <button class="btn btn-ghost" data-share>${icon('share', 16)} Compartilhar</button>
      <button class="btn btn-primary" data-download>${icon('download', 16)} Baixar PNG</button>
    </div>`,
    onMount(scope) {
      scope.querySelector('[data-download]').onclick = () => {
        canvas.toBlob((blob) => {
          if (!blob) return;
          downloadBlob(filename, blob);
          toast('Relatório salvo', { iconName: 'download' });
        }, 'image/png');
      };
      scope.querySelector('[data-share]').onclick = async () => {
        try {
          const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
          if (!blob) throw new Error('Falha ao gerar imagem');
          const file = new File([blob], filename, { type: 'image/png' });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: 'Ficta — relatório fictício' });
          } else {
            downloadBlob(filename, blob);
            toast('Compartilhamento indisponível — baixei o PNG', { iconName: 'download' });
          }
        } catch (err) {
          toast('Não foi possível compartilhar', { iconName: 'info', tone: 'warn' });
        }
      };
    },
  });
}

function doSale() {
  try {
    const { product, order } = simulateSale();
    playChime();
    showBanner({ app: 'Vendas', title: `Novo pedido ${order.id}`, body: `${product.name} · ${fmtMoney(order.value)}` }, () => go('#/notify'));
    toast('Venda simulada registrada', { iconName: 'bag' });
    refresh();
  } catch (e) {
    toast(e.message, { iconName: 'info', tone: 'warn' });
  }
}

function editStoreName() {
  const e = getState().ecom;
  openSheet({
    title: 'Nome da loja',
    subtitle: 'É o nome que aparece no painel e nos pedidos.',
    body: `<label class="field"><span>Loja</span><input id="store-name" value="${esc(e.storeName)}" maxlength="28" autocomplete="off"></label>`,
    footer: `<button class="btn btn-primary btn-block" data-save>Salvar</button>`,
    onMount(scope, close) {
      scope.querySelector('[data-save]').onclick = () => {
        const v = scope.querySelector('#store-name').value.trim();
        if (!v) return errorIn(scope, 'Informe um nome.');
        setStoreName(v);
        close();
        refresh();
      };
    },
  });
}

function openMetricEditor(key) {
  const e = getState().ecom;
  const map = {
    revenue: { label: 'Faturamento de hoje', suffix: 'moeda', value: e.metrics.revenue },
    orders: { label: 'Pedidos de hoje', suffix: '', value: e.metrics.orders },
    conversion: { label: 'Taxa de conversão', suffix: '%', value: e.metrics.conversion },
    aov: { label: 'Ticket médio', suffix: 'moeda', value: e.metrics.aov },
  };
  const cfg = map[key];
  const isMoney = cfg.suffix === 'moeda';
  openSheet({
    title: 'Editar métrica',
    subtitle: 'Números fictícios para o seu painel.',
    body: `<label class="field"><span>${esc(cfg.label)}</span><input id="metric-value" inputmode="decimal" value="${String(cfg.value).replace('.', ',')}" autocomplete="off"><small class="muted" style="font-weight:500">${isMoney ? 'valor em dinheiro' : cfg.suffix === '%' ? 'percentual' : 'quantidade'}</small></label>`,
    footer: `<button class="btn btn-primary btn-block" data-save>Salvar</button>`,
    onMount(scope, close) {
      scope.querySelector('[data-save]').onclick = () => {
        const v = parseMoney(scope.querySelector('#metric-value').value);
        if (!Number.isFinite(v) || v < 0) return errorIn(scope, 'Informe um valor válido.');
        updateEcomMetric(key, v);
        close();
        refresh();
      };
    },
  });
}

function openAddProduct() {
  openSheet({
    title: 'Novo produto',
    subtitle: 'Adicione um item ao catálogo fictício.',
    body: `<div class="row-2">
        <label class="field"><span>Produto</span><input id="prod-name" placeholder="Camiseta" maxlength="30" autocomplete="off"></label>
        <label class="field"><span>Emoji</span><input id="prod-emoji" placeholder="👕" maxlength="4" autocomplete="off"></label>
      </div>
      <div class="row-2">
        <label class="field"><span>Preço</span><input id="prod-price" inputmode="decimal" placeholder="89,90" autocomplete="off"></label>
        <label class="field"><span>Estoque</span><input id="prod-stock" inputmode="numeric" placeholder="20" autocomplete="off"></label>
      </div>`,
    footer: `<button class="btn btn-primary btn-block" data-save>Adicionar produto</button>`,
    onMount(scope, close) {
      scope.querySelector('[data-save]').onclick = () => {
        try {
          addProduct({
            name: scope.querySelector('#prod-name').value,
            emoji: scope.querySelector('#prod-emoji').value.trim() || '📦',
            price: parseField(scope, '#prod-price'),
            stock: parseMoney(scope.querySelector('#prod-stock').value) || 0,
          });
          close();
          toast('Produto adicionado', { iconName: 'bag' });
          refresh();
        } catch (e) { errorIn(scope, e.message); }
      };
    },
  });
}

function openProduct(id) {
  const e = getState().ecom;
  const p = e.products.find((x) => x.id === id);
  if (!p) return;
  openSheet({
    title: p.name,
    subtitle: 'Produto fictício',
    body: `<div class="sheet-hero">
        <small>Preço</small>
        <strong>${fmtMoney(p.price)}</strong>
        <small>${p.stock} em estoque · ${p.sold} vendidos</small>
      </div>
      <div class="row-2">
        <label class="field"><span>Preço</span><input id="edit-price" inputmode="decimal" value="${p.price.toFixed(2).replace('.', ',')}"></label>
        <label class="field"><span>Estoque</span><input id="edit-stock" inputmode="numeric" value="${p.stock}"></label>
      </div>`,
    footer: `<div class="btn-row">
      <button class="btn btn-ghost" data-remove>${icon('trash', 16)} Remover</button>
      <button class="btn btn-primary" data-save>Salvar</button>
    </div>`,
    onMount(scope, close) {
      scope.querySelector('[data-save]').onclick = () => {
        const price = parseField(scope, '#edit-price');
        const stock = parseMoney(scope.querySelector('#edit-stock').value);
        if (!Number.isFinite(price) || price <= 0) return errorIn(scope, 'Informe um preço válido.');
        p.price = Math.round(price * 100) / 100;
        p.stock = Math.max(0, Math.round(stock || 0));
        save();
        close();
        toast('Produto atualizado', { iconName: 'check' });
        refresh();
      };
      scope.querySelector('[data-remove]').onclick = () => {
        close();
        openConfirm({
          title: 'Remover produto?',
          text: `"${p.name}" sai do catálogo fictício.`,
          confirmLabel: 'Remover',
          danger: true,
          onConfirm: () => { removeProduct(p.id); toast('Produto removido', { iconName: 'trash' }); refresh(); },
        });
      };
    },
  });
}
