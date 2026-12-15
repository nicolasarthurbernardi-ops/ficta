// Ficta — Banco: home, contas, extrato, transferências e pagamentos

import {
  getState, bankAccounts, bankTotal, accountById, accountById as getAccount,
  fmtMoney, fmtDay, fmtDateShort, fmtDateLong, fmtTime, fmtPct, greeting,
  CATEGORIES, OFFERS, CARD_THEMES, parseMoney, adjustBalance, setAccountBalance, setCreditTerms,
  transferInternal, payBill, completeTransaction, deposit, addManualTransaction,
  addAccount, save, toggleHideBalances, toggleCardFrozen,
} from '../store.js';
import {
  topbar, icon, esc, bindTap, openSheet, openConfirm, showSuccess, toast,
  amountInput, errorIn, parseField, sectionHead, accountIcon, money, copyText,
} from '../ui.js';

function refresh() { document.dispatchEvent(new CustomEvent('ficta:refresh')); }
function go(hash) { location.hash = hash; }

// estado dos filtros do extrato (mantido enquanto a sessão durar)
let txFilter = { account: 'all', query: '' };

function normText(s) {
  return String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function filterTransactions(txs) {
  const terms = normText(txFilter.query).trim().split(/\s+/).filter(Boolean);
  return txs.filter((t) => {
    if (txFilter.account !== 'all' && t.accountId !== txFilter.account) return false;
    if (!terms.length) return true;
    const cat = CATEGORIES[t.category];
    const acc = accountById(t.accountId);
    const hay = normText([t.title, cat ? cat.label : '', acc ? acc.name : '', fmtMoney(t.amount)].join(' '));
    return terms.every((term) => hay.includes(term));
  });
}

function txSummary(txs) {
  let inc = 0;
  let out = 0;
  for (const t of txs) {
    if (t.amount > 0) inc += t.amount;
    else out += Math.abs(t.amount);
  }
  return { inc, out };
}

function groupTxRows(txs, { showAccount = false, emptyText = 'Sem transações.' } = {}) {
  if (!txs.length) return `<div class="empty">${esc(emptyText)}</div>`;
  let last = '';
  return txs.map((t) => {
    const day = fmtDay(t.date);
    let sep = '';
    if (day !== last) {
      sep = `<div class="day-label">${esc(day)}</div>`;
      last = day;
    }
    return sep + txRow(t, { showAccount });
  }).join('');
}

function quickBtn({ route, action, label }) {
  const attr = route ? `data-go="${route}"` : `data-action="${action}"`;
  return `<button class="quick" ${attr}>${esc(label)}</button>`;
}

function openAccountTile({ action = '', route = '', tint, iconName, label }) {
  const attr = route ? `data-go="${route}"` : `data-add="${action}"`;
  return `<button class="open-tile tint-${tint}" ${attr}>
    <span class="ot-ic">${icon(iconName, 23)}</span>
    <span>${esc(label)}</span>
  </button>`;
}

// Atalho escondido (toque 3× ou segure em "Minhas contas") para abrir outra conta.
function openNewAccountSheet() {
  openSheet({
    title: 'Abrir uma conta',
    subtitle: 'Tudo fictício e guardado só neste aparelho.',
    body: `<div class="open-grid">
      ${openAccountTile({ action: 'savings', tint: 'green', iconName: 'shield', label: 'Poupança' })}
      ${openAccountTile({ action: 'credit', tint: 'rose', iconName: 'card', label: 'Cartão' })}
      ${openAccountTile({ action: 'checking', tint: 'blue', iconName: 'wallet', label: 'Conta digital' })}
      ${openAccountTile({ route: '#/stocks', tint: 'purple', iconName: 'chart', label: 'Investir' })}
    </div>
    <p class="sheet-note">Poupança Plus, cartão com limite de ${fmtMoney(15000)} ou uma conta digital extra. Nada é enviado para bancos reais.</p>`,
    onMount(scope, close) {
      scope.querySelectorAll('[data-add]').forEach((b) => {
        b.onclick = () => {
          const acc = addAccount(b.dataset.add);
          close();
          toast(`Conta adicionada: ${acc.name}`, { iconName: 'check' });
          refresh();
        };
      });
    },
  });
}

function txRow(t, { showAccount = false } = {}) {
  const cat = CATEGORIES[t.category] || { label: 'Outros', emoji: '•' };
  const acc = accountById(t.accountId);
  const pending = t.status === 'pending';
  const hide = getState().ui.hideBalances;
  return `<button class="row ${pending ? 'pending' : ''}" data-tx="${t.id}">
    <span class="tx-emoji">${cat.emoji}</span>
    <span class="row-main">
      <span class="row-title">${esc(t.title)}</span>
      <span class="tx-meta">${pending ? '<span class="chip warn">Pendente</span> ' : ''}${esc(cat.label)} · ${fmtDay(t.date)}${showAccount && acc ? ` · ${esc(acc.name)}` : ''}</span>
    </span>
    <span class="row-amount ${t.amount > 0 ? 'up' : ''}">${hide ? '••••' : fmtMoney(t.amount, { sign: true })}</span>
  </button>`;
}

function monthLabel(ts) {
  const label = new Date(ts).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

// No detalhe da conta cada mês é um cartão branco com os lançamentos dentro,
// como no extrato mensal do LarpBank.
function groupTxCards(txs, { emptyText = 'Sem transações.' } = {}) {
  if (!txs.length) return `<div class="empty">${esc(emptyText)}</div>`;
  let last = '';
  const parts = [];
  for (const t of txs) {
    const month = monthLabel(t.date);
    if (month !== last) {
      if (last) parts.push('</div>');
      parts.push(`<div class="tx-month">${esc(month)}</div><div class="list-card">`);
      last = month;
    }
    parts.push(txRow(t));
  }
  if (last) parts.push('</div>');
  return parts.join('');
}

/* ------------------------------------------------------------------ */
/* Cartão de débito                                                    */
/* ------------------------------------------------------------------ */

function mainChecking(s) {
  return s.accounts.find((a) => a.type === 'checking') || bankAccounts()[0];
}

function cardExpiry(s) {
  const base = new Date(s.createdAt || Date.now());
  return `${String(base.getMonth() + 1).padStart(2, '0')}/${String(base.getFullYear() + 5).slice(-2)}`;
}

function cardFullNumber(s) {
  const acc = mainChecking(s);
  return `4000 1234 5678 ${acc ? acc.number : '0000'}`;
}

function cardMarkup(s, { preview = false } = {}) {
  const theme = s.profile.cardTheme || 'azul';
  const frozen = !!s.profile.cardFrozen;
  const acc = mainChecking(s);
  const number = acc ? acc.number : '0000';
  const holder = String(s.profile.name || 'Você').toUpperCase().slice(0, 20);
  return `<div class="debit-card theme-${esc(theme)} ${frozen ? 'is-frozen' : ''} ${preview ? 'is-preview' : ''}" ${preview ? '' : 'data-god-total role="button" tabindex="0" aria-label="Cartão de débito. Toque para abrir o cartão; toque três vezes para ajustar o saldo."'}>
    <div class="card-top">
      <span class="card-label">${esc(acc ? acc.name : 'Conta corrente')}</span>
      <span class="card-top-right">
        ${frozen ? `<span class="card-frozen-chip">${icon('snowflake', 11)} congelado</span>` : ''}
        <span class="card-brand">${esc(s.profile.bankName)}</span>
        <span class="card-dots">${icon('dots', 18)}</span>
      </span>
    </div>
    <div class="card-mid">
      <span class="card-number">${preview ? esc(cardFullNumber(s)) : `•••• •••• •••• ${esc(number)}`}</span>
      <strong>${s.ui.hideBalances ? '••••••' : fmtMoney(bankTotal())}</strong>
      <span class="card-balance-label">Saldo disponível</span>
    </div>
    <div class="card-bottom">
      <span class="card-holder">${esc(holder)}</span>
      <div class="card-meta right">
        <span class="card-date">${cardExpiry(s)}</span>
        <span class="card-brand card-kind">${icon('contactless', 14)} débito</span>
      </div>
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Home                                                                */
/* ------------------------------------------------------------------ */

export function bankHome() {
  const s = getState();
  const total = bankTotal();
  const checking = s.accounts.find((a) => a.id === 'checking') || bankAccounts()[0];
  const hide = s.ui.hideBalances;
  const recent = s.transactions.slice(0, 6);

  const accountsHtml = s.accounts.map((a) => {
    const isCredit = a.type === 'credit';
    const sub = isCredit
      ? `Fatura atual · limite ${fmtMoney(a.limit || 0)}`
      : `•••• ${a.number}`;
    return `<button class="bank-acct" data-account-row="${a.id}" aria-label="${esc(a.name)}">
      <span class="bank-acct-main">
        <strong>${esc(a.name)}</strong>
        <small>${esc(sub)}</small>
      </span>
      <span class="bank-acct-amount">${hide ? '••••' : fmtMoney(a.balance)}</span>
    </button>`;
  }).join('') + `<div class="bank-total"><span>Saldo total</span><strong>${hide ? '••••' : fmtMoney(total)}</strong></div>`;

  const html = `
    ${topbar()}
    <div class="page">
      <div class="bank-hello">
        <span>${greeting()},</span>
        <strong>${esc(s.profile.name)}</strong>
      </div>
      ${cardMarkup(s)}

      <div class="secure-line">
        <span>Banco seguro ••••${esc(checking ? checking.number : '0000')}</span>
        <span class="secure-right">
          <button class="eye-mini" data-action="toggle-hide" aria-label="${hide ? 'Mostrar saldos' : 'Ocultar saldos'}">${icon(hide ? 'eyeOff' : 'eye', 18)}</button>
          <span>${cardExpiry(s)}</span>
        </span>
      </div>

      <div class="quick-grid">
        ${quickBtn({ route: '#/transfer', label: 'Transferir' })}
        ${quickBtn({ route: '#/pay', label: 'Pagar' })}
        ${quickBtn({ action: 'deposit', label: 'Depositar' })}
      </div>

      <section class="section">
        ${sectionHead('Minhas contas', `<a class="circle-link" data-go="#/accounts" aria-label="Ver todas as contas">${icon('arrowRight', 15)}</a>`).replace('<h2>Minhas contas</h2>', `<h2 data-accounts-head role="button" tabindex="0" aria-label="Minhas contas. Toque três vezes ou segure para abrir outra conta.">Minhas contas</h2>`)}
        <div class="account-stack">${accountsHtml}</div>
      </section>

      <section class="section">
        ${sectionHead('Últimas transações', `<a data-go="#/transactions">Ver extrato</a>`)}
        <div class="list-card">${recent.length ? recent.map((t) => txRow(t)).join('') : '<div class="empty">Nenhuma transação ainda.</div>'}</div>
      </section>

      <section class="section">
        ${sectionHead('Ofertas para você')}
      </section>
      <div class="offers">
        ${OFFERS.map((o) => `<button class="offer" data-offer="${o.id}">
          <span class="offer-emoji">${o.emoji}</span>
          <strong>${esc(o.title)}</strong>
          <span>${esc(o.subtitle)}</span>
          <small>${esc(o.detail)}</small>
        </button>`).join('')}
      </div>

      <p class="marquee-note">${icon('shield', 13)} ambiente 100% fictício · dados só neste aparelho</p>
    </div>`;

  return {
    html,
    mount(root) {
      const card = root.querySelector('[data-god-total]');
      if (card) bindTap(card, { onTap: openCardSheet, onGod: () => openTotalEditor() });

      const hideBtn = root.querySelector('[data-action="toggle-hide"]');
      if (hideBtn) hideBtn.onclick = () => { toggleHideBalances(); refresh(); };
      const depositBtn = root.querySelector('[data-action="deposit"]');
      if (depositBtn) depositBtn.onclick = () => openDeposit();

      const accountsHead = root.querySelector('[data-accounts-head]');
      if (accountsHead) bindTap(accountsHead, { onGod: openNewAccountSheet });

      root.querySelectorAll('[data-account-row]').forEach((row) => {
        const id = row.dataset.accountRow;
        bindTap(row, {
          onTap: () => go(`#/account/${id}`),
          onGod: () => openAccountEditor(id),
        });
      });

      root.querySelectorAll('[data-add]').forEach((b) => {
        b.onclick = () => {
          const acc = addAccount(b.dataset.add);
          toast(`Conta adicionada: ${acc.name}`, { iconName: 'check' });
          refresh();
        };
      });

      root.querySelectorAll('[data-offer]').forEach((b) => {
        b.onclick = () => toast('Oferta demonstrativa — nenhum benefício real', { iconName: 'info' });
      });

      root.querySelectorAll('[data-tx]').forEach((row) => {
        row.onclick = () => openTxDetail(row.dataset.tx);
      });
    },
  };
}

