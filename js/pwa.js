// Ficta — identidade do ícone e instalação como app (PWA)

import { icon, openSheet, toast } from './ui.js';

export const APP_ICONS = [
  { id: 'azul', label: 'Azul' },
  { id: 'roxo', label: 'Roxo' },
  { id: 'verde', label: 'Verde' },
  { id: 'grafite', label: 'Grafite' },
];

let deferredPrompt = null;
let justInstalled = false;

function checkStandalone() {
  try {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  } catch (e) {
    return false;
  }
}

export function isInstalled() {
  return window.__FICTA_NATIVE__ === true || justInstalled || checkStandalone();
}

export function canPromptInstall() {
  return !!deferredPrompt && !isInstalled();
}

export function isIos() {
  const ua = navigator.userAgent || '';
  return /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export function isAndroid() {
  return /android/i.test(navigator.userAgent || '');
}

export function initPwa() {
  window.addEventListener('beforeinstallprompt', (event) => {
    // guarda o convite nativo para disparar só depois de um toque do usuário
    event.preventDefault();
    deferredPrompt = event;
    document.dispatchEvent(new CustomEvent('ficta:install-available'));
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    justInstalled = true;
    document.dispatchEvent(new CustomEvent('ficta:installed'));
  });
}

export async function promptInstall() {
  if (!deferredPrompt) return 'unavailable';
  const prompt = deferredPrompt;
  deferredPrompt = null;
  try {
    prompt.prompt();
    const choice = await prompt.userChoice;
    return choice && choice.outcome ? choice.outcome : 'dismissed';
  } catch (e) {
    return 'unavailable';
  }
}

// O manifest e os apple-touch-icons são trocados na hora. O sistema captura o
// ícone no momento da instalação, então a troca vale para a próxima instalação.
export function applyAppIcon(id) {
  const iconId = APP_ICONS.some((item) => item.id === id) ? id : 'azul';

  const manifest = document.querySelector('link[rel="manifest"]');
  if (manifest) manifest.setAttribute('href', `manifest-${iconId}.webmanifest`);

  document.querySelectorAll('link[rel="apple-touch-icon"]').forEach((link) => {
    const size = link.getAttribute('sizes') || '';
    const px = size.indexOf('192') === 0 ? 192 : 180;
    link.setAttribute('href', `icons/app-${iconId}-${px}.png`);
  });

  const favicon = document.querySelector('link[rel="icon"]');
  if (favicon) {
    favicon.setAttribute('type', 'image/png');
    favicon.setAttribute('href', `icons/app-${iconId}-192.png`);
  }

  if (window.__FICTA_NATIVE__ && window.FictaNative && typeof window.FictaNative.setIcon === 'function') {
    try { window.FictaNative.setIcon(iconId); } catch (e) { /* wrapper sem a ponte nativa */ }
  }

  return iconId;
}

function step(n, title, text) {
  return `<li>
    <span class="install-step-n">${n}</span>
    <span class="install-step-main"><strong>${title}</strong><span>${text}</span></span>
  </li>`;
}

export function openInstallSheet() {
  const ios = isIos();
  const android = isAndroid();

  const steps = ios
    ? [
      step(1, 'Abra o Ficta no Safari', 'Se você chegou por dentro do Instagram, WhatsApp ou outro app, use o menu ··· e escolha “Abrir no Safari”.'),
      step(2, 'Toque em Compartilhar', 'É o quadrado com uma seta para cima, na barra do Safari.'),
      step(3, 'Escolha “Adicionar à Tela de Início”', 'Role a lista de ações até encontrar essa opção.'),
      step(4, 'Confirme em “Adicionar”', 'O Ficta ganha um ícone na tela inicial e abre sem a barra do Safari.'),
    ]
    : android
      ? [
        step(1, 'Abra o Ficta no Chrome', 'A instalação funciona melhor no Chrome atualizado.'),
        step(2, 'Toque no menu de três pontos', 'Fica no canto superior direito do Chrome.'),
        step(3, 'Toque em “Instalar app”', 'Se aparecer só “Adicionar à tela inicial”, use essa opção.'),
        step(4, 'Confirme a instalação', 'O Ficta vira um app normal, com ícone próprio e sem a barra do navegador.'),
      ]
      : [
        step(1, 'Abra o Ficta no celular', 'No iPhone, use o Safari; no Android, use o Chrome.'),
        step(2, 'iPhone: Compartilhar › Adicionar à Tela de Início', 'No menu do Safari, escolha a opção e confirme em “Adicionar”.'),
        step(3, 'Android: menu de três pontos › Instalar app', 'No Chrome, toque em “Instalar app” e confirme.'),
        step(4, 'Pronto', 'O Ficta abre em tela cheia, com o ícone escolhido nos Ajustes.'),
      ];

  return openSheet({
    title: 'Instalar o Ficta',
    subtitle: ios ? 'iPhone e iPad · Safari' : android ? 'Android · Chrome' : 'iPhone e Android',
    className: 'install-sheet',
    body: `<ol class="install-steps">${steps.join('')}</ol>
      <p class="sheet-note">O ícone escolhido nos Ajustes acompanha a instalação. Se o Ficta já está na tela inicial, remova e adicione de novo para trocar a imagem.</p>
      <p class="sheet-note">A instalação completa precisa do Ficta aberto por HTTPS (ou localhost). Se esta cópia estiver apenas na rede local, publique a pasta em um host estático e abra o endereço no celular.</p>`,
    footer: `<button class="btn btn-primary btn-block" data-close>Entendi</button>`,
  });
}

export async function installFlow() {
  if (isInstalled()) {
    toast('O Ficta já está instalado neste aparelho', { iconName: 'check' });
    return;
  }
  if (canPromptInstall()) {
    const outcome = await promptInstall();
    if (outcome === 'accepted') toast('Instalando o Ficta…', { iconName: 'download' });
    else if (outcome === 'dismissed') toast('Instalação cancelada', { iconName: 'info' });
    else openInstallSheet();
    return;
  }
  openInstallSheet();
}
