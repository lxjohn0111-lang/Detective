// Roster part A (1-20)
import { buildBody, hex, mixc, shade, vnoise, fbm, HC, H, add3, clamp01, sstep, faceAnchors, head, nose, muzzle, tail, puff, pointyEar, roundEar, floppyEar, teethRow, stripesFn, spotsFn } from './kit.js';

export const A = [];
const def = (d) => A.push(d);

// 1. ELEPHANT — mob boss -------------------------------------------------
def({
  id: 'tusk', name: 'Tusk Tortellini', alias: 'The Big Cheese', species: 'Elephant', personality: 'boss',
  covering: 'skin', coat: 'grey', print: 'boot', shoe: 12, size: 'big', fiber: { mat: 'pinstripe wool', col: 'navy' }, item: 'red hat band thread',
  snack: 'peanut brittle', hobby: 'opera singing', job: 'owns the Tortellini Pasta Palace',
  catch: 'Capisce?', voice: { pitch: 0.55, rate: 0.85 },
  face: { eye: 'smug', eyeSize: 1.0, lid: 0.42, brow: 0.25, mouth: 'smirk' },
  acc: [{ type: 'fedora', col: '#23252f', band: '#c23b3b', scale: 1.05, feather: '#c23b3b' }, { type: 'chain', r: 0.15 }],
  build(B) {
    const fur = '#9aa7b8';
    buildBody(B, { fur, fat: 1.12, top: { type: 'suit', col: '#2b3350', pattern: 'pinstripe', col2: '#c8cfe0', tie: '#c23b3b', lapel: '#232a44' }, bottom: { type: 'pants', col: '#2b3350' }, shoes: { type: 'boots', col: '#1b1b1f', sole: '#111' }, armScale: 1.1 });
    head(B, [0.31, 0.29, 0.28], fur);
    B.chain([H(0, -0.02, 0.24), H(0, -0.12, 0.33), H(0, -0.23, 0.36), H(0, -0.3, 0.42), H(0, -0.29, 0.47)], [0.09, 0.07, 0.055, 0.045, 0.044], {
      col: fur, group: 'trunk', bone: 'head', k: 0.06,
      paint: (lx, ly, lz, x, y, z) => { const s = Math.sin(y * 160); return s > 0.7 && z > HC[2] + 0.3 ? { col: hex('#8592a3'), a: clamp01((s - 0.7) * 4) } : null; },
    });
    B.paintEll(H(0, -0.285, 0.48), [0.035, 0.02, 0.03], '#5f6876', { only: ['trunk'] });
    B.mirror((s) => {
      B.ell(H(s * 0.31, 0.02, -0.06), [0.06, 0.25, 0.22], { col: fur, group: 'ear', bone: s > 0 ? 'earL' : 'earR', k: 0.05, rot: [0, s * -0.5, s * -0.15] });
      B.paintEll(H(s * 0.34, 0.0, 0.0), [0.05, 0.18, 0.16], '#d8a0ad', { only: ['ear'], rot: [0, s * -0.5, s * -0.15] });
      B.cone(H(s * 0.09, -0.16, 0.2), H(s * 0.12, -0.24, 0.3), 0.025, 0.012, { col: '#fbf3df', group: 'tusk', bone: 'head', k: 0.012, rough: 0.35, bias: -0.002 });
    });
    B.setBone('earL', H(0.3, 0.02, -0.06)); B.setBone('earR', H(-0.3, 0.02, -0.06));
    tail(B, [[0, 0.3, -0.18], [0, 0.22, -0.25], [0, 0.17, -0.27]], [0.025, 0.02, 0.03], fur);
    faceAnchors(B, { ex: 0.42, ey: 0.16, mouthDir: [0.32, -0.5, 0.8] });
  },
});

// 2. FROG — biker -----------------------------------------------------------
def({
  id: 'croaky', name: 'Croaky Joe', alias: 'Two-Tongues', species: 'Frog', personality: 'smug',
  covering: 'skin', coat: 'green', print: 'webbed', shoe: 6, size: 'small', fiber: { mat: 'leather', col: 'black' }, item: 'aviator lens shard',
  snack: 'fly pie', hobby: 'pond karaoke', job: 'runs the Lily Pad Lounge',
  catch: 'Ribbit, baby.', voice: { pitch: 1.05, rate: 1.1 },
  face: { eye: 'frog', eyeSize: 1.0, lid: 0.45, mouth: 'wide', lidTilt: 0.1 },
  acc: [{ type: 'aviators', dy: 0.0 }, { type: 'earring', side: 1 }],
  build(B) {
    const fur = '#6cc04a', belly = '#e7f3a9';
    buildBody(B, { fur, belly, feet: 'webbed', footCol: '#5aa83c', top: { type: 'leather', col: '#1c1c22', rough: 0.35, sheen: 0.1, inner: '#e33b3b', studs: true }, bottom: { type: 'jeans', col: '#3d5a8a' } });
    head(B, [0.36, 0.22, 0.29], fur, { c: H(0, -0.06, 0), paint: (lx, ly, lz) => (ly < -0.05 && lz > 0.05 ? { col: hex(belly), a: clamp01((-0.05 - ly) * 60) } : null) });
    B.mirror((s) => B.sphere(H(s * 0.15, 0.11, 0.1), 0.11, { col: fur, group: 'head', bone: 'head', k: 0.06 }));
    B.paintFn((x, y, z) => { const n = vnoise(x * 22 + 5, y * 22, z * 22); return n > 0.76 && z < 0.12 ? { col: hex('#4f9a35'), a: clamp01((n - 0.76) * 20) } : null; }, { only: ['head', 'arm', 'hand'] });
    faceAnchors(B, { eyeOrigin: (s) => H(s * 0.15, 0.11, 0.1), eyeDir: (s) => [s * 0.25, 0.35, 0.9], mouthOrigin: H(0, -0.06, 0), mouthDir: [0, -0.25, 1], topOrigin: H(0, 0, 0), topDir: [0, 1, -0.2], noseOrigin: H(0, -0.03, 0), noseDir: [0, 0.05, 1], sideOrigin: H(0, -0.06, 0), sideY: 0 });
  },
});

