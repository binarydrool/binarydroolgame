# Summary of runs (newest first)

---

## Run 2: auto start, 60 fps, CLAUDE.md, Milestone 2

**Model:** Claude Opus 5.5 (`claude-opus-5-5`).

### Auto start (no "click him")

- The "click him" hint, the man's hover warm up and his click area are gone
  (from `Frame.jsx`, the figure layer, the CSS and the config).
- The page opens on the painting as before. The 3D world loads underneath and
  draws two frames to get ready. Once it is ready, the painting holds for
  `opening.autoStartDelay` (1.5 s), then the glide starts on its own. The glide
  itself is unchanged.
- A click or any key (not a bare Shift, Cmd, etc.) during the wait starts the
  glide at once. If the world isn't ready yet, it starts the moment it is.
- The wait is counted on animation frames (`after()` in `loop.js`), not a timer,
  so it also waits while the tab is hidden.
- After landing, "click to look around" shows with the controls hint (now also
  "M for the map") until the first click, in the portal's italic gold.
- **Resize during the glide:** the line-up is solved again whenever the window
  size changes mid-glide, and the painting re-lays itself out too, so the two
  stay together. This was cheap to fix.

### Frame pacing and the quality ladder (`src/engine/loop.js`)

- **One `requestAnimationFrame` loop drives every canvas.** No `setTimeout` or
  `setInterval` anywhere in `src/`. The `?perf` meter also updates on the
  loop's beat.
- **Refresh detection.** It measures the screen's refresh from the rAF gaps,
  using the fastest steady cluster. A faster refresh is believed at once. A
  slower one only counts if it holds for about 3 s and is a real screen rate
  (47 Hz or more), so a slow GPU can't fool it into thinking the screen is slow.
- **Even pacing.** It draws every Nth refresh: N = 1 at 60 Hz and N = 2 at
  120 Hz (ProMotion, so 60 fps with even gaps). 144 Hz gives 72 fps, still even.
  Each drawn frame moves the clock by exactly N refreshes. A late frame moves it
  by however many refreshes really passed, so motion stays on real elapsed time
  with perfectly even steps.
- **Ladder.** high → medium → low, all at 60 fps, then low at 30 fps. If frames
  stay under `dropBelowFps` (52, scaled for the 30 fps step) for
  `dropAfterSeconds` (2 s), it steps down one notch. A single long stall (a
  shader compiling) doesn't count, and there is a 3 s grace after every change
  or pause.
- **Stepping back up.** That happens only after `stepUpAfterSeconds` (90 s)
  with every second at 97% of the target or better. The step up is on trial for
  12 s. If it gets slow in that time, it is undone, and that step waits 4× longer
  next time. After 2 failed tries, that step is never tried again this visit.
  So it can't flip flop.
- **Long sessions.** Every moving thing reads the one clock. The clock is wrapped
  back by whole 300 s loops when nobody can see it happen: when the tab comes
  back, or when the map opens (after 15 min). It is wrapped at the latest after
  4 hours. The gate pulse (6 s), the orb float (5 s), the new-sector pulse
  (2.4 s) and the sand caustics all loop exactly on 300 s. I retimed the
  caustics by 0.5% for that. So even a forced wrap doesn't snap them. Shader
  times stay under about 900 s, so there is no float precision loss.
- **Kept:** nothing draws while the tab is hidden or while a canvas is idle,
  and nothing draws below 900 × 600.
- **`?perf`** shows the target fps, the real fps, the screen Hz and how often
  it draws, pacing (% of frames on beat plus jitter in ms), the quality level
  and ladder step, the nearby sectors, the clock, long tasks and lost contexts.
- Moving things I checked: the sand caustics and sparkle, the light shafts, the
  gold motes and the 0s and 1s, the falling binary, the Gate clouds, pulse and
  drips, the orb, the dome shimmer, and the map pulse. All of them run on the
  loop's clock with an even dt.

