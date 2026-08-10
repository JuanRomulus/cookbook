// Feeding the Words / Campaign Table — Service Worker
// Network-first strategy: always try the network for the freshest copy,
// fall back to cache when offline. This is what makes Chrome treat the
// site as a fully installable PWA (clean icon, no browser badge).

const CACHE_NAME = 'campaign-table-v1';
const OFFLINE_URLS = [
  './',
  './index.html'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(OFFLINE_URLS))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // Only handle GET requests; let everything else pass through untouched.
  if (event.request.method !== 'GET') return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Stash a fresh copy in the cache for offline use.
        const responseCopy = response.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseCopy);
        });
        return response;
      })
      .catch(() =>
        // Network failed (offline) — serve from cache, falling back to
        // the cached index.html for any navigation request.
        caches.match(event.request).then((cached) => {
          if (cached) return cached;
          return caches.match('./index.html');
        })
      )
  );
});
