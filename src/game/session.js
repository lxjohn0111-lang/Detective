// Per-case runtime state shared by the scene modes and the UI.
import { labMatch, byId } from './casegen.js';

export const G = {
  cs: null, phase: 'scene', portraits: {}, victimPortrait: null,
  lab: {}, asked: {}, presented: {}, notes: {}, revealed: {},
  defendant: null, hints: 0, t0: 0, wrong: false, stareUsed: {},
  sel: { evidence: null, suspect: null, labEv: null, labSus: null, filter: 'ALL', verdict: null },
};

export function resetSession(cs) {
  Object.assign(G, {
    cs, phase: 'scene', portraits: {}, victimPortrait: null, lab: {}, asked: {}, presented: {}, notes: {}, revealed: {},
    defendant: null, hints: 0, t0: performance.now(), wrong: false, stareUsed: {},
    sel: { evidence: null, suspect: null, labEv: null, labSus: null, filter: 'ALL', verdict: null },
  });
  for (const s of cs.suspects) { G.asked[s] = new Set(); G.presented[s] = new Set(); G.revealed[s] = {}; }
}
export const found = () => G.cs.evidence.filter((e) => e.found);
export const foundKey = () => G.cs.evidence.filter((e) => e.found && e.key).length;
export const totalKey = () => G.cs.evidence.filter((e) => e.key).length;
export function runLab(ev, sid) {
  const r = labMatch(ev, sid, G.cs);
  G.lab[ev.id + '|' + sid] = r;
  return r;
}
export function labFor(sid) { return Object.entries(G.lab).filter(([k]) => k.endsWith('|' + sid)).map(([k, v]) => ({ ev: G.cs.evidence.find((e) => e.id === k.split('|')[0]), ...v })); }
export function bestLab(sid) { let b = null; for (const r of labFor(sid)) if (!b || r.pct > b.pct) b = r; return b; }
export function stareUnlocked(sid) {
  if (G.asked[sid] && G.asked[sid].size >= 3) return true;
  for (const evId of G.presented[sid] || []) { const ev = G.cs.evidence.find((e) => e.id === evId); if (ev && ev.owner === sid) return true; }
  const b = bestLab(sid);
  return !!(b && b.pct >= 40);
}
export { byId };
