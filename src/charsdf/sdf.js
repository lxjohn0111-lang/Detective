// Signed distance field primitives + evaluation.
// Characters are modelled as a list of primitives that are smoothly blended
// into ONE continuous surface (no separate limb meshes that "float").

export const OP_UNION = 0, OP_SUB = 1, OP_INTER = 2;

const sqrt = Math.sqrt, abs = Math.abs, max = Math.max, min = Math.min;

export function smin(a, b, k) {
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - h * h * k * 0.25;
}
export function smax(a, b, k) {
  const h = max(k - abs(a - b), 0) / k;
  return max(a, b) + h * h * k * 0.25;
}

// ---------- small vector / matrix helpers (plain arrays) ----------
export const v3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]),
  norm: (a) => { const l = sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};

// rotation matrix (row-major 3x3, columns are local axes in world space) from euler XYZ (radians)
export function eulerMat(rx = 0, ry = 0, rz = 0) {
  const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
  // R = Rz * Ry * Rx  (three.js 'XYZ' order => matrix = Rx*Ry*Rz? we use intrinsic XYZ like three: R = Rx*Ry*Rz)
  // three.js XYZ: m = Rx * Ry * Rz
  const m11 = cy * cz, m12 = -cy * sz, m13 = sy;
  const m21 = cx * sz + sx * sy * cz, m22 = cx * cz - sx * sy * sz, m23 = -sx * cy;
  const m31 = sx * sz - cx * sy * cz, m32 = sx * cz + cx * sy * sz, m33 = cx * cy;
  return [m11, m12, m13, m21, m22, m23, m31, m32, m33];
}
// frame whose local Y axis points along `yAxis` and local Z as close to zHint as possible
export function frameMat(yAxis, zHint = [0, 0, 1]) {
  const y = v3.norm(yAxis);
  let z = v3.sub(zHint, v3.mul(y, v3.dot(zHint, y)));
  if (v3.len(z) < 1e-4) z = v3.sub([1, 0, 0], v3.mul(y, y[0]));
  z = v3.norm(z);
  const x = v3.cross(y, z);
  // columns x,y,z
  return [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];
}

// ---------- local shape distance functions ----------
function dSphere(x, y, z, r) { return sqrt(x * x + y * y + z * z) - r; }
function dEllipsoid(x, y, z, rx, ry, rz) {
  const ax = x / rx, ay = y / ry, az = z / rz;
  const k0 = sqrt(ax * ax + ay * ay + az * az);
  const bx = x / (rx * rx), by = y / (ry * ry), bz = z / (rz * rz);
  const k1 = sqrt(bx * bx + by * by + bz * bz);
  if (k1 < 1e-9) return -min(rx, ry, rz);
  return k0 * (k0 - 1) / k1;
}
// round cone along local +Y from 0 to h with radii r1 (bottom) r2 (top)
function makeRoundConeY(h, r1, r2) {
  const b = (r1 - r2) / h, a = sqrt(max(1 - b * b, 0));
  return (x, y, z) => {
    const qx = sqrt(x * x + z * z), qy = y;
    const k = -qx * b + qy * a; // dot(q, vec2(-b,a))
    if (k < 0) return sqrt(qx * qx + qy * qy) - r1;
    if (k > a * h) { const dy = qy - h; return sqrt(qx * qx + dy * dy) - r2; }
    return qx * a + qy * b - r1;
  };
}
function dRoundBox(x, y, z, bx, by, bz, r) {
  const qx = abs(x) - bx + r, qy = abs(y) - by + r, qz = abs(z) - bz + r;
  const mx = max(qx, 0), my = max(qy, 0), mz = max(qz, 0);
  return sqrt(mx * mx + my * my + mz * mz) + min(max(qx, qy, qz), 0) - r;
}
function dTorus(x, y, z, R, r) { // ring in local XZ plane
  const q = sqrt(x * x + z * z) - R;
  return sqrt(q * q + y * y) - r;
}
function dCyl(x, y, z, h, r, rr) { // capped rounded cylinder along Y (half height h)
  const dx = sqrt(x * x + z * z) - r + rr, dy = abs(y) - h + rr;
  const mx = max(dx, 0), my = max(dy, 0);
  return min(max(dx, dy), 0) + sqrt(mx * mx + my * my) - rr;
}

