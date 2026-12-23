// Keeps a copy of the site so it opens with little or no signal.
// Always tries the network first, so updates show up without changing this file.
const CACHE = 'thyme-to-pay-v1';
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const PATIENCE = 3000; // ms to wait on a weak signal before using the saved copy

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
});

self.addEventListener('activate', e => {
  // Only clear this app's own old copies: other sites can share the same address.
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('thyme-to-pay-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const key = request.mode === 'navigate' ? './' : request;

  const fresh = fetch(request).then(async res => {
    if (res.ok) await (await caches.open(CACHE)).put(key, res.clone());
    return res;
  });
  e.waitUntil(fresh.catch(() => {}));

  e.respondWith((async () => {
    const saved = await caches.match(key);
    if (!saved) return fresh;
    const wait = new Promise(done => setTimeout(() => done(saved), PATIENCE));
    return Promise.race([fresh.catch(() => saved), wait]);
  })());
});