### CLAUDE.md and `.claude/settings.json`

- `CLAUDE.md` covers:
  - what the game is (two lines)
  - GAME_DESIGN.md is the source of truth, and SUMMARY.md is the run log
    (newest first, with the model)
  - the stack, the folder map and how config works
  - the frame rate and heat rules
  - all six hard rules
  - commit only with an existing identity, and how to check for remotes
    without `git remote`
- `.claude/settings.json` **allows:**
  - `npm run build` and `npm test` (with or without the `--cache` flag)
  - `npm install` and `npm ci` only with `--cache /Users/pat/projects/binarydroolgame/.cache/npm`
  - `node`
  - read-only git: status, diff, log, show, ls-files, rev-parse, blame,
    `git var GIT_AUTHOR_IDENT`, `git branch --show-current`
  - `git add` and `git commit`
  - reading and editing files inside this folder
- It **denies:**
  - `git push`, `git remote`, `git config`, `git credential` (and the
    osxkeychain helper), and `git -C` and `git -c` (which could aim git
    elsewhere or set config inline)
  - `gh`, `security` (the macOS keychain tool), `vercel`, `npx`, `npm exec`,
    `playwright`, `puppeteer`, `vite`
  - `npm run local`, `dev` and `preview` (no servers by Claude)
  - reading or editing `/Users/pat/projects/binarydrool`, `~/.ssh`,
    `~/.gitconfig`, `~/.config` (incl. gh) and `~/Library` (incl. Keychains)
  - editing shell rc files, `~/.npmrc` and system folders
- **Limit:** Claude Code's rules can't say "everything outside this folder"
  without also blocking this folder (it lives under your home folder). So
  outside paths not listed above fall back to the default, which is to ask you
  first. Nothing outside is pre-approved.
- The deny rules worked right away in this run: my own `git remote -v` check was
  blocked, so I checked `.git/config` instead.

### Design calls added to GAME_DESIGN.md

- **Start:** you land at the Gate (the glide brings you in there, facing north).
  The lantern blinks far out on Ring 1, so your first walk is out to the edge,
  and then you work inward. The Flow section now says this.
- **Bit order:** in every ring, slice 1 holds the highest bit and sits centered
  straight ahead of where you land. The bits go clockwise as seen from the
  dome, so from above the floor reads LOVE.
- **Sector names** use the level names for now (still an open question).
- **North up:** north is straight ahead of where you land.
- **Other updates:**
  - the disc sizes, the seams and the sector states
  - the opening (auto start)
  - sections 13 and 15: the 60 fps rule and the quality ladder, replacing the
    30 fps cap
  - the controls (M, F, Esc closes the map)
  - the legend and full map details
  - a new **Milestone checklist** (M1 to M10), with M1 and M2 ticked

### Milestone 2: how it works

- **The disc.** `world.disc` sets the Gate area (40 m), then 4 rings 45 m wide,
  so the edge is at 220 m. The invisible wall sits 1 m inside the edge with the
  same soft slowdown.
- **The sand travels with you.** It is a 200 m square, snapped to its own grid
  so the mounds never swim. The Run 1 look is the same everywhere: ripples,
  caustics, fog, and the gold pool near the Gate fading with distance.
- **Light shafts** now stand in a 70 m square around you and wrap around it,
  fading at its edge. Motes and floating digits already travel with you.
- **The dome** is now a fixed half sphere (250 m) centered on the Gate. Each
  pixel works out where its line of sight meets it, so the dome lines sit over
  the whole disc instead of riding along with you.
- **Seams.** The sand shader works out which sector each pixel is in, using
  the same math as `geometry.js`. It draws a fine anti-aliased glowing line
  plus a soft halo along the ring circles and the 8 slice lines. They fade out
  by 34 m from you and the fog finishes the job. Each side of a seam takes its
  own sector's color.
