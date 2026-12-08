// Worker pool + cache for character generation.
// Workers load from charworker.js, or from an inlined <script id="charworker-src"> (single-file build)
// through a Blob URL. If workers cannot start (blocked, CSP, old browser) generation falls back to
// the main thread, including requests that were already queued on a failed worker.
import { CharacterRig } from './charmesh.js';
import { ROSTER } from './species.js';
import { generate } from './gen.js';

const cache = new Map();
let workers = [];
let rr = 0;
let reqId = 0;
const pending = new Map();
let syncGen = generate;
let workersDead = false;
let gotReply = false;
let watchdog = 0;

function workerUrl() {
  const el = document.getElementById('charworker-src');
  if (el && el.textContent.length > 100) return URL.createObjectURL(new Blob([el.textContent], { type: 'text/javascript' }));
  return 'charworker.js';
}

function runSync(id, lod) {
  return new Promise((resolve, reject) => setTimeout(() => { try { resolve(syncGen(id, lod)); } catch (e) { reject(e); } }, 0));
}

function abandonWorkers(why) {
  if (workersDead) return;
  console.warn('[chars] workers unavailable, generating on main thread:', why);
  workersDead = true;
  clearTimeout(watchdog);
  for (const w of workers) { try { w.terminate(); } catch (e) { } }
  workers = [];
  const queued = [...pending.values()];
  pending.clear();
  for (const p of queued) runSync(p.id, p.lod).then(p.resolve, p.reject);
}

function initWorkers() {
  if (workers.length || workersDead) return;
  if (typeof Worker === 'undefined') { workersDead = true; return; }
  const n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1));
  try {
    const url = workerUrl();
    for (let i = 0; i < n; i++) {
      const w = new Worker(url);
      w.onmessage = (e) => {
        gotReply = true;
        const p = pending.get(e.data.req);
        if (!p) return;
        pending.delete(e.data.req);
        if (e.data.ok) p.resolve(e.data.data); else p.reject(new Error(e.data.err));
      };
      // errors inside generate() come back as messages; an error event means the worker itself failed
      w.onerror = (e) => { e.preventDefault && e.preventDefault(); abandonWorkers(e.message || 'worker error'); };
      workers.push(w);
    }
  } catch (e) {
    abandonWorkers(e && e.message);
  }
}

export function setSyncGenerator(fn) { syncGen = fn; }

export function getCharData(id, lod = 0) {
  const key = id + '@' + lod;
  if (cache.has(key)) return cache.get(key);
  initWorkers();
  let prom;
  if (workers.length) {
    prom = new Promise((resolve, reject) => {
      const req = ++reqId;
      pending.set(req, { resolve, reject, id, lod });
      workers[rr++ % workers.length].postMessage({ id, lod, req });
    });
    // a worker that never answers (silently blocked) must not hang the game
    if (!gotReply && !watchdog) watchdog = setTimeout(() => { if (!gotReply) abandonWorkers('no reply'); }, 20000);
  } else prom = runSync(id, lod);
  cache.set(key, prom);
  prom.catch(() => cache.delete(key));
  return prom;
}

export async function makeRig(id, lod = 0, opts = {}) {
  const data = await getCharData(id, lod);
  const def = ROSTER.find((r) => r.id === id);
  return new CharacterRig(data, def, opts);
}
export function prefetch(ids, lod = 0) { for (const id of ids) getCharData(id, lod); }
export { ROSTER };