// ---------- primitive compilation ----------
// spec: { shape, pos, rot (euler) | mat, scl:[sx,sy,sz], params..., k, op, col, rough, group, bone, bias }
export function compilePrim(s) {
  const pos = s.pos || [0, 0, 0];
  const mat = s.mat || (s.rot ? eulerMat(s.rot[0], s.rot[1], s.rot[2]) : null);
  const scl = s.scl || null;
  const sMin = scl ? min(scl[0], scl[1], scl[2]) : 1;
  const sMax = scl ? max(scl[0], scl[1], scl[2]) : 1;
  let local, bRadius, bCenterLocal = [0, 0, 0];
  switch (s.shape) {
    case 'sphere': { const r = s.r; local = (x, y, z) => dSphere(x, y, z, r); bRadius = r; break; }
    case 'ellipsoid': { const [rx, ry, rz] = s.radii; local = (x, y, z) => dEllipsoid(x, y, z, rx, ry, rz); bRadius = max(rx, ry, rz); break; }
    case 'cone': { const h = s.h, r1 = s.r1, r2 = s.r2; local = makeRoundConeY(h, r1, r2); bRadius = h / 2 + max(r1, r2); bCenterLocal = [0, h / 2, 0]; break; }
    case 'box': { const [bx, by, bz] = s.half, r = s.r || 0; local = (x, y, z) => dRoundBox(x, y, z, bx, by, bz, r); bRadius = sqrt(bx * bx + by * by + bz * bz); break; }
    case 'torus': { const R = s.R, r = s.r; local = (x, y, z) => dTorus(x, y, z, R, r); bRadius = R + r; break; }
    case 'cyl': { const h = s.h, r = s.r, rr = s.rr || 0.01; local = (x, y, z) => dCyl(x, y, z, h, r, rr); bRadius = sqrt(h * h + r * r); break; }
    default: throw new Error('unknown shape ' + s.shape);
  }
  const px = pos[0], py = pos[1], pz = pos[2];
  let d = makeD();
  // optional clip planes: keep region where n.p > c  (n = [nx,ny,nz,c])
  if (s.clip) {
    const clips = Array.isArray(s.clip[0]) ? s.clip : [s.clip];
    for (const cp of clips) {
      const d0 = d, [cnx, cny, cnz, cc] = cp;
      const ck = s.clipK || 0.012;
      d = (x, y, z) => smax(d0(x, y, z), cc - (cnx * x + cny * y + cnz * z), ck);
    }
  }
  function makeD() {
  let d;
  if (mat) {
    const [m11, m12, m13, m21, m22, m23, m31, m32, m33] = mat;
    if (scl) {
      const isx = 1 / scl[0], isy = 1 / scl[1], isz = 1 / scl[2];
      d = (x, y, z) => {
        const dx = x - px, dy = y - py, dz = z - pz;
        // local = R^T * d
        return local((m11 * dx + m21 * dy + m31 * dz) * isx, (m12 * dx + m22 * dy + m32 * dz) * isy, (m13 * dx + m23 * dy + m33 * dz) * isz) * sMin;
      };
    } else {
      d = (x, y, z) => {
        const dx = x - px, dy = y - py, dz = z - pz;
        return local(m11 * dx + m21 * dy + m31 * dz, m12 * dx + m22 * dy + m32 * dz, m13 * dx + m23 * dy + m33 * dz);
      };
    }
  } else if (scl) {
    const isx = 1 / scl[0], isy = 1 / scl[1], isz = 1 / scl[2];
    d = (x, y, z) => local((x - px) * isx, (y - py) * isy, (z - pz) * isz) * sMin;
  } else {
    d = (x, y, z) => local(x - px, y - py, z - pz);
  }
  return d;
  }
  // bounding sphere in world space
  let bc = bCenterLocal;
  if (scl) bc = [bc[0] * scl[0], bc[1] * scl[1], bc[2] * scl[2]];
  if (mat) bc = [mat[0] * bc[0] + mat[1] * bc[1] + mat[2] * bc[2], mat[3] * bc[0] + mat[4] * bc[1] + mat[5] * bc[2], mat[6] * bc[0] + mat[7] * bc[1] + mat[8] * bc[2]];
  const k = s.k || 0;
  return {
    d,
    // local-space point transform for paint functions
    toLocal: mat ? (x, y, z) => { const dx = x - px, dy = y - py, dz = z - pz; return [mat[0] * dx + mat[3] * dy + mat[6] * dz, mat[1] * dx + mat[4] * dy + mat[7] * dz, mat[2] * dx + mat[5] * dy + mat[8] * dz]; } : (x, y, z) => [x - px, y - py, z - pz],
    op: s.op || OP_UNION,
    k,
    bs: [px + bc[0], py + bc[1], pz + bc[2], bRadius * sMax + k + 0.002],
    col: s.col || [1, 0, 1],
    rough: s.rough == null ? 0.8 : s.rough,
    sheen: s.sheen == null ? 0.5 : s.sheen,
    group: s.group || 'body',
    bone: s.bone || 'spine',
    bias: s.bias || 0,
    paint: s.paint || null,
    noColor: !!s.noColor,
  };
}

// evaluate full field for a list of prims (array of indices into prims)
export function evalField(prims, list, x, y, z) {
  let d = 1e3;
  for (let i = 0; i < list.length; i++) {
    const p = prims[list[i]];
    const di = p.d(x, y, z);
    if (p.op === OP_UNION) d = p.k > 0 ? smin(d, di, p.k) : (di < d ? di : d);
    else if (p.op === OP_SUB) d = p.k > 0 ? smax(d, -di, p.k) : (-di > d ? -di : d);
    else d = p.k > 0 ? smax(d, di, p.k) : (di > d ? di : d);
  }
  return d;
}

// paint volumes ---------------------------------------------------------
// { shape, pos, rot, scl, params, col, rough, only:[groups], except:[groups], soft }
export function compilePaint(s) {
  if (s.fn) return { fn: s.fn, only: s.only ? new Set(s.only) : null, except: s.except ? new Set(s.except) : null };
  const prim = compilePrim({ ...s, k: 0 });
  return {
    d: prim.d,
    col: s.col, rough: s.rough, sheen: s.sheen,
    only: s.only ? new Set(s.only) : null,
    except: s.except ? new Set(s.except) : null,
    soft: s.soft || 0,
  };
}
