// First-person viewmodel: seamless SDF glove hands (same smooth-union pipeline
// as the characters), UV lamp, gavel and photo card.
import * as THREE from 'three';
import { Builder } from '../charsdf/builder.js';
import { compilePrim, compilePaint } from '../charsdf/sdf.js';
import { meshSDF } from '../charsdf/mesher.js';
import { characterMaterial } from '../charsdf/charmesh.js';
import { UV } from './uv.js';
import * as P from './props.js';

const GLOVE = '#2e3550', CUFF = '#f2c84b';
const _q = new THREE.Quaternion();

function gripHand(mirror = 1) {
  const B = new Builder();
  const m = (p) => [p[0] * mirror, p[1], p[2]];
  const o = (extra = {}) => ({ col: GLOVE, group: 'hand', bone: 'root', k: 0.012, ...extra });
  const R = 0.034; // finger orbit radius around a 0.022 grip
  // palm (sits on the +x side of the grip)
  B.ell(m([0.042, -0.006, 0.006]), [0.02, 0.034, 0.044], o({ k: 0.016 }));
  // four curled fingers
  for (let i = 0; i < 4; i++) {
    const z = -0.03 + i * 0.02;
    const r = 0.0105 - i * 0.0008;
    const pts = [], rad = [];
    const angs = [0.25, -0.55, -1.35, -2.05, -2.55];
    for (const a of angs) { pts.push(m([Math.cos(a) * R + 0.004, Math.sin(a) * R, z])); rad.push(r); }
    rad[rad.length - 1] = r * 0.95;
    B.chain(pts, rad, o({ k: 0.008 }));
  }
  // thumb over the top
  B.chain([m([0.045, 0.018, 0.03]), m([0.034, 0.034, 0.005]), m([0.012, 0.04, -0.018]), m([-0.006, 0.036, -0.03])], [0.013, 0.0115, 0.0105, 0.0095], o({ k: 0.01 }));
  // wrist
  B.cone(m([0.04, -0.012, 0.035]), m([0.042, -0.02, 0.12]), 0.027, 0.03, o({ k: 0.02 }));
  // seam + cuff
  B.paintFn((x, y, z) => (z > 0.085 ? { col: [0.95, 0.78, 0.3], a: Math.min(1, (z - 0.085) * 400) } : null));
  B.paintFn((x, y, z) => { const s = Math.abs(Math.sin(z * 260)); return z < 0.08 && z > 0.06 && s > 0.9 ? { col: [0.15, 0.17, 0.26], a: 0.6 } : null; });
  const prims = B.prims.map(compilePrim);
  const paints = B.paints.map(compilePaint);
  const md = meshSDF(prims, paints, { cell: 0.0042, boneIndex: { root: 0 }, skinSigma: 0.02 });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(md.position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(md.normal, 3));
  g.setAttribute('color', new THREE.BufferAttribute(md.color, 3));
  g.setAttribute('aRS', new THREE.BufferAttribute(md.rough, 2));
  g.setIndex(new THREE.BufferAttribute(md.index, 1));
  if (mirror < 0) {
    // flip winding
    const idx = g.index.array;
    for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  }
  g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, characterMaterial());
  return mesh;
}

function sleeve(col = '#22222e') {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.75 });
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.05, 0.32, 20, 1, true), mat);
  s.rotation.x = Math.PI / 2; s.position.z = 0.27;
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.043, 0.008, 8, 24), new THREE.MeshStandardMaterial({ color: CUFF, roughness: 0.3, metalness: 0.8 }));
  cuff.position.z = 0.115;
  g.add(s, cuff);
  g.userData.mat = mat;
  return g;
}