// 3. CAT — cat burglar -------------------------------------------------
def({
  id: 'mittens', name: 'Mittens Malone', alias: 'The Shadow Paw', species: 'Cat', personality: 'sly',
  covering: 'fur', coat: 'orange', print: 'sneaker', shoe: 5, size: 'small', fiber: { mat: 'knit wool', col: 'black' }, item: 'black beanie thread',
  snack: 'tuna tarts', hobby: 'rooftop parkour', job: 'night-shift "window cleaner"',
  catch: 'Purr-haps.', voice: { pitch: 1.3, rate: 1.15 },
  face: { eye: 'smug', eyeSize: 1.0, lid: 0.5, brow: 0.22, mouth: 'cat', browCol: '#7a3d10' },
  acc: [{ type: 'beanie', col: '#2a2a35', fold: '#34343f' }, { type: 'loot', col: '#d9c9a0' }],
  build(B) {
    const fur = '#f0a04b', light = '#fff1dc', stripe = '#c96a1e';
    buildBody(B, { fur, top: { type: 'turtleneck', col: '#22222b' }, bottom: { type: 'pants', col: '#2a2a33' }, shoes: { type: 'sneakers', col: '#30303a', col2: '#7a7a88', sole: '#e8e8e8' }, gloves: '#2b2b33' });
    head(B, [0.32, 0.275, 0.28], fur);
    B.mirror((s) => B.ell(H(s * 0.2, -0.1, 0.12), [0.12, 0.09, 0.1], { col: fur, group: 'head', bone: 'head', k: 0.06 }));
    muzzle(B, H(0, -0.09, 0.22), [0.1, 0.07, 0.07], light);
    nose(B, H(0, -0.04, 0.285), 0.03, '#e98a9a');
    B.mirror((s) => pointyEar(B, s, { col: fur, inner: '#f5b8b0', x: 0.17, y: 0.18, tx: 0.24, ty: 0.42 }));
    B.paintFn((x, y, z) => { if (y < HC[1] + 0.16 || Math.abs(x) > 0.12) return null; const s = Math.sin(x * 70); return s > 0.5 ? { col: hex(stripe), a: clamp01((s - 0.5) * 4) } : null; }, { only: ['head'] });
    B.paintFn(stripesFn(stripe, { freq: 50, width: 0.22 }), { only: ['tail'] });
    tail(B, [[0, 0.3, -0.17], [0.04, 0.33, -0.3], [0.1, 0.45, -0.36], [0.12, 0.56, -0.33]], [0.045, 0.045, 0.042, 0.04], fur);
    puff(B, [0.12, 0.57, -0.33], 0.042, fur);
    // burglar mask band
    B.paintFn((x, y, z) => {
      if (z < HC[2] + 0.1) return null;
      const d = Math.abs(y - (HC[1] + 0.05)) - (0.042 + Math.abs(x) * 0.12);
      return d < 0.006 ? { col: hex('#272733'), rough: 0.6, a: clamp01(0.5 - d / 0.01) } : null;
    }, { only: ['head'] });
    faceAnchors(B, { ex: 0.38, ey: 0.12 });
  },
});

// 4. RACCOON — jailbird -------------------------------------------------
def({
  id: 'benny', name: 'Bandit Benny', alias: 'Sticky Fingers', species: 'Raccoon', personality: 'goofy',
  covering: 'fur', coat: 'grey', print: 'boot', shoe: 6, size: 'small', fiber: { mat: 'cotton', col: 'black & white striped' }, item: 'chewed toothpick',
  snack: 'garbage nachos', hobby: 'lock picking', job: 'professional dumpster critic',
  catch: 'Wasn\'t me, boss!', voice: { pitch: 1.15, rate: 1.3 },
  face: { eye: 'smug', eyeSize: 0.95, lid: 0.32, brow: 0.3, mouth: 'grin', tooth: 'gold' },
  acc: [{ type: 'flatcap', col: '#5a4a3e' }, { type: 'toothpick' }],
  build(B) {
    const fur = '#8d8a90', dark = '#34303a', light = '#ece7df';
    buildBody(B, { fur, top: { type: 'stripes', col: '#1d1d22', col2: '#f2f2ee' }, bottom: { type: 'pants', col: '#1d1d22' }, shoes: { type: 'boots', col: '#3a2a1e' }, skin: dark });
    head(B, [0.31, 0.27, 0.28], fur);
    B.mirror((s) => B.ell(H(s * 0.22, -0.1, 0.04), [0.12, 0.08, 0.12], { col: light, group: 'head', bone: 'head', k: 0.07, rot: [0, 0, s * -0.5] }));
    muzzle(B, H(0, -0.08, 0.22), [0.085, 0.07, 0.1], light);
    nose(B, H(0, -0.05, 0.315), 0.032, '#1c1a1e');
    B.mirror((s) => roundEar(B, s, { col: fur, inner: '#ddd5cc', x: 0.21, y: 0.22, r: 0.08, yaw: 0.2, roll: 0.45 }));
    B.paintFn((x, y, z) => {
      if (z < HC[2] + 0.06) return null;
      const d = Math.abs(y - (HC[1] + 0.035)) - (0.05 + Math.abs(x) * 0.22);
      if (Math.abs(x) < 0.03) return null;
      return d < 0.006 ? { col: hex(dark), a: clamp01(0.5 - d / 0.01) } : null;
    }, { only: ['head'] });
    tail(B, [[0, 0.3, -0.17], [0, 0.32, -0.3], [0.03, 0.42, -0.42], [0.05, 0.55, -0.45]], [0.06, 0.075, 0.075, 0.05], fur,
      { paint: (lx, ly, lz, x, y, z) => { const s = Math.sin((y - z) * 38); return s > 0.1 ? { col: hex(dark), a: clamp01(s * 4) } : null; } });
    faceAnchors(B, { ex: 0.37, ey: 0.08 });
  },
});

// 5. PIG — tropical tycoon -------------------------------------------------
def({
  id: 'hamhock', name: 'Hamhock Harry', alias: 'The Tropical Tycoon', species: 'Pig', personality: 'chill',
  covering: 'skin', coat: 'pink', print: 'hoof', shoe: 8, size: 'medium', fiber: { mat: 'silk', col: 'teal floral' }, item: 'gold chain link',
  snack: 'truffle fries', hobby: 'counting money', job: 'owns the Squeaky Clean Laundromat',
  catch: 'Relax, it\'s all legit.', voice: { pitch: 0.85, rate: 0.95 },
  face: { eye: 'smug', eyeSize: 0.9, lid: 0.3, brow: 0.15, mouth: 'smirk' },
  acc: [{ type: 'shades', col: '#141414' }, { type: 'chain', r: 0.14, thick: 1.4 }],
  build(B) {
    const fur = '#f5a8b8';
    buildBody(B, { fur, fat: 1.15, feet: 'hoof', hoof: '#a0586a', top: { type: 'hawaii', col: '#2aa3a0', col2: '#ffffff', col3: '#ff8a3d', chest: 'fur' }, bottom: { type: 'shorts', col: '#e9ddc0' } });
    head(B, [0.31, 0.28, 0.28], fur);
    B.cyl(H(0, -0.06, 0.27), 0.04, 0.085, { col: '#f590a6', group: 'snout', bone: 'head', k: 0.04, rr: 0.035, rot: [Math.PI / 2, 0, 0] });
    B.mirror((s) => B.ell(H(s * 0.032, -0.06, 0.315), [0.016, 0.026, 0.02], { op: 1, k: 0.01, col: '#7a3a4a', group: 'nostril', bone: 'head' }));
    B.mirror((s) => B.cone(H(s * 0.17, 0.2, -0.02), H(s * 0.3, 0.2, 0.14), 0.085, 0.03, { col: fur, group: 'ear', bone: s > 0 ? 'earL' : 'earR', k: 0.04, flat: 0.3, face: [s * 0.2, 1, 0.3] }));
    tail(B, [[0, 0.3, -0.18], [0.03, 0.35, -0.24], [-0.02, 0.38, -0.26], [0.0, 0.33, -0.27]], [0.02, 0.018, 0.018, 0.016], fur);
    faceAnchors(B, { ex: 0.36, ey: 0.15, mouthDir: [0, -0.55, 0.85] });
  },
});

