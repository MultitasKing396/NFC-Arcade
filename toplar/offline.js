/* No gameplay or save changes; install only this game's shell. */
(() => {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  const root = new URL('./', document.currentScript.src);
  navigator.serviceWorker.register(new URL('sw.js', root), {scope:root.pathname,updateViaCache:'none'})
    .then(() => { if(navigator.storage?.persist) navigator.storage.persist().catch(()=>{}); })
    .catch(error => console.warn('Toplar offline:', error));
})();
