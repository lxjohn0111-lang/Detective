# CrazyGames upload: Guilty Paws: Crooked Cove

| File | What it is |
| --- | --- |
| `guilty-paws-crazygames.zip` | The game. The zip holds a single `index.html` and nothing else: the game code and the character generator are inlined, and there are no asset files (textures, models, music and voices are generated at runtime). Upload this zip as the HTML5 game files. |
| `gameplay-landscape-1920x1080.mp4` | Landscape gameplay video: 1920×1080 (16:9), 20 s, 30 fps, H.264 MP4, no audio track. |
| `gameplay-portrait-1080x1620.mp4` | Portrait gameplay video: 1080×1620 (2:3), 20 s, 30 fps, H.264 MP4, no audio track. |
| `description.txt` | Short description, full description, feature list and suggested tags. |
| `controls.txt` | Controls text for desktop and mobile. |

Both videos are real gameplay recorded from the game itself (one case from crime scene to verdict),
with no logos, captions or menus added.

## Rebuild

```bash
npm install
npm run build:crazygames    # -> crazygames-upload/guilty-paws-crazygames.zip
```

Videos (headless Chromium renders each frame, then ffmpeg encodes):

```bash
node tools/serve.mjs dist-crazygames 8082 &
W=1920 H=1080 DPR=1 node tools/video.cjs /tmp/framesL
W=540  H=960  DPR=2 node tools/video.cjs /tmp/framesP
sh tools/encode-video.sh /tmp/framesL crazygames-upload/gameplay-landscape-1920x1080.mp4 1920 1080
# portrait: the 1080x1920 frames are cropped to their top 1620 rows (2:3)
CROP=1080:1620:0:0 sh tools/encode-video.sh /tmp/framesP crazygames-upload/gameplay-portrait-1080x1620.mp4 1080 1620
```

## CrazyGames SDK v3 in this build

- `index.html` loads `https://sdk.crazygames.com/crazygames-sdk-v3.js` (the only external file) and the
  game awaits `CrazyGames.SDK.init()` before it reads the save.
- **Progress saving uses the data module.** On CrazyGames the whole save (case number, clams, XP,
  stars, streaks, Rogues' Gallery, gadgets, settings) is read with `SDK.data.getItem` and written with
  `SDK.data.setItem`. It is not written to `localStorage` on CrazyGames; `localStorage` is only used when
  the game runs somewhere without the SDK. Writes are batched (at most one every 1.5 s) and flushed when
  a case ends, when the tab is hidden and when the page closes.
- `loadingStart` / `loadingStop` around the first load, `gameplayStart` / `gameplayStop` around play
  (stopped on pause, menus, results and ads), `happytime` on a solved case.
- Ads: a `midgame` ad only between cases (never before or during the first case), `rewarded` ads for
  hints and for doubling the clams of a case. Game audio is muted while an ad plays, and the SDK's
  mute setting is respected.
- Arrow keys, Space and Tab don't scroll the page.

In the developer portal, choose the data module (SDK) as the game's progress-saving method if the
submission form asks for it.

`tools/cgtest.cjs` checks all of this against a stand-in for the SDK (`tools/mock-crazygames-sdk.js`):
a fresh player's progress lands in `SDK.data` and not in `localStorage`, a returning player on a fresh
browser profile gets it back from `SDK.data`, the call order is right, and the game still runs if
Web Workers are blocked.
