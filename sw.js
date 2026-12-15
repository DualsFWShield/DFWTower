const CACHE_NAME = 'dfwtower-v8';
const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './icon-monochrome.svg',
  './styles/theme.css',
  './styles/hud.css',
  './src/main.js',
  './src/core/config.js',
  './src/core/state.js',
  './src/core/grid.js',
  './src/entities/tower.js',
  './src/entities/enemy.js',
  './src/entities/particles.js',
  './src/engine/raycaster.js',
  './src/engine/waves.js',
  './src/engine/gameLoop.js',
  './src/render/canvas.js',
  './src/render/mapRenderer.js',
  './src/render/fxRenderer.js',
  './src/audio/synth.js',
  './src/ui/hud.js',
  './src/ui/inspector.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.ok && networkResponse.type === 'basic') {
          const clone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return networkResponse;
      })
      .catch(() =>
        caches.match(request).then((cached) => {
          if (cached) return cached;
          if (request.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return Response.error();
        })
      )
  );
});
