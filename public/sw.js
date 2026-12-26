const CACHE_NAME = 'ntub-pwa-cache-v2';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/apple-touch-icon.png',
  './data/rotations/index.json',
  './data/rotations/ngoai-2.json',
  './data/rotations/ngoai-3.json',
  './data/rotations/ngoai-4.json',
  './data/rotations/ngoai-5.json',
  './data/rotations/ngoai-6.json',
  './data/rotations/ngoai-gan-long-nguc.json',
  './data/rotations/noi-1.json',
  './data/rotations/noi-2.json',
  './data/rotations/noi-4.json',
  './data/rotations/xa-1.json',
  './data/rotations/xa-2.json',
  './data/rotations/xa-3.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Skip Firebase / external API calls from SW cache
  if (url.origin !== self.location.origin) return;

  // Network-first for HTML and rotation JSON, cache-first for static assets
  if (request.mode === 'navigate' || url.pathname.includes('/data/rotations/')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match('./index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      });
    })
  );
});
