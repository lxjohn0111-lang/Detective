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
// One goal at a time (icon + 2-3 words + clue dots), icon tools with their key, nothing else.
function buildHud() {
  hud.innerHTML = `
  <div class="hud-tr"><div class="chip" id="h-clams">🐚 0</div>
    <button class="icon-btn pe" id="h-hint" title="Hint">💡</button>
    <button class="icon-btn pe" id="h-pause" title="Pause">⏸</button></div>
  <div id="goal" class="hidden"><span class="gi"></span><span class="gt"></span><div class="ev-dots" id="h-dots"></div></div>
  <div id="crosshair"></div>
  <div id="prompt" class="hidden"></div>
  <div id="toasts"></div>
  <div id="labels"></div>
  <div id="tools" class="hidden">
    <button class="tool pe" id="t-uv" title="UV lamp">🔦<kbd>F</kbd></button>
    <button class="tool pe" id="t-file" title="Case file">📁<kbd>TAB</kbd><i class="dot hidden"></i></button>
    <button class="tool pe" id="t-court" title="Court">⚖️<kbd>C</kbd></button></div>
  <button class="tool pe hidden" id="exam-x" title="Back">✕${isTouch ? '' : '<kbd>E</kbd>'}</button>
  <div id="mob" class="hidden"><div id="stick" class="hidden"><i></i></div>
    <div class="mob-btns"><button class="mbtn" id="m-uv">🔦</button><button class="mbtn use" id="m-use">✋</button><button class="mbtn" id="m-file">📁<i class="dot hidden"></i></button><button class="mbtn" id="m-court">⚖️</button></div></div>`;
  $('#h-pause', hud).onclick = () => UI.onPause && UI.onPause();
  $('#h-hint', hud).onclick = () => UI.onHint && UI.onHint();
  $('#t-uv', hud).onclick = () => UI.onUV && UI.onUV();
  $('#t-file', hud).onclick = () => UI.onFile && UI.onFile();
  $('#t-court', hud).onclick = () => UI.onCourt && UI.onCourt();
  $('#exam-x', hud).onclick = () => UI.onExamExit && UI.onExamExit();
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
const TOOL = { uv: ['#t-uv', '#m-uv'], file: ['#t-file', '#m-file'], court: ['#t-court', '#m-court'] };
export const HUD = {
  show(mode) {
    hud.classList.remove('hidden');
    hud.dataset.mode = mode;
    const scene = mode === 'scene';
    $('#crosshair', hud).classList.toggle('hidden', !scene);
    $('#goal', hud).classList.toggle('hidden', !scene);
    $('#mob', hud).classList.toggle('hidden', !(isTouch && scene));
    $('#tools', hud).classList.toggle('hidden', !scene || isTouch);
    $('#exam-x', hud).classList.add('hidden');
    for (const k in TOOL) this.pulse(k, false);
    this.prompt(null);
  },
  hide() { hud.classList.add('hidden'); this.prompt(null); clearLabels(); },
  setCase() {},
  // the single "what now" chip
  goal(icon, text, dots = false) {
    const g = $('#goal', hud);
    const changed = $('.gt', g).textContent !== text;
    $('.gi', g).textContent = icon;
    $('.gt', g).textContent = text;
    $('#h-dots', hud).classList.toggle('hidden', !dots);
    if (changed) { g.classList.remove('new'); void g.offsetWidth; g.classList.add('new'); }
  },
  nudgeGoal() { const g = $('#goal', hud); g.classList.remove('shake'); void g.offsetWidth; g.classList.add('shake'); },
  evidence(found, total, need = total) {
    $('#h-dots', hud).innerHTML = Array.from({ length: total }, (_, i) => `<i class="${i < found ? 'on' : ''}${i === need - 1 && found < need ? ' need' : ''}"></i>`).join('');
  },
  clams(n) { $('#h-clams', hud).textContent = '🐚 ' + n; },
  prompt(text, key = 'E') {
    const p = $('#prompt', hud);
    if (!text) { p.classList.add('hidden'); $('#crosshair', hud).classList.remove('on'); return; }
    p.innerHTML = (isTouch ? '' : `<kbd>${key}</kbd>`) + esc(text);
    p.classList.remove('hidden');
    $('#crosshair', hud).classList.add('on');
  },
  pulse(tool, on) { for (const id of TOOL[tool]) $(id, hud).classList.toggle('pulse', !!on); },
  badge(tool, on) { for (const id of TOOL[tool]) { const d = $(id + ' .dot', hud); if (d) d.classList.toggle('hidden', !on); } },
  exam(on) {
    $('#exam-x', hud).classList.toggle('hidden', !on);
    $('#exam-x', hud).classList.remove('pulse');
    $('#tools', hud).classList.toggle('hidden', on || isTouch);
    $('#crosshair', hud).classList.toggle('hidden', on);
  },
  examDone() { $('#exam-x', hud).classList.add('pulse'); },
  uv(on) { $('#crosshair', hud).classList.toggle('uv', on); for (const id of TOOL.uv) $(id, hud).classList.toggle('on', on); },
  useBtn(on) { $('#m-use', hud).style.opacity = on ? 1 : 0.4; },
  courtReady(on) { for (const id of TOOL.court) $(id, hud).classList.toggle('off', !on); },
};

// first-case controls, drawn instead of written
let ctlEl = null;
export function controlsHint(show) {
  if (!show) { if (ctlEl) { const e = ctlEl; ctlEl = null; e.classList.add('out'); setTimeout(() => e.remove(), 400); } return; }
  if (ctlEl) return;
  ctlEl = h('div', { id: 'ctl', class: isTouch ? 'touch' : '' });
  ctlEl.innerHTML = isTouch
    ? '<div class="zone l"><span>🚶</span></div><div class="zone r"><span>👀</span></div>'
    : '<div class="wasd"><kbd>W</kbd><div><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></div></div><div class="plus">+</div><div class="mouse">🖱️</div>';
  root.append(ctlEl);
}

// ---------------------------------------------------------------- toasts
export function toast(html, img, head = '', ms = 2000) {
  const t = h('div', { class: 'toast' + (img ? '' : ' plain') });
  t.innerHTML = (img ? `<img src="${img}">` : '') + `<div>${head ? `<div class="h">${head}</div>` : ''}<div class="b">${html}</div></div>`;
  const box = $('#toasts', hud);
  box.append(t);
  // never more than three at once
  const live = [...box.children].filter((x) => !x.classList.contains('out'));
  for (const old of live.slice(0, Math.max(0, live.length - 3))) { old.classList.add('out'); setTimeout(() => old.remove(), 320); }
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
    el.innerHTML = `<div class="intro"><div class="k">CASE #${cs.n}${cs.daily ? ' · 📅' : ''}</div>
      <h1>${esc(cs.title)}</h1>
      <div class="vic"><div class="vimg"><img src="${victimImg || ''}"><span>💫</span></div><div><div class="vn">${esc(v.name)}</div><div class="vl">${cs.locIcon} ${esc(cs.locName)}</div></div></div>
      <div class="steps"><div>🔍<small>Search</small></div><i>›</i><div>🔬<small>Lab</small></div><i>›</i><div>⚖️<small>Court</small></div><i>›</i><div>🔨<small>Guilty!</small></div></div>
      <button class="btn" id="go">Investigate ▶</button></div>`;
    pushModal(el);
    const go = () => { initAudio(); popModal(el); window.removeEventListener('keydown', kd); resolve(); };
    const kd = (e) => { if (e.code === 'Enter' || e.code === 'Space') go(); };
    window.addEventListener('keydown', kd);
    $('#go', el).onclick = go;
  });
}

// ---------------------------------------------------------------- generic confirm
export function confirmBox(title, text, yes = 'Yes', no = 'Cancel', img = null) {
  return new Promise((resolve) => {
    const el = h('div', { class: 'screen dim' });
    el.innerHTML = `<div class="panel res confirm">${img ? `<img class="cimg" src="${img}">` : ''}<h2 class="h">${title}</h2>${text ? `<div class="sub">${text}</div>` : ''}<div class="row"><button class="btn ghost" id="n">${no}</button><button class="btn red" id="y">${yes}</button></div></div>`;
    pushModal(el);
    const done = (v) => { popModal(el, !v); resolve(v); };
    $('#y', el).onclick = () => done(true);
    $('#n', el).onclick = () => done(false);
  });
}

export function nameOf(id) { return byId(id).name; }
export { first };
