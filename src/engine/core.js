// Renderer, camera, main loop, mode switching and small helpers.
import * as THREE from 'three';

export const E = {
  renderer: null, camera: null, scene: null, mode: null,
  time: 0, dt: 0, w: 1, h: 1, paused: false, quality: 'high',
  shake: 0, shakeT: 0, listeners: new Set(), fovBase: 70, maxDt: 0.05,
};

export function initEngine(parent) {
  const r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.05;
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.domElement.id = 'game-canvas';
  parent.appendChild(r.domElement);
  E.renderer = r;
  E.camera = new THREE.PerspectiveCamera(E.fovBase, 1, 0.03, 900);
  window.addEventListener('resize', resize);
  resize();
  const clock = new THREE.Clock();
  const loop = () => {
    requestAnimationFrame(loop);
    let dt = Math.min(clock.getDelta(), E.maxDt);
    if (E.paused) dt = 0;
    E.dt = dt;
    E.time += dt;
    try {
      if (E.mode && E.mode.update) E.mode.update(dt);
      for (const fn of E.listeners) fn(dt);
    } catch (e) { console.error(e); }
    // camera shake
    if (E.shake > 0 && E.scene) {
      E.shakeT += dt;
      E.shake = Math.max(0, E.shake - dt * 2.2);
      const s = E.shake * E.shake * 0.06;
      E.camera.position.x += Math.sin(E.shakeT * 61) * s;
      E.camera.position.y += Math.sin(E.shakeT * 53 + 1) * s;
      E.camera.updateMatrixWorld();
    }
    if (E.scene) r.render(E.scene, E.camera);
  };
  requestAnimationFrame(loop);
}

export function setQuality(q) {
  E.quality = q;
  const pr = Math.min(window.devicePixelRatio || 1, q === 'low' ? 1 : q === 'medium' ? 1.5 : 2);
  E.renderer.setPixelRatio(pr);
  E.renderer.shadowMap.enabled = q !== 'low';
  resize();
}

export function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  E.w = w; E.h = h;
  E.renderer.setSize(w, h);
  E.camera.aspect = w / h;
  // keep horizontal FOV reasonable on tall (mobile portrait) screens
  E.camera.fov = w / h < 1 ? Math.min(95, E.fovBase * 1.25) : E.fovBase;
  E.camera.updateProjectionMatrix();
  if (E.mode && E.mode.resize) E.mode.resize(w, h);
}

export async function setMode(mode, arg) {
  if (E.mode && E.mode.exit) await E.mode.exit();
  E.mode = mode;
  if (mode.enter) await mode.enter(arg);
}

export function setScene(scene) {
  E.scene = scene;
  if (E.camera.parent !== scene) scene.add(E.camera);
}

export function shake(a = 1) { E.shake = Math.max(E.shake, a); }

// dispose a whole scene graph (geometries/materials that are not shared caches)
// (shared/cached resources are flagged with userData.shared and kept)
export function disposeTree(obj) {
  if (!obj) return;
  const mats = new Set(), geos = new Set();
  obj.traverse((o) => {
    if (o.geometry && !o.geometry.userData.shared) geos.add(o.geometry);
    if (o.material) for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (!m.userData.shared) mats.add(m);
  });
  for (const g of geos) g.dispose();
  for (const m of mats) {
    for (const k of ['map', 'normalMap', 'roughnessMap', 'emissiveMap', 'alphaMap']) { const t = m[k]; if (t && t.isTexture && !t.userData.shared) t.dispose(); }
    if (m.uniforms && m.uniforms.map && m.uniforms.map.value && !m.uniforms.map.value.userData.shared) m.uniforms.map.value.dispose();
    m.dispose();
  }
}

// render an object to an offscreen image (portraits / evidence thumbnails)
const rtCache = {};
export function snapshot(scene, cam, w = 256, h = 256) {
  const key = w + 'x' + h;
  const rt = rtCache[key] || (rtCache[key] = new THREE.WebGLRenderTarget(w, h, { samples: 4, colorSpace: THREE.SRGBColorSpace }));
  const r = E.renderer;
  const prevRT = r.getRenderTarget();
  const prevCol = r.getClearColor(new THREE.Color()), prevA = r.getClearAlpha();
  r.setRenderTarget(rt);
  r.setClearColor(0x000000, 0);
  r.clear();
  r.render(scene, cam);
  const buf = new Uint8Array(w * h * 4);
  r.readRenderTargetPixels(rt, 0, 0, w, h, buf);
  r.setRenderTarget(prevRT);
  r.setClearColor(prevCol, prevA);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  const img = x.createImageData(w, h);
  // flip Y
  for (let y = 0; y < h; y++) img.data.set(buf.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  x.putImageData(img, 0, 0);
  return c;
}

export function lerp(a, b, t) { return a + (b - a) * t; }
export function damp(a, b, k, dt) { return a + (b - a) * (1 - Math.exp(-k * dt)); }
export function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }
// wait respecting pause
export function gameWait(sec) {
  return new Promise((res) => {
    let t = 0;
    const fn = (dt) => { t += dt; if (t >= sec) { E.listeners.delete(fn); res(); } };
    E.listeners.add(fn);
  });
}
export function tween(dur, fn, ease = (t) => t * t * (3 - 2 * t)) {
  return new Promise((res) => {
    let t = 0;
    const step = (dt) => {
      t += dt;
      const k = Math.min(1, t / dur);
      fn(ease(k), k);
      if (k >= 1) { E.listeners.delete(step); res(); }
    };
    E.listeners.add(step);
    fn(0, 0);
  });
}
