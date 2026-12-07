// Worker pool + cache for character generation.
import { CharacterRig } from './charmesh.js';
import { ROSTER } from './species.js';

const cache = new Map();
let workers = [];
let rr = 0;
let reqId = 0;
const pending = new Map();
let syncGen = null;

function initWorkers() {
  if (workers.length) return;
  const n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1));
  try {
    for (let i = 0; i < n; i++) {
      const w = new Worker('charworker.js');
      w.onmessage = (e) => {
        const p = pending.get(e.data.req);
        if (!p) return;
        pending.delete(e.data.req);
        if (e.data.ok) p.resolve(e.data.data); else p.reject(new Error(e.data.err));
      };
      w.onerror = (e) => { console.warn('char worker error', e.message); };
      workers.push(w);
    }
  } catch (e) {
    console.warn('workers unavailable, generating on main thread', e);
    workers = [];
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
      pending.set(req, { resolve, reject });
      workers[rr++ % workers.length].postMessage({ id, lod, req });
    });
  } else if (syncGen) {
    prom = new Promise((resolve) => setTimeout(() => resolve(syncGen(id, lod)), 0));
  } else prom = Promise.reject(new Error('no generator'));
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
