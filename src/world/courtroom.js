// The Crooked Cove courtroom, seen from the judge's bench.
import * as THREE from 'three';
import * as T from './textures.js';
import * as P from './props.js';

const { at, grp, box, cyl, sph, cone, torus, M, TM } = P;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function flag(tex, col) {
  const g = grp(at(cyl(0.03, 0.03, 2.9, M('#d4a535', 0.3, 0.9), 10), 0, 1.45, 0), at(sph(0.07, M('#d4a535', 0.3, 0.9)), 0, 2.95, 0), at(cyl(0.18, 0.22, 0.08, '#3a2418'), 0, 0.04, 0));
  const geo = new THREE.PlaneGeometry(1.0, 0.7, 16, 8);
  geo.translate(0.5, 0, 0);
  const mat = new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.85, color: col || '#ffffff' });
  const cloth = new THREE.Mesh(geo, mat);
  cloth.position.set(0.03, 2.45, 0); cloth.castShadow = true;
  g.add(cloth);
  const base = geo.attributes.position.array.slice();
  g.userData.update = (t) => {
    const a = geo.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) {
      const x = base[i];
      a[i + 2] = Math.sin(x * 4 - t * 2.2) * 0.07 * x;
      a[i + 1] = base[i + 1] - x * x * 0.08;
    }
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
  };
  return g;
}
function flagTex(a, b) {
  return T.canvasTex('flag' + a + b, 256, 180, (x, w, h) => {
    for (let i = 0; i < 7; i++) { x.fillStyle = i % 2 ? b : a; x.fillRect(0, i * h / 7, w, h / 7 + 1); }
    x.fillStyle = '#2f4f9a'; x.fillRect(0, 0, w * 0.42, h * 0.57);
    x.fillStyle = '#f6e7b8';
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const cx = 14 + j * 24, cy = 16 + i * 32; x.beginPath(); x.ellipse(cx, cy + 4, 6, 5, 0, 0, 7); x.fill(); for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(cx - 6 + k * 6, cy - 4, 2.4, 0, 7); x.fill(); } }
  }, { repeat: false });
}
function tapeTex() {
  return T.canvasTex('cautiontape', 512, 48, (x, w, h) => {
    x.fillStyle = '#ffd21f'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#1c1c22'; x.font = 'bold 26px Arial'; x.textBaseline = 'middle';
    for (let i = 0; i < 3; i++) x.fillText('COURT LINE • DO NOT CROSS •', i * 300 - 40, h / 2 + 1);
  });
}
function stanchion() {
  return grp(at(cyl(0.05, 0.06, 0.95, '#1c1c22', 12, 0.4), 0, 0.475, 0), at(cyl(0.16, 0.18, 0.05, '#1c1c22', 16, 0.4), 0, 0.025, 0), at(cyl(0.062, 0.062, 0.06, '#ffd21f', 12), 0, 0.9, 0), at(cyl(0.062, 0.062, 0.06, '#ffd21f', 12), 0, 0.55, 0));
}
function tape(a, b, y = 0.86) {
  const len = Math.hypot(b.x - a.x, b.z - a.z);
  const tex = tapeTex().clone(); tex.needsUpdate = true; tex.repeat.set(len / 1.6, 1); tex.wrapS = THREE.RepeatWrapping;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.08, 12, 1), new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.6 }));
  const pos = m.geometry.attributes.position.array;
  for (let i = 0; i < pos.length; i += 3) { const u = pos[i] / len + 0.5; pos[i + 1] -= Math.sin(u * Math.PI) * 0.1; }
  m.geometry.computeVertexNormals();
  m.position.set((a.x + b.x) / 2, y, (a.z + b.z) / 2);
  m.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
  return m;
}
function ballPost(h = 1.15) {
  const wood = M('#4a2c1a', 0.5);
  return grp(at(box(0.24, h, 0.24, wood, 0.03), 0, h / 2, 0), at(box(0.3, 0.06, 0.3, wood, 0.02), 0, h + 0.02, 0), at(sph(0.17, M('#5a5a62', 0.35, 0.6)), 0, h + 0.18, 0), at(box(0.3, 0.1, 0.3, wood, 0.02), 0, 0.05, 0));
}
function railing(len, h = 0.95, wood = '#4a2c1a') {
  const g = grp(at(box(len, 0.08, 0.12, wood, 0.03), 0, h, 0), at(box(len, 0.06, 0.08, wood, 0.02), 0, 0.12, 0));
  const n = Math.max(2, Math.round(len / 0.18));
  for (let i = 0; i <= n; i++) g.add(at(cyl(0.025, 0.03, h - 0.12, wood, 8), -len / 2 + (i / n) * len, h / 2 + 0.06, 0));
  return g;
}
function pew(len = 4) {
  const wood = '#6a3a22';
  const g = grp(at(box(len, 0.08, 0.45, wood, 0.03), 0, 0.45, 0), at(box(len, 0.85, 0.08, wood, 0.03), 0, 0.75, -0.22));
  for (const s of [-1, 1]) g.add(at(box(0.08, 1.1, 0.5, wood, 0.03), s * len / 2, 0.55, -0.02));
  return g;
}
function chandelier() {
  const gold = M('#e8c048', 0.25, 0.9);
  const g = grp(at(cyl(0.012, 0.012, 1.0, gold, 6), 0, 0.5, 0), at(torus(0.45, 0.025, gold), 0, 0, 0));
  g.children[1].rotation.x = Math.PI / 2;
  const bulb = M('#fff3c8', 0.3, 0, { emissive: new THREE.Color('#ffd98a'), emissiveIntensity: 1.8 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.add(at(cyl(0.02, 0.03, 0.12, gold, 8), Math.cos(a) * 0.45, 0.06, Math.sin(a) * 0.45), at(sph(0.05, bulb, 1, 1.4, 1), Math.cos(a) * 0.45, 0.16, Math.sin(a) * 0.45)); }
  g.add(at(sph(0.12, gold), 0, -0.05, 0));
  return g;
}

export function buildCourtroom() {
  const C = { group: new THREE.Group(), updaters: [], baseLights: [] };
  const g = C.group;
  const W = 15, D = 15, H = 5;
  // floor: teal tiles
  const floor = P.plane(W, D, TM(T.tileTex('#5fa89a', '#4f9488', 'courtfloor', 4), 0.45, '#ffffff', [W / 1.4, D / 1.4]));
  floor.rotation.x = -Math.PI / 2; floor.position.z = 0.5; g.add(floor);
  // carpet aisle
  const carpet = P.plane(2.2, 7, TM(T.carpetTex('#7a1f2b', 'courtcarpet'), 0.95, '#ffffff', [1, 3]));
  carpet.rotation.x = -Math.PI / 2; carpet.position.set(0, 0.01, 4.8); g.add(P.floorOverlay(carpet));
  // walls
  const panel = TM(T.wallpaperTex('#f3e6cc', '#8a5a32', 'panel', 'courtwall'), 0.85, '#ffffff', [W / 3, 1]);
  const mkWall = (len, x, z, ry) => {
    const w = P.plane(len, H, panel); w.position.set(x, H / 2, z); w.rotation.y = ry; g.add(w);
    const top = box(len, 0.25, 0.15, '#5a3420', 0.03); top.position.set(x, H - 0.12, z); top.rotation.y = ry; top.translateZ(0.07); g.add(top);
    const base = box(len, 0.2, 0.12, '#3a2418', 0.03); base.position.set(x, 0.1, z); base.rotation.y = ry; base.translateZ(0.06); g.add(base);
  };
  mkWall(W, 0, -7, 0); mkWall(W, 0, 8, Math.PI); mkWall(D, -7.5, 0.5, Math.PI / 2); mkWall(D, 7.5, 0.5, -Math.PI / 2);
  const ceil = P.plane(W, D, TM(T.woodTex('#c89a6a', 'courtceil', 64), 0.9, '#ffffff', [5, 5])); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, 0.5); g.add(ceil);
  // pillars
  for (const [x, z] of [[-7.1, -3], [7.1, -3], [-7.1, 4], [7.1, 4]]) g.add(at(box(0.6, H, 0.6, '#f3e6cc', 0.05), x, H / 2, z), at(box(0.8, 0.3, 0.8, '#5a3420', 0.04), x, 0.15, z), at(box(0.8, 0.3, 0.8, '#5a3420', 0.04), x, H - 0.3, z));
  // tall windows on side walls
  for (const z of [-1, 2.5, 6]) for (const s of [-1, 1]) {
    const wf = P.windowFrame(1.2, 2.2, '#5a3420', '#ffe7b8');
    wf.position.set(s * 7.45, 2.6, z); wf.rotation.y = -s * Math.PI / 2; wf.translateZ(0.05); g.add(wf);
  }
  // back wall emblem + clock (visible from bench)
  const em = P.plane(1.9, 1.9, new THREE.MeshStandardMaterial({ map: T.emblemTex(), transparent: true, roughness: 0.5 }));
  em.position.set(0, 3.45, 7.93); em.rotation.y = Math.PI; g.add(em);
  const clockFace = T.canvasTex('courtclock', 128, 128, (x, w, h) => { x.fillStyle = '#fbf3df'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.strokeStyle = '#3a2418'; x.lineWidth = 6; x.stroke(); x.fillStyle = '#3a2418'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.fillRect(64 + Math.cos(a) * 50 - 3, 64 + Math.sin(a) * 50 - 3, 6, 6); } x.lineWidth = 5; x.beginPath(); x.moveTo(64, 64); x.lineTo(64, 26); x.moveTo(64, 64); x.lineTo(92, 70); x.stroke(); }, { repeat: false });
  const clk = new THREE.Mesh(new THREE.CircleGeometry(0.45, 32), new THREE.MeshStandardMaterial({ map: clockFace })); clk.position.set(4, 3.5, 7.93); clk.rotation.y = Math.PI; g.add(clk);
  // side door (officer entrance)
  const door = P.door('#5a3420'); door.scale.set(1.2, 1.15, 1); door.position.set(-7.45, 0, 1.4); door.rotation.y = Math.PI / 2; g.add(door);
  C.doorPos = V(-6.9, 0, 1.4);
  // ---- judge bench (player) ----
  const bench = grp();
  const wood = M('#6a3a22', 0.45), woodD = M('#4a2c1a', 0.5);
  bench.add(at(box(4.6, 0.35, 2.2, woodD, 0.03), 0, 0.175, -5.2)); // platform
  bench.add(at(box(4.2, 1.45, 0.25, wood, 0.04), 0, 0.725, -4.1)); // front panel
  bench.add(at(box(4.5, 0.08, 1.0, '#7a4a2a', 0.03), 0, 1.47, -4.45)); // desk top
  for (let i = 0; i < 4; i++) bench.add(at(box(0.85, 1.0, 0.04, woodD, 0.02), -1.5 + i, 0.75, -3.96));
  const plate = P.plane(1.2, 0.26, TM(T.signTex('JUDGE', { bg: '#3a2418', fg: '#e8c048', size: 70, border: '#e8c048' }), 0.4));
  plate.position.set(0, 1.15, -3.96); bench.add(plate);
  // desk dressing (seen from the judge's seat)
  const lampM = M('#3f9a6a', 0.3, 0, { emissive: new THREE.Color('#9fffc0'), emissiveIntensity: 0.3 });
  bench.add(at(cyl(0.09, 0.11, 0.03, M('#d4a535', 0.3, 0.9)), 1.75, 1.53, -4.75), at(cyl(0.012, 0.012, 0.28, M('#d4a535', 0.3, 0.9), 8), 1.75, 1.66, -4.75));
  const shadeL = cyl(0.07, 0.07, 0.34, lampM, 18, 0.3); shadeL.rotation.z = Math.PI / 2; shadeL.position.set(1.75, 1.82, -4.7); bench.add(shadeL);
  bench.add(at(cyl(0.1, 0.11, 0.04, '#3a2418'), -0.6, 1.53, -4.3)); // sound block
  const papers = P.plane(0.5, 0.36, TM(T.paperTex('letter', ['CASE FILE', '', 'Press TAB to open'], 'benchpaper'), 0.9)); papers.rotation.x = -Math.PI / 2; papers.rotation.z = 0.15; papers.position.set(-1.0, 1.515, -4.55); bench.add(papers);
  bench.add(at(box(0.08, 0.3, 0.08, '#2a2a30', 0.01), 0.55, 1.66, -4.65), at(cyl(0.05, 0.05, 0.12, '#f2f2f2', 10), 0.75, 1.57, -4.6));
  g.add(bench);
  C.judgeCam = V(0, 2.2, -4.95);
  C.lampPos = V(1.75, 1.9, -4.7);
  // flags beside the bench
  const f1 = flag(flagTex('#c0392b', '#f6efe2')); f1.position.set(-2.7, 0.35, -4.2); g.add(f1);
  const f2 = flag(T.emblemTex(), '#ffffff'); f2.position.set(2.7, 0.35, -4.2); f2.rotation.y = Math.PI; g.add(f2);
  C.updaters.push((dt, t) => { f1.userData.update(t); f2.userData.update(t + 1.3); });
  // ---- defendant stand ----
  const stand = grp();
  stand.add(at(box(2.0, 0.15, 1.5, woodD, 0.03), 0, 0.075, 0.35));
  stand.add(at(railing(1.3, 1.0, '#4a2c1a'), 0, 0, -0.55));
  for (const s of [-1, 1]) { stand.add(at(ballPost(1.15), s * 0.8, 0, -0.55)); stand.add(at(railing(1.2, 1.0, '#4a2c1a'), s * 0.8, 0, 0.1, Math.PI / 2)); }
  g.add(stand);
  C.standPos = V(0, 0.15, 0.35);
  // defense table with plaque (like a little news desk)
  const desk = grp(at(box(1.6, 0.9, 0.7, wood, 0.04), 0, 0.45, 0), at(box(1.7, 0.06, 0.8, '#7a4a2a', 0.02), 0, 0.92, 0));
  const plq = grp(at(box(0.6, 0.16, 0.06, '#3a2418', 0.02), 0, 0, 0));
  const plqText = P.plane(0.56, 0.13, TM(T.signTex('Defendant', { bg: '#3a2418', fg: '#f6e7b8', size: 72, border: false, font: 'Georgia, serif', weight: 'italic bold' }), 0.4)); plqText.position.z = 0.032; plq.add(plqText);
  plq.position.set(0.3, 1.04, 0.22); plq.rotation.x = -0.35; desk.add(plq);
  desk.add(at(cyl(0.05, 0.06, 0.02, M('#d4a535', 0.3, 0.9)), -0.5, 0.96, -0.1));
  desk.position.set(2.4, 0, 0.0); desk.rotation.y = Math.PI - 0.35;
  g.add(desk);
  // caution tape lane from door to stand
  const posts = [V(-6.6, 0, 0.6), V(-4.4, 0, 0.6), V(-2.2, 0, 0.6), V(-6.6, 0, 2.3), V(-4.4, 0, 2.3), V(-2.2, 0, 2.3)];
  for (const p of posts) g.add(at(stanchion(), p.x, 0, p.z));
  for (const [a, b] of [[0, 1], [1, 2], [3, 4], [4, 5]]) g.add(tape(posts[a], posts[b]));
  C.walkIn = [V(-6.9, 0, 1.45), V(-3.4, 0, 1.45), V(-1.4, 0, 1.3), V(0, 0.15, 0.4)];
  C.officerIdle = V(-1.35, 0, 0.9);
  // ---- audience ----
  g.add(at(railing(9.5, 1.0, '#5a3420'), 0, 0, 2.4));
  C.audience = [];
  for (let r = 0; r < 3; r++) for (const s of [-1, 1]) {
    const z = 3.4 + r * 1.35;
    const pw = pew(4.2); pw.position.set(s * 3.2, 0, z); pw.rotation.y = Math.PI; g.add(pw);
    for (let i = 0; i < 3; i++) C.audience.push(V(s * 3.2 + (i - 1) * 1.25 + (Math.random() - 0.5) * 0.2, 0, z + 0.1));
  }
  // jury box (right side)
  const jb = grp(at(box(1.8, 0.2, 4.0, woodD, 0.03), 0, 0.1, 0), at(railing(4.0, 1.0, '#4a2c1a'), -0.9, 0, 0, Math.PI / 2));
  jb.add(at(box(0.2, 1.0, 4.0, wood, 0.03), -0.95, 0.5, 0));
  jb.position.set(5.9, 0, -0.6); g.add(jb);
  C.jury = [];
  for (let i = 0; i < 4; i++) C.jury.push(V(6.15, 0.2, -2.1 + i * 1.0));
  // ---- chandeliers + lights ----
  for (const [x, z] of [[-3, 0], [3, 0], [0, 4.5]]) { const c = chandelier(); c.position.set(x, H - 1.2, z); g.add(c); }
  const hemi = new THREE.HemisphereLight('#fff1d6', '#4a6a5a', 1.0);
  const amb = new THREE.AmbientLight('#ffffff', 0.25);
  const sun = new THREE.DirectionalLight('#ffe8c0', 1.8);
  sun.position.set(-6, 9, 3); sun.target.position.set(0, 0, 0.5);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025;
  g.add(hemi, amb, sun, sun.target);
  const spot = new THREE.SpotLight('#fff3d6', 18, 9, 0.45, 0.6, 1.2);
  spot.position.set(0, 4.6, -1.5); spot.target.position.copy(C.standPos);
  g.add(spot, spot.target);
  C.spot = spot;
  for (const [x, z] of [[-3, 0], [3, 0], [0, 4.5]]) { const pl = new THREE.PointLight('#ffd59a', 3.5, 9, 1.6); pl.position.set(x, H - 1.4, z); g.add(pl); C.baseLights.push([pl, pl.intensity]); }
  C.baseLights.push([hemi, hemi.intensity], [amb, amb.intensity], [sun, sun.intensity], [spot, spot.intensity]);
  return C;
}