/* ------------------------------------------------------------------ */
/* Contas                                                              */
/* ------------------------------------------------------------------ */

export function accountsView() {
  const s = getState();
  const html = `
    ${topbar({ title: 'Contas', back: true })}
    <div class="page">
      <div class="section" style="margin-top:6px">
        ${sectionHead('Suas contas', `<span class="chip">${s.accounts.length} ativas</span>`).replace('<h2>Suas contas</h2>', `<h2 data-accounts-head role="button" tabindex="0" aria-label="Suas contas. Toque três vezes ou segure para abrir outra conta.">Suas contas</h2>`)}
        <div class="list-card">
          ${s.accounts.map((a) => {
            const sub = a.type === 'credit'
              ? `Limite ${fmtMoney(a.limit || 0)} · vence dia ${a.dueDay || 12}`
              : `•••• ${a.number} · ${a.type === 'savings' ? 'Poupança' : 'Conta corrente'}`;
            return `<button class="row" data-account-row="${a.id}">
              <span class="acct-ic">${accountIcon(a.type)}</span>
              <span class="row-main"><span class="row-title">${esc(a.name)}</span><span class="row-sub">${esc(sub)}</span></span>
              <span class="row-amount">${fmtMoney(a.balance)}</span>
            </button>`;
          }).join('')}
        </div>
      </div>

      <p class="marquee-note">${icon('info', 13)} contas, limites e faturas são apenas simulações</p>
    </div>`;

  return {
    html,
    mount(root) {
      const head = root.querySelector('[data-accounts-head]');
      if (head) bindTap(head, { onGod: openNewAccountSheet });
      root.querySelectorAll('[data-account-row]').forEach((row) => {
        const id = row.dataset.accountRow;
        bindTap(row, {
          onTap: () => go(`#/account/${id}`),
          onGod: () => openAccountEditor(id),
        });
      });
    },
  };
}

