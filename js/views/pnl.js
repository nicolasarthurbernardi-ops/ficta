// Ficta — Cartões de PnL: gera uma imagem fictícia estilo exchange

import { fmtMoney, parseMoney } from '../store.js';
import {
  topbar, icon, esc, openSheet, toast, downloadBlob,
} from '../ui.js';

const STYLES = [
  { id: 'noir', label: 'Noir' },
  { id: 'aurora', label: 'Aurora' },
  { id: 'paper', label: 'Papel' },
];

const PRESETS = [
  { label: 'BTC · Long 25×', pair: 'BTC/USDT', direction: 'long', leverage: 25, pnl: 142.8, margin: 1000 },
  { label: 'ETH · Short 10×', pair: 'ETH/USDT', direction: 'short', leverage: 10, pnl: -38.2, margin: 500 },
  { label: 'SOL · Long 50×', pair: 'SOL/USDT', direction: 'long', leverage: 50, pnl: 420, margin: 250 },
];

const state = {
  style: 'noir',
  pair: 'BTC/USDT',
  direction: 'long',
  leverage: 25,
  pnl: 142.8,
  margin: 1000,
};

function fmtPnl(v) {
  return `${v > 0 ? '+' : ''}${v.toFixed(1).replace('.', ',')}%`;
}