// 6. FOX — smooth operator ---------------------------------------------
def({
  id: 'vix', name: 'Slick Vix', alias: 'The Silver Tongue', species: 'Fox', personality: 'sly',
  covering: 'fur', coat: 'red-orange', print: 'loafer', shoe: 7, size: 'medium', fiber: { mat: 'gabardine', col: 'tan' }, item: 'fedora feather',
  snack: 'grape tarts', hobby: 'card tricks', job: 'self-described "investor"',
  catch: 'Trust me, darling.', voice: { pitch: 1.1, rate: 1.0 },
  face: { eye: 'smug', eyeSize: 0.95, lid: 0.55, brow: 0.12, mouth: 'smirk', lidTilt: 0.32 },
  acc: [{ type: 'fedora', col: '#7a5a3a', band: '#2a1f18', scale: 0.95, feather: '#d84a2a', tilt: 0.22 }, { type: 'scarf', col: '#b8282f', stripe: '#f2d36b' }],
  build(B) {
    const fur = '#e8762c', cream = '#fff3e3';
    buildBody(B, { fur, belly: cream, top: { type: 'trench', col: '#c9a26a', inner: '#f3efe4', collar: '#b38c58' }, bottom: { type: 'pants', col: '#3b302a' }, shoes: { type: 'boots', col: '#2a1a12' }, skin: '#2a2025', belt: { col: '#6b4a2e' } });
    head(B, [0.3, 0.265, 0.27], fur);
    B.mirror((s) => B.cone(H(s * 0.16, -0.08, 0.06), H(s * 0.33, -0.16, 0.02), 0.11, 0.03, { col: cream, group: 'head', bone: 'head', k: 0.06 }));
    B.cone(H(0, -0.05, 0.1), H(0, -0.09, 0.36), 0.13, 0.035, { col: fur, group: 'snout', bone: 'head', k: 0.06, flat: 0.75, face: [0, 1, 0],
      paint: (lx, ly, lz, x, y) => (y < HC[1] - 0.075 ? { col: hex(cream), a: clamp01((HC[1] - 0.075 - y) * 80) } : null) });
    nose(B, H(0, -0.075, 0.385), 0.028, '#1c1618');
    B.paintFn((x, y, z) => { if (z < HC[2] + 0.12) return null; const d = y - (HC[1] - 0.06) + Math.abs(x) * 0.25; return d < 0 ? { col: hex(cream), a: clamp01(-d * 70) } : null; }, { only: ['head'] });
    B.mirror((s) => pointyEar(B, s, { col: fur, inner: '#fff0e0', x: 0.16, y: 0.18, tx: 0.27, ty: 0.48, r1: 0.1, tipCol: '#2a1f1f', tipR: 0.075 }));
    tail(B, [[0, 0.3, -0.17], [0.05, 0.3, -0.32], [0.14, 0.4, -0.44], [0.18, 0.55, -0.45]], [0.05, 0.1, 0.11, 0.06], fur,
      { paint: (lx, ly, lz, x, y) => (y > 0.5 ? { col: hex(cream), a: clamp01((y - 0.5) * 60) } : null) });
    faceAnchors(B, { ex: 0.36, ey: 0.1, mouthOrigin: H(0, -0.05, 0.1), mouthDir: [0, -0.45, 0.9] });
  },
});

// 7. BEAR — the muscle -------------------------------------------------
def({
  id: 'grizz', name: 'Grizz Knuckles', alias: 'The Wall', species: 'Bear', personality: 'tough',
  covering: 'fur', coat: 'brown', print: 'boot', shoe: 13, size: 'big', fiber: { mat: 'cotton', col: 'white' }, item: 'red bandana scrap',
  snack: 'honey buns', hobby: 'arm wrestling', job: 'bouncer at the Honeypot Club',
  catch: 'You talkin\' to me?', voice: { pitch: 0.5, rate: 0.85 },
  face: { eye: 'angry', eyeSize: 0.85, lid: 0.35, brow: 0.42, mouth: 'frown' },
  acc: [{ type: 'bandana', col: '#c23030' }, { type: 'bandaid', side: 1 }],
  build(B) {
    const fur = '#8a5a3c', muz = '#d9b48a';
    buildBody(B, { fur, fat: 1.18, armScale: 1.25, top: { type: 'tank', col: '#f1f1ee' }, bottom: { type: 'jeans', col: '#33496e' }, shoes: { type: 'boots', col: '#2b1d14' }, belt: { col: '#2a1c12' } });
    head(B, [0.32, 0.29, 0.28], fur);
    muzzle(B, H(0, -0.08, 0.2), [0.13, 0.1, 0.11], muz);
    nose(B, H(0, -0.03, 0.31), 0.045, '#2a1a14');
    B.mirror((s) => roundEar(B, s, { col: fur, inner: '#c8946a', x: 0.21, y: 0.24, r: 0.085, roll: 0.35 }));
    // heart tattoo on left arm
    B.paintFn((x, y, z) => {
      const u = (x - 0.19) / 0.03, v = (y - 0.55) / 0.03;
      const heart = Math.pow(u * u + v * v - 1, 3) - u * u * v * v * v;
      if (z < 0.0 || heart > 0.4) return null;
      return { col: hex('#c8323a'), a: clamp01(0.4 - heart) * 2.5 };
    }, { only: ['arm'] });
    tail(B, [[0, 0.3, -0.18], [0, 0.31, -0.23]], [0.05, 0.045], fur);
    faceAnchors(B, { ex: 0.38, ey: 0.13 });
  },
});

