// Core UI: HUD, toasts, projected labels, tips, prompts, fades, intro + loading.
import { CSS } from './style.js';
import { Input, isTouch, requestLock, releaseLock } from '../engine/input.js';
import { sfx, initAudio } from '../audio/audio.js';
import { S } from '../game/state.js';
import { byId, first } from '../game/casegen.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') el.style.cssText = v;
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
  return el;
}
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let root, hud, layer;
const overlays = [];
export const UI = { modal: 0 };

export function initUI() {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  root = h('div', { id: 'ui' });
  document.body.appendChild(root);
  hud = h('div', { id: 'hud', class: 'hidden' });
  layer = h('div', { id: 'layer' });
  root.append(hud, layer, h('div', { id: 'fade' }));
  buildHud();
  // global click sounds for buttons
  root.addEventListener('click', (e) => { if (e.target.closest('button')) { sfx.click(); initAudio(); } }, true);
  root.addEventListener('mouseover', (e) => { const b = e.target.closest('button, .cell, .tile, .acard'); if (b && b !== UI._hov) { UI._hov = b; sfx.hover(); } });
}
export const uiRoot = () => root;
export const uiLayer = () => layer;

// ---- modal handling (blocks gameplay input, releases pointer lock) ----
export function pushModal(el) {
  overlays.push(el);
  layer.append(el);
  UI.modal = overlays.length;
  root.classList.add('modal');
  Input.blocked = true;
  releaseLock();
  return el;
}
export function popModal(el, relock = true) {
  const i = overlays.indexOf(el);
  if (i >= 0) overlays.splice(i, 1);
  el.remove();
  UI.modal = overlays.length;
  if (!overlays.length) {
    root.classList.remove('modal');
    Input.blocked = false;
    if (relock && Input.wantLock) requestLock();
  }
}
export const anyModal = () => overlays.length > 0;
export const topModal = () => overlays[overlays.length - 1];

