// Chunky, rounded, toy-like props built from primitives.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as T from './textures.js';

const mats = new Map();
export function M(col, rough = 0.7, metal = 0, extra = null) {
  const key = col + rough + metal + (extra ? JSON.stringify(Object.keys(extra)) + (extra.map ? extra.map.uuid : '') : '');
  if (!mats.has(key)) { const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(col), roughness: rough, metalness: metal, ...(extra || {}) }); m.userData.shared = true; mats.set(key, m); }
  return mats.get(key);
}
export function TM(tex, rough = 0.8, color = '#ffffff', repeat) {
  if (repeat) { tex = tex.clone(); tex.needsUpdate = true; tex.repeat.set(repeat[0], repeat[1]); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; }
  return new THREE.MeshStandardMaterial({ map: tex, roughness: rough, color: new THREE.Color(color) });
}
const geoCache = new Map();
function G(key, make) { if (!geoCache.has(key)) { const g = make(); g.userData.shared = true; geoCache.set(key, g); } return geoCache.get(key); }

export function mesh(geo, mat, opts = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = opts.cast !== false;
  m.receiveShadow = opts.receive !== false;
  return m;
}
export function box(w, h, d, col, r = 0.04, rough) {
  const rr = Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
  const geo = G(`rb${w}_${h}_${d}_${rr}`, () => (rr > 0.002 ? new RoundedBoxGeometry(w, h, d, 3, rr) : new THREE.BoxGeometry(w, h, d)));
  return mesh(geo, typeof col === 'string' ? M(col, rough ?? 0.7) : col);
}
export function cyl(rt, rb, h, col, seg = 24, rough) {
  return mesh(G(`cy${rt}_${rb}_${h}_${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)), typeof col === 'string' ? M(col, rough ?? 0.7) : col);
}
export function sph(r, col, sx = 1, sy = 1, sz = 1, rough) {
  const m = mesh(G(`sp${r}`, () => new THREE.SphereGeometry(r, 24, 16)), typeof col === 'string' ? M(col, rough ?? 0.7) : col);
  m.scale.set(sx, sy, sz);
  return m;
}
export function cone(r, h, col, seg = 16) { return mesh(G(`co${r}_${h}_${seg}`, () => new THREE.ConeGeometry(r, h, seg)), typeof col === 'string' ? M(col) : col); }
export function torus(R, r, col, arc = Math.PI * 2) { return mesh(G(`to${R}_${r}_${arc}`, () => new THREE.TorusGeometry(R, r, 10, 32, arc)), typeof col === 'string' ? M(col) : col); }
export function plane(w, h, mat) { return mesh(G(`pl${w}_${h}`, () => new THREE.PlaneGeometry(w, h)), mat, { cast: false }); }
export function rotX(o, a = Math.PI / 2) { o.rotation.x = a; return o; }
export function rotZ(o, a = Math.PI / 2) { o.rotation.z = a; return o; }
export function at(obj, x, y, z, ry = 0, s = 1) { obj.position.set(x, y, z); obj.rotation.y = ry; if (s !== 1) obj.scale.setScalar(s); return obj; }
export function grp(...children) { const g = new THREE.Group(); for (const c of children) if (c) g.add(c); return g; }

// ---------------------------------------------------------------- furniture
export function table(w = 1.2, d = 0.8, h = 0.75, col = '#a8703f', top = null) {
  const g = grp();
  g.add(at(box(w, 0.08, d, top || col, 0.03), 0, h - 0.04, 0));
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) g.add(at(box(0.08, h - 0.08, 0.08, col, 0.02), sx * (w / 2 - 0.08), (h - 0.08) / 2, sz * (d / 2 - 0.08)));
  return g;
}
export function roundTable(r = 0.45, h = 0.75, col = '#ffffff', leg = '#555') {
  return grp(at(cyl(r, r, 0.06, col), 0, h, 0), at(cyl(0.05, 0.05, h, leg), 0, h / 2, 0), at(cyl(0.25, 0.28, 0.04, leg), 0, 0.02, 0));
}
export function chair(col = '#c0392b', wood = '#8a5a32') {
  const g = grp();
  g.add(at(box(0.45, 0.08, 0.45, col, 0.04), 0, 0.46, 0));
  g.add(at(box(0.45, 0.5, 0.07, col, 0.04), 0, 0.75, -0.2));
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) g.add(at(box(0.05, 0.44, 0.05, wood, 0.015), sx * 0.18, 0.22, sz * 0.18));
  return g;
}
export function stool(col = '#ff8fb8', h = 0.65) {
  return grp(at(cyl(0.2, 0.2, 0.08, col), 0, h, 0), at(cyl(0.03, 0.03, h, '#c8c8d0', 8), 0, h / 2, 0), rotX(at(torus(0.14, 0.015, '#c8c8d0'), 0, h * 0.35, 0)), at(cyl(0.18, 0.2, 0.03, '#c8c8d0'), 0, 0.015, 0));
}
export function counter(w = 2.4, col = '#f2e6cf', top = '#9a6a42') {
  return grp(at(box(w, 0.95, 0.7, col, 0.05), 0, 0.475, 0), at(box(w + 0.1, 0.08, 0.8, top, 0.03), 0, 0.99, 0));
}
export function shelf(w = 1.6, h = 2, col = '#9a6a42', levels = 4) {
  const g = grp();
  g.add(at(box(w, h, 0.06, col, 0.02), 0, h / 2, -0.17));
  for (const s of [-1, 1]) g.add(at(box(0.06, h, 0.4, col, 0.02), s * (w / 2 - 0.03), h / 2, 0));
  for (let i = 0; i <= levels; i++) g.add(at(box(w, 0.05, 0.4, col, 0.02), 0, 0.03 + i * (h - 0.06) / levels, 0));
  return g;
}
export function bookshelf(w = 1.6, h = 2.2) {
  const g = shelf(w, h, '#6a4228', 4);
  const tex = T.bookSpinesTex();
  for (let i = 0; i < 4; i++) {
    const m = TM(tex, 0.8, '#ffffff', [w / 1.6, 1]);
    const p = plane(w - 0.14, (h - 0.06) / 4 - 0.06, m);
    p.position.set(0, 0.06 + (i + 0.45) * (h - 0.06) / 4, 0.0);
    g.add(p);
    const b = box(w - 0.14, (h - 0.06) / 4 - 0.1, 0.25, '#4a2c1a', 0.01); b.position.set(0, p.position.y - 0.01, -0.13); g.add(b);
  }
  return g;
}
export function cabinet(w = 0.9, h = 0.9, col = '#e9d8b8', drawers = 2) {
  const g = grp(at(box(w, h, 0.5, col, 0.04), 0, h / 2, 0));
  g.userData.drawers = [];
  for (let i = 0; i < drawers; i++) {
    const dg = grp(at(box(w - 0.1, h / drawers - 0.08, 0.06, new THREE.Color(col).offsetHSL(0, 0, -0.05).getStyle(), 0.02), 0, 0, 0), at(sph(0.03, '#d4a535', 1, 1, 1, 0.3), 0, 0, 0.05));
    dg.position.set(0, (i + 0.5) * h / drawers, 0.26);
    g.add(dg);
    g.userData.drawers.push(dg);
  }
  return g;
}
export function trashBin(col = '#5fa86a') {
  const g = grp(at(cyl(0.22, 0.18, 0.55, col), 0, 0.275, 0));
  const lid = grp(at(cyl(0.24, 0.24, 0.05, new THREE.Color(col).offsetHSL(0, 0, -0.08).getStyle()), 0, 0, 0), at(box(0.12, 0.04, 0.04, '#444', 0.015), 0, 0.04, 0));
  lid.position.y = 0.58;
  g.add(lid);
  g.userData.lid = lid;
  return g;
}
export function sofa(col = '#d9534f', w = 1.8) {
  const g = grp();
  g.add(at(box(w, 0.4, 0.8, col, 0.1), 0, 0.3, 0));
  g.add(at(box(w, 0.6, 0.22, col, 0.1), 0, 0.65, -0.32));
  for (const s of [-1, 1]) g.add(at(box(0.22, 0.55, 0.8, col, 0.1), s * (w / 2 - 0.08), 0.45, 0));
  const cushion = at(box(w * 0.42, 0.14, 0.6, new THREE.Color(col).offsetHSL(0, 0, 0.06).getStyle(), 0.06), -w * 0.21, 0.56, 0.04);
  const cushion2 = at(box(w * 0.42, 0.14, 0.6, new THREE.Color(col).offsetHSL(0, 0, 0.06).getStyle(), 0.06), w * 0.21, 0.56, 0.04);
  g.add(cushion, cushion2);
  g.userData.cushion = cushion;
  return g;
}
export function armchair(col = '#7a3a2a') {
  const g = grp(at(box(0.9, 0.45, 0.85, col, 0.12), 0, 0.3, 0), at(box(0.9, 0.75, 0.22, col, 0.1), 0, 0.7, -0.32));
  for (const s of [-1, 1]) g.add(at(box(0.2, 0.6, 0.85, col, 0.1), s * 0.38, 0.5, 0));
  const c = at(box(0.55, 0.14, 0.6, new THREE.Color(col).offsetHSL(0, 0, 0.05).getStyle(), 0.06), 0, 0.58, 0.05);
  g.add(c); g.userData.cushion = c;
  return g;
}
// flat overlays lying on a floor (rugs, carpets, towels, paths): pull them towards the camera in the
// depth test so they never z-fight with the floor, even on GPUs with a 16-bit depth buffer
export function floorOverlay(m) {
  const mats = Array.isArray(m.material) ? m.material : [m.material];
  for (const mt of mats) { mt.polygonOffset = true; mt.polygonOffsetFactor = -2; mt.polygonOffsetUnits = -2; }
  m.renderOrder = 1;
  return m;
}
export function rug(w, d, col = '#c0504d', col2 = '#f2d36b') {
  const tex = T.canvasTex('rug' + col + col2, 256, 256, (x, W, H) => {
    x.fillStyle = col; x.fillRect(0, 0, W, H);
    x.strokeStyle = col2; x.lineWidth = 10; x.strokeRect(14, 14, W - 28, H - 28);
    x.lineWidth = 4; x.strokeRect(32, 32, W - 64, H - 64);
    x.fillStyle = col2; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(W / 2, H / 2, 10 + i * 14, 0, Math.PI * 2); x.globalAlpha = 0.25; x.fill(); }
    x.globalAlpha = 1;
  }, { repeat: false });
  const p = plane(w, d, TM(tex, 0.95));
  p.rotation.x = -Math.PI / 2; p.position.y = 0.015;
  return floorOverlay(p);
}
export function lamp(col = '#ffd27a') {
  const g = grp(at(cyl(0.18, 0.2, 0.03, '#3a3a3a'), 0, 0.015, 0), at(cyl(0.025, 0.025, 1.5, '#3a3a3a', 8), 0, 0.75, 0));
  const shade = at(cyl(0.18, 0.28, 0.32, M(col, 0.6, 0, { emissive: new THREE.Color(col), emissiveIntensity: 0.35 })), 0, 1.55, 0);
  g.add(shade);
  return g;
}
export function plant(potCol = '#d9774a', leafCol = '#3f9a4a', s = 1) {
  const g = grp(at(cyl(0.2, 0.15, 0.35, potCol), 0, 0.175, 0), at(cyl(0.18, 0.18, 0.02, '#5a3a24'), 0, 0.34, 0));
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2;
    const leaf = sph(0.12, leafCol, 0.6, 1.4, 0.35);
    leaf.position.set(Math.cos(a) * 0.12, 0.55 + (i % 2) * 0.12, Math.sin(a) * 0.12);
    leaf.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
    g.add(leaf);
  }
  g.scale.setScalar(s);
  return g;
}
export function windowFrame(w = 1.2, h = 1.3, frame = '#ffffff', glow = '#cfefff') {
  const g = grp();
  const glass = plane(w, h, new THREE.MeshBasicMaterial({ color: glow }));
  g.add(glass);
  const t = 0.08;
  g.add(at(box(w + t * 2, t, 0.1, frame, 0.02), 0, h / 2 + t / 2, 0.02), at(box(w + t * 2, t, 0.12, frame, 0.02), 0, -h / 2 - t / 2, 0.04));
  g.add(at(box(t, h, 0.1, frame, 0.02), -w / 2 - t / 2, 0, 0.02), at(box(t, h, 0.1, frame, 0.02), w / 2 + t / 2, 0, 0.02));
  g.add(at(box(0.04, h, 0.06, frame, 0.01), 0, 0, 0.02), at(box(w, 0.04, 0.06, frame, 0.01), 0, 0, 0.02));
  return g;
}
export function door(col = '#8a5a32') {
  const g = grp(at(box(1.0, 2.1, 0.08, col, 0.03), 0, 1.05, 0));
  g.add(at(sph(0.045, '#e8c048', 1, 1, 1, 0.25), 0.38, 1.0, 0.07));
  for (const y of [0.55, 1.5]) g.add(at(box(0.7, 0.6, 0.02, new THREE.Color(col).offsetHSL(0, 0, -0.06).getStyle(), 0.01), 0, y, 0.05));
  return g;
}
export function frame(tex, w = 0.8, h = 0.6, col = '#d4a535') {
  const g = grp(at(box(w + 0.1, h + 0.1, 0.05, col, 0.02), 0, 0, 0));
  const p = plane(w, h, TM(tex, 0.6)); p.position.z = 0.03; g.add(p);
  return g;
}
export function crate(s = 0.6, col = '#b8874f') {
  const g = grp(at(box(s, s, s, col, 0.03), 0, s / 2, 0));
  for (const y of [0.1, s - 0.1]) g.add(at(box(s + 0.02, 0.08, s + 0.02, new THREE.Color(col).offsetHSL(0, 0, -0.1).getStyle(), 0.02), 0, y, 0));
  return g;
}
export function barrel(col = '#9a6a3a') {
  return grp(at(cyl(0.32, 0.32, 0.9, col), 0, 0.45, 0), rotX(at(torus(0.33, 0.02, '#555'), 0, 0.2, 0)), rotX(at(torus(0.33, 0.02, '#555'), 0, 0.7, 0)));
}
export function clock() {
  const g = grp(at(box(0.6, 2.0, 0.4, '#6a3a22', 0.05), 0, 1.0, 0));
  const face = at(cyl(0.22, 0.22, 0.03, '#fbf3df'), 0, 1.6, 0.21); face.rotation.x = Math.PI / 2; g.add(face);
  const h1 = at(box(0.02, 0.15, 0.01, '#222', 0.005), 0, 1.66, 0.235); g.add(h1);
  const h2 = at(box(0.02, 0.1, 0.01, '#222', 0.005), 0.04, 1.6, 0.235); h2.rotation.z = -1; g.add(h2);
  g.add(at(sph(0.08, '#e8c048', 1, 1, 0.3, 0.3), 0, 0.8, 0.2));
  return g;
}
export function fireplace() {
  const g = grp(at(box(1.8, 1.4, 0.6, '#c8664a', 0.04), 0, 0.7, 0));
  g.add(at(box(1.0, 0.8, 0.3, '#2a1a14', 0.02), 0, 0.42, 0.18));
  g.add(at(box(2.0, 0.12, 0.7, '#e9dcc8', 0.03), 0, 1.46, 0));
  const fire = grp();
  for (let i = 0; i < 4; i++) { const f = cone(0.12, 0.35, M('#ff9a2a', 0.5, 0, { emissive: new THREE.Color('#ff7a1a'), emissiveIntensity: 1.6 })); f.position.set((i - 1.5) * 0.15, 0.22, 0.25); fire.add(f); }
  g.add(fire);
  g.userData.fire = fire;
  return g;
}
export function pedestal(col = '#f2ede2') { return grp(at(box(0.55, 1.0, 0.55, col, 0.04), 0, 0.5, 0), at(box(0.65, 0.08, 0.65, col, 0.03), 0, 1.02, 0)); }
export function ropeBarrier(len = 2) {
  const g = grp();
  for (const s of [-1, 1]) g.add(at(cyl(0.04, 0.05, 0.9, '#d4a535', 12, 0.3), s * len / 2, 0.45, 0), at(cyl(0.15, 0.15, 0.04, '#d4a535', 16, 0.3), s * len / 2, 0.02, 0), at(sph(0.06, '#d4a535', 1, 1, 1, 0.3), s * len / 2, 0.93, 0));
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-len / 2, 0.86, 0), new THREE.Vector3(0, 0.55, 0), new THREE.Vector3(len / 2, 0.86, 0));
  g.add(mesh(new THREE.TubeGeometry(curve, 20, 0.025, 6), M('#b81d3a', 0.8)));
  return g;
}
export function dinoSkeleton() {
  const g = grp();
  const bone = '#f4ecd8';
  for (let i = 0; i < 9; i++) { const v = sph(0.1 - i * 0.004, bone, 1, 1, 1, 0.6); v.position.set(0, 1.6 + Math.sin(i * 0.4) * 0.2 - i * 0.05, -0.4 * i + 1.2); g.add(v); }
  for (let i = 0; i < 6; i++) { const r = torus(0.35 - i * 0.03, 0.025, bone, Math.PI); r.position.set(0, 1.45, 0.5 - i * 0.18); r.rotation.set(0, Math.PI / 2, Math.PI); g.add(r); }
  const skull = grp(at(sph(0.3, bone, 1.3, 0.9, 1, 0.6), 0, 0, 0), at(sph(0.08, '#2a2420', 1, 1, 1), 0.15, 0.08, 0.2), at(sph(0.08, '#2a2420', 1, 1, 1), -0.15, 0.08, 0.2));
  skull.position.set(0, 2.0, 1.6);
  g.add(skull);
  for (const s of [-1, 1]) { g.add(at(cyl(0.06, 0.05, 1.3, bone), s * 0.25, 0.65, 0)); g.add(at(sph(0.12, bone, 1.4, 0.5, 2), s * 0.25, 0.05, 0.15)); }
  g.add(at(box(1.6, 0.1, 3.2, '#5a4a3a', 0.03), 0, 0.05, -0.3));
  return g;
}
export function palmTree(h = 4) {
  const g = grp();
  let y = 0, x = 0;
  for (let i = 0; i < 8; i++) { const seg = cyl(0.16 - i * 0.008, 0.18 - i * 0.008, h / 8 + 0.02, '#a47a4e', 10); x += 0.06; y += h / 8; seg.position.set(x, y - h / 16, 0); seg.rotation.z = -0.12; g.add(seg); }
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2;
    const leaf = sph(0.5, '#3fae4f', 1.5, 0.12, 0.38);
    leaf.position.set(x + Math.cos(a) * 0.7, y - 0.15, Math.sin(a) * 0.7);
    leaf.rotation.set(0, -a, -0.35);
    g.add(leaf);
  }
  for (let i = 0; i < 3; i++) g.add(at(sph(0.11, '#7a5a2a'), x + Math.cos(i * 2) * 0.15, y - 0.25, Math.sin(i * 2) * 0.15));
  return g;
}
export function pineTree(h = 3.2, col = '#2f8a4e') {
  const g = grp(at(cyl(0.14, 0.18, h * 0.3, '#7a5032', 8), 0, h * 0.15, 0));
  for (let i = 0; i < 3; i++) {
    const c = cone(0.95 - i * 0.22, h * 0.42, M(new THREE.Color(col).offsetHSL(0, 0, i * 0.03).getStyle(), 0.85), 10);
    c.position.y = h * 0.38 + i * h * 0.22;
    g.add(c);
  }
  return g;
}
export function roundTree(h = 3, col = '#4fae4a', fruit = '#ff8a2a') {
  const g = grp(at(cyl(0.13, 0.18, h * 0.5, '#8a5a32', 8), 0, h * 0.25, 0));
  const crown = [[0, h * 0.68, 0, 0.9], [0.45, h * 0.6, 0.1, 0.6], [-0.4, h * 0.62, -0.15, 0.62], [0.05, h * 0.85, -0.1, 0.65]];
  for (const [x, y, z, r] of crown) g.add(at(sph(r, col, 1, 0.92, 1, 0.9), x, y, z));
  if (fruit) for (let i = 0; i < 5; i++) { const a = i * 1.3; g.add(at(sph(0.1, fruit, 1, 1, 1, 0.5), Math.cos(a) * 0.75, h * 0.6 + (i % 2) * 0.3, Math.sin(a) * 0.75)); }
  return g;
}
export function flowerPatch(seed = 1) {
  const g = grp();
  const cols = ['#ff6f91', '#ffd23f', '#ffffff', '#a78bfa', '#ff8a3d'];
  for (let i = 0; i < 6; i++) {
    const a = (seed * 7 + i) * 1.7, d = 0.15 + (i % 3) * 0.12;
    const f = grp();
    f.add(at(cyl(0.008, 0.008, 0.2, '#3f8a3a', 5), 0, 0.1, 0));
    const c = cols[(seed + i) % cols.length];
    for (let k = 0; k < 5; k++) { const p = sph(0.035, c, 1, 0.4, 0.7); p.position.set(Math.cos(k * 1.26) * 0.04, 0.21, Math.sin(k * 1.26) * 0.04); f.add(p); }
    f.add(at(sph(0.025, '#ffcf3a'), 0, 0.22, 0));
    f.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
    g.add(f);
  }
  return g;
}
export function rock(s = 0.5, col = '#9a9aa6') { const r = sph(s, col, 1.3, 0.7, 1, 0.95); r.position.y = s * 0.3; return grp(r); }
export function tent(col = '#ff8a3d') {
  const g = grp();
  const shape = new THREE.Shape(); shape.moveTo(-1, 0); shape.lineTo(0, 1.4); shape.lineTo(1, 0); shape.lineTo(-1, 0);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 2, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 });
  const m = mesh(geo, M(col, 0.9)); m.position.z = -1; g.add(m);
  const doorTri = new THREE.Shape(); doorTri.moveTo(-0.45, 0); doorTri.lineTo(0, 0.9); doorTri.lineTo(0.45, 0); doorTri.lineTo(-0.45, 0);
  const d = mesh(new THREE.ShapeGeometry(doorTri), M('#2a1a14', 0.9)); d.position.z = 1.06; g.add(d);
  return g;
}
export function campfire() {
  const g = grp();
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.add(at(sph(0.13, '#8a8a92', 1, 0.7, 1), Math.cos(a) * 0.45, 0.06, Math.sin(a) * 0.45)); }
  for (let i = 0; i < 3; i++) { const l = cyl(0.06, 0.06, 0.7, '#6a4228', 8); l.position.y = 0.12; l.rotation.set(Math.PI / 2, i * 1.05, 0.3); g.add(l); }
  const fire = grp();
  for (let i = 0; i < 4; i++) { const f = cone(0.14 - i * 0.02, 0.5 - i * 0.05, M('#ffb02a', 0.5, 0, { emissive: new THREE.Color(i % 2 ? '#ff5a1a' : '#ffb02a'), emissiveIntensity: 2 })); f.position.set(Math.cos(i * 1.6) * 0.06, 0.32, Math.sin(i * 1.6) * 0.06); fire.add(f); }
  g.add(fire); g.userData.fire = fire;
  return g;
}
export function log(len = 1.6) { const l = cyl(0.18, 0.18, len, '#7a4e2c', 12); l.rotation.z = Math.PI / 2; l.position.y = 0.18; return grp(l); }
export function umbrella(col = '#ff5f7a') {
  const g = grp(at(cyl(0.025, 0.025, 2.2, '#f2f2f2', 8), 0, 1.1, 0));
  const top = mesh(new THREE.ConeGeometry(1.2, 0.45, 12, 1, true), M(col, 0.8)); top.material.side = THREE.DoubleSide; top.position.y = 2.2; g.add(top);
  return g;
}
export function deckChair(col = '#4fb3e8') {
  const g = grp(at(box(0.6, 0.05, 1.3, col, 0.02), 0, 0.3, 0));
  const back = at(box(0.6, 0.05, 0.7, col, 0.02), 0, 0.55, -0.75); back.rotation.x = 0.9; g.add(back);
  for (const s of [-1, 1]) g.add(at(box(0.04, 0.3, 0.04, '#e8e0d0', 0.01), s * 0.28, 0.15, 0.5), at(box(0.04, 0.3, 0.04, '#e8e0d0', 0.01), s * 0.28, 0.15, -0.5));
  return g;
}
export function surfboard(col = '#ffcf3a') { const s = sph(0.5, col, 0.55, 2.4, 0.08); s.position.y = 1.1; s.rotation.x = -0.2; return grp(s); }
export function sandcastle() {
  return grp(at(cyl(0.5, 0.6, 0.4, '#f0d9a0'), 0, 0.2, 0), at(cyl(0.2, 0.22, 0.5, '#f0d9a0', 10), 0.35, 0.5, 0), at(cyl(0.2, 0.22, 0.5, '#f0d9a0', 10), -0.35, 0.5, 0), at(cone(0.24, 0.3, '#e8cf90', 10), 0.35, 0.9, 0), at(cone(0.24, 0.3, '#e8cf90', 10), -0.35, 0.9, 0));
}
export function displayCase(w = 1.6) {
  const g = grp(at(box(w, 0.9, 0.7, '#f2e6cf', 0.05), 0, 0.45, 0));
  const glass = mesh(G('dcglass' + w, () => new THREE.BoxGeometry(w - 0.06, 0.45, 0.6)), new THREE.MeshPhysicalMaterial({ color: '#dff4ff', transparent: true, opacity: 0.25, roughness: 0.05 }));
  glass.position.y = 1.13; g.add(glass);
  const cakeCols = ['#ff9fc0', '#fff0c0', '#8a5a3a', '#c4f0c0', '#ffd27a'];
  for (let i = 0; i < 4; i++) {
    const c = cakeCols[i % cakeCols.length];
    const cake = grp(at(cyl(0.13, 0.13, 0.14, c), 0, 0.07, 0), at(cyl(0.135, 0.135, 0.03, '#ffffff'), 0, 0.15, 0), at(sph(0.035, '#e8203a'), 0, 0.19, 0));
    cake.position.set(-w / 2 + 0.25 + i * (w - 0.5) / 3, 0.92, 0);
    g.add(cake);
  }
  return g;
}
export function oven() {
  const g = grp(at(box(1.0, 1.0, 0.8, '#d8dde2', 0.06), 0, 0.5, 0));
  g.add(at(box(0.7, 0.45, 0.04, '#2a2a30', 0.03), 0, 0.45, 0.4));
  g.add(at(box(0.5, 0.04, 0.06, '#9aa0a8', 0.02), 0, 0.73, 0.43));
  for (let i = 0; i < 4; i++) g.add(rotX(at(cyl(0.04, 0.04, 0.04, '#333', 10), -0.3 + i * 0.2, 0.88, 0.42)));
  return g;
}
export function flourSack() { const g = grp(at(sph(0.3, '#f4ecd8', 1, 1.2, 0.85, 0.95), 0, 0.33, 0), at(cyl(0.08, 0.14, 0.12, '#f4ecd8'), 0, 0.72, 0)); return g; }
export function iceTubs(w = 2) {
  const g = grp(at(box(w, 0.95, 0.8, '#bfe8ff', 0.05), 0, 0.475, 0));
  const glass = mesh(G('icg' + w, () => new THREE.BoxGeometry(w - 0.1, 0.35, 0.6)), new THREE.MeshPhysicalMaterial({ color: '#e8f8ff', transparent: true, opacity: 0.3, roughness: 0.05 }));
  glass.position.y = 1.12; g.add(glass);
  const cols = ['#ffb6c9', '#fff2c4', '#7a4a2a', '#b8f0c8', '#c9b8ff', '#ffd27a'];
  for (let i = 0; i < 6; i++) { g.add(at(box(0.26, 0.12, 0.35, '#e8e8ee', 0.02), -w / 2 + 0.25 + i * (w - 0.5) / 5, 0.98, 0)); g.add(at(sph(0.12, cols[i], 1, 0.6, 1.3, 0.6), -w / 2 + 0.25 + i * (w - 0.5) / 5, 1.05, 0)); }
  return g;
}
export function jukebox() {
  const g = grp(at(box(0.8, 1.3, 0.55, '#c0392b', 0.1), 0, 0.65, 0));
  const top = at(cyl(0.4, 0.4, 0.55, M('#ffcf3a', 0.4, 0, { emissive: new THREE.Color('#ff9a2a'), emissiveIntensity: 0.4 }), 24), 0, 1.3, 0); top.rotation.x = Math.PI / 2; g.add(top);
  g.add(at(box(0.6, 0.5, 0.04, M('#8fe8ff', 0.2, 0, { emissive: new THREE.Color('#4fc3e8'), emissiveIntensity: 0.5 }), 0.02), 0, 0.85, 0.28));
  return g;
}

// ---------------------------------------------------------------- weapons (evidence)
export const WEAPONS = {
  pan: { name: 'Frying Pan', wound: 'flat, round bonk', kind: 'blunt-flat' },
  rollingpin: { name: 'Rolling Pin', wound: 'long, rolled bruise', kind: 'blunt-long' },
  trophy: { name: 'Golden Trophy', wound: 'star-shaped bump', kind: 'blunt-star' },
  golfclub: { name: 'Golf Club', wound: 'small round dent', kind: 'blunt-small' },
  bowling: { name: 'Bowling Ball', wound: 'big round bump', kind: 'blunt-round' },
  candlestick: { name: 'Candlestick', wound: 'long, rolled bruise', kind: 'blunt-long' },
  gnome: { name: 'Garden Gnome', wound: 'pointy-hat-shaped bump', kind: 'blunt-pointy' },
  fish: { name: 'Frozen Fish', wound: 'cold, slappy welt', kind: 'slap' },
  teapot: { name: 'Teapot', wound: 'big round bump', kind: 'blunt-round' },
  guitar: { name: 'Ukulele', wound: 'string-patterned welt', kind: 'strings' },
  anchor: { name: 'Tiny Anchor', wound: 'pointy-hat-shaped bump', kind: 'blunt-pointy' },
  chicken: { name: 'Rubber Chicken', wound: 'squeaky, slappy welt', kind: 'slap' },
};
export function weaponMesh(id) {
  const g = grp();
  switch (id) {
    case 'pan': g.add(at(cyl(0.2, 0.17, 0.06, '#2a2a30', 24, 0.35), 0, 0.03, 0), at(box(0.32, 0.04, 0.05, '#5a3a24', 0.02), 0.34, 0.05, 0)); break;
    case 'rollingpin': { const c = cyl(0.06, 0.06, 0.4, '#e8c090', 16); c.rotation.z = Math.PI / 2; c.position.y = 0.06; g.add(c); for (const s of [-1, 1]) { const h = cyl(0.025, 0.025, 0.12, '#c89a60', 8); h.rotation.z = Math.PI / 2; h.position.set(s * 0.26, 0.06, 0); g.add(h); } break; }
    case 'trophy': g.add(at(box(0.2, 0.08, 0.2, '#5a3a24', 0.02), 0, 0.04, 0), at(cyl(0.03, 0.05, 0.15, '#f0c548', 12, 0.25), 0, 0.15, 0), at(cyl(0.12, 0.05, 0.16, M('#f0c548', 0.2, 1), 16), 0, 0.3, 0)); break;
    case 'golfclub': { const s = cyl(0.012, 0.012, 0.9, '#c8c8d0', 8, 0.3); s.rotation.z = Math.PI / 2 - 0.05; s.position.y = 0.03; g.add(s); g.add(at(box(0.08, 0.05, 0.12, '#d8d8e0', 0.02, 0.3), 0.46, 0.03, 0.03)); break; }
    case 'bowling': g.add(at(sph(0.16, '#3a2a8a', 1, 1, 1, 0.15), 0, 0.16, 0)); for (let i = 0; i < 3; i++) g.add(at(sph(0.02, '#111'), Math.cos(i) * 0.05, 0.3, Math.sin(i) * 0.05)); break;
    case 'candlestick': { const c = grp(at(cyl(0.08, 0.1, 0.03, M('#f0c548', 0.25, 1)), 0, 0.015, 0), at(cyl(0.02, 0.03, 0.35, M('#f0c548', 0.25, 1)), 0, 0.2, 0), at(cyl(0.035, 0.035, 0.12, '#fffaf0'), 0, 0.42, 0)); c.rotation.z = Math.PI / 2; c.position.y = 0.08; g.add(c); break; }
    case 'gnome': g.add(at(cyl(0.1, 0.12, 0.18, '#3a6ad8'), 0, 0.09, 0), at(sph(0.08, '#f2c8a0'), 0, 0.24, 0), at(cone(0.1, 0.22, '#d62828'), 0, 0.38, 0), at(sph(0.07, '#ffffff', 1, 1.2, 0.8), 0, 0.18, 0.06)); break;
    case 'fish': { const f = sph(0.12, M('#9ad0f0', 0.2, 0.2), 2.2, 0.8, 0.6); f.position.y = 0.08; g.add(f); const t = cone(0.1, 0.14, '#9ad0f0', 4); t.rotation.z = Math.PI / 2; t.position.set(-0.3, 0.08, 0); g.add(t); break; }
    case 'teapot': g.add(at(sph(0.14, '#f2f2f2', 1.1, 0.9, 1, 0.3), 0, 0.13, 0), at(cyl(0.05, 0.06, 0.04, '#f2f2f2'), 0, 0.27, 0)); { const sp = cyl(0.02, 0.035, 0.16, '#f2f2f2', 8); sp.position.set(0.17, 0.16, 0); sp.rotation.z = -0.9; g.add(sp); const h = torus(0.07, 0.015, '#f2f2f2'); h.position.set(-0.16, 0.15, 0); g.add(h); } break;
    case 'guitar': { const b = sph(0.14, '#d8873a', 1, 0.35, 1.2); b.position.y = 0.06; g.add(b); const n = box(0.06, 0.03, 0.4, '#6a4228', 0.01); n.position.set(0, 0.07, -0.32); g.add(n); g.add(at(cyl(0.04, 0.04, 0.02, '#2a1a10'), 0, 0.1, 0.02)); break; }
    case 'anchor': g.add(at(cyl(0.025, 0.025, 0.4, '#5a6270', 8, 0.4), 0, 0.2, 0)); { const a = torus(0.13, 0.025, M('#5a6270', 0.4, 0.6), Math.PI); a.rotation.z = Math.PI; a.position.y = 0.1; g.add(a); g.add(at(torus(0.05, 0.015, '#5a6270'), 0, 0.43, 0)); } g.rotation.z = Math.PI / 2; g.position.y = 0.05; break;
    case 'chicken': { const b = sph(0.1, '#ffe14a', 1.6, 0.6, 0.7, 0.5); b.position.y = 0.07; g.add(b); g.add(at(sph(0.06, '#ffe14a', 1, 1, 1, 0.5), 0.18, 0.12, 0), rotZ(at(cone(0.02, 0.05, '#ff8a2a', 6), 0.24, 0.12, 0), -Math.PI / 2), at(sph(0.02, '#e83a3a'), 0.18, 0.18, 0)); break; }
  }
  return g;
}

// small evidence bits
export function hairTuft(col) {
  const g = grp();
  for (let i = 0; i < 6; i++) { const c = cyl(0.004, 0.002, 0.09, col, 4); c.rotation.set(Math.PI / 2 + (i - 3) * 0.12, (i - 3) * 0.3, 0); c.position.set(0, 0.008, (i - 3) * 0.006); g.add(c); }
  return g;
}
export function featherMesh(col) { const f = sph(0.05, col, 0.35, 0.08, 1.2); f.position.y = 0.01; return grp(f, rotX(at(cyl(0.003, 0.003, 0.12, '#f2f2f2', 4), 0, 0.012, 0))); }
export function threadMesh(col) {
  const pts = []; for (let i = 0; i < 8; i++) pts.push(new THREE.Vector3(i * 0.015, Math.sin(i * 1.3) * 0.01, Math.cos(i * 1.7) * 0.01));
  return grp(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.003, 4), M(col, 0.9)));
}
export function crumbs(col = '#d8a060') {
  const g = grp();
  for (let i = 0; i < 10; i++) g.add(at(box(0.02, 0.012, 0.018, col, 0.004), Math.cos(i * 2.3) * 0.08 * Math.random(), 0.006, Math.sin(i * 1.7) * 0.08 * Math.random()));
  const wrapper = box(0.12, 0.006, 0.08, '#ff6fa8', 0.002); wrapper.position.set(0.04, 0.004, 0.03); wrapper.rotation.y = 0.6; g.add(wrapper);
  return g;
}
export function paperMesh(tex, w = 0.21, h = 0.27) {
  const p = plane(w, h, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide }));
  p.rotation.x = -Math.PI / 2; p.position.y = 0.006; p.castShadow = false;
  return grp(p);
}
