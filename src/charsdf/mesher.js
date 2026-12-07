// Naive Surface Nets mesher for the character SDF, with surface projection,
// analytic-ish gradient normals, per-vertex colour/roughness painting and
// smooth skin weights so a single mesh can be animated with bones.
import { evalField, OP_SUB } from './sdf.js';

const BLOCK = 8;

export function meshSDF(prims, paints, opts) {
  const h = opts.cell || 0.022;
  // ----- bounds from union prims -----
  let mnx = 1e9, mny = 1e9, mnz = 1e9, mxx = -1e9, mxy = -1e9, mxz = -1e9;
  for (const p of prims) {
    if (p.op === OP_SUB) continue;
    const [cx, cy, cz, r] = p.bs;
    mnx = Math.min(mnx, cx - r); mny = Math.min(mny, cy - r); mnz = Math.min(mnz, cz - r);
    mxx = Math.max(mxx, cx + r); mxy = Math.max(mxy, cy + r); mxz = Math.max(mxz, cz + r);
  }
  mnx -= 2 * h; mny -= 2 * h; mnz -= 2 * h; mxx += 2 * h; mxy += 2 * h; mxz += 2 * h;
  const nx = Math.ceil((mxx - mnx) / h) + 1, ny = Math.ceil((mxy - mny) / h) + 1, nz = Math.ceil((mxz - mnz) / h) + 1;
  const field = new Float32Array(nx * ny * nz);
  const idx = (i, j, k) => i + nx * (j + ny * k);

  // ----- block culling lists -----
  const bnx = Math.ceil(nx / BLOCK), bny = Math.ceil(ny / BLOCK), bnz = Math.ceil(nz / BLOCK);
  const blockLists = new Array(bnx * bny * bnz);
  const band = 3 * h + 0.02;
  const halfDiag = Math.sqrt(3) * (BLOCK + 2) * h * 0.5;
  for (let bk = 0; bk < bnz; bk++) for (let bj = 0; bj < bny; bj++) for (let bi = 0; bi < bnx; bi++) {
    const cx = mnx + (bi * BLOCK + BLOCK / 2) * h, cy = mny + (bj * BLOCK + BLOCK / 2) * h, cz = mnz + (bk * BLOCK + BLOCK / 2) * h;
    const list = [];
    for (let p = 0; p < prims.length; p++) {
      const s = prims[p].bs;
      const dx = cx - s[0], dy = cy - s[1], dz = cz - s[2];
      const lb = Math.sqrt(dx * dx + dy * dy + dz * dz) - s[3] - halfDiag;
      if (lb < band) list.push(p);
    }
    // a block whose list has only subtractive prims is empty
    let hasUnion = false;
    for (const p of list) if (prims[p].op !== OP_SUB) { hasUnion = true; break; }
    blockLists[bi + bnx * (bj + bny * bk)] = hasUnion ? list : null;
  }
  const listAt = (x, y, z) => {
    let bi = Math.floor((x - mnx) / h / BLOCK), bj = Math.floor((y - mny) / h / BLOCK), bk = Math.floor((z - mnz) / h / BLOCK);
    bi = Math.max(0, Math.min(bnx - 1, bi)); bj = Math.max(0, Math.min(bny - 1, bj)); bk = Math.max(0, Math.min(bnz - 1, bk));
    return blockLists[bi + bnx * (bj + bny * bk)];
  };

  // ----- fill field -----
  for (let k = 0; k < nz; k++) {
    const z = mnz + k * h, bk = Math.floor(k / BLOCK);
    for (let j = 0; j < ny; j++) {
      const y = mny + j * h, bj = Math.floor(j / BLOCK);
      for (let i = 0; i < nx; i++) {
        const list = blockLists[Math.floor(i / BLOCK) + bnx * (bj + bny * bk)];
        field[idx(i, j, k)] = list ? evalField(prims, list, mnx + i * h, y, z) : band;
      }
    }
  }

  const F = (x, y, z) => { const l = listAt(x, y, z); return l ? evalField(prims, l, x, y, z) : band; };

  // ----- vertices (one per sign-changing cell) -----
  const cnx = nx - 1, cny = ny - 1, cnz = nz - 1;
  const cellVert = new Int32Array(cnx * cny * cnz).fill(-1);
  const pos = [];
  const cornerOff = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const cv = new Float32Array(8);
  for (let k = 0; k < cnz; k++) for (let j = 0; j < cny; j++) for (let i = 0; i < cnx; i++) {
    let mask = 0;
    for (let c = 0; c < 8; c++) {
      const o = cornerOff[c];
      const v = field[idx(i + o[0], j + o[1], k + o[2])];
      cv[c] = v;
      if (v < 0) mask |= 1 << c;
    }
    if (mask === 0 || mask === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of edges) {
      const va = cv[a], vb = cv[b];
      if ((va < 0) === (vb < 0)) continue;
      const t = va / (va - vb);
      const oa = cornerOff[a], ob = cornerOff[b];
      sx += oa[0] + (ob[0] - oa[0]) * t; sy += oa[1] + (ob[1] - oa[1]) * t; sz += oa[2] + (ob[2] - oa[2]) * t; n++;
    }
    cellVert[i + cnx * (j + cny * k)] = pos.length / 3;
    pos.push(mnx + (i + sx / n) * h, mny + (j + sy / n) * h, mnz + (k + sz / n) * h);
  }
  const nv = pos.length / 3;
  const P = new Float32Array(pos);
  const N = new Float32Array(nv * 3);
  const e = h * 0.35;
  // project onto the true surface + gradient normal
  for (let v = 0; v < nv; v++) {
    let x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
    let gx = 0, gy = 0, gz = 1;
    for (let it = 0; it < 2; it++) {
      const l = listAt(x, y, z); if (!l) break;
      const d = evalField(prims, l, x, y, z);
      gx = evalField(prims, l, x + e, y, z) - evalField(prims, l, x - e, y, z);
      gy = evalField(prims, l, x, y + e, z) - evalField(prims, l, x, y - e, z);
      gz = evalField(prims, l, x, y, z + e) - evalField(prims, l, x, y, z - e);
      const gl = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
      gx /= gl; gy /= gl; gz /= gl;
      if (it === 0) {
        const step = Math.max(-h * 0.7, Math.min(h * 0.7, d));
        x -= gx * step; y -= gy * step; z -= gz * step;
      }
    }
    P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z;
    N[v * 3] = gx; N[v * 3 + 1] = gy; N[v * 3 + 2] = gz;
  }

  // ----- faces -----
  const index = [];
  const cvIdx = (i, j, k) => cellVert[i + cnx * (j + cny * k)];
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    // choose shorter diagonal
    const d1 = dist2(P, a, c), d2 = dist2(P, b, d);
    if (d1 <= d2) {
      if (flip) index.push(a, c, b, a, d, c); else index.push(a, b, c, a, c, d);
    } else {
      if (flip) index.push(a, d, b, b, d, c); else index.push(a, b, d, b, c, d);
    }
  };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v0 = field[idx(i, j, k)] < 0;
    // x edge
    if (j > 0 && k > 0 && (field[idx(i + 1, j, k)] < 0) !== v0)
      quad(cvIdx(i, j - 1, k - 1), cvIdx(i, j, k - 1), cvIdx(i, j, k), cvIdx(i, j - 1, k), !v0);
    // y edge
    if (i > 0 && k > 0 && (field[idx(i, j + 1, k)] < 0) !== v0)
      quad(cvIdx(i - 1, j, k - 1), cvIdx(i - 1, j, k), cvIdx(i, j, k), cvIdx(i, j, k - 1), !v0);
    // z edge
    if (i > 0 && j > 0 && (field[idx(i, j, k + 1)] < 0) !== v0)
      quad(cvIdx(i - 1, j - 1, k), cvIdx(i, j - 1, k), cvIdx(i, j, k), cvIdx(i - 1, j, k), !v0);
  }

  // ----- colour / roughness / skin -----
  const boneIndex = opts.boneIndex; // name -> index
  const C = new Float32Array(nv * 3);
  const R = new Float32Array(nv * 2); // roughness, sheen
  const SI = new Uint16Array(nv * 4);
  const SW = new Float32Array(nv * 4);
  const tau = 0.0028;
  const skinSigma = opts.skinSigma || 0.03;
  const boneD = new Float32Array(Object.keys(boneIndex).length);
  for (let v = 0; v < nv; v++) {
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
    const nxv = N[v * 3], nyv = N[v * 3 + 1], nzv = N[v * 3 + 2];
    const l = listAt(x, y, z) || [];
    // owner prim: smallest |d| (+bias)
    let best = -1, bestD = 1e9;
    boneD.fill(1e3);
    const ds = [];
    for (const pi of l) {
      const p = prims[pi];
      const d = p.d(x, y, z);
      ds.push(d);
      if (p.noColor) continue;
      const m = Math.abs(d) + p.bias;
      if (m < bestD) { bestD = m; best = pi; }
      if (p.op !== OP_SUB) {
        const bi = boneIndex[p.bone];
        const dd = Math.max(d, -0.03);
        if (dd < boneD[bi]) boneD[bi] = dd;
      }
    }
    // soft colour blend among candidates near the owner to avoid jaggies
    let cr = 0, cg = 0, cb = 0, ro = 0, sh = 0, wsum = 0;
    let group = 'body';
    for (let q = 0; q < l.length; q++) {
      const p = prims[l[q]];
      if (p.noColor) continue;
      const m = Math.abs(ds[q]) + p.bias;
      const w = Math.exp(-(m - bestD) / tau);
      if (w < 0.01) continue;
      let col = p.col, rough = p.rough, sheen = p.sheen;
      if (p.paint) {
        const lp = p.toLocal(x, y, z);
        const r = p.paint(lp[0], lp[1], lp[2], x, y, z, nxv, nyv, nzv);
        if (r) {
          const a = r.a == null ? 1 : r.a;
          if (r.col) col = a >= 1 ? r.col : [col[0] + (r.col[0] - col[0]) * a, col[1] + (r.col[1] - col[1]) * a, col[2] + (r.col[2] - col[2]) * a];
          if (r.rough != null) rough += (r.rough - rough) * a;
          if (r.sheen != null) sheen += (r.sheen - sheen) * a;
        }
      }
      cr += col[0] * w; cg += col[1] * w; cb += col[2] * w; ro += rough * w; sh += sheen * w; wsum += w;
    }
    if (best >= 0) group = prims[best].group;
    if (wsum > 0) { cr /= wsum; cg /= wsum; cb /= wsum; ro /= wsum; sh /= wsum; } else { cr = 1; cg = 0; cb = 1; ro = 0.8; sh = 0.5; }
    // paint volumes (applied in order, anti-aliased over one cell)
    for (const pt of paints) {
      if (pt.only && !pt.only.has(group)) continue;
      if (pt.except && pt.except.has(group)) continue;
      if (pt.fn) {
        const r = pt.fn(x, y, z, nxv, nyv, nzv, group);
        if (r) {
          const a = r.a == null ? 1 : r.a;
          cr += (r.col[0] - cr) * a; cg += (r.col[1] - cg) * a; cb += (r.col[2] - cb) * a;
          if (r.rough != null) ro += (r.rough - ro) * a;
          if (r.sheen != null) sh += (r.sheen - sh) * a;
        }
        continue;
      }
      const d = pt.d(x, y, z);
      const soft = Math.max(pt.soft, h * 0.6);
      const a = Math.min(1, Math.max(0, 0.5 - d / soft));
      if (a <= 0) continue;
      cr += (pt.col[0] - cr) * a; cg += (pt.col[1] - cg) * a; cb += (pt.col[2] - cb) * a;
      if (pt.rough != null) ro += (pt.rough - ro) * a;
      if (pt.sheen != null) sh += (pt.sheen - sh) * a;
    }
    C[v * 3] = cr; C[v * 3 + 1] = cg; C[v * 3 + 2] = cb;
    R[v * 2] = ro; R[v * 2 + 1] = sh;
    // skin weights: softmax over bone distances
    let dmin = 1e3;
    for (let b = 0; b < boneD.length; b++) if (boneD[b] < dmin) dmin = boneD[b];
    const cand = [];
    for (let b = 0; b < boneD.length; b++) {
      if (boneD[b] >= 1e3) continue;
      const w = Math.exp(-(boneD[b] - dmin) / skinSigma);
      if (w > 0.02) cand.push([b, w]);
    }
    cand.sort((a, b) => b[1] - a[1]);
    let ws = 0;
    for (let c = 0; c < 4 && c < cand.length; c++) ws += cand[c][1];
    for (let c = 0; c < 4; c++) {
      if (c < cand.length && ws > 0) { SI[v * 4 + c] = cand[c][0]; SW[v * 4 + c] = cand[c][1] / ws; }
      else { SI[v * 4 + c] = 0; SW[v * 4 + c] = 0; }
    }
    if (cand.length === 0) { SI[v * 4] = boneIndex.spine || 0; SW[v * 4] = 1; }
  }

  return {
    position: P, normal: N, color: C, rough: R, skinIndex: SI, skinWeight: SW,
    index: nv > 65535 ? new Uint32Array(index) : new Uint16Array(index),
    F, stats: { nx, ny, nz, verts: nv, tris: index.length / 3 },
  };
}

function dist2(P, a, b) {
  const dx = P[a * 3] - P[b * 3], dy = P[a * 3 + 1] - P[b * 3 + 1], dz = P[a * 3 + 2] - P[b * 3 + 2];
  return dx * dx + dy * dy + dz * dz;
}
