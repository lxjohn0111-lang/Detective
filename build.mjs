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
