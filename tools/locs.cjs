// Screenshot every crime-scene location: node tools/locs.cjs <outDir>
const { chromium } = require('playwright');
const path = require('path');
const logsG = [];
(async () => {
  const out = process.argv[2];
  require('fs').mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.route('**/sdk.crazygames.com/**', (r) => r.abort());
  const logs = logsG;
  p.on('pageerror', (e) => logs.push('PAGEERROR: ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error') logs.push(m.text()); });
  await p.goto('http://localhost:8080/index.html');
  await p.waitForSelector('#go', { timeout: 180000 });
  await p.click('#go');
  await p.waitForTimeout(1000);
  for (const loc of (process.env.LOCS || 'museum,library,beach,camp,icecream,bakery').split(',')) {
    await p.evaluate((loc) => { window.__GP.S.tutorialDone = true; const cs = window.__GP.generateCase(5, { loc }); window.__GP.nextCase({ cs }); }, loc);
    await p.waitForTimeout(1500);
    await p.waitForSelector('#go', { timeout: 180000 });
    await p.evaluate(() => { window.__GP.E.maxDt = 0.3; });
    await p.click('#go');
    await p.waitForTimeout(2500);
    await p.screenshot({ path: path.join(out, loc + '-spawn.png') });
    // look at the victim from nearby
    await p.evaluate(() => { const C = window.__GP.Crime, v = C.L.victim, pl = C.player; pl.x = v.x + 1.7; pl.z = v.z + 1.2; pl.yaw = Math.atan2(v.x - pl.x, -(v.z - pl.z)); pl.pitch = -0.45; });
    await p.waitForTimeout(1500);
    await p.screenshot({ path: path.join(out, loc + '-victim.png') });
    // turn around
    await p.evaluate(() => { const pl = window.__GP.Crime.player; pl.yaw += Math.PI; pl.pitch = -0.1; });
    await p.waitForTimeout(1500);
    await p.screenshot({ path: path.join(out, loc + '-back.png') });
    console.log('done', loc);
  }
  console.log(logs.join('\n'));
  await b.close();
})().catch((e) => { console.log('FAILED', e.message.split('\n')[0]); console.log(logsG.join('\n')); process.exit(1); });
