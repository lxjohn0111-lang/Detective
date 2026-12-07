// Offscreen-rendered mugshots, evidence thumbnails and lab record cards.
import * as THREE from 'three';
import { snapshot, disposeTree } from '../engine/core.js';
import { makeRig } from '../charsdf/client.js';
import * as T from '../world/textures.js';
import * as P from '../world/props.js';
import { itemMesh, traceMesh, colorOf, colorsOf } from '../world/items.js';
import { byId, first } from '../game/casegen.js';
import { hashStr } from '../game/rng.js';

const pscene = new THREE.Scene();
pscene.add(new THREE.HemisphereLight('#ffffff', '#8a7a6a', 1.5));
const key = new THREE.DirectionalLight('#fff4e0', 2.6); key.position.set(1.5, 2.5, 3); pscene.add(key);
const rim = new THREE.DirectionalLight('#bfe6ff', 1.4); rim.position.set(-2, 1.5, -2); pscene.add(rim);
const pcam = new THREE.PerspectiveCamera(24, 1, 0.1, 30);

const cache = new Map();
export function cachedPortrait(id) { return cache.get(id + 'mug') || cache.get(id + 'plain') || null; }

function mugBg(w, h, plain) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  if (plain) {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a3a52'); g.addColorStop(1, '#141b28');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    return { c, x };
  }
  x.fillStyle = '#cfd8e0'; x.fillRect(0, 0, w, h);
  x.strokeStyle = 'rgba(40,50,70,0.35)'; x.lineWidth = 1.5;
  x.fillStyle = 'rgba(40,50,70,0.55)'; x.font = 'bold 11px monospace';
  for (let i = 0; i < 10; i++) { const y = h - i * h / 9; x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); x.fillText(String(i * 10 + 90), 4, y - 3); }
  return { c, x };
}

export async function portrait(id, opts = {}) {
  const ck = id + (opts.plain ? 'plain' : 'mug') + (opts.expr || '');
  if (cache.has(ck)) return cache.get(ck);
  const rig = await makeRig(id, opts.lod ?? 1);
  if (opts.expr) rig.setExpression(opts.expr);
  pscene.add(rig.root);
  const top = rig.anchor('top').p[1];
  const cy = Math.min(1.05, top - 0.28);
  pcam.position.set(0.25, cy + 0.08, 2.7);
  pcam.lookAt(0, cy - 0.02, 0);
  rig.lookTarget = pcam.position.clone();
  for (let i = 0; i < 6; i++) rig.update(0.05);
  rig.root.updateMatrixWorld(true);
  const W = opts.w || 256, H = opts.h || 256;
  pcam.aspect = W / H; pcam.updateProjectionMatrix();
  const shot = snapshot(pscene, pcam, W, H);
  pscene.remove(rig.root);
  disposeTree(rig.root);
  const { c, x } = mugBg(W, H, opts.plain);
  x.drawImage(shot, 0, 0);
  if (!opts.plain) {
    x.fillStyle = '#1c2230'; x.fillRect(W * 0.15, H - 34, W * 0.7, 26);
    x.fillStyle = '#f2f2f2'; x.font = 'bold 15px monospace'; x.textAlign = 'center';
    x.fillText(byId(id).name.toUpperCase().slice(0, 22), W / 2, H - 16);
  }
  const url = c.toDataURL('image/png');
  cache.set(ck, url);
  return url;
}

// ---------------------------------------------------------------- 3D item thumbnails
const tscene = new THREE.Scene();
tscene.add(new THREE.HemisphereLight('#ffffff', '#5a6a8a', 1.6));
const tkey = new THREE.DirectionalLight('#ffffff', 2.4); tkey.position.set(1, 3, 2); tscene.add(tkey);
const tcam = new THREE.PerspectiveCamera(30, 1, 0.01, 50);
function thumb3D(obj, bg = 'dark') {
  tscene.add(obj);
  const b = new THREE.Box3().setFromObject(obj);
  const c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
  const r = Math.max(s.x, s.y, s.z) * 0.62 + 0.001;
  const d = r / Math.tan(THREE.MathUtils.degToRad(15));
  tcam.position.set(c.x + d * 0.35, c.y + d * 0.75, c.z + d * 0.6);
  tcam.lookAt(c);
  const shot = snapshot(tscene, tcam, 192, 192);
  tscene.remove(obj);
  disposeTree(obj);
  const cv = document.createElement('canvas'); cv.width = 192; cv.height = 192;
  const x = cv.getContext('2d');
  const g = x.createRadialGradient(96, 96, 10, 96, 96, 130); g.addColorStop(0, '#34465f'); g.addColorStop(1, '#121924');
  x.fillStyle = g; x.fillRect(0, 0, 192, 192);
  x.drawImage(shot, 0, 0);
  return cv;
}
function canvas(w = 192, h = 192) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }

