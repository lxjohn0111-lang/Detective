import * as esbuild from 'esbuild';
import fs from 'fs';

const watch = process.argv.includes('--watch');
const dev = process.argv.includes('--dev');
fs.mkdirSync('dist', { recursive: true });

const common = { bundle: true, format: 'esm', target: 'es2020', minify: !dev, sourcemap: false, legalComments: 'none', logLevel: 'info' };
const builds = [
  { ...common, entryPoints: ['src/main.js'], outfile: 'dist/game.js' },
  { ...common, entryPoints: ['src/charsdf/worker.js'], outfile: 'dist/charworker.js', format: 'iife' },
];
if (dev) builds.push({ ...common, entryPoints: ['src/dev/lineup.js'], outfile: 'dist/dev/lineup.js' });

for (const b of builds) {
  if (watch) { const ctx = await esbuild.context(b); await ctx.watch(); }
  else await esbuild.build(b);
}
for (const f of fs.readdirSync('public')) fs.copyFileSync('public/' + f, 'dist/' + f);
if (dev) fs.copyFileSync('src/dev/lineup.html', 'dist/dev/lineup.html');

// --artifact: a copy of the game for hosting outside CrazyGames (no SDK script, search metadata)
if (process.argv.includes('--artifact')) {
  fs.mkdirSync('dist-artifact', { recursive: true });
  for (const f of ['game.js', 'charworker.js']) fs.copyFileSync('dist/' + f, 'dist-artifact/' + f);
  let html = fs.readFileSync('dist/index.html', 'utf8');
  html = html.replace(/\s*<!-- CrazyGames HTML5 SDK v3 -->\s*<script src="https:\/\/sdk\.crazygames\.com\/[^"]+"><\/script>/, '');
  html = html.replace(', viewport-fit=cover', '');
  html = html.replace('</title>', '</title>\n<meta name="claude:search" content="Guilty Paws is a first-person critter detective game in 3D. Walk a cute crime scene, sweep a UV lamp to reveal glowing pawprints, match evidence in the lab, question cuffed animal suspects in court and bang the gavel on the culprit. Cosy toy-like island style with 40 animal crooks, six crime scenes and endless cases. A whodunit judge game in the spirit of courtroom mystery games.">');
  fs.writeFileSync('dist-artifact/index.html', html);
}

// --crazygames: one self-contained index.html (game + character worker inlined, CrazyGames SDK v3 loaded
// from its CDN) zipped on its own into crazygames-upload/, ready for the developer portal.
if (process.argv.includes('--crazygames')) {
  const { deflateRawSync } = await import('zlib');
  const out = 'crazygames-upload';
  fs.mkdirSync(out, { recursive: true });
  const game = fs.readFileSync('dist/game.js', 'utf8');
  const worker = fs.readFileSync('dist/charworker.js', 'utf8');
  for (const [name, src] of [['game.js', game], ['charworker.js', worker]]) {
    if (/<\/script|<!--/i.test(src)) throw new Error(name + ' contains a sequence that cannot be inlined in <script>');
  }
  let html = fs.readFileSync('dist/index.html', 'utf8');
  const tag = '<script type="module" src="game.js"></script>';
  if (!html.includes(tag) || !html.includes('sdk.crazygames.com/crazygames-sdk-v3.js')) throw new Error('unexpected dist/index.html');
  html = html.replace(tag, () => `<script id="charworker-src" type="text/plain">${worker}</script>\n<script type="module">${game}</script>`);

  // minimal zip writer (deflate), fixed timestamp so rebuilds are byte-identical
  const crcTable = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  function zip(files) {
    const parts = [], central = [];
    let offset = 0;
    const dosTime = 0, dosDate = ((2026 - 1980) << 9) | (1 << 5) | 1;
    for (const [name, data] of files) {
      const nameBuf = Buffer.from(name), comp = deflateRawSync(data, { level: 9 }), crc = crc32(data);
      const lh = Buffer.alloc(30);
      lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6); lh.writeUInt16LE(8, 8);
      lh.writeUInt16LE(dosTime, 10); lh.writeUInt16LE(dosDate, 12); lh.writeUInt32LE(crc, 14);
      lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(nameBuf.length, 26); lh.writeUInt16LE(0, 28);
      const ch = Buffer.alloc(46);
      ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0800, 8); ch.writeUInt16LE(8, 10);
      ch.writeUInt16LE(dosTime, 12); ch.writeUInt16LE(dosDate, 14); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20);
      ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(nameBuf.length, 28); ch.writeUInt32LE((0o100644 << 16) >>> 0, 38); ch.writeUInt32LE(offset, 42);
      parts.push(lh, nameBuf, comp);
      central.push(ch, nameBuf);
      offset += lh.length + nameBuf.length + comp.length;
    }
    const cd = Buffer.concat(central), end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
    end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
    return Buffer.concat([...parts, cd, end]);
  }
  const htmlBuf = Buffer.from(html, 'utf8');
  fs.writeFileSync(out + '/guilty-paws-crazygames.zip', zip([['index.html', htmlBuf]]));
  // unzipped copy for local testing only (git-ignored, not part of the upload)
  fs.mkdirSync('dist-crazygames', { recursive: true });
  fs.writeFileSync('dist-crazygames/index.html', htmlBuf);
  console.log(`crazygames: index.html ${(htmlBuf.length / 1024).toFixed(0)} KB -> ${out}/guilty-paws-crazygames.zip ${(fs.statSync(out + '/guilty-paws-crazygames.zip').size / 1024).toFixed(0)} KB`);
}
