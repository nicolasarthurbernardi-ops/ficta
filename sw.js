// Ficta — service worker offline (sem dependências, sem rede após o primeiro carregamento)
const CACHE = 'ficta-v0.9.6';
const SHELL = [
  './',
  './index.html',
  './baixar.html',
  './manifest.webmanifest',
  './manifest-azul.webmanifest',
  './manifest-roxo.webmanifest',
  './manifest-verde.webmanifest',
  './manifest-grafite.webmanifest',
  './css/app.css',
  './fonts/sf-pro-var.woff2',
  './js/app.js',
  './js/store.js',
  './js/ui.js',
  './js/pwa.js',
  './js/coin-logos.js',
  './js/views/bank.js',
  './js/views/crypto.js',
  './js/views/stocks.js',
  './js/views/pnl.js',
  './js/views/ecom.js',
  './js/views/notify.js',
  './js/views/settings.js',
  './icons/icon.svg',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/app-azul-180.png',
  './icons/app-azul-192.png',
  './icons/app-azul-512.png',
  './icons/app-roxo-180.png',
  './icons/app-roxo-192.png',
  './icons/app-roxo-512.png',
  './icons/app-verde-180.png',
  './icons/app-verde-192.png',
  './icons/app-verde-512.png',
  './icons/app-grafite-180.png',
  './icons/app-grafite-192.png',
  './icons/app-grafite-512.png',
  './assets/ficta-no-celular.jpg',
  './assets/ficta-no-celular-thumb.jpg',
  './assets/ficta-pages-qr.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

// Rede primeiro para nunca servir código velho enquanto online; cache como
// reserva para o modo offline. Navegações caem no index.html do app.
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request).then((hit) => hit || caches.match('./index.html')))
  );
});