// ---------------------------------------------------------------- HUD
function buildHud() {
  hud.innerHTML = `
  <div class="hud-tl"><div class="case-badge"><div class="k" id="h-k">CASE #1</div><div class="t" id="h-t">-</div><div class="s" id="h-s">-</div></div>
    <div class="ev-counter" id="h-ev"><span>🔎 EVIDENCE</span><span id="h-evn">0/0</span><div class="ev-dots" id="h-dots"></div></div></div>
  <div class="hud-tr"><div class="chip" id="h-clams">🐚 0</div>
    <button class="icon-btn pe" id="h-hint" title="Hint">💡</button>
    <button class="icon-btn pe" id="h-file" title="Case file (TAB)">📁</button>
    <button class="icon-btn pe" id="h-pause" title="Pause (P)">⏸</button></div>
  <div id="objective"></div>
  <div id="crosshair"></div>
  <div id="prompt" class="hidden"></div>
  <div id="uv-meter" class="hidden">UV LAMP ON</div>
  <div id="keys"></div>
  <div id="toasts"></div>
  <div id="labels"></div>
  <div id="mob" class="hidden"><div id="stick" class="hidden"><i></i></div>
    <div class="mob-btns"><button class="mbtn" id="m-uv">🔦<small>UV</small></button><button class="mbtn use" id="m-use">✋<small>USE</small></button><button class="mbtn" id="m-file">📁<small>FILE</small></button><button class="mbtn" id="m-court">⚖️<small>COURT</small></button></div></div>
  <button class="btn cy hidden" id="court-btn">⚖️ Head to Court <span class="kbd" style="margin-left:6px">C</span></button>`;
  $('#h-file', hud).onclick = () => UI.onFile && UI.onFile();
  $('#h-pause', hud).onclick = () => UI.onPause && UI.onPause();
  $('#h-hint', hud).onclick = () => UI.onHint && UI.onHint();
  $('#court-btn', hud).onclick = () => UI.onCourt && UI.onCourt();
  $('#m-uv', hud).onclick = () => UI.onUV && UI.onUV();
  $('#m-use', hud).onclick = () => UI.onUse && UI.onUse();
  $('#m-file', hud).onclick = () => UI.onFile && UI.onFile();
  $('#m-court', hud).onclick = () => UI.onCourt && UI.onCourt();
  Input.on('stick', (x, y, on, x0, y0) => {
    const st = $('#stick', hud);
    if (!on) { st.classList.add('hidden'); return; }
    st.classList.remove('hidden');
    if (x0 !== undefined) { st.style.left = x0 + 'px'; st.style.top = y0 + 'px'; st.firstElementChild.style.transform = `translate(${x - x0}px,${y - y0}px)`; }
    else { st.style.left = x + 'px'; st.style.top = y + 'px'; st.firstElementChild.style.transform = ''; }
  });
}
export const HUD = {
  show(mode) {
    hud.classList.remove('hidden');
    hud.dataset.mode = mode;
    const scene = mode === 'scene';
    for (const id of ['#crosshair', '#h-ev', '#keys']) $(id, hud).classList.toggle('hidden', !scene || (id === '#keys' && Input.touch));
    $('#mob', hud).classList.toggle('hidden', !(isTouch && scene));
    $('#court-btn', hud).classList.toggle('hidden', !scene || isTouch);
    $('#objective', hud).classList.toggle('hidden', mode === 'court');
    $('#h-hint', hud).classList.remove('hidden');
    if (scene) $('#keys', hud).innerHTML = `<div><span class="kbd">WASD</span>move</div><div><span class="kbd">MOUSE</span>look</div><div><span class="kbd">CLICK</span>/<span class="kbd">E</span>inspect</div><div><span class="kbd">F</span>/<span class="kbd">RMB</span>UV lamp</div><div><span class="kbd">TAB</span>case file</div>`;
    this.prompt(null);
  },
  hide() { hud.classList.add('hidden'); this.prompt(null); clearLabels(); },
  setCase(cs) {
    $('#h-k', hud).textContent = `CASE #${cs.n}${cs.daily ? ' · DAILY' : ''}`;
    $('#h-t', hud).textContent = cs.title;
    $('#h-s', hud).textContent = `${cs.locIcon} ${cs.locName} · Victim: ${byId(cs.victim).name}`;
  },
  evidence(found, total) {
    $('#h-evn', hud).textContent = `${found}/${total}`;
    $('#h-dots', hud).innerHTML = Array.from({ length: total }, (_, i) => `<i class="${i < found ? 'on' : ''}"></i>`).join('');
  },
  clams(n) { $('#h-clams', hud).textContent = '🐚 ' + n; },
  objective(html) { const o = $('#objective', hud); o.innerHTML = html || ''; o.classList.toggle('hidden', !html || hud.dataset.mode === 'court'); },
  prompt(text, key = 'E') {
    const p = $('#prompt', hud);
    if (!text) { p.classList.add('hidden'); $('#crosshair', hud).classList.remove('on'); return; }
    p.innerHTML = (isTouch ? '' : `<kbd>${key}</kbd>`) + esc(text);
    p.classList.remove('hidden');
    $('#crosshair', hud).classList.add('on');
  },
  uv(on) { $('#uv-meter', hud).classList.toggle('hidden', !on); $('#crosshair', hud).classList.toggle('uv', on); $('#m-uv', hud).classList.toggle('on', on); },
  useBtn(on) { $('#m-use', hud).style.opacity = on ? 1 : 0.4; },
  courtReady(on) { $('#court-btn', hud).disabled = !on; $('#m-court', hud).style.opacity = on ? 1 : 0.4; },
};

// ---------------------------------------------------------------- toasts
export function toast(html, img, head = 'EVIDENCE COLLECTED', ms = 2800) {
  const t = h('div', { class: 'toast' + (img ? '' : ' plain') });
  t.innerHTML = (img ? `<img src="${img}">` : '') + `<div>${head ? `<div class="h">${head}</div>` : ''}<div class="b">${html}</div></div>`;
  $('#toasts', hud).append(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, ms);
}
export function bigMsg(text, ms = 1600, color = '#fff') {
  const m = h('div', { id: 'bigmsg', style: `color:${color}` }, text);
  root.append(m);
  setTimeout(() => m.remove(), ms);
}

