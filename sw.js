const CACHE_NAME = 'nexus-catalog-cache-v15';
const IMAGE_CACHE = 'nexus-images-cache-v15';

const APP_SHELL = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './catalog-data.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && k !== IMAGE_CACHE)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

function isImageRequest(request) {
  if (request.destination === 'image') return true;
  const url = request.url.toLowerCase();
  return (
    /\.(png|jpe?g|webp|gif|svg|avif)(\?|$)/.test(url) ||
    url.includes('blogger.googleusercontent.com') ||
    url.includes('images.unsplash.com')
  );
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  // Cache-first para imágenes (incluye respuestas opacas CORS de Blogger/Unsplash)
  if (isImageRequest(request)) {
    event.respondWith(
      caches.open(IMAGE_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;

        try {
          const response = await fetch(request);
          if (response && (response.ok || response.type === 'opaque')) {
            cache.put(request, response.clone());
          }
          return response;
        } catch {
          return cached || Response.error();
        }
      })
    );
    return;
  }

  // Network-first para HTML, CSS, JS y catalog-data.json (siempre fresco si hay red)
  if (request.url.startsWith(self.location.origin)) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
  }
});
