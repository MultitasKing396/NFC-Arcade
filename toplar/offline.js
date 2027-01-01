/* Event-driven updates; keep the installed URL and local saves intact. */
(() => {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  const root = new URL('./', document.currentScript.src);
  let registration, checking=false, refreshPending=false;
  let previous=navigator.serviceWorker.controller;
  function refreshWhenIdle(){
    if(!refreshPending||document.visibilityState==='hidden')return;
    if((typeof busy!=='undefined'&&busy)||(typeof drag!=='undefined'&&drag)){
      setTimeout(refreshWhenIdle,150);return;
    }
    refreshPending=false;
    location.reload();
  }
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    const current=navigator.serviceWorker.controller;
    if(previous&&current&&current!==previous){
      refreshPending=true;refreshWhenIdle();
    }
    previous=current;
  });
  async function check(){
    if(!registration||checking||navigator.onLine===false)return;
    checking=true;
    try{await registration.update()}catch{}finally{checking=false}
  }
  navigator.serviceWorker.register(new URL('sw.js',root),{scope:root.pathname,updateViaCache:'none'})
    .then(r=>{registration=r;check();if(navigator.storage?.persist)navigator.storage.persist().catch(()=>{})})
    .catch(error=>console.warn('Toplar offline:',error));
  window.addEventListener('online',check);
  window.addEventListener('pageshow',e=>{if(e.persisted)check()});
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='visible'){refreshWhenIdle();check()}
  });
})();