// ---------------------------------------------------------------- 3D-projected labels
const labels = new Map();
export function setLabel(id, text, x, y, visible, cls = '') {
  let el = labels.get(id);
  if (!el) { el = h('div', { class: 'lbl ' + cls }, text); $('#labels', hud).append(el); labels.set(id, el); }
  el.textContent = text;
  el.className = 'lbl ' + cls;
  el.style.display = visible ? 'block' : 'none';
  if (visible) { el.style.left = x + 'px'; el.style.top = y + 'px'; }
}
export function clearLabels() { for (const el of labels.values()) el.remove(); labels.clear(); }

// ---------------------------------------------------------------- tips
let tipEl = null;
export function tip(text, ms = 0) {
  clearTip();
  tipEl = h('div', { id: 'tip' }, text);
  root.append(tipEl);
  if (ms) { const me = tipEl; setTimeout(() => { if (tipEl === me) clearTip(); }, ms); }
}
export function clearTip() { if (tipEl) tipEl.remove(); tipEl = null; }

// ---------------------------------------------------------------- fade
export function fade(on, ms = 450) {
  const f = $('#fade', root);
  f.style.transitionDuration = ms + 'ms';
  f.classList.toggle('on', on);
  return new Promise((r) => setTimeout(r, ms));
}

// ---------------------------------------------------------------- loading
let loadEl;
export function showLoading() {
  loadEl = h('div', { id: 'loading' });
  loadEl.innerHTML = `<div class="logo">Guilty <span>Paws</span></div><div class="paw-spin">🐾</div><div class="bar"><div></div></div><div class="t">Opening the courthouse...</div>`;
  document.body.append(loadEl);
}
export function setLoading(p, text) { if (!loadEl) return; loadEl.querySelector('.bar div').style.width = Math.round(p * 100) + '%'; if (text) loadEl.querySelector('.t').textContent = text; }
export function hideLoading() { if (!loadEl) return; loadEl.style.transition = 'opacity .5s'; loadEl.style.opacity = 0; const l = loadEl; loadEl = null; setTimeout(() => l.remove(), 520); }

// ---------------------------------------------------------------- case intro card
export function caseIntro(cs, victimImg) {
  return new Promise((resolve) => {
    const v = byId(cs.victim);
    const el = h('div', { class: 'screen dim' });
    el.innerHTML = `<div class="intro"><div class="k">CROOKED COVE COURT · CASE #${cs.n}${cs.daily ? ' · DAILY CASE' : ''}</div>
      <h1>${esc(cs.title)}</h1><div style="font-weight:700">${cs.locIcon} ${esc(cs.locName)}</div>
      <div class="vic"><img src="${victimImg || ''}"><div><div style="font-family:var(--mono);font-size:12px;letter-spacing:2px;color:#8a5a2a">VICTIM (KO'D, VERY DRAMATIC)</div><div style="font-size:22px;font-weight:900">${esc(v.name)}</div><div>${esc(v.species)} · ${esc(v.job)}</div></div></div>
      <div class="goal">🔦 Search the scene · 🔬 Match evidence in the lab · ⚖️ Question ${cs.suspects.length} suspects · 🔨 Deliver the verdict</div>
      <button class="btn" id="go">${isTouch ? 'Tap' : 'Click'} to investigate ▶</button></div>`;
    pushModal(el);
    const go = () => { initAudio(); popModal(el); window.removeEventListener('keydown', kd); resolve(); };
    const kd = (e) => { if (e.code === 'Enter' || e.code === 'Space') go(); };
    window.addEventListener('keydown', kd);
    $('#go', el).onclick = go;
  });
}

// ---------------------------------------------------------------- generic confirm
export function confirmBox(title, text, yes = 'Yes', no = 'Cancel') {
  return new Promise((resolve) => {
    const el = h('div', { class: 'screen dim' });
    el.innerHTML = `<div class="panel res"><h2 class="h">${title}</h2><div class="sub" style="font-size:16px;color:#cfe">${text}</div><div class="row"><button class="btn ghost" id="n">${no}</button><button class="btn red" id="y">${yes}</button></div></div>`;
    pushModal(el);
    const done = (v) => { popModal(el, !v); resolve(v); };
    $('#y', el).onclick = () => done(true);
    $('#n', el).onclick = () => done(false);
  });
}

export function nameOf(id) { return byId(id).name; }
export { first };
