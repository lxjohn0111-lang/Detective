// Procedural canvas textures (no external assets).
import * as THREE from 'three';

const cache = new Map();
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export function canvasTex(key, w, h, draw, opts = {}) {
  if (!opts.noCache && cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  draw(x, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = opts.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (opts.repeat !== false) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.userData.canvas = c;
  if (!opts.noCache) { t.userData.shared = true; cache.set(key, t); }
  return t;
}

export function grassTex() {
  return canvasTex('grass', 512, 512, (x, w, h) => {
    const r = rng(7);
    x.fillStyle = '#7cc95a'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) {
      const px = r() * w, py = r() * h;
      const l = 60 + r() * 25;
      x.fillStyle = `hsl(${95 + r() * 18}, ${45 + r() * 15}%, ${l * 0.75}%)`;
      x.beginPath(); x.ellipse(px, py, 2 + r() * 5, 1 + r() * 2, r() * 3, 0, Math.PI * 2); x.fill();
    }
    // little triangular blades like AC ground
    for (let i = 0; i < 500; i++) {
      const px = r() * w, py = r() * h;
      x.fillStyle = r() > 0.5 ? '#9edc76' : '#5fae45';
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + 4, py - 9); x.lineTo(px + 7, py); x.fill();
    }
  });
}
export function sandTex() {
  return canvasTex('sand', 512, 512, (x, w, h) => {
    const r = rng(3);
    x.fillStyle = '#f4dfa8'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 6000; i++) { x.fillStyle = `rgba(${170 + r() * 60},${140 + r() * 50},${90 + r() * 40},${0.15 + r() * 0.2})`; x.fillRect(r() * w, r() * h, 2, 2); }
    for (let i = 0; i < 40; i++) { x.strokeStyle = 'rgba(200,170,110,0.25)'; x.lineWidth = 3; x.beginPath(); const y0 = r() * h; x.moveTo(0, y0); for (let k = 0; k <= 8; k++) x.lineTo(k * w / 8, y0 + Math.sin(k + i) * 8); x.stroke(); }
  });
}
export function woodTex(base = '#b07a4a', key = 'wood', plankH = 64) {
  return canvasTex(key + base, 512, 512, (x, w, h) => {
    const r = rng(11);
    const col = new THREE.Color(base);
    for (let y = 0; y < h; y += plankH) {
      const f = 0.88 + r() * 0.2;
      x.fillStyle = `rgb(${col.r * 255 * f},${col.g * 255 * f},${col.b * 255 * f})`;
      x.fillRect(0, y, w, plankH);
      for (let i = 0; i < 14; i++) {
        x.strokeStyle = `rgba(60,30,10,${0.06 + r() * 0.08})`; x.lineWidth = 1 + r() * 2;
        x.beginPath(); const yy = y + r() * plankH; x.moveTo(0, yy);
        for (let k = 0; k <= 16; k++) x.lineTo(k * w / 16, yy + Math.sin(k * 0.8 + i) * 2);
        x.stroke();
      }
      x.fillStyle = 'rgba(40,20,5,0.45)'; x.fillRect(0, y, w, 3);
      const off = r() * w;
      x.fillRect(off, y, 3, plankH);
    }
  });
}
export function tileTex(a = '#f6efe2', b = '#8fd0c4', key = 'tile', n = 8) {
  return canvasTex(key + a + b, 512, 512, (x, w, h) => {
    const s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      x.fillStyle = (i + j) % 2 ? a : b; x.fillRect(i * s, j * s, s, s);
    }
    x.strokeStyle = 'rgba(0,0,0,0.12)'; x.lineWidth = 3;
    for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, h); x.stroke(); x.beginPath(); x.moveTo(0, i * s); x.lineTo(w, i * s); x.stroke(); }
  });
}
export function wallpaperTex(a = '#f7e3c6', b = '#efcfa6', style = 'stripes', key = 'wp') {
  return canvasTex(key + a + b + style, 512, 512, (x, w, h) => {
    x.fillStyle = a; x.fillRect(0, 0, w, h);
    x.fillStyle = b;
    if (style === 'stripes') { for (let i = 0; i < 8; i++) x.fillRect(i * 64, 0, 28, h); }
    else if (style === 'dots') { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.beginPath(); x.arc(i * 64 + (j % 2) * 32 + 16, j * 64 + 16, 9, 0, Math.PI * 2); x.fill(); } }
    else if (style === 'diamond') { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const cx = i * 64 + 32, cy = j * 64 + 32; x.beginPath(); x.moveTo(cx, cy - 20); x.lineTo(cx + 14, cy); x.lineTo(cx, cy + 20); x.lineTo(cx - 14, cy); x.fill(); } }
    else if (style === 'paws') { for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const cx = i * 85 + (j % 2) * 42 + 20, cy = j * 85 + 30; pawShape(x, cx, cy, 14); } }
    else if (style === 'panel') { x.fillStyle = b; x.fillRect(0, h * 0.62, w, h * 0.38); x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(0, h * 0.62, w, 8); for (let i = 0; i < 4; i++) { x.strokeStyle = 'rgba(0,0,0,0.15)'; x.lineWidth = 4; x.strokeRect(i * 128 + 14, h * 0.66, 100, h * 0.3); } }
    // subtle paper grain
    const r = rng(5);
    for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(0,0,0,${r() * 0.03})`; x.fillRect(r() * w, r() * h, 2, 2); }
  });
}
function pawShape(x, cx, cy, s) {
  x.beginPath(); x.ellipse(cx, cy + s * 0.5, s * 0.75, s * 0.6, 0, 0, Math.PI * 2); x.fill();
  for (let k = 0; k < 4; k++) { const a = -Math.PI * 0.85 + k * Math.PI * 0.233; x.beginPath(); x.ellipse(cx + Math.cos(a) * s * 1.05, cy + Math.sin(a) * s * 0.9, s * 0.28, s * 0.36, a + Math.PI / 2, 0, Math.PI * 2); x.fill(); }
}
export function carpetTex(base = '#2f7a55', key = 'carpet') {
  return canvasTex(key + base, 256, 256, (x, w, h) => {
    const r = rng(9);
    x.fillStyle = base; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},0.04)`; x.fillRect(r() * w, r() * h, 2, 2); }
    x.strokeStyle = 'rgba(255,220,140,0.35)'; x.lineWidth = 6; x.strokeRect(10, 10, w - 20, h - 20);
  });
}
export function brickTex(key = 'brick', base = '#c8664a') {
  return canvasTex(key + base, 512, 512, (x, w, h) => {
    const r = rng(2);
    x.fillStyle = '#e8dccb'; x.fillRect(0, 0, w, h);
    const bh = 32, bw = 96;
    for (let row = 0; row < h / bh; row++) for (let i = -1; i < w / bw + 1; i++) {
      const off = (row % 2) * bw / 2;
      const c = new THREE.Color(base).offsetHSL(0, 0, (r() - 0.5) * 0.08);
      x.fillStyle = '#' + c.getHexString();
      x.fillRect(i * bw + off + 3, row * bh + 3, bw - 6, bh - 6);
    }
  });
}
export function paperTex(kind, lines = [], key, noCache = false) {
  return canvasTex('paper' + (key || kind + lines.join('|')), 256, 320, (x, w, h) => {
    x.fillStyle = kind === 'receipt' ? '#fbfbf5' : kind === 'photo' ? '#f4f4f4' : '#f8f1dc'; x.fillRect(0, 0, w, h);
    if (kind === 'letter') { x.strokeStyle = '#c9d8ee'; for (let y = 40; y < h; y += 22) { x.beginPath(); x.moveTo(10, y); x.lineTo(w - 10, y); x.stroke(); } }
    if (kind === 'photo') { x.fillStyle = '#3a4a5a'; x.fillRect(16, 16, w - 32, h - 90); x.fillStyle = '#6a7a8a'; x.beginPath(); x.ellipse(w / 2, h / 2 - 30, 45, 70, 0, 0, Math.PI * 2); x.fill(); }
    x.fillStyle = '#2a2430'; x.font = (kind === 'receipt' ? '18px monospace' : 'bold 20px Georgia');
    lines.forEach((l, i) => x.fillText(l, 18, (kind === 'photo' ? h - 60 : 40) + i * 24, w - 30));
  }, { repeat: false, noCache });
}

