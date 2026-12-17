/**
 * ============================================================================
 * SARASWATI VIDYA NIKETAN, DHANARUA — SERVICE WORKER (PWA OFFLINE SHELL)
 * ============================================================================
 * Network-first for HTML navigations (offline fallback to cached shell),
 * Stale-while-revalidate for local static CSS/JS/icon assets, and
 * strict Network-only bypass for sensitive API / Apps Script requests.
 */

const CACHE_NAME = 'svn-dhanarua-shell-v19';

const PRECACHE_ASSETS = [
  '/',
  '/index',
  '/manifest.json',
  '/icon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/apple-touch-icon.png',
  '/src/assets/images/campus_hero_banner_1797118121805.jpg',
  '/src/assets/images/smart_classroom_ai_1797118121797.jpg',
  '/src/assets/images/school_library_heritage_1797118123267.jpg',
  '/css/variables.css',
  '/css/base.css',
  '/css/layout.css',
  '/css/components.css',
  '/css/animations.css',
  '/css/responsive.css',
  '/css/print.css',
  '/js/config.js',
  '/js/data.js',
  '/js/theme.js',
  '/js/navigation.js',
  '/js/notices.js',
  '/js/teachers.js',
  '/js/timetable.js',
  '/js/academics.js',
  '/js/gallery.js',
  '/js/alumni.js',
  '/js/enquiry.js',
  '/js/integrations.js',
  '/js/pwa.js',
  '/js/chatbot.js',
  '/js/main.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;

  // Only intercept GET requests
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Never cache cross-origin calls (Apps Script, CDNs, maps) or dynamic /api/* or /admin/*
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/admin/')) return;

  // Navigation requests: Network-first with cached /index.html fallback
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    event.respondWith(
      fetch(req)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return response;
        })
        .catch(() =>
          caches.match(req)
            .then((cached) => cached || caches.match('/index') || caches.match('/'))
        )
    );
    return;
  }

  // Static local JS/CSS: Stale-While-Revalidate (instant cache hit + background update; HTML ?v= busts deploys)
  if (url.pathname.endsWith('.js') || url.pathname.endsWith('.css')) {
    event.respondWith(
      caches.match(req).then((cachedResponse) => {
        const networkFetch = fetch(req)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.ok && networkResponse.type === 'basic') {
              const copy = networkResponse.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
            }
            return networkResponse;
          })
          .catch(() => cachedResponse);

        return cachedResponse || networkFetch;
      })
    );
    return;
  }

  // Other static same-origin assets (images/icons): Stale-While-Revalidate
  event.respondWith(
    caches.match(req).then((cachedResponse) => {
      const networkFetch = fetch(req)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok && networkResponse.type === 'basic') {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return networkResponse;
        })
        .catch(() => cachedResponse);

      return cachedResponse || networkFetch;
    })
  );
});
