// First-person crime-scene investigation: walk, search, UV-scan, examine the body.
import * as THREE from 'three';
import { E, setScene, damp, tween, shake } from '../engine/core.js';
import { Input, moveVector, requestLock, releaseLock, isTouch } from '../engine/input.js';
import { buildLocation, searchItemWorld } from '../world/locations.js';
import * as ENV from '../world/env.js';
import * as T from '../world/textures.js';
import * as P from '../world/props.js';
import { itemMesh, traceMesh, colorOf } from '../world/items.js';
import { makeViewmodel } from '../world/hands.js';
import { UV, uvDecal, uvExposure, syncUV } from '../world/uv.js';
import { makeRig } from '../charsdf/client.js';
import { G, found, foundKey, totalKey } from './session.js';
import { byId, first } from './casegen.js';
import { RNG, hashStr } from './rng.js';
import { S, owns } from './state.js';
import { HUD, toast, tip, clearTip, setLabel, clearLabels, anyModal, bigMsg, UI, controlsHint } from '../ui/ui.js';
import { evidenceImage } from '../ui/portraits.js';
import { refreshCaseFile } from '../ui/casefile.js';
import { sfx, speak } from '../audio/audio.js';

const EYE = 1.42, RAD = 0.3, SPEED = 2.5;
const ray = new THREE.Raycaster();
const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3();

// Simple 3D markers that show *where* to go, so the HUD needs no words.
const markTex = {};
function markerTex(kind) {
  if (markTex[kind]) return markTex[kind];
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.lineJoin = 'round';
  if (kind === 'arrow') {
    g.beginPath(); g.moveTo(42, 8); g.lineTo(86, 8); g.lineTo(86, 58); g.lineTo(116, 58); g.lineTo(64, 120); g.lineTo(12, 58); g.lineTo(42, 58); g.closePath();
    g.lineWidth = 10; g.strokeStyle = '#3a2a10'; g.stroke(); g.fillStyle = '#ffcf4a'; g.fill();
  } else if (kind === 'q') {
    g.beginPath(); g.arc(64, 64, 50, 0, Math.PI * 2);
    g.fillStyle = 'rgba(16,26,42,.82)'; g.fill(); g.lineWidth = 8; g.strokeStyle = '#ffcf4a'; g.stroke();
    g.fillStyle = '#ffcf4a'; g.font = '900 78px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 64, 70);
  } else {
    g.beginPath(); g.arc(64, 64, 52, 0, Math.PI * 2); g.lineWidth = 11; g.strokeStyle = '#ffcf4a'; g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.userData.shared = true;
  return (markTex[kind] = t);
}
function marker(kind, size, xray) {
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: markerTex(kind), transparent: true, depthWrite: false, depthTest: !xray }));
  m.scale.setScalar(size); m.renderOrder = 20;
  return m;
}

