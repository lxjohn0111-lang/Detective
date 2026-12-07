// Shared modelling helpers for the animal roster.
import { hex, vnoise, fbm, HEAD_C } from './builder.js';
export { buildBody, hex, mixc, shade, vnoise, fbm, HEAD_C } from './builder.js';

export const HC = HEAD_C;
export const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const H = (x, y, z) => add3(HC, [x, y, z]);
export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const sstep = (e0, e1, x) => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
export function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }

export function coneFrame(a, b, face) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = Math.hypot(...d);
  const y = d.map((v) => v / l);
  let z = face.slice();
  const dp = z[0] * y[0] + z[1] * y[1] + z[2] * y[2];
  z = [z[0] - y[0] * dp, z[1] - y[1] * dp, z[2] - y[2] * dp];
  const zl = Math.hypot(...z); z = z.map((v) => v / zl);
  const x = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]];
  return { mat: [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]] };
}

// standard face anchors
export function faceAnchors(B, o = {}) {
  const ex = o.ex ?? 0.36, ey = o.ey ?? 0.1, hc = o.hc || HC, ez = o.ez ?? 0.92;
  B.anchor('eyeL', o.eyeOrigin ? o.eyeOrigin(1) : hc, o.eyeDir ? o.eyeDir(1) : [ex, ey, ez]);
  B.anchor('eyeR', o.eyeOrigin ? o.eyeOrigin(-1) : hc, o.eyeDir ? o.eyeDir(-1) : [-ex, ey, ez]);
  B.anchor('mouth', o.mouthOrigin || hc, o.mouthDir || [0, -0.42, 0.9]);
  B.anchor('top', o.topOrigin || hc, o.topDir || [0, 1, -0.05]);
  B.anchor('brow', hc, [0, ey + 0.32, 0.92]);
  B.anchor('nose', o.noseOrigin || hc, o.noseDir || [0, -0.12, 1]);
  B.anchor('chest', [0, 0.6, 0], [0, 0.25, 1]);
  B.anchor('earSideL', o.sideOrigin || hc, [1, o.sideY ?? 0.05, o.sideZ ?? 0]);
  B.anchor('earSideR', o.sideOrigin || hc, [-1, o.sideY ?? 0.05, o.sideZ ?? 0]);
  B.anchor('back', [0, 0.5, 0], [0, 0, -1]);
  const fy = o.foreY ?? 0.5;
  B.anchor('foreL', hc, [1, fy, 0.05]);
  B.anchor('foreR', hc, [-1, fy, 0.05]);
  B.anchor('foreF', hc, [0, fy, 1]);
  B.anchor('foreB', hc, [0, fy, -1]);
}

export function head(B, radii, col, o = {}) {
  return B.ell(o.c || HC, radii, { col, group: 'head', bone: 'head', k: o.k ?? 0.09, rough: o.rough ?? 0.85, paint: o.paint, rot: o.rot });
}
export function nose(B, pos, r, col, o = {}) {
  return B.ell(pos, o.radii || [r * 1.25, r * 0.85, r * 0.8], { col, group: 'nose', bone: 'head', k: o.k ?? 0.02, rough: 0.3, bias: -0.002, rot: o.rot });
}
export function muzzle(B, pos, radii, col, o = {}) {
  return B.ell(pos, radii, { col, group: o.group || 'muzzle', bone: 'head', k: o.k ?? 0.05, rot: o.rot, paint: o.paint });
}
export function tail(B, pts, radii, col, o = {}) {
  B.chain(pts, radii, { col, group: 'tail', bone: 'tail', k: o.k ?? 0.03, paint: o.paint, flat: o.flat, face: o.face });
}
export function puff(B, c, r, col, o = {}) { return B.sphere(c, r, { col, group: o.group || 'tail', bone: o.bone || 'tail', k: o.k ?? 0.04, paint: o.paint }); }