// 8. RABBIT — hustler --------------------------------------------------
def({
  id: 'bugsy', name: 'Bugsy Clover', alias: 'Lucky Feet', species: 'Rabbit', personality: 'hyper',
  covering: 'fur', coat: 'white', print: 'sneaker', shoe: 9, size: 'small', fiber: { mat: 'nylon', col: 'purple' }, item: 'four-leaf clover',
  snack: 'carrot cake', hobby: 'street dice', job: 'runs a "totally legal" carrot stand',
  catch: 'What\'s up, chump?', voice: { pitch: 1.45, rate: 1.35 },
  face: { eye: 'smug', eyeSize: 1.05, lid: 0.3, brow: 0.2, mouth: 'grin', buck: true },
  acc: [{ type: 'chain', r: 0.13 }, { type: 'earring', side: -1 }],
  build(B) {
    const fur = '#f4f1ee', pink = '#f7b6c2';
    buildBody(B, { fur, feet: 'big', top: { type: 'tracksuit', col: '#6a3fb5', col2: '#ffffff', cuff: '#4f2c8c' }, bottom: { type: 'track', col: '#6a3fb5' }, shoes: { type: 'sneakers', col: '#f4f4f4', col2: '#6a3fb5', sole: '#ffffff' } });
    head(B, [0.29, 0.28, 0.27], fur);
    B.mirror((s) => B.ell(H(s * 0.07, -0.08, 0.22), [0.075, 0.065, 0.07], { col: fur, group: 'muzzle', bone: 'head', k: 0.04 }));
    nose(B, H(0, -0.03, 0.285), 0.026, pink);
    // long ears, right one bent
    B.cone(H(0.1, 0.2, -0.02), H(0.15, 0.62, -0.06), 0.075, 0.06, { col: fur, group: 'ear', bone: 'earL', k: 0.05, flat: 0.4, face: [0.2, 0, 1] });
    B.cone(H(-0.1, 0.2, -0.02), H(-0.14, 0.45, -0.05), 0.075, 0.068, { col: fur, group: 'ear', bone: 'earR', k: 0.05, flat: 0.4, face: [-0.2, 0, 1] });
    B.cone(H(-0.14, 0.45, -0.05), H(-0.3, 0.5, 0.02), 0.068, 0.055, { col: fur, group: 'ear', bone: 'earR', k: 0.03, flat: 0.4, face: [0, 1, 0.5] });
    B.paintFn((x, y, z) => (z > HC[2] - 0.02 && Math.abs(x) > 0.08 && y > HC[1] + 0.25 ? { col: hex(pink), a: clamp01((z - HC[2] + 0.02) * 40) * 0.9 } : null), { only: ['ear'] });
    B.setBone('earL', H(0.1, 0.25, -0.02)); B.setBone('earR', H(-0.1, 0.25, -0.02));
    puff(B, [0, 0.33, -0.2], 0.07, fur);
    faceAnchors(B, { ex: 0.36, ey: 0.08, mouthDir: [0, -0.48, 0.88] });
  },
});

// 9. PENGUIN — high-society con artist ------------------------------------
def({
  id: 'tux', name: 'Tux Montana', alias: 'The Gentleman', species: 'Penguin', personality: 'dramatic',
  covering: 'feathers', coat: 'black & white', print: 'webbed', shoe: 7, size: 'small', fiber: { mat: 'velvet', col: 'black' }, item: 'monocle chain',
  snack: 'caviar crackers', hobby: 'ballroom dancing', job: 'fake count of "Penguinia"',
  catch: 'How utterly vulgar.', voice: { pitch: 0.95, rate: 0.9 },
  face: { eye: 'smug', eyeSize: 0.9, lid: 0.45, brow: 0.0, mouth: 'flat' },
  acc: [{ type: 'tophat', col: '#16161c', band: '#8a1f2b', scale: 0.9 }, { type: 'monocle' }, { type: 'cane' }],
  build(B) {
    const fur = '#25252e', white = '#f7f6f2';
    buildBody(B, { fur, belly: white, hands: 'flipper', feet: 'webbed', footCol: '#f29a2e', fat: 1.1, top: { type: 'tux', col: '#18181f', inner: white, bowtie: '#c0202c', lapel: '#0f0f14', rough: 0.4 } });
    head(B, [0.3, 0.29, 0.28], fur, { k: 0.14, paint: (lx, ly, lz, x, y, z) => { const d = Math.hypot(lx / 0.22, (ly + 0.06) / 0.18) - 1; return lz > 0.12 && d < 0.05 ? { col: hex(white), a: clamp01(0.5 - d * 12) } : null; } });
    B.cone(H(0, -0.03, 0.22), H(0, -0.06, 0.38), 0.06, 0.012, { col: '#f29a2e', group: 'beak', bone: 'head', k: 0.025, flat: 0.6, face: [0, 1, 0], rough: 0.4 });
    puff(B, [0, 0.25, -0.18], 0.05, fur);
    faceAnchors(B, { ex: 0.34, ey: 0.12, mouthOrigin: H(0, -0.04, 0.2), mouthDir: [0, -0.6, 0.8] });
  },
});

// 10. CROCODILE — hoodie enforcer ------------------------------------------
def({
  id: 'snappy', name: 'Snappy Sal', alias: 'Jaws Junior', species: 'Crocodile', personality: 'tough',
  covering: 'scales', coat: 'green', print: 'sneaker', shoe: 11, size: 'big', fiber: { mat: 'fleece', col: 'red' }, item: 'red baseball cap',
  snack: 'swamp jerky', hobby: 'skateboarding', job: 'debt collector',
  catch: 'Snap snap, pal.', voice: { pitch: 0.65, rate: 1.0 },
  face: { eye: 'angry', eyeSize: 0.85, lid: 0.5, brow: 0.35, mouth: 'grin', tooth: 'gold', browCol: '#2c4a2a' },
  acc: [{ type: 'cap', col: '#c22f2f', backwards: true, scale: 0.92 }],
  build(B) {
    const fur = '#4f8f4a', belly = '#c9d98a';
    buildBody(B, { fur, belly, top: { type: 'hoodie', col: '#c22f2f' }, bottom: { type: 'jeans', col: '#2f3b52' }, shoes: { type: 'sneakers', col: '#f2f2f2', col2: '#c22f2f', sole: '#2a2a2a' } });
    head(B, [0.28, 0.24, 0.27], fur, { c: H(0, 0.0, -0.02) });
    B.box(H(0, -0.09, 0.27), [0.14, 0.07, 0.2], 0.06, { col: fur, group: 'snout', bone: 'head', k: 0.07, paint: (lx, ly) => (ly < -0.02 ? { col: hex(belly), a: clamp01((-0.02 - ly) * 60) } : null) });
    B.mirror((s) => {
      B.sphere(H(s * 0.12, 0.13, 0.1), 0.085, { col: fur, group: 'head', bone: 'head', k: 0.06 });
      B.sphere(H(s * 0.05, -0.03, 0.44), 0.02, { col: fur, group: 'snout', bone: 'head', k: 0.02 });
      teethRow(B, [H(s * 0.135, -0.11, 0.18), H(s * 0.13, -0.11, 0.26), H(s * 0.12, -0.11, 0.34)], 0.013, false);
    });
    B.paintFn((x, y, z) => { const n = vnoise(x * 26, y * 26, z * 26); return n > 0.7 && y > 0.25 ? { col: hex('#3e7438'), a: clamp01((n - 0.7) * 15) } : null; }, { only: ['head', 'snout', 'tail', 'arm'] });
    tail(B, [[0, 0.28, -0.17], [0, 0.18, -0.35], [0, 0.08, -0.55], [0, 0.04, -0.7]], [0.1, 0.085, 0.06, 0.03], fur, { k: 0.05 });
    B.mirror((s) => { for (let i = 0; i < 4; i++) B.cone([s * 0.03, 0.24 - i * 0.05, -0.26 - i * 0.1], [s * 0.03, 0.29 - i * 0.05, -0.27 - i * 0.1], 0.025, 0.005, { col: '#3e7438', group: 'tail', bone: 'tail', k: 0.02 }); });
    faceAnchors(B, { eyeOrigin: (s) => H(s * 0.12, 0.13, 0.1), eyeDir: (s) => [s * 0.25, 0.35, 0.9], mouthOrigin: H(0, -0.1, 0.25), mouthDir: [0, -0.2, 1], noseOrigin: H(0, -0.05, 0.3), noseDir: [0, 0.2, 1], topOrigin: H(0, 0, -0.04) });
  },
});

