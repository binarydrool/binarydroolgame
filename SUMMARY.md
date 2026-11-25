# Summary of runs (newest first)

---

## Run 1: setup, design, Milestone 1

**Model:** Claude Opus 5.5 (`claude-opus-5-5`).

### Safety cleanup and the artifacts shelf

- `binarydroolcopy` was renamed to `artifacts`.
- `artifacts/.git` was deleted first. There was no `artifacts/.vercel` folder in the
  copy. I also removed `vercel.json`. I checked afterward: no `.git`, no `.vercel` and no
  `.env` files anywhere in `artifacts`.
- **Kept** (2.9 MB, down from 537 MB): all of the portal code (`src/portal/`: config,
  layers, shaders, layout math, orb words, fonts setup, CSS), the painting, the clean
  plate and the man's cutout, the trimmed script fonts, the cutout and font scripts,
  `PORTAL_GUIDE.md`, the site shell (`App.jsx`, `main.jsx`, `styles.css`, `FpsMeter.jsx`,
  `index.html`), `package.json`, the lock file, `vite.config.js`, the Noto font license,
  and the site's old `SUMMARY.md` (it explains why the portal works the way it does).
- **Removed:** `node_modules`, `dist`, `.cache`, `home.html`, `vite.home.config.js`, the
  whole store (`src/store/`: store page, cards, galleries, video, icons, covers, the
  wallet and its QR code), `src/data/`, `thumbnails/`, `public/cards/`, the store-only
  scripts (icons, covers, gallery, cards, placeholders, finish-home), the store-only
  licenses, and `.DS_Store` files.
- `artifacts/ARTIFACTS.md` lists every kept piece and what it is, plus what was removed.
- The game never imports from `artifacts`. What it needs was copied into `src/`
  (checked: no import path points into `artifacts`).

### Project setup

- Vite 8 + React 19 + three.js 0.187 + React Three Fiber 9 + postprocessing, plain
  JavaScript, in the folder root. These are the same versions the portal uses.
- Scripts: `npm run build`, and `npm run local` (builds, then serves `dist` at
  http://localhost:4173 with `vite preview`).
- `.gitignore` covers node_modules, dist, .cache, .env files, `.vercel`, keys, and
  scratch and work folders.
- `git init` made a fresh local repo with no remote. An identity already existed in your
  global git config, so I made one first commit. I did not change any git config.

### GAME_DESIGN.md

Written in the root. It contains the full design (world, map and LOVE bytes, flow,
teaching rules, all 32 levels plus the Gate, mirrors and gems, bonus puzzles, extras,
legend map, controls, opening, performance, build order), the standing rules for every
run, and an "Open questions" list (game name, sector names, ring names, the Shattered
Painting art, the handwriting font, the hex save code).

### How Milestone 1 works

1. **The painted frame.** The page opens on the portal's painting, full window, in its
   finished state. It is the same art and the same live layers (gold clouds in the
   gate, binary pillars, edge drips, the orb, the man's rim light, sparkles, haze and
   bloom), copied into `src/frame/`. The still picture shows at once, and the live
   painting fades in over it. The orb glows without its words, because clicking the orb
   is not the action here. "click him" fades in beside the man. His click area is his
   actual cutout shape, plus a small margin. When the mouse is over him, the pointer
   changes and his rim light warms up. Enter or Space also works.
2. **The glide.** The 3D world loads under the painting and draws two frames to get
   ready, then rests. Clicking the man starts the glide (2.5 s, eased in and out). The
   3D camera starts at a pose worked out from the painting (`src/opening/align.js`), so
   the Gate column's width and foot, and the man's soles and eyes, land exactly where
   they are painted on your screen. A cutout of the man stands in the 3D world on that
   spot. The camera glides forward and up into his eyes, while its field of view and
   horizon ease to normal. The painting zooms to stay locked to the 3D Gate. A soft hole
   opens in it from the man outward, and it fades out. The man fades as the camera
   reaches him. Then the painting is removed, and you are him.
3. **The world.** It is about one ring out from the Gate (38 m), fading into fog:
   - Sand with slow mounds and fine ripples, the portal's moving caustic light, and the
     gate's gold light pooled around its foot.
   - Underwater fog in the portal's colors. Everything fades into one water gradient, a
     little gold near the Gate.
   - A few cheap light shafts from the surface.
   - The Gate is a 6 m wide, 90 m tall glowing column you can walk around. It uses the
     portal's three-layer cloud recipe stirred into the painted clouds, a breathing
     pulse, bright broken edge light with drips, and a glowing foot. It fades into the
     water far above. The orb glows inside it at about its painted height (8 m), where
     the clouds thin so it shows through.
   - Falling binary all around the Gate, crowded toward it, using the portal's pillar
     shader.
   - Gold motes, specks and little 0s and 1s drifting in the water.
   - Faint dome lines high overhead.
4. **Controls.** Click to lock the mouse and look around, and Esc frees it. WASD or the
   arrow keys walk, and Shift walks faster. Your eyes are 1.7 m up. You slide around the
   column instead of entering it, and an invisible wall with a soft slowdown stops you at
   38 m. A small hint shows the controls until your first click.
5. **Performance.** The frame rate is capped at 30 fps. Auto quality steps down from
   high to medium to low if frames stay under 24 fps for 2 s (fewer columns, bits and
   particles, simpler shaders, lower sharpness, then no bloom). Nothing draws while the
   tab is hidden. Each canvas draws only when needed: after the glide, the painting's
   canvas is gone, and before the click, the world rests. `?perf` in the address shows
   frame rate, quality level, long tasks and lost contexts, and F toggles a small meter.
   Below 900 × 600 a "Make the window bigger" note covers the page and nothing draws.

### The config knobs that matter most (`src/game.config.js`)

- `opening.glideSeconds`, `glideCurve`, `endPitch`, `endFov`, and `opening.melt` set how
  the glide feels.
- `opening.hint` and `hintAt` set the "click him" text and its spot.
- `player.walkSpeed`, `runSpeed`, `mouseSensitivity`, `eyeHeight` and `startDistance`.
- `world.radius` is the invisible wall. `world.fog.density` sets how fast things fade.
- `world.gate`: `radius`, `glow`, `speed`, `painted` (painted vs live clouds), `rim`,
  `pulseAmount`.
- `world.orb.height` and `throughCloud`. `world.binary.columns`, `cluster` and `speed`.
- `world.bits`, `world.rays.strength`, `world.dome.strength`, and `world.finish.bloom`.
- `performance.maxFps`, `quality`, `autoDropBelowFps`, `minWidth` and `minHeight`.
- `frame.*` holds the portal's own knobs for the painted frame (see
  `artifacts/PORTAL_GUIDE.md`).

