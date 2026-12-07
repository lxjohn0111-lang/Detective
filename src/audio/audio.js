// Fully procedural audio: music loops, SFX and "animalese" voices (WebAudio).
import { CG } from '../sdk.js';

let ctx = null, master, musicBus, sfxBus, voiceBus, noiseBuf, comp;
const vol = { music: 0.6, sfx: 0.8, voices: 0.8 };
let muted = false, userMuted = false, adMuted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 4;
  master = ctx.createGain(); master.gain.value = 0.9;
  master.connect(comp); comp.connect(ctx.destination);
  musicBus = ctx.createGain(); sfxBus = ctx.createGain(); voiceBus = ctx.createGain();
  musicBus.connect(master); sfxBus.connect(master); voiceBus.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  applyVolumes();
  CG.onMute((m) => { muted = m; applyVolumes(); });
}
export function setVolumes(v) { Object.assign(vol, v); applyVolumes(); }
export function setAdMute(on) { adMuted = on; applyVolumes(); }
export function setUserMute(on) { userMuted = on; applyVolumes(); }
function applyVolumes() {
  if (!ctx) return;
  const m = muted || adMuted || userMuted ? 0 : 1;
  const t = ctx.currentTime;
  musicBus.gain.setTargetAtTime(vol.music * 0.55 * m, t, 0.05);
  sfxBus.gain.setTargetAtTime(vol.sfx * m, t, 0.05);
  voiceBus.gain.setTargetAtTime(vol.voices * 0.8 * m, t, 0.05);
}
const now = () => ctx.currentTime;

