// Gameplay video capture for the CrazyGames store page.
//   node tools/video.cjs <framesDir> [--preview]
// env: W, H (CSS viewport), DPR (device scale), URL, LOC, KILLER, VICTIM
// Plays one real case and records it frame by frame: the page runs on Playwright's fake clock and the
// game loop gets exactly one animation frame per video frame, so the result is a smooth 30 fps video
// even though software rendering is far slower than real time. Encode with tools/encode-video.sh.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const FPS = 30;
const out = process.argv[2] || '/tmp/frames';
const preview = process.argv.includes('--preview');
const W = +(process.env.W || 1920), H = +(process.env.H || 1080), DPR = +(process.env.DPR || 1);
const URL = process.env.URL || 'http://localhost:8082/index.html';
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR });
  const p = await ctx.newPage();
  const logs = [];
  p.on('pageerror', (e) => logs.push('PAGEERROR ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error') logs.push('console.error ' + m.text()); });
  await p.route('**/sdk.crazygames.com/**', (r) => r.abort());
  // a mid-game player: tutorial done, a few gadgets (brighter UV lamp, faster lab), audio off
  await p.addInitScript(() => {
    localStorage.setItem('guiltypaws_save_v1', JSON.stringify({ v: 1, caseN: 9, clams: 1240, xp: 2300, solved: 8, streak: 3, bestStreak: 5, tutorialDone: true, owned: ['megauv', 'turbolab'], settings: { music: 0, sfx: 0, voices: 0, sens: 1, invertY: false, quality: 'high' } }));
    // keyboard help panel and tutorial tips are for new players; keep the shots clean
    document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#tip,#ctl{display:none!important}'; document.head.append(s); });
  });
  // The fake clock stays paused for the whole run. A "pump" advances it in small steps while the game
  // loads (roughly real time); during shots it advances exactly one frame per screenshot.
  await p.clock.install({ time: Date.now() });
  await p.clock.pauseAt(Date.now() + 1000);
  let pumping = false, pumpP = null;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  function startPump() { if (pumping) return; pumping = true; pumpP = (async () => { while (pumping) { await p.clock.runFor(50); await sleep(10); } })(); }
  async function stopPump() { pumping = false; if (pumpP) await pumpP; pumpP = null; }
  // wait for game time (not wall time) to pass while pumping
  async function waitGame(ms) { const t = await p.evaluate(() => performance.now()); await p.waitForFunction((t) => performance.now() > t, t + ms, { polling: 50, timeout: 600000 }); }
  startPump();
  await p.goto(URL);
  await p.waitForSelector('#go', { timeout: 600000 });
  await p.waitForFunction(() => !document.getElementById('loading'), null, { timeout: 600000, polling: 100 });
  await p.click('#go', { timeout: 600000 });
  await waitGame(1500);

  // ---- the featured case
  const caseOpts = { loc: process.env.LOC || 'museum', killer: process.env.KILLER || 'benny', victim: process.env.VICTIM || 'tusky', nSuspects: 4, difficulty: 2, seed: 4242, salt: 'video' };
  await p.evaluate((o) => {
    const cs = window.__GP.generateCase(12, o);
    cs.suspects = [cs.killer, ...cs.suspects.filter((s) => s !== cs.killer)]; // culprit takes the stand first
    window.__GP.nextCase({ cs });
  }, caseOpts);
  await p.waitForSelector('#go', { timeout: 600000 });
  await p.waitForFunction(() => !document.getElementById('loading'), null, { timeout: 600000, polling: 100 });
  await waitGame(500);
  await p.click('#go', { timeout: 600000 });
  await waitGame(1600);
  await p.evaluate(() => { window.__GP.Input.locked = true; window.__GP.E.maxDt = 0.05; });

  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Animation.enable');

  // ---- frame stepping
  let n = 0, stepped = false, realMs = 900;
  async function stepMode() {
    if (stepped) return;
    await stopPump();
    await p.evaluate(() => { window.__origRaf = window.requestAnimationFrame; window.__q = []; window.requestAnimationFrame = (cb) => { window.__q.push(cb); return window.__q.length; }; });
    await p.clock.runFor(40); // the clock's pending frame runs once and re-queues into __q
    stepped = true;
  }
  async function realMode() {
    if (!stepped) return;
    await p.evaluate(() => { window.requestAnimationFrame = window.__origRaf; const q = window.__q; window.__q = []; for (const f of q) requestAnimationFrame(f); });
    await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 });
    stepped = false;
    startPump();
  }
  // one video frame: advance the fake clock 1/30 s, run one game frame, screenshot
  async function frame(shoot = true) {
    const t0 = Date.now();
    await p.clock.runFor(1000 / FPS);
    await p.evaluate(() => { const q = window.__q; window.__q = []; const t = performance.now(); for (const f of q) f(t); });
    if (shoot && (!preview || n % 10 === 0)) await p.screenshot({ path: path.join(out, `f${String(n).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 94, timeout: 180000 });
    if (shoot) n++;
    // CSS animations run on the real clock: slow them to match the stepped game clock
    realMs = realMs * 0.8 + (Date.now() - t0) * 0.2;
    if (shoot && n % 15 === 1) await cdp.send('Animation.setPlaybackRate', { playbackRate: Math.min(1, (1000 / FPS) / realMs) });
  }
  const ev = (fn, arg) => p.evaluate(fn, arg);
  const ease = (k) => k * k * (3 - 2 * k);
  const lerp = (a, b, k) => a + (b - a) * k;
  const angTo = (from, to) => Math.atan2(to.x - from.x, -(to.z - from.z));
  const lerpAng = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };
  const setPlayer = (o) => ev((o) => { const pl = window.__GP.Crime.player; Object.assign(pl, o); }, o);
  const seg = (name) => console.log(`[${((Date.now() - T0) / 1000).toFixed(0)}s] ${name} @ frame ${n}`);
  const T0 = Date.now();

  const info = await ev(() => { const C = window.__GP.Crime, G = window.__GP.G; return { v: C.L.victim, spawn: C.L.spawn, exit: C.L.exit, pl: { x: C.player.x, z: C.player.z, yaw: C.player.yaw }, weapon: C.weaponObj ? { x: C.weaponObj.position.x, z: C.weaponObj.position.z } : null, killer: G.cs.killer }; });
  console.log(JSON.stringify(info));
  const v = info.v;

  // ---- 1. approach the victim on a slow arc (path checked against the scene's collision map)
  await stepMode();
  seg('approach');
  {
    const arc = await ev(([v, pl]) => {
      const C = window.__GP.Crime;
      const a0 = Math.atan2(pl.x - v.x, pl.z - v.z);
      const pts = (sgn) => { const r = []; for (let i = 0; i <= 20; i++) { const k = i / 20, a = a0 + sgn * 0.75 * k, d = 4.3 - 1.9 * k; r.push({ x: v.x + Math.sin(a) * d, z: v.z + Math.cos(a) * d }); } return r; };
      for (const amt of [0.75, 0.5, 0.3]) for (const sgn of [1, -1]) { const r = pts(sgn * amt / 0.75); if (r.every((q) => !C.blocked(q.x, q.z, 0.3))) return { a0, sgn: sgn * amt / 0.75 }; }
      return { a0, sgn: 0 };
    }, [v, info.pl]);
    console.log('arc', JSON.stringify(arc));
    for (let i = 0; i < 75; i++) {
      const k = ease(i / 74), a = arc.a0 + arc.sgn * 0.75 * k, d = 4.3 - 1.9 * k;
      const pos = { x: v.x + Math.sin(a) * d, z: v.z + Math.cos(a) * d };
      await setPlayer({ x: pos.x, z: pos.z, yaw: angTo(pos, v), pitch: lerp(-0.2, -0.45, k), bob: i * 0.35 });
      await frame();
    }
  }

  // ---- 2. UV lamp on: glowing pawprints from the victim towards the exit
  seg('uv');
  {
    const st = await ev(() => { const pl = window.__GP.Crime.player; return { x: pl.x, z: pl.z, yaw: pl.yaw, pitch: pl.pitch }; });
    // stand beside the trail so it runs across the view
    const mid = { x: lerp(v.x, info.exit.x, 0.3), z: lerp(v.z, info.exit.z, 0.3) };
    await p.keyboard.press('KeyF');
    const a0 = st.yaw, a1 = angTo(st, mid);
    for (let i = 0; i < 90; i++) {
      const k = ease(i / 89);
      await setPlayer({ yaw: lerpAng(a0, a1, k), pitch: lerp(st.pitch, -0.62, k) });
      await frame();
    }
  }

  // ---- 3. body exam: close-up, sweep the lamp across the victim
  seg('exam');
  {
    await p.keyboard.press('KeyF'); // lamp off; exam turns it back on
    await setPlayer({ yaw: angTo(await ev(() => ({ x: window.__GP.Crime.player.x, z: window.__GP.Crime.player.z })), v), pitch: -0.5 });
    await p.mouse.move(W * 0.3, H * 0.6);
    ev(() => { window.__GP.Crime.startExam(); });
    for (let i = 0; i < 75; i++) {
      const k = i / 74;
      await p.mouse.move(W * (0.32 + 0.4 * ease(Math.min(1, k * 1.25))), H * (0.58 - 0.12 * Math.sin(k * Math.PI)));
      await frame();
    }
    // aim at the bump and click it
    const bp = await ev(() => { const C = window.__GP.Crime, m = C.bumpMesh; const q = m.getWorldPosition(m.position.clone()).project(window.__GP.E.camera); return { x: (q.x + 1) / 2, y: (1 - q.y) / 2 }; });
    const m0 = { x: 0.72, y: 0.58 };
    for (let i = 0; i < 18; i++) { const k = ease(i / 17); await p.mouse.move(W * lerp(m0.x, bp.x, k), H * lerp(m0.y, bp.y, k)); await frame(); }
    await ev(() => window.__GP.Crime.examClick());
    for (let i = 0; i < 24; i++) await frame();
    ev(() => { window.__GP.Crime.endExam(); });
    for (let i = 0; i < 20; i++) await frame(false);
    // everything else is found off camera (a real player would keep searching)
    await ev(() => { const G = window.__GP.G, C = window.__GP.Crime; for (const e of G.cs.evidence) C.collect(e); });
    for (let i = 0; i < 110; i++) await frame(false); // let the "All clues found!" toast pass
  }

  // ---- 4. lab: match a clue against the culprit
  seg('lab');
  {
    await p.keyboard.press('Tab');
    for (let i = 0; i < 12; i++) await frame(false);
    await ev(() => document.querySelector('.cf-tab[data-t="LAB"]').click());
    for (let i = 0; i < 6; i++) await frame(false);
    await ev(() => {
      const cells = [...document.querySelectorAll('#casefile .cell')];
      (cells.find((c) => /print|paw/i.test(c.textContent)) || cells[0]).click();
    });
    for (let i = 0; i < 4; i++) await frame(false);
    await ev((k) => {
      const mugs = [...document.querySelectorAll('#casefile .lab-pick .mug')];
      (mugs.find((m) => m.dataset && m.dataset.id === k) || mugs[0]).click();
    }, info.killer);
    for (let i = 0; i < 8; i++) await frame(i >= 2);
    await ev(() => { const b = document.querySelector('#matchbtn'); if (b) b.click(); });
    for (let i = 0; i < 54; i++) await frame();
    await p.keyboard.press('Tab');
    for (let i = 0; i < 10; i++) await frame(false);
  }

  // ---- 5. court
  seg('court-build');
  await realMode();
  await p.mouse.move(W / 2, H / 2); // neutral court camera parallax
  await ev(() => { window.__GP.Crime.tryCourt(); });
  await waitGame(600);
  await ev(() => { const y = document.querySelector('#y'); if (y) y.click(); });
  await p.waitForFunction(() => window.__GP.E.mode === window.__GP.Court, null, { timeout: 600000, polling: 30 });
  await stepMode();
  seg('court');
  // the bailiff's opening line and the escort play off camera; filming starts with the defendant at the stand
  for (let i = 0; i < 1500; i++) { if (await ev(() => document.querySelectorAll('#opts .opt').length > 0)) break; await frame(false); }

  // ---- 6. questioning with the lie-o-meter
  seg('question');
  await p.keyboard.press('Digit1');
  for (let i = 0; i < 70; i++) await frame();
  for (let i = 0; i < 900; i++) { if (await ev(() => document.querySelectorAll('#opts .opt').length > 0)) break; await frame(false); }

  // ---- 7. Stare Down (questions 2 and 3 asked off camera)
  seg('stare');
  await ev(() => { const G = window.__GP.G, sid = window.__GP.Court.current; G.asked[sid].add('know'); G.asked[sid].add('snack'); window.__GP.Court.showOptions(); });
  for (let i = 0; i < 3; i++) await frame(false);
  await p.keyboard.press('Digit4');
  for (let i = 0; i < 62; i++) await frame();
  for (let i = 0; i < 900; i++) { if (await ev(() => document.querySelectorAll('#opts .opt').length > 0)) break; await frame(false); }

  // ---- 8. verdict: gavel, GUILTY, confession, crowd
  seg('verdict');
  await p.keyboard.press('KeyG'); // the GUILTY button on the culprit, who is on the stand
  for (let i = 0; i < 24; i++) await frame();
  await ev(() => document.querySelector('#y').click());
  for (let i = 0; i < 20; i++) await frame(false); // most of "The court finds..." happens off camera
  const left = Math.max(60, 600 - n);
  for (let i = 0; i < left; i++) await frame();

  seg('done');
  await stopPump();
  console.log('frames', n, 'avg ms/frame', realMs.toFixed(0));
  if (logs.length) console.log(logs.slice(0, 20).join('\n'));
  await b.close();
})().catch((e) => { console.error('FAILED', e); process.exit(1); });
