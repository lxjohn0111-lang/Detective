// Character builder: friendly API for composing an animal out of blended SDF
// primitives + paint layers. Shared by the mesher worker and the main thread.
import { frameMat, v3 } from './sdf.js';

export function hex(c) {
  if (Array.isArray(c)) return c;
  let h = c.replace('#', '');
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  const n = parseInt(h, 16);
  const s = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return s.map((v) => Math.pow(v / 255, 2.2));
}
export const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const shade = (c, f) => [c[0] * f, c[1] * f, c[2] * f];

// ---------- tiny noise ----------
function hash3(x, y, z) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
export function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash3(xi + i, yi + j, zi + k);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v), l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
export const fbm = (x, y, z) => vnoise(x, y, z) * 0.6 + vnoise(x * 2.1, y * 2.1, z * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3, z * 4.3) * 0.1;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

export const DEFAULT_BONES = [
  ['root', null, [0, 0, 0]],
  ['hips', 'root', [0, 0.32, 0]],
  ['spine', 'hips', [0, 0.5, 0]],
  ['head', 'spine', [0, 0.74, 0]],
  ['armL', 'spine', [0.13, 0.62, 0]],
  ['armR', 'spine', [-0.13, 0.62, 0]],
  ['legL', 'hips', [0.085, 0.3, 0]],
  ['legR', 'hips', [-0.085, 0.3, 0]],
  ['tail', 'hips', [0, 0.33, -0.16]],
  ['earL', 'head', [0.15, 1.2, 0]],
  ['earR', 'head', [-0.15, 1.2, 0]],
];

export class Builder {
  constructor() {
    this.prims = [];
    this.paints = [];
    this.anchors = [];
    this.bones = DEFAULT_BONES.map((b) => [b[0], b[1], b[2].slice()]);
    this.meta = {};
  }
  bonePos(name) { return this.bones.find((b) => b[0] === name)[2]; }
  setBone(name, pos) { this.bones.find((b) => b[0] === name)[2] = pos; }
  add(s) { if (s.col) s.col = hex(s.col); this.prims.push(s); return s; }
  sphere(pos, r, o = {}) { return this.add({ shape: 'sphere', pos, r, ...o }); }
  ell(pos, radii, o = {}) { return this.add({ shape: 'ellipsoid', pos, radii, ...o }); }
  box(pos, half, r, o = {}) { return this.add({ shape: 'box', pos, half, r, ...o }); }
  torus(pos, R, r, o = {}) { return this.add({ shape: 'torus', pos, R, r, ...o }); }
  cyl(pos, h, r, o = {}) { return this.add({ shape: 'cyl', pos, h, r, ...o }); }
  // round cone between two world points (optionally flattened along the local z / `face` direction)
  cone(a, b, r1, r2, o = {}) {
    const dir = v3.sub(b, a);
    const h = v3.len(dir);
    const mat = frameMat(dir, o.face || [0, 0, 1]);
    const s = { shape: 'cone', pos: a, mat, h, r1, r2, ...o };
    if (o.flat) s.scl = [o.flatX || 1, 1, o.flat];
    delete s.face;
    return this.add(s);
  }
  // smooth chain of cones through points with radii
  chain(pts, radii, o = {}) {
    for (let i = 0; i < pts.length - 1; i++) this.cone(pts[i], pts[i + 1], radii[i], radii[i + 1], o);
  }
  mirror(fn) { fn(1); fn(-1); }
  paint(s) { if (s.col) s.col = hex(s.col); this.paints.push(s); return s; }
  paintEll(pos, radii, col, o = {}) { return this.paint({ shape: 'ellipsoid', pos, radii, col, ...o }); }
  paintSphere(pos, r, col, o = {}) { return this.paint({ shape: 'sphere', pos, r, col, ...o }); }
  paintBox(pos, half, col, o = {}) { return this.paint({ shape: 'box', pos, half, r: 0, col, ...o }); }
  paintFn(fn, o = {}) { return this.paint({ fn, ...o }); }
  anchor(name, origin, dir, extra = {}) { this.anchors.push({ name, origin, dir: v3.norm(dir), ...extra }); }
}

