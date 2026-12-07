// Roster part B (21-40) + NPC officer
import { buildBody, hex, mixc, shade, vnoise, fbm, HC, H, add3, clamp01, sstep, faceAnchors, head, nose, muzzle, tail, puff, pointyEar, roundEar, floppyEar, teethRow, stripesFn, spotsFn } from './kit.js';

export const Bx = [];
const def = (d) => Bx.push(d);

// 21. TIGER — commando ---------------------------------------------------
def({
  id: 'stripes', name: 'Stripes Kazinski', alias: 'The Ambush', species: 'Tiger', personality: 'tough',
  covering: 'fur', coat: 'orange striped', print: 'boot', shoe: 10, size: 'big', fiber: { mat: 'canvas', col: 'camo green' }, item: 'camo thread',
  snack: 'beef jerky', hobby: 'paintball', job: 'runs Survival Island Tours',
  catch: 'Ten-HUT!', voice: { pitch: 0.7, rate: 1.05 },
  face: { eye: 'angry', eyeSize: 0.9, lid: 0.4, brow: 0.45, mouth: 'frown', browCol: '#2a1a12' },
  acc: [{ type: 'bandana', col: '#3d5a2a' }, { type: 'neckerchief', col: '#2a2a2a' }],
  build(B) {
    const fur = '#f08a2a', white = '#fff4e6', black = '#24181a';
    buildBody(B, { fur, belly: white, armScale: 1.12, top: { type: 'camo', col: '#5c6e3a', pattern: 'camo', col2: '#7d8a4f', col3: '#3c4a28', inner: '#2a2a2a' }, bottom: { type: 'pants', col: '#4a5a30', pattern: 'camo', col2: '#6b7a44', col3: '#33401f' }, shoes: { type: 'boots', col: '#2a1f15' }, belt: { col: '#2a2418' } });
    head(B, [0.31, 0.275, 0.28], fur);
    B.mirror((s) => B.ell(H(s * 0.2, -0.1, 0.12), [0.12, 0.09, 0.1], { col: white, group: 'cheek', bone: 'head', k: 0.06 }));
    muzzle(B, H(0, -0.09, 0.22), [0.1, 0.075, 0.075], white);
    nose(B, H(0, -0.035, 0.29), 0.032, '#d8707a');
    B.mirror((s) => roundEar(B, s, { col: fur, inner: white, x: 0.2, y: 0.23, r: 0.07, roll: 0.35 }));
    B.paintFn(stripesFn(black, { freq: 40, width: 0.18, chev: 1.2 }), { only: ['head', 'tail', 'arm', 'hand'] });
    tail(B, [[0, 0.3, -0.17], [0.05, 0.3, -0.3], [0.12, 0.4, -0.4], [0.14, 0.52, -0.42]], [0.045, 0.045, 0.042, 0.04], fur);
    // scar across left eye
    B.paintFn((x, y, z) => { if (z < HC[2] + 0.1) return null; const u = x - 0.11, v = y - (HC[1] + 0.06); const d = Math.abs(u * 0.6 + v * 0.8) - 0.006; return Math.abs(u * 0.8 - v * 0.6) < 0.1 && d < 0.004 ? { col: hex('#c86a6a'), a: clamp01(0.5 - d / 0.006) } : null; }, { only: ['head'] });
    faceAnchors(B, { ex: 0.37, ey: 0.11 });
  },
});

// 22. COW — criminal mastermind -----------------------------------------
def({
  id: 'moriarty', name: 'Professor Moo-riarty', alias: 'The Mastermind', species: 'Cow', personality: 'dramatic',
  covering: 'fur', coat: 'black & white spotted', print: 'hoof', shoe: 9, size: 'medium', fiber: { mat: 'tweed', col: 'brown plaid' }, item: 'bowler hat',
  snack: 'milk chocolate truffles', hobby: 'chess', job: 'retired "professor" of mischief',
  catch: 'Elementary, my dear cud.', voice: { pitch: 0.75, rate: 0.85 },
  face: { eye: 'smug', eyeSize: 0.9, lid: 0.48, brow: 0.2, mouth: 'smirk' },
  acc: [{ type: 'bowler', col: '#2a221c', scale: 0.95 }, { type: 'monocle' }],
  build(B) {
    const fur = '#f6f4f0', black = '#232026', pink = '#f4a7b8';
    buildBody(B, { fur, hands: 'hoof', feet: 'hoof', hoof: '#3a2a22', top: { type: 'coat', col: '#7a5236', pattern: 'plaid', col2: '#5a3a22', inner: '#f2ead8', collar: '#5a3a22' }, bottom: { type: 'pants', col: '#4a3428' } });
    head(B, [0.3, 0.28, 0.27], fur);
    muzzle(B, H(0, -0.1, 0.19), [0.17, 0.11, 0.13], pink);
    B.mirror((s) => B.ell(H(s * 0.06, -0.08, 0.31), [0.022, 0.016, 0.02], { op: 1, k: 0.012, col: '#8a3a4a', group: 'nostril', bone: 'head' }));
    B.mirror((s) => {
      B.cone(H(s * 0.2, 0.08, -0.02), H(s * 0.38, 0.04, 0.04), 0.06, 0.035, { col: fur, group: 'ear', bone: s > 0 ? 'earL' : 'earR', k: 0.03, flat: 0.4, face: [0, 1, 0.2] });
      B.chain([H(s * 0.14, 0.22, -0.02), H(s * 0.24, 0.27, -0.03), H(s * 0.28, 0.36, -0.04)], [0.03, 0.022, 0.012], { col: '#efe3c0', group: 'horn', bone: 'head', k: 0.02, rough: 0.4 });
    });
    B.paintFn(spotsFn(black, { scale: 6.5, th: 0.6, seed: 3 }), { only: ['head', 'ear', 'arm', 'leg', 'tail'] });
    tail(B, [[0, 0.3, -0.18], [0, 0.22, -0.26], [0, 0.12, -0.28]], [0.02, 0.015, 0.012], fur);
    puff(B, [0, 0.11, -0.28], 0.03, black);
    faceAnchors(B, { ex: 0.38, ey: 0.16, mouthOrigin: H(0, -0.1, 0.19), mouthDir: [0, -0.55, 0.8] });
  },
});

