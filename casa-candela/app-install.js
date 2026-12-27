/* Casa Candela: standalone cache and event-driven automatic version checks.
 * No timers, no server-side polling; only checks on app start/resume/reconnect.
 */
(() => {
  'use strict';
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  const root = new URL('./', document.currentScript.src);
  const workerURL = new URL('sw.js', root).href;
  const sw = navigator.serviceWorker;
  let previousLocalController = sw.controller?.scriptURL === workerURL;
  let reloading = false;
  let registration;
  let checking = false;

  sw.addEventListener('controllerchange', () => {
    if (sw.controller?.scriptURL !== workerURL) return;
    if (previousLocalController && !reloading) {
      // The new worker already cached the entire new release. The game saves
      // via pagehide, including its existing localStorage state.
      reloading = true;
      location.reload();
    }
    previousLocalController = true; // First installation needs no reload.
  });

  async function checkUpdate() {
    if (!registration || checking || document.hidden || !navigator.onLine || reloading) return;
    checking = true;
    try { await registration.update(); }
    catch (error) { /* Offline / poor connection: keep the complete local release. */ }
    finally { checking = false; }
  }

  sw.register(workerURL, {scope: root.pathname, updateViaCache:'none'})
    .then(reg => {
      registration = reg;
      checkUpdate();
      if (navigator.storage?.persist) navigator.storage.persist().catch(()=>{});
    })
    .catch(error => console.warn('Casa Candela: Offline-Installation:',error));

  window.addEventListener('online', checkUpdate);
  window.addEventListener('pageshow', checkUpdate);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });
})();