// ---------------------------------------------------------------- primitives
function tone(freq, dur, o = {}) {
  if (!ctx) return;
  const t = (o.at ?? now()) + (o.delay || 0);
  const osc = ctx.createOscillator();
  osc.type = o.type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq * o.slide), t + dur);
  const g = ctx.createGain();
  const a = o.attack ?? 0.005, peak = o.vol ?? 0.3;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node = osc;
  if (o.filter) { const f = ctx.createBiquadFilter(); f.type = o.filter.type || 'lowpass'; f.frequency.value = o.filter.f; f.Q.value = o.filter.q || 1; node.connect(f); node = f; }
  node.connect(g); g.connect(o.bus || sfxBus);
  osc.start(t); osc.stop(t + dur + 0.05);
}
function noise(dur, o = {}) {
  if (!ctx) return;
  const t = (o.at ?? now()) + (o.delay || 0);
  const src = ctx.createBufferSource(); src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = o.ftype || 'bandpass'; f.frequency.setValueAtTime(o.f || 1200, t); f.Q.value = o.q || 1;
  if (o.fslide) f.frequency.exponentialRampToValueAtTime(o.fslide, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(o.vol ?? 0.3, t + (o.attack ?? 0.005));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(o.bus || sfxBus);
  src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
}
const N = (m) => 440 * Math.pow(2, (m - 69) / 12);

// ---------------------------------------------------------------- SFX
export const sfx = {
  click() { tone(880, 0.06, { type: 'triangle', vol: 0.15 }); tone(1320, 0.05, { type: 'sine', vol: 0.08, delay: 0.02 }); },
  hover() { tone(1200, 0.03, { type: 'sine', vol: 0.05 }); },
  tab() { noise(0.07, { f: 2500, q: 2, vol: 0.12 }); tone(660, 0.05, { type: 'triangle', vol: 0.08 }); },
  open() { noise(0.18, { f: 900, fslide: 2400, q: 1.5, vol: 0.14 }); },
  close() { noise(0.15, { f: 2400, fslide: 800, q: 1.5, vol: 0.12 }); },
  collect() { [72, 76, 79, 84].forEach((m, i) => tone(N(m), 0.22, { type: 'triangle', vol: 0.16, delay: i * 0.07 })); tone(N(96), 0.4, { vol: 0.05, delay: 0.28 }); },
  discover() { [79, 83, 86, 91].forEach((m, i) => tone(N(m), 0.3, { type: 'sine', vol: 0.12, delay: i * 0.05 })); noise(0.5, { f: 6000, q: 3, vol: 0.05 }); },
  uvOn() { tone(220, 0.25, { type: 'sawtooth', vol: 0.05, slide: 2.2, filter: { f: 1200 } }); noise(0.2, { f: 3000, vol: 0.05 }); },
  uvOff() { tone(440, 0.2, { type: 'sawtooth', vol: 0.04, slide: 0.4, filter: { f: 900 } }); },
  search() { for (let i = 0; i < 4; i++) noise(0.12, { f: 700 + Math.random() * 900, q: 0.8, vol: 0.12, delay: i * 0.09 }); },
  drawer() { noise(0.35, { f: 400, fslide: 900, q: 2, vol: 0.18 }); tone(110, 0.1, { type: 'square', vol: 0.05, delay: 0.3, filter: { f: 400 } }); },
  empty() { tone(330, 0.12, { type: 'triangle', vol: 0.1 }); tone(262, 0.18, { type: 'triangle', vol: 0.1, delay: 0.1 }); },
  step() { noise(0.05, { f: 300 + Math.random() * 150, q: 1, vol: 0.05 }); },
  gavel() {
    tone(90, 0.35, { type: 'sine', vol: 0.7, slide: 0.5 });
    noise(0.12, { f: 1800, q: 1.2, vol: 0.5 });
    tone(520, 0.08, { type: 'square', vol: 0.12, filter: { f: 1500 } });
    noise(0.6, { f: 300, q: 0.5, vol: 0.12, delay: 0.05 });
  },
  squeak() { tone(900, 0.25, { type: 'square', vol: 0.12, slide: 1.6, filter: { f: 2500 } }); tone(1300, 0.2, { type: 'square', vol: 0.08, slide: 0.7, delay: 0.2, filter: { f: 2500 } }); },
  beep() { tone(1600, 0.05, { type: 'square', vol: 0.05, filter: { f: 3000 } }); },
  scan() { tone(300, 1.0, { type: 'sawtooth', vol: 0.04, slide: 3, filter: { f: 1400, q: 4 } }); },
  matchGood() { [72, 79, 84, 88].forEach((m, i) => tone(N(m), 0.5, { type: 'triangle', vol: 0.14, delay: i * 0.08 })); },
  matchMid() { [72, 75, 79].forEach((m, i) => tone(N(m), 0.4, { type: 'triangle', vol: 0.12, delay: i * 0.1 })); },
  matchBad() { tone(196, 0.3, { type: 'square', vol: 0.08, filter: { f: 900 } }); tone(147, 0.45, { type: 'square', vol: 0.08, delay: 0.18, filter: { f: 700 } }); },
  gasp() { noise(0.6, { f: 1400, fslide: 600, q: 0.7, vol: 0.18, attack: 0.08 }); },
  cheer() { for (let i = 0; i < 14; i++) noise(0.25 + Math.random() * 0.3, { f: 800 + Math.random() * 2200, q: 2, vol: 0.06, delay: Math.random() * 1.2 }); [60, 64, 67, 72].forEach((m, i) => tone(N(m + 12), 0.25, { type: 'triangle', vol: 0.06, delay: 0.2 + i * 0.1 })); },
  boo() { for (let i = 0; i < 6; i++) tone(140 + Math.random() * 60, 0.8, { type: 'sawtooth', vol: 0.03, slide: 0.7, delay: Math.random() * 0.3, filter: { f: 600 } }); },
  stamp() { tone(70, 0.25, { type: 'sine', vol: 0.6, slide: 0.6 }); noise(0.1, { f: 900, q: 0.7, vol: 0.35 }); },
  coin() { tone(N(88), 0.08, { type: 'square', vol: 0.06, filter: { f: 4000 } }); tone(N(93), 0.25, { type: 'square', vol: 0.06, delay: 0.07, filter: { f: 4000 } }); },
  levelup() { [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => tone(N(m), 0.3, { type: 'triangle', vol: 0.12, delay: i * 0.06 })); },
  heartbeat() { tone(60, 0.15, { type: 'sine', vol: 0.5 }); tone(55, 0.15, { type: 'sine', vol: 0.4, delay: 0.2 }); },
  sting() { [48, 51, 54, 57].forEach((m) => tone(N(m), 1.2, { type: 'sawtooth', vol: 0.05, filter: { f: 900 } })); tone(N(36), 1.4, { type: 'sine', vol: 0.3 }); },
  whoosh() { noise(0.35, { f: 400, fslide: 3000, q: 1.2, vol: 0.12 }); },
  ghost() { tone(N(76), 1.2, { type: 'sine', vol: 0.08, slide: 0.8, attack: 0.2 }); tone(N(83), 1.0, { type: 'sine', vol: 0.05, slide: 0.85, delay: 0.25, attack: 0.2 }); },
  typeTick() { noise(0.015, { f: 3500, q: 4, vol: 0.03 }); },
  error() { tone(220, 0.12, { type: 'square', vol: 0.06, filter: { f: 1000 } }); tone(180, 0.18, { type: 'square', vol: 0.06, delay: 0.1, filter: { f: 1000 } }); },
  fanfare() { [[72, 0], [72, 0.12], [72, 0.24], [76, 0.36], [79, 0.6], [84, 0.84]].forEach(([m, d]) => { tone(N(m), 0.3, { type: 'square', vol: 0.06, delay: d, filter: { f: 2500 } }); tone(N(m - 12), 0.3, { type: 'triangle', vol: 0.1, delay: d }); }); },
  sad() { [[67, 0], [66, 0.3], [65, 0.6], [64, 0.9]].forEach(([m, d]) => tone(N(m), 0.5, { type: 'triangle', vol: 0.12, delay: d })); },
};

// ---------------------------------------------------------------- animalese voices
export function speak(text, voice = { pitch: 1, rate: 1 }) {
  if (!ctx) return 0;
  const words = text.replace(/[^A-Za-z0-9 '?!.,]/g, '').split(/\s+/).filter(Boolean);
  let t = now() + 0.02;
  const base = 230 * voice.pitch;
  const step = 0.075 / (voice.rate || 1);
  let n = 0;
  const vowels = { a: 800, e: 1700, i: 2300, o: 600, u: 450, y: 2000 };
  for (const w of words) {
    const syl = Math.max(1, Math.min(3, Math.round(w.length / 3)));
    for (let s = 0; s < syl && n < 48; s++, n++) {
      const ch = (w.match(/[aeiouy]/gi) || ['a'])[s % Math.max(1, (w.match(/[aeiouy]/gi) || ['a']).length)].toLowerCase();
      const f = base * (1 + (Math.random() - 0.5) * 0.25) * (w.endsWith('?') && s === syl - 1 ? 1.3 : 1);
      const osc = ctx.createOscillator(); osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t); osc.frequency.linearRampToValueAtTime(f * (0.92 + Math.random() * 0.16), t + step * 0.9);
      const flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = vowels[ch] || 900; flt.Q.value = 3;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.32, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + step * 0.95);
      const dry = ctx.createGain(); dry.gain.value = 0.35;
      osc.connect(flt); flt.connect(g); osc.connect(dry); dry.connect(lp); lp.connect(g); g.connect(voiceBus);
      osc.start(t); osc.stop(t + step + 0.02);
      t += step;
    }
    t += step * 0.35;
  }
  return t - now();
}

// ---------------------------------------------------------------- music
const SONGS = {
  // jazzy, cosy investigation groove
  scene: {
    bpm: 96, swing: 0.16,
    chords: [[50, 57, 60, 65], [55, 59, 62, 65], [48, 55, 59, 64], [45, 52, 55, 60]],
    bass: [[0, 50], [1, 57], [2, 53], [3, 57], [4, 55], [5, 59], [6, 62], [7, 59], [8, 48], [9, 55], [10, 52], [11, 55], [12, 45], [13, 52], [14, 48], [15, 52]],
    lead: [[0, 74], [3, 72], [4, 74], [6, 77], [10, 76], [12, 72], [14, 69]],
    drums: 'brush',
  },
  // tense courtroom pulse
  court: {
    bpm: 84, swing: 0.05,
    chords: [[45, 52, 57, 60], [45, 52, 56, 59], [41, 48, 53, 57], [44, 51, 56, 59]],
    bass: [[0, 33], [2, 33], [4, 33], [6, 40], [8, 33], [10, 33], [12, 32], [14, 39]],
    lead: [[0, 69], [2, 72], [4, 71], [6, 68], [8, 69], [12, 64]],
    drums: 'pulse',
  },
  board: {
    bpm: 104, swing: 0.2,
    chords: [[48, 55, 60, 64], [45, 52, 57, 60], [50, 57, 60, 65], [43, 50, 55, 59]],
    bass: [[0, 36], [2, 43], [4, 33], [6, 40], [8, 38], [10, 45], [12, 31], [14, 38]],
    lead: [[0, 76], [2, 79], [4, 76], [6, 72], [8, 74], [10, 77], [12, 74], [14, 71]],
    drums: 'brush',
  },
};
let cur = null, nextStepT = 0, step = 0, timerId = null, musicGain = null;
export function playMusic(name) {
  if (!ctx) { pendingSong = name; return; }
  if (cur === name) return;
  stopMusic();
  cur = name;
  if (!name || !SONGS[name]) return;
  musicGain = ctx.createGain(); musicGain.gain.value = 0.0001; musicGain.connect(musicBus);
  musicGain.gain.linearRampToValueAtTime(1, now() + 1.2);
  step = 0; nextStepT = now() + 0.1;
  timerId = setInterval(schedule, 40);
}
let pendingSong = null;
export function resumePending() { if (pendingSong) { const p = pendingSong; pendingSong = null; playMusic(p); } }
export function stopMusic() {
  if (timerId) clearInterval(timerId);
  timerId = null;
  if (musicGain) { const g = musicGain; g.gain.setTargetAtTime(0.0001, now(), 0.3); setTimeout(() => g.disconnect(), 1500); }
  musicGain = null; cur = null;
}
function schedule() {
  const song = SONGS[cur];
  if (!song || !musicGain) return;
  const sp = 60 / song.bpm / 4; // 16th
  while (nextStepT < now() + 0.2) {
    const s16 = step % 16, bar = Math.floor(step / 16) % song.chords.length;
    const t = nextStepT + (s16 % 2 ? song.swing * sp : 0);
    const chord = song.chords[bar];
    // chords: on 1 and the "and" of 2
    if (s16 === 0 || s16 === 6) for (const m of chord) tone(N(m + 12), sp * 5, { at: t, type: 'triangle', vol: 0.035, attack: 0.02, bus: musicGain, filter: { f: 2200 } });
    // bass
    for (const [st, m] of song.bass) if (st === s16) tone(N(m - (cur === 'court' ? 0 : 12) + (bar === 3 && cur === 'scene' ? -5 : 0) * 0), sp * 1.8, { at: t, type: 'sine', vol: 0.22, bus: musicGain }), tone(N(m - 12) * 2, sp * 1.2, { at: t, type: 'triangle', vol: 0.04, bus: musicGain });
    // lead (every other bar)
    if (Math.floor(step / 16) % 2 === 1) for (const [st, m] of song.lead) if (st === s16) tone(N(m + (bar % 2 ? -2 : 0)), sp * 2.5, { at: t, type: 'sine', vol: 0.06, bus: musicGain, attack: 0.01 });
    // drums
    if (song.drums === 'brush') {
      if (s16 % 4 === 2) noise(0.09, { at: t, f: 7000, q: 0.8, vol: 0.05, bus: musicGain });
      if (s16 % 2 === 0) noise(0.04, { at: t, f: 9000, q: 1, vol: 0.02, bus: musicGain });
      if (s16 === 0 || s16 === 10) tone(70, 0.12, { at: t, vol: 0.2, slide: 0.6, bus: musicGain });
      if (s16 === 4 || s16 === 12) noise(0.12, { at: t, f: 1800, q: 0.6, vol: 0.06, bus: musicGain });
    } else {
      if (s16 % 4 === 0) tone(55, 0.18, { at: t, vol: 0.28, slide: 0.6, bus: musicGain });
      if (s16 % 2 === 1) noise(0.03, { at: t, f: 8000, q: 1, vol: 0.02, bus: musicGain });
      if (s16 === 8) noise(0.2, { at: t, f: 1200, q: 0.5, vol: 0.05, bus: musicGain });
    }
    nextStepT += sp;
    step++;
  }
}
export function musicDuck(on) { if (musicGain) musicGain.gain.setTargetAtTime(on ? 0.35 : 1, now(), 0.2); }
