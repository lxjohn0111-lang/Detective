// Results, case board, rogues' gallery, gadget shop, settings, pause.
import { h, $, esc, pushModal, popModal } from './ui.js';
import { S, save, rankFor, SHOP, owns, resetSave, todayKey } from '../game/state.js';
import { ROSTER, SUSPECTS } from '../charsdf/species.js';
import { byId } from '../game/casegen.js';
import { LOCATIONS } from '../world/locations.js';
import { portrait, cachedPortrait } from './portraits.js';
import { sfx, setVolumes, setAdMute } from '../audio/audio.js';
import { Input } from '../engine/input.js';
import { setQuality } from '../engine/core.js';
import { CG } from '../sdk.js';

export function verdictStamp(text, good) {
  const s = h('div', { id: 'stamp', class: good ? 'good' : '' }, text);
  document.getElementById('ui').append(s);
  sfx.stamp();
  return () => s.remove();
}

// ---------------------------------------------------------------- results
export function showResults(r) {
  return new Promise((resolve) => {
    const el = h('div', { class: 'screen dim' });
    const rank0 = rankFor(r.xpBefore), rank1 = rankFor(r.xpAfter);
    el.innerHTML = `<div class="panel res">
      <div style="font-family:var(--mono);letter-spacing:3px;color:${r.win ? 'var(--green)' : 'var(--red)'}">CASE #${r.n} ${r.win ? 'CLOSED' : 'FAILED'}</div>
      <h1>${r.win ? 'Justice served! 🎉' : 'The crook got away! 😱'}</h1>
      <div class="sub">${esc(r.sub)}</div>
      <div class="stars">${[0, 1, 2].map(() => '<i>⭐</i>').join('')}</div>
      <div class="checklist">${r.checks.map((c) => `<div>${c[0] ? '✅' : '⬜'} ${esc(c[1])}</div>`).join('')}</div>
      <div class="rewards"><div class="rw"><div class="v" id="rc">0</div><div class="l">🐚 CLAMS</div></div><div class="rw"><div class="v" id="rx">0</div><div class="l">⭐ XP</div></div></div>
      <div style="text-align:left;font-weight:800;font-size:14px;margin-top:8px"><span id="rk">${rank0.name}</span><span style="float:right;color:var(--dim)" id="rk2">${rank1.next ? rank1.toNext + ' XP to ' + rank1.next : 'MAX RANK'}</span></div>
      <div class="xpbar"><div style="width:${rank0.frac * 100}%"></div></div>
      ${r.culprit ? `<div class="mugrow"><img src="${r.culpritImg || ''}"><div><div style="font-family:var(--mono);font-size:11px;letter-spacing:2px;color:${r.win ? 'var(--red)' : 'var(--gold)'}">${r.win ? 'BUSTED · ADDED TO ROGUES\' GALLERY' : 'THE REAL CULPRIT'}</div><div style="font-weight:900;font-size:18px">${esc(byId(r.culprit).name)}</div><div style="color:var(--dim);font-size:13px">"${esc(byId(r.culprit).alias)}" · ${S.busted.length}/${SUSPECTS.length} busted</div></div></div>` : ''}
      <div class="row">${r.win ? `<button class="btn ghost" id="dbl">📺 Double clams<span class="ad-tag">AD</span></button>` : `<button class="btn ghost" id="retry">↺ Retry case</button>`}<button class="btn" id="next">Next case ▶</button></div>
      <div class="row" style="margin-top:8px"><button class="btn ghost sm" id="board">🗂 Case Board</button></div></div>`;
    pushModal(el);
    // animate stars + counters
    const stars = el.querySelectorAll('.stars i');
    for (let i = 0; i < r.stars; i++) setTimeout(() => { stars[i].classList.add('on'); sfx.collect(); }, 400 + i * 380);
    const count = (id, to) => { const e = $(id, el); const t0 = performance.now(); const tick = () => { const k = Math.min(1, (performance.now() - t0) / 1100); e.textContent = '+' + Math.round(to * k); if (k < 1) requestAnimationFrame(tick); }; setTimeout(tick, 300); };
    count('#rc', r.clams); count('#rx', r.xp);
    setTimeout(() => {
      $('.xpbar div', el).style.width = (rank1.i > rank0.i ? 100 : rank1.frac * 100) + '%';
      if (rank1.i > rank0.i) { setTimeout(() => { $('#rk', el).textContent = '🎖 ' + rank1.name + ' — RANK UP!'; sfx.levelup(); $('.xpbar div', el).style.transition = 'none'; $('.xpbar div', el).style.width = '0%'; setTimeout(() => { $('.xpbar div', el).style.transition = ''; $('.xpbar div', el).style.width = rank1.frac * 100 + '%'; }, 50); }, 1000); }
      sfx.coin();
    }, 900);
    const done = (a) => { popModal(el, false); resolve(a); };
    $('#next', el).onclick = () => done('next');
    $('#board', el).onclick = () => done('board');
    const rt = $('#retry', el); if (rt) rt.onclick = () => done('retry');
    const db = $('#dbl', el);
    if (db) db.onclick = async () => {
      db.disabled = true;
      const ok = await CG.requestAd('rewarded', { started: () => setAdMute(true), finished: () => setAdMute(false) });
      setAdMute(false);
      if (ok) { S.clams += r.clams; save(); db.textContent = '✔ Clams doubled!'; $('#rc', el).textContent = '+' + r.clams * 2; sfx.coin(); }
      else { db.textContent = 'No ad available'; }
    };
  });
}

