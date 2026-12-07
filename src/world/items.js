// Evidence item meshes + colour-word lookup.
import * as THREE from 'three';
import * as P from './props.js';

const { at, grp, box, cyl, sph, cone, torus, M } = P;

const COLS = {
  navy: '#2b3350', black: '#24242c', white: '#f2f2f2', purple: '#7a4ab8', red: '#d0393b', green: '#3f9a4a', blue: '#3d6ab8',
  tan: '#c8a070', grey: '#8a8a96', gray: '#8a8a96', brown: '#7a5032', orange: '#ff8a3d', yellow: '#ffd23f', pink: '#ff8fb8',
  teal: '#2aa0a0', cream: '#f2e6cf', camo: '#6a7a4a', lavender: '#b8a0e0', golden: '#e8b848', chestnut: '#8a4a22',
  'dark purple': '#4a2a5a', 'blue-grey': '#6a7a8a', 'red-orange': '#e8603a', 'red-brown': '#9a4a2a', 'brown-pink': '#b88070',
  'camo green': '#6a7a4a', plaid: '#8a5a32',
};
export function colorOf(str = '') {
  const s = str.toLowerCase();
  for (const k of Object.keys(COLS).sort((a, b) => b.length - a.length)) if (s.includes(k)) return COLS[k];
  return '#9a9aa6';
}
export function colorsOf(str = '') {
  // "black & white striped" -> two colours
  const parts = str.toLowerCase().split(/&|and/).map((p) => p.trim());
  return parts.map((p) => colorOf(p));
}

