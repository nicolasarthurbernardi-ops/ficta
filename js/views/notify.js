// Ficta — Notificações falsas, rajada de vendas e tela de bloqueio

import {
  getState, addNotification, removeNotification, clearNotifications,
  markNotificationsSeen, randomSalePost, timeAgo,
} from '../store.js';
import {
  topbar, icon, esc, openConfirm, toast, showBanner, playChime, sectionHead,
} from '../ui.js';

const APPS = [
  { id: 'Vendas', emoji: '🛍️', title: 'Novo pedido #1042', body: 'Camiseta Essential · R$ 89,90' },
  { id: 'Banco', emoji: '🏦', title: 'PIX recebido', body: 'Você recebeu R$ 850,00 de Marina Alves' },
  { id: 'Entrega', emoji: '📦', title: 'Seu pedido saiu para entrega', body: 'Chega hoje até 18h' },
  { id: 'Mensagem', emoji: '💬', title: 'Marina', body: 'vamos sair hoje?' },
  { id: 'Streaming', emoji: '🎬', title: 'Novo episódio disponível', body: 'Temporada 3 já disponível' },
  { id: 'Personalizado', emoji: '✨', title: 'Sua notificação', body: 'Escreva o que quiser' },
];

let notifFilter = 'all';

function appMeta(name) {
  return APPS.find((a) => a.id === name) || APPS[APPS.length - 1];
}

function historyRow(n) {
  const app = appMeta(n.app);
  return `<div class="row notify-item" data-notif-row="${n.id}">
    <span class="notif-dot">${app.emoji}</span>
    <span class="row-main">
      <span class="row-title">${esc(n.title)}</span>
      <span class="row-sub">${esc(n.body)}</span>
      <span class="tx-meta">${esc(n.app)} · ${timeAgo(n.time)}</span>
    </span>
    <span class="inline-actions">
      <button class="icon-btn" data-repeat="${n.id}" aria-label="Repetir notificação">${icon('refresh', 16)}</button>
      <button class="icon-btn" data-del="${n.id}" aria-label="Apagar notificação">${icon('trash', 16)}</button>
    </span>
  </div>`;
}

