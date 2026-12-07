// Accessory meshes (hats, shades, bling...) placed on surface anchors of the generated body.
import * as THREE from 'three';

const matCache = new Map();
export function mat(col, rough = 0.6, metal = 0, extra = {}) {
  const key = col + '|' + rough + '|' + metal + JSON.stringify(extra);
  if (!matCache.has(key)) { const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(col), roughness: rough, metalness: metal, ...extra }); m.userData.shared = true; matCache.set(key, m); }
  return matCache.get(key);
}
const GOLD = () => mat('#f0c548', 0.22, 1);
const SILVER = () => mat('#d8dbe2', 0.2, 1);

function lathe(profile, seg = 32) {
  return new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), seg);
}
function mesh(geo, m, cast = true) { const o = new THREE.Mesh(geo, m); o.castShadow = cast; return o; }

function headWidth(rig) {
  const L = rig.anchor('earSideL'), R = rig.anchor('earSideR');
  return L && R ? (L.p[0] - R.p[0]) / 2 : 0.31;
}

export function buildAccessory(a, rig) {
  const fn = BUILDERS[a.type];
  if (!fn) return null;
  return fn(a, rig);
}

function onTop(rig, a, obj, sink = 0.08) {
  const top = rig.anchor('top');
  const s = (a.scale || 1) * headWidth(rig) / 0.31;
  obj.scale.setScalar(s);
  const p = [top.p[0], top.p[1] - sink * s + (a.dy || 0), top.p[2] + (a.dz || 0)];
  obj.rotation.set(a.tiltX ?? -0.12, 0, a.tilt ?? 0.12);
  rig.attach('head', obj, p);
  return obj;
}

