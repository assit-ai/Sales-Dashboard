const CACHE_NAME = 'paragon-sales-dashboard-v9';
const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/dashboard.css',
  './assets/chart.min.js',
  './assets/xlsx.full.min.js',
  './assets/icon-192.svg',
  './js/fmcgMath.js',
  './js/mockData.js',
  './js/erpSchemaData.js',
  './js/poloxyLiveData.js',
  './js/authAndAdmin.js',
  './js/erpModules.js',
  './js/poloxySyncUI.js',
  './js/exportUtils.js',
  './js/app.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const fetchPromise = fetch(event.request)
        .then((networkRes) => {
          if (networkRes && networkRes.status === 200) {
            const clone = networkRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return networkRes;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