// =====================================================================
//  Standard jelly-bean body with outfit
// =====================================================================
// o: { fur, belly, skin, hands:'mitten'|'hoof'|'wing'|'flipper', feet:'paw'|'hoof'|'webbed'|'big'|'bird',
//      top:{type,col,col2,col3}, bottom:{type,col,col2}, shoes:{type,col,sole,col2}, torsoScale, armScale, belt }
export function buildBody(B, o) {
  const fur = hex(o.fur), belly = o.belly ? hex(o.belly) : null;
  const skin = hex(o.skin || o.fur); // hands / feet
  const ts = o.torsoScale || 1;
  const fat = o.fat || 1;
  const top = o.top || { type: 'none' };
  const bot = o.bottom || { type: 'none' };
  const shoes = o.shoes || { type: 'none' };
  const R1 = 0.19 * fat * ts, R2 = 0.155 * ts;
  const tA = [0, 0.38, 0], tB = [0, 0.6, 0];
  const waist = 0.37;
  const topCol = top.col ? hex(top.col) : fur;
  const botCol = bot.col ? hex(bot.col) : (belly || fur);
  const hasTop = top.type !== 'none';
  const hasBot = bot.type !== 'none';
  B.meta.torso = { R1, R2, tA, tB, waist };
  const OPEN_TYPES = ['jacket', 'leather', 'trench', 'coat', 'suit', 'tux', 'vest', 'bomber', 'varsity', 'hawaii'];
  const isOpen = OPEN_TYPES.includes(top.type);
  const innerCol = top.chest === 'fur' ? hex(o.belly || o.fur) : hex(top.inner || '#f4f1ea');
  // colour of the torso surface under the top (visible through openings)
  const underTop = (x, y, z) => {
    if (!isOpen) return { col: topCol, rough: top.rough || 0.85 };
    if ((top.type === 'suit' || top.type === 'tux') && top.tie && y < 0.7 && z > 0) {
      const w = 0.017 + (y < 0.62 ? (0.62 - y) * 0.12 : 0) - (y < 0.47 ? (0.47 - y) * 0.5 : 0);
      const td = Math.abs(x) - w;
      if (td < 0.004 && y > 0.4) return { col: hex(top.tie), rough: 0.6, a: clamp01(0.5 - td / 0.008) };
    }
    return { col: innerCol, rough: 0.85, sheen: 0.4 };
  };

  // --- torso (jelly bean) ---
  B.cone(tA, tB, R1, R2, {
    col: fur, group: 'torso', bone: 'spine', k: 0.05, rough: 0.85,
    paint: (lx, ly, lz, x, y, z) => {
      if (hasBot && y < waist) return { col: botCol, rough: bot.rough || 0.9, sheen: 0.2 };
      if (hasTop && y >= waist - 0.01) return underTop(x, y, z);
      if (belly && z > 0.02) {
        const e = (x * x) / 0.018 + ((y - 0.42) * (y - 0.42)) / 0.03;
        if (e < 1) return { col: belly };
      }
      return null;
    },
  });
  // --- legs ---
  const legTop = 0.3, ankle = 0.095;
  const legR1 = 0.08 * (o.legScale || 1), legR2 = 0.064 * (o.legScale || 1);
  B.mirror((s) => {
    const bone = s > 0 ? 'legL' : 'legR';
    const legCol = hasBot && bot.type !== 'shorts' ? botCol : skin;
    B.cone([s * 0.088, ankle, 0.012], [s * 0.085, legTop, 0], legR2, legR1, {
      col: legCol, group: 'leg', bone, k: 0.04, rough: bot.rough || 0.9,
      paint: bot.type === 'shorts' ? (lx, ly, lz, x, y) => (y > 0.2 ? { col: botCol } : null) : null,
    });
    // pants cuff / shorts hem
    if (bot.type === 'jeans' || bot.type === 'pants' || bot.type === 'track') {
      B.cone([s * 0.088, ankle + 0.005, 0.012], [s * 0.087, ankle + 0.06, 0.008], legR2 + 0.012, legR2 + 0.01, { col: shade(botCol, 0.92), group: 'leg', bone, k: 0.008 });
    }
    if (bot.type === 'shorts') {
      B.cone([s * 0.087, 0.18, 0.004], [s * 0.085, 0.3, 0], legR1 + 0.01, legR1 + 0.012, { col: botCol, group: 'leg', bone, k: 0.01, clip: [0, 1, 0, 0.19] });
    }
    // --- feet ---
    const feet = o.feet || 'paw';
    const shoeCol = shoes.type !== 'none' ? hex(shoes.col) : skin;
    const sole = shoes.sole ? hex(shoes.sole) : shade(shoeCol, 0.6);
    const footPaint = shoes.type !== 'none' ? (lx, ly, lz, x, y, z) => {
      if (y < 0.022) return { col: sole, rough: 0.9 };
      if (shoes.type === 'sneakers' && shoes.col2) {
        // side swoosh stripe (generic, no brand)
        const sx = Math.abs(x) - 0.088;
        if (s * (x - s * 0.088) > 0.02 && Math.abs(y - 0.05 - (z - 0.03) * 0.25) < 0.012) return { col: hex(shoes.col2) };
        if (z > 0.1 && y < 0.05) return { col: hex(shoes.col2) };
      }
      if (shoes.type === 'boots' && y > 0.085) return { col: shade(shoeCol, 0.85) };
      return null;
    } : null;
    if (feet === 'hoof') {
      B.cyl([s * 0.09, 0.05, 0.02], 0.05, 0.068, { col: shoes.type !== 'none' ? shoeCol : hex(o.hoof || '#3b2a20'), group: 'foot', bone, k: 0.03, rr: 0.03, rough: 0.6, paint: footPaint });
    } else if (feet === 'webbed' || feet === 'bird') {
      const fc = shoes.type !== 'none' ? shoeCol : hex(o.footCol || '#f0a030');
      B.ell([s * 0.095, 0.035, 0.06], [0.085, 0.035, 0.12], { col: fc, group: 'foot', bone, k: 0.03, rough: 0.6, paint: footPaint });
    } else if (feet === 'big') {
      B.ell([s * 0.095, 0.05, 0.08], [0.08, 0.05, 0.16], { col: shoeCol, group: 'foot', bone, k: 0.03, paint: footPaint });
    } else {
      B.ell([s * 0.09, 0.055, 0.035], [0.075, 0.056, 0.105], { col: shoeCol, group: 'foot', bone, k: 0.035, rough: shoes.type === 'boots' ? 0.45 : 0.85, paint: footPaint });
      if (shoes.type === 'boots') B.cone([s * 0.09, 0.04, 0.01], [s * 0.088, 0.13, 0.005], 0.078, 0.074, { col: shoeCol, group: 'foot', bone, k: 0.02, rough: 0.45, paint: footPaint });
      if (shoes.type === 'sneakers') B.ell([s * 0.09, 0.02, 0.04], [0.08, 0.022, 0.112], { col: sole, group: 'foot', bone, k: 0.01, rough: 0.9 });
    }
  });

  // --- arms ---
  const as = o.armScale || 1;
  const sh = [0.125, 0.625, 0], wr = [0.27, 0.43, 0.045];
  const ar1 = 0.058 * as, ar2 = 0.05 * as;
  const sleeve = { tee: 0.35, tank: 0, jacket: 1, hoodie: 1, suit: 1, turtleneck: 1, stripes: 0.6, hawaii: 0.4, tracksuit: 1, trench: 1, vest: 0, puffer: 1, bomber: 1, varsity: 1, leather: 1, sailor: 0.4, coat: 1, overalls: 0.35, tux: 1, cape: 0, sweater: 1, camo: 1, poncho: 0 }[top.type] ?? 0;
  const sleeveCol = top.sleeve ? hex(top.sleeve) : topCol;
  B.mirror((s) => {
    const bone = s > 0 ? 'armL' : 'armR';
    const a = [s * sh[0], sh[1], sh[2]], w = [s * wr[0], wr[1], wr[2]];
    const hands = o.hands || 'mitten';
    if (hands === 'wing') {
      B.cone(a, [s * 0.29, 0.4, 0.0], 0.06, 0.03, { col: fur, group: 'arm', bone, k: 0.05, flat: 0.45, face: [s, 0.2, 0.3], paint: wingPaint(o) });
    } else if (hands === 'flipper') {
      B.cone(a, [s * 0.27, 0.4, 0.04], 0.065, 0.045, { col: fur, group: 'arm', bone, k: 0.05, flat: 0.5, face: [s * 0.6, 0, 1] });
    } else {
      B.cone(a, w, ar1, ar2, { col: skin, group: 'arm', bone, k: 0.05 });
      const hc = hands === 'hoof' ? hex(o.hoof || '#3b2a20') : (o.handCol ? hex(o.handCol) : skin);
      if (hands === 'hoof') B.cyl([s * 0.285, 0.405, 0.05], 0.03, 0.055, { col: hc, group: 'hand', bone, k: 0.03, rr: 0.025, rot: [0, 0, s * 0.6] });
      else {
        B.sphere([s * 0.288, 0.405, 0.05], 0.06 * as, { col: hc, group: 'hand', bone, k: 0.03 });
        // little thumb nub so hands read as mittens
        B.sphere([s * 0.272, 0.43, 0.095], 0.026 * as, { col: hc, group: 'hand', bone, k: 0.025 });
      }
      if (o.gloves) { B.paintSphere([s * 0.288, 0.405, 0.05], 0.085, o.gloves, { only: ['hand'] }); }
    }
    if (sleeve > 0 && hands !== 'wing') {
      const t = sleeve;
      const elbow = v3.lerp(a, w, t * 0.92);
      const dir = v3.norm(v3.sub(w, a));
      const sr = ar1 + 0.016 + (top.type === 'puffer' ? 0.02 : 0);
      B.cone(v3.sub(a, v3.mul(dir, 0.02)), elbow, sr, ar2 + 0.014 + (top.type === 'puffer' ? 0.02 : 0), {
        col: sleeveCol, group: 'sleeve', bone, k: 0.02, rough: top.rough || 0.8, sheen: top.sheen,
        clip: [-dir[0], -dir[1], -dir[2], -v3.dot(dir, elbow) - 0.004], paint: patternPaint(top, sleeveCol),
      });
      if (t >= 1 && (top.type === 'tracksuit' || top.type === 'hoodie' || top.type === 'sweater' || top.type === 'puffer' || top.type === 'bomber' || top.type === 'varsity')) {
        // ribbed cuff
        B.cone(v3.lerp(a, w, 0.8), v3.lerp(a, w, 0.93), ar2 + 0.016, ar2 + 0.016, { col: top.cuff ? hex(top.cuff) : shade(sleeveCol, 0.85), group: 'sleeve', bone, k: 0.006 });
      }
    }
  });

  // --- tops ---
  if (hasTop) buildTop(B, o, top, topCol, R1, R2, tA, tB, waist);
  if (o.belt) {
    const bc = hex(o.belt.col || '#3a2a1e');
    B.paintFn((x, y, z) => (y > waist - 0.012 && y < waist + 0.018 ? { col: bc, rough: 0.5 } : null), { only: ['torso'] });
    B.box([0, waist + 0.003, R1 + 0.004], [0.035, 0.022, 0.012], 0.006, { col: o.belt.buckle || '#e8c048', group: 'buckle', bone: 'spine', k: 0.004, rough: 0.3, bias: -0.002 });
  }
}