### How to test it

1. In Terminal, in this folder: `npm run local`
2. Open http://localhost:4173 (add `?perf` for the meter).
3. Press Ctrl+C in Terminal to stop it.

### Checks

- `npm run build` passes with no warnings or errors.
- Bundle: one JavaScript chunk (also the first chunk), **1,317.8 kB (365.8 kB
  gzipped)**. Also CSS 4.4 kB, the clean plate 443 kB, the man's cutout 60 kB, and
  Latin fonts about 150 kB (woff2 + woff).
- `artifacts` has no `.git` and no `.vercel`.
- `git remote -v` is empty.
- Nothing is left running. I never started a dev server or a preview.

### What I couldn't do, or what looks weak

- **I could not see it.** The rules forbid headless browsers, so the world's shaders were
  checked by reading them carefully, not by running them. The build cannot catch shader
  mistakes. If the 3D world comes up black or the glide shows nothing behind the
  painting, open the browser console (Cmd+Option+J): a shader error will be named there,
  and the next run can fix it in minutes. The alignment math was checked by hand for a
  1440 × 900 window.
- The look of the 3D world (sand brightness, fog thickness, how strong the column's
  painted clouds read) is a first guess tuned on paper. Expect a tuning pass once you
  have seen it. All of it lives in `game.config.js`.
- One 1.3 MB JavaScript chunk. Almost all of it is three.js and postprocessing, which
  both the painting and the world need. Splitting it would not make the first load much
  smaller.
- During the 2.5 s glide, both canvases draw. That is fine for a desktop, and only for
  those seconds.
- The man in the 3D world is a flat cutout, shown only during the glide.
- The painted clouds on the column are mirrored around its back, and the live-cloud seam
  at the back is cross-faded. Neither should show, but look closely when you walk around.
- If the window is resized during the glide, the painting and the world can drift apart
  slightly until the glide ends.
- The portal's opening animation (the binary block and the gate opening) is not played.
  The frame starts in the portal's finished state, as asked.
- The black cube at the top of the dome is not built yet. That belongs to M9.
- I wrote one temporary crop of the painting (to measure the man's eyes) in the
  session's scratch folder outside this project, then deleted it. Nothing else outside
  this folder was written.

### Confirmations

No push, no remote, no GitHub, and no Vercel commands. No keychain or git config
changes, and no password or keychain prompts appeared. The live site folder was never
read or changed. Nothing is left running.