// ---------------------------------------------------------------- case board
export function showBoard(info) {
  return new Promise(async (resolve) => {
    const rk = rankFor(S.xp);
    const loc = LOCATIONS.find((l) => l.id === info.next.loc);
    const dailyDone = S.daily.date === todayKey() && S.daily.done;
    const el = h('div', { class: 'screen dim' });
    el.innerHTML = `<div class="board">
      <div class="panel top"><div class="logo">Guilty <span>Paws</span></div>
        <div class="rankbox"><div class="n">🎖 ${rk.name} <span style="color:var(--dim);font-weight:600;font-size:13px">· ${S.solved} solved · 🔥 streak ${S.streak}</span></div><div class="xpbar"><div style="width:${rk.frac * 100}%"></div></div></div>
        <div class="chip">🐚 ${S.clams}</div><div class="chip">⭐ ${S.totalStars}</div></div>
      <div class="casecard"><div class="k">NEXT CASE · #${info.next.n}</div><h2>${esc(info.next.title)}</h2>
        <div style="font-weight:700">${loc.icon} ${esc(loc.name)} · Difficulty ${'🔥'.repeat(info.next.diff)}${'·'.repeat(5 - info.next.diff)}</div>
        <div class="mugs" id="mugs">${info.next.suspects.map(() => '<div class="q">?</div>').join('')}</div>
        <div style="font-size:14px;margin-bottom:12px">${info.next.suspects.length} suspects · ${info.next.evidence.length} clues hidden · reward up to <b>🐚 ${info.reward}</b></div>
        <button class="btn" id="play" style="font-size:20px">Investigate ▶</button></div>
      <div class="sidecol">
        <div class="panel tile" id="daily"><div class="ic">📅</div><div><div class="t">Daily Case ${dailyDone ? '✔' : ''}</div><div class="d">${dailyDone ? 'Solved today! Come back tomorrow.' : 'A fresh mystery every day · 2× clams'}</div></div></div>
        <div class="panel tile" id="album"><div class="ic">🖼️</div><div><div class="t">Rogues' Gallery</div><div class="d">${S.busted.length}/${SUSPECTS.length} busted · ${S.met.length} met</div></div></div>
        <div class="panel tile" id="shop"><div class="ic">🛠️</div><div><div class="t">Gadget Shop</div><div class="d">Upgrade your UV lamp & lab</div></div></div>
        <div class="panel tile" id="set"><div class="ic">⚙️</div><div><div class="t">Settings</div><div class="d">Sound, controls, graphics</div></div></div>
      </div></div>`;
    pushModal(el);
    const done = (a) => { popModal(el, false); resolve(a); };
    $('#play', el).onclick = () => done('play');
    $('#daily', el).onclick = () => { if (!dailyDone) done('daily'); else sfx.error(); };
    $('#album', el).onclick = () => showAlbum();
    $('#shop', el).onclick = () => showShop(() => { done('refresh'); });
    $('#set', el).onclick = () => showSettings();
  });
}