export const Crime = {
  scene: null, L: null, vm: null, player: null, inter: [], uvItems: [], items: [], victim: null,
  exam: null, tutStep: 0, onCourt: null, ghostI: 0, stepAcc: 0, beacon: null,

  async build(cs) {
    const scene = new THREE.Scene();
    this.scene = scene;
    const L = buildLocation(cs.loc);
    this.L = L;
    scene.add(L.group);
    if (L.outdoor) { this.sky = ENV.makeSky(scene, L.skyOpts); scene.fog = new THREE.Fog(L.skyOpts.bot, 30, 140); }
    else { scene.background = new THREE.Color('#2a2420'); this.sky = null; scene.fog = null; }
    this.inter = []; this.uvItems = []; this.items = []; this.labelT = {};
    const rng = new RNG(cs.seed ^ 0x5151);
    // ---------------- victim ----------------
    const vrig = await makeRig(cs.victim, 0);
    vrig.setVictim(true);
    const holder = new THREE.Group();
    holder.position.set(L.victim.x, 0, L.victim.z);
    holder.rotation.y = L.victim.ry;
    const back = vrig.anchor('back').p;
    vrig.root.rotation.x = -Math.PI / 2;
    vrig.root.position.set(0, -back[2] + 0.01, 0.62);
    holder.add(vrig.root);
    scene.add(holder);
    vrig.update(0.016);
    holder.updateMatrixWorld(true);
    this.victim = { rig: vrig, holder };
    // hit proxy for the body
    const proxy = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.55, 1.45), new THREE.MeshBasicMaterial({ visible: false }));
    proxy.position.set(0, 0.28, 0); holder.add(proxy);
    this.addInter(proxy, { kind: 'victim', prompt: `Examine ${first(byId(cs.victim))}` });
    L.colliders.push({ x0: L.victim.x - 0.55, x1: L.victim.x + 0.55, z0: L.victim.z - 0.55, z1: L.victim.z + 0.55 });
    // bump + dizzy stars on head
    const top = vrig.anchor('top');
    const bump = new THREE.Mesh(new THREE.SphereGeometry(0.075, 18, 12), new THREE.MeshStandardMaterial({ color: '#8a7ae0', roughness: 0.35 }));
    bump.scale.set(1, 0.7, 1);
    { const hc = [0, 0.98, 0.02], r = top.p[1] - hc[1]; vrig.attach('head', bump, [hc[0] + 0.05, hc[1] + r * 0.78, hc[2] + r * 0.66]); }
    const bumpHit = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    bump.add(bumpHit);
    this.bumpMesh = bump;
    this.addInter(bumpHit, { kind: 'evidence', ev: cs.evidence.find((e) => e.type === 'wound'), examOnly: true, prompt: 'Inspect bump' });
    this.stars = new THREE.Group();
    const starM = new THREE.MeshStandardMaterial({ color: '#ffe14a', emissive: new THREE.Color('#ffb000'), emissiveIntensity: 0.6 });
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, r = i % 2 ? 0.03 : 0.07; i ? starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const starG = new THREE.ExtrudeGeometry(starShape, { depth: 0.015, bevelEnabled: false });
    for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(starG, starM); this.stars.add(s); }
    scene.add(this.stars);
    // goo puddle near the head
    const headW = new THREE.Vector3(); vrig.bones.head.getWorldPosition(headW);
    const gooDir = new THREE.Vector3(0.5, 0, -0.6).applyAxisAngle(new THREE.Vector3(0, 1, 0), L.victim.ry);
    const goo = P.plane(0.9, 0.9, new THREE.MeshStandardMaterial({ map: T.gooTex(cs.seed % 7), transparent: true, roughness: 0.08, metalness: 0.1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
    goo.rotation.x = -Math.PI / 2; goo.position.set(headW.x + gooDir.x * 0.45, 0.012, headW.z + gooDir.z * 0.45);
    scene.add(goo);
    this.addInter(goo, { kind: 'evidence', ev: cs.evidence.find((e) => e.type === 'goo'), prompt: 'Inspect blue goo', keep: true });
    // ghost
    const ghost = ENV.makeGhost();
    ghost.userData.baseY = 1.75;
    ghost.position.set(L.victim.x + Math.sin(L.victim.ry) * 0.2, 1.75, L.victim.z);
    scene.add(ghost);
    this.ghost = ghost;
    const gh = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); ghost.add(gh);
    this.addInter(gh, { kind: 'ghost', prompt: `Talk to ${first(byId(cs.victim))}'s ghost` });
    // victim UV pawprint on the chest
    const vpEv = cs.evidence.find((e) => e.type === 'vprints');
    const chest = vrig.anchor('chest');
    const vp = uvDecal(T.fingerprintTex(hashId(cs.killer), 'paw'), 0.26, 0.26);
    const cp = new THREE.Vector3(...chest.p).add(new THREE.Vector3(...chest.n).multiplyScalar(0.035));
    vrig.attach('spine', vp, [cp.x + 0.05, cp.y - 0.05, cp.z]);
    vp.lookAt(vp.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(...chest.n).applyQuaternion(vrig.root.getWorldQuaternion(new THREE.Quaternion()))));
    this.uvItems.push({ mesh: vp, ev: vpEv, t: 0, label: '🐾 PRINT' });
    // ---------------- evidence ----------------
    const floorSpots = rng.shuffle(L.floorSpots.filter(([x, z]) => Math.hypot(x - L.victim.x, z - L.victim.z) > 1.2));
    const surfaces = rng.shuffle(L.surfaces.slice());
    const searchables = rng.shuffle(L.searchables.slice());
    let weaponObj = null;
    const weaponEv = cs.evidence.find((e) => e.type === 'weapon');
    const printsEv = cs.evidence.find((e) => e.type === 'prints');
    const makeWeapon = () => {
      const w = P.weaponMesh(weaponEv.data.weapon);
      const box = new THREE.Box3().setFromObject(w);
      const hit = new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.25, box.getSize(tmpV).length() * 0.55), 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.copy(box.getCenter(tmpV2));
      w.add(hit);
      // UV pawprints on top
      const dec = uvDecal(T.fingerprintTex(hashId(cs.killer)), 0.2, 0.2);
      dec.rotation.x = -Math.PI / 2;
      dec.position.set(box.getCenter(tmpV2).x, box.max.y + 0.004, box.getCenter(tmpV2).z);
      w.add(dec);
      w.userData.decal = dec; w.userData.hit = hit;
      return w;
    };
    if (weaponEv.place === 'search' && searchables.length) {
      const s = searchables.shift();
      s.contents = weaponEv;
    } else {
      const d = 0.9 + rng.next() * 0.6, a = rng.next() * Math.PI * 2;
      weaponObj = makeWeapon();
      let wx = L.victim.x + Math.cos(a) * d, wz = L.victim.z + Math.sin(a) * d;
      if (this.blocked(wx, wz, 0.25)) { wx = L.victim.x + Math.cos(a + Math.PI) * d; wz = L.victim.z + Math.sin(a + Math.PI) * d; }
      if (this.blocked(wx, wz, 0.25) && floorSpots.length) [wx, wz] = floorSpots.shift();
      weaponObj.position.set(wx, 0, wz); weaponObj.rotation.y = rng.next() * 6;
      scene.add(weaponObj);
      this.registerWeapon(weaponObj, weaponEv, printsEv);
    }
    this.makeWeapon = makeWeapon;
    // footprints trail
    const fpEv = cs.evidence.find((e) => e.type === 'footprints');
    {
      const ex = L.exit, vx = L.victim.x, vz = L.victim.z;
      const dir = new THREE.Vector2(ex.x - vx, ex.z - vz); const len = dir.length(); dir.normalize();
      const n = Math.max(4, Math.min(7, Math.floor((len - 1.0) / 0.55)));
      const tex = T.footprintTex(byId(cs.killer).print);
      const ang = Math.atan2(dir.x, dir.y);
      const big = byId(cs.killer).size === 'big' ? 1.25 : byId(cs.killer).size === 'small' ? 0.85 : 1;
      const group = [];
      for (let i = 0; i < n; i++) {
        const side = i % 2 ? 1 : -1;
        const px = vx + dir.x * (0.9 + i * 0.55) + dir.y * side * 0.12, pz = vz + dir.y * (0.9 + i * 0.55) - dir.x * side * 0.12;
        const d = uvDecal(tex, 0.16 * big, 0.32 * big);
        d.rotation.set(-Math.PI / 2, 0, ang + Math.PI);
        d.position.set(px, 0.011, pz);
        scene.add(d);
        group.push(d);
      }
      for (const d of group) this.uvItems.push({ mesh: d, ev: fpEv, t: 0, group, label: '👣 TRAIL' });
    }
    // other evidence
    for (const ev of cs.evidence) {
      if (!['trace', 'fiber', 'snack', 'item', 'doc'].includes(ev.type)) continue;
      let place = ev.place;
      if (place === 'search' && !searchables.length) place = 'floor';
      if (place === 'surface' && !surfaces.length) place = 'floor';
      if (place === 'search') { searchables.shift().contents = ev; continue; }
      const obj = this.evidenceMesh(ev);
      if (place === 'surface') { const s = surfaces.shift(); obj.position.copy(s.p); obj.position.x += (rng.next() - 0.5) * 0.15; obj.position.z += (rng.next() - 0.5) * 0.15; }
      else { const sp = floorSpots.shift() || [L.victim.x + 1.4, L.victim.z + 1.0]; obj.position.set(sp[0], 0, sp[1]); }
      obj.rotation.y = rng.next() * 6;
      scene.add(obj);
      this.registerItem(obj, ev);
    }
    for (const s of L.searchables) for (const o of [s.obj]) this.addInter(o, { kind: 'search', s, prompt: 'Search ' + s.name });
    // ---------------- markers: arrow over the victim, ? over unsearched furniture, ring on the bump ----------------
    this.woundEv = cs.evidence.find((e) => e.type === 'wound');
    this.vprintsEv = vpEv;
    this.vArrow = marker('arrow', 0.42, true);
    scene.add(this.vArrow);
    this.bumpRing = marker('ring', 0.3, true);
    this.bumpRing.visible = false;
    scene.add(this.bumpRing);
    this.qMarks = [];
    const box = new THREE.Box3();
    for (const s of L.searchables) {
      box.setFromObject(s.obj);
      const m = marker('q', 0.3, false);
      const c = box.getCenter(new THREE.Vector3());
      m.position.set(c.x, box.max.y + 0.28, c.z);
      m.userData.y = m.position.y;
      scene.add(m);
      this.qMarks.push({ s, m });
    }
    // ---------------- viewmodel ----------------
    const vm = makeViewmodel();
    vm.setSleeve(S.robe); vm.setGavelSkin(S.gavel);
    this.vm = vm;
    UV.boost = owns('megauv');
    // ---------------- player ----------------
    this.player = { x: L.spawn.x, z: L.spawn.z, yaw: L.spawn.yaw, pitch: -0.12, bob: 0, vel: 0 };
    this.exam = null;
    this.examined = false;
    this.ctlT = -1;
    this.tutStep = cs.tutorial ? 1 : 0;
    this.ghostI = 0;
    this.prevFoundKey = 0;
  },

  hashId: (id) => hashId(id),
  blocked(x, z, r = RAD) {
    for (const c of this.L.colliders) if (x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r) return true;
    return false;
  },
  addInter(obj, data) {
    obj.userData.inter = data;
    obj.traverse((o) => { if (!o.userData.inter) o.userData.inter = data; });
    this.inter.push(obj);
  },
  removeInter(obj) { this.inter = this.inter.filter((o) => o !== obj); },
  evidenceMesh(ev) {
    let m;
    if (ev.type === 'trace') m = traceMesh(ev.data.covering, ev.data.coat);
    else if (ev.type === 'fiber') m = P.threadMesh(colorOf(ev.data.col));
    else if (ev.type === 'snack') m = P.crumbs(/wrapper/i.test(ev.name) ? '#e8b048' : '#d8a060');
    else if (ev.type === 'item') m = itemMesh(ev.data.item);
    else if (ev.type === 'doc') m = P.paperMesh(T.paperTex(ev.data.kind === 'receipt' ? 'receipt' : 'letter', ev.data.lines.slice(0, 4), ev.id, true), 0.18, 0.23);
    else m = P.grp(P.sph(0.04, '#fff'));
    m.scale.multiplyScalar(ev.type === 'doc' ? 1 : 1.6);
    const g = new THREE.Group(); g.add(m);
    // sparkle glint so tiny clues are findable
    const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: glintTex(), color: '#fff6c0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    glint.scale.setScalar(0.22); glint.position.y = 0.08;
    g.add(glint); g.userData.glint = glint;
    const hit = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 0.05; g.add(hit);
    return g;
  },
  registerItem(obj, ev) {
    this.items.push({ obj, ev });
    this.addInter(obj, { kind: 'evidence', ev, prompt: 'Pick up ' + ev.name.toLowerCase() });
  },
  registerWeapon(w, weaponEv, printsEv) {
    this.addInter(w, { kind: 'evidence', ev: weaponEv, prompt: 'Inspect ' + weaponEv.name.toLowerCase(), keep: true });
    this.uvItems.push({ mesh: w.userData.decal, ev: printsEv, t: 0, label: '🐾 PRINTS' });
    this.weaponObj = w;
  },

  // ------------------------------------------------------------------ enter / exit
  async enter() {
    setScene(this.scene);
    E.camera.add(this.vm.root);
    E.camera.near = 0.03; E.camera.updateProjectionMatrix();
    Input.wantLock = true;
    HUD.show('scene');
    HUD.clams(S.clams);
    this.updateCounter();
    this.applyCamera();
    UI.onFile = () => UI.openFile && UI.openFile();
    UI.onUV = () => this.toggleUV();
    UI.onUse = () => (this.exam ? this.endExam() : this.use());
    UI.onCourt = () => this.tryCourt();
    UI.onExamExit = () => this.endExam();
    this.offs = [
      Input.on('key', (c) => this.key(c)),
      Input.on('click', () => { if (!anyModal()) this.exam ? this.examClick() : this.use(); }),
      Input.on('rightclick', () => { if (!anyModal()) this.exam ? this.endExam() : this.toggleUV(); }),
      Input.on('tap', (x, y) => { if (!anyModal()) this.exam ? this.examClick() : this.use(true); }),
    ];
  },
  exit() {
    for (const o of this.offs || []) o();
    this.offs = [];
    E.camera.remove(this.vm.root);
    clearLabels(); clearTip(); controlsHint(false);
    HUD.hide();
    Input.wantLock = false;
    releaseLock();
    E.renderer.toneMappingExposure = 1.05;
  },
  dispose() {
    this.scene = null; this.L = null; this.inter = []; this.uvItems = []; this.items = [];
  },

  key(code) {
    if (anyModal()) return;
    if (code === 'KeyE' || code === 'Enter') this.exam ? this.endExam() : this.use();
    else if (code === 'KeyF') this.exam ? null : this.toggleUV();
    else if (code === 'KeyC') this.tryCourt();
    else if (code === 'Escape' && this.exam) this.endExam();
  },
  toggleUV(force) {
    const on = force ?? !this.vm.uvOn;
    if (on === this.vm.uvOn) return;
    this.vm.setUV(on);
    on ? sfx.uvOn() : sfx.uvOff();
    HUD.uv(on);
    if (on && this.tutStep === 4) this.tut(5);
    if (on) HUD.pulse('uv', false);
  },
  updateCounter() {
    const cs = G.cs, fk = foundKey(), tk = totalKey(), need = Math.min(4, tk);
    const ready = fk >= need;
    HUD.evidence(fk, tk, need);
    HUD.courtReady(ready);
    const labNew = found().some((e) => e.lab && !cs.suspects.some((sid) => G.lab[e.id + '|' + sid]));
    HUD.badge('file', labNew);
    if (this.exam) { this.examGoal(); return; }
    let file = false, court = false;
    if (!this.examined && !ready) HUD.goal('🔍', 'Examine ' + first(byId(cs.victim)));
    else if (!ready) HUD.goal('🐾', 'Find clues', true);
    else if (labNew && !Object.keys(G.lab).length) { HUD.goal('🔬', 'Match in the lab'); file = true; }
    else { HUD.goal('⚖️', 'Go to court', true); court = true; }
    HUD.pulse('file', file);
    HUD.pulse('court', court);
  },
  examGoal() {
    const w = this.woundEv, vp = this.vprintsEv;
    if (w && !w.found) HUD.goal('👆', isTouch ? 'Tap the bump' : 'Click the bump');
    else if (vp && !vp.found) HUD.goal('🔦', 'Find the glowing paw');
    else { HUD.goal('✅', 'Done!'); HUD.examDone(); }
  },

  // ------------------------------------------------------------------ evidence collection
  collect(ev, img) {
    if (!ev || ev.found) return false;
    ev.found = true;
    sfx.collect();
    toast(ev.name, evidenceImage(ev, G.cs));
    this.updateCounter();
    refreshCaseFile();
    UI.onEvidence && UI.onEvidence(ev);
    const fk = foundKey();
    if (this.tutStep && fk >= 4 && this.tutStep < 7) this.tut(7);
    if (fk === totalKey() && found().length === G.cs.evidence.length) setTimeout(() => { bigMsg('All clues found! 🏅', 1800, '#ffcf4a'); sfx.fanfare(); }, 600);
    return true;
  },

  use(touchPoint) {
    if (anyModal()) return;
    if (!Input.touch && !Input.aiming && Input.wantLock) { requestLock(); return; }
    const hit = touchPoint ? this.pick(Input.ndcX, Input.ndcY) : this.hover;
    if (!hit) return;
    const d = hit.data;
    if (d.kind === 'victim') return this.startExam();
    if (d.kind === 'ghost') return this.talkGhost();
    if (d.kind === 'search') return this.search(d.s);
    if (d.kind === 'evidence') {
      if (d.examOnly) return this.startExam();
      const ev = d.ev;
      if (ev.found) return;
      this.collect(ev);
      if (!d.keep) {
        const obj = hit.obj;
        this.removeInter(obj);
        tween(0.35, (k) => { obj.position.y += 0.02; obj.scale.setScalar(Math.max(0.01, 1 - k)); }).then(() => obj.parent && obj.parent.remove(obj));
        this.items = this.items.filter((i) => i.obj !== obj);
      } else if (ev.type === 'weapon' && this.tutStep && this.tutStep <= 4) this.tut(4);
    }
  },
  async search(s) {
    if (s.opened) return;
    s.opened = true;
    s.kind === 'drawer' || s.kind === 'oven' || s.kind === 'freezer' || s.kind === 'cooler' ? sfx.drawer() : sfx.search();
    await tween(0.5, (k) => s.open(k));
    if (!s.contents) { sfx.empty(); toast('Empty', null, '', 1100); return; }
    const ev = s.contents;
    s.contents = null;
    const pos = searchItemWorld(s);
    if (ev.type === 'weapon') {
      const w = this.makeWeapon();
      // place on the floor in front of the container
      const fwd = new THREE.Vector3(0, 0, 0.75).applyQuaternion(s.obj.quaternion);
      w.position.set(s.obj.position.x + fwd.x, 0, s.obj.position.z + fwd.z);
      w.rotation.y = Math.random() * 6;
      this.scene.add(w);
      this.registerWeapon(w, ev, G.cs.evidence.find((e) => e.type === 'prints'));
      sfx.discover();
      this.collect(ev);
      tip('🔦 Check it with UV', 3500);
      HUD.pulse('uv', !this.vm.uvOn);
      return;
    }
    const obj = this.evidenceMesh(ev);
    obj.position.copy(pos);
    this.scene.add(obj);
    sfx.discover();
    await tween(0.6, (k) => { obj.position.y = pos.y + k * 0.5; obj.rotation.y = k * 6; });
    this.collect(ev);
    await tween(0.3, (k) => obj.scale.setScalar(Math.max(0.01, 1 - k)));
    this.scene.remove(obj);
  },
  talkGhost() {
    const cs = G.cs;
    const line = cs.ghost[this.ghostI++ % cs.ghost.length];
    sfx.ghost();
    speak(line, { pitch: 1.5, rate: 0.8 });
    tip('👻 ' + line, 4000);
  },
  tryCourt() {
    if (anyModal()) return;
    const fk = foundKey(), tk = totalKey();
    if (fk < Math.min(4, tk)) { sfx.error(); toast(`🐾 ${fk}/${Math.min(4, tk)}`, null, '', 1500); HUD.nudgeGoal(); return; }
    this.onCourt && this.onCourt(fk, tk);
  },

  // ------------------------------------------------------------------ body exam (close-up)
  async startExam() {
    if (this.exam) return;
    sfx.whoosh();
    const h = this.victim.holder;
    const from = { p: E.camera.position.clone(), q: E.camera.quaternion.clone() };
    const camPos = new THREE.Vector3(0, 1.35, 0.75).applyMatrix4(h.matrixWorld);
    const look = new THREE.Vector3(0, 0.12, -0.12).applyMatrix4(h.matrixWorld);
    const m = new THREE.Matrix4().lookAt(camPos, look, new THREE.Vector3(0, 1, 0));
    const toQ = new THREE.Quaternion().setFromRotationMatrix(m);
    this.exam = { from, camPos, toQ, t: 0 };
    this.examined = true;
    HUD.exam(true);
    controlsHint(false);
    Input.wantLock = false;
    releaseLock();
    HUD.prompt(null);
    this.toggleUV(true);
    await tween(0.6, (k) => { E.camera.position.lerpVectors(from.p, camPos, k); E.camera.quaternion.slerpQuaternions(from.q, toQ, k); });
    this.exam.ready = true;
    this.vm.free = true;
    this.examGoal();
    if (this.tutStep && this.tutStep <= 3) this.tut(3);
  },
  async endExam() {
    if (!this.exam || !this.exam.ready) return;
    const ex = this.exam;
    ex.ready = false;
    this.toggleUV(false);
    const q0 = E.camera.quaternion.clone(), p0 = E.camera.position.clone();
    await tween(0.45, (k) => { E.camera.position.lerpVectors(p0, ex.from.p, k); E.camera.quaternion.slerpQuaternions(q0, ex.from.q, k); });
    this.exam = null;
    HUD.exam(false);
    this.vm.free = false;
    this.vm.right.rotation.set(0.06, 0.05, 0);
    Input.wantLock = true;
    requestLock();
    this.updateCounter();
    if (this.tutStep && this.tutStep <= 3) this.tut(4);
  },
  examClick() {
    if (!this.exam || !this.exam.ready) return;
    const hit = this.pick(Input.ndcX, Input.ndcY, true);
    if (hit && hit.data.kind === 'evidence' && hit.data.ev) {
      if (this.collect(hit.data.ev)) { shake(0.25); }
    }
  },

  // ------------------------------------------------------------------ picking
  pick(nx, ny, exam = false) {
    ray.setFromCamera({ x: nx, y: ny }, E.camera);
    ray.far = exam ? 4 : 2.7;
    const objs = [this.L.group, ...this.inter];
    const hits = ray.intersectObjects(objs, true);
    for (const h of hits) {
      if (h.object.isSprite) continue;
      let o = h.object, d = null;
      while (o) { if (o.userData.inter) { d = o.userData.inter; break; } if (o.userData.searchable) { const s = o.userData.searchable; d = { kind: 'search', s, prompt: 'Search ' + s.name }; break; } o = o.parent; }
      if (d) {
        if (d.examOnly && !exam) continue;
        if (exam && d.kind === 'victim') continue; // the body's hit box must not cover the bump
        let root = h.object; while (root.parent && !this.inter.includes(root)) root = root.parent;
        return { data: d, obj: this.inter.includes(root) ? root : h.object, point: h.point };
      }
      if (h.object.material && h.object.material.visible === false) continue;
      if (h.object.material && h.object.material.transparent && h.object.material.opacity < 0.5) continue;
      return null; // blocked by world geometry
    }
    return null;
  },

  // ------------------------------------------------------------------ tutorial
  tut(step) {
    if (!this.tutStep || step <= this.tutStep && step !== this.tutStep) return;
    this.tutStep = step;
    const t = {
      4: isTouch ? '🔦 Tap UV' : '🔦 Press F for UV',
      5: '🐾 Find glowing prints',
    }[step];
    if (step === 4) HUD.pulse('uv', true);
    if (step === 5) HUD.pulse('uv', false);
    if (t) tip(t, step === 5 ? 3500 : 0);
    else clearTip();
    this.updateCounter();
  },

  // ------------------------------------------------------------------ per-frame
  applyCamera() {
    const p = this.player;
    E.camera.position.set(p.x, EYE + Math.sin(p.bob) * 0.025, p.z);
    E.camera.rotation.set(p.pitch, p.yaw, 0, 'YXZ');
    E.camera.rotation.order = 'YXZ';
    E.camera.rotation.y = -p.yaw; E.camera.rotation.x = p.pitch;
    E.camera.updateMatrixWorld();
  },
  update(dt) {
    if (!this.scene) return;
    const p = this.player, L = this.L;
    // look
    const [dx, dy] = Input.consumeLook();
    if (!this.exam && !anyModal()) {
      p.yaw += dx * 0.0022; p.pitch -= dy * 0.0022;
      p.pitch = Math.max(-1.35, Math.min(1.2, p.pitch));
    }
    // move
    let moving = 0;
    if (!this.exam && !anyModal()) {
      const [mx, my] = moveVector();
      const sp = SPEED * (Input.down('ShiftLeft') ? 1.5 : 1);
      if (mx || my) {
        const sy = Math.sin(p.yaw), cy = Math.cos(p.yaw);
        const vx = (mx * cy + my * sy) * sp * dt, vz = (mx * sy - my * cy) * sp * dt;
        this.moveTo(p.x + vx, p.z, p.x, p.z);
        this.moveTo(p.x, p.z + vz, p.x, p.z);
        moving = Math.min(1, Math.hypot(mx, my));
        p.bob += dt * 9 * moving;
        this.stepAcc += Math.hypot(vx, vz);
        if (this.stepAcc > 0.62) { this.stepAcc = 0; sfx.step(); }
      }
    }
    if (!this.exam) this.applyCamera();
    // lighting dims when UV is on (makes the glow pop)
    const dim = 1 - this.vm.uvAmt * 0.62;
    for (const [l, i] of L.baseLights || []) l.intensity = i * dim;
    E.renderer.toneMappingExposure = 1.05 * (1 - this.vm.uvAmt * 0.5);
    // viewmodel
    if (this.exam && this.exam.ready) this.examLamp(dt);
    this.vm.update(dt, moving, E.camera);
    if (this.exam && this.exam.ready) this.examLampUV();
    syncUV(dt);
    // world updates
    for (const u of L.updaters) u(dt);
    if (this.sky) this.sky.update(dt);
    this.victim.rig.update(dt);
    this.ghost.userData.update(dt);
    // dizzy stars
    const hw = tmpV; this.victim.rig.bones.head.getWorldPosition(hw);
    const t = E.time;
    this.stars.children.forEach((s, i) => { const a = t * 2.4 + i * Math.PI / 2; s.position.set(hw.x + Math.cos(a) * 0.22, hw.y + 0.25 + Math.sin(a * 2) * 0.03, hw.z + Math.sin(a) * 0.22); s.rotation.set(-Math.PI / 2 + 0.4, 0, a * 2); });
    // glints
    for (const it of this.items) { const g = it.obj.userData.glint; if (g) { const k = (Math.sin(t * 3 + it.obj.position.x * 5) + 1) / 2; g.material.opacity = 0.25 + k * 0.75; g.scale.setScalar(0.12 + k * 0.14); } }
    // UV discoveries
    this.scanUV(dt);
    this.updateMarkers(t);
    if (this.ctlT >= 0 && !anyModal()) { this.ctlT += dt; if (this.ctlT > 8 || Math.hypot(p.x - L.spawn.x, p.z - L.spawn.z) > 1.2 || this.exam) { this.ctlT = -1; controlsHint(false); } }
    // hover prompt
    if (!this.exam && !anyModal()) {
      const hit = Input.touch || Input.aiming ? this.pick(0, 0) : null;
      this.hover = hit;
      if (hit) {
        const d = hit.data;
        let txt = d.prompt;
        if (d.kind === 'evidence' && d.ev && d.ev.found) txt = d.ev.name + ' ✔';
        if (d.kind === 'search' && d.s.opened) txt = d.s.name + ' ✔';
        HUD.prompt(txt);
      } else HUD.prompt(null);
      HUD.useBtn(!!hit);
      if (this.tutStep === 1 && Input.aiming) { this.tut(2); }
    }
    // tutorial: once prints found etc.
    if (this.tutStep === 7 && G.lab && Object.keys(G.lab).length) this.tut(8);
    // beacon (hint)
    if (this.beacon) { this.beacon.t -= dt; this.beacon.obj.material.opacity = Math.min(1, this.beacon.t) * (0.55 + Math.sin(t * 6) * 0.25); if (this.beacon.t <= 0 || this.beacon.ev.found) { this.scene.remove(this.beacon.obj); this.beacon = null; } }
  },
  showControls() { this.ctlT = 0; controlsHint(true); },
  updateMarkers(t) {
    const p = this.player, show = !this.exam && !anyModal();
    const vh = this.victim.holder.position;
    this.vArrow.visible = show && !this.examined;
    this.vArrow.position.set(vh.x, 1.05 + Math.sin(t * 3.2) * 0.07, vh.z);
    for (const q of this.qMarks) {
      const d = Math.hypot(q.m.position.x - p.x, q.m.position.z - p.z);
      q.m.visible = show && !q.s.opened && d < 6.5 && d > 0.6;
      if (q.m.visible) { q.m.material.opacity = Math.min(1, (6.5 - d) / 1.5); q.m.position.y = q.m.userData.y + Math.sin(t * 2.6 + q.m.position.x) * 0.04; }
    }
    const ring = this.bumpRing;
    ring.visible = !!(this.exam && this.exam.ready && this.woundEv && !this.woundEv.found);
    if (ring.visible) { this.bumpMesh.getWorldPosition(ring.position); const k = (Math.sin(t * 5) + 1) / 2; ring.scale.setScalar(0.24 + k * 0.1); ring.material.opacity = 1 - k * 0.5; }
  },
  moveTo(nx, nz, ox, oz) {
    const p = this.player, b = this.L.bounds;
    nx = Math.max(b.x0, Math.min(b.x1, nx)); nz = Math.max(b.z0, Math.min(b.z1, nz));
    if (!this.blocked(nx, nz)) { p.x = nx; p.z = nz; }
  },
  scanUV(dt) {
    const tmp = tmpV2;
    const placed = [];
    for (const u of this.uvItems) {
      const m = u.mesh;
      if (!m.parent) continue;
      m.getWorldPosition(tmp);
      const ex = uvExposure(tmp);
      if (u.ev && !u.ev.found && ex > 0.45) {
        // occlusion check
        const dir = tmp.clone().sub(UV.pos); const dist = dir.length(); dir.normalize();
        ray.set(UV.pos, dir); ray.far = dist + 0.2;
        const hits = ray.intersectObjects([this.L.group], true).filter((hh) => hh.object.material && hh.object.material.visible !== false && !hh.object.isSprite);
        const blockedBy = hits.length && hits[0].distance < dist - 0.25;
        if (!blockedBy && dist < (this.exam ? 3 : 3.6)) {
          u.t += dt;
          if (u.t > 0.35) {
            this.collect(u.ev);
            sfx.discover();
            for (const o of this.uvItems) if (o.ev === u.ev) o.mesh.material.uniforms.uFound.value = 1;
            this.flashT = 1;
            this.labelUntil = this.labelUntil || {};
            this.labelUntil[u.ev.id] = E.time + 4;
            if (u.ev.type === 'prints' && this.tutStep && this.tutStep < 6) this.tut(5);
          }
        }
      }
      // projected label for recently-found UV clues (like a forensic overlay)
      if (u.ev && this.labelUntil && this.labelUntil[u.ev.id] && (!u.group || u.group[0] === m)) {
        const vis = E.time < this.labelUntil[u.ev.id] || (ex > 0.3 && u.ev.found);
        const sp = tmp.clone().project(E.camera);
        const on = vis && sp.z < 1 && Math.abs(sp.x) < 1 && Math.abs(sp.y) < 1;
        const lx = (sp.x * 0.5 + 0.5) * E.w; let ly = (-sp.y * 0.5 + 0.5) * E.h;
        if (on) { for (let k = 0; k < 4; k++) { const c = placed.find((q) => Math.abs(q[0] - lx) < 220 && Math.abs(q[1] - ly) < 26); if (!c) break; ly = c[1] + 28; } placed.push([lx, ly]); }
        setLabel(u.ev.id, u.label, lx, ly, on, u.ev.found ? 'found' : '');
      }
    }
    // clue sniffer: twinkle near hidden UV clues
    if (owns('sniffer')) for (const u of this.uvItems) if (!u.ev.found && u.mesh.parent) { u.mesh.getWorldPosition(tmp); const d = tmp.distanceTo(E.camera.position); u.mesh.material.uniforms.uFlash.value = d < 3.2 ? (Math.sin(E.time * 4) * 0.5 + 0.5) * 0.18 : 0; }
  },
  // exam mode: lamp follows the cursor
  examLamp() {
    const vm = this.vm;
    const nx = Input.ndcX, ny = Input.ndcY;
    vm.right.position.set(0.05 + nx * 0.28, -0.22 + ny * 0.14, -0.42);
    ray.setFromCamera({ x: nx, y: ny }, E.camera);
    ray.far = 5;
    const hits = ray.intersectObjects([this.victim.holder, this.L.floor], true).filter((h) => h.object.material && h.object.material.visible !== false && !h.object.isSprite);
    this.examTarget = hits.length ? hits[0].point.clone() : ray.ray.at(1.4, new THREE.Vector3());
    // aim lamp at target
    const local = E.camera.worldToLocal(this.examTarget.clone());
    const dir = local.sub(vm.right.position).normalize();
    vm.right.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), dir);
    const hit = this.pick(nx, ny, true);
    HUD.prompt(hit && hit.data.kind === 'evidence' ? (hit.data.ev.found ? hit.data.ev.name + ' ✔' : hit.data.prompt) : null, 'CLICK');
  },
  examLampUV() {
    this.vm.lens.getWorldPosition(UV.pos);
    UV.dir.copy(this.examTarget).sub(UV.pos).normalize();
    UV.on = this.vm.uvAmt;
  },
  showBeacon(ev) {
    // find where the clue is
    let pos = null;
    for (const u of this.uvItems) if (u.ev === ev) { pos = u.mesh.getWorldPosition(new THREE.Vector3()); break; }
    if (!pos) for (const it of this.items) if (it.ev === ev) { pos = it.obj.position.clone(); break; }
    if (!pos) for (const s of this.L.searchables) if (s.contents === ev) { pos = s.obj.position.clone(); break; }
    if (!pos) return false;
    if (this.beacon) this.scene.remove(this.beacon.obj);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 6, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#ffcf4a', transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.position.set(pos.x, 3, pos.z);
    this.scene.add(m);
    this.beacon = { obj: m, t: 25, ev };
    return true;
  },
};

function hashId(id) { return hashStr(id) % 997 + 1; }
let _glint;
function glintTex() {
  if (_glint) return _glint;
  _glint = T.canvasTex('glint', 64, 64, (x, w, h) => {
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.2, 'rgba(255,240,180,0.6)'); g.addColorStop(1, 'rgba(255,240,180,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,0.9)'; x.fillRect(31, 2, 2, 60); x.fillRect(2, 31, 60, 2);
  }, { repeat: false });
  return _glint;
}