export function notifyView() {
  const s = getState();
  const permission = typeof Notification !== 'undefined' ? Notification.permission : 'unsupported';
  const canNotify = permission === 'granted';
  const presentApps = APPS.filter((a) => s.notifications.some((n) => n.app === a.id));
  if (notifFilter !== 'all' && !presentApps.some((a) => a.id === notifFilter)) notifFilter = 'all';
  const shown = notifFilter === 'all' ? s.notifications : s.notifications.filter((n) => n.app === notifFilter);
  const appCount = (id) => s.notifications.filter((n) => n.app === id).length;

  const html = `
    ${topbar({ title: 'Notificações', back: true, right: false })}
    <div class="page">
      <h1 class="h1" style="margin-top:4px">Notificações<br>que parecem reais.</h1>
      <p class="small muted mt-8" style="line-height:1.5;font-weight:500;max-width:36ch">Agende avisos fictícios, dispare uma rajada de vendas e veja como fica na tela de bloqueio.</p>

      <div class="settings-title">Permissão do navegador</div>
      <div class="list-card">
        <div class="row row-static">
          <span class="acct-ic">${icon('bell', 19)}</span>
          <span class="row-main">
            <span class="row-title">${canNotify ? 'Notificações ativas' : permission === 'denied' ? 'Notificações bloqueadas' : permission === 'unsupported' ? 'Sem suporte neste navegador' : 'Ativar notificações'}</span>
            <span class="row-sub">${canNotify ? 'O sistema pode exibir o aviso fora do app' : permission === 'denied' ? 'Libere nas configurações do navegador' : 'Opcional — o banner no app sempre funciona'}</span>
          </span>
          ${permission === 'default' ? `<button class="pill-btn" data-allow>Permitir</button>` : `<span class="chip ${canNotify ? 'ok' : 'warn'}">${canNotify ? 'Ativo' : permission === 'denied' ? 'Negado' : '—'}</span>`}
        </div>
      </div>

      <div class="settings-title">Compor</div>
      <div class="compose-card">
        <div class="app-pills" data-apps>
          ${APPS.map((a) => `<button type="button" class="app-pill ${a.id === 'Vendas' ? 'on' : ''}" data-app="${a.id}">${a.emoji} ${a.id}</button>`).join('')}
        </div>
        <label class="field"><span>Título</span><input id="n-title" data-title autocomplete="off" placeholder="${APPS[0].title}" maxlength="48"></label>
        <label class="field"><span>Mensagem</span><input id="n-body" data-body autocomplete="off" placeholder="${APPS[0].body}" maxlength="80"></label>
        <div class="row-2">
          <label class="field"><span>Quando</span>
            <select id="n-delay">
              <option value="0">Agora</option>
              <option value="5000">Em 5 segundos</option>
              <option value="15000">Em 15 segundos</option>
              <option value="60000">Em 1 minuto</option>
            </select>
          </label>
          <div class="field"><span>Extra</span>
            <button type="button" class="check-row" style="padding:12px 14px;justify-content:space-between" data-count-row>
              <span style="font-weight:600">Contador</span><span class="switch on" data-count-switch></span>
            </button>
          </div>
        </div>
        <div class="check-row" data-sound-row>
          <span>Som de caixa<small>Toca um “plim” local ao disparar</small></span>
          <span class="switch on" data-sound-switch></span>
        </div>
        <button class="btn btn-primary btn-block" data-send>Enviar notificação</button>
        <button class="btn btn-ghost btn-block" data-flood>${icon('bolt', 16)} Rajada de 5 vendas</button>
        <p class="sheet-note">Com o contador ligado, cada disparo cria um pedido novo no painel de e-commerce. Tudo local.</p>
      </div>

      <div class="store-actions">
        <button class="btn btn-outline" data-preview>${icon('lock', 16)} Prévia da tela de bloqueio</button>
      </div>

      <section class="section">
        ${sectionHead('Histórico', `<button class="text-btn" data-clear>limpar</button>`)}
        ${s.notifications.length ? `<div class="filter-row notif-filters" aria-label="Filtrar por app">
          <button type="button" class="app-pill ${notifFilter === 'all' ? 'on' : ''}" data-nfilter="all">Todos (${s.notifications.length})</button>
          ${presentApps.map((a) => `<button type="button" class="app-pill ${notifFilter === a.id ? 'on' : ''}" data-nfilter="${esc(a.id)}">${a.emoji} ${esc(a.id)} (${appCount(a.id)})</button>`).join('')}
        </div>` : ''}
        <div class="list-card" data-history>
          ${shown.length ? shown.map(historyRow).join('') : `<div class="empty">${s.notifications.length ? 'Nenhuma notificação deste app.' : 'Nenhuma notificação ainda. Envie a primeira.'}</div>`}
        </div>
      </section>

      <p class="marquee-note">${icon('info', 13)} no navegador, avisos do sistema só aparecem com o Ficta aberto. A versão nativa poderá agendar em segundo plano.</p>
    </div>`;

  return {
    html,
    mount(root) {
      markNotificationsSeen();
      let app = 'Vendas';
      let sound = true;
      let countUp = true;

      const titleInput = root.querySelector('#n-title');
      const bodyInput = root.querySelector('#n-body');
      const delaySelect = root.querySelector('#n-delay');
      const countRow = root.querySelector('[data-count-row]');
      const countSwitch = root.querySelector('[data-count-switch]');
      const soundSwitch = root.querySelector('[data-sound-switch]');

      const setApp = (id) => {
        app = id;
        const meta = appMeta(id);
        titleInput.placeholder = meta.title;
        bodyInput.placeholder = meta.body;
        countRow.style.opacity = id === 'Vendas' ? '1' : '.45';
        countRow.style.pointerEvents = id === 'Vendas' ? 'auto' : 'none';
      };
      root.querySelectorAll('[data-app]').forEach((b) => {
        b.onclick = () => {
          root.querySelectorAll('[data-app]').forEach((x) => x.classList.toggle('on', x === b));
          setApp(b.dataset.app);
        };
      });
      root.querySelectorAll('[data-nfilter]').forEach((b) => {
        b.onclick = () => {
          notifFilter = b.dataset.nfilter;
          document.dispatchEvent(new CustomEvent('ficta:refresh'));
        };
      });

      countSwitch.parentElement.onclick = (e) => { e.preventDefault(); countUp = !countUp; countSwitch.classList.toggle('on', countUp); };
      soundSwitch.parentElement.onclick = (e) => { e.preventDefault(); sound = !sound; soundSwitch.classList.toggle('on', sound); };

      const allow = root.querySelector('[data-allow]');
      if (allow) {
        allow.onclick = async () => {
          try {
            const res = await Notification.requestPermission();
            if (res === 'granted') toast('Notificações do navegador ativadas', { iconName: 'bell' });
            else toast('Permissão não concedida', { iconName: 'info', tone: 'warn' });
            document.dispatchEvent(new CustomEvent('ficta:refresh'));
          } catch (e) {
            toast('Não foi possível pedir permissão', { iconName: 'info', tone: 'warn' });
          }
        };
      }

      function fire(opts) {
        let content;
        if (opts.app === 'Vendas' && opts.countUp) {
          const post = randomSalePost();
          content = { ...post, app: 'Vendas', countUp: true };
        } else {
          const meta = appMeta(opts.app);
          content = {
            app: opts.app,
            title: opts.title || meta.title,
            body: opts.body || meta.body,
            countUp: false,
          };
        }
        const n = addNotification(content);
        showBanner(n);
        if (opts.sound) playChime();
        systemNotify(n);
        const list = root.querySelector('[data-history]');
        if (list && (notifFilter === 'all' || notifFilter === n.app)) {
          if (list.querySelector('.empty')) list.innerHTML = '';
          list.insertAdjacentHTML('afterbegin', historyRow(n));
        }
        // o botão de notificações já foi visto ao abrir a tela; nada a atualizar aqui
      }

      root.querySelector('[data-send]').onclick = () => {
        const opts = {
          app,
          title: titleInput.value.trim(),
          body: bodyInput.value.trim(),
          countUp: app === 'Vendas' && countUp,
          sound,
        };
        const delay = Number(delaySelect.value) || 0;
        if (delay > 0) {
          toast(`Notificação agendada para daqui a ${delay / 1000}s`, { iconName: 'clock' });
          setTimeout(() => fire(opts), delay);
        } else {
          fire(opts);
          toast('Notificação disparada', { iconName: 'bell' });
        }
      };

      root.querySelector('[data-flood]').onclick = () => {
        toast('Rajada de 5 vendas disparada', { iconName: 'bolt' });
        for (let i = 0; i < 5; i++) {
          setTimeout(() => fire({ app: 'Vendas', countUp: true, sound }), i * 1600);
        }
      };

      root.querySelector('[data-clear]').onclick = () => {
        openConfirm({
          title: 'Limpar histórico?',
          text: 'As notificações salvas neste aparelho serão removidas.',
          confirmLabel: 'Limpar',
          danger: true,
          onConfirm: () => {
            clearNotifications();
            document.dispatchEvent(new CustomEvent('ficta:refresh'));
          },
        });
      };

      root.querySelector('[data-preview]').onclick = () => openLockPreview();

      // delegação para itens do histórico (no próprio card, que é recriado a cada render)
      const historyList = root.querySelector('[data-history]');
      historyList.addEventListener('click', (e) => {
        const repeat = e.target.closest('[data-repeat]');
        if (repeat) {
          const n = getState().notifications.find((x) => x.id === repeat.dataset.repeat);
          if (n) {
            showBanner(n);
            playChime();
            systemNotify(n);
            toast('Notificação repetida', { iconName: 'refresh' });
          }
          return;
        }
        const del = e.target.closest('[data-del]');
        if (del) {
          removeNotification(del.dataset.del);
          const row = root.querySelector(`[data-notif-row="${del.dataset.del}"]`);
          if (row) row.remove();
          if (historyList && !historyList.children.length) {
            historyList.innerHTML = `<div class="empty">${notifFilter === 'all' ? 'Nenhuma notificação ainda. Envie a primeira.' : 'Nenhuma notificação deste app.'}</div>`;
          }
        }
      });
    },
  };
}

