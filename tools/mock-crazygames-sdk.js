// Test double for https://sdk.crazygames.com/crazygames-sdk-v3.js (served by tools/cgtest.cjs).
// Same v3 surface the game uses; records every call in window.__cgLog and keeps the data module in
// window.__cgData (seeded from window.__CG_SEED) instead of localStorage.
(() => {
  const log = (window.__cgLog = []);
  const data = (window.__cgData = Object.assign({}, window.__CG_SEED || {}));
  const listeners = [];
  const call = (n, ...a) => { log.push(n); };
  window.CrazyGames = {
    SDK: {
      environment: 'disabled',
      async init() { call('init'); await new Promise((r) => setTimeout(r, 300)); this.environment = 'crazygames'; },
      game: {
        settings: { muteAudio: false },
        addSettingsChangeListener(f) { listeners.push(f); },
        loadingStart: () => call('loadingStart'), loadingStop: () => call('loadingStop'),
        gameplayStart: () => call('gameplayStart'), gameplayStop: () => call('gameplayStop'),
        happytime: () => call('happytime'),
      },
      ad: {
        requestAd(type, cb) {
          call('requestAd:' + type);
          setTimeout(() => { cb.adStarted && cb.adStarted(); setTimeout(() => { cb.adFinished && cb.adFinished(); }, 400); }, 100);
        },
      },
      data: {
        getItem(k) { call('data.getItem:' + k); return Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null; },
        setItem(k, v) { call('data.setItem:' + k); data[k] = String(v); },
        removeItem(k) { call('data.removeItem:' + k); delete data[k]; },
        clear() { call('data.clear'); for (const k of Object.keys(data)) delete data[k]; },
      },
    },
  };
})();