const BUILDERS = {
  fedora(a, rig) {
    const g = new THREE.Group();
    const c = a.col || '#2b2b33';
    g.add(mesh(lathe([[0.0, 0.2], [0.1, 0.205], [0.16, 0.19], [0.175, 0.15], [0.205, 0.02], [0.2, 0.0]]), mat(c, 0.75)));
    const brim = mesh(lathe([[0.19, 0.012], [0.3, 0.004], [0.37, 0.03], [0.375, 0.022], [0.3, -0.006], [0.19, -0.004]], 40), mat(c, 0.75));
    g.add(brim);
    const band = mesh(new THREE.CylinderGeometry(0.2, 0.207, 0.045, 32, 1, true), mat(a.band || '#c23b3b', 0.6));
    band.position.y = 0.035;
    g.add(band);
    // tiny feather for flair
    if (a.feather) { const f = mesh(new THREE.SphereGeometry(1, 10, 8), mat(a.feather, 0.7)); f.scale.set(0.012, 0.07, 0.025); f.position.set(0.2, 0.08, 0.04); f.rotation.z = -0.5; g.add(f); }
    return onTop(rig, a, g, 0.13);
  },
  tophat(a, rig) {
    const g = new THREE.Group();
    const c = a.col || '#1c1c22';
    g.add(mesh(lathe([[0, 0.34], [0.15, 0.34], [0.16, 0.33], [0.16, 0.02], [0.15, 0.0]]), mat(c, 0.4)));
    g.add(mesh(lathe([[0.15, 0.012], [0.25, 0.008], [0.27, 0.03], [0.26, 0.0], [0.15, -0.005]]), mat(c, 0.4)));
    const band = mesh(new THREE.CylinderGeometry(0.162, 0.162, 0.05, 32, 1, true), mat(a.band || '#7a1f2b', 0.5)); band.position.y = 0.05; g.add(band);
    return onTop(rig, a, g, 0.1);
  },
  bowler(a, rig) {
    const g = new THREE.Group();
    const c = a.col || '#2a221c';
    g.add(mesh(new THREE.SphereGeometry(0.2, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat(c, 0.5)));
    g.add(mesh(lathe([[0.19, 0.01], [0.27, 0.01], [0.29, 0.04], [0.28, 0.0], [0.19, -0.005]]), mat(c, 0.5)));
    const band = mesh(new THREE.CylinderGeometry(0.202, 0.202, 0.035, 32, 1, true), mat(a.band || '#111', 0.5)); band.position.y = 0.02; g.add(band);
    return onTop(rig, a, g, 0.11);
  },
  beanie(a, rig) {
    const g = new THREE.Group();
    const geo = new THREE.SphereGeometry(0.3, 36, 18, 0, Math.PI * 2, 0, Math.PI * 0.48);
    // knit ribs via vertex displacement
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const ang = Math.atan2(x, z); const r = 1 + Math.sin(ang * 28) * 0.012; p.setX(i, x * r); p.setZ(i, z * r); }
    geo.computeVertexNormals();
    g.add(mesh(geo, mat(a.col || '#1e1e24', 0.95)));
    const cuff = mesh(new THREE.TorusGeometry(0.3, 0.035, 10, 40), mat(a.fold || a.col || '#2a2a33', 0.95));
    cuff.rotation.x = Math.PI / 2; cuff.position.y = 0.025; g.add(cuff);
    if (a.pom) { const pm = mesh(new THREE.IcosahedronGeometry(0.06, 2), mat(a.pom, 1)); pm.position.y = 0.3; g.add(pm); }
    g.scale.set(1.03, 0.9, 1.03);
    const top = rig.anchor('top');
    const s = (a.scale || 1) * headWidth(rig) / 0.31;
    const o = new THREE.Group(); o.add(g); o.scale.setScalar(s);
    o.rotation.set(-0.15, 0, a.tilt ?? 0.06);
    rig.attach('head', o, [top.p[0], top.p[1] - 0.2 * s, top.p[2] - 0.01]);
    return o;
  },
  flatcap(a, rig) {
    const g = new THREE.Group();
    const c = a.col || '#4a4038';
    const crown = mesh(new THREE.SphereGeometry(0.27, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat(c, 0.95));
    crown.scale.set(1.05, 0.42, 1.15); crown.position.z = 0.02; g.add(crown);
    const brim = mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.02, 24, 1, false, -Math.PI / 2, Math.PI), mat(c, 0.95));
    brim.scale.set(1.2, 1, 0.8); brim.position.set(0, 0.0, 0.22); brim.rotation.x = 0.2; g.add(brim);
    const btn = mesh(new THREE.SphereGeometry(0.02, 8, 6), mat(c, 0.9)); btn.position.y = 0.115; g.add(btn);
    return onTop(rig, { tiltX: -0.25, ...a }, g, 0.08);
  },
  cap(a, rig) {
    const g = new THREE.Group();
    const c = a.col || '#c0392b';
    const crown = mesh(new THREE.SphereGeometry(0.25, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat(c, 0.85));
    crown.scale.set(1.12, 0.78, 1.15); g.add(crown);
    const brim = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.015, 24, 1, false, -Math.PI / 2, Math.PI), mat(a.brim || c, 0.85));
    brim.scale.set(1, 1, 1.1); brim.position.set(0, 0.0, 0.25); g.add(brim);
    const btn = mesh(new THREE.SphereGeometry(0.02, 8, 6), mat(c, 0.85)); btn.position.y = 0.2; g.add(btn);
    if (a.logo) { const l = mesh(new THREE.CircleGeometry(0.045, 16), mat(a.logo, 0.6)); l.position.set(0, 0.11, 0.255); l.rotation.x = -0.35; g.add(l); }
    if (a.backwards) g.rotation.y = Math.PI;
    return onTop(rig, { tiltX: -0.1, tilt: 0.05, ...a }, g, 0.13);
  },
  beret(a, rig) {
    const g = new THREE.Group();
    const b = mesh(new THREE.SphereGeometry(0.28, 32, 16), mat(a.col || '#1c1c22', 0.95)); b.scale.set(1, 0.32, 1); g.add(b);
    const st = mesh(new THREE.CylinderGeometry(0.006, 0.01, 0.04, 6), mat(a.col || '#1c1c22', 0.95)); st.position.y = 0.1; g.add(st);
    return onTop(rig, { tilt: 0.35, tiltX: -0.1, ...a }, g, 0.03);
  },
  cowboy(a, rig) {
    const g = new THREE.Group();
    const c = a.col || '#8a5a32';
    g.add(mesh(lathe([[0, 0.17], [0.08, 0.2], [0.15, 0.2], [0.18, 0.14], [0.19, 0.0]]), mat(c, 0.8)));
    const brim = mesh(lathe([[0.18, 0.0], [0.3, -0.005], [0.38, 0.06], [0.39, 0.05], [0.3, -0.02], [0.18, -0.01]], 40), mat(c, 0.8));
    brim.scale.set(1, 1, 0.85); g.add(brim);
    const band = mesh(new THREE.CylinderGeometry(0.188, 0.19, 0.03, 32, 1, true), mat(a.band || '#3a2418', 0.6)); band.position.y = 0.025; g.add(band);
    return onTop(rig, a, g, 0.12);
  },
  captain(a, rig) {
    const g = new THREE.Group();
    const top = mesh(new THREE.CylinderGeometry(0.27, 0.2, 0.1, 32), mat('#f4f4f0', 0.7)); top.position.y = 0.09; g.add(top);
    const band = mesh(new THREE.CylinderGeometry(0.205, 0.2, 0.06, 32), mat(a.col || '#1d2a4a', 0.6)); band.position.y = 0.03; g.add(band);
    const visor = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.012, 24, 1, false, -Math.PI / 2, Math.PI), mat('#111', 0.25)); visor.position.set(0, 0.005, 0.2); visor.rotation.x = 0.25; g.add(visor);
    const em = mesh(new THREE.CircleGeometry(0.035, 16), GOLD()); em.position.set(0, 0.04, 0.205); g.add(em);
    return onTop(rig, a, g, 0.08);
  },
  hardhat(a, rig) {
    const g = new THREE.Group();
    const c = a.col || '#f2b51b';
    const d = mesh(new THREE.SphereGeometry(0.25, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat(c, 0.35)); d.scale.set(1.08, 0.85, 1.15); g.add(d);
    const r = mesh(new THREE.TorusGeometry(0.27, 0.02, 8, 40), mat(c, 0.35)); r.rotation.x = Math.PI / 2; g.add(r);
    const ridge = mesh(new THREE.BoxGeometry(0.04, 0.03, 0.5), mat(c, 0.35)); ridge.position.y = 0.2; ridge.scale.y = 0.8; g.add(ridge);
    return onTop(rig, { tiltX: -0.08, tilt: 0.04, ...a }, g, 0.11);
  },
  crown(a, rig) {
    const g = new THREE.Group();
    const band = mesh(new THREE.CylinderGeometry(0.15, 0.14, 0.09, 24, 1, true), GOLD()); g.add(band);
    for (let i = 0; i < 6; i++) { const ang = i / 6 * Math.PI * 2; const sp = mesh(new THREE.ConeGeometry(0.03, 0.08, 6), GOLD()); sp.position.set(Math.sin(ang) * 0.145, 0.08, Math.cos(ang) * 0.145); g.add(sp); const gem = mesh(new THREE.SphereGeometry(0.016, 8, 6), mat(i % 2 ? '#e63946' : '#3aa0ff', 0.1)); gem.position.set(Math.sin(ang) * 0.152, 0.0, Math.cos(ang) * 0.152); g.add(gem); }
    return onTop(rig, a, g, 0.0);
  },
  bandana(a, rig) {
    const g = new THREE.Group();
    const c = a.col || '#c0392b';
    const band = mesh(new THREE.SphereGeometry(0.305, 36, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), mat(c, 0.9));
    band.scale.set(1.02, 0.88, 1.04); g.add(band);
    // knot + tails at the back
    const k = mesh(new THREE.SphereGeometry(0.04, 10, 8), mat(c, 0.9)); k.position.set(0, 0.06, -0.3); g.add(k);
    for (const s of [1, -1]) { const t = mesh(new THREE.ConeGeometry(0.04, 0.16, 4), mat(c, 0.9)); t.position.set(s * 0.05, -0.02, -0.32); t.rotation.set(-0.4, 0, s * 0.6 + Math.PI); g.add(t); }
    // white paisley dots
    for (let i = 0; i < 18; i++) { const ang = (i / 18) * Math.PI * 2; const d = mesh(new THREE.SphereGeometry(0.012, 6, 4), mat('#fff', 0.9)); d.position.set(Math.sin(ang) * 0.29, 0.1 + (i % 2) * 0.05, Math.cos(ang) * 0.29); g.add(d); }
    const top = rig.anchor('top');
    const s = (a.scale || 1) * headWidth(rig) / 0.31;
    g.scale.multiplyScalar(s);
    g.rotation.set(-0.12, 0, 0);
    rig.attach('head', g, [top.p[0], top.p[1] - 0.24 * s, top.p[2] - 0.015]);
    return g;
  },
  headband(a, rig) {
    const L = rig.anchor('foreL'), R = rig.anchor('foreR'), F = rig.anchor('foreF'), Bk = rig.anchor('foreB');
    const rx = (L.p[0] - R.p[0]) / 2 + 0.012, rz = (F.p[2] - Bk.p[2]) / 2 + 0.012;
    const cy = (L.p[1] + R.p[1] + F.p[1] + Bk.p[1]) / 4 - 0.01;
    const g = mesh(new THREE.TorusGeometry(1, 0.032, 8, 48), mat(a.col || '#e63946', 0.9));
    g.rotation.x = Math.PI / 2;
    g.scale.set(rx, rz, 1);
    const grp = new THREE.Group();
    grp.add(g);
    grp.rotation.x = (F.p[1] - Bk.p[1]) * -1.2;
    rig.attach('head', grp, [(L.p[0] + R.p[0]) / 2, cy, (F.p[2] + Bk.p[2]) / 2]);
    // knot tails at the back
    for (const s of [1, -1]) { const t = mesh(new THREE.BoxGeometry(0.03, 0.12, 0.01), mat(a.col || '#e63946', 0.9)); t.position.set(s * 0.03, -0.06, -rz - 0.01); t.rotation.z = s * 0.4; grp.add(t); }
    return grp;
  },
  headphones(a, rig) {
    const g = new THREE.Group();
    const L = rig.anchor('earSideL'), R = rig.anchor('earSideR'), top = rig.anchor('top');
    const hw = headWidth(rig);
    const arc = mesh(new THREE.TorusGeometry(hw + 0.03, 0.018, 8, 32, Math.PI), mat(a.col || '#222', 0.4));
    arc.position.y = 0; g.add(arc);
    for (const s of [1, -1]) { const cup = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 20), mat(a.cup || '#e63946', 0.4)); cup.rotation.z = Math.PI / 2; cup.position.set(s * (hw + 0.03), 0, 0); g.add(cup); }
    rig.attach('head', g, [0, (L.p[1] + R.p[1]) / 2 + 0.02, L.p[2] - 0.02]);
    return g;
  },
  // ---------- eyewear ----------
  aviators(a, rig) { return glasses(a, rig, 'aviator'); },
  shades(a, rig) { return glasses(a, rig, 'shades'); },
  roundshades(a, rig) { return glasses(a, rig, 'round'); },
  heartshades(a, rig) { return glasses(a, rig, 'heart'); },
  monocle(a, rig) {
    const e = rig.anchor('eyeR');
    const g = new THREE.Group();
    const ring = mesh(new THREE.TorusGeometry(0.06, 0.008, 8, 24), GOLD()); g.add(ring);
    const glass = mesh(new THREE.CircleGeometry(0.058, 24), mat('#cfe8ff', 0.05, 0, { transparent: true, opacity: 0.35 })); g.add(glass);
    const chainPts = [new THREE.Vector3(0.0, -0.06, 0), new THREE.Vector3(0.02, -0.18, -0.03), new THREE.Vector3(0.0, -0.3, -0.06)];
    g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(chainPts), 12, 0.003, 4), GOLD()));
    rig.attach('head', g, [e.p[0], e.p[1] + 0.005, e.p[2] + 0.025]);
    return g;
  },
  eyepatch(a, rig) {
    const e = rig.anchor(a.side === 'L' ? 'eyeL' : 'eyeR');
    const g = new THREE.Group();
    const patch = mesh(new THREE.SphereGeometry(0.068, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#18181c', 0.6));
    patch.rotation.x = Math.PI / 2; patch.scale.set(1, 0.35, 0.9);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...e.n));
    patch.quaternion.premultiply(q);
    g.add(patch);
    rig.attach('head', g, [e.p[0], e.p[1], e.p[2] + 0.004]);
    // strap: a tilted ring hugging the head through the patch
    const L = rig.anchor('foreL'), R = rig.anchor('foreR'), F = rig.anchor('foreF'), Bk = rig.anchor('foreB');
    const cx = (L.p[0] + R.p[0]) / 2, cz = (F.p[2] + Bk.p[2]) / 2;
    const rx = Math.max(Math.abs(e.p[0] - cx), (L.p[0] - R.p[0]) / 2) + 0.02;
    const rz = (e.p[2] - cz) + 0.012;
    const ring = mesh(new THREE.TorusGeometry(1, 0.009, 6, 48), mat('#18181c', 0.6));
    ring.rotation.x = Math.PI / 2;
    ring.scale.set(rx, rz, 1);
    const sg = new THREE.Group();
    sg.add(ring);
    sg.rotation.z = (a.side === 'L' ? 1 : -1) * 0.38;
    rig.attach('head', sg, [cx, e.p[1] + 0.02, cz]);
    return g;
  },
  goggles(a, rig) {
    const top = rig.anchor('top');
    const g = new THREE.Group();
    for (const s of [1, -1]) {
      const r = mesh(new THREE.TorusGeometry(0.06, 0.018, 8, 20), mat('#6b4a2a', 0.5)); r.position.x = s * 0.075; g.add(r);
      const l = mesh(new THREE.CircleGeometry(0.06, 20), mat(a.lens || '#8fd3ff', 0.05, 0.3)); l.position.set(s * 0.075, 0, 0.005); g.add(l);
    }
    const strap = mesh(new THREE.TorusGeometry(headWidth(rig) * 1.02, 0.014, 6, 40), mat('#3a2a1a', 0.7)); strap.rotation.x = Math.PI / 2; strap.position.z = -headWidth(rig) + 0.02; g.add(strap);
    g.rotation.x = -0.6;
    rig.attach('head', g, [top.p[0], top.p[1] - 0.06, top.p[2] + 0.16]);
    return g;
  },
  // ---------- neck & body bling ----------
  chain(a, rig) {
    const c = rig.anchor('chest');
    const g = new THREE.Group();
    const r = a.r || 0.14;
    const links = 26;
    for (let i = 0; i < links; i++) {
      const ang = (i / links) * Math.PI * 2;
      const l = mesh(new THREE.TorusGeometry(0.014 * (a.thick || 1), 0.0045 * (a.thick || 1), 5, 10), GOLD(), false);
      l.position.set(Math.sin(ang) * r, 0, Math.cos(ang) * r);
      l.rotation.set(0, ang, i % 2 ? Math.PI / 2 : 0);
      g.add(l);
    }
    g.rotation.x = 0.35;
    const med = mesh(new THREE.CylinderGeometry(0.035 * (a.thick || 1), 0.035 * (a.thick || 1), 0.008, 20), GOLD());
    med.rotation.x = Math.PI / 2 - 0.35;
    med.position.set(0, -0.045, r + 0.02);
    g.add(med);
    const star = mesh(new THREE.CircleGeometry(0.018 * (a.thick || 1), 5), mat('#c9a032', 0.3, 1));
    star.position.set(0, -0.045, r + 0.026); star.rotation.x = -0.35; g.add(star);
    rig.attach('spine', g, [0, 0.67, 0.0]);
    return g;
  },
  pearls(a, rig) {
    const g = new THREE.Group();
    const r = a.r || 0.14;
    for (let i = 0; i < 24; i++) { const ang = (i / 24) * Math.PI * 2; const p = mesh(new THREE.SphereGeometry(0.016, 10, 8), mat('#fdf7ec', 0.15, 0.1), false); p.position.set(Math.sin(ang) * r, 0, Math.cos(ang) * r); g.add(p); }
    g.rotation.x = 0.35;
    rig.attach('spine', g, [0, 0.67, 0.0]);
    return g;
  },
  spikecollar(a, rig) {
    const g = new THREE.Group();
    const band = mesh(new THREE.TorusGeometry(0.125, 0.022, 8, 32), mat('#1d1d22', 0.45)); band.rotation.x = Math.PI / 2; g.add(band);
    for (let i = 0; i < 10; i++) { const ang = (i / 10) * Math.PI * 2; const sp = mesh(new THREE.ConeGeometry(0.014, 0.045, 8), SILVER()); sp.position.set(Math.sin(ang) * 0.145, 0, Math.cos(ang) * 0.145); sp.rotation.set(Math.PI / 2, 0, 0); sp.lookAt(Math.sin(ang) * 2, 0, Math.cos(ang) * 2); sp.rotateX(Math.PI / 2); g.add(sp); }
    rig.attach('spine', g, [0, 0.715, 0.0]);
    return g;
  },
  scarf(a, rig) {
    const g = new THREE.Group();
    const c = a.col || '#c0392b';
    const ring = mesh(new THREE.TorusGeometry(0.13, 0.045, 10, 32), mat(c, 0.95)); ring.rotation.x = Math.PI / 2; ring.scale.z = 0.8; g.add(ring);
    const tail = mesh(new THREE.BoxGeometry(0.07, 0.2, 0.025), mat(c, 0.95)); tail.position.set(0.07, -0.1, 0.14); tail.rotation.z = 0.15; g.add(tail);
    if (a.stripe) for (let i = 0; i < 3; i++) { const st = mesh(new THREE.BoxGeometry(0.072, 0.012, 0.027), mat(a.stripe, 0.95)); st.position.set(0.07 + 0.008 * i, -0.15 + i * 0.03, 0.14); st.rotation.z = 0.15; g.add(st); }
    rig.attach('spine', g, [0, 0.7, 0.0]);
    return g;
  },
  neckerchief(a, rig) {
    const g = new THREE.Group();
    const c = a.col || '#c0392b';
    const ring = mesh(new THREE.TorusGeometry(0.125, 0.022, 8, 32), mat(c, 0.95)); ring.rotation.x = Math.PI / 2; g.add(ring);
    const tri = mesh(new THREE.ConeGeometry(0.09, 0.14, 3), mat(c, 0.95)); tri.rotation.set(0.25, 0, Math.PI); tri.scale.z = 0.25; tri.position.set(0, -0.06, 0.13); g.add(tri);
    rig.attach('spine', g, [0, 0.7, 0.0]);
    return g;
  },
  earring(a, rig) {
    const e = rig.anchor(a.side === -1 ? 'earSideR' : 'earSideL');
    const r = mesh(new THREE.TorusGeometry(0.022, 0.005, 6, 16), GOLD());
    r.rotation.y = Math.PI / 2;
    rig.attach('head', r, [e.p[0] + Math.sign(e.p[0]) * 0.005, e.p[1] - 0.06, e.p[2] + 0.02]);
    return r;
  },
  nosering(a, rig) {
    const n = rig.anchor('nose');
    const r = mesh(new THREE.TorusGeometry(0.02, 0.004, 6, 16), GOLD());
    rig.attach('head', r, [n.p[0], n.p[1] - 0.02, n.p[2] + 0.01]);
    return r;
  },
  toothpick(a, rig) {
    const m = rig.anchor('mouth');
    const t = mesh(new THREE.CylinderGeometry(0.004, 0.003, 0.09, 6), mat('#e8cf98', 0.7));
    t.rotation.set(1.2, 0, 0.9);
    rig.attach('head', t, [m.p[0] + 0.05, m.p[1] - 0.005, m.p[2] + 0.03]);
    return t;
  },
  lollipop(a, rig) {
    const m = rig.anchor('mouth');
    const g = new THREE.Group();
    const st = mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.11, 6), mat('#fff', 0.6)); st.rotation.x = Math.PI / 2 - 0.3; st.position.z = 0.05; g.add(st);
    const c = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.014, 20), mat(a.col || '#ff5fa2', 0.2)); c.rotation.x = Math.PI / 2; c.position.set(0, 0.02, 0.105); g.add(c);
    const sw = mesh(new THREE.TorusGeometry(0.025, 0.006, 6, 20), mat('#ffffff', 0.3)); sw.position.set(0, 0.02, 0.113); g.add(sw);
    rig.attach('head', g, [m.p[0] + 0.035, m.p[1], m.p[2]]);
    g.rotation.y = 0.5;
    return g;
  },
  bandaid(a, rig) {
    const e = rig.anchor(a.side === -1 ? 'eyeR' : 'eyeL');
    const g = new THREE.Group();
    const b = mesh(new THREE.BoxGeometry(0.075, 0.025, 0.008), mat('#f2c29b', 0.8)); g.add(b);
    const p = mesh(new THREE.BoxGeometry(0.025, 0.024, 0.01), mat('#e6a77c', 0.8)); g.add(p);
    g.rotation.z = 0.6;
    g.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...e.n)));
    rig.attach('head', g, [e.p[0] + Math.sign(e.p[0]) * 0.03, e.p[1] - 0.085, e.p[2] - 0.01]);
    return g;
  },
  loot(a, rig) {
    const g = new THREE.Group();
    const sack = mesh(new THREE.SphereGeometry(0.17, 20, 16), mat(a.col || '#d9c9a0', 0.95));
    sack.scale.set(1, 1.05, 0.8); g.add(sack);
    const neck = mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.08, 12), mat(a.col || '#d9c9a0', 0.95)); neck.position.y = 0.19; g.add(neck);
    const tie = mesh(new THREE.TorusGeometry(0.035, 0.01, 6, 14), mat('#7a5a3a', 0.9)); tie.rotation.x = Math.PI / 2; tie.position.y = 0.17; g.add(tie);
    const sign = makeDollar(); sign.position.set(0, 0, -0.14); sign.rotation.y = Math.PI; g.add(sign);
    g.rotation.set(0.15, 0, -0.25);
    rig.attach('spine', g, [0.05, 0.55, -0.27]);
    return g;
  },
  ring(a, rig) { return null; },
  orange(a, rig) {
    const top = rig.anchor('top');
    const g = new THREE.Group();
    const o = mesh(new THREE.SphereGeometry(0.075, 16, 12), mat('#ff9a1f', 0.55)); g.add(o);
    const leaf = mesh(new THREE.SphereGeometry(0.03, 8, 6), mat('#3c9a3a', 0.6)); leaf.scale.set(1, 0.3, 0.6); leaf.position.set(0.02, 0.075, 0); g.add(leaf);
    rig.attach('head', g, [top.p[0], top.p[1] + 0.06, top.p[2]]);
    return g;
  },
  flower(a, rig) {
    const e = rig.anchor('earSideL');
    const g = new THREE.Group();
    for (let i = 0; i < 5; i++) { const p = mesh(new THREE.SphereGeometry(0.03, 10, 8), mat(a.col || '#ff6fa0', 0.6)); const ang = i / 5 * Math.PI * 2; p.scale.set(1, 0.4, 0.7); p.position.set(Math.cos(ang) * 0.03, 0, Math.sin(ang) * 0.03); g.add(p); }
    const c = mesh(new THREE.SphereGeometry(0.018, 8, 6), mat('#ffd23f', 0.5)); g.add(c);
    g.rotation.z = Math.PI / 2;
    rig.attach('head', g, [e.p[0], e.p[1] + 0.12, e.p[2] + 0.02]);
    return g;
  },
  cane(a, rig) {
    const g = new THREE.Group();
    const st = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8), mat('#1c1c22', 0.3)); st.position.y = -0.2; g.add(st);
    const knob = mesh(new THREE.SphereGeometry(0.025, 12, 8), GOLD()); g.add(knob);
    rig.attach('armL', g, [0.3, 0.42, 0.08]);
    return g;
  },
  badge(a, rig) {
    const star = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.018 : 0.042; const ang = i / 10 * Math.PI * 2 + Math.PI / 2; const x = Math.cos(ang) * r, y = Math.sin(ang) * r; if (i === 0) star.moveTo(x, y); else star.lineTo(x, y); }
    const m = mesh(new THREE.ExtrudeGeometry(star, { depth: 0.006, bevelEnabled: false }), GOLD());
    rig.attach('spine', m, [0.085, 0.57, 0.165]);
    m.rotation.x = -0.25;
    return m;
  },
  policehat(a, rig) {
    const g = new THREE.Group();
    const top = mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.1, 32), mat('#1e2c5a', 0.7)); top.position.y = 0.09; g.add(top);
    const band = mesh(new THREE.CylinderGeometry(0.205, 0.2, 0.06, 32), mat('#111', 0.5)); band.position.y = 0.03; g.add(band);
    const visor = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.012, 24, 1, false, -Math.PI / 2, Math.PI), mat('#111', 0.2)); visor.position.set(0, 0.005, 0.2); visor.rotation.x = 0.25; g.add(visor);
    const star = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.016 : 0.036; const ang = i / 10 * Math.PI * 2 + Math.PI / 2; const x = Math.cos(ang) * r, y = Math.sin(ang) * r; if (i === 0) star.moveTo(x, y); else star.lineTo(x, y); }
    const em = mesh(new THREE.ExtrudeGeometry(star, { depth: 0.006, bevelEnabled: false }), GOLD()); em.position.set(0, 0.09, 0.235); em.rotation.x = -0.28; g.add(em);
    return onTop(rig, a, g, 0.08);
  },
};

