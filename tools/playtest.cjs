// Headless play-test driver: node tools/playtest.cjs <outDir> [steps...]
// Loads the game, screenshots each phase and drives the flow through window.__GP.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const logsG = [];
(async () => {
  const out = process.argv[2] || 'shots';
  const only = process.argv.slice(3);
  fs.mkdirSync(out, { recursive: true });
  const W = +(process.env.W || 1280), H = +(process.env.H || 720);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: !!process.env.TOUCH, isMobile: !!process.env.TOUCH });
  const p = await ctx.newPage();
  await p.route('**/sdk.crazygames.com/**', (r) => r.abort());
  const logs = logsG;
  p.on('console', (m) => { if (m.type() !== 'debug') logs.push(m.type() + ': ' + m.text()); });
  p.on('pageerror', (e) => logs.push('PAGEERROR: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
  const t0 = Date.now();
  const shot = async (name) => { await p.screenshot({ path: path.join(out, name + '.png') }); console.log('shot', name, ((Date.now() - t0) / 1000).toFixed(1) + 's'); };
  const ev = (fn, arg) => p.evaluate(fn, arg);
  await p.goto(process.env.URL || 'http://localhost:8080/index.html');
  await p.waitForTimeout(1500);
  await shot('00-loading');
  await p.waitForSelector('#go', { timeout: 180000 });
  await p.waitForTimeout(800);
  await shot('01-intro');
  await p.click('#go');
  await ev((m) => { window.__GP.E.maxDt = m; }, +(process.env.MAXDT || 0.3));
  await p.waitForTimeout(1500);
  await ev(() => { window.__GP.Input.locked = true; });
  await p.waitForTimeout(500);
  await shot('02-scene-spawn');
  await p.keyboard.down('KeyW'); await p.waitForTimeout(900); await p.keyboard.up('KeyW');
  await p.waitForTimeout(600); await shot('02b-after-walk');
  // look around: face the victim
  const face = async (tx, tz, pitch = -0.35) => ev(([tx, tz, pitch]) => { const C = window.__GP.Crime, pl = C.player; pl.yaw = Math.atan2(tx - pl.x, -(tz - pl.z)); pl.pitch = pitch; }, [tx, tz, pitch]);
  const go = async (x, z) => ev(([x, z]) => { const pl = window.__GP.Crime.player; pl.x = x; pl.z = z; }, [x, z]);
  const info = await ev(() => { const C = window.__GP.Crime; return { v: C.L.victim, spawn: C.L.spawn, exit: C.L.exit, ev: window.__GP.G.cs.evidence.map((e) => [e.type, e.place, e.found]) }; });
  console.log(JSON.stringify(info));
  const v = info.v;
  await go(v.x + 1.6, v.z + 1.6); await face(v.x, v.z, -0.55);
  await p.waitForTimeout(700);
  await shot('03-victim');
  // UV on
  await p.keyboard.press('KeyF');
  await p.waitForTimeout(900);
  await shot('04-uv-on');
  await p.keyboard.press('KeyF');
  // examine body
  await ev(() => window.__GP.Crime.startExam());
  await p.waitForTimeout(1200);
  await p.mouse.move(W * 0.5, H * 0.55);
  await p.waitForTimeout(800);
  await shot('05-exam');
  // sweep lamp
  for (let i = 0; i < 12; i++) { await p.mouse.move(W * (0.3 + i * 0.04), H * (0.45 + (i % 3) * 0.06)); await p.waitForTimeout(150); }
  await p.waitForTimeout(600);
  await shot('06-exam-sweep');
  await ev(() => window.__GP.Crime.endExam());
  await p.waitForTimeout(800);
  // find weapon & sweep UV across it
  const wpos = await ev(() => { const C = window.__GP.Crime; return C.weaponObj ? [C.weaponObj.position.x, C.weaponObj.position.z] : null; });
  if (wpos) { await go(wpos[0] + 1.0, wpos[1] + 0.9); await face(wpos[0], wpos[1], -0.75); await p.keyboard.press('KeyF'); await p.waitForTimeout(1500); await shot('07-weapon-uv'); await p.keyboard.press('KeyF'); }
  // footprints: stand between victim and exit, look at floor
  await go((v.x + info.exit.x) / 2 + 0.6, (v.z + info.exit.z) / 2 + 0.6); await face((v.x + info.exit.x) / 2, (v.z + info.exit.z) / 2, -0.9);
  await p.keyboard.press('KeyF'); await p.waitForTimeout(1500); await shot('08-footprints'); await p.keyboard.press('KeyF');
  // collect everything programmatically to test the rest of the flow
  await ev(() => { const G = window.__GP.G, C = window.__GP.Crime; for (const e of G.cs.evidence) C.collect(e); });
  await p.waitForTimeout(800);
  await shot('09-all-found');
  // case file
  await p.keyboard.press('Tab'); await p.waitForTimeout(700); await shot('10-casefile-evidence');
  await ev(() => document.querySelectorAll('.cf-tab')[1].click()); await p.waitForTimeout(500); await shot('11-casefile-suspects');
  await ev(() => document.querySelectorAll('.cf-tab')[2].click()); await p.waitForTimeout(500); await shot('12-casefile-lab');
  // try a lab match: click first evidence cell & first suspect, then match
  const labInfo = await ev(() => { const cells = document.querySelectorAll('#casefile .cell'); return cells.length; });
  console.log('lab cells', labInfo);
  await ev(() => { const c = document.querySelectorAll('#casefile .cell'); if (c[0]) c[0].click(); });
  await p.waitForTimeout(300);
  await ev(() => { const m = document.querySelectorAll('#casefile .lab-pick .mug'); if (m[0]) m[0].click(); });
  await p.waitForTimeout(300);
  await shot('13-lab-selected');
  await ev(() => { const b = document.querySelector('#matchbtn'); if (b) b.click(); });
  await p.waitForTimeout(1200); await shot('14-lab-anim');
  await p.waitForTimeout(4500); await shot('15-lab-anim-done');
  await p.keyboard.press('Space'); await p.waitForTimeout(600); await shot('16-lab-after');
  await p.keyboard.press('Tab'); await p.waitForTimeout(400);
  // go to court
  await p.mouse.move(W / 2, H / 2);
  await ev(() => window.__GP.Crime.tryCourt());
  await p.waitForTimeout(1200);
  await shot('17-court-confirm');
  await ev(() => { const y = document.querySelector('#y'); if (y) y.click(); });
  await p.waitForSelector('#opts .opt', { timeout: 180000 });
  await p.waitForTimeout(500);
  await shot('18-court-first');
  await p.keyboard.press('Digit1'); await p.waitForTimeout(1500); await shot('19-court-alibi');
  await p.waitForFunction(() => document.querySelectorAll('#opts .opt').length > 0, null, { timeout: 120000 });
  await p.keyboard.press('Digit2'); await p.waitForTimeout(1600); await shot('20-court-photo');
  await p.waitForFunction(() => document.querySelectorAll('#opts .opt').length > 0, null, { timeout: 120000 });
  await p.keyboard.press('Digit3'); await p.waitForFunction(() => document.querySelectorAll('#opts .opt').length > 0, null, { timeout: 120000 });
  await p.keyboard.press('Digit4'); await p.waitForTimeout(2000); await shot('21-court-stare');
  await p.waitForFunction(() => document.querySelectorAll('#opts .opt').length > 0, null, { timeout: 120000 });
  await p.keyboard.press('KeyN'); await p.waitForTimeout(3500); await shot('22-court-next');
  await p.waitForFunction(() => document.querySelectorAll('#opts .opt').length > 0, null, { timeout: 120000 });
  await p.keyboard.press('KeyG'); await p.waitForTimeout(900); await shot('22b-guilty-confirm');
  await ev(() => document.querySelector('#n').click()); await p.waitForTimeout(500);
  // verdict: accuse the real culprit
  const killer = await ev((wrong) => { const cs = window.__GP.G.cs; return wrong ? cs.suspects.find((x) => x !== cs.killer) : cs.killer; }, !!process.env.WRONG);
  const res = ev((k) => window.__GP.UI.onVerdict(k), killer);
  for (let i = 0; i < 8; i++) { await p.waitForTimeout(1500); await shot('23-verdict-' + i); }
  await p.waitForSelector('#next', { timeout: 60000 });
  await p.waitForTimeout(2500); await shot('25-results');
  await ev(() => document.querySelector('#board').click());
  await p.waitForSelector('#play', { timeout: 60000 }); await p.waitForTimeout(1500); await shot('26-board');
  await ev(() => document.querySelector('#album').click()); await p.waitForTimeout(6000); await shot('26b-album');
  await ev(() => { const c = document.querySelector('.acard'); if (c) c.click(); }); await p.waitForTimeout(800); await shot('26c-album-detail');
  await ev(() => document.querySelector('.album .close-x').click()); await p.waitForTimeout(300);
  await ev(() => document.querySelector('#shop').click()); await p.waitForTimeout(800); await shot('26d-shop');
  await ev(() => document.querySelector('.shop .close-x, .shop #ok, .shop button.close-x').click()); await p.waitForTimeout(300);
  await ev(() => document.querySelector('#set').click()); await p.waitForTimeout(800); await shot('26e-settings');
  await ev(() => document.querySelector('.set #ok').click()); await p.waitForTimeout(300);
  await ev(() => document.querySelector('#play').click());
  await p.waitForSelector('#go', { timeout: 180000 }); await p.waitForTimeout(800); await shot('27-case2-intro');
  await p.click('#go'); await p.waitForTimeout(1500); await shot('28-case2-scene');
  console.log(logs.slice(0, 80).join('\n'));
  await b.close();
})().catch((e) => { console.error('FAILED', e); console.log(logsG.slice(0, 80).join('\n')); process.exit(1); });