export function makeViewmodel() {
  const root = new THREE.Group();
  root.name = 'viewmodel';
  // ---------- right hand + UV lamp ----------
  const right = new THREE.Group();
  const rh = gripHand(1);
  const rs = sleeve(); rs.position.set(0.042, -0.02, 0);
  right.add(rh, rs);
  const lamp = new THREE.Group();
  const metal = P.M('#3b3f4a', 0.35, 0.7);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.16, 20), metal); body.rotation.x = Math.PI / 2; body.position.z = 0.0;
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.024, 0.05, 24), P.M('#4a4f5c', 0.3, 0.7)); head.rotation.x = Math.PI / 2; head.position.z = -0.1;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.0225, 0.0225, 0.07, 20), P.M('#1c1d22', 0.9)); grip.rotation.x = Math.PI / 2; grip.position.z = 0.0;
  const lensMat = new THREE.MeshStandardMaterial({ color: '#2a1f4a', emissive: new THREE.Color('#a070ff'), emissiveIntensity: 0, roughness: 0.1 });
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.03, 24), lensMat); lens.position.z = -0.1251; lens.rotation.y = Math.PI;
  const button = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.006, 0.02), P.M('#c23b3b', 0.4)); button.position.set(0, 0.023, 0.03);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.033, 0.004, 8, 24), P.M('#a070ff', 0.3, 0.2)); ring.position.z = -0.124;
  lamp.add(body, head, grip, lens, button, ring);
  right.add(lamp);
  // spot light + beam
  const spot = new THREE.SpotLight('#6a3dff', 0, 7, 0.36, 0.6, 1.2);
  spot.position.set(0, 0, -0.13);
  const tgt = new THREE.Object3D(); tgt.position.set(0, 0, -3);
  lamp.add(spot, tgt); spot.target = tgt;
  const beamGeo = new THREE.CylinderGeometry(0.03, 0.75, 3.2, 24, 1, true);
  beamGeo.translate(0, -1.6, 0); beamGeo.rotateX(Math.PI / 2); beamGeo.rotateX(Math.PI); // point toward -z
  const beamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uOn: { value: 0 }, uCol: { value: new THREE.Color('#8a5bff') } },
    vertexShader: 'varying float vZ; varying vec3 vN; varying vec3 vV; void main(){ vZ = -position.z; vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform float uOn; uniform vec3 uCol; varying float vZ; varying vec3 vN; varying vec3 vV; void main(){ float f = (1.0 - smoothstep(0.0, 3.2, vZ)); float edge = pow(abs(dot(vN, vV)), 1.5); gl_FragColor = vec4(uCol * f * edge * 0.16 * uOn, 1.0); }',
  });
  const beam = new THREE.Mesh(beamGeo, beamMat); beam.position.z = -0.13; beam.renderOrder = 5; beam.frustumCulled = false;
  lamp.add(beam);
  right.position.set(0.17, -0.17, -0.34);
  right.rotation.set(0.06, 0.05, 0);
  root.add(right);

  // ---------- gavel (court) ----------
  const gavel = new THREE.Group();
  const gh = gripHand(1); const gs = sleeve(); gs.position.set(0.042, -0.02, 0);
  const wood = P.M('#7a4524', 0.45);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.019, 0.26, 14), wood); handle.rotation.x = Math.PI / 2; handle.position.z = -0.06;
  const gHeadGroup = new THREE.Group(); gHeadGroup.position.z = -0.19;
  const ghead = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.15, 20), wood); ghead.rotation.z = Math.PI / 2;
  const band1 = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.012, 20), P.M('#f2c84b', 0.3, 0.9)); band1.rotation.z = Math.PI / 2; band1.position.x = 0.045;
  const band2 = band1.clone(); band2.position.x = -0.045;
  gHeadGroup.add(ghead, band1, band2);
  gavel.add(gh, gs, handle, gHeadGroup);
  gavel.userData.headMats = [ghead, handle];
  gavel.position.set(0.2, -0.24, -0.38);
  gavel.rotation.set(0.25, -0.35, 0.15);
  gavel.visible = false;
  root.add(gavel);

  // ---------- left hand holding a photo / evidence card ----------
  const left = new THREE.Group();
  const lh = gripHand(-1); const ls = sleeve(); ls.position.set(-0.042, -0.02, 0);
  const cardMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, side: THREE.DoubleSide });
  const card = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.2), cardMat);
  const cardBack = new THREE.Mesh(new THREE.BoxGeometry(0.172, 0.212, 0.003), P.M('#fbfbf4', 0.8));
  const cardG = new THREE.Group(); cardG.add(cardBack, card); card.position.z = 0.002;
  cardG.position.set(0.0, 0.09, -0.01); cardG.rotation.set(0, 0, 0);
  const lhG = new THREE.Group(); lhG.add(lh, ls); lhG.rotation.set(0, 0, Math.PI / 2); lhG.position.set(-0.02, -0.02, 0.04);
  left.add(lhG, cardG);
  left.position.set(-0.16, -0.32, -0.42);
  left.rotation.set(-0.15, 0.25, 0.05);
  left.visible = false;
  root.add(left);

  const vm = {
    root, right, lamp, lens, lensMat, spot, beam, beamMat, gavel, left, card, cardMat,
    tool: 'lamp', uvOn: false, uvAmt: 0, bobT: 0, swing: 0, showT: 0, show: false,
    sleeveMats: [rs.userData.mat, gs.userData.mat, ls.userData.mat],
    setSleeve(col) { for (const m of this.sleeveMats) m.color.set(col); },
    setGavelSkin(kind) {
      const col = kind === 'gold' ? P.M('#f2c84b', 0.25, 1) : kind === 'chicken' ? P.M('#ffe14a', 0.6) : P.M('#7a4524', 0.45);
      for (const m of gavel.userData.headMats) m.material = col;
    },
    setTool(t) {
      this.tool = t;
      right.visible = t === 'lamp';
      gavel.visible = t === 'gavel';
      if (t !== 'lamp') this.setUV(false);
    },
    setUV(on) { this.uvOn = on; },
    showCard(canvasOrTex, on = true) {
      if (canvasOrTex) {
        const tex = canvasOrTex.isTexture ? canvasOrTex : new THREE.CanvasTexture(canvasOrTex);
        tex.colorSpace = THREE.SRGBColorSpace;
        if (cardMat.map && cardMat.map !== tex && !cardMat.map.userData.shared) cardMat.map.dispose();
        cardMat.map = tex; cardMat.needsUpdate = true;
      }
      this.show = on;
    },
    slam() { this.swing = 1; },
    update(dt, moveAmt = 0, camera) {
      this.bobT += dt * (2 + moveAmt * 7);
      const bob = moveAmt * 0.012, idle = 0.003;
      if (!this.free) right.position.set(0.17 + Math.sin(this.bobT) * bob, -0.17 - Math.abs(Math.cos(this.bobT)) * bob + Math.sin(this.bobT * 0.4) * idle, -0.34);
      // UV lamp intensity
      this.uvAmt += ((this.uvOn ? 1 : 0) - this.uvAmt) * Math.min(1, dt * 12);
      spot.intensity = this.uvAmt * (UV.boost ? 11 : 7);
      spot.angle = UV.boost ? 0.46 : 0.36;
      beamMat.uniforms.uOn.value = this.uvAmt;
      lensMat.emissiveIntensity = this.uvAmt * 3;
      beam.visible = this.uvAmt > 0.02;
      // gavel swing
      if (this.swing > 0) {
        this.swing = Math.max(0, this.swing - dt * 2.4);
        const s = this.swing;
        const up = s > 0.7 ? (1 - s) / 0.3 : s / 0.7; // raise fast then slam
        gavel.rotation.x = 0.25 - up * 1.1;
        gavel.position.y = -0.24 + up * 0.08;
      } else { gavel.rotation.x = 0.25 + Math.sin(this.bobT * 0.5) * 0.01; gavel.position.y = -0.24; }
      // photo card
      this.showT += ((this.show ? 1 : 0) - this.showT) * Math.min(1, dt * 8);
      left.visible = this.showT > 0.01;
      left.position.set(-0.13 + (1 - this.showT) * -0.15, -0.3 + this.showT * 0.1 - (1 - this.showT) * 0.25, -0.4);
      // UV params for decals
      if (camera && right.visible) {
        lens.getWorldPosition(UV.pos);
        lamp.getWorldQuaternion(_q);
        UV.dir.set(0, 0, -1).applyQuaternion(_q);
        UV.on = this.uvAmt;
      }
    },
  };
  return vm;
}