export function itemMesh(item = '') {
  const s = item.toLowerCase();
  const c = colorOf(s);
  if (/thread|lace|scrap/.test(s)) return P.threadMesh(c === '#9a9aa6' ? '#c0392b' : c);
  if (/feather|quill/.test(s)) return P.featherMesh(c === '#9a9aa6' ? '#7a5032' : c);
  if (/shard|lens/.test(s)) { const g = grp(); const m = new THREE.Mesh(new THREE.TetrahedronGeometry(0.06), new THREE.MeshPhysicalMaterial({ color: '#9ad8ff', roughness: 0.05, metalness: 0.2, clearcoat: 1, transparent: true, opacity: 0.8 })); m.scale.set(1, 0.25, 1.3); m.position.y = 0.01; g.add(m); return g; }
  if (/pearl/.test(s)) return grp(at(sph(0.035, M('#fbf6ee', 0.15, 0.1)), 0, 0.035, 0));
  if (/button/.test(s)) { const b = cyl(0.04, 0.04, 0.012, M('#d4a535', 0.3, 0.9), 20); b.position.y = 0.006; const g = grp(b); for (let i = 0; i < 4; i++) g.add(at(cyl(0.006, 0.006, 0.014, '#5a4a20', 6), Math.cos(i * 1.57) * 0.012, 0.007, Math.sin(i * 1.57) * 0.012)); return g; }
  if (/chain/.test(s)) { const g = grp(); for (let i = 0; i < 3; i++) { const t = torus(0.025, 0.007, M('#f2c84b', 0.25, 1)); t.position.set(i * 0.035, 0.008, 0); t.rotation.set(Math.PI / 2, 0, i % 2 ? Math.PI / 2 : 0); g.add(t); } return g; }
  if (/monocle/.test(s)) { const g = grp(); const t = torus(0.035, 0.005, M('#f2c84b', 0.25, 1)); t.rotation.x = Math.PI / 2; t.position.y = 0.005; g.add(t); return g; }
  if (/toothpick|stick|bamboo|lollipop/.test(s)) { const st = cyl(0.006, 0.006, 0.14, /bamboo/.test(s) ? '#8fbf4a' : '#e8d6a8', 6); st.rotation.z = Math.PI / 2; st.position.y = 0.006; const g = grp(st); if (/lollipop/.test(s)) g.add(at(sph(0.03, '#ff6f91', 1, 1, 0.4), 0.08, 0.01, 0)); return g; }
  if (/clover|leaf/.test(s)) { const g = grp(); for (let i = 0; i < (s.includes('four') ? 4 : 1); i++) { const l = sph(0.03, /eucalyptus/.test(s) ? '#7aa88a' : '#3fae4a', 1, 0.15, 1.6); l.position.set(Math.cos(i * 1.57) * 0.025, 0.006, Math.sin(i * 1.57) * 0.025); l.rotation.y = i * 1.57; g.add(l); } return g; }
  if (/banana/.test(s)) { const g = grp(); for (let i = 0; i < 3; i++) { const p = sph(0.05, '#ffe14a', 0.4, 0.12, 1.4); p.position.y = 0.01; p.rotation.y = i * 2.1; p.position.x = Math.cos(i * 2.1) * 0.03; p.position.z = Math.sin(i * 2.1) * 0.03; g.add(p); } return g; }
  if (/orange peel/.test(s)) { const g = grp(); for (let i = 0; i < 3; i++) { const p = sph(0.04, '#ff9a2a', 1, 0.2, 0.8); p.position.set((i - 1) * 0.04, 0.008, (i % 2) * 0.02); g.add(p); } return g; }
  if (/crumbs|seed|shavings|shell chip|antler|horn|nail|spike|tooth/.test(s)) {
    if (/tooth|spike|nail|horn/.test(s)) { const cn = cone(0.015, 0.07, /tooth/.test(s) ? '#fbf6ee' : /nail|spike/.test(s) ? '#9aa0a8' : '#d8c8a8', 8); cn.rotation.z = Math.PI / 2; cn.position.y = 0.015; return grp(cn); }
    return P.crumbs(/shell/.test(s) ? '#7a9a4a' : /seed/.test(s) ? '#3a3a3a' : /shavings|antler/.test(s) ? '#c8a070' : '#e8c048');
  }
  if (/beanie|beret|bowler|cap|hat/.test(s)) { const col = /acorn/.test(s) ? '#7a5032' : /red/.test(s) ? '#d0393b' : '#24242c'; return grp(at(sph(0.06, col, 1, 0.55, 1), 0, 0.01, 0), /cap|bowler/.test(s) ? at(cyl(0.08, 0.08, 0.008, col, 20), 0, 0.004, 0) : null); }
  if (/usb/.test(s)) return grp(at(box(0.06, 0.015, 0.025, '#2a6ab8', 0.004), 0, 0.008, 0), at(box(0.02, 0.01, 0.018, '#c8c8d0', 0.002), 0.038, 0.008, 0));
  if (/polish|bottle/.test(s)) return grp(at(cyl(0.025, 0.03, 0.08, M('#8a5a32', 0.2), 12), 0, 0.04, 0), at(cyl(0.012, 0.012, 0.03, '#24242c', 8), 0, 0.095, 0));
  if (/tuft|hair|fur|wool|mane/.test(s)) return P.hairTuft(c === '#9a9aa6' ? '#8a8a96' : c);
  return grp(at(sph(0.03, c), 0, 0.03, 0));
}

export function traceMesh(covering, coat) {
  const c = colorsOf(coat)[0];
  if (covering === 'feathers') return P.featherMesh(c);
  if (covering === 'quills') { const q = cone(0.008, 0.12, '#7a5032', 6); q.rotation.z = Math.PI / 2; q.position.y = 0.008; return grp(q); }
  if (covering === 'scales' || covering === 'skin') { const g = grp(); for (let i = 0; i < 3; i++) { const sc = sph(0.025, c, 1, 0.15, 0.8); sc.position.set((i - 1) * 0.03, 0.004, (i % 2) * 0.015); g.add(sc); } return g; }
  if (covering === 'wool') return grp(at(sph(0.04, '#f4f2ea', 1.2, 0.7, 1, 0.95), 0, 0.025, 0), at(sph(0.03, '#f4f2ea', 1, 0.7, 1, 0.95), 0.035, 0.02, 0.01));
  return P.hairTuft(c);
}
