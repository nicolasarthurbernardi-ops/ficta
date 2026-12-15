// Ficta — estado, persistência e dados semeados (100% local, sem rede)

const KEY = 'ficta_state_v1';

export const CURRENT_VERSION = '0.9.6';

export const CARD_THEMES = [
  { id: 'azul', label: 'Azul' },
  { id: 'grafite', label: 'Grafite' },
  { id: 'oceano', label: 'Oceano' },
  { id: 'aurora', label: 'Aurora' },
  { id: 'areia', label: 'Areia' },
  { id: 'rubi', label: 'Rubi' },
];

export const CATEGORIES = {
  mercado: { label: 'Mercado', emoji: '🛒' },
  restaurante: { label: 'Restaurante', emoji: '🍽️' },
  transporte: { label: 'Transporte', emoji: '🚗' },
  moradia: { label: 'Moradia', emoji: '🏠' },
  contas: { label: 'Contas', emoji: '⚡' },
  compras: { label: 'Compras', emoji: '🛍️' },
  lazer: { label: 'Lazer', emoji: '🎬' },
  saude: { label: 'Saúde', emoji: '💊' },
  assinaturas: { label: 'Assinaturas', emoji: '📺' },
  salario: { label: 'Salário', emoji: '💼' },
  investimentos: { label: 'Investimentos', emoji: '📈' },
  transferencia: { label: 'Transferência', emoji: '🔁' },
};

export const OFFERS = [
  { id: 'o1', emoji: '🛒', title: '5% de volta', subtitle: 'Mercado Aurora', detail: 'Até R$ 40 por mês no cartão' },
  { id: 'o2', emoji: '☕', title: '10% off', subtitle: 'Café Grão', detail: 'Pagando com a conta Ficta' },
  { id: 'o3', emoji: '🎬', title: '1 mês grátis', subtitle: 'Stream+', detail: 'Assinatura simulada, diversão real' },
];

const CRYPTO_SEED = [
  { symbol: 'BTC', name: 'Bitcoin', amount: 0.08642, price: 612340, change24h: 1.57, color: '#F7931A', glyph: '₿' },
  { symbol: 'ETH', name: 'Ethereum', amount: 1.234, price: 18420, change24h: 2.14, color: '#8193F2', glyph: 'Ξ' },
  { symbol: 'SOL', name: 'Solana', amount: 18.5, price: 1180.4, change24h: -0.86, color: '#14F195', glyph: '◎' },
  { symbol: 'DOGE', name: 'Dogecoin', amount: 5200, price: 1.243, change24h: 4.62, color: '#C2A633', glyph: 'Ð' },
  { symbol: 'USDC', name: 'USD Coin', amount: 1800, price: 5.42, change24h: 0.01, color: '#2775CA', glyph: '$' },
  { symbol: 'ADA', name: 'Cardano', amount: 3200, price: 2.45, change24h: 1.82, color: '#0033AD', barColor: '#3B82F6', glyph: '₳' },
  { symbol: 'AVAX', name: 'Avalanche', amount: 42, price: 138.2, change24h: -0.74, color: '#E84142', barColor: '#FF5A5F', glyph: 'A' },
  { symbol: 'LINK', name: 'Chainlink', amount: 95, price: 74.6, change24h: 0.93, color: '#2A5ADA', barColor: '#5B8CFF', glyph: '⬡' },
];

const CRYPTO_ADDED_V2 = ['ADA', 'AVAX', 'LINK'];

const STOCK_SEED = [
  { symbol: 'AAPL', name: 'Apple', shares: 12, price: 1180.2, change24h: 0.42, color: '#A2AAAD' },
  { symbol: 'TSLA', name: 'Tesla', shares: 8, price: 2490.0, change24h: -1.18, color: '#E82127' },
  { symbol: 'NVDA', name: 'NVIDIA', shares: 6, price: 1850.0, change24h: 2.31, color: '#76B900' },
  { symbol: 'SPY', name: 'S&P 500 ETF', shares: 4, price: 3120.5, change24h: 0.27, color: '#3B82F6' },
];

export const STOCK_MARKET = [
  { symbol: 'MSFT', name: 'Microsoft', price: 2260.4, change24h: 0.64, color: '#00A4EF' },
  { symbol: 'AMZN', name: 'Amazon', price: 1024.8, change24h: -0.35, color: '#FF9900' },
  { symbol: 'META', name: 'Meta', price: 2890.0, change24h: 1.12, color: '#0866FF' },
  { symbol: 'NFLX', name: 'Netflix', price: 3410.9, change24h: 0.88, color: '#E50914' },
  { symbol: 'GOGL', name: 'Alphabet', price: 968.3, change24h: -0.12, color: '#34A853' },
  { symbol: 'PETR', name: 'Petrobras', price: 38.72, change24h: 0.95, color: '#00A859' },
];

const RANGES = [
  { id: '1D', points: 24, vol: 0.004, drift: 0.005 },
  { id: '1S', points: 28, vol: 0.009, drift: 0.015 },
  { id: '1M', points: 30, vol: 0.014, drift: 0.04 },
  { id: '3M', points: 42, vol: 0.018, drift: 0.08 },
  { id: '1A', points: 56, vol: 0.024, drift: 0.18 },
  { id: 'Tudo', points: 80, vol: 0.03, drift: 0.45 },
];
export const STOCK_RANGES = RANGES.map((r) => r.id);

