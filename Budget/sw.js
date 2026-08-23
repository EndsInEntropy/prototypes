const CACHE_NAME = 'envelope-budget-v1';
const ASSETS = [
  '/prototypes/Budget/',
  '/prototypes/Budget/index.html',
  '/prototypes/Budget/style.css',
  '/prototypes/Budget/store.js',
  '/prototypes/Budget/charts.js',
  '/prototypes/Budget/seed.js',
  '/prototypes/Budget/app.js',
  '/prototypes/Budget/manifest.json',
  '/prototypes/Budget/icon.svg',
  '/prototypes/Budget/icon-192.png',
  '/prototypes/Budget/icon-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then(cached => {
      const network = fetch(e.request).then(resp => {
        if (resp && resp.ok) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then(c => c.put(e.request, copy));
        }
        return resp;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
