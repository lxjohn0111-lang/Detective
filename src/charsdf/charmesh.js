// Main-thread assembly of a generated character: skinned mesh + face + accessories + animation.
import * as THREE from 'three';
import { buildAccessory } from './accessories.js';

let SHARED_MAT = null;
export function characterMaterial() {
  if (SHARED_MAT) return SHARED_MAT;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uRim = { value: 0.55 };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aRS;\nvarying vec2 vRS;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRS = aRS;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vRS;\nuniform float uRim;')
      .replace('float roughnessFactor = roughness;', 'float roughnessFactor = roughness * vRS.x;')
      .replace('#include <opaque_fragment>', `
        float fres = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.6);
        outgoingLight += diffuseColor.rgb * uRim * (0.35 + vRS.y) * fres * 0.9;
        outgoingLight += diffuseColor.rgb * 0.06; // soft "subsurface" lift so colours stay candy-bright
        #include <opaque_fragment>`);
  };
  SHARED_MAT = m;
  return m;
}

const EYE_MAT = new THREE.MeshStandardMaterial({ color: 0x14121a, roughness: 0.12, metalness: 0 });
const WHITE_MAT = new THREE.MeshBasicMaterial({ color: 0xffffff });
const SCLERA_MAT = new THREE.MeshStandardMaterial({ color: 0xfbfbf6, roughness: 0.25 });
const MOUTH_MAT = new THREE.MeshStandardMaterial({ color: 0x3a1420, roughness: 0.6 });
const TONGUE_MAT = new THREE.MeshStandardMaterial({ color: 0xe0607a, roughness: 0.6 });
const LINE_MAT = new THREE.MeshStandardMaterial({ color: 0x2a1a1e, roughness: 0.6 });
const GOLD_MAT = new THREE.MeshStandardMaterial({ color: 0xf2c84b, roughness: 0.25, metalness: 1 });
const SWEAT_MAT = new THREE.MeshStandardMaterial({ color: 0x9fd8ff, roughness: 0.05, transparent: true, opacity: 0.85 });
const BLUSH_MAT = new THREE.MeshBasicMaterial({ color: 0xff6f8f, transparent: true, opacity: 0.0, depthWrite: false });

const SPHERE = new THREE.SphereGeometry(1, 24, 16);
const HEMI = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
const SMALL_SPHERE = new THREE.SphereGeometry(1, 10, 8);
for (const r of [EYE_MAT, WHITE_MAT, SCLERA_MAT, MOUTH_MAT, TONGUE_MAT, LINE_MAT, GOLD_MAT, SWEAT_MAT, SPHERE, HEMI, SMALL_SPHERE]) r.userData.shared = true;

function frameFromNormal(n, up = new THREE.Vector3(0, 1, 0)) {
  const z = new THREE.Vector3(...n).normalize();
  let x = new THREE.Vector3().crossVectors(up, z);
  if (x.lengthSq() < 1e-6) x.set(1, 0, 0);
  x.normalize();
  const y = new THREE.Vector3().crossVectors(z, x).normalize();
  const m = new THREE.Matrix4().makeBasis(x, y, z);
  return new THREE.Quaternion().setFromRotationMatrix(m);
}

function nearestColor(data, p) {
  const P = data.position, C = data.color;
  let best = 0, bd = 1e9;
  for (let i = 0; i < P.length; i += 3) {
    const dx = P[i] - p[0], dy = P[i + 1] - p[1], dz = P[i + 2] - p[2];
    const d = dx * dx + dy * dy + dz * dz;
    if (d < bd) { bd = d; best = i; }
  }
  return new THREE.Color(C[best], C[best + 1], C[best + 2]);
}

