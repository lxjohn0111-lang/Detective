// Six hand-laid crime-scene locations on Crooked Cove island.
import * as THREE from 'three';
import * as T from './textures.js';
import * as P from './props.js';
import * as ENV from './env.js';

const { at, grp, box, cyl, sph, cone, torus, M, TM, rotX, rotZ } = P;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const LOCATIONS = [
  { id: 'bakery', name: 'Sweet Crumbs Bakery', short: 'the bakery', icon: '🥐' },
  { id: 'icecream', name: 'Brrr-ista Scoops', short: 'the ice cream parlor', icon: '🍦' },
  { id: 'museum', name: 'Cove Museum of Shiny Things', short: 'the museum', icon: '🏛️' },
  { id: 'library', name: 'Hush-Hush Library', short: 'the library', icon: '📚' },
  { id: 'beach', name: 'Sunny Shell Beach', short: 'the beach', icon: '🏖️' },
  { id: 'camp', name: 'Pinecone Campground', short: 'the campground', icon: '🏕️' },
];

// ------------------------------------------------------------------ helpers
function newLoc(id) {
  const info = LOCATIONS.find((l) => l.id === id);
  return {
    ...info, group: new THREE.Group(), colliders: [], floorSpots: [], surfaces: [], searchables: [],
    updaters: [], lights: [], outdoor: false, bounds: null,
    spawn: { x: 0, z: 3.5, yaw: 0 }, victim: { x: 0, z: 0, ry: 0 }, exit: { x: 0, z: -4 },
  };
}
function col(L, x, z, hx, hz) { L.colliders.push({ x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz }); }
// place object; collider half-extents given in object space and rotated by ry (multiples of 90deg)
function put(L, obj, x, z, ry = 0, hx = 0, hz = 0, y = 0) {
  obj.position.set(x, y, z); obj.rotation.y = ry;
  L.group.add(obj);
  if (hx > 0) {
    const q = Math.round(ry / (Math.PI / 2)) & 1;
    col(L, x, z, q ? hz : hx, q ? hx : hz);
  }
  return obj;
}
function surface(L, x, y, z, r = 0.25) { L.surfaces.push({ p: V(x, y, z), r }); }
function searchable(L, obj, kind, name, itemLocal, openFn) {
  const s = { obj, kind, name, itemLocal, open: openFn, opened: false, contents: null, t: 0 };
  obj.userData.searchable = s;
  obj.traverse((o) => { if (o.isMesh) o.userData.searchable = s; });
  L.searchables.push(s);
  return s;
}
export function searchItemWorld(s) { s.obj.updateMatrixWorld(true); return s.itemLocal.clone().applyMatrix4(s.obj.matrixWorld); }