- **State looks:**
  - locked: 22% darker, caustics at 55% (dark and quiet)
  - solved 1: gold seams and a soft gold floor glow
  - solved 0: a cool dim blue
  - new: a gold pulse (2.4 s)
  - open: a pale steady glow
  - The Gate area keeps the Run 1 look. The sand past the edge is darker.
- **Sector data:** `src/sectors/sectors.js` holds all 33 sectors. Each has:
  - id, ring, slice, letter
  - bit (from LOVE), level number, name
  - center, bounds, state
  - Ids 1 to 32 go ring by ring and slice by slice. The Gate is 33.
  - The disc math (bearings, rings, slices, map projection, wedge paths) is in
    `src/sectors/geometry.js`. The player's movement, the shader constants,
    both maps and the tests all use it.
- **`?states`** sets a sample mix:
  - Ring 1 all solved (L: gold and blue)
  - Ring 2 slices 1 to 3 solved, slice 4 **new**, slice 5 **open** (I added
    one open so you can see that look too)
  - the rest locked
  - `?states=all` lights everything (LOVE on the full map). Without it,
    everything but the Gate is locked.
- **Load only what's near:**
  - The Gate's column, binary and orb are not drawn once they are 99.7% fog
    (about 54 m past them).
  - The orb's glow now also dims with fog. It used to ignore fog.
  - Four times a second, `nearby.js` sorts the sectors into full detail
    (within 30 m), cheap (within 70 m) or none. `?perf` shows the counts. In M2
    the sectors' look lives in the sand, which costs the same anywhere. M3's
    holograms will hang on this hook.
  - Everything else (sand, bits, rays) is a fixed size that travels with you,
    so the frame cost is the same anywhere on the disc.
- **The legend map** sits bottom right (172 px). It is a round SVG in the
  portal's colors: a sea gradient, gold hairline ring circles and slice lines,
  a gold-glow rim, the Gate in the center, and an italic "N" at the top.
  - Your dot and facing arrow (and the new-sector pulse) update 15 times a
    second, on the frame loop's beat.
  - Nothing else re-renders. It uses no SVG filters or backdrop blur, so it
    stays cheap.
- **The full map (M)** is large and centered (82% of the window height, at
  most 760 px), the same SVG.
  - Sector names: unlocked ones show their name, and solved ones also show
    their bit. Locked ones read "???".
  - A side panel shows gems 0 / 7, clues 0, sectors lit, a key, and how to
    close it.
  - An empty `beam-path` layer waits for M4.
  - While it's open the mouse is freed and walking slows to a stop.
  - M or Esc closes it, and then one click locks the mouse. A click outside
    the map closes it and locks the mouse in one go.
  - The frame meter moved to the top right to make room.

### npm test

`npm test` runs `node --test test/*.test.js` (Node's own runner, no new
packages). **8 tests, 8 pass, 0 fail.** They check:
- exactly 33 sectors, ids 1 to 33, the Gate is 33, and level numbers and names
  are right
- each ring's bits spell L, O, V, E (01001100, 01001111, 01010110, 01000101),
  slice 1 first and clockwise. They also check that slice 1 is straight ahead
  of the landing spot (north, −z) and that north → east really is clockwise
  seen from above.
- ring radii and slice angles match the config, with no gaps
- of about 59,000 grid points, the roughly 42,000 inside the disc each belong to exactly one sector. The exact borders
  land in a touching sector, and points past the edge in none.
- the legend map's angles: 5,000 random points give the same sector from the
  map's own polar math as in the world. North is up, east is right. Each
  wedge starts at its slice's world angle, and the facing arrow (SVG rotate)
  points where you walk.
- the default and `?states` mixes
- the near-sector distances
- the frame pacing divider (60→1, 120→2, 144→2, 30 fps on 60→2, 120→4) and the
  ladder order

### Config knobs that matter most (`src/game.config.js`)

- `opening.autoStartDelay` (1.5 s)
- `world.disc`: `gateRadius`, `ringWidth`, `rings`, `slices`, and
  `world.wallInset`
