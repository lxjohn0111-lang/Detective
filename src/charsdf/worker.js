import { generate } from './gen.js';
self.onmessage = (e) => {
  const { id, lod, req } = e.data;
  try {
    const r = generate(id, lod);
    const tr = [r.position.buffer, r.normal.buffer, r.color.buffer, r.rough.buffer, r.skinIndex.buffer, r.skinWeight.buffer, r.index.buffer];
    self.postMessage({ req, ok: true, data: r }, tr);
  } catch (err) {
    self.postMessage({ req, ok: false, err: String(err && err.stack || err) });
  }
};
