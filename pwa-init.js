(()=>{'use strict';
const script=document.currentScript;
const root=new URL('./',script.src);
const manifest=new URL('manifest.webmanifest',root);
if(!document.querySelector('link[rel="manifest"]')){const link=document.createElement('link');link.rel='manifest';link.href=manifest.href;document.head.appendChild(link);}
const theme=document.querySelector('meta[name="theme-color"]');
if(theme)theme.content='#171717';
if('serviceWorker' in navigator && location.protocol==='https:'){
  window.addEventListener('load',()=>{
    navigator.serviceWorker.register(new URL('sw.js',root).href,{scope:root.pathname})
      .then(reg=>{reg.update().catch(()=>{});})
      .catch(error=>console.warn('NFC Arcade: Offline-Modus konnte nicht aktiviert werden.',error));
  },{once:true});
}
if(navigator.storage&&navigator.storage.persist){navigator.storage.persist().catch(()=>{});}
document.documentElement.classList.toggle('nfc-arcade-standalone',window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true);
})();