function wingPaint(o) {
  if (!o.wingTip) return null;
  const tip = hex(o.wingTip);
  return (lx, ly, lz) => (ly > 0.12 ? { col: tip } : null);
}

// pattern paint for garments (stripes etc), returns paint fn in prim local or world space
export function patternPaint(top, base) {
  const c2 = top.col2 ? hex(top.col2) : null;
  const c3 = top.col3 ? hex(top.col3) : null;
  switch (top.pattern || top.type) {
    case 'stripes': return (lx, ly, lz, x, y, z) => { const s = Math.sin(y * 62); return { col: mixc(base, c2 || hex('#f5f5f5'), clamp01(0.5 + s * 1.1)) }; };
    case 'pinstripe': return (lx, ly, lz, x, y, z) => { const a = Math.atan2(x, z); const s = Math.sin(a * 14); return s > 0.75 ? { col: c2 || hex('#cfcfcf'), a: clamp01((s - 0.75) * 3) * 0.7 } : null; };
    case 'hawaii': return (lx, ly, lz, x, y, z) => flowerPaint(x, y, z, base, c2 || hex('#ffffff'), c3 || hex('#ffcf3a'));
    case 'camo': return (lx, ly, lz, x, y, z) => { const n = fbm(x * 9 + 3, y * 9, z * 9); return n > 0.62 ? { col: c3 || shade(base, 0.6) } : n > 0.48 ? { col: c2 || shade(base, 1.3) } : null; };
    case 'plaid': return (lx, ly, lz, x, y, z) => { const a = Math.atan2(x, z); const s1 = Math.sin(y * 50) > 0.6, s2 = Math.sin(a * 9) > 0.6; return s1 && s2 ? { col: shade(c2 || base, 0.7) } : (s1 || s2) ? { col: c2 || shade(base, 0.8) } : null; };
    case 'leopard': return (lx, ly, lz, x, y, z) => { const n = vnoise(x * 28, y * 28, z * 28); return n > 0.72 ? { col: c2 || hex('#3a2510') } : null; };
    case 'track': return (lx, ly, lz, x, y, z) => null;
    default: return null;
  }
}
function flowerPaint(x, y, z, base, petal, center) {
  const a = Math.atan2(x, z);
  const u = a * 0.2 * 6, v = y * 9;
  const cu = Math.floor(u), cv = Math.floor(v);
  const hsh = hash3(cu, cv, 7);
  const ox = 0.3 + hsh * 0.4, oy = 0.3 + hash3(cu, cv, 11) * 0.4;
  const du = u - cu - ox, dv = v - cv - oy;
  const r = Math.sqrt(du * du + dv * dv);
  const ang = Math.atan2(dv, du);
  const petalR = 0.28 + 0.1 * Math.cos(ang * 5 + hsh * 6);
  if (r < 0.08) return { col: center };
  if (r < petalR) return { col: hsh > 0.5 ? petal : mixc(petal, center, 0.35) };
  const leaf = Math.abs(du + 0.32) < 0.06 && Math.abs(dv - 0.1) < 0.14;
  if (leaf) return { col: hex('#2f8a4a') };
  return null;
}