/* ------------------------------------------------------------------ */
/* Detalhe da conta                                                    */
/* ------------------------------------------------------------------ */

export function accountView(id) {
  const s = getState();
  const acc = getAccount(id);
  if (!acc) {
    return { html: `${topbar({ title: 'Conta', back: true })}<div class="page"><div class="empty">Conta não encontrada.<br><br><button class="btn btn-primary" data-go="#/accounts">Voltar às contas</button></div></div>`, mount() {} };
  }
  const txs = s.transactions.filter((t) => t.accountId === id);
  const isCredit = acc.type === 'credit';
  const available = isCredit ? (acc.limit || 0) + acc.balance : acc.balance;
  const usedPct = isCredit ? Math.min(100, Math.max(0, ((-acc.balance) / (acc.limit || 1)) * 100)) : 0;

  const html = `
    ${topbar({ title: acc.name, back: true })}
    <div class="page acct-page">
      <div class="acct-hero">
        <span class="acct-hero-ic">${accountIcon(acc.type)}</span>
        <strong>${esc(acc.name)}</strong>
        <small>•••• ${esc(acc.number)}</small>
        <div class="acct-balance" data-god-account role="button" tabindex="0" aria-label="Saldo da conta. Toque três vezes para editar.">${fmtMoney(acc.balance)}</div>
      </div>
      ${isCredit ? `
        <div class="panel mt-8">
          <div style="display:flex;justify-content:space-between;align-items:baseline;font-size:12.5px;font-weight:600;color:var(--muted)">
            <span>Limite disponível</span><strong style="color:var(--fg);font-size:15px;font-weight:700">${fmtMoney(available)}</strong>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${usedPct.toFixed(1)}%"></div></div>
          <p class="small muted" style="margin-top:8px;font-weight:500">Limite de ${fmtMoney(acc.limit || 0)} · fatura fecha todo dia ${acc.dueDay || 12}. Vencimento simulado.</p>
        </div>` : ''}

      <div class="quick-grid">
        ${quickBtn({ route: '#/transfer', label: 'Transferir' })}
        ${quickBtn({ route: '#/pay', label: 'Pagar' })}
        ${quickBtn({ action: 'add-tx', label: 'Lançar' })}
      </div>

      <section class="section">
        ${sectionHead('Lançamentos', `<span class="section-link">${txs.length} no total</span>`)}
        <div>${groupTxCards(txs, { emptyText: 'Nenhum lançamento nesta conta.' })}</div>
      </section>
      <p class="marquee-note">${icon('sparkles', 13)} dados fictícios guardados neste aparelho</p>
    </div>`;

  return {
    html,
    mount(root) {
      bindTap(root.querySelector('[data-god-account]'), { onGod: () => openAccountEditor(id) });
      root.querySelector('[data-action="add-tx"]').onclick = () => openAddTx(id);
      root.querySelectorAll('[data-tx]').forEach((row) => {
        row.onclick = () => openTxDetail(row.dataset.tx);
      });
    },
  };
}

