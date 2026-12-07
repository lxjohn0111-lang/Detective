// Procedural case generator: picks a victim, a culprit and red-herring suspects,
// lays out evidence that (taken together) points at exactly one crook, and
// writes everybody's testimony.
import { ROSTER, SUSPECTS } from '../charsdf/species.js';
import { WEAPONS } from '../world/props.js';
import { LOCATIONS } from '../world/locations.js';
import { RNG, h01, hashStr } from './rng.js';

export const byId = (id) => ROSTER.find((r) => r.id === id);
export const first = (d) => d.name.split(' ')[0].replace(/"/g, '');

const TIMES = ['8:15 PM', '8:40 PM', '9:05 PM', '9:30 PM', '9:50 PM', '10:20 PM', '10:45 PM', '11:10 PM', '11:35 PM'];
const LOC_WEAPONS = {
  bakery: ['rollingpin', 'pan', 'teapot', 'chicken'],
  icecream: ['fish', 'pan', 'bowling', 'chicken'],
  museum: ['trophy', 'candlestick', 'anchor', 'gnome'],
  library: ['candlestick', 'trophy', 'teapot', 'guitar'],
  beach: ['fish', 'anchor', 'guitar', 'chicken'],
  camp: ['pan', 'gnome', 'golfclub', 'guitar'],
};
const COVER_SAMPLE = { fur: 'fur tuft', feathers: 'feather', scales: 'scale flake', wool: 'wool tuft', quills: 'quill', skin: 'skin flake' };
const MOTIVES = [
  (v, k) => `${first(v)} owed ${first(k)} 500 clams`,
  (v, k) => `${first(v)} beat ${first(k)} at ${k.hobby} — again`,
  (v, k) => `${first(v)} ate the last ${k.snack}`,
  (v, k) => `${first(v)} laughed at ${first(k)}'s ${k.fiber.mat} outfit`,
  (v, k) => `${first(v)} stole ${first(k)}'s parking spot`,
  (v, k) => `${first(v)} won the island's "Best Smile" trophy instead of ${first(k)}`,
  (v, k) => `${first(v)} knew ${first(k)}'s secret ${k.hobby} hideout`,
];
const RELATIONS = ['bingo buddies', 'next-door neighbours', 'old school pals', 'karaoke rivals (friendly ones!)', 'co-owners of a lemonade stand', 'members of the same knitting circle', 'barely acquainted — we nod at the bus stop', 'pen pals'];
const PLACES = ['the Lily Pad Lounge', 'the Spin Cycle arcade', 'the Mud Spa', 'the harbor', 'the Midnight Theatre', 'the Glitch Café', 'my cousin\'s birthday party', 'the Hot Spring Resort', 'the bowling alley', 'the night market'];

export function lettersOf(d) { return first(d)[0].toUpperCase(); }

// ---------------------------------------------------------------- lab matching
const VERDICTS = [[85, 'MATCH'], [40, 'PLAUSIBLE'], [15, 'UNLIKELY'], [0, 'NO MATCH']];
export function verdictFor(p) { for (const [t, v] of VERDICTS) if (p >= t) return v; return 'NO MATCH'; }
export function labMatch(ev, sid, cs) {
  const s = byId(sid);
  const key = cs.seed + ev.id + sid;
  const r = h01(key), r2 = h01(key + 'b');
  let p = 0;
  if (ev.labKind === 'paw') {
    if (ev.owner === sid) p = ev.quality * 100 - r * 4;
    else if (sid === cs.lookalike && ev.smudged) p = 42 + r * 20;
    else p = 2 + r * 30;
  } else if (ev.labKind === 'shoe') {
    const sameT = s.print === ev.data.print, dS = Math.abs(s.shoe - ev.data.size);
    if (sameT && dS === 0) p = 96 + r * 3.5;
    else if (sameT && dS <= 1) p = 55 + r * 20;
    else if (sameT) p = 22 + r * 15;
    else p = 1 + r * 9;
  } else if (ev.labKind === 'fur') {
    const sameC = s.covering === ev.data.covering, sameCol = s.coat === ev.data.coat;
    if (sameC && sameCol) p = 95 + r * 4.5;
    else if (sameC) p = 24 + r * 18;
    else if (sameCol) p = 12 + r * 10;
    else p = r * 6;
  } else if (ev.labKind === 'fiber') {
    const sm = s.fiber.mat === ev.data.mat, sc = s.fiber.col === ev.data.col;
    if (sm && sc) p = 96 + r * 3.5;
    else if (sm) p = 44 + r * 14;
    else if (sc) p = 18 + r * 14;
    else p = r * 8;
  }
  p = Math.max(0, Math.min(99.9, p + (r2 - 0.5) * 0.6));
  return { pct: Math.round(p * 10) / 10, verdict: verdictFor(p) };
}

// ---------------------------------------------------------------- testimony
function lineAlibiInnocent(s, cs, rng) {
  const w = byId(rng.pick(cs.extras));
  const place = rng.pick(PLACES);
  const opts = [
    `At ${cs.time}? I was busy with ${s.hobby}. ${first(w)} was right there with me!`,
    `I was at ${place} all evening. Ask ${first(w)} — they never stopped talking to me.`,
    `Working, Your Honor. I ${s.job.replace(/^owns/, 'run').replace(/^runs/, 'run')}. ${first(w)} can vouch for me.`,
    `Me? I was doing ${s.hobby} with ${first(w)} until midnight. We even took a selfie!`,
  ];
  return rng.pick(opts);
}
function lineAlibiKiller(s, cs, rng) {
  return rng.pick([
    'I was home. Sleeping. Super asleep. The most asleep anybody has ever been.',
    `I was... out for a walk. A long walk. Nowhere near ${cs.locShort}. Why?`,
    'Uh, I was at the movies! The one with the... the guy. And the thing. Great film.',
    `Home alone, doing ${s.hobby}. Nobody saw me. Which is normal! Totally normal!`,
  ]);
}
function lineKnowInnocent(s, v, rng) {
  return rng.pick([
    `${first(v)}? Sure. We're ${rng.pick(RELATIONS)}. I'd never hurt a hair on that ${v.species.toLowerCase()}!`,
    `Poor ${first(v)}... we were ${rng.pick(RELATIONS)}. Who would do such a thing?`,
    `Know 'em? We're ${rng.pick(RELATIONS)}. Everybody liked ${first(v)}. Well... mostly everybody.`,
  ]);
}
function lineKnowKiller(s, v, cs, rng) {
  return rng.pick([
    `Never seen that ${v.species.toLowerCase()} in my life. Nope. Not once. Who's ${first(v)}?`,
    `Okay, sure, we had a teeny disagreement. ${cs.motive}. But that's no reason to bonk anybody!`,
    `We were... friends. Best friends. Totally no grudges about how ${cs.motive.replace(first(v), 'they')}.`,
  ]);
}
function lineSnack(s, rng, guilty, cs) {
  const base = rng.pick([`Dinner? ${s.snack}, obviously. Every night.`, `I had ${s.snack}. A whole plate. Don't judge.`, `${s.snack}! Nothing beats ${s.snack}.`]);
  if (guilty && cs.hasSnack) return base + ' ...W-why do you ask?';
  return base + ' ' + s.catch;
}
function lineStare(s, cs, rng, guilty) {
  const k = byId(cs.killer);
  if (guilty) {
    return rng.pick([
      `F-FINE! I was at ${cs.locShort}... but just for a midnight ${s.snack}! That's all!`,
      `Stop LOOKING at me like that! Okay, I saw ${first(byId(cs.victim))} that night... briefly! Very briefly!`,
      `*sweats* I... I may have walked past ${cs.locShort}. In my ${s.fiber.mat}. By accident.`,
    ]);
  }
  const clues = [
    `I-I'm innocent! But I saw someone in a ${k.fiber.col} ${k.fiber.mat} outfit running from ${cs.locShort}!`,
    `Please! I didn't do it! But I heard ${k.size === 'big' ? 'BIG, heavy' : k.size === 'small' ? 'tiny, quick' : 'medium-ish'} ${k.print === 'hoof' ? 'hoof clops' : k.print.includes('paw') ? 'paw steps' : k.print + ' steps'} that night!`,
    `I swear on my ${s.hobby}! But... I smelled ${k.snack} near ${cs.locShort} that night!`,
    `It wasn't me! But somebody with ${k.coat} ${k.covering} was lurking around there. I saw it!`,
  ];
  return rng.pick(clues);
}
function linePresent(s, ev0, cs, guilty) {
  const ev = ev0.type === 'vprints' ? { ...ev0, type: 'prints' } : ev0;
  if (ev.owner === s.id) {
    if (guilty) return ({
      weapon: `Th-that ${ev.short}? Never touched it. My pawprints? Must be... a twin.`,
      prints: 'Those aren\'t my prints! Lots of folks have... prints. Everyone has prints!',
      footprints: `${ev.data.print} prints, size ${ev.data.size}? That's... a very common shoe. Very common!`,
      trace: `That ${ev.short} could be ANYONE's! ...Please stop looking at my ${s.covering}.`,
      fiber: `Lots of crooks wear ${s.fiber.mat}! It's... it's in fashion!`,
      snack: `Somebody else could like ${s.snack}! It's a popular snack! ...isn't it?`,
      item: `My ${ev.short}?! How did... I mean, what ${ev.short}? I've never owned one.`,
      doc: 'I can\'t read. I mean — I didn\'t write that. I mean, no comment!',
    })[ev.type] || 'No comment! I want my lawyer! ...Do I have a lawyer?';
    return ({
      item: `Oh! That's my ${ev.short}. I dropped by earlier for ${s.snack} and left before dark. Ask the owner!`,
      trace: `Yep, that's probably mine — I was there in the afternoon. Left way before ${cs.time}, promise.`,
      snack: `Guilty — of loving ${s.snack}! I bought some there at lunch. Hours before anything happened.`,
      doc: 'That note? I signed up for a raffle there this morning. Totally innocent raffle!',
    })[ev.type] || 'Huh. That could be mine, but I was long gone by then. Honest!';
  }
  return ({
    weapon: `A ${ev.short}? I wouldn't even know which end to hold.`,
    prints: 'Not my prints, Your Honor. Run them through your fancy lab!',
    footprints: `Do I look like I wear ${ev.data.print}s, size ${ev.data.size}? Check my shoes!`,
    trace: `Not mine. I've got ${s.coat} ${s.covering}, see?`,
    fiber: `I only wear ${s.fiber.mat}. That's not my thread.`,
    snack: `Ew, I don't even like ${ev.data.snack}. I'm a ${s.snack} kind of crook.`,
    item: `Never seen that ${ev.short} before.`,
    doc: 'Not my handwriting. Mine is much fancier.',
    wound: 'Ouch. That looks like it hurt. I didn\'t do it though!',
    goo: 'Eww! Blue goo! Get it away from me!',
  })[ev.type] || 'Never seen it before, Your Honor.';
}
export function confession(cs) {
  const k = byId(cs.killer), v = byId(cs.victim);
  return `ARGH! Okay, OKAY! I did it! ${cs.motive}... and I snapped! I'd have gotten away with it if it weren't for that UV lamp!`;
}
export function innocentCry(sid) {
  const s = byId(sid);
  return `B-but I'm innocent! I was doing ${s.hobby}! *sniff* This is the worst day of my life!`;
}
export function gloat(cs) {
  const k = byId(cs.killer);
  return `Hah! Thanks, Judge! ${k.catch} Catch me if you can!`;
}

// ---------------------------------------------------------------- generator
export function suspectCount(n, diff) { return n <= 3 ? 3 : n <= 7 ? 4 : diff >= 4 ? 5 : 4; }
export function difficultyFor(n) { return Math.min(5, 1 + Math.floor((n - 1) / 3)); }

export function generateCase(n, opts = {}) {
  const seed = opts.seed ?? hashStr('case' + n + (opts.salt || ''));
  const rng = new RNG(seed);
  const diff = opts.difficulty ?? difficultyFor(n);
  const locId = opts.loc || LOCATIONS[(n - 1 + (opts.daily ? rng.int(0, 5) : 0)) % LOCATIONS.length].id;
  const loc = LOCATIONS.find((l) => l.id === locId);
  const pool = SUSPECTS.map((s) => s.id);
  // culprit: prefer crooks not yet busted
  let killer;
  const busted = new Set(opts.busted || []);
  const fresh = pool.filter((id) => !busted.has(id));
  killer = opts.killer || (fresh.length && rng.chance(0.75) ? rng.pick(fresh) : rng.pick(pool));
  const K = byId(killer);
  // victim
  const victim = opts.victim || rng.pick(pool.filter((id) => id !== killer));
  const V = byId(victim);
  // red herrings: share some traits with the culprit, never all of them
  const nS = opts.nSuspects || suspectCount(n, diff);
  const overlap = (s) => (s.print === K.print ? 1 : 0) + (s.covering === K.covering ? 1 : 0) + (s.fiber.mat === K.fiber.mat ? 1 : 0) + (s.size === K.size ? 0.5 : 0);
  const okInnocent = (s) => !(s.print === K.print && s.shoe === K.shoe) && !(s.covering === K.covering && s.coat === K.coat) && !(s.fiber.mat === K.fiber.mat && s.fiber.col === K.fiber.col) && s.snack !== K.snack;
  const cands = rng.shuffle(SUSPECTS.filter((s) => s.id !== killer && s.id !== victim && okInnocent(s)));
  cands.sort((a, b) => overlap(b) - overlap(a) + (rng.next() - 0.5) * (diff >= 3 ? 0.8 : 2.5));
  const innocents = cands.slice(0, nS - 1).map((s) => s.id);
  const suspects = rng.shuffle([killer, ...innocents]);
  // lookalike for smudged prints (shares nothing else decisive)
  const lookalike = innocents[rng.int(0, innocents.length - 1)];
  const weapon = opts.weapon || rng.pick(LOC_WEAPONS[locId]);
  const time = rng.pick(TIMES);
  const motive = rng.pick(MOTIVES)(V, K);
  const extras = pool.filter((id) => !suspects.includes(id) && id !== victim);
  const cs = {
    n, seed, diff, daily: !!opts.daily, tutorial: !!opts.tutorial,
    loc: locId, locName: loc.name, locShort: loc.short, locIcon: loc.icon,
    victim, killer, suspects, lookalike, weapon, time, motive, extras,
    title: `The ${WEAPONS[weapon].name} Incident`,
    evidence: [], testimony: {}, ghost: [],
  };
  // ------------------------------------------------ evidence
  let eid = 0;
  const E = (o) => { const e = { id: 'e' + ++eid, found: false, owner: null, uv: false, lab: false, key: true, ...o }; cs.evidence.push(e); return e; };
  const W = WEAPONS[weapon];
  const quality = diff <= 1 ? 0.98 : diff === 2 ? 0.93 : diff === 3 ? 0.86 : 0.8;
  const hideWeapon = diff >= 2 && rng.chance(0.55);
  const weaponEv = E({ type: 'weapon', cat: 'WEAPONS', name: W.name, short: W.name.toLowerCase(), desc: `${W.name} found ${hideWeapon ? 'stashed away' : 'near the victim'}. Leaves a ${W.wound}.`, place: hideWeapon ? 'search' : 'floor', owner: killer, data: { weapon } });
  E({ type: 'prints', cat: 'PRINTS', name: 'Pawprints on ' + W.name, short: 'pawprints', desc: `Hidden pawprints on the ${W.name.toLowerCase()}, revealed by UV light.${quality < 0.9 ? ' A little smudged.' : ''}`, place: 'onweapon', uv: true, lab: true, labKind: 'paw', owner: killer, quality, smudged: quality < 0.9 });
  E({ type: 'vprints', cat: 'PRINTS', name: "Culprit's Pawprint", short: 'pawprint', desc: `A pawprint left on ${first(V)}'s body. Only visible under UV.`, place: 'victim', uv: true, lab: true, labKind: 'paw', owner: killer, quality: Math.max(0.74, quality - 0.06), smudged: true, type2: 'prints' });
  E({ type: 'footprints', cat: 'PRINTS', name: 'Footprint Trail', short: 'footprints', desc: `Glowing ${K.print} prints, size ${K.shoe}, leading toward the exit.`, place: 'trail', uv: true, lab: true, labKind: 'shoe', owner: killer, data: { print: K.print, size: K.shoe } });
  E({ type: 'wound', cat: 'SIGNS', name: 'Bonk Bump', short: 'bump', desc: `A ${W.wound} on ${first(V)}'s head. Matches a ${W.name.toLowerCase()}.`, place: 'victimhead', key: false, data: { weapon } });
  E({ type: 'goo', cat: 'SIGNS', name: 'Blue Goo Puddle', short: 'goo', desc: `Still wobbly. ${first(V)} was KO'd around ${time}.`, place: 'goo', key: false });
  // optional traces
  const opt = rng.shuffle(['trace', 'fiber', 'snack', 'item', 'doc']);
  const nOpt = diff <= 1 ? 2 : diff <= 3 ? 3 : 4;
  for (const t of opt.slice(0, nOpt)) {
    const place = rng.pick(diff >= 2 ? ['surface', 'floor', 'search', 'search'] : ['surface', 'floor']);
    if (t === 'trace') E({ type: 'trace', cat: 'TRACES', name: cap(COVER_SAMPLE[K.covering]), short: COVER_SAMPLE[K.covering], desc: `A ${K.coat} ${COVER_SAMPLE[K.covering]}. Send it to the lab!`, place, lab: true, labKind: 'fur', owner: killer, data: { covering: K.covering, coat: K.coat } });
    if (t === 'fiber') E({ type: 'fiber', cat: 'TRACES', name: 'Torn Thread', short: 'thread', desc: `A ${K.fiber.col} ${K.fiber.mat} thread snagged at the scene.`, place, lab: true, labKind: 'fiber', owner: killer, data: { mat: K.fiber.mat, col: K.fiber.col } });
    if (t === 'snack') { cs.hasSnack = true; E({ type: 'snack', cat: 'TRACES', name: 'Snack Crumbs', short: 'crumbs', desc: `Fresh ${K.snack} crumbs. Who eats these? Ask the suspects about dinner!`, place: place === 'search' ? 'floor' : place, owner: killer, data: { snack: K.snack } }); }
    if (t === 'item') E({ type: 'item', cat: 'TRACES', name: cap(K.item), short: K.item, desc: `A ${K.item}. Somebody dropped this in a hurry.`, place, owner: killer, data: { item: K.item } });
    if (t === 'doc') {
      const kind = rng.pick(diff <= 2 ? ['note', 'receipt'] : ['note', 'receipt', 'diary']);
      if (kind === 'note') E({ type: 'doc', cat: 'DOCS', name: 'Crumpled Note', short: 'note', desc: `"Meet me at ${loc.short}, ${time}. Come alone. — ${lettersOf(K)}." Whose name starts with ${lettersOf(K)}?`, place, owner: killer, data: { kind, lines: ['Meet me at', loc.short + ',', time + '.', 'Come alone.', '— ' + lettersOf(K) + '.'] } });
      if (kind === 'receipt') { cs.hasSnack = true; E({ type: 'doc', cat: 'DOCS', name: 'Late-Night Receipt', short: 'receipt', desc: `Receipt: 1× ${K.snack}, paid ${time}, near ${loc.short}. Who loves ${K.snack}?`, place, owner: killer, data: { kind, lines: ['** RECEIPT **', '1x ' + K.snack, 'TIME: ' + time, 'THANK YOU!'], snack: K.snack } }); }
      if (kind === 'diary') E({ type: 'doc', cat: 'DOCS', name: "Victim's Diary Page", short: 'diary page', desc: `"Dear diary: somebody who's into ${K.hobby} keeps glaring at me..." Check the suspects' hobbies!`, place, owner: killer, data: { kind, lines: ['Dear diary,', 'someone who loves', K.hobby, 'keeps glaring', 'at me... eek!'] } });
    }
  }
  // red herring (belongs to an innocent who has an alibi for it)
  if (diff >= 2) {
    const hid = rng.pick(innocents);
    const H = byId(hid);
    const t = rng.pick(['item', 'trace', 'snack']);
    const place = rng.pick(['surface', 'floor', 'search']);
    if (t === 'item') E({ type: 'item', cat: 'TRACES', name: cap(H.item), short: H.item, desc: `A ${H.item}. Hmm, who does this belong to?`, place, owner: hid, key: false, herring: true, data: { item: H.item } });
    if (t === 'trace') E({ type: 'trace', cat: 'TRACES', name: cap(COVER_SAMPLE[H.covering]), short: COVER_SAMPLE[H.covering], desc: `A ${H.coat} ${COVER_SAMPLE[H.covering]}. Lab it!`, place, lab: true, labKind: 'fur', owner: hid, key: false, herring: true, data: { covering: H.covering, coat: H.coat } });
    if (t === 'snack') E({ type: 'snack', cat: 'TRACES', name: 'Snack Wrapper', short: 'wrapper', desc: `An empty ${H.snack} wrapper. Somebody snacked here.`, place: place === 'search' ? 'floor' : place, owner: hid, key: false, herring: true, data: { snack: H.snack } });
  }
  // ------------------------------------------------ testimony
  for (const sid of suspects) {
    const s = byId(sid), g = sid === killer;
    const r = new RNG(seed ^ hashStr(sid));
    cs.testimony[sid] = {
      alibi: g ? lineAlibiKiller(s, cs, r) : lineAlibiInnocent(s, cs, r),
      know: g ? lineKnowKiller(s, V, cs, r) : lineKnowInnocent(s, V, r),
      snack: lineSnack(s, r, g, cs),
      stare: lineStare(s, cs, r, g),
      bpm: { alibi: g ? r.int(128, 156) : r.int(72, s.personality === 'nervous' ? 118 : 96), know: g ? r.int(118, 150) : r.int(70, 98), snack: g && cs.hasSnack ? r.int(105, 130) : r.int(68, 92), stare: g ? r.int(160, 185) : r.int(110, 135) },
    };
  }
  cs.present = (sid, ev) => linePresent(byId(sid), ev, cs, sid === cs.killer);
  // ghost hints (fuzzy)
  cs.ghost = rng.shuffle([
    `Wooo... everything went dark at ${time}... I heard ${K.size === 'big' ? 'BIG stompy' : K.size === 'small' ? 'tiny pitter-patter' : 'clompy'} footsteps...`,
    `Ooooh... I smelled ${K.snack} right before the bonk... yum... I mean, boo!`,
    `Wooo... a ${K.fiber.col} sleeve... that's all I saw... use your UV lamp, Judge...`,
    `Boooo... check everything with the UV lamp... pawprints hide in plain sight...`,
  ]);
  return cs;
}
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

export function tutorialCase() {
  return generateCase(1, { seed: 777, loc: 'bakery', killer: 'grizz', victim: 'hamhock', weapon: 'rollingpin', nSuspects: 3, difficulty: 1, tutorial: true, salt: 'tut' });
}