export class CharacterRig {
  constructor(data, def, opts = {}) {
    this.def = def;
    this.data = data;
    this.root = new THREE.Group();
    this.root.name = 'char_' + def.id;
    // ---- geometry ----
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(data.position, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(data.normal, 3));
    g.setAttribute('color', new THREE.BufferAttribute(data.color, 3));
    g.setAttribute('aRS', new THREE.BufferAttribute(data.rough, 2));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(data.skinIndex, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(data.skinWeight, 4));
    g.setIndex(new THREE.BufferAttribute(data.index, 1));
    g.computeBoundingSphere();
    // ---- skeleton ----
    this.bones = {};
    const list = [];
    for (const [name, parent, pos] of data.bones) {
      const b = new THREE.Bone();
      b.name = name;
      const pp = parent ? data.bones.find((x) => x[0] === parent)[2] : [0, 0, 0];
      b.position.set(pos[0] - pp[0], pos[1] - pp[1], pos[2] - pp[2]);
      if (parent) this.bones[parent].add(b);
      this.bones[name] = b;
      b.userData.world = pos;
      list.push(b);
    }
    const mesh = new THREE.SkinnedMesh(g, characterMaterial());
    mesh.add(this.bones.root);
    mesh.bind(new THREE.Skeleton(list));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.mesh = mesh;
    this.root.add(mesh);
    this.rest = {};
    for (const k in this.bones) this.rest[k] = this.bones[k].position.clone();

    // ---- face ----
    this.face = {};
    this.lod = data.lod;
    if (!opts.noFace) this.buildFace();
    // ---- accessories ----
    this.acc = [];
    if (!opts.noAcc) for (const a of def.acc || []) {
      const obj = buildAccessory(a, this);
      if (obj) this.acc.push(obj);
    }
    // ---- anim state ----
    this.state = 'idle';
    this.t = Math.random() * 10;
    this.blinkT = 1 + Math.random() * 3;
    this.talk = 0; // 0..1 mouth openness driver
    this.talking = false;
    this.nervous = 0;
    this.walkPhase = 0;
    this.expr = 'normal';
    this.lookTarget = null;
    this.gesture = 0;
  }

  attach(boneName, obj, worldPos) {
    const b = this.bones[boneName];
    const w = b.userData.world;
    // bones are in bind pose (identity rotations) => local = world - boneWorld
    obj.position.set(worldPos[0] - w[0], worldPos[1] - w[1], worldPos[2] - w[2]);
    b.add(obj);
    return obj;
  }
  anchor(name) { return this.data.anchors[name]; }