/* ------------------------------------------------------------------ */
/* Extrato                                                             */
/* ------------------------------------------------------------------ */

export function transactionsView() {
  const s = getState();
  if (txFilter.account !== 'all' && !s.accounts.some((a) => a.id === txFilter.account)) txFilter.account = 'all';
  const filtered = filterTransactions(s.transactions);
  const sums = txSummary(filtered);

  const html = `
    ${topbar({ title: 'Extrato', back: true })}
    <div class="page">
      <div class="tx-tools">
        <label class="search-box">
          ${icon('search', 18)}
          <input id="tx-search" type="search" placeholder="Buscar por nome, categoria ou conta" value="${esc(txFilter.query)}" autocomplete="off" aria-label="Buscar lançamentos">
        </label>
        <div class="filter-row" data-acc-filters aria-label="Filtrar por conta">
          <button type="button" class="app-pill ${txFilter.account === 'all' ? 'on' : ''}" data-acc="all">Todas</button>
          ${s.accounts.map((a) => `<button type="button" class="app-pill ${txFilter.account === a.id ? 'on' : ''}" data-acc="${esc(a.id)}">${esc(a.name)}</button>`).join('')}
        </div>
        <div class="tx-summary">
          <div class="sum-box in"><span>${icon('arrowDown', 12)} Entradas</span><strong data-sum-in>${fmtMoney(sums.inc)}</strong></div>
          <div class="sum-box out"><span>${icon('arrowUpRight', 12)} Saídas</span><strong data-sum-out>${fmtMoney(sums.out)}</strong></div>
        </div>
      </div>

      <div class="section" style="margin-top:16px">
        ${sectionHead('Lançamentos', `<span class="chip" data-tx-count>${filtered.length} de ${s.transactions.length}</span>`)}
        <div class="list-card" data-tx-list>
          ${groupTxRows(filtered, { showAccount: true, emptyText: s.transactions.length ? 'Nenhum lançamento encontrado com esses filtros.' : 'Sem transações.' })}
        </div>
      </div>
      <p class="marquee-note">${icon('shield', 13)} histórico semeado localmente para parecer vivido</p>
    </div>`;

  return {
    html,
    mount(root) {
      const list = root.querySelector('[data-tx-list]');
      const countEl = root.querySelector('[data-tx-count]');
      const inEl = root.querySelector('[data-sum-in]');
      const outEl = root.querySelector('[data-sum-out]');
      const searchEl = root.querySelector('#tx-search');

      const apply = () => {
        const state = getState();
        const listTx = filterTransactions(state.transactions);
        const total = txSummary(listTx);
        list.innerHTML = groupTxRows(listTx, {
          showAccount: true,
          emptyText: state.transactions.length ? 'Nenhum lançamento encontrado com esses filtros.' : 'Sem transações.',
        });
        countEl.textContent = `${listTx.length} de ${state.transactions.length}`;
        inEl.textContent = fmtMoney(total.inc);
        outEl.textContent = fmtMoney(total.out);
      };

      searchEl.addEventListener('input', () => { txFilter.query = searchEl.value; apply(); });
      root.querySelectorAll('[data-acc]').forEach((b) => {
        b.onclick = () => {
          txFilter.account = b.dataset.acc;
          root.querySelectorAll('[data-acc]').forEach((x) => x.classList.toggle('on', x === b));
          apply();
        };
      });
      list.addEventListener('click', (e) => {
        const row = e.target.closest('[data-tx]');
        if (row) openTxDetail(row.dataset.tx);
      });
    },
  };
}

