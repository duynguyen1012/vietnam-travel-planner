const CACHE_VERSION = 'vn-travel-v5.0';
const PRECACHE_ASSETS = [
  './',
  './index.html',
  './planner.html',
  './qa-report.html',
  './halong.html',
  './hoian.html',
  './sapa.html',
  './phuquoc.html',
  './danang.html',
  './ninhbinh.html',
  './login.html',
  './admin-login.html',
  './assets/css/style.css',
  './assets/css/modal.css',
  './assets/css/qa-hub.css',
  './assets/js/planner-core.mjs',
  './assets/js/core/text-and-security.mjs',
  './assets/js/core/destinations-and-weather.mjs',
  './assets/js/core/finance-and-split.mjs',
  './assets/js/core/itinerary-and-io.mjs',
  './assets/js/core/vietnam-travel-intel.mjs',
  './assets/js/planner.js',
  './assets/js/planner/io-handlers.js',
  './assets/js/planner/list-renderer.js',
  './assets/js/planner/route-and-packing.js',
  './assets/js/qa-runner.js',
  './assets/js/home.js',
  './assets/js/modal.js',
  './assets/js/theme.js',
  './assets/img/app-icon.svg',
  './assets/img/halong.jpeg',
  './assets/img/hoian.jpg',
  './assets/img/sapa.jpg',
  './assets/img/phuquoc.avif',
  './assets/img/danang.jpg',
  './assets/img/ninhbinh.jpg',
  './manifest.webmanifest',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(PRECACHE_ASSETS)).catch(() => null)
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Network-first with transparent cache fallback for instant offline resilience
  event.respondWith(
    fetch(req)
      .then((networkResp) => {
        if (networkResp && networkResp.status === 200) {
          const copy = networkResp.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(req, copy)).catch(() => null);
        }
        return networkResp;
      })
      .catch(() => caches.match(req))
  );
});