// 23. HORSE — outlaw ----------------------------------------------------
def({
  id: 'gus', name: 'Gallop Gus', alias: 'The Outlaw', species: 'Horse', personality: 'sly',
  covering: 'fur', coat: 'chestnut brown', print: 'hoof', shoe: 10, size: 'big', fiber: { mat: 'denim', col: 'blue' }, item: 'horseshoe nail',
  snack: 'apple turnovers', hobby: 'lasso tricks', job: 'rodeo clown (allegedly)',
  catch: 'Yee-HAW, partner.', voice: { pitch: 0.8, rate: 1.0 },
  face: { eye: 'smug', eyeSize: 0.9, lid: 0.45, brow: 0.2, mouth: 'smirk' },
  acc: [{ type: 'cowboy', col: '#5a3a20', band: '#2a1a10', scale: 1.0, tilt: 0.15 }, { type: 'neckerchief', col: '#c0392b' }],
  build(B) {
    const fur = '#b5794a', mane = '#3b2a20', light = '#e8c9a8';
    buildBody(B, { fur, hands: 'hoof', feet: 'hoof', hoof: '#3a2a20', top: { type: 'vest', col: '#4a6fa5', inner: '#f2e6d0', openW: 0.065 }, bottom: { type: 'jeans', col: '#33496e' }, belt: { col: '#3a2416', buckle: '#d8d8e0' } });
    head(B, [0.27, 0.29, 0.27], fur);
    B.ell(H(0, -0.12, 0.2), [0.15, 0.14, 0.18], { col: fur, group: 'muzzle', bone: 'head', k: 0.08, paint: (lx, ly, lz) => (lz > 0.06 ? { col: hex(light), a: clamp01((lz - 0.06) * 40) } : null) });
    B.mirror((s) => B.ell(H(s * 0.06, -0.12, 0.37), [0.02, 0.025, 0.02], { op: 1, k: 0.012, col: '#4a3028', group: 'nostril', bone: 'head' }));
    B.paintEll(H(0, 0.08, 0.27), [0.04, 0.12, 0.05], '#fbf3e8', { only: ['head', 'muzzle'] });
    B.mirror((s) => pointyEar(B, s, { col: fur, inner: '#8a5a3a', x: 0.13, y: 0.22, tx: 0.19, ty: 0.4, r1: 0.06, r2: 0.018 }));
    for (let i = 0; i < 7; i++) B.ell(H(0, 0.26 - i * 0.07, -0.08 - i * 0.05), [0.04, 0.08, 0.06], { col: mane, group: 'mane', bone: 'head', k: 0.03, rot: [-0.6, 0, 0] });
    B.ell(H(0, 0.24, 0.12), [0.05, 0.07, 0.07], { col: mane, group: 'mane', bone: 'head', k: 0.03, rot: [0.6, 0, 0.2] });
    tail(B, [[0, 0.3, -0.17], [0, 0.25, -0.3], [0, 0.12, -0.35]], [0.05, 0.06, 0.04], mane);
    faceAnchors(B, { ex: 0.42, ey: 0.14, mouthOrigin: H(0, -0.12, 0.2), mouthDir: [0, -0.6, 0.8] });
  },
});

// 24. SHARK — loan shark --------------------------------------------------
def({
  id: 'fins', name: 'Fins Finnegan', alias: 'The Loan Shark', species: 'Shark', personality: 'smug',
  covering: 'skin', coat: 'blue-grey', print: 'loafer', shoe: 10, size: 'big', fiber: { mat: 'linen', col: 'teal' }, item: 'shark tooth',
  snack: 'fish tacos', hobby: 'yacht racing', job: 'friendly neighbourhood money lender',
  catch: 'Interest is due, chum.', voice: { pitch: 0.7, rate: 0.95 },
  face: { eye: 'smug', eyeSize: 0.85, lid: 0.45, brow: 0.2, mouth: 'grin', mouthW: 1.5 },
  acc: [{ type: 'shades' }, { type: 'chain', r: 0.15 }],
  build(B) {
    const fur = '#6f8fb0', white = '#f4f7fa';
    buildBody(B, { fur, belly: white, hands: 'flipper', top: { type: 'suit', col: '#2fa3a0', inner: '#f8f4e8', lapel: '#22807e', tie: null }, bottom: { type: 'pants', col: '#2fa3a0' }, shoes: { type: 'boots', col: '#f2f2f2', sole: '#c8c8c8' } });
    head(B, [0.32, 0.3, 0.31], fur, { k: 0.14, paint: (lx, ly, lz) => (ly < -0.06 && lz > -0.05 ? { col: hex(white), a: clamp01((-0.06 - ly) * 50) } : null) });
    B.cone(H(0, 0.18, -0.05), H(0, 0.42, -0.2), 0.12, 0.015, { col: fur, group: 'fin', bone: 'head', k: 0.05, flat: 0.3, face: [1, 0, 0] });
    B.cone([0, 0.45, -0.16], [0, 0.62, -0.32], 0.1, 0.015, { col: fur, group: 'fin', bone: 'spine', k: 0.04, flat: 0.3, face: [1, 0, 0] });
    B.mirror((s) => { for (let i = 0; i < 3; i++) B.paintFn((x, y, z) => { const u = s * x - 0.27, w = z - (HC[2] - 0.02 - i * 0.045); return u > 0 && Math.abs(w) < 0.007 && Math.abs(y - HC[1] + 0.05) < 0.07 ? { col: hex('#4e6a88') } : null; }, { only: ['head'] }); });
    teethRow(B, [H(-0.06, -0.135, 0.28), H(-0.03, -0.14, 0.29), H(0, -0.142, 0.295), H(0.03, -0.14, 0.29), H(0.06, -0.135, 0.28)], 0.012, false);
    tail(B, [[0, 0.3, -0.17], [0, 0.25, -0.35]], [0.08, 0.04], fur, { k: 0.05 });
    B.cone([0, 0.25, -0.35], [0, 0.45, -0.45], 0.05, 0.01, { col: fur, group: 'tail', bone: 'tail', k: 0.03, flat: 0.3, face: [1, 0, 0] });
    B.cone([0, 0.25, -0.35], [0, 0.1, -0.45], 0.05, 0.01, { col: fur, group: 'tail', bone: 'tail', k: 0.03, flat: 0.3, face: [1, 0, 0] });
    faceAnchors(B, { ex: 0.4, ey: 0.12, mouthDir: [0, -0.35, 0.92] });
  },
});

// 25. TURTLE — slow & steady getaway driver --------------------------------
def({
  id: 'shellby', name: 'Shellby Slowpoke', alias: 'Hard Case', species: 'Turtle', personality: 'chill',
  covering: 'scales', coat: 'green', print: 'sneaker', shoe: 6, size: 'medium', fiber: { mat: 'nylon', col: 'orange' }, item: 'shell chip',
  snack: 'seaweed snacks', hobby: 'street racing (slowly)', job: 'getaway driver',
  catch: 'Whoa... dude.', voice: { pitch: 0.85, rate: 0.7 },
  face: { eye: 'smug', eyeSize: 0.9, lid: 0.55, brow: 0.0, mouth: 'grin' },
  acc: [{ type: 'cap', col: '#2f3b52', backwards: true, scale: 0.95 }, { type: 'chain', r: 0.13 }],
  build(B) {
    const fur = '#86c25e', belly = '#e9e3a6';
    buildBody(B, { fur, belly, top: { type: 'tracksuit', col: '#f08a24', col2: '#ffffff', cuff: '#c86c16' }, bottom: { type: 'track', col: '#f08a24' }, shoes: { type: 'sneakers', col: '#ffffff', col2: '#f08a24', sole: '#2a2a2a' } });
    head(B, [0.28, 0.27, 0.27], fur);
    muzzle(B, H(0, -0.06, 0.18), [0.14, 0.1, 0.1], fur);
    B.ell([0, 0.47, -0.17], [0.25, 0.27, 0.13], { col: '#7a5a34', group: 'shell', bone: 'spine', k: 0.03, rough: 0.5,
      paint: (lx, ly, lz) => { const u = lx * 14, v = ly * 12; const hx = Math.abs(((u + (Math.floor(v) % 2) * 0.5) % 1 + 1) % 1 - 0.5), hy = Math.abs((v % 1 + 1) % 1 - 0.5); return hx > 0.42 || hy > 0.42 ? { col: hex('#4e3a22') } : { col: hex('#8f6a3c') }; } });
    B.torus([0, 0.47, -0.12], 0.25, 0.03, { col: '#c9a86a', group: 'shell', bone: 'spine', k: 0.02, rot: [Math.PI / 2, 0, 0], scl: [1, 1, 1.1] });
    B.paintFn((x, y, z) => { const n = vnoise(x * 24, y * 24, z * 24); return n > 0.7 ? { col: hex('#6aa648'), a: clamp01((n - 0.7) * 12) } : null; }, { only: ['head'] });
    faceAnchors(B, { ex: 0.38, ey: 0.1, mouthOrigin: H(0, -0.06, 0.18), mouthDir: [0, -0.4, 0.9] });
  },
});

