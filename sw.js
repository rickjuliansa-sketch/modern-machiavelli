// Modern Machiavelli service worker: keeps the app and the papers readable offline.
// Bump VERSION whenever index.html, lib/ or icons change.
const VERSION = 'mm-v2';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'lib/marked.js', 'lib/purify.js',
  'css/app.css', 'js/config.js', 'js/backend.js', 'js/themes.js', 'js/app.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/favicon-48.png', 'papers.json',
  'data/forecasts.json', 'data/glossary.json', 'data/countries.json', 'data/trails.json', 'data/sanctions.json',
  'data/fleet.json', 'data/news.json', 'data/podcast.json', 'data/world.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin && !url.hostname.startsWith('fonts.')) return;
  const fresh = url.pathname.endsWith('.json') || req.mode === 'navigate';
  if (fresh) {
    // Network first, so a new briefing shows up as soon as you are online.
    e.respondWith(fetch(req).then(res => {
      const copy = res.clone();
      caches.open(VERSION).then(c => c.put(req, copy));
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
    return;
  }
  // Everything else (code, icons, fonts): cache first.
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return res;
  })));
});
