// Player progression + settings, persisted through the CrazyGames data module (throttled).
import { CG } from '../sdk.js';

const KEY = 'guiltypaws_save_v1';
export const RANKS = [
  { xp: 0, name: 'Rookie Judge' }, { xp: 300, name: 'Junior Judge' }, { xp: 800, name: 'Judge' },
  { xp: 1600, name: 'Senior Judge' }, { xp: 2800, name: 'High Judge' }, { xp: 4500, name: 'Chief Justice' },
  { xp: 7000, name: 'Supreme Paw' }, { xp: 10500, name: 'Legend of the Cove' },
];
export const SHOP = [
  { id: 'megauv', name: 'Mega UV Lamp', desc: 'Wider, brighter UV beam. Prints can\'t hide!', price: 300, icon: '🔦', kind: 'gadget' },
  { id: 'turbolab', name: 'Turbo Lab', desc: 'Lab matching runs twice as fast.', price: 250, icon: '⚗️', kind: 'gadget' },
  { id: 'sniffer', name: 'Clue Sniffer', desc: 'Hidden clues twinkle when you\'re close.', price: 600, icon: '👃', kind: 'gadget' },
  { id: 'goldgavel', name: 'Golden Gavel', desc: 'Shiny! Every verdict sounds richer.', price: 900, icon: '🔨', kind: 'gavel', value: 'gold' },
  { id: 'chickengavel', name: 'Squeaky Gavel', desc: 'A rubber-chicken gavel. Order in the court... squeak.', price: 500, icon: '🐔', kind: 'gavel', value: 'chicken' },
  { id: 'robe_royal', name: 'Royal Robe', desc: 'Purple velvet sleeves fit for Supreme Paws.', price: 400, icon: '👑', kind: 'robe', value: '#5a2a8a' },
  { id: 'robe_mint', name: 'Mint Robe', desc: 'Fresh mint sleeves. Very calming.', price: 350, icon: '🌿', kind: 'robe', value: '#3f9a7a' },
  { id: 'robe_cherry', name: 'Cherry Robe', desc: 'Bold cherry-red sleeves.', price: 350, icon: '🍒', kind: 'robe', value: '#b8283a' },
];

const DEFAULT = {
  v: 1, caseN: 1, clams: 0, xp: 0, solved: 0, failed: 0, streak: 0, bestStreak: 0,
  met: [], busted: [], stars: {}, owned: [], gavel: 'wood', robe: '#22222e',
  daily: { date: '', done: false }, tutorialDone: false,
  settings: { music: 0.6, sfx: 0.8, voices: 0.8, sens: 1, invertY: false, quality: 'auto' },
  hintsUsed: 0, totalStars: 0,
};

export const S = structuredClone(DEFAULT);
let dirty = false, timer = null;

export function loadSave() {
  try {
    const raw = CG.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      Object.assign(S, structuredClone(DEFAULT), d);
      S.settings = { ...DEFAULT.settings, ...(d.settings || {}) };
      S.daily = { ...DEFAULT.daily, ...(d.daily || {}) };
    }
  } catch (e) { console.warn('save load failed', e); }
  return S;
}
export function save(now = false) {
  dirty = true;
  if (now) return flush();
  if (!timer) timer = setTimeout(flush, 1500); // throttle writes
}
function flush() {
  clearTimeout(timer); timer = null;
  if (!dirty) return;
  dirty = false;
  try { CG.setItem(KEY, JSON.stringify(S)); } catch (e) { }
}
window.addEventListener('beforeunload', flush);
window.addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

export function rankFor(xp) {
  let i = 0;
  for (let k = 0; k < RANKS.length; k++) if (xp >= RANKS[k].xp) i = k;
  const cur = RANKS[i], next = RANKS[i + 1];
  return { i, name: cur.name, next: next ? next.name : null, frac: next ? (xp - cur.xp) / (next.xp - cur.xp) : 1, toNext: next ? next.xp - xp : 0 };
}
export function owns(id) { return S.owned.includes(id); }
export function todayKey() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
export function resetSave() { Object.assign(S, structuredClone(DEFAULT)); save(true); }