function roundRect(ctx, x, y, w, h, r) {
  if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); return; }
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function renderCard(canvas, cfg) {
  const W = 1080, H = 1350;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const ctx = canvas.getContext('2d');
  const positive = cfg.pnl >= 0;
  const FONT = '"SF Pro", "SF Pro Display", "Segoe UI Variable Display", "Segoe UI", Roboto, Arial, sans-serif';

  let bg, fg, accent, sub, line, glow;
  if (cfg.style === 'aurora') {
    bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#150B2E');
    bg.addColorStop(.55, '#3B1D86');
    bg.addColorStop(1, '#190A3A');
    fg = '#F7F0FF'; sub = 'rgba(247,240,255,.62)'; line = 'rgba(255,255,255,.14)';
    accent = positive ? '#5EEAD4' : '#FF8A7A'; glow = 'rgba(124,92,252,.42)';
  } else if (cfg.style === 'paper') {
    bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#F5F0E4');
    bg.addColorStop(1, '#E4D9C1');
    fg = '#16130C'; sub = 'rgba(22,19,12,.52)'; line = 'rgba(22,19,12,.14)';
    accent = positive ? '#147A45' : '#C43C2D'; glow = 'rgba(20,122,69,.08)';
  } else {
    // Noir: preto neutro com brilho lavanda, como o modo cripto do LarpBank
    bg = ctx.createRadialGradient(W * .68, H * .18, 80, W * .5, H * .5, H);
    bg.addColorStop(0, '#1C1438');
    bg.addColorStop(.45, '#0C0B12');
    bg.addColorStop(1, '#050506');
    fg = '#FFFFFF'; sub = 'rgba(255,255,255,.56)'; line = 'rgba(255,255,255,.12)';
    accent = positive ? '#2BD576' : '#FF8072'; glow = 'rgba(124,92,252,.3)';
  }

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // brilho decorativo
  const rg = ctx.createRadialGradient(W * .82, H * .16, 10, W * .82, H * .16, W * .62);
  rg.addColorStop(0, glow);
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, W, H);

  // grade sutil
  ctx.save();
  ctx.strokeStyle = line;
  ctx.globalAlpha = .12;
  ctx.lineWidth = 1;
  for (let x = 72; x < W; x += 96) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H; y += 96) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.restore();

  // topo
  ctx.textBaseline = 'alphabetic';
  ctx.font = `800 46px ${FONT}`;
  ctx.fillStyle = fg;
  ctx.fillText('ficta', 72, 108);
  const brandW = ctx.measureText('ficta').width;
  ctx.fillStyle = accent;
  ctx.fillText('.', 72 + brandW, 108);

  ctx.font = `700 20px ${FONT}`;
  const tag = 'SIMULAÇÃO';
  const tagW = ctx.measureText(tag).width + 44;
  ctx.strokeStyle = line;
  ctx.lineWidth = 2;
  roundRect(ctx, W - 72 - tagW, 72, tagW, 48, 24);
  ctx.stroke();
  ctx.fillStyle = sub;
  ctx.textAlign = 'center';
  ctx.fillText(tag, W - 72 - tagW / 2, 103);
  ctx.textAlign = 'left';

  // pill long/short
  const long = cfg.direction === 'long';
  const pillLabel = long ? 'LONG' : 'SHORT';
  ctx.font = `800 24px ${FONT}`;
  const pillW = ctx.measureText(pillLabel).width + 66;
  ctx.fillStyle = long ? (cfg.style === 'paper' ? '#DDF3E4' : cfg.style === 'aurora' ? 'rgba(94,234,212,.16)' : 'rgba(43,213,118,.16)') : (cfg.style === 'paper' ? '#FBE7E2' : 'rgba(255,128,114,.16)');
  roundRect(ctx, 72, 320, pillW, 58, 29);
  ctx.fill();
  ctx.fillStyle = long ? accent : (positive ? accent : '#FF8072');
  if (!long && positive) ctx.fillStyle = cfg.style === 'paper' ? '#C43C2D' : '#FF8072';
  ctx.fillText(pillLabel, 72 + 33, 358);
  ctx.font = `700 24px ${FONT}`;
  ctx.fillStyle = sub;
  ctx.fillText(`${cfg.leverage}×  ·  ${cfg.pair}`, 72 + pillW + 22, 358);

  // par
  ctx.font = `700 58px ${FONT}`;
  ctx.fillStyle = fg;
  ctx.fillText(cfg.pair, 72, 470, W - 144);

  // PnL (diminui a fonte se o número for longo para nunca cortar)
  ctx.font = `700 22px ${FONT}`;
  ctx.fillStyle = sub;
  ctx.fillText('P&L NÃO REALIZADO', 76, 590);

  const pnlText = fmtPnl(cfg.pnl);
  let pnlSize = 196;
  ctx.font = `800 ${pnlSize}px ${FONT}`;
  while (ctx.measureText(pnlText).width > W - 136 && pnlSize > 84) {
    pnlSize -= 8;
    ctx.font = `800 ${pnlSize}px ${FONT}`;
  }
  ctx.fillStyle = accent;
  ctx.fillText(pnlText, 64, 820);

  // lucro estimado
  if (cfg.margin > 0) {
    const profit = cfg.margin * cfg.leverage * (cfg.pnl / 100);
    ctx.font = `650 34px ${FONT}`;
    ctx.fillStyle = sub;
    ctx.fillText('resultado simulado', 76, 906);
    ctx.font = `750 52px ${FONT}`;
    ctx.fillStyle = fg;
    ctx.fillText(fmtMoney(profit, { sign: true }), 76, 974, W - 152);
  }

  // divisor
  ctx.strokeStyle = line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(72, 1090);
  ctx.lineTo(W - 72, 1090);
  ctx.stroke();

  // rodapé
  ctx.font = `650 24px ${FONT}`;
  ctx.fillStyle = sub;
  ctx.fillText('posição fictícia', 72, 1150);
  const date = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
  ctx.textAlign = 'right';
  ctx.fillText(date, W - 72, 1150);
  ctx.textAlign = 'left';

  ctx.font = `600 20px ${FONT}`;
  ctx.fillStyle = cfg.style === 'paper' ? 'rgba(22,19,12,.4)' : 'rgba(255,255,255,.38)';
  ctx.fillText('dados fictícios · sem valor real · feito no Ficta', 72, 1264, W - 144);

  return canvas;
}

function drawCard(cfg) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  return renderCard(canvas, cfg);
}