export function pawPattern(id, smudge = 0, tint = '#7fd0ff', bg = '#101826') {
  const [c, x] = canvas();
  x.fillStyle = bg; x.fillRect(0, 0, 192, 192);
  const src = T.fingerprintTex(hashStr(id) % 997 + 1).userData.canvas;
  const tmp = document.createElement('canvas'); tmp.width = 256; tmp.height = 256;
  const tx = tmp.getContext('2d');
  tx.drawImage(src, 0, 0);
  tx.globalCompositeOperation = 'source-in'; tx.fillStyle = tint; tx.fillRect(0, 0, 256, 256);
  if (smudge > 0) {
    tx.globalCompositeOperation = 'destination-out';
    let s = hashStr(id + 'sm');
    for (let i = 0; i < 60 * smudge; i++) { s = (s * 1664525 + 1013904223) >>> 0; const px = (s % 256); s = (s * 1664525 + 1013904223) >>> 0; const py = (s % 256); tx.beginPath(); tx.arc(px, py, 6 + (s % 14), 0, 7); tx.fill(); }
  }
  x.drawImage(tmp, -32, -32);
  return c;
}
function shoeRecord(print, size, tint = '#7fd0ff') {
  const [c, x] = canvas();
  x.fillStyle = '#101826'; x.fillRect(0, 0, 192, 192);
  const src = T.footprintTex(print).userData.canvas;
  const tmp = document.createElement('canvas'); tmp.width = 128; tmp.height = 256;
  const tx = tmp.getContext('2d'); tx.drawImage(src, 0, 0); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = tint; tx.fillRect(0, 0, 128, 256);
  x.drawImage(tmp, 30, 20, 60, 120); x.save(); x.translate(130, 40); x.rotate(0.15); x.drawImage(tmp, -30, 0, 60, 120); x.restore();
  x.fillStyle = tint; x.font = 'bold 16px monospace'; x.fillText(`${print.toUpperCase()} · SZ ${size}`, 12, 24);
  return c;
}
function furSwatch(covering, coat) {
  const [c, x] = canvas();
  const cols = colorsOf(coat);
  x.fillStyle = cols[0]; x.fillRect(0, 0, 192, 192);
  let s = hashStr(covering + coat);
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 900; i++) {
    x.strokeStyle = (cols[1] && rnd() < 0.4 ? cols[1] : cols[0]);
    x.globalAlpha = 0.6; x.lineWidth = covering === 'skin' || covering === 'scales' ? 6 : 2;
    const px = rnd() * 192, py = rnd() * 192;
    x.beginPath(); x.moveTo(px, py);
    if (covering === 'scales') x.arc(px, py, 7, 0, Math.PI); else if (covering === 'skin') x.lineTo(px + 1, py + 1); else x.lineTo(px + (rnd() - 0.5) * 12, py + 10 + rnd() * 10);
    x.stroke();
    x.globalAlpha = 0.15; x.strokeStyle = '#000'; x.lineWidth = 1; x.stroke();
  }
  x.globalAlpha = 1;
  x.fillStyle = 'rgba(16,24,38,0.75)'; x.fillRect(0, 158, 192, 34);
  x.fillStyle = '#7fd0ff'; x.font = 'bold 14px monospace'; x.fillText(`${coat} ${covering}`.toUpperCase().slice(0, 22), 8, 22);
  return c;
}
function fabricSwatch(mat, col) {
  const [c, x] = canvas();
  const cols = colorsOf(col);
  x.fillStyle = cols[0]; x.fillRect(0, 0, 192, 192);
  if (/strip/.test(col) && cols[1]) { x.fillStyle = cols[1]; for (let i = 0; i < 8; i++) x.fillRect(0, i * 24, 192, 11); }
  if (/pinstripe/.test(mat)) { x.strokeStyle = 'rgba(230,230,240,0.6)'; x.lineWidth = 1.5; for (let i = 0; i < 16; i++) { x.beginPath(); x.moveTo(i * 12, 0); x.lineTo(i * 12, 192); x.stroke(); } }
  if (/plaid|tweed/.test(mat + col)) { x.fillStyle = 'rgba(255,220,150,0.25)'; for (let i = 0; i < 6; i++) { x.fillRect(i * 32, 0, 8, 192); x.fillRect(0, i * 32, 192, 8); } }
  if (/floral/.test(col)) { x.fillStyle = '#ffb6c9'; for (let i = 0; i < 20; i++) { x.beginPath(); x.arc((i * 53) % 192, (i * 97) % 192, 7, 0, 7); x.fill(); } }
  if (/camo/.test(col)) { const cs = ['#4a5a32', '#8a8a5a', '#3a3a2a']; for (let i = 0; i < 26; i++) { x.fillStyle = cs[i % 3]; x.beginPath(); x.ellipse((i * 61) % 192, (i * 37) % 192, 18, 11, i, 0, 7); x.fill(); } }
  // weave
  x.globalAlpha = 0.18;
  for (let i = 0; i < 192; i += 4) { x.fillStyle = i % 8 ? '#000' : '#fff'; x.fillRect(i, 0, 1, 192); x.fillRect(0, i, 192, 1); }
  x.globalAlpha = 1;
  x.fillStyle = 'rgba(16,24,38,0.75)'; x.fillRect(0, 158, 192, 34);
  x.fillStyle = '#7fd0ff'; x.font = 'bold 13px monospace'; x.fillText(`${col} ${mat}`.toUpperCase().slice(0, 24), 8, 22);
  return c;
}
function docImage(lines, kind) {
  const [c, x] = canvas();
  x.fillStyle = '#121924'; x.fillRect(0, 0, 192, 192);
  x.save(); x.translate(96, 96); x.rotate(-0.06);
  x.fillStyle = kind === 'receipt' ? '#fbfbf5' : '#f8f1dc'; x.fillRect(-62, -80, 124, 160);
  x.fillStyle = '#2a2430'; x.font = (kind === 'receipt' ? '11px monospace' : 'italic 13px Georgia');
  lines.forEach((l, i) => x.fillText(l, -54, -56 + i * 19, 112));
  x.restore();
  return c;
}

