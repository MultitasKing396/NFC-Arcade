/* Standalone Casa Candela; reuse the existing Arcade offline worker. */
(() => {
  'use strict';
  if (!('serviceWorker' in navigator) || location.protocol !== 'https:') return;
  const root = new URL('../', document.currentScript.src);
  navigator.serviceWorker.register(new URL('sw.js', root).href, {scope: root.pathname})
    .catch(error => console.warn('Casa Candela: Offline-Modus nicht verfügbar.', error));
})();
