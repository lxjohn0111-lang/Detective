// Tests the single-file CrazyGames build against tools/mock-crazygames-sdk.js:
//  1. fresh player: tutorial case played to a verdict, progress must land in SDK.data (not localStorage)
//  2. new browser profile seeded with that SDK data: progress must be restored (case 2, clams, gallery)
//  3. character workers blocked: the game must still load (main-thread fallback)
// Usage: node tools/serve.mjs dist-crazygames 8082 & node tools/cgtest.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const URL = process.env.URL || 'http://localhost:8082/index.html';
const mock = fs.readFileSync(path.join(__dirname, 'mock-crazygames-sdk.js'), 'utf8');
const out = process.argv[2] || '/tmp/cgtest';
fs.mkdirSync(out, { recursive: true });
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };

async function open(b, { seed, initScript } = {}) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
  const p = await ctx.newPage();
  const logs = [];
  p.on('console', (m) => { if (m.type() !== 'debug') logs.push(m.type() + ': ' + m.text()); });
  p.on('pageerror', (e) => logs.push('PAGEERROR: ' + e.message));
  await p.addInitScript((s) => { window.__CG_SEED = s; }, seed || null);
  if (initScript) await p.addInitScript(initScript);
  await p.route('**/sdk.crazygames.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: mock }));
  await p.goto(URL);
  await p.waitForSelector('#go', { timeout: 240000 });
  return { ctx, p, logs };
}

(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  // ---- 1. fresh player
  let { ctx, p, logs } = await open(b);
  ok(await p.evaluate(() => window.__GP.G.cs.tutorial === true), 'fresh player starts in the tutorial case');
  ok(await p.evaluate(() => document.querySelectorAll('script[src]').length === 1 && !!document.getElementById('charworker-src')), 'single file: only external script is the SDK');
  await p.click('#go');
  await p.evaluate(() => { window.__GP.E.maxDt = 0.3; window.__GP.Input.locked = true; });
  await p.waitForTimeout(1000);
  await p.evaluate(() => { const G = window.__GP.G, C = window.__GP.Crime; for (const e of G.cs.evidence) C.collect(e); });
  await p.waitForTimeout(500);
  await p.evaluate(() => window.__GP.Crime.tryCourt());
  await p.waitForTimeout(800);
  await p.evaluate(() => { const y = document.querySelector('#y'); if (y) y.click(); });
  await p.waitForSelector('#opts .opt', { timeout: 240000 });
  await p.evaluate(() => { window.__GP.UI.onVerdict(window.__GP.G.cs.killer); });
  await p.waitForSelector('#next', { timeout: 120000 });
  await p.waitForTimeout(2000);
  await p.screenshot({ path: path.join(out, 'results.png') });
  const r1 = await p.evaluate(() => ({ data: window.__cgData, log: window.__cgLog, ls: Object.keys(localStorage), S: { caseN: window.__GP.S.caseN, clams: window.__GP.S.clams, solved: window.__GP.S.solved, met: window.__GP.S.met.length, tut: window.__GP.S.tutorialDone } }));
  const saved = r1.data.guiltypaws_save_v1 && JSON.parse(r1.data.guiltypaws_save_v1);
  ok(!!saved, 'save written to SDK.data');
  ok(saved && saved.tutorialDone === true && saved.caseN === 2 && saved.solved === 1 && saved.clams === r1.S.clams && saved.clams > 0, `SDK.data save has progress (caseN ${saved && saved.caseN}, clams ${saved && saved.clams})`);
  ok(!r1.ls.includes('guiltypaws_save_v1'), 'nothing saved to localStorage while SDK.data is available');
  const order = (n) => r1.log.indexOf(n);
  ok(order('init') === 0 && order('data.getItem:guiltypaws_save_v1') > 0 && order('loadingStart') > 0 && order('loadingStop') > order('loadingStart'), 'init -> data.getItem -> loadingStart -> loadingStop');
  ok(r1.log.includes('gameplayStart') && r1.log.includes('gameplayStop') && r1.log.includes('happytime'), 'gameplayStart / gameplayStop / happytime called');
  ok(!r1.log.some((x) => x.startsWith('requestAd')), 'no ad requested before or during the first case');
  // next case: midgame ad between cases
  await p.evaluate(() => document.querySelector('#next').click());
  await p.waitForSelector('#go', { timeout: 240000 });
  const r1b = await p.evaluate(() => ({ log: window.__cgLog, n: window.__GP.G.cs.n }));
  ok(r1b.log.includes('requestAd:midgame'), 'midgame ad requested between cases');
  console.log('session 1 SDK calls:', r1b.log.filter((x) => !x.startsWith('data.')).join(', '));
  const errs = logs.filter((l) => /PAGEERROR|error/i.test(l) && !/favicon/.test(l));
  ok(errs.length === 0, 'no errors in session 1' + (errs.length ? ': ' + errs.slice(0, 5).join(' | ') : ''));
  ok(!logs.some((l) => l.includes('generating on main thread')), 'character workers ran from the inlined Blob source');
  await ctx.close();

  // ---- 2. returning player on a new device profile (empty localStorage), cloud data only
  ({ ctx, p, logs } = await open(b, { seed: r1.data }));
  const r2 = await p.evaluate(() => ({ tut: window.__GP.G.cs.tutorial, n: window.__GP.G.cs.n, S: { caseN: window.__GP.S.caseN, clams: window.__GP.S.clams, solved: window.__GP.S.solved, met: window.__GP.S.met.length }, ls: Object.keys(localStorage) }));
  ok(!r2.tut && r2.S.caseN === 2 && r2.S.clams === saved.clams && r2.S.solved === 1, `progress restored from SDK.data (case ${r2.S.caseN}, clams ${r2.S.clams})`);
  await p.screenshot({ path: path.join(out, 'restored-intro.png') });
  await ctx.close();

  // ---- 3. workers blocked
  ({ ctx, p, logs } = await open(b, { initScript: () => { window.Worker = class { constructor() { setTimeout(() => this.onerror && this.onerror({ message: 'blocked by test' }), 30); } postMessage() { } terminate() { } }; } }));
  ok(logs.some((l) => l.includes('generating on main thread')), 'worker failure falls back to main-thread generation');
  await p.click('#go'); await p.waitForTimeout(1500);
  await p.screenshot({ path: path.join(out, 'fallback-scene.png') });
  ok(!logs.some((l) => l.includes('PAGEERROR')), 'no page errors with workers blocked');
  await ctx.close();
  await b.close();
})().catch((e) => { console.error('FAILED', e); process.exit(1); });