  buildFace() {
    const f = this.def.face || {};
    const A = this.data.anchors;
    const size = f.eyeSize || 1;
    const furCol = f.lidCol ? new THREE.Color(f.lidCol).convertSRGBToLinear() : nearestColor(this.data, [A.eyeL.p[0], A.eyeL.p[1] + 0.07, A.eyeL.p[2]]);
    const lidMat = new THREE.MeshStandardMaterial({ color: furCol, roughness: 0.85 });
    this.face.eyes = [];
    for (const side of ['L', 'R']) {
      const a = A['eye' + side];
      if (!a) continue;
      const s = side === 'L' ? 1 : -1;
      const grp = new THREE.Group();
      const q = frameFromNormal(a.n);
      grp.quaternion.copy(q);
      const n = new THREE.Vector3(...a.n);
      const p = new THREE.Vector3(...a.p).addScaledVector(n, -0.006);
      const eye = new THREE.Group();
      grp.add(eye);
      let ex = 0.05 * size, ey = 0.064 * size, ez = 0.024;
      if (f.eye === 'frog' || f.eye === 'wide') { ex = 0.06 * size; ey = 0.062 * size; ez = 0.03; }
      eye.scale.set(ex, ey, ez);
      if (f.eye === 'frog' || f.eye === 'wide') {
        const sc = new THREE.Mesh(SPHERE, SCLERA_MAT); eye.add(sc);
        const pu = new THREE.Mesh(SPHERE, EYE_MAT); pu.scale.set(0.55, 0.62, 0.5); pu.position.set(-s * 0.08, -0.05, 0.62); eye.add(pu);
        this.face.pupil = this.face.pupil || []; this.face.pupil.push(pu);
      } else {
        const ball = new THREE.Mesh(SPHERE, EYE_MAT); eye.add(ball);
      }
      // highlights
      const h1 = new THREE.Mesh(SMALL_SPHERE, WHITE_MAT); h1.scale.set(0.24, 0.2, 0.2); h1.position.set(s * 0.32, 0.38, 0.86); eye.add(h1);
      const h2 = new THREE.Mesh(SMALL_SPHERE, WHITE_MAT); h2.scale.set(0.11, 0.1, 0.1); h2.position.set(-s * 0.25, -0.38, 0.9); eye.add(h2);
      // lid (hemisphere shell slightly larger than the eye)
      const lidPivot = new THREE.Group();
      eye.add(lidPivot);
      const lid = new THREE.Mesh(HEMI, lidMat);
      lid.scale.setScalar(1.14);
      lidPivot.add(lid);
      lidPivot.rotation.z = s * (f.lidTilt ?? 0.18);
      // X eyes (victim)
      const xg = new THREE.Group();
      const bar = new THREE.BoxGeometry(1.9, 0.38, 0.3);
      const b1 = new THREE.Mesh(bar, EYE_MAT), b2 = new THREE.Mesh(bar, EYE_MAT);
      b1.rotation.z = Math.PI / 4; b2.rotation.z = -Math.PI / 4;
      xg.add(b1, b2); xg.position.z = 0.9; xg.visible = false;
      eye.add(xg);
      this.attach('head', grp, [p.x, p.y, p.z]);
      const e = { grp, eye, lidPivot, lid, xg, side: s, baseLid: f.lid ?? 0.3 };
      this.face.eyes.push(e);
      // brow
      if (f.brow != null && f.brow !== false && f.eye !== 'frog') {
        const browCol = f.browCol ? new THREE.Color(f.browCol).convertSRGBToLinear() : furCol.clone().multiplyScalar(0.35);
        const bm = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.05 * size, 4, 8), new THREE.MeshStandardMaterial({ color: browCol, roughness: 0.8 }));
        bm.rotation.z = Math.PI / 2;
        const bp = new THREE.Group();
        bp.add(bm);
        bp.position.set(0, ey * 1.45 + 0.012, 0.012);
        bp.rotation.z = -s * (f.brow || 0);
        bp.userData.base = -s * (f.brow || 0);
        grp.add(bp);
        e.brow = bp;
      }
      // blush cheek
      const blush = new THREE.Mesh(new THREE.CircleGeometry(1, 20), BLUSH_MAT.clone());
      blush.scale.set(0.045, 0.028, 1);
      blush.position.set(s * 0.03, -0.075, 0.008);
      grp.add(blush);
      e.blush = blush;
    }
    // ---- mouth ----
    const m = A.mouth;
    if (m) {
      const grp = new THREE.Group();
      grp.quaternion.copy(frameFromNormal(m.n));
      const p = new THREE.Vector3(...m.p).addScaledVector(new THREE.Vector3(...m.n), 0.002);
      this.attach('head', grp, [p.x, p.y, p.z]);
      const type = f.mouth || 'smirk';
      const curve = mouthCurve(type, f.mouthW || 1);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.0075, 6, false), LINE_MAT);
      grp.add(tube);
      const open = new THREE.Group();
      const om = new THREE.Mesh(SPHERE, MOUTH_MAT);
      om.scale.set(0.045 * (f.mouthW || 1) * (type === 'wide' ? 1.6 : 1), 0.035, 0.01);
      const tongue = new THREE.Mesh(SPHERE, TONGUE_MAT);
      tongue.scale.set(0.6, 0.45, 0.6); tongue.position.set(0, -0.45, 0.4);
      om.add(tongue);
      open.add(om);
      open.position.set(0, -0.01, -0.004);
      open.scale.y = 0.01;
      grp.add(open);
      if (f.tooth === 'gold') {
        const t = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.016, 0.01), GOLD_MAT);
        t.position.set(0.018, -0.006, 0.004);
        grp.add(t);
        this.face.tooth = t;
      }
      if (f.fangs) {
        for (const s of [1, -1]) {
          const t = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.022, 6), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }));
          t.rotation.z = Math.PI; t.position.set(s * 0.022, -0.012, 0.004);
          grp.add(t);
        }
      }
      if (f.buck) {
        const t = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.035, 0.012, 1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xfffbea, roughness: 0.3 }));
        t.position.set(0, -0.022, 0.0);
        const gap = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.036, 0.014), LINE_MAT);
        gap.position.copy(t.position);
        grp.add(t, gap);
      }
      this.face.mouth = { grp, tube, open, type };
    }
    // ---- sweat drop ----
    const br = A.brow || A.top;
    if (br) {
      const drop = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), SWEAT_MAT);
      drop.scale.set(0.022, 0.032, 0.022);
      const dp = [br.p[0] + 0.13, br.p[1] - 0.02, br.p[2] - 0.02];
      this.attach('head', drop, dp);
      drop.userData.base = drop.position.clone();
      drop.visible = false;
      this.face.sweat = drop;
    }
  }

  setExpression(expr) { this.expr = expr; }

  setVictim(on) {
    this.victim = on;
    for (const e of this.face.eyes || []) { e.xg.visible = on; e.lid.visible = !on; e.eye.children[0].visible = !on; e.eye.children[1].visible = !on; e.eye.children[2].visible = !on; if (e.brow) e.brow.visible = !on; }
    if (this.face.mouth) { this.face.mouth.open.scale.y = on ? 0.6 : 0.01; this.face.mouth.tube.visible = !on; }
  }

  update(dt, camera) {
    this.t += dt;
    const t = this.t, B = this.bones;
    // reset
    for (const k in B) { B[k].rotation.set(0, 0, 0); B[k].position.copy(this.rest[k]); }
    B.root.scale.set(1, 1, 1);
    if (this.victim) {
      // lying still, tiny twitch
      B.armL.rotation.z = 1.2; B.armR.rotation.z = -1.2;
      B.legL.rotation.z = 0.25; B.legR.rotation.z = -0.25;
      B.head.rotation.z = 0.25;
      return;
    }
    const breath = Math.sin(t * 2.2);
    B.root.scale.y = 1 + breath * 0.012;
    B.root.scale.x = B.root.scale.z = 1 - breath * 0.006;
    B.armL.rotation.z = 0.08 + breath * 0.03;
    B.armR.rotation.z = -0.08 - breath * 0.03;
    B.tail.rotation.y = Math.sin(t * 1.7) * 0.25;
    B.tail.rotation.x = Math.sin(t * 1.1) * 0.08;
    B.earL.rotation.z = Math.sin(t * 1.3) * 0.04;
    B.earR.rotation.z = -Math.sin(t * 1.3 + 0.5) * 0.04;
    B.head.rotation.z = Math.sin(t * 0.7) * 0.04;
    B.head.rotation.x = Math.sin(t * 0.9) * 0.02;

    if (this.state === 'walk') {
      this.walkPhase += dt * 9;
      const w = this.walkPhase;
      B.legL.rotation.x = Math.sin(w) * 0.55;
      B.legR.rotation.x = -Math.sin(w) * 0.55;
      B.armL.rotation.x = -Math.sin(w) * 0.5; B.armR.rotation.x = Math.sin(w) * 0.5;
      B.armL.rotation.z = 0.25; B.armR.rotation.z = -0.25;
      B.hips.position.y += Math.abs(Math.cos(w)) * 0.035;
      B.spine.rotation.z = Math.sin(w) * 0.05;
      B.head.rotation.z = -Math.sin(w) * 0.06;
    } else if (this.state === 'cuffed') {
      this.walkPhase += dt * 9;
      const w = this.walkPhase;
      B.legL.rotation.x = Math.sin(w) * 0.5; B.legR.rotation.x = -Math.sin(w) * 0.5;
      B.armL.rotation.x = 0.7; B.armR.rotation.x = 0.7; B.armL.rotation.z = -0.25; B.armR.rotation.z = 0.25;
      B.hips.position.y += Math.abs(Math.cos(w)) * 0.03;
      B.head.rotation.x = 0.25;
    } else if (this.state === 'cheer') {
      const j = Math.abs(Math.sin(t * 7));
      B.hips.position.y += j * 0.08;
      B.armL.rotation.z = 2.4 + Math.sin(t * 14) * 0.2; B.armR.rotation.z = -2.4 - Math.sin(t * 14) * 0.2;
    } else if (this.state === 'sad') {
      B.head.rotation.x = 0.4; B.spine.rotation.x = 0.15;
      B.armL.rotation.z = -0.05; B.armR.rotation.z = 0.05;
    } else if (this.state === 'angry') {
      B.armL.rotation.z = 0.5 + Math.sin(t * 18) * 0.15; B.armR.rotation.z = -0.5 - Math.sin(t * 18 + 1) * 0.15;
      B.armL.rotation.x = -0.6; B.armR.rotation.x = -0.6;
      B.root.position.x = Math.sin(t * 40) * 0.006;
    } else if (this.state === 'crossed') {
      B.armL.rotation.x = -1.1; B.armR.rotation.x = -1.1; B.armL.rotation.z = -0.55; B.armR.rotation.z = 0.55;
      B.head.rotation.x = -0.1;
    }
    // talking gestures
    if (this.talking && this.state === 'idle') {
      this.gesture += dt;
      const g = this.gesture;
      B.armL.rotation.z += 0.25 + Math.sin(g * 3.1) * 0.25;
      B.armL.rotation.x = -0.4 - Math.max(0, Math.sin(g * 2.3)) * 0.5;
      B.armR.rotation.z -= 0.15 + Math.max(0, Math.sin(g * 2.7 + 1)) * 0.35;
      B.armR.rotation.x = -0.3 - Math.max(0, Math.sin(g * 1.9 + 2)) * 0.4;
      B.head.rotation.x += Math.sin(g * 5.3) * 0.05;
      B.head.rotation.y += Math.sin(g * 1.3) * 0.08;
    }
    // nervous shake
    if (this.nervous > 0) {
      const n = this.nervous;
      B.root.position.x += Math.sin(t * 47) * 0.004 * n;
      B.head.rotation.y += Math.sin(t * 3.3) * 0.15 * n;
      if (this.face.sweat) {
        this.face.sweat.visible = n > 0.3;
        const ph = (t * 0.9) % 1;
        this.face.sweat.position.copy(this.face.sweat.userData.base);
        this.face.sweat.position.y -= ph * 0.1;
        this.face.sweat.scale.setScalar(0.022 * (1 - ph * 0.3));
        this.face.sweat.scale.y = 0.032 * (1 - ph * 0.3);
      }
    } else if (this.face.sweat) this.face.sweat.visible = false;
    // look at camera
    if (this.lookTarget) {
      const hw = new THREE.Vector3();
      B.head.getWorldPosition(hw);
      const dir = this.lookTarget.clone().sub(hw);
      const inv = new THREE.Quaternion();
      this.root.getWorldQuaternion(inv).invert();
      dir.applyQuaternion(inv);
      const yaw = Math.atan2(dir.x, dir.z), pitch = Math.atan2(-dir.y, Math.hypot(dir.x, dir.z));
      B.head.rotation.y += THREE.MathUtils.clamp(yaw, -0.6, 0.6) * 0.8;
      B.head.rotation.x += THREE.MathUtils.clamp(pitch, -0.35, 0.4) * 0.7;
    }
    // blink + expressions
    this.blinkT -= dt;
    let blink = 0;
    if (this.blinkT < 0) { blink = 1; if (this.blinkT < -0.12) this.blinkT = 2 + Math.random() * 3.5; }
    for (const e of this.face.eyes || []) {
      let lid = e.baseLid;
      let tilt = e.lidPivot.rotation.z;
      if (this.expr === 'shock') lid = 0.02;
      else if (this.expr === 'angry') lid = Math.max(lid, 0.45);
      else if (this.expr === 'happy') lid = 0.25;
      else if (this.expr === 'sad') lid = 0.5;
      if (blink) lid = 1;
      // map lid 0..1 => rotation -PI/2 .. +PI/2 about local x
      const target = -Math.PI / 2 + lid * Math.PI;
      e.lidPivot.rotation.x += (target - e.lidPivot.rotation.x) * Math.min(1, dt * (blink ? 40 : 12));
      if (e.brow) {
        let b = e.brow.userData.base;
        if (this.expr === 'angry') b = -e.side * 0.45;
        if (this.expr === 'shock' || this.expr === 'sad') b = e.side * 0.3;
        e.brow.rotation.z += (b - e.brow.rotation.z) * Math.min(1, dt * 10);
        e.brow.position.y = (this.expr === 'shock' ? 0.105 : 0.09) * (this.def.face.eyeSize || 1);
      }
      const bt = this.expr === 'blush' || this.expr === 'shock' ? 0.55 : 0;
      e.blush.material.opacity += (bt - e.blush.material.opacity) * Math.min(1, dt * 5);
    }
    // mouth
    const mo = this.face.mouth;
    if (mo) {
      let open = 0;
      if (this.talking) open = 0.25 + Math.abs(Math.sin(t * 17)) * 0.55 + Math.sin(t * 9.3) * 0.15;
      if (this.expr === 'shock') open = 0.9;
      this.talk += (open - this.talk) * Math.min(1, dt * 18);
      mo.open.scale.y = Math.max(0.01, this.talk);
      mo.tube.visible = this.talk < 0.2;
    }
  }
}