/* ------------------------------------------------------------------ */
/* Transferir / pagar                                                  */
/* ------------------------------------------------------------------ */

export function transferView({ mode = 'transfer' } = {}) {
  const s = getState();
  const banks = bankAccounts();
  const defaultFrom = banks[0] ? banks[0].id : 'checking';
  const defaultTo = (s.accounts.find((a) => a.id !== defaultFrom) || s.accounts[0] || {}).id || defaultFrom;
  const fromOptions = banks.map((a) => `<option value="${a.id}">${esc(a.name)} — ${fmtMoney(a.balance)}</option>`).join('');
  const toOptions = s.accounts.map((a) => `<option value="${a.id}" ${a.id === defaultTo ? 'selected' : ''}>${esc(a.name)}${a.type === 'credit' ? ' (fatura)' : ''}</option>`).join('');

  const html = `
    ${topbar({ title: mode === 'pay' ? 'Pagar conta' : 'Transferir', back: true })}
    <div class="page">
      <div class="seg" style="margin:6px 0 16px">
        <button data-tab="transfer" class="${mode === 'transfer' ? 'active' : ''}">Entre contas</button>
        <button data-tab="pay" class="${mode === 'pay' ? 'active' : ''}">Pagar conta</button>
      </div>

      <div data-pane="transfer" style="display:${mode === 'transfer' ? 'block' : 'none'}">
        <div class="compose-card compose-plain">
          <label class="field"><span>De</span><select id="from">${fromOptions}</select></label>
          <label class="field"><span>Para</span><select id="to">${toOptions}</select></label>
          ${amountInput({ id: 'tr-amount', label: 'Quanto transferir' })}
          <p class="sheet-note">Transferência imediata e fictícia. Valores atualizam as duas contas.</p>
          <button class="btn btn-primary btn-block" data-do-transfer>Transferir agora</button>
        </div>
      </div>

      <div data-pane="pay" style="display:${mode === 'pay' ? 'block' : 'none'}">
        <div class="compose-card compose-plain">
          <label class="field"><span>Favorecido</span><input id="pay-recipient" autocomplete="off" placeholder="Nome de quem recebe"></label>
          <label class="field"><span>Pagar com</span><select id="pay-from">${fromOptions}</select></label>
          <label class="field"><span>Instituição</span>
            <select id="pay-bank">
              <option>Banco Aurora</option>
              <option>NeoPay</option>
              <option>Zeta Bank</option>
              <option>Cooperativa Vale</option>
              <option>Outro banco fictício</option>
            </select>
          </label>
          <div class="row-2">
            <label class="field"><span>Agência</span><input id="pay-agency" inputmode="numeric" autocomplete="off" placeholder="0001" maxlength="6"></label>
            <label class="field"><span>Conta</span><input id="pay-account" inputmode="numeric" autocomplete="off" placeholder="12345-6" maxlength="12"></label>
          </div>
          ${amountInput({ id: 'pay-amount', label: 'Valor do pagamento' })}
          <label class="field"><span>Mensagem (opcional)</span><input id="pay-memo" autocomplete="off" placeholder="Ex.: aluguel de dezembro" maxlength="40"></label>
          <p class="sheet-note">O pagamento entra como pendente e é confirmado em alguns segundos — só neste aparelho.</p>
          <button class="btn btn-primary btn-block" data-do-pay>Pagar agora</button>
        </div>
      </div>

      <p class="marquee-note">${icon('shield', 13)} nenhum valor sai do seu aparelho</p>
    </div>`;

  return {
    html,
    mount(root) {
      const tabs = root.querySelectorAll('[data-tab]');
      const titleEl = root.querySelector('.topbar-title');
      const setTab = (tab) => {
        tabs.forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
        root.querySelectorAll('[data-pane]').forEach((p) => {
          p.style.display = p.dataset.pane === tab ? 'block' : 'none';
        });
        if (titleEl) titleEl.textContent = tab === 'pay' ? 'Pagar conta' : 'Transferir';
      };
      tabs.forEach((btn) => { btn.onclick = () => setTab(btn.dataset.tab); });

      // origem e destino nunca podem ser a mesma conta
      const fromSel = root.querySelector('#from');
      const toSel = root.querySelector('#to');
      fromSel.onchange = () => {
        if (toSel.value !== fromSel.value) return;
        const alt = s.accounts.find((a) => a.id !== fromSel.value);
        if (alt) toSel.value = alt.id;
      };
      toSel.onchange = () => {
        if (toSel.value !== fromSel.value) return;
        const alt = s.accounts.find((a) => a.id !== toSel.value);
        if (alt) toSel.value = alt.id;
      };

      root.querySelector('[data-do-transfer]').onclick = () => {
        const pane = root.querySelector('[data-pane="transfer"]');
        const card = pane.querySelector('.compose-card');
        try {
          const from = pane.querySelector('#from').value;
          const to = pane.querySelector('#to').value;
          const amount = parseField(pane, '#tr-amount');
          if (!Number.isFinite(amount)) throw new Error('Informe um valor válido.');
          transferInternal(from, to, amount);
          showSuccess({
            title: 'Transferência feita',
            text: `${fmtMoney(amount)} passaram de uma conta para outra nesta simulação.`,
            onAction: () => go('#/bank'),
          });
        } catch (e) { errorIn(card, e.message); }
      };

      root.querySelector('[data-do-pay]').onclick = () => {
        const pane = root.querySelector('[data-pane="pay"]');
        const card = pane.querySelector('.compose-card');
        try {
          const recipient = pane.querySelector('#pay-recipient').value.trim();
          const amount = parseField(pane, '#pay-amount');
          if (!recipient) throw new Error('Informe o nome do favorecido.');
          if (!Number.isFinite(amount)) throw new Error('Informe um valor válido.');
          const from = pane.querySelector('#pay-from').value;
          const agency = pane.querySelector('#pay-agency').value.trim();
          const acc = pane.querySelector('#pay-account').value.trim();
          const bank = pane.querySelector('#pay-bank').value;
          const memo = pane.querySelector('#pay-memo').value.trim();
          const tx = payBill({ recipient, bank, agency, accountNumber: acc, memo, amount, fromId: from });
          showSuccess({
            title: 'Pagamento enviado',
            text: `Pagamento de ${fmtMoney(amount)} para ${recipient}. A confirmação aparece no extrato em instantes.`,
            onAction: () => { go('#/bank'); refresh(); },
          });
          setTimeout(() => {
            if (completeTransaction(tx.id)) {
              toast('Pagamento confirmado', { iconName: 'check' });
              refresh();
            }
          }, 4200);
        } catch (e) { errorIn(card, e.message); }
      };
    },
  };
}

