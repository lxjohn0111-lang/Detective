# Guilty Paws: Crooked Cove

A first-person critter detective game for the browser, built for **CrazyGames** with the
CrazyGames HTML5 SDK v3 integrated.

You are the judge of Crooked Cove, an island full of lovable crooks. Every case drops you straight
into a crime scene: walk around in first person, search furniture, sweep your **UV lamp** over the
victim and the weapon to reveal glowing pawprints, then match the evidence against each suspect's
records in the **lab**. When you have enough evidence, head to **court**: the bailiff escorts each
cuffed defendant to the stand, you question them while the **lie-o-meter** watches their heartbeat,
unlock the **Stare Down**, present evidence, and finally bring down the gavel on the culprit.

Everything is PEGI 12 friendly: victims are only "bonked" (dizzy stars, a bump and a puddle of
blue goo), and the defendants are 40 jelly-bean-soft animal crooks in criminal outfits.

## Features

- **40 hand-designed animal suspects** (an elephant, a frog, a raccoon, a shark, an axolotl, a capybara,
  a walrus, a rhino, a penguin, a gorilla and 30 more), each modelled as one seamless skinned mesh: limbs, heads and bodies
  are blended together, not stacked like toy bricks. Each has a full profile: alias, job, hobby,
  favourite snack, shoe print, coat and clothing fibres. All of these feed the deduction.
- **6 crime scenes**: Sweet Crumbs Bakery, Brrr-ista Scoops ice-cream parlor, Cove Museum of
  Shiny Things, Hush-Hush Library, Sunny Shell Beach and Pinecone Campground at sunset.
- **Procedural cases** with rising difficulty (3 to 5 suspects, hidden weapons, smudged prints,
  red herrings), plus a **daily case** worth 2× clams.
- **Low-text, show-don't-tell UI**: one goal chip at the top always says what to do next
  ("🔍 Examine Hamhock" → "🐾 Find clues ●●●○" → "🔬 Match in the lab" → "⚖️ Go to court").
  A bouncing arrow marks the victim, "?" markers float over furniture you haven't searched, a ring
  marks the bump during the exam, and the next tool button pulses. The first case teaches the
  controls with drawn keycaps (or touch zones) instead of sentences.
- **Case file** (TAB) with 🐾 Clues / 👥 Suspects / 🔬 Lab tabs, icon-row suspect profiles and the
  lab matching animation ("MATCHING_ … RESULTING MATCH 53,3% PLAUSIBLE").
- **Courtroom**: escorts, short icon questions (🕘 alibi, 📷 photo, 🍽️ dinner), show evidence, a
  Stare Down that unlocks, lie-o-meter, a big 🔨 GUILTY! button, gavel slams, a confession or the
  real crook gloating, a cheering or booing crowd.
- **Progression**: clams, XP and judge ranks, 3-star ratings, win streaks, Rogues' Gallery
  (catch all 40), and a gadget shop (Mega UV Lamp, Turbo Lab, Clue Sniffer, gavel skins, robes).
- **Tutorial** built into the first case. The game opens straight into gameplay; the case board
  menu only appears when you leave a case.
- Procedural music, sound effects and "animalese" voices (WebAudio, no audio files).
- Desktop (mouse + keyboard, pointer lock) and mobile (virtual joystick, touch look, big buttons).

## Controls

| Action | Desktop | Mobile |
| --- | --- | --- |
| Move / look | WASD + mouse (Shift to run) | left side drag / right side drag |
| Inspect, pick up, search | Click or E | ✋ |
| UV lamp | F or right-click | 🔦 |
| Case file | TAB (Q/E switch tabs) | 📁 |
| Lab match | F (in the Lab tab) | 🔬 MATCH |
| Head to court | C | ⚖️ |
| Questions in court | 1, 2, 3, E (show evidence), 4 (Stare Down), N (next suspect) | tap |
| Verdict | G (🔨 GUILTY! on the suspect on the stand) | 🔨 GUILTY! |
| Hint (rewarded ad) | H or 💡 | 💡 |
| Pause | P / Esc | ⏸ |

## Build and run

```bash
npm install
npm run build        # bundles src/ into dist/
npm run serve        # serves dist/ on http://localhost:8080
```

`dist/` is the complete game: `index.html`, `game.js` and `charworker.js` (the character
generator runs in Web Workers; the single-file CrazyGames build inlines the worker and falls back to
the main thread if workers are blocked). It has no other assets: textures, models, music and voices are
all generated at runtime.

## Uploading to CrazyGames

Everything for the developer portal is in [`crazygames-upload/`](crazygames-upload/README.md): the game
zip (a single self-contained `index.html`, no asset files), the landscape (1920×1080) and portrait
(1080×1920) gameplay videos, and the description and controls texts.

```bash
npm run build:crazygames   # rebuilds crazygames-upload/guilty-paws-crazygames.zip
```

### SDK integration (`src/sdk.js`)

- `index.html` loads `https://sdk.crazygames.com/crazygames-sdk-v3.js`; the game calls
  `await CrazyGames.SDK.init()` before loading the save (without the SDK script, e.g. locally, it starts at once).
- `SDK.game.loadingStart()` / `loadingStop()` around the first load.
- `SDK.game.gameplayStart()` when a case starts or resumes; `gameplayStop()` on pause, on the
  results screen and in menus.
- `SDK.game.happytime()` when a case is solved.
- `SDK.ad.requestAd('midgame')` between cases; `SDK.ad.requestAd('rewarded')` for hints and for
  doubling clams. Game audio is muted while an ad plays, and the SDK's `muteAudio` setting is
  respected.
- The save game goes through the data module: `SDK.data.getItem` / `setItem` on CrazyGames (read after
  `SDK.init()`, never mixed with `localStorage`); `localStorage` is only used off-platform.

Without the SDK (for example on localhost), ads are skipped and rewarded ads are simulated so
every flow can be tested.

## Project layout

```
src/main.js            game flow: boot, case lifecycle, court, verdicts, rewards, menus
src/sdk.js             CrazyGames SDK v3 wrapper
src/engine/            renderer + loop, input (pointer lock, touch)
src/charsdf/           SDF character pipeline: builder, mesher (surface nets), skinning, 40-character roster
src/world/             crime scenes, courtroom, props, procedural textures, UV lamp + decals, viewmodel hands
src/game/              case generator, crime-scene mode, court mode, session + save state
src/ui/                HUD, case file + lab, results / board / gallery / shop / settings, portraits, CSS
src/audio/             procedural music, SFX and voices
tools/                 dev server, headless play-test, SDK data-module test (cgtest.cjs) and video capture
```

The automated play-test (`node tools/playtest.cjs <outDir>` with `npm run serve` running) drives a
full case in headless Chromium (scene, UV, exam, case file, lab, court, verdict, results, case
board, next case) and saves screenshots along the way.