// 26. SQUIRREL — hyper hoarder ------------------------------------------
def({
  id: 'nutsy', name: 'Nutsy Nutcracker', alias: 'The Hoarder', species: 'Squirrel', personality: 'hyper',
  covering: 'fur', coat: 'red-brown', print: 'sneaker', shoe: 4, size: 'small', fiber: { mat: 'nylon', col: 'red' }, item: 'acorn cap',
  snack: 'acorn butter', hobby: 'hiding things', job: 'treasure "finder"',
  catch: 'MINE MINE MINE!', voice: { pitch: 1.6, rate: 1.6 },
  face: { eye: 'bead', eyeSize: 1.05, lid: 0.18, brow: 0.2, mouth: 'grin', buck: true },
  acc: [{ type: 'beanie', col: '#2f6b8f', fold: '#245570', pom: '#f2f2f2' }],
  build(B) {
    const fur = '#c0703a', cream = '#fbe8cf';
    buildBody(B, { fur, belly: cream, top: { type: 'puffer', col: '#d33a2f', cuff: '#a82a22' }, bottom: { type: 'pants', col: '#3a3a44' }, shoes: { type: 'sneakers', col: '#2f6b8f', col2: '#ffffff', sole: '#ffffff' } });
    head(B, [0.29, 0.27, 0.27], fur);
    B.mirror((s) => B.ell(H(s * 0.12, -0.09, 0.16), [0.1, 0.08, 0.09], { col: cream, group: 'cheek', bone: 'head', k: 0.05 }));
    nose(B, H(0, -0.04, 0.28), 0.026, '#3a2420');
    B.mirror((s) => pointyEar(B, s, { col: fur, inner: '#e8a878', x: 0.16, y: 0.2, tx: 0.2, ty: 0.38, r1: 0.06, r2: 0.025, flat: 0.5 }));
    // giant curly tail
    tail(B, [[0, 0.3, -0.17], [0, 0.32, -0.32], [0, 0.48, -0.42], [0, 0.68, -0.4], [0, 0.82, -0.3], [0, 0.86, -0.2]], [0.06, 0.12, 0.15, 0.15, 0.12, 0.08], fur, { k: 0.08,
      paint: (lx, ly, lz, x, y, z) => { const n = vnoise(x * 18, y * 18, z * 18); return n > 0.65 ? { col: hex('#a35a2a'), a: 0.7 } : null; } });
    faceAnchors(B, { ex: 0.36, ey: 0.1, mouthDir: [0, -0.48, 0.88] });
  },
});

// 27. BEAVER — demolition expert ---------------------------------------
def({
  id: 'chompers', name: 'Chompers Chuck', alias: 'The Demolisher', species: 'Beaver', personality: 'grumpy',
  covering: 'fur', coat: 'brown', print: 'boot', shoe: 8, size: 'medium', fiber: { mat: 'denim', col: 'blue' }, item: 'wood shavings',
  snack: 'birch bark bars', hobby: 'dam building', job: 'construction (mostly demolition)',
  catch: 'Hmph. Dam it.', voice: { pitch: 0.75, rate: 0.9 },
  face: { eye: 'angry', eyeSize: 0.85, lid: 0.4, brow: 0.38, mouth: 'flat', buck: true },
  acc: [{ type: 'hardhat', col: '#f2b51b' }],
  build(B) {
    const fur = '#8b5a35', tan = '#d8aa78';
    buildBody(B, { fur, fat: 1.1, top: { type: 'overalls', col: '#3f6496', inner: '#f2ede2' }, bottom: { type: 'jeans', col: '#3f6496' }, shoes: { type: 'boots', col: '#6a4a2a' } });
    head(B, [0.3, 0.28, 0.28], fur);
    muzzle(B, H(0, -0.08, 0.2), [0.13, 0.09, 0.1], tan);
    nose(B, H(0, -0.03, 0.3), 0.038, '#2a1a14');
    B.mirror((s) => roundEar(B, s, { col: fur, x: 0.23, y: 0.16, r: 0.05, roll: 0.6 }));
    B.ell([0, 0.12, -0.3], [0.12, 0.03, 0.2], { col: '#4a3528', group: 'tail', bone: 'tail', k: 0.04, rot: [0.3, 0, 0],
      paint: (lx, ly, lz) => (Math.sin(lx * 90) * Math.sin(lz * 90) > 0.3 ? { col: hex('#3a2a20') } : null) });
    B.cone([0, 0.28, -0.17], [0, 0.17, -0.25], 0.06, 0.04, { col: '#4a3528', group: 'tail', bone: 'tail', k: 0.04 });
    faceAnchors(B, { ex: 0.37, ey: 0.11, mouthDir: [0, -0.48, 0.88] });
  },
});

