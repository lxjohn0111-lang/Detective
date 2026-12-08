// Guilty Paws — boot + game flow. Loads straight into Case #1 (no menus until the player leaves a case).
import * as THREE from 'three';
import { E, initEngine, setMode, setScene, wait, disposeTree } from './engine/core.js';
import { buildCourtroom } from './world/courtroom.js';
import { Input, initInput, requestLock, releaseLock, isTouch } from './engine/input.js';
import { CG } from './sdk.js';
import { initAudio, playMusic, sfx, setAdMute, resumePending } from './audio/audio.js';
import { S, loadSave, save, todayKey } from './game/state.js';
import { G, resetSession, found, foundKey, totalKey } from './game/session.js';
import { generateCase, tutorialCase, byId } from './game/casegen.js';
import { hashStr } from './game/rng.js';
import { Crime } from './game/crime.js';
import { Court } from './game/court.js';
import { prefetch } from './charsdf/client.js';
import { initUI, UI, showLoading, setLoading, hideLoading, caseIntro, fade, toast, confirmBox, anyModal, tip } from './ui/ui.js';
import { toggleCaseFile, caseFileOpen, closeCaseFile, refreshCaseFile } from './ui/casefile.js';
import { showResults, showBoard, showPause, applySettings } from './ui/screens.js';
import { portrait } from './ui/portraits.js';

let busy = false;
const inCase = () => E.mode === Crime || E.mode === Court;

async function boot() {
  initEngine(document.body);
  initInput(E.renderer.domElement);
  initUI();
  showLoading();
  setLoading(0.05, 'Waking up the judge...');
  // CrazyGames SDK: the save lives in its data module, so wait for init before loading progress.
  // Off-platform (no SDK script) this resolves at once; a hung init can't block the game forever.
  await Promise.race([CG.init(), wait(window.CrazyGames && window.CrazyGames.SDK ? 15000 : 0)]);
  CG.loadingStart();
  loadSave();
  applySettings();
  bindGlobal();
  const cs = !S.tutorialDone ? tutorialCase() : generateCase(S.caseN, { busted: S.busted });
  await loadCase(cs, (p, t) => setLoading(0.1 + p * 0.88, t));
  CG.loadingStop();
  hideLoading();
  await startCase();
}

// ------------------------------------------------------------------ case lifecycle
async function loadCase(cs, progress) {
  resetSession(cs);
  prefetch(cs.suspects, 1);
  prefetch([cs.victim], 0);
  progress && progress(0.05, 'Dusting for pawprints...');
  await Crime.build(cs);
  progress && progress(0.55, 'Snapping mugshots...');
  let n = 0;
  await Promise.all(cs.suspects.map(async (sid) => { G.portraits[sid] = await portrait(sid, { lod: 1 }); progress && progress(0.55 + (++n / cs.suspects.length) * 0.35, 'Snapping mugshots...'); }));
  G.victimPortrait = await portrait(cs.victim, { lod: 1, expr: 'shock' });
  for (const s of cs.suspects) if (!S.met.includes(s)) S.met.push(s);
  // warm the court rigs in the background
  prefetch(cs.suspects, 0);
  progress && progress(1, 'Ready!');
}

async function startCase() {
  await setMode(Crime);
  Input.wantLock = false; // wait until the intro card is dismissed
  playMusic('scene');
  await caseIntro(G.cs, G.victimPortrait);
  resumePending();
  playMusic('scene');
  Input.wantLock = true;
  requestLock();
  CG.gameplayStart();
  if (G.cs.tutorial) tip(isTouch ? 'Drag the left side to walk, the right side to look. Find clues around the victim!' : 'Move with WASD, look with the mouse. Find clues around the victim!', 6000);
}

async function goToCourt(fk, tk) {
  if (busy) return;
  if (fk < tk) {
    const ok = await confirmBox('Head to court?', `You found <b>${fk}/${tk}</b> key clues. The trial starts now — you can't come back to the scene!`, 'To court! ⚖️', 'Keep searching');
    if (!ok) return;
  }
  busy = true;
  releaseLock();
  await fade(true, 500);
  Crime.exit();
  showLoading();
  setLoading(0.1, 'Court is now in session...');
  await Court.build(G.cs, (p) => setLoading(0.1 + p * 0.9));
  disposeRigScene(Crime.scene);
  if (Crime.vm) disposeTree(Crime.vm.root);
  Crime.dispose();
  hideLoading();
  E.mode = Court;
  const entering = Court.enter(); // sets the scene synchronously, then plays the opening
  await fade(false, 400);
  busy = false;
  await entering;
}