/* ------------------------------------------------------------------ */
/* Sheets do banco                                                     */
/* ------------------------------------------------------------------ */

function presetButtons(values, label = '') {
  return `<div class="preset-row">${values.map((v) => `<button type="button" class="preset" data-add="${v}">${label}${fmtMoney(v)}</button>`).join('')}</div>`;
}

export function openCardSheet() {
  const s = getState();
  const theme = s.profile.cardTheme || 'azul';
  openSheet({
    title: 'Seu cartão',
    subtitle: 'Dados fictícios para completar o clima.',
    body: `${cardMarkup(s, { preview: true })}
      <div class="check-row" data-freeze-row>
        <span>Congelar cartão<small>Bloqueio visual, sem efeito real</small></span>
        <span class="switch ${s.profile.cardFrozen ? 'on' : ''}" data-freeze-switch></span>
      </div>
      <div class="mini-list">
        <div class="mini-item">
          <span class="row-main"><strong>Número do cartão</strong><small>${esc(cardFullNumber(s))}</small></span>
          <button class="icon-btn" data-copy-number aria-label="Copiar número do cartão">${icon('copy', 17)}</button>
        </div>
        <div class="mini-item">
          <span class="row-main"><strong>Validade · titular</strong><small>${cardExpiry(s)} · ${esc(s.profile.name)}</small></span>
          <span class="chip">débito</span>
        </div>
      </div>
      <div>
        <p class="field" style="margin-bottom:8px"><span>Tema do cartão</span></p>
        <div class="swatches card-swatches">
          ${CARD_THEMES.map((t) => `<button class="swatch bg-${t.id} ${t.id === theme ? 'sel' : ''}" data-card-theme="${t.id}" aria-label="Tema ${esc(t.label)}"></button>`).join('')}
        </div>
      </div>
      <p class="sheet-note">O cartão e todos os dados são inventados. Nenhuma compra seria possível fora daqui.</p>`,
    footer: `<button class="btn btn-primary btn-block" data-settings>${icon('settings', 15)} Ajustes</button>`,
    onMount(scope, close) {
      const preview = scope.querySelector('.debit-card');
      const freezeRow = scope.querySelector('[data-freeze-row]');
      const freezeSwitch = scope.querySelector('[data-freeze-switch]');

      const applyFrozen = (frozen) => {
        preview.classList.toggle('is-frozen', frozen);
        freezeSwitch.classList.toggle('on', frozen);
        const topRight = preview.querySelector('.card-top-right');
        const old = topRight.querySelector('.card-frozen-chip');
        if (frozen && !old) {
          topRight.insertAdjacentHTML('afterbegin', `<span class="card-frozen-chip">${icon('snowflake', 11)} congelado</span>`);
        } else if (!frozen && old) {
          old.remove();
        }
      };

      freezeRow.onclick = () => {
        const frozen = toggleCardFrozen();
        applyFrozen(frozen);
        toast(frozen ? 'Cartão congelado' : 'Cartão desbloqueado', { iconName: frozen ? 'snowflake' : 'check' });
        refresh();
      };

      scope.querySelector('[data-copy-number]').onclick = () => copyText(cardFullNumber(getState()));

      scope.querySelectorAll('[data-card-theme]').forEach((btn) => {
        btn.onclick = () => {
          const next = btn.dataset.cardTheme;
          const state = getState();
          state.profile.cardTheme = next;
          save();
          Array.from(preview.classList).filter((c) => c.startsWith('theme-')).forEach((c) => preview.classList.remove(c));
          preview.classList.add(`theme-${next}`);
          scope.querySelectorAll('[data-card-theme]').forEach((x) => x.classList.toggle('sel', x === btn));
          const label = CARD_THEMES.find((t) => t.id === next)?.label || next;
          toast(`Tema ${label} aplicado`, { iconName: 'sparkles' });
          refresh();
        };
      });

      scope.querySelector('[data-settings]').onclick = () => { close(); go('#/settings'); };
    },
  });
}