// 11. OWL — the brains --------------------------------------------------
def({
  id: 'hoot', name: 'Hoot Hooligan', alias: 'The Night Accountant', species: 'Owl', personality: 'smug',
  covering: 'feathers', coat: 'brown', print: 'talon', shoe: 5, size: 'small', fiber: { mat: 'wool', col: 'green' }, item: 'brown feather',
  snack: 'mouse-shaped gummies', hobby: 'cooking the books', job: 'accountant for "various clients"',
  catch: 'Whooo, me?', voice: { pitch: 1.0, rate: 0.95 },
  face: { eye: 'wide', eyeSize: 1.15, lid: 0.35, brow: 0.3, mouth: 'flat', browCol: '#3b2414' },
  acc: [{ type: 'chain', r: 0.13 }],
  build(B) {
    const fur = '#9b6b44', light = '#ead2a8';
    buildBody(B, { fur, belly: light, hands: 'wing', feet: 'bird', footCol: '#e0a040', fat: 1.12, wingTip: '#6e4a2e', top: { type: 'varsity', col: '#2f6b3f', sleeve: '#efe3c8', col2: '#efe3c8', inner: '#efe3c8', cuff: '#2f6b3f' }, bottom: { type: 'pants', col: '#4a3a2a' } });
    head(B, [0.32, 0.29, 0.28], fur, { k: 0.12, paint: (lx, ly, lz, x) => { if (lz < 0.1) return null; const ax = Math.abs(lx) - 0.11; const d = Math.hypot(ax / 0.13, (ly - 0.02) / 0.14) - 1; return d < 0.1 ? { col: hex(light), a: clamp01(0.5 - d * 8) } : null; } });
    B.mirror((s) => B.cone(H(s * 0.17, 0.2, 0.02), H(s * 0.26, 0.38, -0.02), 0.06, 0.012, { col: fur, group: 'ear', bone: s > 0 ? 'earL' : 'earR', k: 0.04, flat: 0.5 }));
    B.cone(H(0, -0.02, 0.24), H(0, -0.1, 0.3), 0.04, 0.008, { col: '#e8a83a', group: 'beak', bone: 'head', k: 0.02, rough: 0.4 });
    
    tail(B, [[0, 0.3, -0.17], [0, 0.2, -0.27]], [0.06, 0.03], fur, { flat: 0.4, face: [0, 1, 0] });
    faceAnchors(B, { ex: 0.38, ey: 0.06, mouthOrigin: H(0, -0.06, 0.15), mouthDir: [0, -0.5, 0.85] });
  },
});

// 12. HIPPO — the matriarch --------------------------------------------
def({
  id: 'hippolita', name: 'Mama Hippolita', alias: 'The Diva', species: 'Hippo', personality: 'sassy',
  covering: 'skin', coat: 'lavender', print: 'loafer', shoe: 10, size: 'big', fiber: { mat: 'faux fur', col: 'pink' }, item: 'loose pearl',
  snack: 'cream puffs', hobby: 'bingo night', job: 'owns the Mud Spa & Casino',
  catch: 'Darling, PLEASE.', voice: { pitch: 0.8, rate: 0.95 },
  face: { eye: 'smug', eyeSize: 0.85, lid: 0.4, brow: 0.0, mouth: 'smirk', lidTilt: 0.05 },
  acc: [{ type: 'heartshades', col: '#ff3b8a', lens: '#5a1030', dy: 0.02 }, { type: 'pearls', r: 0.15 }, { type: 'earring', side: 1 }, { type: 'earring', side: -1 }],
  build(B) {
    const fur = '#a596c4';
    buildBody(B, { fur, fat: 1.2, top: { type: 'coat', col: '#ff8fc8', inner: '#ffd6ec', collar: '#fff0f8', pattern: 'leopard', col2: '#d4609c' }, bottom: { type: 'pants', col: '#3a2a48' }, shoes: { type: 'boots', col: '#ff5fa8', sole: '#7a2050' } });
    head(B, [0.32, 0.27, 0.27], fur, { c: H(0, 0.03, -0.02) });
    muzzle(B, H(0, -0.09, 0.18), [0.22, 0.15, 0.16], '#b9aad6');
    B.mirror((s) => B.ell(H(s * 0.07, 0.02, 0.29), [0.02, 0.012, 0.02], { op: 1, k: 0.012, col: '#4a3a5a', group: 'nostril', bone: 'head' }));
    B.mirror((s) => roundEar(B, s, { col: fur, inner: '#e7a3c0', x: 0.2, y: 0.25, r: 0.05, roll: 0.5 }));
    // fluffy collar
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; B.sphere([Math.sin(a) * 0.15, 0.7, Math.cos(a) * 0.13], 0.055, { col: '#fff0f8', group: 'collar', bone: 'spine', k: 0.03 }); }
    tail(B, [[0, 0.3, -0.2], [0, 0.24, -0.26]], [0.03, 0.025], fur);
    faceAnchors(B, { ex: 0.42, ey: 0.2, mouthOrigin: H(0, -0.09, 0.18), mouthDir: [0, -0.5, 0.85] });
  },
});