async function deliverVerdict(sid) {
  if (busy) return;
  busy = true;
  const win = await Court.verdict(sid);
  CG.gameplayStop();
  if (win) CG.happytime();
  const cs = G.cs;
  const fk = foundKey(), tk = totalKey();
  const stars = win ? 1 + (fk / tk >= 0.8 ? 1 : 0) + (G.hints === 0 ? 1 : 0) : 0;
  const clams = win ? Math.round((100 + 15 * found().length + 40 * (stars - 1) + Math.min(100, 10 * S.streak)) * (cs.daily ? 2 : 1)) : 25;
  const xp = win ? 120 + 20 * found().length + 60 * stars : 40;
  const xpBefore = S.xp;
  S.clams += clams; S.xp += xp;
  if (win) { S.solved++; S.streak++; S.bestStreak = Math.max(S.bestStreak, S.streak); if (!S.busted.includes(cs.killer)) S.busted.push(cs.killer); }
  else { S.failed++; S.streak = 0; }
  if (cs.daily) { if (win) S.daily = { date: todayKey(), done: true }; }
  else if (win) S.caseN = Math.max(S.caseN, cs.n + 1);
  S.tutorialDone = true;
  const key = cs.daily ? 'd' + todayKey() : String(cs.n);
  S.stars[key] = Math.max(S.stars[key] || 0, stars);
  S.totalStars = Object.values(S.stars).reduce((a, b) => a + b, 0);
  save(true);
  const res = await showResults({
    win, n: cs.n, stars, clams, xp, xpBefore, xpAfter: S.xp,
    sub: win ? `${byId(cs.killer).name} is going to the slammer!` : `You convicted ${byId(sid).name}, but the real culprit was ${byId(cs.killer).name}.`,
    checks: [[win, 'Correct verdict'], [fk / tk >= 0.8, `Found 80% of key clues (${fk}/${tk})`], [G.hints === 0, 'Solved without hints']],
    culprit: cs.killer, culpritImg: G.portraits[cs.killer],
  });
  busy = false;
  await afterCase(res, win);
}

async function afterCase(action, win) {
  if (action === 'retry') return nextCase({ retry: true });
  if (action === 'board') return openBoard();
  if (!win && !G.cs.daily) S.caseN = Math.max(S.caseN, G.cs.n + 1), save();
  return nextCase({});
}

async function openBoard() {
  await leaveCurrent();
  playMusic('board');
  for (;;) {
    const next = generateCase(S.caseN, { busted: S.busted });
    const a = await showBoard({ next, reward: 100 + 15 * next.evidence.length + 80 });
    if (a === 'refresh') continue;
    if (a === 'play') return nextCase({ skipLeave: true });
    if (a === 'daily') return nextCase({ daily: true, skipLeave: true });
  }
}

async function leaveCurrent() {
  if (E.mode && E.mode.exit) E.mode.exit();
  if (E.mode === Court) { disposeRigScene(Court.scene); if (Court.vm) disposeTree(Court.vm.root); Court.dispose(); }
  if (E.mode === Crime) { disposeRigScene(Crime.scene); if (Crime.vm) disposeTree(Crime.vm.root); Crime.dispose(); }
  E.mode = null;
  // keep a pleasant backdrop behind menus
  backdrop();
}

async function nextCase(o) {
  busy = true;
  // midgame ad between cases (SDK throttles frequency)
  await CG.requestAd('midgame', { started: () => setAdMute(true), finished: () => setAdMute(false) });
  setAdMute(false);
  await fade(true, 400);
  if (!o.skipLeave) await leaveCurrent();
  showLoading();
  let cs;
  if (o.cs) cs = o.cs;
  else if (o.retry) cs = G.cs.tutorial ? tutorialCase() : generateCase(G.cs.n, { seed: G.cs.seed, daily: G.cs.daily, loc: G.cs.loc, killer: G.cs.killer, victim: G.cs.victim, weapon: G.cs.weapon, difficulty: G.cs.diff, nSuspects: G.cs.suspects.length });
  else if (o.daily) cs = generateCase(100 + (hashStr(todayKey()) % 900), { daily: true, seed: hashStr('daily' + todayKey()), busted: S.busted, difficulty: 3 });
  else cs = generateCase(S.caseN, { busted: S.busted });
  await loadCase(cs, (p, t) => setLoading(p, t));
  hideLoading();
  await fade(false, 300);
  busy = false;
  await startCase();
}