/* ------------------------------------------------------------------ */
/* Utilidades                                                          */
/* ------------------------------------------------------------------ */

export function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}
function rnd(min, max) { return Math.random() * (max - min) + min; }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function cents(v) { return Math.round(v * 100) / 100; }
function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }

let state = null;

export function getState() {
  if (state) return state;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === 1) {
        state = migrate(parsed);
        return state;
      }
    }
  } catch (e) { /* estado corrompido: recria no onboarding */ }
  return null;
}

export function save() {
  if (!state) return;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* armazenamento cheio/bloqueado */ }
}

function migrate(s) {
  s.profile = { name: 'Você', bankName: 'Ficta', currency: 'BRL', cardTheme: 'azul', cardFrozen: false, lockEnabled: false, lockPin: null, faceIdEnabled: false, appIcon: 'azul', ...s.profile };
  // o azul virou o cartão padrão na versão 0.3; quem nunca trocou sai do verde antigo
  if (s.profile.cardTheme === 'lima') s.profile.cardTheme = 'azul';
  s.ui = { hideBalances: false, notifySeenAt: s.createdAt || new Date().toISOString(), ...s.ui };
  s.accounts = s.accounts || [];
  s.transactions = s.transactions || [];
  s.notifications = s.notifications || [];
  if (s.crypto) {
    s.crypto.holdings = (s.crypto.holdings || []).map((h) => ({ staked: 0, glyph: h.symbol.slice(0, 1), ...h, address: h.address || fakeAddress(h.symbol) }));
    // 0.4.0: carteira demonstrativa ganhou Cardano, Avalanche e Chainlink.
    // O marcador evita reintroduzir moedas que a pessoa apagou de propósito.
    if (!s.crypto.seedVersion) {
      const have = new Set(s.crypto.holdings.map((h) => h.symbol));
      for (const c of CRYPTO_SEED.filter((x) => CRYPTO_ADDED_V2.includes(x.symbol))) {
        if (!have.has(c.symbol)) {
          s.crypto.holdings.push({ id: uid(), ...c, staked: 0, address: fakeAddress(c.symbol), custom: false });
        }
      }
      s.crypto.seedVersion = 2;
    }
  }
  if (s.stocks) s.stocks.charts = s.stocks.charts || genCharts();
  return s;
}

export function resetAll() {
  state = null;
  try { localStorage.removeItem(KEY); } catch (e) { /* noop */ }
}

export function exportJSON() {
  return JSON.stringify(getState(), null, 2);
}

export function importJSON(text) {
  const parsed = JSON.parse(text);
  if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.accounts)) throw new Error('Arquivo inválido');
  state = migrate(parsed);
  save();
  return state;
}

/* ------------------------------------------------------------------ */
/* Formatação                                                          */
/* ------------------------------------------------------------------ */

export function currentCurrency() {
  return (state && state.profile.currency) || 'BRL';
}

// A interface é em português: todas as moedas usam separadores pt-BR.
// Assim "R$ 50.000,00", "US$ 50.000,00" e "€ 50.000,00" ficam coerentes.
export function fmtMoney(v, opts = {}) {
  const cur = opts.currency || currentCurrency();
  const n = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: cur, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Math.abs(v));
  const negative = v < -0.004;
  if (opts.sign) return `${negative ? '−' : v > 0.004 ? '+' : ''}${n}`;
  return `${negative ? '−' : ''}${n}`;
}

export function fmtShort(v, opts = {}) {
  const cur = opts.currency || currentCurrency();
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: cur, notation: 'compact', maximumFractionDigits: 1 }).format(v);
}

export function fmtPct(v) {
  const n = Math.abs(v).toFixed(2).replace('.', ',');
  return `${v > 0 ? '+' : v < 0 ? '−' : ''}${n}%`;
}

export function fmtQty(v) {
  const abs = Math.abs(v);
  const digits = abs >= 1000 ? 2 : abs >= 1 ? 4 : 6;
  return Number(v).toLocaleString('pt-BR', { maximumFractionDigits: digits });
}

export function parseMoney(str) {
  if (typeof str === 'number') return str;
  let s = String(str ?? '').replace(/[^\d,.-]/g, '').trim();
  if (!s) return NaN;
  const neg = s.startsWith('-');
  s = s.replace(/-/g, '');
  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');
  if (lastComma > -1 && lastDot > -1) {
    // o separador mais à direita é o decimal; o outro é de milhar
    const decSep = lastComma > lastDot ? ',' : '.';
    const thouSep = decSep === ',' ? '.' : ',';
    const pieces = s.split(decSep);
    const frac = pieces.pop();
    const intPart = pieces.join('').split(thouSep).join('');
    s = `${intPart}.${frac}`;
  } else if (lastComma > -1) {
    s = s.replace(/,/g, '.').replace(/\.(?=.*\.)/g, '');
  } else if (lastDot > -1) {
    s = s.replace(/\.(?=.*\.)/g, '');
  }
  const n = parseFloat(s);
  if (!Number.isFinite(n)) return NaN;
  return neg ? -n : n;
}

