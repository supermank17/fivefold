// Stores the game on the device so it opens with no connection.
const PREFIX = 'fivefold-';
const CACHE = PREFIX + 'v3';
const FILES = ['./', 'index.html', 'defs.json', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Only remove this game's old caches; other sites can share the same address.
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Open instantly from the saved copy, then refresh it in the background when online.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then(async c => {
    const saved = await c.match(key, { ignoreSearch: true });
    const fresh = fetch(e.request.url, { cache: 'no-cache' }).then(async r => {
      if (r.ok) await c.put(key, r.clone());
      return r;
    });
    if (!saved) return fresh;
    e.waitUntil(fresh.catch(() => {}));
    return saved;
  }));
});
