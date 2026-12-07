// The tabbed CASE FILE (verdict / suspects / evidence / lab) + lab match animation + evidence picker.
import { h, $, esc, pushModal, popModal, UI } from './ui.js';
import { G, found, foundKey, totalKey, runLab, labFor, bestLab, byId } from '../game/session.js';
import { first } from '../game/casegen.js';
import { evidenceImage, recordImage, recordLabel, portrait, cachedPortrait } from './portraits.js';
import { sfx } from '../audio/audio.js';
import { owns } from '../game/state.js';
import { Input } from '../engine/input.js';

const TABS = ['VERDICT', 'SUSPECTS', 'EVIDENCE', 'LAB'];
const FILTERS = ['ALL', 'WEAPONS', 'PRINTS', 'TRACES', 'DOCS', 'SIGNS'];
let cf = null, tab = 'EVIDENCE', keyH = null;

export const caseFileOpen = () => !!cf;
export function toggleCaseFile(t) { if (cf) closeCaseFile(); else openCaseFile(t); }

export function openCaseFile(t) {
  if (cf) { setTab(t || tab); return; }
  tab = t || tab;
  const cs = G.cs, v = byId(cs.victim);
  cf = h('div', { id: 'casefile' });
  cf.innerHTML = `<div class="cf-head"><div class="cf-id"><div class="a">CASE: ${cs.n}</div><div class="b">${esc(v.name)}</div><div class="b">First-degree bonking</div></div>
    <div class="cf-tabs">${TABS.map((x) => `<button class="cf-tab" data-t="${x}">${x}<span class="n hidden"></span></button>`).join('')}</div>
    <button class="btn ghost sm" id="cf-x">✕</button></div>
    <div class="cf-body"></div>
    <div class="cf-foot"><span>[TAB] CLOSE</span><span id="cf-stat"></span></div>`;
  cf.querySelectorAll('.cf-tab').forEach((b) => (b.onclick = () => { sfx.tab(); setTab(b.dataset.t); }));
  $('#cf-x', cf).onclick = closeCaseFile;
  pushModal(cf);
  sfx.open();
  keyH = Input.on('key', (code) => {
    if (!cf) return;
    if (code === 'KeyF' && tab === 'LAB') { const b = $('#matchbtn', cf); if (b && !b.disabled) b.click(); }
    if (code === 'KeyG' && tab === 'VERDICT') { const b = $('#guiltybtn', cf); if (b && !b.disabled) b.click(); }
    if (code === 'KeyQ' || code === 'KeyE' || code === 'ArrowLeft' || code === 'ArrowRight') {
      const i = TABS.indexOf(tab);
      const d = code === 'KeyQ' || code === 'ArrowLeft' ? -1 : 1;
      if (code === 'KeyQ' || code === 'KeyE') { sfx.tab(); setTab(TABS[(i + d + TABS.length) % TABS.length]); }
    }
  });
  setTab(tab);
}
export function closeCaseFile() {
  if (!cf) return;
  sfx.close();
  keyH && keyH(); keyH = null;
  const el = cf; cf = null;
  popModal(el);
  UI.onCaseFileClosed && UI.onCaseFileClosed();
}
export function refreshCaseFile() { if (cf) setTab(tab); }
function setTab(t) {
  tab = t;
  cf.querySelectorAll('.cf-tab').forEach((b) => b.classList.toggle('on', b.dataset.t === t));
  const body = $('.cf-body', cf);
  body.innerHTML = '';
  $('#cf-stat', cf).textContent = `EVIDENCE ${foundKey()}/${totalKey()} KEY · ${found().length}/${G.cs.evidence.length} TOTAL`;
  ({ VERDICT: tabVerdict, SUSPECTS: tabSuspects, EVIDENCE: tabEvidence, LAB: tabLab })[t](body);
}