export function openTotalEditor() {
  const s = getState();
  const total = bankTotal();
  openSheet({
    title: 'Ajustar saldo',
    subtitle: 'Edite o total do seu banco. Os valores são fictícios — edite à vontade.',
    body: `${amountInput({ id: 'new-total', label: 'Novo saldo total', value: total.toFixed(2).replace('.', ',') })}
      ${presetButtons([1000, 10000, 100000], '+ ')}
      <p class="sheet-note">O valor entra na conta corrente; a poupança fica como está.</p>`,
    footer: `<button class="btn btn-primary btn-block" data-save>Ajustar saldo</button>`,
    onMount(scope, close) {
      scope.querySelectorAll('[data-add]').forEach((b) => {
        b.onclick = () => {
          const input = scope.querySelector('#new-total');
          const cur = parseMoney(input.value) || 0;
          input.value = (cur + Number(b.dataset.add)).toFixed(2).replace('.', ',');
        };
      });
      scope.querySelector('[data-save]').onclick = () => {
        const target = parseField(scope, '#new-total');
        if (!Number.isFinite(target) || target < 0) return errorIn(scope, 'Informe um saldo válido.');
        const chk = s.accounts.find((a) => a.type === 'checking') || bankAccounts()[0];
        if (!chk) return errorIn(scope, 'Crie uma conta corrente primeiro.');
        adjustBalance(chk.id, target - bankTotal());
        close();
        toast(`Saldo ajustado para ${fmtMoney(bankTotal())}`, { iconName: 'pencil' });
        refresh();
      };
    },
  });
}

export function openAccountEditor(id) {
  const acc = accountById(id);
  if (!acc) return;
  const isCredit = acc.type === 'credit';
  const used = Math.abs(acc.balance);
  openSheet({
    title: `Ajustar ${acc.name}`,
    subtitle: 'Tudo é simulado: mude números, limite e nome sem pagar nada.',
    body: `
      <label class="field"><span>Nome da conta</span><input id="acc-name" value="${esc(acc.name)}" maxlength="24"></label>
      ${isCredit ? `
        ${amountInput({ id: 'acc-limit', label: 'Limite do cartão', value: (acc.limit || 0).toFixed(2).replace('.', ',') })}
        ${amountInput({ id: 'acc-used', label: 'Fatura atual', value: used.toFixed(2).replace('.', ',') })}
        ${presetButtons([5000, 20000, 50000], '+ limite ')}
      ` : `
        ${amountInput({ id: 'acc-balance', label: 'Saldo da conta', value: acc.balance.toFixed(2).replace('.', ',') })}
        ${presetButtons([1000, 10000, 100000], '+ ')}
      `}
      <p class="sheet-note">Ajustes assim não criam lançamentos no extrato.</p>`,
    footer: `<button class="btn btn-primary btn-block" data-save>Salvar ajustes</button>`,
    onMount(scope, close) {
      if (isCredit) {
        scope.querySelectorAll('[data-add]').forEach((b) => {
          b.onclick = () => {
            const input = scope.querySelector('#acc-limit');
            const cur = parseMoney(input.value) || 0;
            input.value = (cur + Number(b.dataset.add)).toFixed(2).replace('.', ',');
          };
        });
      } else {
        scope.querySelectorAll('[data-add]').forEach((b) => {
          b.onclick = () => {
            const input = scope.querySelector('#acc-balance');
            const cur = parseMoney(input.value) || 0;
            input.value = (cur + Number(b.dataset.add)).toFixed(2).replace('.', ',');
          };
        });
      }
      scope.querySelector('[data-save]').onclick = () => {
        const name = scope.querySelector('#acc-name').value.trim();
        if (name) acc.name = name.slice(0, 24);
        if (isCredit) {
          const limit = parseField(scope, '#acc-limit');
          const usedNow = parseField(scope, '#acc-used');
          if (!Number.isFinite(limit) || !Number.isFinite(usedNow)) return errorIn(scope, 'Confira o limite e a fatura.');
          if (usedNow > limit) return errorIn(scope, 'A fatura não pode passar do limite.');
          setCreditTerms(acc.id, { limit, used: usedNow });
        } else {
          const balance = parseField(scope, '#acc-balance');
          if (!Number.isFinite(balance)) return errorIn(scope, 'Informe um saldo válido.');
          setAccountBalance(acc.id, balance);
        }
        save();
        close();
        toast('Conta atualizada', { iconName: 'check' });
        refresh();
      };
    },
  });
}

