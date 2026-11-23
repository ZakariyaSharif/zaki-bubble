/* Zaki Bubble service worker: app shell only, network-first HTML, never caches APIs or analytics */
const CACHE = 'zaki-bubble-shell-v1';
const SHELL = ['/', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/icon-maskable-512.png', '/apple-touch-icon.png', '/favicon.ico', '/favicon-32.png', '/logo.png'];
const STATIC = new Set(SHELL.filter(p => p !== '/'));

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Cross-origin (price APIs, websockets, GTM, GA, fonts) and Vercel analytics: browser handles, never cached.
  if (url.origin !== self.location.origin || url.pathname.startsWith('/_vercel/')) return;

  if (req.mode === 'navigate') {
    // Network-first for HTML; cached shell only when offline.
    e.respondWith(
      fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('/', copy)); }
        return res;
      }).catch(() => caches.match('/'))
    );
    return;
  }

  if (STATIC.has(url.pathname)) {
    e.respondWith(caches.match(url.pathname).then(hit => hit || fetch(req)));
  }
  // Anything else: default network behaviour, no caching.
});