function preview(img, title, desc, extra) {
  const left = h('div', { class: 'cf-left' });
  const pv = h('div', { class: 'cf-prev' });
  pv.innerHTML = (img ? `<img src="${img}">` : '<div style="display:flex;align-items:center;justify-content:center;height:100%;font-size:90px;color:#1f3550;font-weight:900">?</div>') +
    '<i class="corner" style="left:-3px;top:-3px;border-right:0;border-bottom:0"></i><i class="corner" style="right:-3px;bottom:-3px;border-left:0;border-top:0"></i>';
  left.append(pv);
  const info = h('div', {});
  info.innerHTML = `<div class="cf-title">${esc(title)}</div><div class="cf-desc">${desc}</div>`;
  left.append(info);
  if (extra) left.append(extra);
  return left;
}
function cell(img, cap, sel, onClick, stamp, badge = '🔍') {
  const c = h('div', { class: 'cell' + (sel ? ' sel' : '') });
  c.innerHTML = `<img src="${img}"><div class="cap">${esc(cap)}</div><div class="badge">${badge}</div>` + (stamp ? `<div class="stamp st-${stamp.split(' ')[0]}">${stamp}</div>` : '');
  c.onclick = () => { sfx.click(); onClick(); };
  return c;
}
function unknownCell(cap = '???') {
  const c = h('div', { class: 'cell unk' });
  c.innerHTML = `<span>?</span><div class="cap">${cap}</div><div class="badge" style="background:#14405a">?</div>`;
  return c;
}

// ---------------------------------------------------------------- EVIDENCE
function tabEvidence(body) {
  const cs = G.cs;
  const list = cs.evidence;
  const f = found();
  let sel = G.sel.evidence && f.find((e) => e.id === G.sel.evidence) || f[0];
  const right = h('div', { class: 'cf-right' });
  const fil = h('div', { class: 'cf-filters' });
  for (const k of FILTERS) { const b = h('button', { class: G.sel.filter === k ? 'on' : '' }, k); b.onclick = () => { G.sel.filter = k; setTab('EVIDENCE'); }; fil.append(b); }
  right.append(fil);
  const grid = h('div', { class: 'cf-grid' });
  for (const e of list) {
    if (G.sel.filter !== 'ALL' && e.cat !== G.sel.filter) continue;
    if (e.found) grid.append(cell(evidenceImage(e, cs), e.name, sel && sel.id === e.id, () => { G.sel.evidence = e.id; setTab('EVIDENCE'); }));
    else grid.append(unknownCell(e.uv ? 'UV ???' : '???'));
  }
  right.append(grid);
  let extra = null;
  if (sel) {
    extra = h('div', { style: 'display:flex;flex-direction:column;gap:8px' });
    if (sel.lab) {
      const res = cs.suspects.map((sid) => [sid, G.lab[sel.id + '|' + sid]]).filter((x) => x[1]);
      if (res.length) extra.append(h('div', { class: 'prof', html: res.map(([sid, r]) => `<b>${esc(first(byId(sid)).toUpperCase())}</b><span>${r.pct}% · ${r.verdict}</span>`).join('') }));
      const b = h('button', { class: 'matchbtn' }, 'SEND TO LAB ▸');
      b.onclick = () => { G.sel.labEv = sel.id; setTab('LAB'); };
      extra.append(b);
    }
  }
  body.append(sel ? preview(evidenceImage(sel, cs), sel.name, esc(sel.desc), extra) : preview(null, 'No evidence yet', 'Search the crime scene! Use your <b>UV lamp</b> to reveal hidden prints.'), right);
}