// ---------------------------------------------------------------- album
export function showAlbum() {
  const el = h('div', { class: 'screen dim' });
  el.innerHTML = `<div class="panel album" style="position:relative"><button class="btn ghost sm close-x">✕</button><h2 class="h">🖼️ Rogues' Gallery <span style="font-size:15px;color:var(--dim)">${S.busted.length}/${SUSPECTS.length} busted · catch them all!</span></h2><div class="g"></div><div id="adet" style="min-height:44px;padding:8px 4px;color:#cfe"></div></div>`;
  pushModal(el);
  const g = $('.g', el);
  for (const s of SUSPECTS) {
    const met = S.met.includes(s.id), bust = S.busted.includes(s.id);
    const c = h('div', { class: 'acard' + (met ? '' : ' lock') });
    if (met) {
      c.innerHTML = `<img src="${cachedPortrait(s.id) || ''}"><div class="nm">${esc(s.name)}</div><div class="sp">${esc(s.species)}</div>${bust ? '<div class="bust">BUSTED</div>' : ''}`;
      if (!cachedPortrait(s.id)) portrait(s.id, { lod: 2 }).then((u) => { const i = c.querySelector('img'); if (i) i.src = u; });
      c.onclick = () => { $('#adet', el).innerHTML = `<b>${esc(s.name)}</b> "${esc(s.alias)}" — ${esc(s.species)}, ${esc(s.job)}. Loves ${esc(s.snack)} and ${esc(s.hobby)}. <i>"${esc(s.catch)}"</i>`; };
    } else {
      c.innerHTML = `<div class="q">?</div><div class="nm">???</div><div class="sp">${esc(s.species)}</div>`;
    }
    g.append(c);
  }
  $('.close-x', el).onclick = () => popModal(el, false);
}

// ---------------------------------------------------------------- shop
export function showShop(onChange) {
  const el = h('div', { class: 'screen dim' });
  const render = () => {
    el.innerHTML = `<div class="panel shop" style="position:relative"><button class="btn ghost sm close-x">✕</button><h2 class="h">🛠️ Gadget Shop <span class="chip" style="display:inline-flex;font-size:15px">🐚 ${S.clams}</span></h2>
      ${SHOP.map((it) => {
        const own = owns(it.id);
        const equipped = (it.kind === 'gavel' && S.gavel === it.value) || (it.kind === 'robe' && S.robe === it.value);
        let btn;
        if (!own) btn = `<button class="btn sm" data-buy="${it.id}" ${S.clams < it.price ? 'disabled' : ''}>🐚 ${it.price}</button>`;
        else if (it.kind === 'gadget') btn = '<span style="color:var(--green);font-weight:800">OWNED ✔</span>';
        else btn = `<button class="btn sm ${equipped ? 'ghost' : 'cy'}" data-eq="${it.id}">${equipped ? 'Equipped' : 'Equip'}</button>`;
        return `<div class="item"><div class="ic">${it.icon}</div><div class="sp"><div class="t">${esc(it.name)}</div><div class="d">${esc(it.desc)}</div></div>${btn}</div>`;
      }).join('')}</div>`;
    $('.close-x', el).onclick = () => { popModal(el, false); onChange && onChange(); };
    el.querySelectorAll('[data-buy]').forEach((b) => (b.onclick = () => {
      const it = SHOP.find((x) => x.id === b.dataset.buy);
      if (S.clams < it.price) return;
      S.clams -= it.price; S.owned.push(it.id);
      if (it.kind === 'gavel') S.gavel = it.value;
      if (it.kind === 'robe') S.robe = it.value;
      save(); sfx.coin(); render();
    }));
    el.querySelectorAll('[data-eq]').forEach((b) => (b.onclick = () => {
      const it = SHOP.find((x) => x.id === b.dataset.eq);
      if (it.kind === 'gavel') S.gavel = S.gavel === it.value ? 'wood' : it.value;
      if (it.kind === 'robe') S.robe = S.robe === it.value ? '#22222e' : it.value;
      save(); render();
    }));
  };
  pushModal(el);
  render();
}