// fingerprint whorl (alpha mask, white)
export function fingerprintTex(seed = 1, kind = 'finger') {
  return canvasTex('fp' + seed + kind, 256, 256, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    const r = rng(seed * 77 + 3);
    x.strokeStyle = 'rgba(255,255,255,0.95)';
    x.lineWidth = 4;
    if (kind === 'paw') {
      x.fillStyle = 'rgba(255,255,255,0.9)';
      pawShape(x, w / 2, h / 2 + 4, 60);
      x.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 16; i++) { x.beginPath(); x.arc(w / 2 + (r() - 0.5) * 150, h / 2 + (r() - 0.5) * 150, 2 + r() * 3, 0, Math.PI * 2); x.fill(); }
      x.globalCompositeOperation = 'source-over';
      return;
    }
    const cx = w / 2 + (r() - 0.5) * 20, cy = h / 2 + (r() - 0.5) * 20;
    for (let i = 1; i < 20; i++) {
      const rx = i * 5.6, ry = i * 7.2;
      x.beginPath();
      const start = r() * 0.6, gap = 0.2 + r() * 0.4;
      x.ellipse(cx, cy, rx, ry, (r() - 0.5) * 0.3, start, Math.PI * 2 - gap);
      x.stroke();
    }
    // fade edge
    const g = x.createRadialGradient(w / 2, h / 2, 60, w / 2, h / 2, 125);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
    x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over';
  }, { repeat: false });
}
// footprint shapes per print type
export function footprintTex(kind) {
  return canvasTex('foot' + kind, 128, 256, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,0.95)';
    if (kind === 'boot' || kind === 'sneaker' || kind === 'loafer') {
      x.beginPath(); x.ellipse(w / 2, h * 0.32, w * 0.36, h * 0.27, 0, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.ellipse(w / 2, h * 0.78, w * 0.28, h * 0.17, 0, 0, Math.PI * 2); x.fill();
      x.globalCompositeOperation = 'destination-out';
      if (kind === 'boot') for (let i = 0; i < 9; i++) x.fillRect(w * 0.18, h * 0.12 + i * 14, w * 0.64, 6);
      if (kind === 'sneaker') for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(w * 0.25 + j * 20, h * 0.15 + i * 15, 4, 0, Math.PI * 2); x.fill(); }
      x.globalCompositeOperation = 'source-over';
    } else if (kind === 'hoof') {
      x.beginPath(); x.arc(w / 2, h / 2, w * 0.38, Math.PI * 0.15, Math.PI * 1.85); x.lineTo(w / 2, h / 2); x.fill();
      x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(w / 2, h / 2, w * 0.22, 0, Math.PI * 2); x.fill(); x.globalCompositeOperation = 'source-over';
    } else if (kind === 'webbed' || kind === 'flipper') {
      x.beginPath(); x.moveTo(w / 2, h * 0.85); x.lineTo(w * 0.08, h * 0.2); x.quadraticCurveTo(w / 2, h * 0.32, w * 0.92, h * 0.2); x.closePath(); x.fill();
    } else if (kind === 'talon') {
      x.lineWidth = 10; x.strokeStyle = 'rgba(255,255,255,0.95)'; x.lineCap = 'round';
      for (const a of [-0.5, 0, 0.5]) { x.beginPath(); x.moveTo(w / 2, h * 0.7); x.lineTo(w / 2 + Math.sin(a) * h * 0.45, h * 0.7 - Math.cos(a) * h * 0.45); x.stroke(); }
      x.beginPath(); x.moveTo(w / 2, h * 0.7); x.lineTo(w / 2, h * 0.95); x.stroke();
    } else { // paw / big paw
      pawShape(x, w / 2, h * 0.55, kind === 'big paw' ? 30 : 24);
    }
  }, { repeat: false });
}
export function gooTex(seed = 1) {
  return canvasTex('goo' + seed, 256, 256, (x, w, h) => {
    const r = rng(seed * 13 + 1);
    x.clearRect(0, 0, w, h);
    x.fillStyle = '#2f7bff';
    x.beginPath(); x.ellipse(w / 2, h / 2, 70, 55, r(), 0, Math.PI * 2); x.fill();
    for (let i = 0; i < 9; i++) { const a = r() * Math.PI * 2, d = 60 + r() * 50; x.beginPath(); x.arc(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d * 0.8, 6 + r() * 14, 0, Math.PI * 2); x.fill(); }
    x.fillStyle = 'rgba(180,220,255,0.7)'; x.beginPath(); x.ellipse(w / 2 - 22, h / 2 - 18, 18, 9, -0.5, 0, Math.PI * 2); x.fill();
  }, { repeat: false });
}
export function chalkTex() {
  return canvasTex('chalk', 512, 512, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    x.strokeStyle = 'rgba(255,255,255,0.92)'; x.lineWidth = 9; x.lineJoin = 'round';
    x.beginPath();
    // jelly-bean critter silhouette lying down (head at top)
    const pts = [[256, 40], [330, 60], [360, 120], [340, 180], [400, 230], [440, 260], [420, 290], [360, 270], [350, 330], [370, 430], [330, 470], [300, 420], [256, 400], [212, 420], [182, 470], [142, 430], [162, 330], [152, 270], [92, 290], [72, 260], [112, 230], [172, 180], [152, 120], [182, 60]];
    x.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i <= pts.length; i++) { const p = pts[i % pts.length], q = pts[(i - 1) % pts.length]; x.quadraticCurveTo(q[0], q[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
    x.closePath(); x.stroke();
  }, { repeat: false });
}
export function cloudTex() {
  return canvasTex('cloud', 256, 128, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    const blobs = [[70, 80, 40], [120, 60, 52], [175, 78, 42], [100, 92, 36], [150, 95, 38], [205, 92, 28], [45, 96, 26]];
    for (const [cx, cy, r] of blobs) { const g = x.createRadialGradient(cx, cy - r * 0.3, r * 0.2, cx, cy, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.85, '#f4f9ff'); g.addColorStop(1, 'rgba(235,245,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); }
    x.fillStyle = 'rgba(200,220,240,0.35)'; x.fillRect(30, 104, 200, 6);
  }, { repeat: false });
}
export function signTex(text, opts = {}) {
  const key = 'sign' + text + JSON.stringify(opts);
  return canvasTex(key, opts.w || 512, opts.h || 128, (x, w, h) => {
    x.fillStyle = opts.bg || '#3a2a1c'; x.fillRect(0, 0, w, h);
    if (opts.border !== false) { x.strokeStyle = opts.border || '#e8c048'; x.lineWidth = 8; x.strokeRect(6, 6, w - 12, h - 12); }
    x.fillStyle = opts.fg || '#f6e7b8';
    x.font = `${opts.weight || 'bold'} ${opts.size || 64}px ${opts.font || 'Georgia, serif'}`;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(text, w / 2, h / 2 + 4, w - 30);
  }, { repeat: false });
}
export function paintingTex(seed) {
  return canvasTex('paint' + seed, 256, 256, (x, w, h) => {
    const r = rng(seed * 31 + 7);
    const hue = r() * 360;
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `hsl(${hue},60%,75%)`); g.addColorStop(1, `hsl(${(hue + 40) % 360},55%,55%)`);
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    const kind = Math.floor(r() * 3);
    if (kind === 0) { // landscape
      x.fillStyle = `hsl(${(hue + 120) % 360},45%,45%)`; x.beginPath(); x.moveTo(0, h); x.lineTo(0, h * 0.6); x.quadraticCurveTo(w * 0.3, h * 0.35, w * 0.6, h * 0.62); x.quadraticCurveTo(w * 0.8, h * 0.5, w, h * 0.58); x.lineTo(w, h); x.fill();
      x.fillStyle = '#fff6c0'; x.beginPath(); x.arc(w * 0.75, h * 0.25, 22, 0, Math.PI * 2); x.fill();
    } else if (kind === 1) { // portrait blob
      x.fillStyle = `hsl(${(hue + 180) % 360},50%,60%)`; x.beginPath(); x.ellipse(w / 2, h * 0.9, 70, 60, 0, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.arc(w / 2, h * 0.45, 55, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#222'; x.beginPath(); x.arc(w / 2 - 18, h * 0.43, 6, 0, Math.PI * 2); x.arc(w / 2 + 18, h * 0.43, 6, 0, Math.PI * 2); x.fill();
    } else { // abstract
      for (let i = 0; i < 7; i++) { x.fillStyle = `hsla(${r() * 360},70%,60%,0.85)`; x.beginPath(); x.arc(r() * w, r() * h, 20 + r() * 50, 0, Math.PI * 2); x.fill(); }
    }
  }, { repeat: false });
}
export function bookSpinesTex() {
  return canvasTex('books', 512, 128, (x, w, h) => {
    const r = rng(42);
    x.fillStyle = '#3a2416'; x.fillRect(0, 0, w, h);
    let px = 4;
    while (px < w - 10) {
      const bw = 14 + r() * 22, bh = h * (0.7 + r() * 0.28);
      x.fillStyle = `hsl(${r() * 360},${40 + r() * 30}%,${30 + r() * 30}%)`;
      x.fillRect(px, h - bh, bw, bh);
      x.fillStyle = 'rgba(255,230,150,0.6)'; x.fillRect(px + 2, h - bh + 10, bw - 4, 3); x.fillRect(px + 2, h - 16, bw - 4, 3);
      px += bw + 2;
    }
  }, { repeat: true });
}
export function skyTexture() {
  return canvasTex('sky', 16, 256, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#5fb3f0'); g.addColorStop(0.45, '#8fd0f6'); g.addColorStop(0.62, '#d9f1ff'); g.addColorStop(1, '#e9f7ff');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  }, { repeat: false });
}
export function waterTex() {
  return canvasTex('water', 256, 256, (x, w, h) => {
    x.fillStyle = '#4fc3e8'; x.fillRect(0, 0, w, h);
    const r = rng(4);
    for (let i = 0; i < 60; i++) { x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 2; x.beginPath(); const px = r() * w, py = r() * h; x.moveTo(px, py); x.quadraticCurveTo(px + 10, py - 5, px + 20, py); x.stroke(); }
  });
}
export function emblemTex() {
  return canvasTex('emblem', 256, 256, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    x.fillStyle = '#e8c048'; x.beginPath(); x.arc(w / 2, h / 2, 118, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#7a1f2b'; x.beginPath(); x.arc(w / 2, h / 2, 104, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#f6e7b8'; pawShape(x, w / 2, h / 2 + 4, 40);
    x.fillStyle = '#f6e7b8'; x.font = 'bold 22px Georgia'; x.textAlign = 'center'; x.fillText('CROOKED COVE', w / 2, 52); x.fillText('JUSTICE', w / 2, 222);
  }, { repeat: false });
}
