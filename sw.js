// Opens Integrated with no signal. With a signal it always fetches the newest version first.
const CACHE = 'integrated';
const FILES = ['./', 'manifest.webmanifest', 'archivo.woff2', 'icon-180.png', 'icon-512.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  const page = e.request.mode === 'navigate';
  const key = page ? './' : e.request;
  const live = fetch(page ? url.href : e.request, { cache: 'no-cache' }).then(async res => {
    if (res.ok) await (await caches.open(CACHE)).put(key, res.clone());
    return res;
  });
  e.waitUntil(live.catch(() => {}));
  e.respondWith((async () => {
    const saved = await caches.match(key);
    if (!saved) return live;
    const slow = new Promise(r => setTimeout(() => r(saved), 3000)); // weak signal: don't wait around
    return Promise.race([live.then(r => (r.ok ? r : saved)).catch(() => saved), slow]);
  })());
});