async function systemNotify(n) {
  try {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification(n.title, {
        body: n.body,
        icon: 'icons/icon-192.png',
        badge: 'icons/icon-192.png',
        tag: n.id,
        data: { app: n.app },
      });
    } else {
      new Notification(n.title, { body: n.body, icon: 'icons/icon-192.png' });
    }
  } catch (e) { /* sem permissão/suporte — o banner in-app já aparece */ }
}

function openLockPreview() {
  const s = getState();
  const items = s.notifications.slice(0, 3);
  const now = new Date();
  const time = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const date = now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const el = document.createElement('div');
  el.className = 'lock-preview';
  el.innerHTML = `<button type="button" class="lp-close" aria-label="Fechar prévia">${icon('close', 18)}</button>
    <div class="lp-inner">
    <div class="lp-date">${esc(date)}</div>
    <div class="lp-clock">${time}</div>
    <div class="lp-notifs">
      ${items.length ? items.map((n, i) => {
        const app = appMeta(n.app);
        return `<div class="lp-notif" style="animation-delay:${i * 70}ms">
          <span class="notif-app-ic">${app.emoji}</span>
          <div class="lp-notif-body">
            <div class="top"><strong>${esc(n.app)}</strong><span>${timeAgo(n.time)}</span></div>
            <b>${esc(n.title)}</b>
            <p>${esc(n.body)}</p>
          </div>
        </div>`;
      }).join('') : '<div class="lp-notif"><span class="notif-app-ic">🔔</span><div class="lp-notif-body"><b>Sem notificações</b><p>Envie uma no Ficta para ver aqui.</p></div></div>'}
      ${s.notifications.length > 3 ? `<div class="lp-more">+ ${s.notifications.length - 3} notificações</div>` : ''}
    </div>
    <div class="lp-foot">
      <span>${icon('lock', 14)} ${esc(s.profile.bankName)}</span>
      <span>simulação · toque para fechar</span>
      <small>todos os valores são fictícios</small>
    </div>
  </div>`;
  el.addEventListener('click', () => el.remove());
  el.querySelector('.lp-close').addEventListener('click', (e) => { e.stopPropagation(); el.remove(); });
  document.getElementById('overlay-root').appendChild(el);
}