// 28. GORILLA — heavy -----------------------------------------------------
def({
  id: 'kong', name: 'Kong Kowalski', alias: 'Big Banana', species: 'Gorilla', personality: 'tough',
  covering: 'fur', coat: 'black', print: 'big paw', shoe: 14, size: 'big', fiber: { mat: 'cotton', col: 'black' }, item: 'banana peel',
  snack: 'banana splits', hobby: 'weightlifting', job: 'piano mover (pianos keep vanishing)',
  catch: 'Oo-oo, NO.', voice: { pitch: 0.45, rate: 0.8 },
  face: { eye: 'angry', eyeSize: 0.8, lid: 0.35, brow: 0.3, mouth: 'frown', lidCol: '#5a5a66' },
  acc: [{ type: 'beanie', col: '#1d1d24', fold: '#2a2a33', scale: 0.95 }, { type: 'chain', r: 0.16, thick: 1.5 }],
  build(B) {
    const fur = '#3a3a44', face = '#7a7686';
    buildBody(B, { fur, fat: 1.25, armScale: 1.45, torsoScale: 1.05, top: { type: 'tank', col: '#8a2230' }, bottom: { type: 'pants', col: '#5a5a66', pattern: 'camo', col2: '#6a6a76', col3: '#44444e' }, shoes: { type: 'boots', col: '#1a1a1a' } });
    head(B, [0.29, 0.28, 0.27], fur);
    B.ell(H(0, 0.02, 0.17), [0.21, 0.17, 0.12], { col: face, group: 'face', bone: 'head', k: 0.05 });
    B.ell(H(0, 0.11, 0.2), [0.2, 0.05, 0.08], { col: face, group: 'face', bone: 'head', k: 0.04 });
    muzzle(B, H(0, -0.1, 0.2), [0.15, 0.1, 0.11], face);
    B.mirror((s) => B.ell(H(s * 0.035, -0.04, 0.31), [0.02, 0.015, 0.02], { op: 1, k: 0.01, col: '#2a2a30', group: 'nostril', bone: 'head' }));
    B.mirror((s) => roundEar(B, s, { col: face, x: 0.28, y: 0.02, r: 0.045, roll: 1.2, yaw: 0.0 }));
    B.sphere(H(0, 0.22, -0.06), 0.18, { col: fur, group: 'head', bone: 'head', k: 0.08 });
    faceAnchors(B, { ex: 0.36, ey: 0.05, mouthOrigin: H(0, -0.1, 0.2), mouthDir: [0, -0.5, 0.85] });
  },
});

// 29. SKUNK — stink-bomb specialist --------------------------------------
def({
  id: 'pete', name: 'Stinky Pete', alias: 'Le Pew-pew', species: 'Skunk', personality: 'sly',
  covering: 'fur', coat: 'black & white', print: 'sneaker', shoe: 5, size: 'small', fiber: { mat: 'leather', col: 'purple' }, item: 'lollipop stick',
  snack: 'onion rings', hobby: 'perfume "mixing"', job: 'runs Eau de Cove perfumery',
  catch: 'Smell ya later!', voice: { pitch: 1.2, rate: 1.2 },
  face: { eye: 'smug', eyeSize: 1.0, lid: 0.42, brow: 0.25, mouth: 'smirk' },
  acc: [{ type: 'lollipop', col: '#ff5fa2' }, { type: 'earring', side: 1 }],
  build(B) {
    const fur = '#2c2a35', white = '#f8f6f2';
    buildBody(B, { fur, top: { type: 'leather', col: '#5a2d82', rough: 0.35, inner: '#f2f2f2' }, bottom: { type: 'jeans', col: '#25252e' }, shoes: { type: 'sneakers', col: '#f2f2f2', col2: '#5a2d82', sole: '#ffffff' } });
    head(B, [0.3, 0.28, 0.27], fur);
    B.cone(H(0, -0.05, 0.1), H(0, -0.08, 0.32), 0.12, 0.035, { col: fur, group: 'snout', bone: 'head', k: 0.06, flat: 0.8, face: [0, 1, 0] });
    nose(B, H(0, -0.075, 0.345), 0.028, '#ff8fa8');
    B.mirror((s) => roundEar(B, s, { col: fur, inner: '#ff9fb8', x: 0.2, y: 0.22, r: 0.065, roll: 0.35 }));
    B.paintFn((x, y, z) => { const w = 0.04 + Math.max(0, HC[1] + 0.1 - y) * 0.0; const d = Math.abs(x) - w; return y > HC[1] + 0.02 && d < 0.005 ? { col: hex(white), a: clamp01(0.5 - d / 0.01) } : null; }, { only: ['head'] });
    tail(B, [[0, 0.3, -0.17], [0, 0.4, -0.35], [0, 0.65, -0.42], [0, 0.85, -0.32], [0, 0.9, -0.2]], [0.07, 0.13, 0.15, 0.13, 0.08], fur, { k: 0.08,
      paint: (lx, ly, lz, x) => { const d = Math.abs(x) - 0.045; return d < 0.006 ? { col: hex(white), a: clamp01(0.5 - d / 0.012) } : null; } });
    faceAnchors(B, { ex: 0.36, ey: 0.11, mouthOrigin: H(0, -0.05, 0.1), mouthDir: [0, -0.5, 0.85] });
  },
});

// 30. PARROT — pickpocket ---------------------------------------------------
def({
  id: 'polly', name: 'Polly Pockets', alias: 'Quick Beak', species: 'Parrot', personality: 'sassy',
  covering: 'feathers', coat: 'red', print: 'talon', shoe: 4, size: 'small', fiber: { mat: 'satin', col: 'purple' }, item: 'red feather',
  snack: 'cracker crumbs', hobby: 'mimicking voices', job: 'pirate ship lookout (retired)',
  catch: 'Pretty bird? PRETTY RICH!', voice: { pitch: 1.5, rate: 1.3 },
  face: { eye: 'smug', eyeSize: 0.9, lid: 0.35, brow: 0.0, mouth: 'flat' },
  acc: [{ type: 'heartshades', col: '#ffcf2a', lens: '#2a1050' }, { type: 'earring', side: 1 }, { type: 'earring', side: -1 }],
  build(B) {
    const fur = '#e63b2e';
    buildBody(B, { fur, hands: 'wing', feet: 'bird', footCol: '#7a7a7a', wingTip: '#2a6ad8', top: { type: 'bomber', col: '#6a3fb5', collar: '#4a2a85', inner: '#ffcf2a', cuff: '#4a2a85' }, bottom: { type: 'pants', col: '#1d1d22' } });
    head(B, [0.29, 0.29, 0.28], fur, { paint: (lx, ly, lz) => { const d = Math.hypot((Math.abs(lx) - 0.11) / 0.1, (ly - 0.02) / 0.08) - 1; return lz > 0.12 && d < 0.1 ? { col: hex('#fbf6ee'), a: clamp01(0.5 - d * 8) } : null; } });
    B.chain([H(0, 0.04, 0.2), H(0, 0.03, 0.3), H(0, -0.03, 0.37), H(0, -0.12, 0.37), H(0, -0.17, 0.32)], [0.085, 0.075, 0.055, 0.03, 0.01], { col: '#f4e9cf', group: 'beak', bone: 'head', k: 0.035, rough: 0.35 });
    B.ell(H(0, -0.09, 0.24), [0.065, 0.045, 0.06], { col: '#2a2a2e', group: 'beak', bone: 'head', k: 0.02, rough: 0.4 });
    for (let i = 0; i < 4; i++) B.cone(H(0, 0.22, 0.04 - i * 0.05), H(0, 0.4 - i * 0.02, -0.04 - i * 0.08), 0.04, 0.008, { col: i % 2 ? '#ffcf2a' : '#e63b2e', group: 'crest', bone: 'head', k: 0.03 });
    tail(B, [[0, 0.3, -0.17], [0, 0.15, -0.3], [0, 0.04, -0.36]], [0.06, 0.05, 0.03], '#2a6ad8', { flat: 0.4, face: [0, 1, 0] });
    faceAnchors(B, { ex: 0.38, ey: 0.08, mouthOrigin: H(0, -0.06, 0.2), mouthDir: [0, -0.3, 1] });
  },
});

