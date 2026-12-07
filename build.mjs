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