- `world.sectors`:
  - `seamWidth`, `seamHalo`, `seamStrength`, `seamReach`
  - `lockedDark`, `lockedCaustics`
  - `oneColor`, `zeroColor`, `openColor`
  - `seamSolved`, `floorSolved`, `seamNew`, `floorNew`, `newPulseSeconds`,
    `edgeDark`
- `world.rays.range` and `count`, `world.sand.size`, `world.dome.radius`
- `performance`:
  - `targetFps`, `fallbackFps`
  - `dropBelowFps`, `dropAfterSeconds`, `graceSeconds`
  - `stepUpAfterSeconds`, `stepUpTrial`, `stepUpBackoff`, `stepUpTries`
  - `rebaseAfterSeconds`, `rebaseForceSeconds`
  - `cullFog`, `detailRange`, `cheapRange`
- `map`: `legendSize`, `legendMargin`, `legendHz`, `fullSize`, `fullMaxSize`,
  `key`, `gems`

### How to test it

1. In Terminal, in this folder: `npm run local`
2. Open http://localhost:4173. Add `?perf` for the meter, `?states` for the
   sample sector mix, or both: `?perf&states`. `?states=all` lights everything.
3. Press Ctrl+C in Terminal to stop it.

### Sizes

- **Before:** one JavaScript chunk (also the first chunk), **1,317.82 kB
  (365.81 kB gzipped)**. CSS was 4.42 kB.
- **After:** one JavaScript chunk (also the first chunk), **1,334.71 kB
  (371.87 kB gzipped)**, so +16.9 kB (+6.1 kB gzipped). CSS is 6.92 kB
  (2.18 kB gzipped).
- Images and fonts are unchanged: clean plate 443 kB, cutout 60 kB, fonts
  about 150 kB.

### Commit

An identity already exists in git, so I made one local commit. I didn't change
any git config, and I didn't push.

### What I couldn't do, or what looks weak

- **I could not see it.** No browser is allowed, so the new shader code (seams,
  state looks, the anchored dome, wrapping rays) and the maps were checked by
  careful reading, the build and the Node tests only. If the floor comes up
  black or odd, open the console (Cmd+Option+J). A shader error is named there.
- **Fog vs a 220 m disc.** At the Run 1 fog density (0.045) you can see about
  50 m. Far out on the disc you see sand, seams, rays and motes but not the Gate.
  The legend map is your compass. The lantern's "visible through the fog" glow
  belongs to M3. You may want the fog a little thinner, or a faint Gate glow on
  the horizon.
- **The walk.** From the landing spot to the lantern (Ring 1, slice 1) is about
  190 m, so about 60 s walking or 30 s with Shift. That's by design, but worth
  feeling.
- **The look numbers are first guesses** (seam brightness, locked darkness, the
  floor glow). They all live in `world.sectors`.
- **Refresh detection** can misjudge an unusual screen (say a 75 Hz monitor
  moved to 60 Hz) for a few seconds. At worst it shows as one wrong quality
  step, and the trial system recovers.
- **Long-session wraps.** A forced wrap after 4 h of unbroken viewing can make
  the slow noise drifts (clouds, shafts) shift once. The periodic ones are
  seamless. Normal wraps happen while the tab is hidden or the map is open.
- **Settings.** "Deny any path outside this folder" can only be done for named
  places (see above). Everything else outside still needs your OK.
- The sector-detail hook has nothing to mount yet, because M2's sector looks
  are all in the sand. M3 will use it.

### Confirmations

- No push, no remote (`.git/config` has no `[remote]` section and there are no
  remote refs), no GitHub, no Vercel.
- No keychain or git config changes, and no password or keychain prompts.
- `/Users/pat/projects/binarydrool` was never read or changed. Nothing outside
  this folder changed, except a build log in the session's scratch folder.
- I never started a dev server or a preview, and nothing is left running.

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