// 31. DEER — antler annie ------------------------------------------------
def({
  id: 'annie', name: 'Antler Annie', alias: 'The Stag Party', species: 'Deer', personality: 'sassy',
  covering: 'fur', coat: 'tan', print: 'hoof', shoe: 6, size: 'medium', fiber: { mat: 'leather', col: 'red' }, item: 'antler shaving',
  snack: 'berry tarts', hobby: 'roller derby', job: 'roller-derby champion',
  catch: 'Oh, deer. Not you again.', voice: { pitch: 1.2, rate: 1.05 },
  face: { eye: 'smug', eyeSize: 1.05, lid: 0.35, brow: 0.15, mouth: 'smirk' },
  acc: [{ type: 'earring', side: 1 }, { type: 'earring', side: -1 }, { type: 'neckerchief', col: '#1d1d22' }],
  build(B) {
    const fur = '#c98b52', cream = '#fbeedc';
    buildBody(B, { fur, belly: cream, hands: 'mitten', feet: 'hoof', hoof: '#3a2a20', top: { type: 'leather', col: '#b8282f', rough: 0.35, inner: '#1d1d22' }, bottom: { type: 'pants', col: '#1d1d22' } });
    head(B, [0.28, 0.27, 0.27], fur);
    B.cone(H(0, -0.05, 0.1), H(0, -0.09, 0.3), 0.12, 0.05, { col: fur, group: 'snout', bone: 'head', k: 0.06, flat: 0.85, face: [0, 1, 0], paint: (lx, ly, lz, x, y) => (y < HC[1] - 0.08 ? { col: hex(cream), a: clamp01((HC[1] - 0.08 - y) * 60) } : null) });
    nose(B, H(0, -0.075, 0.345), 0.03, '#2a1a1a');
    B.mirror((s) => {
      B.cone(H(s * 0.18, 0.12, -0.02), H(s * 0.4, 0.18, 0.02), 0.07, 0.03, { col: fur, group: 'ear', bone: s > 0 ? 'earL' : 'earR', k: 0.03, flat: 0.4, face: [0, 1, 0.3] });
      B.chain([H(s * 0.1, 0.24, -0.02), H(s * 0.15, 0.4, -0.04), H(s * 0.24, 0.52, -0.06)], [0.025, 0.02, 0.012], { col: '#7a5230', group: 'antler', bone: 'head', k: 0.015, rough: 0.6 });
      B.cone(H(s * 0.15, 0.4, -0.04), H(s * 0.08, 0.5, 0.0), 0.018, 0.01, { col: '#7a5230', group: 'antler', bone: 'head', k: 0.01 });
      B.cone(H(s * 0.2, 0.47, -0.05), H(s * 0.32, 0.49, -0.02), 0.016, 0.009, { col: '#7a5230', group: 'antler', bone: 'head', k: 0.01 });
    });
    B.paintFn((x, y, z) => { if (z > HC[2] + 0.2 || y > HC[1] + 0.2) return null; const n = vnoise(x * 30, y * 30, z * 30); return Math.abs(x) > 0.18 && n > 0.75 ? { col: hex(cream), a: 0.9 } : null; }, { only: ['head'] });
    puff(B, [0, 0.33, -0.19], 0.045, cream);
    faceAnchors(B, { ex: 0.36, ey: 0.11, mouthOrigin: H(0, -0.05, 0.1), mouthDir: [0, -0.5, 0.85] });
  },
});

// 32. HAMSTER — tiny tycoon ---------------------------------------------
def({
  id: 'chubs', name: 'Chubs Cheeky', alias: 'Pocket Change', species: 'Hamster', personality: 'goofy',
  covering: 'fur', coat: 'golden', print: 'sneaker', shoe: 3, size: 'small', fiber: { mat: 'nylon', col: 'yellow' }, item: 'sunflower seed shell',
  snack: 'sunflower seeds', hobby: 'running on wheels', job: 'owns the Spin Cycle arcade',
  catch: 'Cheeks full of cash!', voice: { pitch: 1.8, rate: 1.45 },
  face: { eye: 'bead', eyeSize: 0.95, lid: 0.25, brow: 0.2, mouth: 'cat' },
  acc: [{ type: 'chain', r: 0.15, thick: 1.9 }, { type: 'cap', col: '#d62828', logo: '#ffd23f', scale: 0.95 }],
  build(B) {
    const fur = '#f2b46d', white = '#fff7ea';
    buildBody(B, { fur, belly: white, fat: 1.2, top: { type: 'tracksuit', col: '#ffcc22', col2: '#1d1d22', cuff: '#e0aa10' }, bottom: { type: 'track', col: '#ffcc22' }, shoes: { type: 'sneakers', col: '#1d1d22', col2: '#ffcc22', sole: '#ffffff' } });
    head(B, [0.32, 0.29, 0.29], fur, { k: 0.14, paint: (lx, ly, lz) => (ly < -0.04 && lz > 0.0 ? { col: hex(white), a: clamp01((-0.04 - ly) * 40) } : null) });
    B.mirror((s) => B.sphere(H(s * 0.2, -0.1, 0.12), 0.14, { col: white, group: 'cheek', bone: 'head', k: 0.06 }));
    nose(B, H(0, -0.03, 0.29), 0.022, '#ff8fa8');
    B.mirror((s) => roundEar(B, s, { col: fur, inner: '#f7b0a8', x: 0.2, y: 0.22, r: 0.06, roll: 0.4 }));
    faceAnchors(B, { ex: 0.36, ey: 0.12, mouthDir: [0, -0.42, 0.9] });
  },
});

// 33. AXOLOTL — chill hacker ----------------------------------------------
def({
  id: 'gills', name: 'Gills Gillespie', alias: 'The Hacker', species: 'Axolotl', personality: 'chill',
  covering: 'skin', coat: 'pink', print: 'webbed', shoe: 5, size: 'small', fiber: { mat: 'cotton fleece', col: 'black' }, item: 'USB stick',
  snack: 'shrimp chips', hobby: 'coding', job: 'runs the Glitch Café',
  catch: 'Lol. Sure.', voice: { pitch: 1.25, rate: 1.0 },
  face: { eye: 'bead', eyeSize: 0.8, lid: 0.3, brow: 0.0, mouth: 'wide', mouthW: 0.85 },
  acc: [{ type: 'roundshades', col: '#151515', lens: '#101820' }],
  build(B) {
    const fur = '#ffa6c9', deep = '#ff5f9e';
    buildBody(B, { fur, belly: '#ffd2e3', feet: 'webbed', footCol: fur, top: { type: 'hoodie', col: '#1d1d24' }, bottom: { type: 'pants', col: '#2a2a33' }, shoes: { type: 'sneakers', col: '#ff5f9e', col2: '#ffffff', sole: '#ffffff' } });
    head(B, [0.34, 0.25, 0.28], fur, { c: H(0, -0.03, 0) });
    B.mirror((s) => {
      for (let i = 0; i < 3; i++) {
        const base = H(s * 0.27, 0.05 - i * 0.07, -0.06);
        const tip = H(s * 0.45, 0.2 - i * 0.12, -0.12);
        B.cone(base, tip, 0.035, 0.03, { col: deep, group: 'gill', bone: s > 0 ? 'earL' : 'earR', k: 0.03 });
        B.sphere(tip, 0.04, { col: deep, group: 'gill', bone: s > 0 ? 'earL' : 'earR', k: 0.02 });
      }
    });
    B.setBone('earL', H(0.27, 0.0, -0.06)); B.setBone('earR', H(-0.27, 0.0, -0.06));
    tail(B, [[0, 0.28, -0.17], [0, 0.22, -0.35], [0, 0.18, -0.5]], [0.08, 0.06, 0.02], fur, { flat: 0.4, face: [1, 0, 0] });
    faceAnchors(B, { ex: 0.42, ey: 0.06, hc: H(0, -0.03, 0), mouthDir: [0, -0.3, 0.95], sideY: -0.3 });
  },
});