export function plainNumber(v, digits = 2) {
  return Number(v).toFixed(digits).replace('.', ',');
}

export function fmtTime(iso) {
  return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

export function fmtDay(iso) {
  const d = new Date(iso);
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startThat = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((startToday - startThat) / 86400000);
  if (diff === 0) return 'Hoje';
  if (diff === 1) return 'Ontem';
  if (diff > 1 && diff < 7) return d.toLocaleDateString('pt-BR', { weekday: 'long' });
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

export function fmtDateLong(date = new Date()) {
  const s = date.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function fmtDateShort(iso) {
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

export function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60000) return 'agora';
  if (diff < 3600000) return `há ${Math.round(diff / 60000)} min`;
  if (diff < 86400000) return `há ${Math.round(diff / 3600000)} h`;
  return fmtDateShort(iso);
}

export function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Boa madrugada';
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

/* ------------------------------------------------------------------ */
/* Criação + seed                                                      */
/* ------------------------------------------------------------------ */

function fakeAddress(symbol) {
  const chars = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
  let out = `fct1${symbol.toLowerCase().slice(0, 1)}`;
  for (let i = 0; i < 34; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function genSeries({ points, vol, drift }) {
  const out = [];
  let v = 1;
  for (let i = 0; i < points; i++) {
    const progress = i / (points - 1);
    v *= 1 + (Math.random() - 0.5) * vol * 2 + (drift * 2) / points;
    out.push(v);
  }
  const last = out[out.length - 1] || 1;
  return out.map((x) => cents((x / last) * 100) / 100);
}

function genCharts() {
  const charts = {};
  for (const r of RANGES) charts[r.id] = genSeries(r);
  return charts;
}

const CHECKING_SPEND = [
  ['mercado', ['Mercado Aurora', 'Hortifruti Raiz', 'Empório Vila'], 28, 240],
  ['transporte', ['Uber', 'Posto Estrela', 'Estacionamento Centro', 'Metrô'], 9, 180],
  ['restaurante', ['Café Grão', 'Restaurante Sabor', 'Pizzaria Forno', 'Bar do Zé'], 18, 140],
  ['lazer', ['Cinema Cine', 'Show Tickets', 'Boliche Strike'], 25, 160],
  ['saude', ['Farmácia Vida', 'Academia Pulse', 'Clínica Bem'], 30, 160],
  ['compras', ['Loja Online', 'Livraria Página', 'Casa & Lar'], 35, 320],
  ['assinaturas', ['Stream+', 'Música', 'Cloud Storage'], 12, 55],
  ['contas', ['Conta de Água', 'Gás', 'Telefone Móvel'], 35, 120],
];

const CREDIT_SPEND = [
  ['compras', ['Loja Online', 'Tênis & Cia', 'Eletro Fast', 'Livraria Página'], 45, 520],
  ['restaurante', ['Café Grão', 'Restaurante Sabor', 'Pizzaria Forno', 'Sushi Kawa'], 28, 190],
  ['mercado', ['Mercado Aurora', 'Empório Vila'], 40, 260],
  ['lazer', ['Cinema Cine', 'Show Tickets', 'Streaming Play'], 25, 180],
  ['assinaturas', ['Stream+', 'Música', 'Cloud Storage'], 12, 55],
  ['transporte', ['Uber', 'Posto Estrela'], 15, 150],
  ['saude', ['Farmácia Vida', 'Clínica Bem'], 35, 180],
];

function seedTransactions() {
  const list = [];
  const now = new Date();
  const at = (daysAgo, hour, minute = 0) => {
    const d = new Date(now);
    d.setDate(d.getDate() - daysAgo);
    d.setHours(hour, minute, Math.floor(Math.random() * 59), 0);
    if (d > now) d.setTime(now.getTime() - rnd(5, 50) * 60000);
    return d;
  };
  const push = (date, accountId, title, category, amount, status = 'completed') => {
    list.push({ id: uid(), accountId, title, category, amount: cents(amount), date: date.toISOString(), status });
  };

  for (let d = 89; d >= 0; d--) {
    const dom = at(d, 12).getDate();

    if (dom === 5 || dom === 20) push(at(d, 8, 12), 'checking', 'Salário — Ficta Labs', 'salario', 6800);
    if (dom === 5) push(at(d, 9, 5), 'checking', 'Aluguel — Imobiliária Norte', 'moradia', -1800);
    if (dom === 8) push(at(d, 10, 20), 'checking', 'Condomínio Vista Verde', 'moradia', -420);
    if (dom === 10) push(at(d, 11, 5), 'checking', 'Energia Elétrica', 'contas', -rnd(88, 214));
    if (dom === 12) push(at(d, 9, 40), 'checking', 'Internet Fibra 600MB', 'contas', -119.9);
    if (dom === 15) push(at(d, 10, 10), 'checking', 'Fatura do cartão', 'transferencia', -rnd(1400, 2500));
    if (dom === 1) push(at(d, 6, 2), 'savings', 'Rendimento da poupança', 'investimentos', rnd(190, 280));
    if (dom === 25 && d > 25) push(at(d, 14, 30), 'checking', 'Aporte na poupança', 'investimentos', -1200);
    if (dom === 25 && d > 25) push(at(d, 14, 30), 'savings', 'Aporte recebido', 'transferencia', 1200);

    // gastos do dia na conta corrente
    const nCheck = (Math.random() < 0.62 ? 1 : 0) + (Math.random() < 0.22 ? 1 : 0);
    for (let i = 0; i < nCheck; i++) {
      const [cat, titles, min, max] = pick(CHECKING_SPEND);
      push(at(d, 9 + Math.floor(rnd(0, 11))), 'checking', pick(titles), cat, -rnd(min, max));
    }
    // compras no cartão de crédito
    const nCredit = (Math.random() < 0.55 ? 1 : 0) + (Math.random() < 0.3 ? 1 : 0);
    for (let i = 0; i < nCredit; i++) {
      const [cat, titles, min, max] = pick(CREDIT_SPEND);
      push(at(d, 10 + Math.floor(rnd(0, 11))), 'credit', pick(titles), cat, -rnd(min, max));
    }
    // PIX recebidos ocasionais
    if (Math.random() < 0.16) push(at(d, 15 + Math.floor(rnd(0, 5))), 'checking', pick(['PIX recebido — Marina', 'PIX recebido — João', 'PIX recebido — Studio Norte']), 'transferencia', rnd(40, 480));
  }

  // uma fatura em aberto (pendente) para dar sensação de tempo real
  push(new Date(now.getTime() - 35 * 60000), 'checking', 'PIX — Studio Norte', 'transferencia', -189.9, 'pending');
  return list.sort((a, b) => new Date(b.date) - new Date(a.date));
}

function seedEcom() {
  const products = [
    { id: uid(), name: 'Camiseta Essential', price: 89.9, stock: 34, sold: 128, emoji: '👕' },
    { id: uid(), name: 'Moletom Oversize', price: 189.9, stock: 18, sold: 74, emoji: '🧥' },
    { id: uid(), name: 'Boné Noir', price: 69.9, stock: 52, sold: 61, emoji: '🧢' },
    { id: uid(), name: 'Meias Pack (3)', price: 39.9, stock: 87, sold: 142, emoji: '🧦' },
  ];
  const now = Date.now();
  const statuses = ['Pago', 'Pago', 'Pago', 'Enviado', 'Pago', 'Pendente'];
  const orders = [];
  for (let i = 0; i < 7; i++) {
    const p = pick(products);
    orders.push({
      id: `#${1041 - i}`,
      product: p.name,
      emoji: p.emoji,
      value: p.price,
      status: pick(statuses),
      time: new Date(now - (i * 47 + 12) * 60000).toISOString(),
    });
  }
  const chart = [];
  for (let i = 0; i < 14; i++) chart.push(Math.round(rnd(1800, 5600)));
  chart[13] = 4280;
  return {
    storeName: 'Aurora Store',
    metrics: { revenue: 4280, orders: 37, conversion: 3.84, aov: 115.68 },
    chart,
    products,
    orders,
  };
}

export function createState({ name, bankName, currency = 'BRL', startingBalance = 50000 }) {
  const now = new Date();
  const total = Number.isFinite(startingBalance) && startingBalance >= 0 ? cents(startingBalance) : 50000;
  state = {
    version: 1,
    createdAt: now.toISOString(),
    profile: {
      name: (name || 'Você').trim().slice(0, 30),
      bankName: (bankName || 'Ficta').trim().slice(0, 24) || 'Ficta',
      currency,
      cardTheme: 'azul',
      cardFrozen: false,
      lockEnabled: false,
      lockPin: null,
      faceIdEnabled: false,
    },
    ui: { hideBalances: false, notifySeenAt: new Date(now.getTime() - 30 * 60000).toISOString() },
    accounts: [
      { id: 'checking', type: 'checking', name: 'Conta Corrente', number: '8842', balance: cents(total * 0.62) },
      { id: 'savings', type: 'savings', name: 'Poupança', number: '1907', balance: cents(total * 0.38) },
      { id: 'credit', type: 'credit', name: 'Cartão Platinum', number: '4416', balance: -2199.56, limit: 25000, dueDay: 12 },
    ],
    transactions: [],
    crypto: {
      cash: 2088.0,
      seedVersion: 2,
      holdings: CRYPTO_SEED.map((c) => ({ id: uid(), ...c, staked: 0, address: fakeAddress(c.symbol), custom: false })),
    },
    stocks: {
      cash: 7420.0,
      holdings: STOCK_SEED.map((s) => ({ ...s })),
      charts: genCharts(),
    },
    ecom: seedEcom(),
    notifications: [
      { id: uid(), app: 'Vendas', title: 'Novo pedido #1041', body: 'Camiseta Essential · R$ 89,90', time: new Date(now.getTime() - 22 * 60000).toISOString(), countUp: false },
      { id: uid(), app: 'Banco', title: 'PIX recebido', body: 'Você recebeu R$ 850,00 de Marina Alves', time: new Date(now.getTime() - 3 * 3600000).toISOString(), countUp: false },
    ],
  };
  state.transactions = seedTransactions();
  save();
  return state;
}

/* ------------------------------------------------------------------ */
/* Consultas                                                           */
/* ------------------------------------------------------------------ */

export function accounts() { return getState()?.accounts || []; }
export function accountById(id) { return accounts().find((a) => a.id === id); }
export function bankAccounts() { return accounts().filter((a) => a.type !== 'credit'); }
export function bankTotal() { return cents(bankAccounts().reduce((s, a) => s + a.balance, 0)); }

export function cryptoTotal() {
  const c = getState().crypto;
  return cents(c.holdings.reduce((s, h) => s + h.amount * h.price, 0));
}
export function cryptoDelta() {
  const c = getState().crypto;
  let prev = 0;
  let cur = 0;
  for (const h of c.holdings) {
    const v = h.amount * h.price;
    cur += v;
    prev += v / (1 + h.change24h / 100);
  }
  const abs = cents(cur - prev);
  const pct = prev > 0 ? (abs / prev) * 100 : 0;
  return { abs, pct };
}

export function stocksTotal() {
  const s = getState().stocks;
  return cents(s.holdings.reduce((sum, h) => sum + h.shares * h.price, 0));
}
export function stocksDelta() {
  const s = getState().stocks;
  let prev = 0;
  let cur = 0;
  for (const h of s.holdings) {
    const v = h.shares * h.price;
    cur += v;
    prev += v / (1 + h.change24h / 100);
  }
  const abs = cents(cur - prev);
  const pct = prev > 0 ? (abs / prev) * 100 : 0;
  return { abs, pct };
}

export function txsForAccount(id, limit = 0) {
  const list = getState().transactions.filter((t) => !id || t.accountId === id);
  return limit ? list.slice(0, limit) : list;
}

export function unreadNotifications() {
  const s = getState();
  if (!s) return 0;
  const seen = new Date(s.ui.notifySeenAt).getTime();
  return s.notifications.filter((n) => new Date(n.time).getTime() > seen).length;
}

/* ------------------------------------------------------------------ */
/* Mutações — banco                                                    */
/* ------------------------------------------------------------------ */

export function addTransaction({ accountId, title, category = 'compras', amount, status = 'completed', date = new Date().toISOString() }) {
  const s = getState();
  const tx = { id: uid(), accountId, title: String(title || 'Sem descrição').slice(0, 60), category, amount: cents(amount), date, status };
  s.transactions.unshift(tx);
  s.transactions.sort((a, b) => new Date(b.date) - new Date(a.date));
  return tx;
}

export function adjustBalance(accountId, delta) {
  const a = accountById(accountId);
  if (!a) return;
  a.balance = cents(a.balance + delta);
  save();
}

export function setAccountBalance(accountId, value) {
  const a = accountById(accountId);
  if (!a) return;
  a.balance = cents(a.type === 'credit' ? -Math.abs(value) : value);
  save();
}

export function setCreditTerms(accountId, { limit, used }) {
  const a = accountById(accountId);
  if (!a) return;
  if (Number.isFinite(limit)) a.limit = cents(Math.max(0, limit));
  if (Number.isFinite(used)) a.balance = cents(-Math.abs(used));
  save();
}

export function transferInternal(fromId, toId, amount, status = 'completed') {
  const from = accountById(fromId);
  const to = accountById(toId);
  if (!from || !to || from.id === to.id) throw new Error('Escolha contas diferentes.');
  const v = cents(amount);
  if (!(v > 0)) throw new Error('Informe um valor maior que zero.');
  if (status === 'completed' && from.type !== 'credit' && from.balance < v) throw new Error('Saldo insuficiente na conta de origem.');
  from.balance = cents(from.balance - v);
  to.balance = cents(to.balance + v);
  const t = new Date().toISOString();
  addTransaction({ accountId: from.id, title: `Transferência para ${to.name}`, category: 'transferencia', amount: -v, status, date: t });
  addTransaction({ accountId: to.id, title: `Transferência de ${from.name}`, category: 'transferencia', amount: v, status, date: t });
  save();
  return v;
}

export function payBill({ recipient, bank, agency, accountNumber, memo, amount, fromId = 'checking' }) {
  const from = accountById(fromId);
  if (!from) throw new Error('Conta de origem inválida.');
  const v = cents(amount);
  if (!(v > 0)) throw new Error('Informe um valor maior que zero.');
  if (from.type !== 'credit' && from.balance < v) throw new Error('Saldo insuficiente para este pagamento.');
  from.balance = cents(from.balance - v);
  const title = memo ? `${recipient} · ${memo}` : recipient;
  const tx = addTransaction({ accountId: from.id, title: `PIX — ${title}`, category: 'contas', amount: -v, status: 'pending' });
  tx.meta = { bank, agency, accountNumber, auto: true };
  save();
  return tx;
}

// Pagamentos feitos no app confirmam sozinhos; se a aba fechar antes,
// a confirmação acontece na próxima abertura — nunca fica pendurada.
export function completeAutoPending() {
  const s = getState();
  if (!s) return false;
  let changed = false;
  for (const t of s.transactions) {
    if (t.status === 'pending' && t.meta && t.meta.auto) { t.status = 'completed'; changed = true; }
  }
  if (changed) save();
  return changed;
}

export function completeTransaction(txId) {
  const tx = getState().transactions.find((t) => t.id === txId);
  if (tx && tx.status === 'pending') {
    tx.status = 'completed';
    save();
    return true;
  }
  return false;
}

export function completeOldPending() {
  const s = getState();
  if (!s) return false;
  let changed = false;
  const limit = Date.now() - 45 * 60000;
  for (const t of s.transactions) {
    if (t.status === 'pending' && new Date(t.date).getTime() < limit) { t.status = 'completed'; changed = true; }
  }
  if (changed) save();
  return changed;
}

export function deposit(amount, source = 'PIX recebido', accountId = 'checking') {
  const acc = accountById(accountId);
  const v = cents(amount);
  if (!acc) throw new Error('Conta inválida.');
  if (!(v > 0)) throw new Error('Informe um valor maior que zero.');
  acc.balance = cents(acc.balance + v);
  addTransaction({ accountId: acc.id, title: source, category: source.startsWith('PIX') ? 'transferencia' : 'salario', amount: v });
  save();
  return v;
}

export function addManualTransaction({ accountId, title, category, amount }) {
  const acc = accountById(accountId);
  if (!acc) throw new Error('Conta inválida.');
  const v = cents(amount);
  if (!Number.isFinite(v) || v === 0) throw new Error('Informe um valor diferente de zero.');
  acc.balance = cents(acc.balance + v);
  addTransaction({ accountId, title, category, amount: v });
  save();
}

export function addAccount(type) {
  const s = getState();
  const num = () => String(Math.floor(rnd(1000, 9999)));
  let acc;
  if (type === 'credit') {
    acc = { id: uid(), type: 'credit', name: 'Cartão Black', number: num(), balance: 0, limit: 15000, dueDay: 20 };
  } else {
    acc = { id: uid(), type, name: type === 'savings' ? 'Poupança Plus' : 'Conta Digital', number: num(), balance: 0 };
  }
  s.accounts.push(acc);
  save();
  return acc;
}

export function toggleHideBalances() {
  const s = getState();
  s.ui.hideBalances = !s.ui.hideBalances;
  save();
}

export function toggleCardFrozen() {
  const s = getState();
  s.profile.cardFrozen = !s.profile.cardFrozen;
  save();
  return s.profile.cardFrozen;
}

/* ------------------------------------------------------------------ */
/* Mutações — cripto                                                   */
/* ------------------------------------------------------------------ */

export function tickCrypto() {
  const c = getState().crypto;
  let moved = 0;
  for (const h of c.holdings) {
    const drift = (Math.random() - 0.48) * 0.009;
    h.price = Math.max(0.0001, cents(h.price * (1 + drift)));
    h.change24h = clamp(cents(h.change24h + (Math.random() - 0.5) * 0.7), -30, 40);
    moved += drift;
  }
  save();
  return moved;
}

export function setCryptoTotal(target) {
  const c = getState().crypto;
  const cur = cryptoTotal();
  if (!(target >= 0) || cur <= 0) return;
  const factor = target / cur;
  for (const h of c.holdings) {
    h.amount = h.amount * factor;
    if (h.staked) h.staked = h.staked * factor;
  }
  save();
}

export function setCoinValues(id, { amount, price }) {
  const c = getState().crypto;
  const h = c.holdings.find((x) => x.id === id);
  if (!h) return;
  if (Number.isFinite(amount) && amount >= 0) {
    h.amount = amount;
    h.staked = Math.min(h.staked || 0, h.amount);
  }
  if (Number.isFinite(price) && price > 0) h.price = price;
  save();
}

export function addCustomCoin({ name, symbol, price, amount, color }) {
  const c = getState().crypto;
  const sym = String(symbol || '').toUpperCase().replace(/[^A-Z0-9$]/g, '').slice(0, 12);
  if (!sym) throw new Error('Informe o símbolo do token.');
  if (c.holdings.some((h) => h.symbol === sym)) throw new Error('Esse token já está na carteira.');
  const palette = ['#8B5CF6', '#EF4444', '#06B6D4', '#F59E0B', '#10B981', '#EC4899'];
  const h = {
    id: uid(), symbol: sym, name: String(name || sym).slice(0, 32), amount: Math.max(0, amount || 0),
    price: Math.max(0.0001, price || 1), change24h: cents(rnd(-4, 6)),
    color: /^#[0-9a-f]{6}$/i.test(String(color || '')) ? color : pick(palette), glyph: sym.slice(0, 1),
    staked: 0, address: fakeAddress(sym), custom: true,
  };
  c.holdings.push(h);
  save();
  return h;
}

export function removeCoin(id) {
  const c = getState().crypto;
  const h = c.holdings.find((x) => x.id === id);
  if (!h || !h.custom) return;
  c.holdings = c.holdings.filter((x) => x.id !== id);
  save();
}

export function cryptoSend(id, amount) {
  const h = getState().crypto.holdings.find((x) => x.id === id);
  if (!h) throw new Error('Token inválido.');
  if (!(amount > 0)) throw new Error('Informe uma quantidade maior que zero.');
  const free = Math.max(0, h.amount - (h.staked || 0));
  if (amount > free + 1e-9) throw new Error('Resgate o rendimento antes de enviar essa quantidade.');
  h.amount -= amount;
  save();
}

export function cryptoReceive(id, amount) {
  const h = getState().crypto.holdings.find((x) => x.id === id);
  if (!h) throw new Error('Token inválido.');
  if (!(amount > 0)) throw new Error('Informe uma quantidade maior que zero.');
  h.amount += amount;
  save();
}

export function cryptoBuy(id, cashAmount) {
  const c = getState().crypto;
  const h = c.holdings.find((x) => x.id === id);
  if (!h) throw new Error('Token inválido.');
  if (!(cashAmount > 0)) throw new Error('Informe um valor maior que zero.');
  if (cashAmount > c.cash + 0.004) throw new Error('Saldo em caixa insuficiente.');
  c.cash = cents(c.cash - cashAmount);
  h.amount += cashAmount / h.price;
  save();
}

export function cryptoTrade(fromId, toId, fromAmount) {
  const c = getState().crypto;
  const from = c.holdings.find((x) => x.id === fromId);
  const to = c.holdings.find((x) => x.id === toId);
  if (!from || !to || from.id === to.id) throw new Error('Escolha tokens diferentes.');
  if (!(fromAmount > 0)) throw new Error('Informe uma quantidade maior que zero.');
  const fromFree = Math.max(0, from.amount - (from.staked || 0));
  if (fromAmount > fromFree + 1e-9) throw new Error('Resgate o rendimento antes de trocar essa quantidade.');
  const value = fromAmount * from.price * 0.995;
  from.amount -= fromAmount;
  to.amount += value / to.price;
  save();
  return value;
}

// "Rendimento" é só uma marcação sobre parte do saldo do token:
// o total do portfólio continua contando tudo (amount inclui o que está rendendo).
const round8 = (v) => Math.round(v * 1e8) / 1e8;

export function cryptoStake(id, amount) {
  const h = getState().crypto.holdings.find((x) => x.id === id);
  if (!h) throw new Error('Token inválido.');
  if (!(amount > 0)) throw new Error('Informe uma quantidade maior que zero.');
  const free = Math.max(0, h.amount - (h.staked || 0));
  if (amount > free + 1e-9) throw new Error('Quantidade maior do que você tem disponível.');
  h.staked = round8((h.staked || 0) + amount);
  save();
}

export function cryptoUnstake(id, amount) {
  const h = getState().crypto.holdings.find((x) => x.id === id);
  if (!h) throw new Error('Token inválido.');
  const v = Math.min(amount, h.staked || 0);
  h.staked = Math.max(0, round8((h.staked || 0) - v));
  save();
}

export function setCryptoCash(v) {
  if (Number.isFinite(v) && v >= 0) { getState().crypto.cash = cents(v); save(); }
}

/* ------------------------------------------------------------------ */
/* Mutações — ações                                                    */
/* ------------------------------------------------------------------ */

export function tickStocks() {
  const s = getState().stocks;
  for (const h of s.holdings) {
    const drift = (Math.random() - 0.48) * 0.01;
    h.price = Math.max(0.01, cents(h.price * (1 + drift)));
    h.change24h = clamp(cents(h.change24h + (Math.random() - 0.5) * 0.6), -15, 20);
  }
  save();
}

export function setCash(v) {
  if (Number.isFinite(v) && v >= 0) { getState().stocks.cash = cents(v); save(); }
}

export function setStockPosition(symbol, { shares, price }) {
  const s = getState().stocks;
  const h = s.holdings.find((x) => x.symbol === symbol);
  if (!h) return;
  if (Number.isFinite(shares) && shares >= 0) h.shares = shares;
  if (Number.isFinite(price) && price > 0) h.price = price;
  save();
}

export function setStocksTotal(target) {
  const s = getState().stocks;
  const cur = stocksTotal();
  if (!(target >= 0) || cur <= 0) return;
  const factor = target / cur;
  for (const h of s.holdings) h.shares = Math.round(h.shares * factor * 10000) / 10000;
  save();
}

export function stockQuote(symbol) {
  const s = getState().stocks;
  return s.holdings.find((x) => x.symbol === symbol) || STOCK_MARKET.find((x) => x.symbol === symbol) || null;
}

export function stockBuy(symbol, qty, priceOverride) {
  const s = getState().stocks;
  if (!(qty > 0)) throw new Error('Informe uma quantidade maior que zero.');
  const quote = stockQuote(symbol);
  if (!quote) throw new Error('Ativo inválido.');
  const price = priceOverride > 0 ? priceOverride : quote.price;
  const total = cents(price * qty);
  if (total > s.cash + 0.004) throw new Error('Poder de compra insuficiente.');
  let h = s.holdings.find((x) => x.symbol === symbol);
  if (h) {
    h.shares = cents(h.shares + qty);
    if (priceOverride > 0) h.price = price;
  } else {
    h = { symbol: quote.symbol, name: quote.name, shares: qty, price, change24h: quote.change24h || 0, color: quote.color || '#888' };
    s.holdings.push(h);
  }
  s.cash = cents(s.cash - total);
  save();
  return total;
}

export function stockSell(symbol, qty) {
  const s = getState().stocks;
  const h = s.holdings.find((x) => x.symbol === symbol);
  if (!h) throw new Error('Você não possui esse ativo.');
  if (!(qty > 0)) throw new Error('Informe uma quantidade maior que zero.');
  if (qty > h.shares + 1e-9) throw new Error('Você não possui tantas cotas.');
  const total = cents(h.price * qty);
  h.shares = cents(h.shares - qty);
  if (h.shares <= 0.0000001) s.holdings = s.holdings.filter((x) => x.symbol !== symbol);
  s.cash = cents(s.cash + total);
  save();
  return total;
}

export function rangeDelta(range) {
  const charts = getState().stocks.charts;
  const series = charts[range];
  if (!series || series.length < 2) return 0;
  return (series[series.length - 1] / series[0] - 1) * 100;
}

/* ------------------------------------------------------------------ */
/* Mutações — e-commerce                                               */
/* ------------------------------------------------------------------ */

export function updateEcomMetric(key, value) {
  const e = getState().ecom;
  if (!Number.isFinite(value) || value < 0) return;
  e.metrics[key] = value;
  if (key === 'revenue' || key === 'orders') {
    if (e.metrics.orders > 0) e.metrics.aov = cents(e.metrics.revenue / e.metrics.orders);
  }
  save();
}

export function setStoreName(name) {
  const e = getState().ecom;
  const v = String(name || '').trim().slice(0, 28);
  if (v) { e.storeName = v; save(); }
}

export function addProduct({ name, price, stock, emoji }) {
  const e = getState().ecom;
  const v = String(name || '').trim().slice(0, 30);
  if (!v) throw new Error('Informe o nome do produto.');
  if (!(price > 0)) throw new Error('Informe um preço válido.');
  const p = { id: uid(), name: v, price: cents(price), stock: Math.max(0, Math.round(stock || 0)), sold: 0, emoji: emoji || '📦' };
  e.products.unshift(p);
  save();
  return p;
}

export function removeProduct(id) {
  const e = getState().ecom;
  e.products = e.products.filter((p) => p.id !== id);
  save();
}

export function simulateSale() {
  const e = getState().ecom;
  if (!e.products.length) throw new Error('Cadastre um produto primeiro.');
  const p = pick(e.products);
  const nextNum = 1042 + (e.orders[0] ? Number(String(e.orders[0].id).replace('#', '')) - 1041 : 0);
  const order = { id: `#${nextNum}`, product: p.name, emoji: p.emoji || '📦', value: p.price, status: 'Pago', time: new Date().toISOString() };
  e.orders.unshift(order);
  e.orders = e.orders.slice(0, 20);
  e.metrics.revenue = cents(e.metrics.revenue + p.price);
  e.metrics.orders += 1;
  e.metrics.aov = cents(e.metrics.revenue / e.metrics.orders);
  e.chart[e.chart.length - 1] = Math.round(e.chart[e.chart.length - 1] + p.price);
  p.sold += 1;
  p.stock = Math.max(0, p.stock - 1);
  const notif = {
    id: uid(), app: 'Vendas', title: `Novo pedido ${order.id}`,
    body: `${p.name} · ${fmtMoney(p.price)}`, time: new Date().toISOString(), countUp: false,
  };
  addNotification(notif);
  return { product: p, order, notification: notif };
}

/* ------------------------------------------------------------------ */
/* Notificações                                                        */
/* ------------------------------------------------------------------ */

export function addNotification(n) {
  const s = getState();
  if (!s) return null;
  const item = { id: uid(), app: 'Avisos', title: 'Notificação', body: '', time: new Date().toISOString(), countUp: false, ...n };
  s.notifications.unshift(item);
  s.notifications = s.notifications.slice(0, 60);
  save();
  return item;
}

export function removeNotification(id) {
  const s = getState();
  s.notifications = s.notifications.filter((n) => n.id !== id);
  save();
}

export function clearNotifications() {
  const s = getState();
  s.notifications = [];
  s.ui.notifySeenAt = new Date().toISOString();
  save();
}

export function markNotificationsSeen() {
  const s = getState();
  s.ui.notifySeenAt = new Date().toISOString();
  save();
}

export function nextOrderNumber() {
  const e = getState().ecom;
  const last = e.orders[0] ? Number(String(e.orders[0].id).replace('#', '')) : 1041;
  return (Number.isFinite(last) ? last : 1041) + 1;
}

export function randomSalePost() {
  const e = getState().ecom;
  const p = e.products.length ? pick(e.products) : { name: 'Pedido', price: 99.9, emoji: '📦' };
  const num = nextOrderNumber();
  if (e.products.length) {
    const order = { id: `#${num}`, product: p.name, emoji: p.emoji, value: p.price, status: 'Pago', time: new Date().toISOString() };
    e.orders.unshift(order);
    e.orders = e.orders.slice(0, 20);
    e.metrics.revenue = cents(e.metrics.revenue + p.price);
    e.metrics.orders += 1;
    e.metrics.aov = cents(e.metrics.revenue / e.metrics.orders);
    e.chart[e.chart.length - 1] = Math.round(e.chart[e.chart.length - 1] + p.price);
    p.sold += 1;
    p.stock = Math.max(0, p.stock - 1);
    save();
  }
  return { title: `Novo pedido #${num}`, body: `${p.name} · ${fmtMoney(p.price)}` };
}