// 13. MOUSE — the nervous accountant -----------------------------------
def({
  id: 'squeaks', name: 'Squeaks Gambino', alias: 'Little Cheese', species: 'Mouse', personality: 'nervous',
  covering: 'fur', coat: 'grey', print: 'loafer', shoe: 3, size: 'small', fiber: { mat: 'wool', col: 'grey' }, item: 'cheese crumbs',
  snack: 'aged gouda', hobby: 'collecting tiny spoons', job: 'getaway driver (tiny car)',
  catch: 'I-I-I can explain!', voice: { pitch: 1.7, rate: 1.4 },
  face: { eye: 'bead', eyeSize: 1.0, lid: 0.12, brow: -0.15, mouth: 'flat' },
  acc: [{ type: 'fedora', col: '#3a3a44', band: '#1a1a20', scale: 0.82, tilt: -0.1 }],
  build(B) {
    const fur = '#a9a6b3';
    buildBody(B, { fur, top: { type: 'vest', col: '#5a5a66', inner: '#f2efe8', pattern: 'pinstripe', col2: '#8a8a96' }, bottom: { type: 'pants', col: '#3a3a44' }, shoes: { type: 'boots', col: '#5a3a24' }, torsoScale: 0.95 });
    head(B, [0.28, 0.26, 0.26], fur);
    B.cone(H(0, -0.04, 0.12), H(0, -0.08, 0.33), 0.12, 0.035, { col: '#d8d3de', group: 'snout', bone: 'head', k: 0.06, flat: 0.8, face: [0, 1, 0] });
    nose(B, H(0, -0.075, 0.355), 0.026, '#ff8fa8');
    B.mirror((s) => roundEar(B, s, { col: fur, inner: '#f7b0c2', x: 0.22, y: 0.24, r: 0.14, roll: 0.25, yaw: 0.1, flat: 0.3 }));
    tail(B, [[0, 0.3, -0.17], [0.05, 0.2, -0.32], [0.15, 0.12, -0.4], [0.25, 0.15, -0.42]], [0.018, 0.016, 0.013, 0.01], '#f2a8b8');
    faceAnchors(B, { ex: 0.34, ey: 0.08, mouthOrigin: H(0, -0.04, 0.12), mouthDir: [0, -0.6, 0.8] });
  },
});

// 14. LION — the king ----------------------------------------------------
def({
  id: 'rex', name: 'Rex Mane', alias: 'King of the Docks', species: 'Lion', personality: 'boss',
  covering: 'fur', coat: 'golden', print: 'boot', shoe: 11, size: 'big', fiber: { mat: 'leather', col: 'black' }, item: 'golden mane hair',
  snack: 'steak sliders', hobby: 'motorcycle polishing', job: 'leader of the Dockside Roarers',
  catch: 'Bow down, kitten.', voice: { pitch: 0.6, rate: 0.9 },
  face: { eye: 'smug', eyeSize: 0.9, lid: 0.45, brow: 0.3, mouth: 'smirk', browCol: '#6a3410' },
  acc: [{ type: 'aviators' }, { type: 'chain', r: 0.15, thick: 1.2 }],
  build(B) {
    const fur = '#e8b04a', mane = '#b8561e', cream = '#fff0d0';
    buildBody(B, { fur, fat: 1.08, armScale: 1.12, top: { type: 'leather', col: '#1b1b20', rough: 0.35, inner: '#e8e2d2', studs: true }, bottom: { type: 'jeans', col: '#2a3a5a' }, shoes: { type: 'boots', col: '#1a1a1a' } });
    head(B, [0.29, 0.27, 0.27], fur);
    // mane ring
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = 0.29;
      B.sphere(H(Math.cos(a) * r, Math.sin(a) * r * 0.95 + 0.02, -0.06), 0.11 + (i % 2) * 0.02, { col: mane, group: 'mane', bone: 'head', k: 0.06 });
    }
    B.sphere(H(0, 0.1, -0.12), 0.27, { col: mane, group: 'mane', bone: 'head', k: 0.08 });
    B.paintFn((x, y, z) => { const n = vnoise(x * 30, y * 30, z * 30); return n > 0.6 ? { col: hex('#9a4416'), a: clamp01((n - 0.6) * 6) } : null; }, { only: ['mane'] });
    muzzle(B, H(0, -0.08, 0.21), [0.11, 0.08, 0.09], cream);
    nose(B, H(0, -0.03, 0.29), 0.035, '#6a3a2a');
    B.mirror((s) => roundEar(B, s, { col: fur, inner: '#c98a40', x: 0.2, y: 0.24, z: 0.03, r: 0.07, roll: 0.3 }));
    tail(B, [[0, 0.3, -0.17], [0.05, 0.25, -0.35], [0.12, 0.35, -0.45]], [0.03, 0.025, 0.02], fur);
    puff(B, [0.13, 0.38, -0.46], 0.055, mane);
    faceAnchors(B, { ex: 0.36, ey: 0.1, sideOrigin: H(0, 0, 0.08) });
  },
});

// 15. PANDA — the bruiser -----------------------------------------------
def({
  id: 'bamboo', name: 'Bamboo Bruiser', alias: 'Kung Pow', species: 'Panda', personality: 'tough',
  covering: 'fur', coat: 'black & white', print: 'sneaker', shoe: 12, size: 'big', fiber: { mat: 'nylon', col: 'green' }, item: 'chewed bamboo stick',
  snack: 'bamboo crisps', hobby: 'kickboxing', job: 'gym owner (nobody works out there)',
  catch: 'Hi-YAH!', voice: { pitch: 0.7, rate: 1.05 },
  face: { eye: 'angry', eyeSize: 0.85, lid: 0.3, brow: 0.35, mouth: 'smirk', lidCol: '#1f1f25', browCol: '#1a1a1f' },
  acc: [{ type: 'headband', col: '#d62828' }, { type: 'bandaid', side: -1 }],
  build(B) {
    const fur = '#f4f2ee', dark = '#1f1f25';
    buildBody(B, { fur, fat: 1.15, armScale: 1.15, skin: dark, top: { type: 'tracksuit', col: '#2e8b57', col2: '#f2d34b', cuff: '#1f6a40' }, bottom: { type: 'track', col: '#2e8b57' }, shoes: { type: 'sneakers', col: '#f4f4f4', col2: '#2e8b57', sole: '#e8e8e8' } });
    head(B, [0.32, 0.29, 0.28], fur);
    muzzle(B, H(0, -0.09, 0.2), [0.11, 0.08, 0.1], fur);
    nose(B, H(0, -0.04, 0.3), 0.035, dark);
    B.mirror((s) => roundEar(B, s, { col: dark, x: 0.22, y: 0.24, r: 0.085, roll: 0.35 }));
    B.paintFn((x, y, z) => {
      if (z < HC[2] + 0.1) return null;
      const ax = Math.abs(x) - 0.11, ay = y - (HC[1] + 0.03);
      const rx = ax * Math.cos(0.5) - ay * Math.sin(0.5), ry = ax * Math.sin(0.5) + ay * Math.cos(0.5);
      const d = Math.hypot(rx / 0.075, ry / 0.1) - 1;
      return d < 0.1 ? { col: hex(dark), a: clamp01(0.5 - d * 8) } : null;
    }, { only: ['head'] });
    puff(B, [0, 0.32, -0.19], 0.05, fur);
    faceAnchors(B, { ex: 0.38, ey: 0.1 });
  },
});