// 34. CAPYBARA — the zen don --------------------------------------------
def({
  id: 'capo', name: 'Capo Barra', alias: 'The Zen Don', species: 'Capybara', personality: 'chill',
  covering: 'fur', coat: 'brown', print: 'loafer', shoe: 9, size: 'big', fiber: { mat: 'linen', col: 'cream' }, item: 'orange peel',
  snack: 'mandarin oranges', hobby: 'hot springs', job: 'owns the Hot Spring Resort',
  catch: 'Mmm. Okay pull up.', voice: { pitch: 0.65, rate: 0.7 },
  face: { eye: 'smug', eyeSize: 0.8, lid: 0.6, brow: 0.0, mouth: 'flat', lidTilt: 0.0 },
  acc: [{ type: 'orange' }, { type: 'shades', col: '#111', size: 0.95 }],
  build(B) {
    const fur = '#9a6b47';
    buildBody(B, { fur, fat: 1.18, top: { type: 'suit', col: '#efe6d2', inner: '#fbf6ea', lapel: '#ddd2b8', tie: '#ff9a1f' }, bottom: { type: 'pants', col: '#efe6d2' }, shoes: { type: 'boots', col: '#7a4a2a' } });
    B.box(H(0, -0.01, 0.06), [0.21, 0.21, 0.26], 0.17, { col: fur, group: 'head', bone: 'head', k: 0.09 });
    B.box(H(0, -0.07, 0.24), [0.15, 0.13, 0.12], 0.1, { col: fur, group: 'snout', bone: 'head', k: 0.06 });
    B.ell(H(0, -0.02, 0.35), [0.08, 0.035, 0.03], { col: '#4a3020', group: 'nose', bone: 'head', k: 0.02, rough: 0.4 });
    B.mirror((s) => roundEar(B, s, { col: fur, x: 0.16, y: 0.2, z: -0.06, r: 0.045, roll: 0.3 }));
    faceAnchors(B, { ex: 0.33, ey: 0.15, hc: H(0, -0.01, 0.06), mouthOrigin: H(0, -0.07, 0.24), mouthDir: [0, -0.5, 0.85] });
  },
});

// 35. BAT — vampire count -------------------------------------------------
def({
  id: 'fang', name: 'Count Fangsworth', alias: 'The Night Owl (not the owl)', species: 'Bat', personality: 'dramatic',
  covering: 'fur', coat: 'dark purple', print: 'loafer', shoe: 4, size: 'small', fiber: { mat: 'velvet', col: 'red' }, item: 'red velvet thread',
  snack: 'tomato juice', hobby: 'sleeping upside-down', job: 'owns the Midnight Theatre',
  catch: 'I vant to be ALONE.', voice: { pitch: 1.0, rate: 0.85 },
  face: { eye: 'smug', eyeSize: 0.95, lid: 0.5, brow: 0.35, mouth: 'smirk', fangs: true },
  acc: [],
  build(B) {
    const fur = '#4b3f5c', face = '#8a7a98';
    buildBody(B, { fur, hands: 'wing', wingTip: '#2e2538', top: { type: 'tux', col: '#18141f', inner: '#f2eef6', bowtie: '#b81d3a', lapel: '#b81d3a' }, bottom: { type: 'pants', col: '#18141f' }, shoes: { type: 'boots', col: '#111' } });
    head(B, [0.29, 0.27, 0.27], fur);
    muzzle(B, H(0, -0.06, 0.2), [0.1, 0.08, 0.09], face);
    nose(B, H(0, -0.03, 0.29), 0.03, '#3a2a40', { radii: [0.035, 0.022, 0.025] });
    B.mirror((s) => pointyEar(B, s, { col: fur, inner: '#c890b8', x: 0.17, y: 0.18, tx: 0.33, ty: 0.48, r1: 0.12, flat: 0.32 }));
    B.paintFn((x, y, z) => (z > HC[2] + 0.1 && y > HC[1] + 0.12 && Math.abs(x) < 0.05 - (y - HC[1] - 0.12) * 0.4 ? { col: hex('#2e2538') } : null), { only: ['head'] });
    // cape
    B.ell([0, 0.47, -0.16], [0.26, 0.32, 0.06], { col: '#18141f', group: 'cape', bone: 'spine', k: 0.04, rot: [0.15, 0, 0], clip: [0, 0, -1, 0.05], paint: (lx, ly, lz, x, y, z) => (z > -0.18 ? { col: hex('#b81d3a') } : null) });
    B.torus([0, 0.72, -0.04], 0.15, 0.03, { col: '#b81d3a', group: 'cape', bone: 'spine', k: 0.02, rot: [0.5, 0, 0], clip: [0, 0, -1, 0.0] });
    faceAnchors(B, { ex: 0.36, ey: 0.11, mouthDir: [0, -0.45, 0.88] });
  },
});

// 36. WALRUS — smuggler captain ---------------------------------------------
def({
  id: 'tusky', name: 'Tusky McBlubber', alias: 'The Old Salt', species: 'Walrus', personality: 'grumpy',
  covering: 'skin', coat: 'brown-pink', print: 'flipper', shoe: 12, size: 'big', fiber: { mat: 'wool', col: 'navy' }, item: 'brass button',
  snack: 'clam chowder', hobby: 'sea shanties', job: 'captain of the Rusty Clam',
  catch: 'Arr, bah humbug.', voice: { pitch: 0.5, rate: 0.75 },
  face: { eye: 'bead', eyeSize: 0.75, lid: 0.4, brow: 0.3, mouth: 'flat' },
  acc: [{ type: 'captain', col: '#1d2a4a', scale: 1.0 }],
  build(B) {
    const fur = '#b98a72';
    buildBody(B, { fur, fat: 1.25, hands: 'flipper', feet: 'webbed', footCol: '#9a6a56', top: { type: 'coat', col: '#1d2a4a', inner: '#f2ede2', collar: '#16203a' }, bottom: { type: 'pants', col: '#1d2a4a' } });
    head(B, [0.31, 0.28, 0.28], fur);
    B.mirror((s) => {
      B.sphere(H(s * 0.075, -0.08, 0.22), 0.1, { col: '#c99a82', group: 'whisker', bone: 'head', k: 0.04 });
      B.cone(H(s * 0.06, -0.16, 0.25), H(s * 0.07, -0.42, 0.28), 0.03, 0.014, { col: '#fbf3df', group: 'tusk', bone: 'head', k: 0.012, rough: 0.35, bias: -0.002 });
    });
    B.paintFn((x, y, z) => { const n = vnoise(x * 60, y * 60, z * 60); return n > 0.78 ? { col: hex('#6a4a3a'), a: 0.9 } : null; }, { only: ['whisker'] });
    nose(B, H(0, -0.0, 0.29), 0.035, '#5a3a30');
    for (let i = 0; i < 4; i++) B.sphere([0.06, 0.44 + i * 0.065, 0.21 - i * 0.01], 0.013, { col: '#d4a535', group: 'button', bone: 'spine', k: 0.003, bias: -0.004, rough: 0.3 });
    faceAnchors(B, { ex: 0.36, ey: 0.14, mouthOrigin: H(0, -0.12, 0.2), mouthDir: [0, -0.4, 0.9] });
  },
});