function buildTop(B, o, top, col, R1, R2, tA, tB, waist) {
  const t = top.type;
  const pp = patternPaint(top, col);
  const inner = top.inner ? hex(top.inner) : hex('#f4f1ea');
  const th = top.thick || 0.013;
  const shellCommon = { col, group: 'shirt', bone: 'spine', k: 0.012, rough: top.rough || 0.85, sheen: top.sheen };
  // shirt colour on torso surface above waist (for parts not covered by shell)
  const longTop = t === 'trench' || t === 'coat';
  const hem = longTop ? 0.16 : waist - 0.035;
  const rBot = longTop ? R1 + 0.06 : R1 + th;
  const open = t === 'jacket' || t === 'leather' || t === 'trench' || t === 'coat' || t === 'suit' || t === 'tux' || t === 'vest' || t === 'bomber' || t === 'varsity' || t === 'hawaii';
  const openW = top.openW ?? (t === 'hawaii' ? 0.05 : t === 'vest' ? 0.06 : 0.045);
  // main shell — open garments are built from 3 overlapping pieces so the
  // front opening is a real geometric edge (lapel step), not a painted line.
  const vneck = top.vneck || 0.25;
  const shellPaint = (lx, ly, lz, x, y, z) => {
    if (t === 'tracksuit' && Math.abs(x) < 0.008 && z > 0) return { col: hex('#d9d9d9'), rough: 0.3, a: clamp01(1 - Math.abs(x) / 0.008) };
    if (t === 'hoodie' && z > 0.05 && y < waist + 0.1 && y > waist + 0.0 && Math.abs(x) < 0.1 + (waist + 0.1 - y) * 0.4) return { col: shade(col, 0.88) };
    if (t === 'overalls') {
      if (y > waist + 0.1 && !(z > 0 && Math.abs(x) < 0.1)) return { col: inner };
    }
    if (t === 'varsity' && top.col2 && y > 0.5 && y < 0.53) return { col: hex(top.col2) };
    if (pp) return pp(lx, ly, lz, x, y, z);
    return null;
  };
  const shellA = longTop ? [0, 0.3, 0] : tA;
  if (open) {
    // f(y) = openW + (y - waist) * vneck ;  keep x > f(y)  <=>  x - vneck*y > openW - vneck*waist
    const c0 = openW - vneck * waist;
    const nl = Math.hypot(1, vneck);
    const hemClip = [0, 1, 0, hem];
    B.cone(shellA, tB, rBot, R2 + th, { ...shellCommon, clip: [hemClip, [1 / nl, -vneck / nl, 0, c0 / nl]], paint: shellPaint });
    B.cone(shellA, tB, rBot, R2 + th, { ...shellCommon, clip: [hemClip, [-1 / nl, -vneck / nl, 0, c0 / nl]], paint: shellPaint });
    B.cone(shellA, tB, rBot, R2 + th, { ...shellCommon, clip: [hemClip, [0, 0, -1, 0.0]], paint: shellPaint });
  } else {
    B.cone(shellA, tB, rBot, R2 + th, { ...shellCommon, clip: [0, 1, 0, hem], paint: shellPaint });
  }
  // waist band / ribbing
  if (t === 'hoodie' || t === 'tracksuit' || t === 'sweater' || t === 'bomber' || t === 'varsity' || t === 'puffer') {
    B.cone([0, hem - 0.005, 0], [0, hem + 0.03, 0], R1 + th + 0.004, R1 + th + 0.003, { ...shellCommon, col: top.cuff ? hex(top.cuff) : shade(col, 0.85), k: 0.006, clip: [0, 1, 0, hem - 0.01] });
  }
  if (t === 'puffer') {
    for (const yy of [0.45, 0.53, 0.61]) B.torus([0, yy, 0], R1 * (1 - (yy - 0.4) * 0.9) + 0.008, 0.028, { ...shellCommon, k: 0.03 });
  }
  // collars
  if (t === 'leather' || t === 'jacket' || t === 'bomber' || t === 'trench' || t === 'coat') {
    const ccol = top.collar ? hex(top.collar) : shade(col, 0.95);
    B.mirror((s) => {
      // lapel / collar flap
      B.box([s * 0.07, 0.66, 0.11], [0.05, 0.065, 0.012], 0.01, { ...shellCommon, col: ccol, rot: [-0.35, s * 0.55, s * -0.35], k: 0.01, rough: top.rough || 0.85 });
    });
    B.torus([0, 0.7, -0.01], 0.12, 0.028, { ...shellCommon, col: ccol, rot: [0.25, 0, 0], k: 0.02, clip: [0, 0, -1, -0.06] });
  }
  if (t === 'suit' || t === 'tux') {
    const lap = top.lapel ? hex(top.lapel) : shade(col, 0.8);
    B.mirror((s) => {
      B.box([s * 0.06, 0.6, 0.14], [0.03, 0.08, 0.008], 0.006, { ...shellCommon, col: lap, rot: [-0.3, s * 0.4, s * -0.4], k: 0.008, rough: t === 'tux' ? 0.35 : 0.7 });
    });
    B.torus([0, 0.7, 0.0], 0.11, 0.022, { ...shellCommon, col: inner, rot: [0.3, 0, 0], k: 0.015 });
    if (top.tie) B.ell([0, 0.68, 0.135], [0.022, 0.018, 0.012], { col: top.tie, group: 'tie', bone: 'spine', k: 0.005, bias: -0.003 });
    if (top.bowtie) B.mirror((s) => B.ell([s * 0.03, 0.69, 0.13], [0.032, 0.022, 0.012], { col: top.bowtie, group: 'tie', bone: 'spine', k: 0.006, rot: [0, 0, s * 0.2], bias: -0.003 }));
    for (const yy of [0.47, 0.53]) B.sphere([0.045, yy, R1 + 0.002], 0.011, { col: '#1d1d1d', group: 'button', bone: 'spine', k: 0.003, bias: -0.004, rough: 0.3 });
  }
  if (t === 'hoodie') {
    // hood draped behind the head
    B.torus([0, 0.69, -0.06], 0.12, 0.05, { ...shellCommon, rot: [0.5, 0, 0], k: 0.03 });
    B.ell([0, 0.76, -0.16], [0.13, 0.1, 0.06], { ...shellCommon, rot: [0.4, 0, 0], k: 0.04 });
  }
  if (t === 'turtleneck' || t === 'sweater') {
    B.cyl([0, 0.69, 0.0], 0.045, 0.125, { ...shellCommon, rr: 0.03, k: 0.02 });
  }
  if (t === 'tracksuit') {
    B.cyl([0, 0.69, 0.0], 0.035, 0.12, { ...shellCommon, rr: 0.025, k: 0.02 });
    // side stripes on sleeves via paint
    const sc = hex(top.col2 || '#ffffff');
    B.paintFn((x, y, z) => (Math.abs(z - 0.0) < 0.012 ? { col: sc } : null), { only: ['sleeve'] });
  }
  if (t === 'stripes' || t === 'tee' || t === 'tank' || t === 'hawaii' || t === 'sailor') {
    if (t === 'hawaii') B.mirror((s) => B.box([s * 0.07, 0.665, 0.1], [0.055, 0.045, 0.01], 0.01, { ...shellCommon, rot: [-0.5, s * 0.6, s * -0.3], k: 0.01, paint: pp }));
    if (t === 'sailor') B.box([0, 0.66, -0.12], [0.12, 0.08, 0.012], 0.01, { ...shellCommon, col: top.col2 || '#1f3c88', rot: [0.4, 0, 0], k: 0.01 });
  }
  if (t === 'overalls') {
    B.mirror((s) => B.box([s * 0.07, 0.56, 0.0], [0.02, 0.12, R1 + 0.005], 0.008, { ...shellCommon, k: 0.006, clip: [0, 0, 1, 0.02] }));
    B.box([0, 0.5, R1 - 0.01], [0.075, 0.055, 0.012], 0.01, { ...shellCommon, k: 0.01 });
    B.mirror((s) => B.sphere([s * 0.07, 0.575, 0.155], 0.012, { col: '#d9b13b', group: 'button', bone: 'spine', k: 0.003, bias: -0.004, rough: 0.3 }));
  }
  if (top.studs) {
    // metal studs along the collar line
    B.mirror((s) => {
      for (let i = 0; i < 4; i++) B.sphere([s * (0.105 - i * 0.012), 0.64 - i * 0.045, 0.125 + i * 0.012], 0.011, { col: '#d8d8e0', group: 'stud', bone: 'spine', k: 0.002, bias: -0.004, rough: 0.2 });
    });
  }
  if (t === 'cape') {
    B.ell([0, 0.45, -0.15], [0.22, 0.3, 0.05], { ...shellCommon, rot: [0.15, 0, 0], k: 0.05, clip: [0, 0, -1, 0.04] });
  }
  if (top.badge) {
    B.sphere([0.08, 0.58, 0.155], 0.025, { col: top.badge, group: 'badge', bone: 'spine', k: 0.004, bias: -0.004, rough: 0.25 });
  }
}

// =====================================================================
//  Head helpers
// =====================================================================
export const HEAD_C = [0, 0.98, 0.02];

export function eyeAnchors(B, hc, ex, ey, ez = 0.9, extra = {}) {
  B.anchor('eyeL', hc, [ex, ey, ez], extra);
  B.anchor('eyeR', hc, [-ex, ey, ez], extra);
}
