/* Casa Candela — standalone offline app, scoped to this game only.
 * RELEASE RULE: whenever runtime assets change, update CACHE and ASSETS.
 * A new release is fully downloaded before it replaces the previous one.
 */
const CACHE = 'candela-offline-v9-20261227';
const PREFIX = 'candela-offline-';
const here = path => new URL(path, self.registration.scope).href;
const ASSETS = [
  "app-icon.png",
  "app-install.js",
  "assets/candela-ui.css",
  "assets/customer-cast.svg",
  "assets/customer-cast.webp",
  "assets/customer-portraits-11.webp",
  "assets/drink-art.js",
  "assets/food-sprites.svg",
  "assets/generator-art.js",
  "assets/ingredient-art.js",
  "assets/portraits/alp.svg",
  "assets/portraits/berfin.svg",
  "assets/portraits/beto.png",
  "assets/portraits/camila.png",
  "assets/portraits/cem.svg",
  "assets/portraits/clara.svg",
  "assets/portraits/diego.png",
  "assets/portraits/dona-rosa.png",
  "assets/portraits/elif.svg",
  "assets/portraits/ines.svg",
  "assets/portraits/jonas.svg",
  "assets/portraits/leyla.svg",
  "assets/portraits/lucia.png",
  "assets/portraits/magdalena.svg",
  "assets/portraits/mara.svg",
  "assets/portraits/mateo.png",
  "assets/portraits/mina.svg",
  "assets/portraits/omar.svg",
  "assets/portraits/rafael.svg",
  "assets/portraits/sofia.png",
  "assets/portraits/valentina.png",
  "assets/premium-motion.css",
  "assets/premium-motion.js",
  "assets/recipe-progression.js",
  "assets/renovation-visuals.css",
  "assets/renovation-visuals.js",
  "assets/restaurant-scenes.js",
  "assets/story-campaign.js",
  "assets/story-ui.css",
  "assets/story-ui.js",
  "assets/upgrade-art.js",
  "index.html",
  "manifest.webmanifest"
];

self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  try {
    for (let i=0; i<ASSETS.length; i+=6) {
      await cache.addAll(ASSETS.slice(i,i+6).map(path => new Request(here(path), {cache:'reload'})));
    }
  } catch (error) {
    await caches.delete(CACHE);
    throw error; // Existing active version remains usable if download fails.
  }
  await self.skipWaiting();
})()));

self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
  }
  await self.clients.claim();
})()));

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const url = new URL(request.url);
    const home = url.pathname === new URL('./',self.registration.scope).pathname ||
                 url.pathname === new URL('index.html',self.registration.scope).pathname;
    // Query strings are version labels on our local files, not different assets.
    const cached = home ? await cache.match(here('index.html')) :
      await cache.match(request) || await cache.match(request,{ignoreSearch:true});
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok && response.type === 'basic') await cache.put(request,response.clone());
      return response;
    } catch (error) {
      return new Response('Offline – Datei nicht verfügbar', {status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
    }
  })());
});