// 16. GOAT — punk --------------------------------------------------------
def({
  id: 'billy', name: 'Billy Headbutt', alias: 'The Battering Ram', species: 'Goat', personality: 'punk',
  covering: 'fur', coat: 'cream', print: 'hoof', shoe: 7, size: 'medium', fiber: { mat: 'denim', col: 'blue' }, item: 'metal spike',
  snack: 'tin-can chips', hobby: 'bass guitar', job: 'lead singer of "The Head-Bangers"',
  catch: 'Baaaa-d to the bone.', voice: { pitch: 0.95, rate: 1.2 },
  face: { eye: 'smug', eyeSize: 0.85, lid: 0.4, brow: 0.38, mouth: 'smirk', lidTilt: 0.25 },
  acc: [{ type: 'spikecollar' }, { type: 'earring', side: 1 }, { type: 'nosering' }],
  build(B) {
    const fur = '#ece4d2', grey = '#b9ae9a';
    buildBody(B, { fur, hands: 'hoof', feet: 'hoof', hoof: '#4a3a30', top: { type: 'vest', col: '#4a6fa5', inner: '#1d1d22', openW: 0.07 }, bottom: { type: 'pants', col: '#1d1d22' } });
    head(B, [0.27, 0.27, 0.27], fur);
    muzzle(B, H(0, -0.1, 0.17), [0.12, 0.11, 0.14], fur);
    nose(B, H(0, -0.06, 0.3), 0.03, '#6a5a50');
    B.cone(H(0, -0.2, 0.16), H(0, -0.33, 0.14), 0.05, 0.012, { col: grey, group: 'beard', bone: 'head', k: 0.03 });
    B.mirror((s) => {
      B.chain([H(s * 0.09, 0.22, 0.02), H(s * 0.14, 0.34, -0.08), H(s * 0.18, 0.35, -0.2), H(s * 0.2, 0.27, -0.27)], [0.042, 0.035, 0.026, 0.012], { col: '#6a5a4a', group: 'horn', bone: 'head', k: 0.025, rough: 0.5 });
      B.cone(H(s * 0.2, 0.08, -0.02), H(s * 0.36, 0.02, 0.06), 0.05, 0.025, { col: fur, group: 'ear', bone: s > 0 ? 'earL' : 'earR', k: 0.04, flat: 0.35, face: [0, 1, 0.2] });
    });
    // spiky punk tuft
    for (let i = 0; i < 4; i++) B.cone(H(0, 0.24 - i * 0.03, 0.06 - i * 0.07), H(0, 0.36 - i * 0.03, 0.04 - i * 0.09), 0.04, 0.008, { col: '#2fb36b', group: 'hair', bone: 'head', k: 0.03 });
    tail(B, [[0, 0.3, -0.18], [0, 0.38, -0.23]], [0.03, 0.02], fur);
    faceAnchors(B, { ex: 0.36, ey: 0.12, mouthOrigin: H(0, -0.1, 0.17), mouthDir: [0, -0.4, 0.9] });
  },
});

// 17. SHEEP — biker queen ----------------------------------------------
def({
  id: 'wanda', name: 'Wooly Wanda', alias: 'The Fleece', species: 'Sheep', personality: 'sassy',
  covering: 'wool', coat: 'white', print: 'boot', shoe: 6, size: 'medium', fiber: { mat: 'leather', col: 'black' }, item: 'tuft of wool',
  snack: 'clover cookies', hobby: 'motorbike racing', job: 'runs the Shear Madness salon',
  catch: 'Ewe got a problem?', voice: { pitch: 1.15, rate: 1.0 },
  face: { eye: 'smug', eyeSize: 0.95, lid: 0.38, brow: 0.2, mouth: 'smirk', lidCol: '#3b3540' },
  acc: [{ type: 'eyepatch', side: 'R' }, { type: 'earring', side: 1 }],
  build(B) {
    const face = '#4a4250', wool = '#f6f1e8';
    buildBody(B, { fur: wool, skin: face, top: { type: 'leather', col: '#1d1d24', rough: 0.35, inner: '#ff6fae', studs: true }, bottom: { type: 'pants', col: '#2a2a33' }, shoes: { type: 'boots', col: '#2a1a12' } });
    head(B, [0.25, 0.27, 0.26], face, { c: H(0, -0.02, 0.04) });
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; B.sphere(H(Math.cos(a) * 0.17, 0.16 + Math.sin(a) * 0.05, -0.04 + Math.sin(a) * 0.12), 0.11, { col: wool, group: 'wool', bone: 'head', k: 0.04 }); }
    B.sphere(H(0, 0.24, 0.02), 0.12, { col: wool, group: 'wool', bone: 'head', k: 0.04 });
    B.sphere(H(0, 0.12, -0.14), 0.18, { col: wool, group: 'wool', bone: 'head', k: 0.06 });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; B.sphere([Math.sin(a) * 0.14, 0.7, Math.cos(a) * 0.12], 0.05, { col: wool, group: 'wool', bone: 'spine', k: 0.03 }); }
    B.mirror((s) => B.cone(H(s * 0.2, 0.06, 0.0), H(s * 0.36, 0.0, 0.06), 0.05, 0.03, { col: face, group: 'ear', bone: s > 0 ? 'earL' : 'earR', k: 0.03, flat: 0.4, face: [0, 1, 0.2] }));
    puff(B, [0, 0.32, -0.2], 0.07, wool);
    faceAnchors(B, { ex: 0.34, ey: 0.06, hc: H(0, -0.02, 0.04), mouthDir: [0, -0.5, 0.85] });
  },
});

// 18. DUCK — smuggler -----------------------------------------------------
def({
  id: 'quackers', name: 'Quackers Capone', alias: 'The Harbour Master', species: 'Duck', personality: 'goofy',
  covering: 'feathers', coat: 'white', print: 'webbed', shoe: 6, size: 'small', fiber: { mat: 'cotton', col: 'blue & white striped' }, item: 'white feather',
  snack: 'breadcrumb bagels', hobby: 'model ships', job: 'ferry captain (smuggles rubber ducks)',
  catch: 'Quack-a-doodle-NO.', voice: { pitch: 1.3, rate: 1.25 },
  face: { eye: 'bead', eyeSize: 0.95, lid: 0.25, brow: 0.25, mouth: 'flat' },
  acc: [{ type: 'captain', col: '#1d2a4a', scale: 0.92 }],
  build(B) {
    const fur = '#fbfaf5', orange = '#f39a2c';
    buildBody(B, { fur, hands: 'wing', feet: 'webbed', footCol: orange, top: { type: 'sailor', col: '#2a4a8a', pattern: 'stripes', col2: '#f6f6f2' }, bottom: { type: 'shorts', col: '#1d2a4a' } });
    head(B, [0.29, 0.29, 0.28], fur);
    B.ell(H(0, -0.06, 0.27), [0.13, 0.04, 0.13], { col: orange, group: 'beak', bone: 'head', k: 0.04, rough: 0.45 });
    B.paintFn((x, y, z) => (y < HC[1] - 0.06 ? { col: hex('#d87e1a'), a: clamp01((HC[1] - 0.06 - y) * 90) } : null), { only: ['beak'] });
    for (let i = 0; i < 3; i++) B.cone(H(0, 0.25, -0.02 - i * 0.04), H((i - 1) * 0.05, 0.36, -0.06 - i * 0.04), 0.03, 0.006, { col: fur, group: 'head', bone: 'head', k: 0.03 });
    tail(B, [[0, 0.32, -0.18], [0, 0.4, -0.26]], [0.05, 0.02], fur, { flat: 0.5, face: [0, 1, 0] });
    faceAnchors(B, { ex: 0.38, ey: 0.13, mouthOrigin: H(0, -0.06, 0.2), mouthDir: [0, 0.2, 1] });
  },
});