function mouthCurve(type, w = 1) {
  const pts = [];
  const add = (x, y) => pts.push(new THREE.Vector3(x * w, y, -Math.abs(x * w) * Math.abs(x * w) * 3));
  if (type === 'cat') {
    for (let i = 0; i <= 16; i++) { const u = i / 16 * 2 - 1; add(u * 0.04, -Math.abs(Math.sin(u * Math.PI)) * 0.012); }
  } else if (type === 'grin') {
    for (let i = 0; i <= 16; i++) { const u = i / 16 * 2 - 1; add(u * 0.055, -(1 - u * u) * 0.022 + u * 0.004); }
  } else if (type === 'wide') {
    for (let i = 0; i <= 16; i++) { const u = i / 16 * 2 - 1; add(u * 0.11, -(1 - u * u) * 0.012 + (u * u) * 0.01); }
  } else if (type === 'flat') {
    for (let i = 0; i <= 8; i++) { const u = i / 8 * 2 - 1; add(u * 0.035, 0); }
  } else if (type === 'frown') {
    for (let i = 0; i <= 12; i++) { const u = i / 12 * 2 - 1; add(u * 0.04, (1 - u * u) * 0.012); }
  } else { // smirk
    for (let i = 0; i <= 16; i++) { const u = i / 16 * 2 - 1; add(u * 0.045, -(1 - u * u) * 0.008 + Math.max(0, u) * u * 0.02); }
  }
  return new THREE.CatmullRomCurve3(pts);
}
