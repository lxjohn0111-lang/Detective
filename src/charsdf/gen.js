// Runs a character definition through the SDF pipeline and returns plain
// typed-array mesh data (transferable from a worker).
import { compilePrim, compilePaint, evalField } from './sdf.js';
import { meshSDF } from './mesher.js';
import { Builder } from './builder.js';
import { ROSTER } from './species.js';

export function generate(id, lod = 0) {
  const def = ROSTER.find((r) => r.id === id);
  if (!def) throw new Error('no character ' + id);
  const B = new Builder();
  def.build(B, def);
  const prims = B.prims.map(compilePrim);
  const paints = B.paints.map(compilePaint);
  const boneIndex = {};
  B.bones.forEach((b, i) => (boneIndex[b[0]] = i));
  const cell = lod === 0 ? 0.0175 : lod === 1 ? 0.026 : 0.04;
  const t0 = Date.now();
  const m = meshSDF(prims, paints, { cell, boneIndex, skinSigma: 0.028 });
  // anchors: march from outside towards origin along dir to find the outermost surface
  const anchors = {};
  const all = prims.map((_, i) => i);
  const F = (x, y, z) => evalField(prims, all, x, y, z);
  for (const a of B.anchors) {
    const o = a.origin, d = a.dir;
    let t = a.far || 0.9;
    let p = [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t];
    for (let i = 0; i < 80; i++) {
      const dist = F(p[0], p[1], p[2]);
      if (Math.abs(dist) < 0.0008) break;
      t -= dist * 0.8;
      if (t < 0) { t = 0; break; }
      p = [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t];
    }
    const e = 0.004;
    let n = [F(p[0] + e, p[1], p[2]) - F(p[0] - e, p[1], p[2]), F(p[0], p[1] + e, p[2]) - F(p[0], p[1] - e, p[2]), F(p[0], p[1], p[2] + e) - F(p[0], p[1], p[2] - e)];
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    n = [n[0] / l, n[1] / l, n[2] / l];
    anchors[a.name] = { p, n, dir: d, ...(a.data || {}) };
  }
  return {
    id, lod,
    position: m.position, normal: m.normal, color: m.color, rough: m.rough,
    skinIndex: m.skinIndex, skinWeight: m.skinWeight, index: m.index,
    bones: B.bones, anchors, meta: B.meta, stats: { ...m.stats, ms: Date.now() - t0 },
  };
}
