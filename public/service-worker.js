const CACHE_NAME = 'store-app-v4';

// Files to cache for offline use:
const urlsToCache = [
  '/',
  '/manifest.json',
  '/icons/icon-192x192.png?v=20260308',
  '/icons/icon-512x512.png?v=20260308',
];

const cacheAppShell = async (cache) => {
  // Avoid install failure when one URL is unavailable (404/network).
  await Promise.all(
    urlsToCache.map(async (url) => {
      try {
        await cache.add(new Request(url, { cache: 'reload' }));
      } catch (error) {
        console.warn('PWA: failed to pre-cache', url, error);
      }
    })
  );
};

// Install - cache files:
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      console.log('PWA: caching app shell');
      await cacheAppShell(cache);
    })
  );
  self.skipWaiting();
});

// Activate - clean old caches:
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(cacheNames.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name)))
    )
  );
  self.clients.claim();
});

// Fetch - network first, fallback to cache:
self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Never intercept non-GET requests (POST login, PUT, DELETE, OPTIONS, etc.):
  if (request.method !== 'GET') {
    return;
  }

  let requestUrl;
  try {
    requestUrl = new URL(request.url);
  } catch {
    return;
  }

  // Always bypass cross-origin requests (e.g. api.freetimedev.me, local API):
  if (requestUrl.origin !== self.location.origin) {
    return;
  }

  // Skip API/auth endpoints even if same-origin:
  if (
    requestUrl.pathname.startsWith('/api/') ||
    requestUrl.pathname.startsWith('/auth/') ||
    requestUrl.pathname.startsWith('/store/') ||
    requestUrl.pathname.startsWith('/admin/')
  ) {
    return;
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        // Cache only valid same-origin GET responses:
        if (response && response.status === 200 && response.type === 'basic') {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseClone);
          });
        }
        return response;
      })
      .catch(() => {
        // Fallback to cache when offline:
        return caches.match(request).then((cachedResponse) => {
          if (cachedResponse) return cachedResponse;
          // Return offline page for navigation requests:
          if (request.mode === 'navigate') {
            return caches.match('/');
          }
          return Response.error();
        });
      })
  );
});