// Evidence image (big preview + grid thumbnail)
const evCache = new Map();
export function evidenceImage(ev, cs) {
  const k = cs.seed + ev.id;
  if (evCache.has(k)) return evCache.get(k);
  let cv;
  switch (ev.type) {
    case 'weapon': cv = thumb3D(P.weaponMesh(ev.data.weapon)); break;
    case 'prints': case 'vprints': {
      cv = pawPattern(ev.owner, ev.smudged ? (ev.type === 'vprints' ? 1.0 : 0.6) : 0.15, '#d7b3ff', '#2a1a4a');
      const x = cv.getContext('2d');
      x.fillStyle = 'rgba(160,112,255,0.2)'; x.fillRect(0, 0, 192, 192);
      break;
    }
    case 'footprints': cv = shoeRecord(ev.data.print, ev.data.size, '#d7b3ff'); { const x = cv.getContext('2d'); x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#2a1a4a'; x.fillRect(0, 0, 192, 192); } break;
    case 'trace': cv = thumb3D(scaleUp(traceMesh(ev.data.covering, ev.data.coat), 3)); break;
    case 'fiber': cv = thumb3D(scaleUp(P.threadMesh(colorOf(ev.data.col)), 3)); break;
    case 'snack': cv = thumb3D(scaleUp(P.crumbs('#d8a060'), 2)); break;
    case 'item': cv = thumb3D(scaleUp(itemMesh(ev.data.item), 3)); break;
    case 'doc': cv = docImage(ev.data.lines, ev.data.kind); break;
    case 'wound': {
      const [c, x] = canvas(); cv = c;
      x.fillStyle = '#121924'; x.fillRect(0, 0, 192, 192);
      const vcol = '#9a8ad8';
      x.fillStyle = vcol; x.beginPath(); x.ellipse(96, 120, 64, 44, 0, 0, 7); x.fill();
      x.fillStyle = '#6a5ac8'; x.beginPath(); x.ellipse(96, 104, 28, 22, 0, 0, 7); x.fill();
      x.fillStyle = '#ffe14a'; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; star(x, 96 + Math.cos(a) * 60, 54 + Math.sin(a) * 16, 8); }
      x.fillStyle = '#7fd0ff'; x.font = 'bold 13px monospace'; x.fillText('VIOLENCE SIGNS', 40, 22);
      break;
    }
    case 'goo': { const [c, x] = canvas(); cv = c; x.fillStyle = '#121924'; x.fillRect(0, 0, 192, 192); x.drawImage(T.gooTex(3).userData.canvas, 0, 0, 192, 192); break; }
    default: { const [c] = canvas(); cv = c; }
  }
  const url = cv.toDataURL('image/png');
  evCache.set(k, url);
  return url;
}
function star(x, cx, cy, r) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.fill(); }
function scaleUp(o, s) { o.scale.multiplyScalar(s); return o; }

// Lab record for a suspect matching a given evidence kind
const recCache = new Map();
export function recordImage(labKind, sid) {
  const k = labKind + sid;
  if (recCache.has(k)) return recCache.get(k);
  const s = byId(sid);
  let cv;
  if (labKind === 'paw') cv = pawPattern(sid, 0);
  else if (labKind === 'shoe') cv = shoeRecord(s.print, s.shoe);
  else if (labKind === 'fur') cv = furSwatch(s.covering, s.coat);
  else cv = fabricSwatch(s.fiber.mat, s.fiber.col);
  const url = cv.toDataURL('image/png');
  recCache.set(k, url);
  return url;
}
export const RECORD_NAME = { paw: 'PAWPRINTS', shoe: 'SHOE RECORD', fur: 'COAT SAMPLE', fiber: 'WARDROBE THREAD' };
export function recordLabel(labKind, sid) { return `${first(byId(sid)).toUpperCase()}'S ${RECORD_NAME[labKind]}`; }