// 19. HEDGEHOG — punk rocker --------------------------------------------
def({
  id: 'spike', name: 'Spike Pricklestein', alias: 'Pincushion', species: 'Hedgehog', personality: 'punk',
  covering: 'quills', coat: 'brown', print: 'boot', shoe: 4, size: 'small', fiber: { mat: 'leather', col: 'black' }, item: 'brown quill',
  snack: 'beetle brittle', hobby: 'drums', job: 'graffiti "artist"',
  catch: 'Get the point?', voice: { pitch: 1.4, rate: 1.4 },
  face: { eye: 'smug', eyeSize: 0.95, lid: 0.4, brow: 0.35, mouth: 'grin' },
  acc: [{ type: 'spikecollar' }, { type: 'roundshades', col: '#111', dy: 0.01 }],
  build(B) {
    const face = '#efd6b0', quill = '#6a4a34';
    buildBody(B, { fur: face, top: { type: 'vest', col: '#1c1c22', inner: '#d63a3a', studs: true, rough: 0.4 }, bottom: { type: 'pants', col: '#3a2a5a', pattern: 'plaid', col2: '#d63a3a' }, shoes: { type: 'boots', col: '#1a1a1a' } });
    head(B, [0.28, 0.26, 0.26], face);
    B.cone(H(0, -0.05, 0.12), H(0, -0.08, 0.32), 0.12, 0.03, { col: face, group: 'snout', bone: 'head', k: 0.06, flat: 0.85, face: [0, 1, 0] });
    nose(B, H(0, -0.08, 0.34), 0.028, '#1a1414');
    B.mirror((s) => roundEar(B, s, { col: face, inner: '#e9a88e', x: 0.2, y: 0.18, z: 0.06, r: 0.05, roll: 0.3 }));
    // quills: many cones over the back of the head and upper back
    let n = 0;
    for (let r = 0; r < 4; r++) for (let i = 0; i < 7; i++) {
      const a = (i / 6 - 0.5) * 2.4; const el = 0.2 + r * 0.32;
      const dir = [Math.sin(a) * Math.cos(el) * 0.9, Math.sin(el) * 0.6 + 0.1, -Math.cos(a) * Math.cos(el) - 0.2];
      const base = H(dir[0] * 0.2, 0.05 + dir[1] * 0.2, -0.02 + dir[2] * 0.18);
      const tip = H(dir[0] * 0.42, 0.12 + dir[1] * 0.44 + 0.08, -0.06 + dir[2] * 0.44);
      B.cone(base, tip, 0.065, 0.012, { col: quill, group: 'quill', bone: 'head', k: 0.03, paint: (lx, ly) => (ly > 0.17 ? { col: hex('#e9d8c0'), a: clamp01((ly - 0.17) * 40) } : null) });
      n++;
    }
    for (let i = 0; i < 5; i++) { const a = (i / 4 - 0.5) * 2.2; B.cone([Math.sin(a) * 0.1, 0.6, -0.1], [Math.sin(a) * 0.25, 0.62, -0.3], 0.06, 0.012, { col: quill, group: 'quill', bone: 'spine', k: 0.03 }); }
    // pink mohawk
    for (let i = 0; i < 4; i++) B.cone(H(0, 0.24 - i * 0.025, 0.08 - i * 0.07), H(0, 0.42 - i * 0.02, 0.1 - i * 0.09), 0.04, 0.008, { col: '#ff4fa3', group: 'hair', bone: 'head', k: 0.025 });
    faceAnchors(B, { ex: 0.34, ey: 0.1, mouthOrigin: H(0, -0.05, 0.12), mouthDir: [0, -0.6, 0.8] });
  },
});

// 20. KOALA — sleepy lookout -------------------------------------------
def({
  id: 'eddie', name: 'Eucalyptus Eddie', alias: 'Sleepy Eyes', species: 'Koala', personality: 'chill',
  covering: 'fur', coat: 'grey', print: 'sneaker', shoe: 7, size: 'medium', fiber: { mat: 'cotton fleece', col: 'blue-grey' }, item: 'eucalyptus leaf',
  snack: 'eucalyptus gum', hobby: 'napping', job: '"lookout" (always asleep)',
  catch: 'Wha—? I was awake.', voice: { pitch: 0.9, rate: 0.75 },
  face: { eye: 'smug', eyeSize: 0.9, lid: 0.62, brow: 0.0, mouth: 'flat', lidTilt: 0.0 },
  acc: [{ type: 'headphones', col: '#222', cup: '#2fb3a0' }],
  build(B) {
    const fur = '#9ea2ad', light = '#eceaf0';
    buildBody(B, { fur, belly: light, top: { type: 'hoodie', col: '#5f7894' }, bottom: { type: 'track', col: '#2d2d36' }, shoes: { type: 'sneakers', col: '#2fb3a0', col2: '#f4f4f4', sole: '#f4f4f4' } });
    head(B, [0.32, 0.28, 0.28], fur);
    B.mirror((s) => {
      B.ell(H(s * 0.3, 0.12, -0.03), [0.13, 0.12, 0.07], { col: fur, group: 'ear', bone: s > 0 ? 'earL' : 'earR', k: 0.05, rot: [0, s * 0.3, 0] });
      B.paintEll(H(s * 0.32, 0.12, 0.02), [0.09, 0.08, 0.05], light, { only: ['ear'], rot: [0, s * 0.3, 0] });
    });
    B.ell(H(0, -0.02, 0.28), [0.05, 0.075, 0.04], { col: '#2c2a30', group: 'nose', bone: 'head', k: 0.03, rough: 0.3 });
    faceAnchors(B, { ex: 0.4, ey: 0.07, mouthDir: [0, -0.5, 0.85], sideY: -0.25 });
  },
});