export function openDeposit() {
  const s = getState();
  const target = s.accounts.find((a) => a.type === 'checking') || bankAccounts()[0];
  if (!target) return;
  openSheet({
    title: 'Depositar',
    subtitle: `Entrada simulada na ${target.name}.`,
    body: `${amountInput({ id: 'dep-amount', label: 'Valor do depósito' })}
      <label class="field"><span>Origem</span>
        <select id="dep-source">
          <option>PIX recebido</option>
          <option>Depósito em dinheiro</option>
          <option>Transferência recebida</option>
          <option>Bônus fictício</option>
        </select>
      </label>
      ${presetButtons([500, 1000, 5000], '+ ')}`,
    footer: `<button class="btn btn-primary btn-block" data-do>Depositar</button>`,
    onMount(scope, close) {
      scope.querySelectorAll('[data-add]').forEach((b) => {
        b.onclick = () => {
          const input = scope.querySelector('#dep-amount');
          const cur = parseMoney(input.value) || 0;
          input.value = (cur + Number(b.dataset.add)).toFixed(2).replace('.', ',');
        };
      });
      scope.querySelector('[data-do]').onclick = () => {
        const v = parseField(scope, '#dep-amount');
        if (!Number.isFinite(v) || v <= 0) return errorIn(scope, 'Informe um valor maior que zero.');
        deposit(v, scope.querySelector('#dep-source').value, target.id);
        close();
        showSuccess({ title: 'Depósito concluído', text: `${fmtMoney(v)} entraram na sua conta fictícia.`, onAction: refresh });
      };
    },
  });
}

function openAddTx(accountId) {
  const acc = accountById(accountId);
  openSheet({
    title: 'Novo lançamento',
    subtitle: `Adicione uma entrada ou saída em ${acc.name}.`,
    body: `<div class="seg" data-type-seg>
        <button type="button" class="active" data-type="out">Saída</button>
        <button type="button" data-type="in">Entrada</button>
      </div>
      <label class="field"><span>Descrição</span><input id="tx-title" autocomplete="off" placeholder="Ex.: Mercado Aurora" maxlength="40"></label>
      <label class="field"><span>Categoria</span>
        <select id="tx-cat">${Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}">${v.emoji} ${esc(v.label)}</option>`).join('')}</select>
      </label>
      ${amountInput({ id: 'tx-amount', label: 'Valor' })}`,
    footer: `<button class="btn btn-primary btn-block" data-do>Lançar</button>`,
    onMount(scope, close) {
      let type = 'out';
      scope.querySelectorAll('[data-type]').forEach((b) => {
        b.onclick = () => {
          type = b.dataset.type;
          scope.querySelectorAll('[data-type]').forEach((x) => x.classList.toggle('active', x === b));
        };
      });
      scope.querySelector('[data-do]').onclick = () => {
        const title = scope.querySelector('#tx-title').value.trim();
        const category = scope.querySelector('#tx-cat').value;
        const v = parseField(scope, '#tx-amount');
        if (!title) return errorIn(scope, 'Informe uma descrição.');
        if (!Number.isFinite(v) || v <= 0) return errorIn(scope, 'Informe um valor maior que zero.');
        addManualTransaction({ accountId, title, category, amount: type === 'out' ? -v : v });
        close();
        toast('Lançamento adicionado', { iconName: 'check' });
        refresh();
      };
    },
  });
}

export function openTxDetail(txId) {
  const s = getState();
  const tx = s.transactions.find((t) => t.id === txId);
  if (!tx) return;
  const cat = CATEGORIES[tx.category] || { label: 'Outros', emoji: '•' };
  const acc = accountById(tx.accountId);
  openSheet({
    title: 'Detalhes da transação',
    body: `<div class="sheet-hero">
        <small>${esc(cat.label)}${tx.status === 'pending' ? ' · <span class="chip warn">Pendente</span>' : ''}</small>
        <strong class="${tx.amount > 0 ? 'up' : ''}">${fmtMoney(tx.amount, { sign: true })}</strong>
        <small>${esc(tx.title)}</small>
      </div>
      <div class="mini-list">
        <div class="mini-item">
          <span class="tx-emoji">${cat.emoji}</span>
          <span class="row-main"><strong>${esc(acc ? acc.name : 'Conta')}</strong><small>•••• ${esc(acc ? acc.number : '0000')}</small></span>
        </div>
        ${tx.meta ? `<div class="mini-item">
          <span class="row-main"><strong>${esc(tx.meta.bank || 'Instituição fictícia')}</strong><small>Ag. ${esc(tx.meta.agency || '0001')} · Conta ${esc(tx.meta.accountNumber || '—')}</small></span>
          ${icon('bill', 18)}
        </div>` : ''}
        <div class="mini-item">
          <span class="row-main"><strong>${esc(fmtDay(tx.date))} · ${fmtTime(tx.date)}</strong><small>${esc(fmtDateShort(tx.date))} · horário local</small></span>
          ${icon('clock', 18)}
        </div>
        ${tx.status === 'pending' ? `<p class="sheet-note">Pagamento simulado aguardando confirmação. Nada foi enviado a lugar nenhum.</p>` : ''}
      </div>`,
    footer: `<button class="btn btn-ghost btn-block" data-close-sheet>Fechar</button>`,
    onMount(scope, close) {
      scope.querySelector('[data-close-sheet]').onclick = close;
    },
  });
}
