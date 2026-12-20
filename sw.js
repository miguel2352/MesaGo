// Service worker de MesaGo.
// Estrategia "red primero": siempre intenta traer la versión más nueva y usa la caché solo sin conexión.
// Al publicar una versión nueva, cambia VERSION para limpiar las cachés anteriores.
const VERSION = 'v3';
const CACHE = `mesago-${VERSION}`;
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './js/app.js',
  './js/data.js',
  './js/store.js',
  './js/utils.js',
  './js/views/client.js',
  './js/views/kitchen.js',
  './js/views/admin.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('mesago-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
      // Recarga las pestañas abiertas para que dejen de mostrar la versión vieja en caché
      .then(() => self.clients.matchAll({ type: 'window' }))
      .then((tabs) => tabs.forEach((t) => t.navigate(t.url).catch(() => {}))),
  );
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(request)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(request, copy));
        }
        return res;
      })
      .catch(() => caches.match(request).then((r) => r || caches.match('./index.html'))),
  );
});
