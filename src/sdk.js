// CrazyGames SDK v3 wrapper with safe fallbacks (works locally / offline too).
// API verified against the published v3 integration surface:
//   SDK.init(), SDK.environment, SDK.game.loadingStart/loadingStop/gameplayStart/gameplayStop/happytime,
//   SDK.game.settings + addSettingsChangeListener, SDK.ad.requestAd(type, callbacks),
//   SDK.data.getItem/setItem/removeItem (synchronous, localStorage-like; available after SDK.init()).
const memStore = new Map(); // last resort when localStorage is blocked (e.g. sandboxed iframes)
const state = { store: null, sdk: null, ready: false, env: 'disabled', gameplay: false, adPlaying: false, lastMidgame: 0, muteListeners: new Set(), muted: false };

export const CG = {
  get env() { return state.env; },
  get available() { return !!state.sdk && state.env !== 'disabled'; },
  get adPlaying() { return state.adPlaying; },

  async init() {
    const sdk = window.CrazyGames && window.CrazyGames.SDK;
    if (!sdk) { state.env = 'disabled'; return false; }
    try {
      await sdk.init();
      state.sdk = sdk;
      state.env = sdk.environment || 'disabled';
      state.ready = true;
      try {
        if (sdk.game && sdk.game.settings) state.muted = !!sdk.game.settings.muteAudio;
        sdk.game.addSettingsChangeListener && sdk.game.addSettingsChangeListener((s) => {
          if (s && typeof s.muteAudio === 'boolean') { state.muted = s.muteAudio; for (const f of state.muteListeners) f(state.muted); }
        });
      } catch (e) { /* ignore */ }
      return state.env !== 'disabled';
    } catch (e) {
      console.warn('[CG] init failed', e);
      state.env = 'disabled';
      return false;
    }
  },
  onMute(fn) { state.muteListeners.add(fn); fn(state.muted); },
  get sdkMuted() { return state.muted; },

  loadingStart() { try { this.available && state.sdk.game.loadingStart(); } catch (e) { } },
  loadingStop() { try { this.available && state.sdk.game.loadingStop(); } catch (e) { } },
  gameplayStart() {
    if (state.gameplay) return;
    state.gameplay = true;
    try { this.available && state.sdk.game.gameplayStart(); } catch (e) { }
  },
  gameplayStop() {
    if (!state.gameplay) return;
    state.gameplay = false;
    try { this.available && state.sdk.game.gameplayStop(); } catch (e) { }
  },
  happytime() { try { this.available && state.sdk.game.happytime(); } catch (e) { } },

  // type: 'midgame' | 'rewarded'. Resolves true if the ad finished (reward earned for rewarded).
  requestAd(type, hooks = {}) {
    return new Promise((resolve) => {
      if (!this.available || !state.sdk.ad) {
        // local / no SDK: simulate a short rewarded "ad" so the flow is testable
        if (type === 'rewarded') { hooks.started && hooks.started(); setTimeout(() => { hooks.finished && hooks.finished(); resolve(true); }, 600); }
        else resolve(false);
        return;
      }
      if (type === 'midgame' && Date.now() - state.lastMidgame < 60000) { resolve(false); return; }
      const wasGameplay = state.gameplay;
      let done = false;
      const finish = (ok) => {
        if (done) return; done = true;
        state.adPlaying = false;
        hooks.finished && hooks.finished(ok);
        if (wasGameplay) this.gameplayStart();
        resolve(ok);
      };
      try {
        state.sdk.ad.requestAd(type, {
          adStarted: () => { state.adPlaying = true; if (wasGameplay) this.gameplayStop(); hooks.started && hooks.started(); },
          adFinished: () => { if (type === 'midgame') state.lastMidgame = Date.now(); finish(true); },
          adError: (err) => { console.warn('[CG] ad error', err); finish(false); },
        });
      } catch (e) { finish(false); }
    });
  },

  // ---- persistence ----
  // On CrazyGames every save goes through the SDK data module (SDK.data.getItem/setItem), which keeps
  // progress on the player's CrazyGames account (and for guests on that device). localStorage is only
  // used when the game runs outside CrazyGames. The backend is chosen once, on first use after
  // SDK.init(), so a session never mixes the two.
  get storage() {
    if (!state.store) state.store = this.available && state.sdk.data && typeof state.sdk.data.getItem === 'function' ? 'crazygames' : 'local';
    return state.store;
  },
  getItem(k) {
    if (this.storage === 'crazygames') {
      try { const v = state.sdk.data.getItem(k); return v === undefined ? null : v; } catch (e) { console.warn('[CG] data.getItem failed', e); return null; }
    }
    try { return localStorage.getItem(k); } catch (e) { return memStore.has(k) ? memStore.get(k) : null; }
  },
  setItem(k, v) {
    if (this.storage === 'crazygames') {
      try { state.sdk.data.setItem(k, v); } catch (e) { console.warn('[CG] data.setItem failed', e); }
      return;
    }
    try { localStorage.setItem(k, v); } catch (e) { memStore.set(k, v); }
  },
  removeItem(k) {
    if (this.storage === 'crazygames') { try { state.sdk.data.removeItem(k); } catch (e) { } return; }
    try { localStorage.removeItem(k); } catch (e) { memStore.delete(k); }
  },
};