// ---------------------------------------------------------------- SUSPECTS
function profileHTML(sid) {
  const s = byId(sid), r = G.revealed[sid] || {};
  const q = (v) => (v ? esc(v) : '<span class="q">??? (ask in court)</span>');
  const labs = labFor(sid).map((x) => `${esc(x.ev.name)}: <b style="color:${x.verdict === 'MATCH' ? 'var(--red)' : x.verdict === 'PLAUSIBLE' ? 'var(--gold)' : 'var(--dim)'}">${x.pct}% ${x.verdict}</b>`).join('<br>');
  return `<b>SPECIES</b><span>${esc(s.species)} (${s.size})</span><b>JOB</b><span>${esc(s.job)}</span><b>SHOES</b><span>${esc(s.print)}, size ${s.shoe}</span><b>COAT</b><span>${esc(s.coat)} ${esc(s.covering)}</span><b>OUTFIT</b><span>${esc(s.fiber.col)} ${esc(s.fiber.mat)}</span><b>HOBBY</b><span>${esc(s.hobby)}</span><b>SNACK</b><span>${q(r.snack && s.snack)}</span><b>ALIBI</b><span>${q(r.alibi)}</span><b>VICTIM?</b><span>${q(r.know)}</span>${r.stare ? `<b>STARE</b><span>${esc(r.stare)}</span>` : ''}${labs ? `<b>LAB</b><span>${labs}</span>` : ''}`;
}
function tabSuspects(body) {
  const cs = G.cs;
  const sel = G.sel.suspect && cs.suspects.includes(G.sel.suspect) ? G.sel.suspect : cs.suspects[0];
  const s = byId(sel);
  const right = h('div', { class: 'cf-right' });
  right.append(h('div', { class: 'cf-filters', html: '<button class="on">PERSONS OF INTEREST</button>' }));
  const grid = h('div', { class: 'cf-grid' });
  for (const sid of cs.suspects) {
    const b = bestLab(sid);
    const note = G.notes[sid];
    grid.append(cell(G.portraits[sid] || cachedPortrait(sid) || '', byId(sid).name, sid === sel, () => { G.sel.suspect = sid; setTab('SUSPECTS'); }, b ? b.verdict : null, note === 'sus' ? '❗' : note === 'clear' ? '✔' : '👤'));
  }
  right.append(grid);
  const extra = h('div', { style: 'display:flex;flex-direction:column;gap:8px;overflow:auto' });
  extra.append(h('div', { class: 'prof', html: profileHTML(sel) }));
  const nb = h('div', { class: 'note-btns' });
  const mk = (k, label) => { const b = h('button', { class: 'btn sm ' + (G.notes[sel] === k ? 'red' : 'ghost') }, label); b.onclick = () => { G.notes[sel] = G.notes[sel] === k ? null : k; setTab('SUSPECTS'); }; return b; };
  nb.append(mk('sus', '❗ Suspicious'), mk('clear', '✔ Cleared'));
  extra.append(nb);
  body.append(preview(G.portraits[sel] || cachedPortrait(sel), s.name, `<i>"${esc(s.alias)}"</i> · ${esc(s.personality)} · "${esc(s.catch)}"`, extra), right);
}

// ---------------------------------------------------------------- LAB
function tabLab(body) {
  const cs = G.cs;
  const labEv = cs.evidence.filter((e) => e.lab);
  const f = labEv.filter((e) => e.found);
  let sel = G.sel.labEv && f.find((e) => e.id === G.sel.labEv) || f[0];
  const right = h('div', { class: 'cf-right' });
  right.append(h('div', { class: 'cf-filters', html: '<button class="on">BIOMETRICS</button><button>PRINTS · SHOES · COATS · THREADS</button>' }));
  const grid = h('div', { class: 'cf-grid' });
  for (const e of labEv) {
    if (e.found) grid.append(cell(evidenceImage(e, cs), e.name, sel && sel.id === e.id, () => { G.sel.labEv = e.id; setTab('LAB'); }));
    else grid.append(unknownCell(e.uv ? 'UV ???' : '???'));
  }
  right.append(grid);
  if (!sel) { body.append(preview(null, 'Lab is empty', 'Collect prints, footprints, fur or threads at the scene, then compare them with each suspect\'s records here.'), right); return; }
  const extra = h('div', { style: 'display:flex;flex-direction:column;gap:10px' });
  extra.append(h('div', { style: 'font-family:var(--mono);font-size:12px;letter-spacing:2px;color:var(--dim)' }, 'COMPARE WITH SUSPECT RECORD:'));
  const pick = h('div', { class: 'lab-pick' });
  const susSel = G.sel.labSus && cs.suspects.includes(G.sel.labSus) ? G.sel.labSus : null;
  for (const sid of cs.suspects) {
    const r = G.lab[sel.id + '|' + sid];
    const m = h('div', { class: 'mug' + (sid === susSel ? ' sel' : '') });
    m.innerHTML = `<img src="${G.portraits[sid] || ''}">` + (r ? `<div class="stamp st-${r.verdict.split(' ')[0]}">${r.pct}%</div>` : '');
    m.title = byId(sid).name;
    m.onclick = () => { sfx.click(); G.sel.labSus = sid; setTab('LAB'); };
    pick.append(m);
  }
  extra.append(pick);
  const mb = h('button', { class: 'matchbtn', id: 'matchbtn' }, 'MATCH [F]');
  mb.disabled = !susSel;
  mb.onclick = async () => {
    const res = await runMatchAnim(sel, susSel);
    if (cf) setTab('LAB');
    UI.onLab && UI.onLab(sel, susSel, res);
  };
  extra.append(mb);
  if (susSel) extra.append(h('div', { class: 'cf-desc', html: `Comparing <b>${esc(sel.name)}</b> with <b>${esc(recordLabel(sel.labKind, susSel))}</b>.` }));
  body.append(preview(evidenceImage(sel, cs), sel.name, esc(sel.desc), extra), right);
}

