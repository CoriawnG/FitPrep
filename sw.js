const CACHE_NAME = 'fitprep-v12';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './favicon.svg',
  './apple-touch-icon.png',
  './icons/icon.svg',
  './css/style.css',
  './js/main.js',
  './js/db.js',
  './js/schema.js',
  './js/config.js',
  './js/coach.js',
  './js/exercises.js',
  './js/recipes.js',
  './js/planner.js',
  './js/mealPlanStore.js',
  './js/shopping.js',
  './js/checkins.js',
  './js/progress.js',
  './js/ics.js',
  './js/backup.js',
  './js/ui.js',
  './js/pages/onboarding.js',
  './js/pages/settings.js',
  './js/pages/dashboard.js',
  './js/pages/workout.js',
  './js/pages/meals.js',
  './js/pages/prepday.js',
  './js/pages/shopping.js',
  './js/pages/coach.js',
  './js/pages/progress.js',
  './js/pages/settings.js',
  './data/exercises.json',
  './data/recipes.json'
];

// Data endpoints that should be cached and served offline
const DATA_URLS = new Set(['/data/exercises.json', '/data/recipes.json']);

// Install: cache the app shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

// Activate: clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Fetch: cache-first for app shell & data, network-first fallback to cache
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') return;

  // For app shell & bundled data: cache-first
  if (APP_SHELL.includes(url.pathname) || DATA_URLS.has(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        return cached || fetch(request).then((resp) => {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((c) => c.put(request, clone));
          return resp;
        }).catch(() => cached);
      })
    );
    return;
  }

  // For everything else: network-first, fallback to cache
  event.respondWith(
    fetch(request).then((resp) => {
      const clone = resp.clone();
      caches.open(CACHE_NAME).then((c) => c.put(request, clone));
      return resp;
    }).catch(() => caches.match(request))
  );
});