export function pnlView() {
  const html = `
    ${topbar({ dark: true })}
    <div class="dark-page">
      <p class="hero-label" style="margin-top:8px">Cartões de resultado</p>
      <h1 class="h1">Seu PnL,<br>com cara de print.</h1>
      <p class="small muted mt-8" style="line-height:1.5;font-weight:500;max-width:35ch">Monte um cartão fictício estilo exchange para conteúdo, RPG ou zoeira. A prévia muda enquanto você digita — e a imagem é gerada aqui, sem internet.</p>

      <div class="pnl-preview-wrap">
        <canvas class="pnl-preview" data-preview width="1080" height="1350" role="img" aria-label="Prévia ao vivo do cartão de PnL"></canvas>
        <span class="pnl-preview-meta"><span class="pulse"></span> prévia ao vivo · 1080×1350</span>
      </div>

      <div class="compose-card mt-20">
        <label class="field"><span>Par</span><input id="pnl-pair" value="${esc(state.pair)}" autocomplete="off" maxlength="20" spellcheck="false"></label>
        <div class="seg" data-dir>
          <button type="button" data-dir-btn="long" class="${state.direction === 'long' ? 'active' : ''}">Long</button>
          <button type="button" data-dir-btn="short" class="${state.direction === 'short' ? 'active' : ''}">Short</button>
        </div>
        <div class="row-2">
          <label class="field"><span>Alavancagem (×)</span><input id="pnl-lev" inputmode="decimal" value="${state.leverage}"></label>
          <label class="field"><span>PnL (%)</span><input id="pnl-pct" inputmode="decimal" value="${String(state.pnl).replace('.', ',')}"></label>
        </div>
        <label class="field"><span>Margem (opcional)</span><input id="pnl-margin" inputmode="decimal" value="${state.margin ? String(state.margin).replace('.', ',') : ''}" placeholder="0,00"></label>

        <div>
          <p class="field" style="margin-bottom:7px"><span>Estilo</span></p>
          <div class="styles-grid" data-styles>
            ${STYLES.map((s) => `<button type="button" class="style-opt pv-${s.id} ${state.style === s.id ? 'sel' : ''}" data-style="${s.id}">${s.label}</button>`).join('')}
          </div>
        </div>

        <div>
          <p class="field" style="margin-bottom:7px"><span>Presets</span></p>
          <div class="preset-row pnl-presets">
            ${PRESETS.map((p, i) => `<button type="button" class="preset" data-preset="${i}">${esc(p.label)}</button>`).join('')}
          </div>
        </div>

        <button class="btn btn-primary btn-block" data-generate>Gerar cartão</button>
      </div>

      <p class="marquee-note">${icon('shield', 13)} todo cartão gerado leva a marca “simulação”</p>
    </div>`;

  return {
    html,
    mount(root) {
      let direction = state.direction;
      const previewCanvas = root.querySelector('[data-preview]');
      const pairInput = root.querySelector('#pnl-pair');
      const levInput = root.querySelector('#pnl-lev');
      const pctInput = root.querySelector('#pnl-pct');
      const marginInput = root.querySelector('#pnl-margin');
      const styleGrid = root.querySelector('[data-styles]');
      const dirSeg = root.querySelector('[data-dir]');

      // lê o formulário e completa campos vazios/inválidos com o último valor bom
      const readForm = () => {
        const pair = pairInput.value.trim().toUpperCase();
        const levRaw = parseMoney(levInput.value);
        const pnlRaw = parseMoney(pctInput.value);
        const marginRaw = parseMoney(marginInput.value);
        return {
          pair: pair || 'SEU PAR',
          leverage: Number.isFinite(levRaw) ? Math.min(125, Math.max(1, levRaw)) : state.leverage,
          pnl: Number.isFinite(pnlRaw) ? pnlRaw : 0,
          margin: Number.isFinite(marginRaw) && marginRaw > 0 ? marginRaw : 0,
          direction,
          style: state.style,
        };
      };

      let raf = 0;
      let fallback = 0;
      const paint = () => {
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        if (fallback) { clearTimeout(fallback); fallback = 0; }
        renderCard(previewCanvas, readForm());
      };
      // rAF para agrupar digitação rápida; o timeout garante atualização
      // mesmo quando a aba está em segundo plano e o rAF é pausado.
      const schedulePaint = () => {
        if (!raf) raf = requestAnimationFrame(paint);
        if (fallback) clearTimeout(fallback);
        fallback = setTimeout(paint, 150);
      };

      dirSeg.querySelectorAll('[data-dir-btn]').forEach((b) => {
        b.onclick = () => {
          direction = b.dataset.dirBtn;
          dirSeg.querySelectorAll('[data-dir-btn]').forEach((x) => x.classList.toggle('active', x === b));
          schedulePaint();
        };
      });
      styleGrid.querySelectorAll('[data-style]').forEach((b) => {
        b.onclick = () => {
          state.style = b.dataset.style;
          styleGrid.querySelectorAll('[data-style]').forEach((x) => x.classList.toggle('sel', x === b));
          schedulePaint();
        };
      });
      root.querySelectorAll('[data-preset]').forEach((b) => {
        b.onclick = () => {
          const p = PRESETS[Number(b.dataset.preset)];
          if (!p) return;
          pairInput.value = p.pair;
          levInput.value = String(p.leverage);
          pctInput.value = String(p.pnl).replace('.', ',');
          marginInput.value = String(p.margin).replace('.', ',');
          direction = p.direction;
          dirSeg.querySelectorAll('[data-dir-btn]').forEach((x) => x.classList.toggle('active', x.dataset.dirBtn === direction));
          root.querySelectorAll('[data-preset]').forEach((x) => x.classList.toggle('sel', x === b));
          schedulePaint();
        };
      });
      [pairInput, levInput, pctInput, marginInput].forEach((inp) => inp.addEventListener('input', () => {
        root.querySelectorAll('[data-preset]').forEach((x) => x.classList.remove('sel'));
        schedulePaint();
      }));
      paint();

      root.querySelector('[data-generate]').onclick = () => {
        const cfg = readForm();
        const pair = pairInput.value.trim().toUpperCase();
        const levRaw = parseMoney(levInput.value);
        const pnlRaw = parseMoney(pctInput.value);
        if (!pair) return toast('Informe o par (ex.: BTC/USDT)', { iconName: 'info', tone: 'warn' });
        if (!Number.isFinite(levRaw) || levRaw <= 0 || levRaw > 125) return toast('Alavancagem entre 1× e 125×', { iconName: 'info', tone: 'warn' });
        if (!Number.isFinite(pnlRaw)) return toast('Informe o PnL em %', { iconName: 'info', tone: 'warn' });

        state.pair = pair;
        state.leverage = levRaw;
        state.pnl = pnlRaw;
        state.direction = direction;
        state.margin = cfg.margin;

        const canvas = drawCard({ pair, leverage: levRaw, pnl: pnlRaw, margin: cfg.margin, direction, style: state.style });
        const url = canvas.toDataURL('image/png');
        const filename = `ficta-pnl-${pair.replace(/[^A-Z0-9]/gi, '') || 'trade'}.png`;

        openSheet({
          dark: true,
          title: 'Seu cartão',
          subtitle: 'Prévia gerada localmente em 1080×1350.',
          body: `<img class="canvas-preview" src="${url}" alt="Prévia do cartão de PnL">
            <p class="sheet-note">O rodapé identifica a imagem como simulação. Use com responsabilidade.</p>`,
          footer: `<div class="btn-row">
            <button class="btn btn-ghost" data-share>${icon('share', 16)} Compartilhar</button>
            <button class="btn btn-primary" data-download>${icon('download', 16)} Baixar PNG</button>
          </div>`,
          onMount(scope) {
            scope.querySelector('[data-download]').onclick = () => {
              canvas.toBlob((blob) => {
                if (!blob) return;
                downloadBlob(filename, blob);
                toast('PNG salvo', { iconName: 'download' });
              }, 'image/png');
            };
            scope.querySelector('[data-share]').onclick = async () => {
              try {
                const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
                if (!blob) throw new Error('Falha ao gerar imagem');
                const file = new File([blob], filename, { type: 'image/png' });
                if (navigator.canShare && navigator.canShare({ files: [file] })) {
                  await navigator.share({ files: [file], title: 'Ficta — PnL fictício' });
                } else {
                  downloadBlob(filename, blob);
                  toast('Compartilhamento indisponível — baixei o PNG', { iconName: 'download' });
                }
              } catch (e) {
                toast('Não foi possível compartilhar', { iconName: 'info', tone: 'warn' });
              }
            };
          },
        });
      };

      return () => {
        if (raf) cancelAnimationFrame(raf);
        if (fallback) clearTimeout(fallback);
      };
    },
  };
}
