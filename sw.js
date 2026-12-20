const CACHE_NAME='nfc-arcade-shell-v119';
const PRECACHE=["./","./index.html","./pipeconnect/index.html","./lester-schwestern/index.html","./lester-schwestern/styles.css","./lester-schwestern/game.js","./pipeconnect/styles.css","./pipeconnect/home.css?v=200","./pipeconnect/engine.js","./pipeconnect/renderer.js","./pipeconnect/app.js?v=200","./blackjack/index.html","./chess/index.html","./chess/app.css","./chess/app.js","./chess/scene.js","./chess/engine-worker.js","./durak/index.html","./durak/styles.css","./durak/engine.js","./durak/ai.js","./durak/storage.js","./durak/app.js","./higher-lower/index.html","./mastermind/index.html","./pacman/index.html","./pharaohs-treasure/index.html","./roulette/index.html","./snake/index.html","./sudoku/index.html","./tavla/index.html","./tavla/ai.js","./tavla/app.js","./tavla/engine.js","./tavla/storage.js","./tavla/style.css","./tetris/index.html","./tic-tac-toe/index.html","./vier-gewinnt/index.html","./vier-gewinnt/style.css","./vier-gewinnt/game.js","./arcade-design.css","./pwa-init.js","./pharaohs-treasure/01_elfenkoenigin.jpg","./pharaohs-treasure/01_pharao.jpg","./pharaohs-treasure/01_zeus.jpg","./pharaohs-treasure/02_hera.jpg","./pharaohs-treasure/02_koenigin.jpg","./pharaohs-treasure/02_ork_kriegshaeuptling.jpg","./pharaohs-treasure/03_anubis.jpg","./pharaohs-treasure/03_drachenritter.jpg","./pharaohs-treasure/03_poseidon.jpg","./pharaohs-treasure/04_athena.jpg","./pharaohs-treasure/04_erzmagier.jpg","./pharaohs-treasure/04_horus.jpg","./pharaohs-treasure/05_ares.jpg","./pharaohs-treasure/05_isis.jpg","./pharaohs-treasure/05_lichtpriesterin.jpg","./pharaohs-treasure/06_aphrodite.jpg","./pharaohs-treasure/06_drache.jpg","./pharaohs-treasure/06_skarabaeus.jpg","./pharaohs-treasure/07_auge_des_horus.jpg","./pharaohs-treasure/07_drachenburg.jpg","./pharaohs-treasure/07_hades_cerberus.jpg","./pharaohs-treasure/08_ankh.jpg","./pharaohs-treasure/08_pegasus.jpg","./pharaohs-treasure/08_phoenix_elixier.jpg","./pharaohs-treasure/09_olymp.jpg","./pharaohs-treasure/09_sonnenfalke.jpg","./pharaohs-treasure/09_wild_phoenix.jpg","./pharaohs-treasure/10_fluegelkaefer.jpg","./pharaohs-treasure/10_omega_wild.jpg","./pharaohs-treasure/10_scatter_tempel.jpg","./pharaohs-treasure/fantasy-reel-sprites.webp","./pharaohs-treasure/fantasy_reel_sprite_5x2.jpg","./vendor/chess.js","./vendor/three.min.js","./vendor/THREE-LICENSE.txt"];
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE_NAME);
  await cache.addAll(PRECACHE);
  await self.skipWaiting();
 })());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith('nfc-arcade-shell-')&&key!==CACHE_NAME).map(key=>caches.delete(key)));
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin)return;
 if(request.mode==='navigate'){
  event.respondWith((async()=>{
   try{
    const response=await fetch(request);
    if(response&&response.ok){try{const cache=await caches.open(CACHE_NAME);await cache.put(request,response.clone())}catch(cacheError){}}
    return response;
   }catch(error){
    const cached=await caches.match(request,{ignoreSearch:true});
    return cached||caches.match('./vier-gewinnt/index.html');
   }
  })());
  return;
 }
 event.respondWith((async()=>{
  const cached=await caches.match(request);
  if(cached)return cached;
  try{
   const response=await fetch(request);
   if(response&&response.ok&&url.origin===self.location.origin){const cache=await caches.open(CACHE_NAME);cache.put(request,response.clone()).catch(()=>{})}
   return response;
  }catch(error){return new Response('',{status:504,statusText:'Offline'})}
 })());
});