// 37. KANGAROO — boxer ----------------------------------------------------
def({
  id: 'roo', name: 'Roo "Knockout" Jackson', alias: 'The Pouch', species: 'Kangaroo', personality: 'hyper',
  covering: 'fur', coat: 'tan', print: 'big paw', shoe: 15, size: 'big', fiber: { mat: 'satin', col: 'red' }, item: 'boxing glove lace',
  snack: 'protein pancakes', hobby: 'boxing', job: 'underground boxing champ',
  catch: 'Put \'em up!', voice: { pitch: 1.0, rate: 1.3 },
  face: { eye: 'angry', eyeSize: 0.9, lid: 0.3, brow: 0.35, mouth: 'grin' },
  acc: [{ type: 'headband', col: '#f2f2f2' }],
  build(B) {
    const fur = '#c48a5a', cream = '#f2dcc0';
    buildBody(B, { fur, belly: cream, feet: 'big', armScale: 1.1, top: { type: 'tank', col: '#c22f2f' }, bottom: { type: 'shorts', col: '#c22f2f' }, shoes: { type: 'sneakers', col: '#ffffff', col2: '#c22f2f', sole: '#f2f2f2' } });
    B.mirror((s) => B.sphere([s * 0.295, 0.405, 0.06], 0.085, { col: '#d62828', group: 'glove', bone: s > 0 ? 'armL' : 'armR', k: 0.02, rough: 0.35 }));
    head(B, [0.27, 0.27, 0.27], fur);
    B.cone(H(0, -0.04, 0.1), H(0, -0.08, 0.3), 0.12, 0.06, { col: fur, group: 'snout', bone: 'head', k: 0.06, flat: 0.85, face: [0, 1, 0] });
    nose(B, H(0, -0.06, 0.355), 0.03, '#2a1a1a');
    B.mirror((s) => pointyEar(B, s, { col: fur, inner: '#e8b088', x: 0.12, y: 0.2, tx: 0.18, ty: 0.48, r1: 0.07, r2: 0.03, flat: 0.45 }));
    tail(B, [[0, 0.3, -0.17], [0, 0.18, -0.35], [0, 0.06, -0.55]], [0.1, 0.08, 0.04], fur, { k: 0.05 });
    faceAnchors(B, { ex: 0.36, ey: 0.11, mouthOrigin: H(0, -0.04, 0.1), mouthDir: [0, -0.5, 0.85] });
  },
});

// 38. POODLE — art thief -------------------------------------------------
def({
  id: 'fifi', name: 'Fifi La Fraud', alias: 'The Forger', species: 'Poodle', personality: 'sassy',
  covering: 'fur', coat: 'white curly', print: 'loafer', shoe: 5, size: 'medium', fiber: { mat: 'cotton', col: 'navy & white striped' }, item: 'black beret',
  snack: 'macarons', hobby: 'painting forgeries', job: 'owns Galerie Fifi',
  catch: 'Ooh là là, non!', voice: { pitch: 1.35, rate: 1.05 },
  face: { eye: 'smug', eyeSize: 1.0, lid: 0.45, brow: 0.1, mouth: 'smirk', lidTilt: 0.3 },
  acc: [{ type: 'beret', col: '#1c1c22' }, { type: 'scarf', col: '#c0202c' }, { type: 'pearls', r: 0.14 }],
  build(B) {
    const fur = '#faf4f0';
    buildBody(B, { fur, top: { type: 'stripes', col: '#1d2a5a', col2: '#f6f6f2' }, bottom: { type: 'pants', col: '#1d1d22' }, shoes: { type: 'boots', col: '#c0202c', sole: '#5a1010' } });
    head(B, [0.27, 0.27, 0.26], fur);
    B.cone(H(0, -0.05, 0.12), H(0, -0.08, 0.33), 0.11, 0.045, { col: fur, group: 'snout', bone: 'head', k: 0.06, flat: 0.85, face: [0, 1, 0] });
    nose(B, H(0, -0.07, 0.36), 0.028, '#2a1a20');
    // pom-poms: top knot + ear puffs + tail
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; B.sphere(H(Math.cos(a) * 0.1, 0.27 + Math.sin(a) * 0.03, -0.02 + Math.sin(a) * 0.08), 0.09, { col: fur, group: 'pom', bone: 'head', k: 0.03 }); }
    B.mirror((s) => { for (let i = 0; i < 5; i++) B.sphere(H(s * (0.27 + (i % 2) * 0.03), 0.06 - i * 0.07, -0.02 + (i % 3) * 0.02), 0.075, { col: fur, group: 'pom', bone: s > 0 ? 'earL' : 'earR', k: 0.03 }); });
    B.setBone('earL', H(0.27, 0.0, -0.02)); B.setBone('earR', H(-0.27, 0.0, -0.02));
    B.paintFn((x, y, z) => { const n = vnoise(x * 50, y * 50, z * 50); return n > 0.55 ? { col: hex('#eadfd8'), a: (n - 0.55) * 2 } : null; }, { only: ['pom'] });
    tail(B, [[0, 0.3, -0.17], [0, 0.4, -0.25]], [0.025, 0.02], fur);
    puff(B, [0, 0.45, -0.27], 0.07, fur);
    faceAnchors(B, { ex: 0.36, ey: 0.11, mouthOrigin: H(0, -0.05, 0.12), mouthDir: [0, -0.5, 0.85] });
  },
});