// ---------------------------------------------------------------- VERDICT
function tabVerdict(body) {
  const cs = G.cs;
  if (G.phase !== 'court') {
    const ok = foundKey() >= Math.min(4, totalKey());
    const ex = h('div', { style: 'display:flex;flex-direction:column;gap:10px' });
    const b = h('button', { class: 'btn cy' }, '⚖️ Head to Court');
    b.disabled = !ok;
    b.onclick = () => { closeCaseFile(); UI.onCourt && UI.onCourt(); };
    ex.append(b);
    body.append(preview(null, 'Verdict sealed', `The verdict is delivered in court. ${ok ? 'You have enough evidence to start the trial — but every clue you find makes it easier!' : 'Find at least <b>4 key pieces of evidence</b> before heading to court.'}`, ex), h('div', { class: 'cf-right' }));
    return;
  }
  const sel = G.sel.verdict && cs.suspects.includes(G.sel.verdict) ? G.sel.verdict : null;
  const right = h('div', { class: 'cf-right' });
  right.append(h('div', { class: 'cf-filters', html: '<button class="on">WHO IS GUILTY?</button>' }));
  const grid = h('div', { class: 'cf-grid' });
  for (const sid of cs.suspects) {
    const b = bestLab(sid);
    grid.append(cell(G.portraits[sid] || '', byId(sid).name, sid === sel, () => { G.sel.verdict = sid; setTab('VERDICT'); }, b ? b.verdict : null, G.notes[sid] === 'sus' ? '❗' : G.notes[sid] === 'clear' ? '✔' : '⚖'));
  }
  right.append(grid);
  const ex = h('div', { style: 'display:flex;flex-direction:column;gap:10px' });
  if (sel) {
    ex.append(h('div', { class: 'prof', html: profileHTML(sel) }));
    const b = h('button', { class: 'btn red', id: 'guiltybtn' }, '🔨 GUILTY! [G]');
    b.onclick = () => { closeCaseFile(); UI.onVerdict && UI.onVerdict(sel); };
    ex.append(b);
  }
  body.append(preview(sel ? G.portraits[sel] : null, sel ? byId(sel).name : 'Choose the culprit', sel ? `Bring down the gavel on <b>${esc(byId(sel).name)}</b>? A wrong verdict lets the real crook walk free!` : 'Pick the suspect you believe is guilty. Use your lab matches and testimony!', ex), right);
}