// ------------------------------------------------------------------ hints (rewarded)
async function useHint() {
  if (busy || anyModal()) return;
  const free = G.hints === 0 && G.cs.tutorial;
  if (!free) {
    const ok = await confirmBox('Need a hint? 💡', `Watch a short ad and the victim's ghost will ${G.phase === 'court' ? 'clear one innocent suspect' : 'point you to a missing clue'}. (Using hints costs the ⭐ "no hints" star.)`, '📺 Watch ad', 'No thanks');
    if (!ok) return;
    const got = await CG.requestAd('rewarded', { started: () => setAdMute(true), finished: () => setAdMute(false) });
    setAdMute(false);
    if (!got) { toast('No ad available right now — try again soon!', null, 'HINT', 2200); return; }
  }
  G.hints++;
  if (G.phase === 'court') {
    const cs = G.cs;
    const inn = cs.suspects.filter((s) => s !== cs.killer && G.notes[s] !== 'clear');
    if (!inn.length) { toast('Everyone else is already cleared!', null, 'HINT'); return; }
    const sid = inn[Math.floor(Math.random() * inn.length)];
    G.notes[sid] = 'clear';
    toast(`${byId(sid).name} has a rock-solid alibi. CLEARED!`, G.portraits[sid], '👻 GHOST HINT', 3500);
    sfx.ghost();
    refreshCaseFile();
  } else {
    const rest = G.cs.evidence.filter((e) => !e.found && e.key);
    const order = rest.sort((a, b) => (b.uv ? 1 : 0) - (a.uv ? 1 : 0));
    for (const ev of order) if (Crime.showBeacon(ev)) { toast(`Look for the golden light! (${ev.uv ? 'use your UV lamp there' : 'search there'})`, null, '👻 GHOST HINT', 3500); sfx.ghost(); requestLock(); return; }
    toast('The ghost shrugs. Check the victim and searchable furniture!', null, '👻 GHOST HINT');
  }
}

// ------------------------------------------------------------------ global input
function bindGlobal() {
  UI.openFile = () => { if (!busy && G.cs && inCase()) toggleCaseFile(); };
  UI.onHint = useHint;
  UI.onPause = () => pause();
  UI.onVerdict = (sid) => deliverVerdict(sid);
  UI.onCaseFileClosed = () => {};
  UI.onLab = () => { if (Crime.tutStep === 7) Crime.tut(8); };
  Crime.onCourt = goToCourt;
  Input.on('key', (code) => {
    if (code === 'Tab') {
      if (caseFileOpen()) closeCaseFile();
      else if (!anyModal() && inCase() && !busy && !(E.mode === Crime && Crime.exam)) toggleCaseFile();
    }
    if (code === 'KeyP' && !anyModal() && inCase()) pause();
    if (code === 'KeyH' && !anyModal() && inCase()) useHint();
  });
  Input.on('unlock', () => {
    // browser ESC releases the pointer: show the pause menu (unless a UI already took over)
    setTimeout(() => { if (!anyModal() && E.mode === Crime && !Crime.exam && Input.wantLock && !busy) pause(); }, 60);
  });
  let lockTipShown = false;
  Input.on('lockfail', () => { if (lockTipShown || Input.touch) return; lockTipShown = true; setTimeout(() => { if (!anyModal()) tip('Hold the left mouse button and drag to look around. Click to inspect.', 6000); }, 400); });
  document.addEventListener('pointerdown', () => { initAudio(); resumePending(); }, { once: false });
  document.addEventListener('keydown', () => { initAudio(); resumePending(); });
  window.addEventListener('blur', () => { if (E.mode === Crime && !anyModal() && !busy && Input.locked) pause(); });
}
async function pause() {
  if (anyModal() || busy) return;
  CG.gameplayStop();
  E.paused = true;
  const a = await showPause({ canQuit: true });
  E.paused = false;
  if (a === 'quit') {
    const ok = await confirmBox('Abandon this case?', 'Your progress on this case will be lost.', 'Abandon', 'Stay');
    if (ok) { S.streak = 0; save(); return openBoard(); }
  }
  CG.gameplayStart();
  if (E.mode === Crime && !Crime.exam) requestLock();
}

// ------------------------------------------------------------------ menu backdrop
// A slowly drifting view of the empty courtroom behind the case board.
let bd = null;
const Menu = {
  t: 0,
  update(dt) {
    this.t += dt;
    const a = Math.sin(this.t * 0.08) * 0.5;
    E.camera.position.set(Math.sin(a) * 4.2, 2.3 + Math.sin(this.t * 0.13) * 0.15, -3.2 + Math.cos(a) * 1.2);
    E.camera.lookAt(0, 1.2, 1.5);
    if (bd) for (const u of bd.C.updaters) u(dt, E.time);
  },
};
function backdrop() {
  if (!bd) {
    const C = buildCourtroom();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#2a1c14');
    scene.add(C.group);
    bd = { scene, C };
  }
  E.camera.fov = E.fovBase; E.camera.updateProjectionMatrix();
  setScene(bd.scene);
  E.mode = Menu;
  return bd.scene;
}
function disposeRigScene(scene) {
  if (!scene) return;
  disposeTree(scene);
}

boot().catch((e) => {
  console.error(e);
  setLoading(1, 'Oops! Something went wrong: ' + e.message);
});
window.__GP = { G, S, E, Crime, Court, Input, UI, nextCase, generateCase, useHint, pause };