// 39. WOLF — lone wolf -------------------------------------------------
def({
  id: 'lupo', name: 'Lone Lupo', alias: 'The Howler', species: 'Wolf', personality: 'sly',
  covering: 'fur', coat: 'grey', print: 'boot', shoe: 10, size: 'big', fiber: { mat: 'leather', col: 'black' }, item: 'grey fur tuft',
  snack: 'lamb kebabs', hobby: 'moonlight motorcycling', job: '"freelance shepherd"',
  catch: 'Awoo... I mean, hello.', voice: { pitch: 0.75, rate: 0.95 },
  face: { eye: 'smug', eyeSize: 0.9, lid: 0.5, brow: 0.38, mouth: 'smirk', lidTilt: 0.3 },
  acc: [{ type: 'scarf', col: '#a01d26' }, { type: 'earring', side: -1 }],
  build(B) {
    const fur = '#7d8796', white = '#eef0f4';
    buildBody(B, { fur, belly: white, top: { type: 'leather', col: '#16161b', rough: 0.3, inner: '#5a5a66', studs: true }, bottom: { type: 'jeans', col: '#2a2a33' }, shoes: { type: 'boots', col: '#1a1a1a' } });
    head(B, [0.3, 0.27, 0.27], fur);
    B.mirror((s) => B.cone(H(s * 0.18, -0.06, 0.04), H(s * 0.36, -0.14, -0.02), 0.11, 0.025, { col: white, group: 'cheek', bone: 'head', k: 0.06 }));
    B.cone(H(0, -0.05, 0.1), H(0, -0.08, 0.36), 0.13, 0.045, { col: fur, group: 'snout', bone: 'head', k: 0.06, flat: 0.78, face: [0, 1, 0], paint: (lx, ly, lz, x, y) => (y < HC[1] - 0.075 ? { col: hex(white), a: clamp01((HC[1] - 0.075 - y) * 70) } : null) });
    nose(B, H(0, -0.065, 0.39), 0.032, '#18161a');
    B.mirror((s) => pointyEar(B, s, { col: fur, inner: '#c8ccd6', x: 0.16, y: 0.19, tx: 0.25, ty: 0.45, r1: 0.095 }));
    B.paintFn((x, y, z) => { if (z < HC[2] + 0.08) return null; const u = x + 0.12, v = y - (HC[1] + 0.07); const d = Math.abs(u * 0.7 - v * 0.7) - 0.006; return Math.abs(u * 0.7 + v * 0.7) < 0.09 && d < 0.004 ? { col: hex('#4a4450'), a: clamp01(0.5 - d / 0.006) } : null; }, { only: ['head'] });
    tail(B, [[0, 0.3, -0.17], [0.02, 0.26, -0.32], [0.06, 0.25, -0.46]], [0.05, 0.1, 0.06], fur, { k: 0.05 });
    faceAnchors(B, { ex: 0.36, ey: 0.11, mouthOrigin: H(0, -0.05, 0.1), mouthDir: [0, -0.48, 0.85] });
  },
});

// 40. RHINO — the tank ----------------------------------------------------
def({
  id: 'horns', name: 'Horns Rhinehart', alias: 'The Tank', species: 'Rhino', personality: 'grumpy',
  covering: 'skin', coat: 'grey', print: 'boot', shoe: 14, size: 'big', fiber: { mat: 'leather', col: 'brown' }, item: 'horn polish',
  snack: 'cabbage rolls', hobby: 'knitting (secretly)', job: 'vault "security consultant"',
  catch: 'I charge extra.', voice: { pitch: 0.45, rate: 0.8 },
  face: { eye: 'angry', eyeSize: 0.75, lid: 0.42, brow: 0.35, mouth: 'frown' },
  acc: [{ type: 'bandana', col: '#2a2a2a' }, { type: 'chain', r: 0.16, thick: 1.3 }],
  build(B) {
    const fur = '#8e8f99';
    buildBody(B, { fur, fat: 1.25, armScale: 1.25, top: { type: 'vest', col: '#6a4428', rough: 0.35, inner: '#2a2a2a', studs: true }, bottom: { type: 'jeans', col: '#33496e' }, shoes: { type: 'boots', col: '#2a1a12' } });
    head(B, [0.3, 0.27, 0.28], fur);
    B.ell(H(0, -0.08, 0.2), [0.17, 0.13, 0.17], { col: fur, group: 'snout', bone: 'head', k: 0.08 });
    B.cone(H(0, 0.0, 0.3), H(0, 0.22, 0.42), 0.075, 0.012, { col: '#e8dcc0', group: 'horn', bone: 'head', k: 0.03, rough: 0.4 });
    B.cone(H(0, 0.08, 0.22), H(0, 0.2, 0.26), 0.045, 0.01, { col: '#e8dcc0', group: 'horn', bone: 'head', k: 0.025, rough: 0.4 });
    B.mirror((s) => pointyEar(B, s, { col: fur, inner: '#c9a0a8', x: 0.17, y: 0.2, tx: 0.24, ty: 0.36, r1: 0.06, r2: 0.025 }));
    B.paintFn((x, y, z) => { const s = Math.sin(y * 90) * 0.5 + Math.sin(x * 70) * 0.5; return s > 0.85 ? { col: hex('#7a7b86'), a: 0.7 } : null; }, { only: ['head', 'arm'] });
    tail(B, [[0, 0.3, -0.18], [0, 0.2, -0.25]], [0.025, 0.02], fur);
    faceAnchors(B, { ex: 0.4, ey: 0.11, mouthOrigin: H(0, -0.08, 0.2), mouthDir: [0, -0.55, 0.8] });
  },
});

// NPC — Officer Biscuit (beagle cop, not a suspect) ---------------------------
def({
  id: 'biscuit', npc: true, name: 'Officer Biscuit', alias: 'Bailiff', species: 'Beagle', personality: 'goofy',
  voice: { pitch: 1.1, rate: 1.1 },
  face: { eye: 'bead', eyeSize: 1.0, lid: 0.2, brow: -0.1, mouth: 'grin' },
  acc: [{ type: 'policehat', scale: 0.95 }, { type: 'badge' }],
  build(B) {
    const fur = '#c98a4a', white = '#fbf6ee';
    buildBody(B, { fur, belly: white, top: { type: 'suit', col: '#2a4a8a', inner: '#cfe0ff', lapel: '#22407a', tie: '#1d2a4a', openW: 0.0, vneck: 0.2 }, bottom: { type: 'pants', col: '#1d2a4a' }, shoes: { type: 'boots', col: '#111' }, belt: { col: '#111', buckle: '#d8d8e0' } });
    head(B, [0.3, 0.28, 0.27], fur, { paint: (lx, ly, lz) => (Math.abs(lx) < 0.05 + Math.max(0, -ly) * 0.6 && lz > 0.1 ? { col: hex(white), a: clamp01((0.05 + Math.max(0, -ly) * 0.6 - Math.abs(lx)) * 60) } : null) });
    B.ell(H(0, -0.09, 0.2), [0.11, 0.09, 0.12], { col: white, group: 'muzzle', bone: 'head', k: 0.05 });
    nose(B, H(0, -0.05, 0.315), 0.035, '#1a1416');
    B.mirror((s) => B.cone(H(s * 0.22, 0.14, -0.02), H(s * 0.32, -0.16, 0.02), 0.07, 0.09, { col: '#6a3e20', group: 'ear', bone: s > 0 ? 'earL' : 'earR', k: 0.04, flat: 0.35, face: [s, 0, 0.2] }));
    tail(B, [[0, 0.3, -0.17], [0, 0.42, -0.26], [0, 0.52, -0.25]], [0.03, 0.025, 0.02], fur, { paint: (lx, ly, lz, x, y) => (y > 0.47 ? { col: hex(white) } : null) });
    faceAnchors(B, { ex: 0.36, ey: 0.1, mouthDir: [0, -0.45, 0.88] });
  },
});
