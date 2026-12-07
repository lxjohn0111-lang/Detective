// Sky, clouds, lighting and island scenery shared by scenes.
import * as THREE from 'three';
import * as T from './textures.js';
import * as P from './props.js';

export function makeSky(scene, opts = {}) {
  const top = new THREE.Color(opts.top || '#4fa8ee'), mid = new THREE.Color(opts.mid || '#9fd8f7'), bot = new THREE.Color(opts.bot || '#e8f7ff');
  const geo = new THREE.SphereGeometry(400, 32, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: top }, mid: { value: mid }, bot: { value: bot } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.15 ? mix(mid, top, smoothstep(0.15, 0.7, h)) : mix(bot, mid, smoothstep(-0.05, 0.15, h)); gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}',
  });
  const sky = new THREE.Mesh(geo, mat);
  sky.renderOrder = -10;
  scene.add(sky);
  // puffy clouds
  const clouds = new THREE.Group();
  const ctex = T.cloudTex();
  for (let i = 0; i < (opts.clouds ?? 14); i++) {
    const m = new THREE.SpriteMaterial({ map: ctex, transparent: true, depthWrite: false, fog: false, opacity: 0.95 });
    const s = new THREE.Sprite(m);
    const a = (i / 14) * Math.PI * 2 + Math.random() * 0.4;
    const d = 120 + Math.random() * 120;
    s.position.set(Math.cos(a) * d, 30 + Math.random() * 45, Math.sin(a) * d);
    const sc = 40 + Math.random() * 40;
    s.scale.set(sc, sc / 2, 1);
    clouds.add(s);
  }
  scene.add(clouds);
  return { sky, clouds, update(dt) { clouds.rotation.y += dt * 0.004; } };
}

export function outdoorLights(scene, opts = {}) {
  const hemi = new THREE.HemisphereLight(opts.sky || '#dff1ff', opts.ground || '#7fb45a', opts.hemi ?? 1.25);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(opts.sun || '#fff1dc', opts.sunI ?? 2.6);
  sun.position.set(8, 14, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const s = opts.shadowSize || 14;
  Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 50 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 3;
  scene.add(sun);
  scene.add(sun.target);
  return { hemi, sun };
}

export function grassGround(size = 60, opts = {}) {
  const tex = T.grassTex().clone(); tex.needsUpdate = true;
  tex.repeat.set(size / 4, size / 4); tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const g = new THREE.Mesh(new THREE.CircleGeometry(size / 2, 48), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
  g.rotation.x = -Math.PI / 2;
  g.receiveShadow = true;
  return g;
}

// instanced grass tufts for that lush AC lawn look
export function grassTufts(count, area, avoid = () => false, col = '#6cc04a') {
  const blade = new THREE.ConeGeometry(0.035, 0.22, 4, 1);
  blade.translate(0, 0.11, 0);
  const geo = new THREE.BufferGeometry();
  // merge 3 blades into one tuft
  const parts = [];
  for (let i = 0; i < 3; i++) { const b = blade.clone(); b.rotateZ((i - 1) * 0.35); b.rotateY(i * 2.1); b.translate((i - 1) * 0.03, 0, 0); parts.push(b); }
  const merged = mergeGeos(parts);
  const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 });
  const inst = new THREE.InstancedMesh(merged, mat, count);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  let n = 0;
  for (let i = 0; i < count * 3 && n < count; i++) {
    const x = (Math.random() - 0.5) * area[0], z = (Math.random() - 0.5) * area[1];
    if (avoid(x, z)) continue;
    p.set(x, 0, z); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * 6.28);
    const s = 0.7 + Math.random() * 0.8; sc.set(s, s, s);
    m.compose(p, q, sc); inst.setMatrixAt(n++, m);
    const c = new THREE.Color(col).offsetHSL((Math.random() - 0.5) * 0.04, 0, (Math.random() - 0.5) * 0.12);
    inst.setColorAt(n - 1, c);
  }
  inst.count = n;
  inst.receiveShadow = true;
  return inst;
}
export function mergeGeos(geos) {
  const flat = geos.map((g) => (g.index ? g.toNonIndexed() : g));
  let total = 0; for (const g of flat) total += g.attributes.position.count;
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3);
  let off = 0;
  for (const ng of flat) {
    if (!ng.attributes.normal) ng.computeVertexNormals();
    pos.set(ng.attributes.position.array, off * 3);
    nor.set(ng.attributes.normal.array, off * 3);
    off += ng.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return out;
}

// ring of trees / scenery outside the playable area
export function sceneryRing(group, opts = {}) {
  const r0 = opts.r0 || 14, r1 = opts.r1 || 30;
  const n = opts.n || 40;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.2;
    const d = r0 + Math.random() * (r1 - r0);
    const kind = Math.random();
    let t;
    if (opts.palms) t = kind < 0.7 ? P.palmTree(3.5 + Math.random() * 2) : P.rock(0.6 + Math.random() * 0.6);
    else t = kind < 0.55 ? P.pineTree(3 + Math.random() * 2.5) : kind < 0.9 ? P.roundTree(2.6 + Math.random() * 1.5, '#4fae4a', Math.random() < 0.5 ? '#ff8a2a' : '#ff4f6a') : P.rock(0.5 + Math.random() * 0.5);
    t.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
    t.rotation.y = Math.random() * 6;
    group.add(t);
  }
}

// cute floating ghost of the victim
export function makeGhost() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: '#f4fbff', transparent: true, opacity: 0.78, roughness: 0.3, emissive: new THREE.Color('#bfe6ff'), emissiveIntensity: 0.35 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), mat);
  body.scale.set(1, 1.15, 0.95); g.add(body);
  for (let i = 0; i < 3; i++) { const w = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), mat); w.position.set((i - 1) * 0.13, -0.23, 0); g.add(w); }
  const eyeM = new THREE.MeshBasicMaterial({ color: '#2a2a40' });
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), eyeM); e.scale.set(1, 1.3, 0.5); e.position.set(s * 0.07, 0.05, 0.2); g.add(e); }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 12, Math.PI), eyeM); mouth.position.set(0, -0.03, 0.21); mouth.rotation.z = Math.PI; g.add(mouth);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.015, 8, 24), new THREE.MeshStandardMaterial({ color: '#ffe27a', emissive: new THREE.Color('#ffd23f'), emissiveIntensity: 0.8 }));
  halo.rotation.x = Math.PI / 2; halo.position.y = 0.33; g.add(halo);
  for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), mat); arm.scale.set(1.4, 0.7, 0.7); arm.position.set(s * 0.22, -0.02, 0.02); g.add(arm); }
  g.userData.t = 0;
  g.userData.update = (dt) => { g.userData.t += dt; g.position.y = g.userData.baseY + Math.sin(g.userData.t * 2) * 0.08; g.rotation.y = Math.sin(g.userData.t * 0.7) * 0.4; };
  return g;
}