// ---------------------------------------------------------------- lab animation
export function runMatchAnim(ev, sid) {
  return new Promise((resolve) => {
    const res = runLab(ev, sid);
    const cs = G.cs;
    const el = h('div', { id: 'labanim' });
    el.innerHTML = `<div class="wm"></div>
      <div class="la-row">
        <div class="la-card"><div class="la-img"><img class="main" src="${recordImage(ev.labKind, sid)}"><img class="mini" src="${G.portraits[sid] || ''}"><div class="scan"></div></div><div class="la-name">${esc(recordLabel(ev.labKind, sid))}</div></div>
        <div class="la-card"><div class="la-img"><img class="main" src="${evidenceImage(ev, cs)}"><img class="mini" src="${G.victimPortrait || ''}"><div class="scan" style="animation-delay:.4s"></div></div><div class="la-name">${esc(ev.name)}</div></div>
      </div>
      <div class="la-bar"><div class="top"><span class="l">MATCHING_</span><span class="r">IN PROGRESS</span></div><div class="track"><div class="fill"></div></div><div class="pct">0,0%</div></div>
      <div class="la-verdict"></div><div style="font-family:var(--mono);color:#5f7890;font-size:12px;letter-spacing:2px;height:16px" id="la-cont"></div>`;
    pushModal(el);
    sfx.scan();
    const dur = owns('turbolab') ? 1300 : 2600;
    const t0 = performance.now();
    const scans = el.querySelectorAll('.scan');
    let lastBeep = 0, done = false;
    const fmt = (v) => v.toFixed(1).replace('.', ',') + '%';
    const step = () => {
      const t = (performance.now() - t0) / dur;
      const k = Math.min(1, t);
      scans.forEach((s, i) => { s.style.top = (50 + Math.sin((performance.now() - t0) / 260 + i * 1.5) * 48) + '%'; });
      const shown = k < 1 ? Math.min(99.9, res.pct * k + Math.sin(performance.now() / 70) * 6 * (1 - k) + Math.random() * 3 * (1 - k)) : res.pct;
      $('.pct', el).textContent = fmt(Math.max(0, shown));
      $('.fill', el).style.width = k * 100 + '%';
      if (performance.now() - lastBeep > 120 && k < 1) { sfx.beep(); lastBeep = performance.now(); }
      if (k < 1) requestAnimationFrame(step);
      else if (!done) {
        done = true;
        $('.l', el).textContent = 'RESULTING MATCH';
        $('.r', el).textContent = res.verdict;
        const v = $('.la-verdict', el);
        v.textContent = res.verdict;
        v.style.color = res.verdict === 'MATCH' ? 'var(--red)' : res.verdict === 'PLAUSIBLE' ? 'var(--gold)' : 'var(--dim)';
        scans.forEach((s) => s.remove());
        if (res.verdict === 'MATCH') sfx.matchGood(); else if (res.verdict === 'PLAUSIBLE') sfx.matchMid(); else sfx.matchBad();
        $('#la-cont', el).textContent = 'CLICK / ANY KEY TO CONTINUE';
        const close = () => { window.removeEventListener('keydown', close); el.removeEventListener('pointerdown', close); popModal(el, false); resolve(res); };
        setTimeout(() => { window.addEventListener('keydown', close); el.addEventListener('pointerdown', close); }, 350);
      }
    };
    requestAnimationFrame(step);
  });
}

// ---------------------------------------------------------------- present-evidence picker
export function presentPicker(parent) {
  return new Promise((resolve) => {
    const el = h('div', { class: 'picker' });
    el.innerHTML = '<div style="font-family:var(--mono);letter-spacing:2px;color:var(--cy);margin-bottom:8px">PRESENT EVIDENCE · ESC TO CANCEL</div>';
    const g = h('div', { class: 'g' });
    for (const e of found()) g.append(cell(evidenceImage(e, G.cs), e.name, false, () => done(e)));
    if (!found().length) g.append(h('div', { style: 'color:var(--dim);padding:10px' }, 'No evidence collected.'));
    el.append(g);
    const cancel = h('button', { class: 'btn ghost sm', style: 'margin-top:10px' }, 'Cancel');
    cancel.onclick = () => done(null);
    el.append(cancel);
    (parent || document.body).append(el);
    const off = Input.on('key', (c) => { if (c === 'Escape') done(null); });
    function done(v) { off(); el.remove(); resolve(v); }
  });
}