function makeDollar() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#3b7a3b'; x.font = 'bold 54px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('$', 32, 34);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.14), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.9 }));
  return m;
}

function glasses(a, rig, kind) {
  const L = rig.anchor('eyeL'), R = rig.anchor('eyeR');
  const g = new THREE.Group();
  const frameM = kind === 'aviator' ? GOLD() : mat(a.col || '#151515', 0.3);
  const lensM = new THREE.MeshStandardMaterial({ color: new THREE.Color(a.lens || (kind === 'aviator' ? '#3a2410' : '#101014')), roughness: 0.04, metalness: 0.4, transparent: kind === 'aviator', opacity: 0.88 });
  const cx = (L.p[0] + R.p[0]) / 2, cy = (L.p[1] + R.p[1]) / 2, cz = Math.max(L.p[2], R.p[2]);
  const half = (L.p[0] - R.p[0]) / 2;
  const sz = a.size || 1;
  for (const [s, e] of [[1, L], [-1, R]]) {
    let shape;
    if (kind === 'aviator') {
      shape = new THREE.Shape();
      const w = 0.075 * sz, h = 0.068 * sz;
      shape.moveTo(-w * 0.9, h * 0.55);
      shape.bezierCurveTo(-w * 0.3, h * 0.75, w * 0.5, h * 0.75, w * 0.95, h * 0.5);
      shape.bezierCurveTo(w * 1.1, -h * 0.2, w * 0.5, -h * 1.15, 0, -h * 1.05);
      shape.bezierCurveTo(-w * 0.7, -h * 1.0, -w * 1.05, -h * 0.2, -w * 0.9, h * 0.55);
      if (s < 0) shape = mirrorShape(shape);
    } else if (kind === 'round') {
      shape = new THREE.Shape(); shape.absarc(0, 0, 0.062 * sz, 0, Math.PI * 2, false);
    } else if (kind === 'heart') {
      shape = new THREE.Shape(); const k = 0.06 * sz;
      shape.moveTo(0, -k); shape.bezierCurveTo(k * 1.6, k * 0.1, k * 0.7, k * 1.3, 0, k * 0.55); shape.bezierCurveTo(-k * 0.7, k * 1.3, -k * 1.6, k * 0.1, 0, -k);
    } else {
      shape = new THREE.Shape();
      const w = 0.08 * sz, h = 0.055 * sz, r = 0.02;
      shape.moveTo(-w, h); shape.lineTo(w, h * 1.1); shape.quadraticCurveTo(w + r, h * 1.1, w, -h * 0.4); shape.quadraticCurveTo(w * 0.8, -h * 1.1, 0, -h); shape.quadraticCurveTo(-w * 0.9, -h * 1.05, -w, -h * 0.2); shape.lineTo(-w, h);
      if (s < 0) shape = mirrorShape(shape);
    }
    const lens = new THREE.Mesh(new THREE.ShapeGeometry(shape, 16), lensM);
    const rimPts = shape.getSpacedPoints(48).map((p) => new THREE.Vector3(p.x, p.y, 0));
    const rim = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts, true), 48, kind === 'shades' ? 0.009 : 0.0045, 5, true), frameM);
    const lg = new THREE.Group();
    lg.add(lens, rim);
    lg.position.set(s * (half + 0.012 * (sz - 1)) , 0, 0);
    lg.rotation.y = s * 0.28;
    g.add(lg);
  }
  const bridge = mesh(new THREE.CylinderGeometry(0.005, 0.005, Math.max(0.02, half * 2 - 0.14 * sz), 6), frameM);
  bridge.rotation.z = Math.PI / 2; bridge.position.set(0, 0.035 * sz, 0);
  g.add(bridge);
  // temples back to the sides of the head
  const sl = rig.anchor('earSideL'), sr = rig.anchor('earSideR');
  for (const [s, sa] of [[1, sl], [-1, sr]]) {
    const start = new THREE.Vector3(s * (half + 0.07 * sz), 0.02, -0.01);
    const end = new THREE.Vector3(sa.p[0] - cx - s * 0.005, sa.p[1] - cy + 0.03, sa.p[2] - cz - 0.03);
    const len = start.distanceTo(end);
    const tm = mesh(new THREE.CylinderGeometry(0.0055, 0.0055, len, 5), frameM);
    tm.position.copy(start).add(end).multiplyScalar(0.5);
    tm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().sub(start).normalize());
    g.add(tm);
  }
  rig.attach('head', g, [cx, cy + (a.dy || 0) + 0.004, cz + 0.035 + (a.dz || 0)]);
  return g;
}
function mirrorShape(shape) {
  const pts = shape.getPoints(40).map((p) => new THREE.Vector2(-p.x, p.y)).reverse();
  return new THREE.Shape(pts);
}
