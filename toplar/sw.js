/* Toplar: independent offline app. The Arcade's cache is never touched. */
const CACHE = 'toplar-offline-v2-drag';
const PREFIX = 'toplar-offline-';
const here = path => new URL(path, self.registration.scope).href;
const ASSETS = ['./','index.html','style.css?v=8-drag','engine.js?v=5','game.js?v=7-drag','offline.js?v=2','manifest.webmanifest?v=8','icon.svg?v=8','icon-180-v8.png','icon-192-v8.png','icon.png?v=8'];
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(ASSETS.map(path => new Request(here(path), {cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const url = new URL(request.url);
    const home = url.pathname === new URL('./',self.registration.scope).pathname || url.pathname === new URL('index.html',self.registration.scope).pathname;
    const isHome = request.mode === 'navigate' && home;
    // Serve one fully installed release. Network update checks replace the worker,
    // instead of mixing a cached HTML page with newer scripts mid-release.
    const exact = await cache.match(request);
    const cached = exact || (isHome ? await cache.match(here('index.html')) : null);
    if (cached) return cached;
    // Unlisted URLs remain network-first; never substitute a stale query version.

    try {
      const controller = new AbortController();
      const timer = setTimeout(()=>controller.abort(), 2500);
      let response;
      try { response = await fetch(request, {signal:controller.signal}); } finally { clearTimeout(timer); }
      if (response.ok && response.type === 'basic') {
        await cache.put(request, response.clone());
        if (isHome) await cache.put(here('index.html'), response.clone());
        return response;
      }
      return cached || response;
    } catch (error) {
      return cached || new Response('Çevrimdışı', {status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
    }
  })());
});
