// usage: node tools/shot.cjs <url> <out.png> [w h] [waitTitle]
const { chromium } = require('playwright');
(async () => {
  const [url, out, w = 1600, h = 900, waitFor = 'ready'] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +w, height: +h } });
  const logs = [];
  p.on('console', (m) => logs.push(m.type() + ': ' + m.text()));
  p.on('pageerror', (e) => logs.push('PAGEERROR: ' + e.message));
  await p.goto(url);
  try { await p.waitForFunction((t) => document.title === t, waitFor, { timeout: 120000 }); } catch (e) { logs.push('TIMEOUT waiting for title'); }
  await p.waitForTimeout(+(process.env.EXTRA_WAIT || 300));
  await p.screenshot({ path: out });
  console.log(logs.slice(0, 60).join('\n'));
  await b.close();
})();
