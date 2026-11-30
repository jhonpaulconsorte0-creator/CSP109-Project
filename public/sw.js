// Service worker: keeps the app shell available offline.
// Lessons are stored separately by the Lessons tab ("Save lessons for offline").
const CACHE = 'ccmts-v1';
const SHELL = ['/', '/css/styles.css', '/manifest.json', '/js/app.js', '/js/api.js', '/js/state.js', '/js/ui.js',
  '/js/tabs/lessons.js', '/js/tabs/quiz.js', '/js/tabs/rush.js', '/js/tabs/progress.js', '/js/tabs/challenge.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
// Network first (so updates show up), cache as the offline fallback. The API is never cached here.
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  e.respondWith(
    fetch(e.request)
      .then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request))
  );
});