// ---------------------------------------------------------------- settings
export function applySettings() {
  const st = S.settings;
  setVolumes({ music: st.music, sfx: st.sfx, voices: st.voices });
  Input.sensitivity = st.sens;
  Input.invertY = st.invertY;
  const q = st.quality === 'auto' ? (Input.touch ? 'medium' : 'high') : st.quality;
  setQuality(q);
}
export function showSettings() {
  const st = S.settings;
  const el = h('div', { class: 'screen dim' });
  el.innerHTML = `<div class="panel set" style="position:relative"><button class="btn ghost sm close-x">✕</button><h2 class="h">⚙️ Settings</h2>
    <label>🎵 Music<input type="range" min="0" max="1" step="0.05" data-k="music" value="${st.music}"></label>
    <label>🔊 Sound effects<input type="range" min="0" max="1" step="0.05" data-k="sfx" value="${st.sfx}"></label>
    <label>🗣️ Voices<input type="range" min="0" max="1" step="0.05" data-k="voices" value="${st.voices}"></label>
    <label>🖱️ Look sensitivity<input type="range" min="0.3" max="2.5" step="0.05" data-k="sens" value="${st.sens}"></label>
    <label>↕️ Invert look Y<input type="checkbox" data-k="invertY" ${st.invertY ? 'checked' : ''}></label>
    <label>🖼️ Graphics<select data-k="quality">${['auto', 'low', 'medium', 'high'].map((q) => `<option ${st.quality === q ? 'selected' : ''}>${q}</option>`).join('')}</select></label>
    <div class="row"><button class="btn ghost sm" id="reset">Reset progress</button><button class="btn" id="ok">Done</button></div></div>`;
  pushModal(el);
  el.querySelectorAll('[data-k]').forEach((inp) => {
    inp.oninput = inp.onchange = () => {
      const k = inp.dataset.k;
      st[k] = inp.type === 'checkbox' ? inp.checked : inp.tagName === 'SELECT' ? inp.value : parseFloat(inp.value);
      applySettings(); save();
      if (k === 'sfx') sfx.click();
    };
  });
  const close = () => popModal(el, false);
  $('.close-x', el).onclick = close;
  $('#ok', el).onclick = close;
  $('#reset', el).onclick = async () => {
    const { confirmBox } = await import('./ui.js');
    if (await confirmBox('Reset progress?', 'All cases, clams, gadgets and your Rogues\' Gallery will be wiped.', 'Reset')) { resetSave(); setTimeout(() => location.reload(), 600); }
  };
}

// ---------------------------------------------------------------- pause
export function showPause(opts = {}) {
  return new Promise((resolve) => {
    const el = h('div', { class: 'screen dim' });
    el.innerHTML = `<div class="panel res"><h1>Paused</h1><div class="sub">Order in the court! Take a breather.</div>
      <div class="row" style="flex-direction:column;align-items:center"><button class="btn" id="res" style="min-width:240px">▶ Resume</button>
      <button class="btn ghost" id="set" style="min-width:240px">⚙️ Settings</button>
      ${opts.canQuit ? '<button class="btn ghost" id="quit" style="min-width:240px">🗂 Case Board (abandon case)</button>' : ''}</div></div>`;
    pushModal(el);
    const done = (a) => { popModal(el, a === 'resume'); off(); resolve(a); };
    const off = Input.on('key', (c) => { if (c === 'KeyP' || c === 'Escape') done('resume'); });
    $('#res', el).onclick = () => done('resume');
    $('#set', el).onclick = () => showSettings();
    const q = $('#quit', el); if (q) q.onclick = () => done('quit');
  });
}
export { ROSTER };