function lightsIndoor(L, o = {}) {
  const hemi = new THREE.HemisphereLight(o.sky || '#fff6e6', o.ground || '#b99a7a', o.hemi ?? 1.15);
  const amb = new THREE.AmbientLight('#ffffff', o.amb ?? 0.25);
  const sun = new THREE.DirectionalLight(o.sun || '#fff0d6', o.sunI ?? 2.0);
  sun.position.set(o.sx ?? 5, 9, o.sz ?? 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025;
  L.group.add(hemi, amb, sun, sun.target);
  L.lights.push(hemi, amb, sun);
  L.baseLights = [hemi, amb, sun].map((l) => [l, l.intensity]);
  for (const p of o.points || []) {
    const pl = new THREE.PointLight(p.col || '#ffd9a0', p.i ?? 3, p.d ?? 7, 1.6);
    pl.position.set(p.x, p.y, p.z);
    L.group.add(pl); L.lights.push(pl); L.baseLights.push([pl, pl.intensity]);
  }
}
function lightsOutdoor(L, o = {}) {
  const r = ENV.outdoorLights(L.group, o);
  L.baseLights = [[r.hemi, r.hemi.intensity], [r.sun, r.sun.intensity]];
  for (const p of o.points || []) {
    const pl = new THREE.PointLight(p.col || '#ffb060', p.i ?? 4, p.d ?? 8, 1.6);
    pl.position.set(p.x, p.y, p.z);
    L.group.add(pl); L.baseLights.push([pl, pl.intensity]);
  }
}

// Room shell: floor, 4 walls with wainscot + trims, ceiling with lamps, windows, door, sign.
function room(L, o) {
  const { w, d } = o, h = o.h || 3.2;
  L.bounds = { x0: -w / 2 + 0.3, x1: w / 2 - 0.3, z0: -d / 2 + 0.3, z1: d / 2 - 0.3 };
  const floor = P.plane(w, d, TM(o.floor, o.floorRough ?? 0.6, '#ffffff', o.floorRep || [w / 2, d / 2]));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  L.group.add(floor);
  L.floor = floor;
  const wallMat = TM(o.wall, 0.9, '#ffffff', [w / 2, 1]);
  const wallMatD = TM(o.wall, 0.9, '#ffffff', [d / 2, 1]);
  const wains = M(o.wainscot || '#a8703f', 0.6);
  const trim = M(o.trim || '#ffffff', 0.5);
  const mk = (len, mat, x, z, ry) => {
    const g = grp();
    const wall = P.plane(len, h, mat); wall.position.y = h / 2; wall.receiveShadow = true; g.add(wall);
    const wh = o.wainH ?? 1.0;
    if (wh > 0) {
      g.add(at(box(len, wh, 0.06, wains, 0.01), 0, wh / 2, 0.03));
      g.add(at(box(len, 0.06, 0.1, trim, 0.02), 0, wh, 0.05));
    }
    g.add(at(box(len, 0.12, 0.08, trim, 0.02), 0, 0.06, 0.06));
    g.add(at(box(len, 0.14, 0.12, trim, 0.03), 0, h - 0.07, 0.06));
    g.position.set(x, 0, z); g.rotation.y = ry;
    L.group.add(g);
    return g;
  };
  mk(w, wallMat, 0, -d / 2, 0);
  mk(w, wallMat, 0, d / 2, Math.PI);
  mk(d, wallMatD, -w / 2, 0, Math.PI / 2);
  mk(d, wallMatD, w / 2, 0, -Math.PI / 2);
  // ceiling
  const ceil = P.plane(w, d, TM(o.ceil || T.woodTex('#e8d6b8', 'ceilwood', 48), 0.9, '#ffffff', [w / 3, d / 3]));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = h; L.group.add(ceil);
  for (const [x, z] of o.ceilLamps || [[0, 0]]) {
    const lampM = M('#fff3c8', 0.4, 0, { emissive: new THREE.Color('#ffe7a0'), emissiveIntensity: 1.2 });
    L.group.add(at(cyl(0.012, 0.012, 0.5, '#444', 6), x, h - 0.25, z));
    const shade = at(cone(0.32, 0.22, o.shadeCol || '#3f6e5a', 20), x, h - 0.55, z);
    L.group.add(shade);
    L.group.add(at(sph(0.11, lampM), x, h - 0.66, z));
  }
  // windows (as glowing panes on walls)
  for (const win of o.windows || []) {
    const wf = P.windowFrame(win.w || 1.3, win.h || 1.4, o.trim || '#ffffff', win.glow || '#d6f1ff');
    const [x, z, ry] = wallPos(win.wall, win.x, w, d);
    wf.position.set(x, win.y || 1.8, z); wf.rotation.y = ry;
    // offset inward a bit
    wf.translateZ(0.04);
    L.group.add(wf);
    // curtains
    if (win.curtain) for (const s of [-1, 1]) { const c = box(0.3, (win.h || 1.4) + 0.3, 0.06, win.curtain, 0.03); c.position.set(s * ((win.w || 1.3) / 2 + 0.18), 0, 0.08); wf.add(c); }
  }
  for (const dr of o.doors || []) {
    const door = P.door(dr.col || '#8a5a32');
    const [x, z, ry] = wallPos(dr.wall, dr.x, w, d);
    door.position.set(x, 0, z); door.rotation.y = ry; door.translateZ(0.04);
    L.group.add(door);
    if (dr.exit) L.exit = { x: x + (ry === 0 ? 0 : Math.sin(ry) * 0.6), z: z + Math.cos(ry) * 0.6 };
    if (dr.sign) { const s = P.plane(0.9, 0.22, TM(T.signTex(dr.sign, { bg: '#2f7a55', fg: '#ffffff', size: 54, border: '#ffffff' }), 0.6)); s.position.set(0, 2.35, 0.06); door.add(s); }
  }
  if (o.sign) {
    const tex = T.signTex(o.sign.text, o.sign.opts || {});
    const s = P.plane(o.sign.w || 3.2, o.sign.h || 0.8, TM(tex, 0.5));
    const [x, z, ry] = wallPos(o.sign.wall || 'n', o.sign.x || 0, w, d);
    s.position.set(x, o.sign.y || 2.6, z); s.rotation.y = ry; s.translateZ(0.06);
    L.group.add(s);
  }
}
function wallPos(wall, t, w, d) {
  if (wall === 'n') return [t, -d / 2, 0];
  if (wall === 's') return [t, d / 2, Math.PI];
  if (wall === 'w') return [-w / 2, t, Math.PI / 2];
  return [w / 2, t, -Math.PI / 2];
}
function onWall(L, obj, wall, t, y, w, d) {
  const [x, z, ry] = wallPos(wall, t, w, d);
  obj.position.set(x, y, z); obj.rotation.y = ry; obj.translateZ(0.05);
  L.group.add(obj);
  return obj;
}

// ------------------------------------------------------------------ extra props
function breadShelf(w = 1.6) {
  const g = P.shelf(w, 1.8, '#a0683a', 3);
  const cols = ['#d89a52', '#c98a40', '#e8b878', '#b8783a'];
  for (let lv = 0; lv < 3; lv++) for (let i = 0; i < 4; i++) {
    const c = cols[(i + lv) % 4];
    const x = -w / 2 + 0.25 + i * (w - 0.5) / 3, y = 0.08 + lv * 0.58;
    if ((i + lv) % 3 === 0) g.add(at(sph(0.13, c, 1.4, 0.75, 1, 0.8), x, y + 0.09, 0));
    else if ((i + lv) % 3 === 1) { const b = cyl(0.07, 0.07, 0.42, c, 12, 0.8); b.rotation.z = Math.PI / 2; b.position.set(x, y + 0.08, 0); g.add(b); }
    else g.add(at(cyl(0.12, 0.13, 0.12, c, 16, 0.8), x, y + 0.06, 0), at(sph(0.06, '#ff6f8f'), x, y + 0.14, 0));
  }
  return g;
}
function chalkboard(lines, w = 1.4, h = 1.0) {
  const tex = T.canvasTex('chalk' + lines.join(), 256, 192, (x, W, H) => {
    x.fillStyle = '#2f4a3a'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#f4f4e8'; x.font = 'bold 22px Georgia'; x.textAlign = 'center';
    lines.forEach((l, i) => x.fillText(l, W / 2, 34 + i * 30));
  }, { repeat: false });
  return P.frame(tex, w, h, '#8a5a32');
}
function pivotOven() {
  const g = grp(at(box(1.0, 1.0, 0.8, '#d8dde2', 0.06), 0, 0.5, 0));
  const door = grp(at(box(0.7, 0.45, 0.04, '#2a2a30', 0.03), 0, 0.225, 0), at(box(0.5, 0.04, 0.06, '#9aa0a8', 0.02), 0, 0.38, 0.03));
  door.position.set(0, 0.225, 0.42);
  const glow = at(box(0.6, 0.3, 0.02, M('#ff9a3a', 0.5, 0, { emissive: new THREE.Color('#ff7a1a'), emissiveIntensity: 0.6 }), 0.01), 0, 0.45, 0.39);
  g.add(door, glow);
  for (let i = 0; i < 4; i++) g.add(rotX(at(cyl(0.04, 0.04, 0.04, '#333', 10), -0.3 + i * 0.2, 0.88, 0.42)));
  return { g, door };
}
function lidCrate(s = 0.6, col = '#b8874f') {
  const dk = new THREE.Color(col).offsetHSL(0, 0, -0.1).getStyle();
  const g = grp(at(box(s, s - 0.08, s, col, 0.03), 0, (s - 0.08) / 2, 0), at(box(s + 0.02, 0.07, s + 0.02, dk, 0.02), 0, 0.1, 0));
  const lid = grp(at(box(s + 0.04, 0.08, s + 0.04, dk, 0.02), 0, 0.04, 0));
  lid.position.y = s - 0.08;
  g.add(lid);
  for (const sx of [-1, 1]) g.add(at(box(0.06, s - 0.1, 0.02, dk, 0.01), sx * s * 0.3, (s - 0.08) / 2, s / 2 + 0.005));
  return { g, lid };
}
function freezer() {
  const g = grp(at(box(1.3, 0.8, 0.7, '#e8f6ff', 0.06), 0, 0.4, 0));
  const lid = grp(at(box(1.32, 0.08, 0.72, '#bfe8ff', 0.04), 0, 0.04, 0.36));
  lid.position.set(0, 0.8, -0.36);
  g.add(lid);
  g.add(at(box(0.5, 0.12, 0.02, TM(T.signTex('FROSTY', { bg: '#4fb3e8', fg: '#fff', size: 60, border: '#fff' }), 0.5), 0.01), 0, 0.55, 0.36));
  return { g, lid };
}
function coneSign() {
  return grp(at(cone(0.3, 0.9, '#e8b878', 16), 0, 2.2, 0), at(sph(0.32, '#ffb6c9', 1, 0.9, 1, 0.6), 0, 2.75, 0), at(sph(0.28, '#b8f0c8', 1, 0.9, 1, 0.6), 0, 3.0, 0), at(sph(0.05, '#e8203a'), 0, 3.3, 0));
}
function gemPedestal(col) {
  const g = P.pedestal();
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.05, metalness: 0.1, transmission: 0.0, clearcoat: 1, emissive: new THREE.Color(col), emissiveIntensity: 0.25 }));
  gem.position.y = 1.32; gem.castShadow = true;
  g.add(gem);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.5), new THREE.MeshPhysicalMaterial({ color: '#e8f8ff', transparent: true, opacity: 0.18, roughness: 0.02 }));
  glass.position.y = 1.34; g.add(glass);
  g.userData.spin = gem;
  return g;
}
function vase(col = '#4f7ad8') {
  return grp(at(sph(0.2, col, 1, 1.2, 1, 0.3), 0, 0.24, 0), at(cyl(0.08, 0.12, 0.2, col, 16, 0.3), 0, 0.5, 0), at(torus(0.09, 0.02, col), 0, 0.6, 0));
}
function globe() {
  const g = grp(at(cyl(0.18, 0.22, 0.05, '#6a4228'), 0, 0.025, 0), at(cyl(0.025, 0.025, 0.6, '#6a4228', 8), 0, 0.3, 0));
  const s = sph(0.25, M('#4fa8d8', 0.4)); s.position.y = 0.85; g.add(s);
  for (let i = 0; i < 5; i++) { const c = sph(0.09, '#6cc04a', 1.4, 0.6, 1); c.position.set(Math.cos(i * 1.3) * 0.18, 0.85 + Math.sin(i * 2.1) * 0.12, Math.sin(i * 1.3) * 0.18); c.lookAt(0, 0.85, 0); g.add(c); }
  g.add(rotZ(at(torus(0.28, 0.012, '#d4a535', Math.PI), 0, 0.85, 0), Math.PI / 2 + 0.3));
  return g;
}
function readingTable() {
  const g = P.table(1.6, 0.9, 0.78, '#6a4228');
  // banker's lamp
  const lm = M('#3f9a6a', 0.3, 0, { emissive: new THREE.Color('#7fe0a0'), emissiveIntensity: 0.25 });
  g.add(at(cyl(0.08, 0.1, 0.03, '#d4a535'), 0.5, 0.8, -0.2), at(cyl(0.012, 0.012, 0.25, '#d4a535', 8), 0.5, 0.92, -0.2));
  const sh = cyl(0.06, 0.06, 0.28, lm, 16, 0.3); sh.rotation.z = Math.PI / 2; sh.position.set(0.5, 1.06, -0.18); g.add(sh);
  // books
  g.add(at(box(0.3, 0.06, 0.22, '#c0392b', 0.01), -0.3, 0.81, 0.1, 0.3), at(box(0.28, 0.05, 0.2, '#2f6a9a', 0.01), -0.32, 0.865, 0.1, 0.1));
  return g;
}
function cooler(col = '#3f8ad8') {
  const g = grp(at(box(0.8, 0.5, 0.5, col, 0.06), 0, 0.25, 0));
  const lid = grp(at(box(0.82, 0.1, 0.52, '#f4f4f4', 0.04), 0, 0.05, 0.26));
  lid.position.set(0, 0.5, -0.26);
  g.add(lid);
  g.add(at(box(0.5, 0.05, 0.05, '#f4f4f4', 0.02), 0, 0.68, 0));
  return { g, lid };
}
function towel(c1, c2) {
  const tex = T.canvasTex('towel' + c1 + c2, 64, 128, (x, W, H) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? c1 : c2; x.fillRect(0, i * H / 8, W, H / 8); } }, { repeat: false });
  const p = P.plane(0.8, 1.6, TM(tex, 0.95)); p.rotation.x = -Math.PI / 2; p.position.y = 0.012;
  return grp(P.floorOverlay(p));
}
function picnicTable() {
  const g = grp(at(box(1.8, 0.07, 0.8, '#a8703f', 0.02), 0, 0.75, 0));
  for (const s of [-1, 1]) {
    g.add(at(box(1.8, 0.06, 0.3, '#a8703f', 0.02), 0, 0.45, s * 0.65));
    g.add(at(box(0.08, 0.75, 1.5, '#8a5a32', 0.02), s * 0.7, 0.37, 0));
  }
  g.add(at(box(0.7, 0.01, 0.7, TM(T.canvasTex('gingham', 64, 64, (x, W, H) => { x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(226,59,59,0.6)'; for (let i = 0; i < 8; i += 2) { x.fillRect(i * 8, 0, 8, H); x.fillRect(0, i * 8, W, 8); } }), 0.9, '#ffffff', [3, 3]), 0.001), 0, 0.79, 0));
  return g;
}
function lantern() {
  const lm = M('#ffd27a', 0.3, 0, { emissive: new THREE.Color('#ffb347'), emissiveIntensity: 1.4 });
  return grp(at(cyl(0.08, 0.1, 0.04, '#333'), 0, 0.02, 0), at(cyl(0.07, 0.07, 0.18, lm, 12), 0, 0.13, 0), at(cone(0.1, 0.08, '#333', 12), 0, 0.26, 0), at(torus(0.04, 0.008, '#333'), 0, 0.32, 0));
}
function firewood() {
  const g = grp();
  for (let i = 0; i < 6; i++) { const l = cyl(0.08, 0.08, 0.7, '#8a5a32', 10); l.rotation.z = Math.PI / 2; l.position.set(0, 0.08 + Math.floor(i / 3) * 0.15, (i % 3 - 1) * 0.17 + (i >= 3 ? 0.08 : 0)); g.add(l); }
  return g;
}
function canoe() {
  const s = sph(0.5, '#e8603a', 3.2, 0.5, 0.75, 0.6);
  const inner = sph(0.47, '#a8703f', 3.1, 0.45, 0.7);
  s.position.y = 0.2; inner.position.y = 0.26;
  return grp(s, inner);
}
function shack() {
  const g = grp(at(box(2.6, 1.0, 0.9, '#f2c84b', 0.05), 0, 0.5, 0), at(box(2.8, 0.08, 1.0, '#ffffff', 0.03), 0, 1.04, 0));
  for (const s of [-1, 1]) g.add(at(cyl(0.05, 0.05, 2.4, '#ffffff', 8), s * 1.25, 1.2, -0.35));
  const roof = box(3.0, 0.12, 1.4, '#ff6f8f', 0.05); roof.position.set(0, 2.45, -0.15); roof.rotation.x = 0.15; g.add(roof);
  const s = P.plane(1.8, 0.4, TM(T.signTex('SMOOTHIES', { bg: '#ff6f8f', fg: '#fff', size: 64, border: '#fff' }), 0.5)); s.position.set(0, 2.15, 0.12); g.add(s);
  for (let i = 0; i < 4; i++) g.add(at(cyl(0.06, 0.05, 0.16, ['#ff9f43', '#ff6f8f', '#6cc04a', '#a070ff'][i], 12), -0.9 + i * 0.6, 1.16, 0.2));
  return g;
}

// ------------------------------------------------------------------ builders
const BUILDERS = {
  bakery() {
    const L = newLoc('bakery');
    const w = 11, d = 9;
    room(L, {
      w, d, floor: T.tileTex('#fbeee4', '#f4a6b8', 'bakeryfloor', 8), floorRep: [w / 2.2, d / 2.2],
      wall: T.wallpaperTex('#fff3df', '#ffd9c6', 'stripes', 'bakerywall'), wainscot: '#e98aa0', trim: '#ffffff',
      ceilLamps: [[-2.5, -1], [2.5, -1], [0, 2]], shadeCol: '#e98aa0',
      windows: [{ wall: 's', x: -3, curtain: '#ff8fb0' }, { wall: 's', x: 3, curtain: '#ff8fb0' }, { wall: 'e', x: 0, curtain: '#ff8fb0' }],
      doors: [{ wall: 'w', x: -2.5, exit: true, sign: 'BACK DOOR' }],
      sign: { text: 'Sweet Crumbs Bakery', wall: 'n', x: 0, y: 2.65, opts: { bg: '#e98aa0', fg: '#fffbe8', size: 58, border: '#fffbe8', font: 'Georgia' } },
    });
    lightsIndoor(L, { sx: 4, sz: 6, points: [{ x: -2.5, y: 2.4, z: -1 }, { x: 2.5, y: 2.4, z: -1 }, { x: 0, y: 2.4, z: 2.2, col: '#ffe0c0' }] });
    // back counter + display case
    put(L, P.counter(3.2, '#ffe8d6', '#c98a5a'), -0.6, -2.4, 0, 1.65, 0.4);
    put(L, P.displayCase(1.6), 1.9, -2.4, 0, 0.8, 0.35);
    surface(L, -1.5, 1.04, -2.4); surface(L, 0.3, 1.04, -2.4);
    // cash register
    L.group.add(at(box(0.4, 0.25, 0.35, '#e98aa0', 0.04), -1.6, 1.16, -2.4), at(box(0.3, 0.12, 0.05, '#2a2a30', 0.01), -1.6, 1.35, -2.5));
    // ovens on back wall
    const o1 = pivotOven(); put(L, o1.g, -3.8, -3.95, 0, 0.5, 0.42);
    const o2 = pivotOven(); put(L, o2.g, -2.6, -3.95, 0, 0.5, 0.42);
    searchable(L, o1.g, 'oven', 'Oven', V(0, 0.3, 0.1), (t) => { o1.door.rotation.x = t * 1.3; });
    searchable(L, o2.g, 'oven', 'Oven', V(0, 0.3, 0.1), (t) => { o2.door.rotation.x = t * 1.3; });
    put(L, breadShelf(1.8), 4.6, -2.2, -Math.PI / 2, 0.9, 0.22);
    put(L, breadShelf(1.8), 4.6, 0.4, -Math.PI / 2, 0.9, 0.22);
    // flour sacks + crate
    put(L, P.flourSack(), -4.8, -3.6, 0, 0.3, 0.3); put(L, P.flourSack(), -4.6, -2.9, 0.6, 0.3, 0.3);
    const cr = lidCrate(0.6, '#c89a60'); put(L, cr.g, 3.2, -3.9, 0, 0.3, 0.3);
    searchable(L, cr.g, 'crate', 'Supply crate', V(0, 0.3, 0), (t) => { cr.lid.position.y = 0.52 + t * 0.3; cr.lid.rotation.z = t * 0.5; });
    // café corner
    for (const [x, z] of [[-2.6, 1.4], [0.6, 1.8], [2.8, 0.4]]) {
      put(L, P.roundTable(0.45, 0.75, '#ffffff', '#e98aa0'), x, z, 0, 0.45, 0.45);
      surface(L, x, 0.78, z, 0.2);
      put(L, P.chair('#f4a6b8', '#c98a5a'), x - 0.75, z, Math.PI / 2);
      put(L, P.chair('#f4a6b8', '#c98a5a'), x + 0.75, z, -Math.PI / 2);
      L.group.add(at(cyl(0.12, 0.12, 0.02, '#ffffff'), x + 0.1, 0.79, z), at(cyl(0.07, 0.07, 0.06, '#ffd27a'), x + 0.1, 0.83, z));
    }
    // cabinet + bin
    const cab = P.cabinet(1.0, 0.9, '#ffe8d6', 2); put(L, cab, 4.7, 2.6, -Math.PI / 2, 0.5, 0.26);
    searchable(L, cab, 'drawer', 'Cabinet drawer', V(0, 0.68, 0.18), (t) => { cab.userData.drawers[1].position.z = 0.26 + t * 0.35; });
    surface(L, 4.7, 0.92, 2.6, 0.2);
    const bin = P.trashBin('#e98aa0'); put(L, bin, -4.9, 3.6, 0, 0.25, 0.25);
    searchable(L, bin, 'bin', 'Trash bin', V(0, 0.4, 0), (t) => { bin.userData.lid.position.y = 0.58 + t * 0.3; bin.userData.lid.rotation.x = -t * 0.9; });
    L.group.add(onWall(L, chalkboard(['TODAY:', 'Cream Puffs 3', 'Cloud Bread 5', 'Goo-Free Pie!']), 'e', -2.5, 1.9, w, d));
    put(L, P.plant('#e98aa0', '#3f9a4a', 1.2), 4.8, 4.0, 0, 0.3, 0.3);
    put(L, P.plant('#e98aa0', '#3f9a4a', 1.0), -4.8, 0.6, 0, 0.3, 0.3);
    L.group.add(at(P.rug(3, 2, '#f4a6b8', '#ffffff'), 0, 0, 0));
    L.floorSpots = [[-1.5, -0.6], [1.2, -1.2], [-3.4, -1.6], [3.4, -1.2], [-0.8, 3.2], [2.0, 3.2], [-4.0, 2.0], [3.8, 2.0], [0.0, -1.6], [-2.0, 0.0]];
    L.victim = { x: 0.2, z: -0.4, ry: 0.4 };
    L.spawn = { x: 1.5, z: 3.6, yaw: 0.25 };
    return L;
  },

  icecream() {
    const L = newLoc('icecream');
    const w = 11, d = 9;
    room(L, {
      w, d, floor: T.tileTex('#ffffff', '#8fd8c8', 'icefloor', 8), floorRep: [w / 2.2, d / 2.2],
      wall: T.wallpaperTex('#e8fff6', '#c8f0e4', 'dots', 'icewall'), wainscot: '#ffb6c9', trim: '#ffffff',
      ceilLamps: [[-2.5, 0], [2.5, 0]], shadeCol: '#ff8fb8',
      windows: [{ wall: 's', x: -3.2, glow: '#e0f6ff', curtain: '#8fd8c8' }, { wall: 's', x: 3.2, glow: '#e0f6ff', curtain: '#8fd8c8' }, { wall: 'w', x: 0, curtain: '#8fd8c8' }],
      doors: [{ wall: 'e', x: 2.8, exit: true, col: '#ff8fb8', sign: 'STAFF' }],
      sign: { text: 'Brrr-ista Scoops', wall: 'n', x: 0, y: 2.65, opts: { bg: '#8fd8c8', fg: '#ffffff', size: 64, border: '#ffb6c9', font: 'Georgia' } },
    });
    lightsIndoor(L, { sky: '#f2fffb', ground: '#ffd6e2', sx: -5, sz: 5, points: [{ x: -2.5, y: 2.4, z: 0, col: '#fff0f6' }, { x: 2.5, y: 2.4, z: 0, col: '#f0fff8' }] });
    put(L, P.iceTubs(3.0), -0.4, -2.9, 0, 1.5, 0.42);
    surface(L, -1.4, 1.0, -2.6); surface(L, 0.8, 1.0, -2.6);
    put(L, P.counter(2.0, '#ffb6c9', '#ffffff'), 2.6, -2.9, 0, 1.0, 0.4);
    surface(L, 2.4, 1.04, -2.9);
    L.group.add(at(coneSign(), 4.6, 0, -3.9));
    // waffle cones stack on counter
    for (let i = 0; i < 3; i++) L.group.add(at(cone(0.06, 0.2, '#e8b878', 10), 3.2 + i * 0.15, 1.13, -2.9), );
    put(L, P.jukebox(), -4.8, -3.3, Math.PI / 4, 0.4, 0.3);
    const fz = freezer(); put(L, fz.g, -4.6, 1.2, Math.PI / 2, 0.65, 0.35);
    searchable(L, fz.g, 'freezer', 'Freezer chest', V(0, 0.45, 0), (t) => { fz.lid.rotation.x = -t * 1.4; });
    // booth tables with stools
    for (const [x, z] of [[-1.8, 0.8], [1.2, 0.4], [3.4, 2.4], [-1.0, 3.0]]) {
      put(L, P.roundTable(0.42, 0.75, '#ff8fb8', '#ffffff'), x, z, 0, 0.42, 0.42);
      surface(L, x, 0.78, z, 0.2);
      put(L, P.stool('#8fd8c8', 0.5), x - 0.7, z + 0.1, 0, 0.2, 0.2);
      put(L, P.stool('#8fd8c8', 0.5), x + 0.7, z - 0.1, 0, 0.2, 0.2);
      L.group.add(at(cyl(0.05, 0.035, 0.1, '#ffffff'), x, 0.83, z), at(sph(0.07, ['#ffb6c9', '#b8f0c8', '#c9b8ff', '#fff2c4'][Math.abs(Math.round(x)) % 4], 1, 0.9, 1, 0.5), x, 0.92, z));
    }
    const cab = P.cabinet(1.0, 0.9, '#ffffff', 2); put(L, cab, 4.8, -0.6, -Math.PI / 2, 0.5, 0.26);
    searchable(L, cab, 'drawer', 'Sprinkle drawer', V(0, 0.68, 0.18), (t) => { cab.userData.drawers[1].position.z = 0.26 + t * 0.35; });
    const bin = P.trashBin('#8fd8c8'); put(L, bin, 0.6, -1.9, 0, 0.25, 0.25);
    searchable(L, bin, 'bin', 'Trash bin', V(0, 0.4, 0), (t) => { bin.userData.lid.position.y = 0.58 + t * 0.3; bin.userData.lid.rotation.x = -t * 0.9; });
    put(L, P.plant('#ffb6c9', '#3f9a4a', 1.2), -4.8, 3.8, 0, 0.3, 0.3);
    put(L, P.plant('#ffb6c9', '#3f9a4a', 1.2), 4.8, 3.8, 0, 0.3, 0.3);
    L.group.add(onWall(L, chalkboard(['FLAVORS:', 'Mint Mischief', 'Rocky Alibi', 'Cookie Crime']), 'w', -2.6, 1.9, w, d));
    L.floorSpots = [[-0.6, -1.6], [2.0, -1.4], [-3.2, -1.2], [3.6, 0.6], [0.2, 2.0], [-3.2, 2.6], [2.0, 3.6], [-0.2, -0.6], [3.0, -1.8], [-2.8, -0.2]];
    L.victim = { x: 0.0, z: -0.9, ry: -0.3 };
    L.spawn = { x: -1.2, z: 3.6, yaw: -0.1 };
    return L;
  },

  museum() {
    const L = newLoc('museum');
    const w = 13, d = 10;
    room(L, {
      w, d, h: 3.8, floor: T.tileTex('#f2ede2', '#c8c0b0', 'marble', 6), floorRep: [w / 2.6, d / 2.6], floorRough: 0.3,
      wall: T.wallpaperTex('#7a1f2b', '#6a1a24', 'diamond', 'museumwall'), wainscot: '#3a2418', trim: '#e8c048', wainH: 1.1,
      ceilLamps: [[-3, -1.5], [3, -1.5], [-3, 2], [3, 2]], shadeCol: '#2a2a30',
      windows: [{ wall: 's', x: -4, glow: '#fff4dc', w: 1.2, h: 1.8, y: 2.0 }, { wall: 's', x: 4, glow: '#fff4dc', w: 1.2, h: 1.8, y: 2.0 }],
      doors: [{ wall: 'e', x: -3.2, exit: true, col: '#3a2418', sign: 'EXIT' }],
      sign: { text: 'Cove Museum of Shiny Things', wall: 'n', x: 0, y: 3.2, w: 4.4, opts: { bg: '#3a2418', fg: '#e8c048', size: 50, border: '#e8c048' } },
    });
    lightsIndoor(L, { sky: '#fff4e0', ground: '#7a4a3a', hemi: 1.05, sx: 6, sz: 2, points: [{ x: -3, y: 3, z: -1.5, i: 4 }, { x: 3, y: 3, z: -1.5, i: 4 }, { x: 0, y: 3, z: 2.5, i: 3 }] });
    put(L, P.dinoSkeleton(), 0, -2.6, 0.3, 1.6, 0.9);
    L.group.add(at(box(3.6, 0.15, 1.8, '#e8dcc8', 0.04), 0, 0.075, -2.6));
    put(L, P.ropeBarrier(3.6), 0, -1.3, 0);
    const gems = ['#ff4f8a', '#4fd8ff', '#7aff6a', '#ffcf3a'];
    const ped = [[-4.8, -3.6], [4.8, -3.6], [-4.8, 0.2], [4.8, 0.2]];
    ped.forEach(([x, z], i) => { const g = gemPedestal(gems[i]); put(L, g, x, z, 0, 0.3, 0.3); L.updaters.push((dt) => { g.userData.spin.rotation.y += dt; }); });
    // paintings on walls
    [[-3.5, 'n'], [3.5, 'n'], [-2, 'w'], [2, 'w'], [-1.5, 'e']].forEach(([t, wall], i) => onWall(L, P.frame(T.paintingTex(i + 3), 1.1, 0.85, '#e8c048'), wall, t, 2.1, w, d));
    // display cases with surfaces
    put(L, P.displayCase(1.6), -2.4, 1.0, 0, 0.8, 0.35); surface(L, -2.4, 0.92, 1.0, 0.2);
    put(L, P.displayCase(1.6), 2.4, 1.0, 0, 0.8, 0.35); surface(L, 2.4, 0.92, 1.0, 0.2);
    put(L, vase('#4f7ad8'), -5.8, 3.6, 0, 0.25, 0.25); put(L, vase('#d84f6a'), 5.8, 3.6, 0, 0.25, 0.25);
    // bench
    const bench = grp(at(box(1.8, 0.1, 0.5, '#6a4228', 0.03), 0, 0.45, 0), at(box(0.1, 0.45, 0.45, '#2a2a30', 0.02), -0.75, 0.22, 0), at(box(0.1, 0.45, 0.45, '#2a2a30', 0.02), 0.75, 0.22, 0));
    put(L, bench, 0, 2.8, 0, 0.9, 0.25); surface(L, 0.5, 0.52, 2.8, 0.2);
    const cr = lidCrate(0.8, '#b8874f'); put(L, cr.g, -5.6, -1.6, 0, 0.4, 0.4);
    { const fr = P.plane(0.6, 0.25, TM(T.signTex('FRAGILE', { bg: '#b8874f', fg: '#c0392b', size: 70, border: false }), 0.8)); fr.position.set(0, 0.4, 0.411); cr.g.add(fr); }
    searchable(L, cr.g, 'crate', 'Shipping crate', V(0, 0.4, 0), (t) => { cr.lid.position.y = 0.72 + t * 0.4; cr.lid.rotation.z = t * 0.5; });
    const cab = P.cabinet(1.2, 1.0, '#3a2418', 3); put(L, cab, 6.2, -2.0, -Math.PI / 2, 0.6, 0.26);
    searchable(L, cab, 'drawer', 'Archive drawer', V(0, 0.82, 0.18), (t) => { cab.userData.drawers[2].position.z = 0.26 + t * 0.35; });
    surface(L, 6.2, 1.02, -2.0, 0.2);
    const bin = P.trashBin('#2a2a30'); put(L, bin, -6.0, 1.8, 0, 0.25, 0.25);
    searchable(L, bin, 'bin', 'Trash bin', V(0, 0.4, 0), (t) => { bin.userData.lid.position.y = 0.58 + t * 0.3; bin.userData.lid.rotation.x = -t * 0.9; });
    L.group.add(at(P.rug(2.4, 4.6, '#7a1f2b', '#e8c048'), 0, 0, 2.0));
    L.floorSpots = [[-3.4, -0.6], [3.4, -0.6], [-1.0, 0.0], [1.4, 2.0], [-3.8, 2.6], [3.8, 2.8], [-5.0, -2.0], [5.0, -1.2], [0.0, 4.0], [-1.6, 3.6]];
    L.victim = { x: 0.3, z: 0.1, ry: 1.4 };
    L.spawn = { x: -1.6, z: 4.2, yaw: 0.2 };
    return L;
  },

  library() {
    const L = newLoc('library');
    const w = 12, d = 10;
    room(L, {
      w, d, h: 3.4, floor: T.woodTex('#a8703f', 'libfloor', 48), floorRep: [w / 3, d / 3],
      wall: T.wallpaperTex('#2f5a45', '#285040', 'stripes', 'libwall'), wainscot: '#5a3420', trim: '#e8c048', wainH: 1.2,
      ceilLamps: [[-3, 0], [3, 0], [0, 3]], shadeCol: '#2f5a45',
      windows: [{ wall: 'w', x: -3, glow: '#ffe8c0', curtain: '#7a1f2b' }, { wall: 'w', x: 0.6, glow: '#ffe8c0', curtain: '#7a1f2b' }],
      doors: [{ wall: 'n', x: 4.6, exit: true, col: '#5a3420', sign: 'ARCHIVE' }],
      sign: { text: 'Hush-Hush Library', wall: 'n', x: -1, y: 2.85, opts: { bg: '#5a3420', fg: '#e8c048', size: 60, border: '#e8c048' } },
    });
    lightsIndoor(L, { sky: '#fff0d6', ground: '#6a4228', hemi: 1.0, sx: -6, sz: 1, sun: '#ffe2b0', points: [{ x: -3, y: 2.6, z: 0, i: 3.5 }, { x: 3, y: 2.6, z: 0, i: 3.5 }, { x: 0, y: 2.6, z: 3, i: 3 }] });
    // bookshelves along north wall and in rows
    for (const x of [-4.6, -2.8, -1.0, 1.0, 2.8]) put(L, P.bookshelf(1.7, 2.6), x, -4.7, 0, 0.85, 0.22);
    for (const z of [-2.2]) for (const x of [-3.6, 3.4]) put(L, P.bookshelf(2.0, 2.2), x, z, 0, 1.0, 0.22);
    put(L, P.bookshelf(1.8, 2.4), 5.75, 1.2, -Math.PI / 2, 0.9, 0.22);
    put(L, P.bookshelf(1.8, 2.4), 5.75, 3.4, -Math.PI / 2, 0.9, 0.22);
    // reading tables
    for (const [x, z] of [[-2.6, 1.0], [1.8, 0.6]]) {
      put(L, readingTable(), x, z, 0, 0.8, 0.45);
      surface(L, x - 0.3, 0.8, z - 0.15, 0.2); surface(L, x + 0.2, 0.8, z + 0.2, 0.2);
      put(L, P.chair('#7a1f2b', '#5a3420'), x - 0.4, z + 0.75, Math.PI);
      put(L, P.chair('#7a1f2b', '#5a3420'), x + 0.4, z - 0.75, 0);
    }
    const fp = P.fireplace(); put(L, fp, -5.65, 3.2, Math.PI / 2, 0.9, 0.3);
    searchable(L, fp, 'fireplace', 'Fireplace ashes', V(0, 0.2, 0.15), (t) => { fp.position.x = -5.65 + Math.sin(t * 30) * 0.01 * (1 - t); });
    const ac1 = P.armchair('#7a3a2a'); put(L, ac1, -4.2, 2.4, Math.PI / 2 + 0.4, 0.45, 0.45);
    searchable(L, ac1, 'cushion', 'Armchair cushion', V(0, 0.52, 0.05), (t) => { ac1.userData.cushion.position.y = 0.58 + t * 0.25; ac1.userData.cushion.rotation.x = -t * 0.6; });
    const ac2 = P.armchair('#2f5a45'); put(L, ac2, -4.2, 4.0, Math.PI / 2 - 0.3, 0.45, 0.45);
    searchable(L, ac2, 'cushion', 'Armchair cushion', V(0, 0.52, 0.05), (t) => { ac2.userData.cushion.position.y = 0.58 + t * 0.25; ac2.userData.cushion.rotation.x = -t * 0.6; });
    put(L, globe(), 3.8, 3.6, 0, 0.25, 0.25);
    put(L, P.clock(), 5.7, -1.2, -Math.PI / 2, 0.3, 0.2);
    const cab = P.cabinet(1.2, 1.0, '#6a4228', 3); put(L, cab, 0.0, 3.9, Math.PI, 0.6, 0.26);
    searchable(L, cab, 'drawer', 'Card catalog', V(0, 0.82, 0.18), (t) => { cab.userData.drawers[2].position.z = 0.26 + t * 0.35; });
    surface(L, 0.0, 1.02, 3.9, 0.2);
    const bin = P.trashBin('#5a3420'); put(L, bin, 2.2, 3.9, 0, 0.25, 0.25);
    searchable(L, bin, 'bin', 'Paper bin', V(0, 0.4, 0), (t) => { bin.userData.lid.position.y = 0.58 + t * 0.3; bin.userData.lid.rotation.x = -t * 0.9; });
    put(L, P.lamp('#ffd27a'), -5.5, 1.4, 0, 0.2, 0.2);
    L.group.add(at(P.rug(4, 3, '#7a1f2b', '#e8c048'), -0.4, 0, 0.8));
    // stacks of books on floor
    for (const [x, z] of [[5.3, -2.6], [-5.3, -3.4]]) for (let i = 0; i < 4; i++) L.group.add(at(box(0.32, 0.07, 0.24, ['#c0392b', '#2f6a9a', '#3f9a4a', '#e8c048'][i], 0.01), x, 0.035 + i * 0.07, z, i * 0.3));
    L.floorSpots = [[-0.4, -1.0], [1.2, -1.6], [-2.0, -0.8], [3.8, -0.6], [-0.6, 2.4], [3.0, 2.2], [-3.0, 3.0], [1.4, 3.0], [4.6, 0.4], [-1.4, -3.4]];
    L.victim = { x: -0.2, z: -0.6, ry: -1.2 };
    L.spawn = { x: 1.0, z: 3.6, yaw: 0.0 };
    return L;
  },

  beach() {
    const L = newLoc('beach');
    L.outdoor = true;
    L.bounds = { x0: -8, x1: 8, z0: -5.5, z1: 6 };
    L.skyOpts = { top: '#3f9ee8', mid: '#8fd2f7', bot: '#fff4dc' };
    lightsOutdoor(L, { sky: '#e6f6ff', ground: '#f2dba8', sunI: 2.8, shadowSize: 12 });
    const sand = P.plane(60, 60, TM(T.sandTex(), 1, '#ffffff', [18, 18])); sand.rotation.x = -Math.PI / 2; sand.receiveShadow = true; L.group.add(sand);
    L.floor = sand;
    // ocean
    const wt = T.waterTex().clone(); wt.needsUpdate = true; wt.repeat.set(20, 8); wt.wrapS = wt.wrapT = THREE.RepeatWrapping;
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(140, 60), new THREE.MeshStandardMaterial({ map: wt, color: '#9ae2ff', roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.94 }));
    sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.04, -38); L.group.add(sea);
    const foam = new THREE.Mesh(new THREE.PlaneGeometry(140, 1.2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7 }));
    foam.rotation.x = -Math.PI / 2; foam.position.set(0, 0.05, -8.2); L.group.add(foam);
    L.updaters.push((dt) => { wt.offset.x += dt * 0.01; wt.offset.y += dt * 0.02; foam.position.z = -8.2 + Math.sin(performance.now() * 0.0008) * 0.35; foam.material.opacity = 0.55 + Math.sin(performance.now() * 0.0016) * 0.2; });
    ENV.sceneryRing(L.group, { r0: 11, r1: 22, n: 26, palms: true });
    // shack + props
    put(L, shack(), 5.2, -3.4, -0.4, 1.4, 0.6);
    surface(L, 4.6, 1.08, -3.2, 0.2); surface(L, 5.6, 1.08, -3.6, 0.2);
    put(L, P.umbrella('#ff5f7a'), -3.2, -1.2, 0, 0.12, 0.12); put(L, P.deckChair('#4fb3e8'), -3.0, -0.4, 0.2, 0.35, 0.6);
    put(L, P.umbrella('#4fb3e8'), 2.0, 2.6, 0, 0.12, 0.12); put(L, P.deckChair('#ff9f43'), 2.4, 3.4, -0.3, 0.35, 0.6);
    L.group.add(at(towel('#ff6f8f', '#ffffff'), -1.6, 0, 1.6, 0.4), at(towel('#4fb3e8', '#ffe14a'), 3.6, 0, 0.6, -0.2));
    put(L, P.surfboard('#ffcf3a'), -6.2, -2.6, 0.3, 0.3, 0.3); put(L, P.surfboard('#a070ff'), -5.6, -2.9, -0.2, 0.3, 0.3);
    const sc = P.sandcastle(); put(L, sc, 0.4, 3.8, 0, 0.6, 0.6);
    searchable(L, sc, 'sandcastle', 'Sandcastle', V(0, 0.3, 0.4), (t) => { sc.scale.y = 1 - t * 0.55; });
    const co = cooler('#3f8ad8'); put(L, co.g, -4.6, 2.2, 0.5, 0.4, 0.25);
    searchable(L, co.g, 'cooler', 'Cooler', V(0, 0.3, 0), (t) => { co.lid.rotation.x = -t * 1.5; });
    const co2 = cooler('#ff6f8f'); put(L, co2.g, 6.4, 1.6, -0.6, 0.4, 0.25);
    searchable(L, co2.g, 'cooler', 'Cooler', V(0, 0.3, 0), (t) => { co2.lid.rotation.x = -t * 1.5; });
    const bin = P.trashBin('#4fb3e8'); put(L, bin, 3.6, -1.8, 0, 0.25, 0.25);
    searchable(L, bin, 'bin', 'Beach bin', V(0, 0.4, 0), (t) => { bin.userData.lid.position.y = 0.58 + t * 0.3; bin.userData.lid.rotation.x = -t * 0.9; });
    for (const [x, z, s] of [[-7, 4, 0.7], [7, 4.5, 0.6], [-6.5, -4.5, 0.8], [6.8, -1, 0.5]]) put(L, P.rock(s, '#b8b0a0'), x, z, 0, s, s);
    // shells & starfish
    for (let i = 0; i < 14; i++) {
      const x = (Math.random() - 0.5) * 14, z = (Math.random() - 0.5) * 10;
      const s = i % 2 ? at(sph(0.06, ['#ffb6c9', '#fff2c4', '#ffd0a0'][i % 3], 1, 0.4, 1), x, 0.02, z) : at(cone(0.06, 0.03, '#ff8a5a', 5), x, 0.015, z);
      L.group.add(s);
    }
    surface(L, -4.6, 0.62, 2.2, 0.15);
    L.floorSpots = [[-1.0, -0.6], [1.4, -1.4], [-2.4, 2.6], [3.2, 1.6], [0.0, 1.8], [-4.4, 0.4], [4.4, 3.4], [-0.8, -3.2], [2.6, -3.6], [-3.0, -3.4]];
    L.victim = { x: 0.6, z: 0.2, ry: 0.9 };
    L.exit = { x: -7.5, z: -1.5 };
    L.spawn = { x: 0, z: 5.2, yaw: 0 };
    return L;
  },

  camp() {
    const L = newLoc('camp');
    L.outdoor = true;
    L.bounds = { x0: -8, x1: 8, z0: -6, z1: 6 };
    L.skyOpts = { top: '#4a5fb8', mid: '#f0a070', bot: '#ffd9a0' };
    lightsOutdoor(L, { sky: '#ffd9b0', ground: '#4f7a3a', hemi: 1.0, sun: '#ffb070', sunI: 2.2, shadowSize: 12, points: [{ x: 0.2, y: 0.8, z: 0.2, col: '#ff9a3a', i: 6, d: 9 }] });
    const ground = ENV.grassGround(70); L.group.add(ground); L.floor = ground;
    L.group.add(ENV.grassTufts(900, [24, 24], (x, z) => Math.hypot(x, z) < 2.4 || (Math.abs(x) < 1.1 && z > 1)));
    // dirt path
    const path = P.plane(2.2, 14, TM(T.sandTex(), 1, '#c8a070', [1, 6])); path.rotation.x = -Math.PI / 2; path.position.set(0, 0.01, 5); L.group.add(P.floorOverlay(path));
    ENV.sceneryRing(L.group, { r0: 10, r1: 24, n: 44 });
    for (const [x, z] of [[-6, -5], [6.5, -4.5], [-7, 1], [7.2, 2]]) put(L, P.pineTree(3.6 + Math.random()), x, z, 0, 0.5, 0.5);
    const cf = P.campfire(); put(L, cf, 0.2, 0.2, 0, 0.55, 0.55);
    const flames = cf.children.filter((c) => c.material && c.material.emissive);
    L.updaters.push((dt) => { const t = performance.now() * 0.006; flames.forEach((f, i) => { f.scale.y = 1 + Math.sin(t + i * 2) * 0.15; }); });
    put(L, P.log(1.6), -1.6, 0.3, Math.PI / 2 - 0.2, 0.2, 0.8); put(L, P.log(1.6), 0.3, 1.8, 0.1, 0.8, 0.2);
    const t1 = P.tent('#ff8a3d'); put(L, t1, -4.2, -2.6, 0.5, 1.0, 1.0);
    searchable(L, t1, 'tent', 'Orange tent', V(0, 0.2, 0.6), (t) => { t1.rotation.z = Math.sin(t * 20) * 0.02 * (1 - t); });
    const t2 = P.tent('#4fb3e8'); put(L, t2, 4.4, -2.2, -0.6, 1.0, 1.0);
    searchable(L, t2, 'tent', 'Blue tent', V(0, 0.2, 0.6), (t) => { t2.rotation.z = Math.sin(t * 20) * 0.02 * (1 - t); });
    put(L, picnicTable(), 3.6, 2.4, 0.3, 0.9, 0.75);
    surface(L, 3.3, 0.8, 2.3, 0.2); surface(L, 3.9, 0.8, 2.55, 0.2);
    L.group.add(at(lantern(), 3.8, 0.79, 2.2));
    const co = cooler('#c0392b'); put(L, co.g, -3.6, 2.4, 0.7, 0.4, 0.25);
    searchable(L, co.g, 'cooler', 'Cooler', V(0, 0.3, 0), (t) => { co.lid.rotation.x = -t * 1.5; });
    put(L, firewood(), -5.4, 0.2, 0.3, 0.4, 0.4);
    put(L, canoe(), 6.0, 0.8, 1.2, 0.5, 1.6);
    const bin = P.trashBin('#3f9a4a'); put(L, bin, 1.8, -3.6, 0, 0.25, 0.25);
    searchable(L, bin, 'bin', 'Camp bin', V(0, 0.4, 0), (t) => { bin.userData.lid.position.y = 0.58 + t * 0.3; bin.userData.lid.rotation.x = -t * 0.9; });
    for (let i = 0; i < 6; i++) { const fp = P.flowerPatch(i + 1); fp.position.set((Math.random() - 0.5) * 12, 0, (Math.random() - 0.5) * 10); if (Math.hypot(fp.position.x, fp.position.z) > 3) L.group.add(fp); }
    const sign = grp(at(box(0.1, 1.4, 0.1, '#6a4228', 0.02), 0, 0.7, 0), at(box(1.4, 0.45, 0.06, TM(T.signTex('PINECONE CAMP', { bg: '#6a4228', fg: '#f6e7b8', size: 46 }), 0.7), 0.02), 0, 1.3, 0.06));
    put(L, sign, -1.6, 5.4, 0.2, 0.1, 0.1);
    surface(L, -1.6, 0.36, 0.3, 0.15);
    L.floorSpots = [[-1.6, -1.2], [1.8, -0.8], [-2.6, 1.4], [2.0, 1.2], [0.0, -2.6], [-2.4, -4.2], [3.0, -4.0], [5.2, 3.6], [-5.0, 3.6], [1.0, 3.4]];
    L.victim = { x: -0.4, z: -1.4, ry: 2.0 };
    L.exit = { x: 7.5, z: -3.0 };
    L.spawn = { x: 0, z: 5.2, yaw: 0 };
    return L;
  },
};

export function buildLocation(id) {
  const L = BUILDERS[id]();
  // tag all meshes for raycasting of searchables
  L.group.traverse((o) => { if (o.isMesh && !o.userData.searchable) o.userData.static = true; });
  return L;
}