// pointed ear (cat / fox / wolf ...)
export function pointyEar(B, s, o) {
  const base = H(s * (o.x ?? 0.17), o.y ?? 0.2, o.z ?? -0.01);
  const tip = H(s * (o.tx ?? 0.25), o.ty ?? 0.42, o.tz ?? -0.03);
  B.cone(base, tip, o.r1 ?? 0.095, o.r2 ?? 0.02, { col: o.col, group: 'ear', bone: s > 0 ? 'earL' : 'earR', k: o.k ?? 0.05, flat: o.flat ?? 0.42, face: [s * (o.faceX ?? 0.25), 0, 1], paint: o.paint });
  if (o.inner) {
    const ib = [base[0] * 0.98 + tip[0] * 0.02, base[1] + (tip[1] - base[1]) * 0.12, base[2] + 0.03];
    const it = [base[0] + (tip[0] - base[0]) * 0.82, base[1] + (tip[1] - base[1]) * 0.82, tip[2] + 0.03];
    B.paint({ shape: 'cone', pos: ib, ...coneFrame(ib, it, [s * 0.25, 0, 1]), h: dist(ib, it), r1: (o.r1 ?? 0.095) * 0.55, r2: 0.008, scl: [1, 1, 3], col: o.inner, only: ['ear'] });
  }
  if (o.tipCol) B.paintSphere(tip, o.tipR ?? 0.07, o.tipCol, { only: ['ear'] });
}
export function roundEar(B, s, o) {
  const c = H(s * (o.x ?? 0.2), o.y ?? 0.25, o.z ?? -0.02);
  const r = o.r ?? 0.085;
  const rot = [o.pitch ?? 0, s * (o.yaw ?? 0.3), s * -(o.roll ?? 0.3)];
  B.ell(c, [r, r * (o.tall ?? 1), r * (o.flat ?? 0.5)], { col: o.col, group: 'ear', bone: s > 0 ? 'earL' : 'earR', k: o.k ?? 0.04, rot });
  if (o.inner) B.paintEll([c[0] + s * 0.0, c[1], c[2] + r * (o.flat ?? 0.5) * 0.7], [r * 0.62, r * 0.62 * (o.tall ?? 1), 0.05], o.inner, { only: ['ear'], rot });
}
export function floppyEar(B, s, o) {
  const base = H(s * (o.x ?? 0.24), o.y ?? 0.15, o.z ?? -0.02);
  const tip = H(s * (o.tx ?? 0.33), o.ty ?? -0.12, o.tz ?? 0.0);
  B.cone(base, tip, o.r1 ?? 0.07, o.r2 ?? 0.085, { col: o.col, group: 'ear', bone: s > 0 ? 'earL' : 'earR', k: o.k ?? 0.04, flat: o.flat ?? 0.4, face: [s, 0, 0.2], paint: o.paint });
}

// tooth row (shark / croc) – small white cones pointing down/up
export function teethRow(B, pts, size, up = false) {
  for (const p of pts) {
    const tip = [p[0], p[1] + (up ? size * 1.6 : -size * 1.6), p[2] + 0.004];
    B.cone(p, tip, size, size * 0.2, { col: '#fffaf0', group: 'teeth', bone: 'head', k: 0.006, rough: 0.3, bias: -0.003 });
  }
}

export function stripesFn(col, o = {}) {
  const c = hex(col);
  const freq = o.freq ?? 34, width = o.width ?? 0.28;
  return (x, y, z) => {
    const n = fbm(x * 5 + 1.3, y * 5, z * 5);
    const ang = Math.atan2(x, z);
    const v = (o.vertical ? ang * 1.6 : y + Math.abs(x) * (o.chev ?? 0.6)) + n * 0.16;
    const s = Math.sin(v * freq);
    const th = 1 - width * 2;
    if (s <= th) return null;
    return { col: c, a: clamp01((s - th) * 6) };
  };
}
export function spotsFn(col, o = {}) {
  const c = hex(col);
  const sc = o.scale ?? 7, th = o.th ?? 0.62;
  return (x, y, z) => {
    const n = fbm(x * sc + (o.seed || 0), y * sc, z * sc);
    if (n < th) return null;
    return { col: c, a: clamp01((n - th) * 25) };
  };
}
// stylised short "fur" variation: subtle tone noise
export function furNoise(amount = 0.08, scale = 30) {
  return (x, y, z) => {
    const n = vnoise(x * scale, y * scale, z * scale) - 0.5;
    return { col: [0, 0, 0], a: 0, tone: n * amount };
  };
}
