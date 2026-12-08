// Courtroom: defendants are escorted in one by one, the judge questions them,
// presents evidence, stares them down, and finally brings down the gavel.
import * as THREE from 'three';
import { E, setScene, tween, shake, gameWait } from '../engine/core.js';
import { Input, isTouch } from '../engine/input.js';
import { buildCourtroom } from '../world/courtroom.js';
import { makeViewmodel } from '../world/hands.js';
import { makeRig } from '../charsdf/client.js';
import { G, stareUnlocked, bestLab, byId } from './session.js';
import { first, confession, innocentCry, gloat } from './casegen.js';
import { RNG } from './rng.js';
import { S } from './state.js';
import { h, $, esc, HUD, toast, anyModal, bigMsg, UI, uiLayer, tip, clearTip } from '../ui/ui.js';
import { presentPicker, caseFileOpen } from '../ui/casefile.js';
import { evidenceImage } from '../ui/portraits.js';
import { verdictStamp } from '../ui/screens.js';
import { sfx, speak, musicDuck, playMusic } from '../audio/audio.js';

const texLoader = new THREE.TextureLoader();
const angDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const tmp = new THREE.Vector3();

export const Court = {
  async build(cs, onProgress) {
    const C = buildCourtroom();
    this.C = C;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#2a1c14');
    scene.add(C.group);
    this.scene = scene;
    this.rigs = {};
    const ids = cs.suspects;
    let n = 0;
    const total = ids.length + 1;
    const tick = () => onProgress && onProgress(++n / total);
    // defendants (hi-res)
    await Promise.all(ids.map(async (sid) => { const r = await makeRig(sid, 0); r.root.visible = false; scene.add(r.root); this.rigs[sid] = r; tick(); }));
    // officer
    this.officer = await makeRig('biscuit', 1);
    this.officer.root.position.copy(C.officerIdle);
    this.officer.root.rotation.y = Math.PI * 0.85;
    scene.add(this.officer.root);
    tick();
    // audience + jury (low-res crowd)
    const rng = new RNG(cs.seed ^ 0xa11);
    const crowdIds = rng.shuffle(cs.extras).slice(0, C.audience.length > 9 ? 9 : C.audience.length);
    const juryIds = rng.shuffle(cs.extras.filter((i) => !crowdIds.includes(i))).slice(0, C.jury.length);
    this.crowd = [];
    const spots = rng.shuffle(C.audience).slice(0, crowdIds.length);
    await Promise.all(crowdIds.map(async (id, i) => {
      const r = await makeRig(id, 2, { noAcc: false });
      r.root.position.copy(spots[i]); r.root.rotation.y = Math.PI;
      scene.add(r.root); this.crowd.push(r);
    }));
    await Promise.all(juryIds.map(async (id, i) => {
      const r = await makeRig(id, 2);
      r.root.position.copy(C.jury[i]); r.root.rotation.y = -Math.PI / 2;
      scene.add(r.root); this.crowd.push(r);
    }));
    for (const r of this.crowd) { r.lookTarget = C.standPos.clone().add(new THREE.Vector3(0, 1.0, 0)); r.t = Math.random() * 10; }
    // viewmodel with gavel
    this.vm = makeViewmodel();
    this.vm.setTool('gavel');
    this.vm.setSleeve(S.robe); this.vm.setGavelSkin(S.gavel);
    this.look = { x: 0, y: 0 };
    this.baseFov = E.camera.aspect < 1 ? 64 : 52;
    this.fov = this.baseFov;
    this.current = null;
    this.busy = false;
    this.walkers = [];
    this.confetti = null;
  },

  async enter() {
    setScene(this.scene);
    E.camera.add(this.vm.root);
    Input.wantLock = false;
    HUD.show('court');
    HUD.setCase(G.cs);
    HUD.clams(S.clams);
    this.ui = h('div', { id: 'court-ui' });
    this.ui.innerHTML = `<div id="plate" class="hidden"></div><div id="opts"></div><div id="sub" class="hidden"></div>
      <div id="bpm" class="hidden"><div class="h"><span>♥ LIE-O-METER</span><span class="v">--</span></div><canvas width="200" height="46"></canvas></div>
      <div class="court-side"><div style="display:flex;gap:8px"><button class="btn cy sm pe" id="c-file">📁 Case File <span class="kbd">TAB</span></button></div><div id="c-defs" style="display:flex;gap:6px"></div></div>`;
    uiLayer().prepend(this.ui);
    document.getElementById('ui').classList.add('court');
    $('#c-file', this.ui).onclick = () => UI.openFile && UI.openFile();
    this.bpm = { v: 0, target: 72, hist: new Array(100).fill(0.5), ph: 0 };
    this.renderDefs();
    this.offs = [Input.on('key', (c) => this.key(c))];
    this.placeCamera(1);
    G.phase = 'court';
    playMusic('court');
    // opening
    this.busy = true;
    this.say('BAILIFF BISCUIT', 'All rise! The Crooked Cove Court is now in session! Bringing in the first defendant!', this.officer, 'normal');
    await gameWait(2.2);
    await this.bringIn(G.cs.suspects[0]);
    this.busy = false;
    if (G.cs.tutorial) tip(isTouch ? 'Tap a question to ask it. Ask all three to unlock the STARE DOWN! Then pick the culprit in the Case File.' : 'Ask questions with 1-3. Ask all three to unlock the STARE DOWN! Press E to present evidence. Deliver the verdict in the Case File (TAB).', 8000);
    this.showOptions();
  },
  exit() {
    for (const o of this.offs || []) o();
    this.offs = [];
    E.camera.remove(this.vm.root);
    if (this.ui) this.ui.remove();
    this.ui = null;
    document.getElementById('ui').classList.remove('court');
    HUD.hide();
    clearTip();
    E.camera.fov = E.fovBase; E.camera.updateProjectionMatrix();
  },
  dispose() { this.scene = null; this.rigs = {}; this.crowd = []; },

  key(code) {
    if (anyModal() || this.busy) return;
    const opt = this.opts && this.opts.find((o) => o.key === code);
    if (opt) this.pick(opt);
  },

  // ------------------------------------------------------------------ camera
  resize(w, h) {
    this.baseFov = h > w ? 64 : 52;
    this.fov = this.baseFov - (this.zoomIn || 0) * 22;
  },
  placeCamera(k = 0.1) {
    const C = this.C;
    // on tall screens aim a little lower so the defendant sits above the question panel
    const tgt = C.standPos.clone().add(new THREE.Vector3(0, E.camera.aspect < 1 ? 0.8 : 1.05, 0));
    if (this.focus) tgt.copy(this.focus);
    E.camera.position.copy(C.judgeCam);
    if (this.zoomIn) E.camera.position.lerp(tgt, this.zoomIn * 0.35);
    E.camera.lookAt(tgt);
    E.camera.rotateY(-this.look.x * 0.07);
    E.camera.rotateX(this.look.y * 0.04);
    E.camera.fov = this.fov;
    E.camera.updateProjectionMatrix();
  },

  // ------------------------------------------------------------------ escorting
  async walk(rig, path, speed = 1.25, state = 'walk', follower = null) {
    rig.state = state;
    if (follower) follower.state = 'walk';
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i];
      const len = a.distanceTo(b);
      const dur = len / speed;
      const yaw = Math.atan2(b.x - a.x, b.z - a.z);
      await tween(dur, (k) => {
        rig.root.position.lerpVectors(a, b, k);
        rig.root.rotation.y += angDiff(yaw, rig.root.rotation.y) * 0.25;
        if (follower) {
          const back = new THREE.Vector3(-Math.sin(yaw) * 0.75, 0, -Math.cos(yaw) * 0.75);
          follower.root.position.copy(rig.root.position).add(back).setY(0);
          follower.root.rotation.y = yaw;
        }
      }, (t) => t);
    }
    rig.state = 'idle';
    if (follower) follower.state = 'idle';
  },
  async bringIn(sid) {
    const C = this.C, rig = this.rigs[sid];
    this.hideOptions();
    rig.root.visible = true;
    rig.root.position.copy(C.walkIn[0]);
    rig.setExpression('normal'); rig.nervous = 0; rig.talking = false;
    rig.lookTarget = null;
    sfx.drawer();
    await this.walk(rig, C.walkIn, 2.0, 'cuffed', this.officer);
    await tween(0.4, (k) => { rig.root.rotation.y += angDiff(Math.PI, rig.root.rotation.y) * k; });
    rig.root.rotation.y = Math.PI;
    rig.state = 'crossed';
    rig.lookTarget = E.camera.position;
    this.current = sid;
    if (!S.met.includes(sid)) S.met.push(sid);
    // officer steps aside
    const op = this.officer.root.position.clone();
    await this.walk(this.officer, [op, C.officerIdle], 2.2);
    this.officer.root.rotation.y = Math.PI * 0.85;
    this.officer.lookTarget = rig.root.position.clone().add(new THREE.Vector3(0, 1, 0));
    this.renderPlate();
    this.renderDefs();
    setTimeout(() => { if (this.current === sid && rig.state === 'crossed') rig.state = 'idle'; }, 2500);
  },
  async sendOut(sid) {
    const C = this.C, rig = this.rigs[sid];
    this.hideOptions();
    $('#plate', this.ui).classList.add('hidden');
    clearInterval(this.typeT); $('#sub', this.ui).classList.add('hidden'); $('#bpm', this.ui).classList.add('hidden'); this.bpm.target = 72;
    rig.lookTarget = null;
    const path = [rig.root.position.clone(), ...C.walkIn.slice(0, -1).reverse()];
    const opath = [this.officer.root.position.clone(), rig.root.position.clone().add(new THREE.Vector3(-0.6, 0, 0.3)).setY(0)];
    await this.walk(this.officer, opath, 2.4);
    await this.walk(rig, path, 2.3, 'cuffed', this.officer);
    rig.root.visible = false;
    this.officer.root.position.copy(C.walkIn[0]);
    this.current = null;
  },
  async call(sid) {
    if (this.busy || sid === this.current) return;
    this.busy = true;
    if (this.current) await this.sendOut(this.current);
    await this.bringIn(sid);
    this.busy = false;
    this.showOptions();
  },

  // ------------------------------------------------------------------ dialogue
  say(who, text, rig, expr, bpm) {
    const sub = $('#sub', this.ui);
    sub.classList.remove('hidden');
    const dur = speak(text, rig && rig.def.voice ? rig.def.voice : { pitch: 1, rate: 1 });
    if (rig) { rig.talking = true; if (expr) rig.setExpression(expr); }
    let i = 0;
    const full = text;
    clearInterval(this.typeT);
    this.typeT = setInterval(() => {
      i += 2;
      sub.innerHTML = `<b>${esc(who)}:</b> ${esc(full.slice(0, i))}`;
      if (i % 6 === 0) sfx.typeTick();
      if (i >= full.length) clearInterval(this.typeT);
    }, 22);
    const t = Math.max(1.6, dur, full.length * 0.035);
    clearTimeout(this.talkT);
    this.talkT = setTimeout(() => { if (rig) { rig.talking = false; } }, t * 1000);
    if (bpm) this.setBpm(bpm);
    return gameWait(Math.min(t + 0.3, 6));
  },
  setBpm(v) { $('#bpm', this.ui).classList.remove('hidden'); this.bpm.target = v; },

  renderPlate() {
    const sid = this.current; if (!sid) return;
    const s = byId(sid);
    const idx = G.cs.suspects.indexOf(sid) + 1;
    const p = $('#plate', this.ui);
    p.classList.remove('hidden');
    p.innerHTML = `<div class="k">DEFENDANT ${idx}/${G.cs.suspects.length}</div><div class="t">${esc(s.name)}</div><div class="s">"${esc(s.alias)}" · ${esc(s.species)} · ${esc(s.job)}</div>`;
  },
  renderDefs() {
    const d = $('#c-defs', this.ui);
    d.innerHTML = '';
    for (const sid of G.cs.suspects) {
      const b = h('button', { class: 'pe', title: 'Call ' + byId(sid).name, style: `width:54px;height:54px;border-radius:10px;border:2px solid ${sid === this.current ? 'var(--gold)' : 'rgba(255,255,255,.15)'};padding:0;overflow:hidden;background:#111;opacity:${sid === this.current ? 1 : 0.8}` });
      b.innerHTML = `<img src="${G.portraits[sid] || ''}" style="width:100%;height:100%;object-fit:cover">`;
      b.onclick = () => this.call(sid);
      d.append(b);
    }
  },
  hideOptions() { const o = $('#opts', this.ui); if (o) o.innerHTML = ''; this.opts = []; },
  showOptions() {
    const sid = this.current;
    if (!sid) return;
    const cs = G.cs, asked = G.asked[sid];
    const unlocked = stareUnlocked(sid);
    const idx = cs.suspects.indexOf(sid);
    const nextSid = cs.suspects[(idx + 1) % cs.suspects.length];
    this.opts = [
      { key: 'Digit1', n: '1', text: `Where were you at ${cs.time}?`, act: 'alibi', used: asked.has('alibi') },
      { key: 'Digit2', n: '2', text: `Do you know ${first(byId(cs.victim))}? (show photo)`, act: 'know', used: asked.has('know') },
      { key: 'Digit3', n: '3', text: 'What did you have for dinner?', act: 'snack', used: asked.has('snack') },
      { key: 'KeyE', n: 'E', text: 'Present evidence...', act: 'present' },
      { key: 'Digit4', n: unlocked ? '4' : '🔒', text: unlocked ? 'STARE DOWN' : 'Stare Down (Locked — ask all 3 questions)', act: 'stare', locked: !unlocked, cls: 'stare', used: G.stareUsed[sid] },
      { key: 'KeyN', n: 'N', text: `Next defendant: ${first(byId(nextSid))} ▸`, act: 'next', sid: nextSid },
    ];
    const box = $('#opts', this.ui);
    box.innerHTML = '';
    for (const o of this.opts) {
      const b = h('button', { class: 'opt' + (o.locked ? ' locked' : '') + (o.used ? ' used' : '') + (o.cls ? ' ' + o.cls : '') });
      b.innerHTML = `<span class="num">${o.n}</span><span>${esc(o.text)}${o.used ? ' ✓' : ''}</span>`;
      b.onclick = () => this.pick(o);
      box.append(b);
    }
  },
  async pick(o) {
    if (this.busy || !this.current) return;
    if (o.locked) { sfx.error(); toast('Ask all 3 questions — or present matching evidence — to unlock the Stare Down!', null, 'LOCKED', 2200); return; }
    const sid = this.current, rig = this.rigs[sid], s = byId(sid), cs = G.cs, T = cs.testimony[sid];
    const who = 'DEFENDANT';
    this.busy = true;
    this.hideOptions();
    const guilty = sid === cs.killer;
    if (o.act === 'alibi') {
      G.asked[sid].add('alibi'); G.revealed[sid].alibi = T.alibi;
      await this.say(who, T.alibi, rig, guilty ? 'shock' : 'normal', T.bpm.alibi);
      if (guilty) rig.nervous = 0.6;
    } else if (o.act === 'know') {
      G.asked[sid].add('know'); G.revealed[sid].know = T.know;
      this.vm.showCard(texLoader.load(G.victimPortrait), true);
      await gameWait(0.5);
      await this.say(who, T.know, rig, guilty ? 'angry' : 'sad', T.bpm.know);
      this.vm.showCard(null, false);
    } else if (o.act === 'snack') {
      G.asked[sid].add('snack'); G.revealed[sid].snack = true;
      await this.say(who, T.snack, rig, 'happy', T.bpm.snack);
    } else if (o.act === 'present') {
      const ev = await presentPicker(this.ui);
      if (ev) {
        G.presented[sid].add(ev.id);
        this.vm.showCard(texLoader.load(evidenceImage(ev, cs)), true);
        await gameWait(0.4);
        const mine = ev.owner === sid;
        const line = cs.present(sid, ev);
        if (mine && guilty) { rig.nervous = 1; sfx.gasp(); }
        await this.say(who, line, rig, mine && guilty ? 'shock' : mine ? 'blush' : 'normal', mine && guilty ? 150 + Math.round(Math.random() * 25) : mine ? 95 : 70 + Math.round(Math.random() * 15));
        this.vm.showCard(null, false);
        if (mine && !guilty) G.revealed[sid].alibi = G.revealed[sid].alibi || 'Explained their ' + ev.short + ' (was there earlier).';
      }
    } else if (o.act === 'stare') {
      G.stareUsed[sid] = true;
      sfx.sting(); musicDuck(true);
      this.zoomTo(1);
      rig.nervous = 1; rig.setExpression('shock');
      for (let i = 0; i < 3; i++) setTimeout(() => sfx.heartbeat(), i * 650);
      await gameWait(1.8);
      G.revealed[sid].stare = T.stare;
      await this.say(who, T.stare, rig, guilty ? 'shock' : 'sad', T.bpm.stare);
      this.zoomTo(0); musicDuck(false);
      rig.nervous = guilty ? 0.8 : 0.2;
    } else if (o.act === 'next') {
      this.busy = false;
      return this.call(o.sid);
    }
    rig.setExpression('normal');
    this.busy = false;
    if (this.current === sid) this.showOptions();
    UI.onCourtAction && UI.onCourtAction(o.act, sid);
  },
  zoomTo(z) {
    const from = this.zoomIn || 0;
    tween(0.6, (k) => { this.zoomIn = from + (z - from) * k; this.fov = this.baseFov - this.zoomIn * 22; });
  },

  // ------------------------------------------------------------------ verdict
  async verdict(sid) {
    while (this.busy) await gameWait(0.2);
    this.busy = true;
    clearTip();
    const cs = G.cs;
    if (this.current !== sid) { if (this.current) await this.sendOut(this.current); await this.bringIn(sid); }
    this.hideOptions();
    const rig = this.rigs[sid];
    await this.say('JUDGE', `The court finds ${byId(sid).name}...`, null, null);
    for (let i = 0; i < 3; i++) {
      this.vm.slam();
      await gameWait(0.32);
      S.gavel === 'chicken' ? sfx.squeak() : sfx.gavel();
      shake(0.9);
      await gameWait(0.25);
    }
    const unstamp = verdictStamp('GUILTY!', false);
    await gameWait(1.4);
    unstamp();
    const win = sid === cs.killer;
    if (win) {
      sfx.gasp();
      rig.state = 'angry'; rig.setExpression('angry');
      await this.say('CULPRIT', confession(cs), rig, 'angry', 170);
      sfx.cheer();
      for (const r of this.crowd) { r.state = 'cheer'; r.setExpression('happy'); }
      this.spawnConfetti();
      bigMsg('CASE CLOSED! 🎉', 2000, '#5be08a');
      await this.walk(this.officer, [this.officer.root.position.clone(), rig.root.position.clone().add(new THREE.Vector3(-0.7, 0, 0.2)).setY(0)], 1.8);
      const path = [rig.root.position.clone(), ...this.C.walkIn.slice(0, -1).reverse()];
      await this.walk(rig, path, 1.4, 'cuffed', this.officer);
      rig.root.visible = false;
    } else {
      sfx.boo();
      rig.state = 'sad'; rig.setExpression('sad');
      for (const r of this.crowd) r.setExpression('shock');
      await this.say('DEFENDANT', innocentCry(sid), rig, 'sad', 88);
      sfx.sad();
      // the real culprit gloats
      const k = cs.killer, krig = this.rigs[k];
      this.current = null;
      await this.revealCulprit(k);
    }
    this.busy = false;
    return win;
  },
  async revealCulprit(k) {
    const el = h('div', { class: 'screen dim' });
    el.innerHTML = `<div class="panel res"><div style="font-family:var(--mono);letter-spacing:3px;color:var(--gold)">MEANWHILE...</div><h1>The real culprit escapes!</h1>
      <div class="mugrow" style="justify-content:center"><img src="${G.portraits[k] || ''}" style="width:120px;height:120px"><div><div style="font-weight:900;font-size:22px">${esc(byId(k).name)}</div><div style="color:var(--dim)">"${esc(byId(k).alias)}"</div></div></div>
      <div class="sub" style="font-size:17px;color:#fff">"${esc(gloat(G.cs))}"</div></div>`;
    uiLayer().append(el);
    speak(gloat(G.cs), byId(k).voice);
    await gameWait(3.6);
    el.remove();
  },
  spawnConfetti() {
    const n = 500;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), vel = [];
    const pal = ['#ff4f6a', '#ffcf4a', '#46d9ff', '#5be08a', '#c58bff', '#ffffff'].map((c) => new THREE.Color(c));
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 10; pos[i * 3 + 1] = 4 + Math.random() * 3; pos[i * 3 + 2] = -2 + Math.random() * 7;
      const c = pal[i % pal.length]; col.set([c.r, c.g, c.b], i * 3);
      vel.push((Math.random() - 0.5) * 0.4, -0.6 - Math.random() * 0.8, (Math.random() - 0.5) * 0.4);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.07, vertexColors: true }));
    this.scene.add(pts);
    this.confetti = { pts, vel, t: 0 };
  },

  // ------------------------------------------------------------------ per-frame
  update(dt) {
    if (!this.scene) return;
    // parallax look with mouse
    if (!anyModal() && !caseFileOpen()) {
      const tx = Input.touch ? 0 : Input.ndcX, ty = Input.touch ? 0 : Input.ndcY;
      this.look.x += (tx - this.look.x) * Math.min(1, dt * 3);
      this.look.y += (ty - this.look.y) * Math.min(1, dt * 3);
    }
    this.placeCamera();
    for (const u of this.C.updaters) u(dt, E.time);
    for (const id in this.rigs) if (this.rigs[id].root.visible) this.rigs[id].update(dt);
    this.officer.update(dt);
    for (const r of this.crowd) r.update(dt);
    this.vm.update(dt, 0, E.camera);
    // BPM monitor
    const b = this.bpm;
    if (b && this.ui) {
      b.v += (b.target - b.v) * Math.min(1, dt * 2);
      b.target += (72 - b.target) * dt * 0.05;
      b.ph += dt * b.v / 60;
      const beat = b.ph % 1;
      const y = beat < 0.08 ? 0.5 - Math.sin(beat / 0.08 * Math.PI) * 0.45 : beat < 0.14 ? 0.5 + Math.sin((beat - 0.08) / 0.06 * Math.PI) * 0.2 : 0.5;
      b.hist.push(y); b.hist.shift();
      const cv = this.ui.querySelector('#bpm canvas');
      if (cv) {
        const x = cv.getContext('2d');
        const hi = b.v > 115;
        x.clearRect(0, 0, 200, 46);
        x.strokeStyle = hi ? '#ff4f6a' : '#5be08a'; x.lineWidth = 2; x.beginPath();
        b.hist.forEach((v, i) => { const px = i * 2, py = v * 46; i ? x.lineTo(px, py) : x.moveTo(px, py); });
        x.stroke();
        const el = $('#bpm', this.ui); el.classList.toggle('hi', hi);
        $('#bpm .v', this.ui).textContent = Math.round(b.v) + ' BPM';
      }
    }
    if (this.confetti) {
      const c = this.confetti, p = c.pts.geometry.attributes.position.array;
      c.t += dt;
      for (let i = 0; i < c.vel.length / 3; i++) { p[i * 3] += (c.vel[i * 3] + Math.sin(c.t * 3 + i) * 0.3) * dt; p[i * 3 + 1] += c.vel[i * 3 + 1] * dt; p[i * 3 + 2] += c.vel[i * 3 + 2] * dt; if (p[i * 3 + 1] < 0.02) p[i * 3 + 1] = 0.02; }
      c.pts.geometry.attributes.position.needsUpdate = true;
    }
  },
};
