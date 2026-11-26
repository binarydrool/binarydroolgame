# binarydroolgame

A first person 3D puzzle game, set inside a switched-off computer on the sea
floor, that teaches how computers really work, from one bit up to a running program.
It runs on the web, on desktops only (Chrome, Safari, Firefox), with mouse and keyboard.

## Where things are written down

- **`GAME_DESIGN.md` is the source of truth.** If code and it disagree, it
  wins (or gets updated on purpose). It holds the milestone checklist.
- **`SUMMARY.md` is the run log**, newest first. Every run adds its own
  section at the top, naming the model it used.

## Stack

Vite 8, React 19, three.js 0.187, React Three Fiber 9, postprocessing. Plain
JavaScript (no TypeScript). Tests: `node --test` (built in). Dev-only
packages: `glslang-validator-prebuilt-predownloaded` (the shader check) and
`gltfpack` (only for `tools/build-man.mjs`, which the game no longer uses).

- `npm run build` builds into `dist/`.
- `npm test` runs `test/*.test.js` in plain Node, including the shader
  check (`test/shaders.test.js`).
- `vite.config.js` points `three` at `src/engine/three.js` (three with a
  quiet `Clock` for React Three Fiber: THREE.Clock is deprecated).
- `npm run local` builds and serves at http://localhost:4173. **That one is for
  the user, not for Claude.**

## Folder map

- `src/game.config.js`: every look and feel number (see Config below).
- `src/App.jsx`: the phases (black while the world builds → the black
  fades, you stand at the landing spot facing north), the map key, the hints.
- `src/world/`: the 3D world (sand with the sector seams, the Gate column,
  orb, binary, rays, bits (`digits.js`), water and dome, the player in
  first person and the close views (`Player.jsx`, `closeView.js`), the
  laser (`Laser.jsx`), the surges (`Surges.jsx`), the sand's height in
  plain JS (`ground.js`), post effects).
- `tools/build-man.mjs`: Run 7's man model builder. Run 8 removed the man
  from the game (no model, no code); the tool stays, run by hand only.
- `src/sectors/`: the 33 sectors (`sectors.js`), the disc's math (`geometry.js`,
  shared by the world, the maps and the tests), what's near (`nearby.js`),
  the surge's straight path to the sector it opens (`surge.js`).
- `src/progress/`: the unlock graph (the beam spine: a sector can open
  several), sector states and saving (`progress.js`, plain JS), the live
  store React reads (`store.js`, with the veil that keeps just-unlocked
  sectors looking locked until the surge reaches them).
- `src/beam/`: the beam engine in plain JS (`beam.js`: the laser, mirror
  cubes, blockers, targets, the Gate letting it pass, the 9 s loop) and
  Act 1's beam spine with its solver and answers (`spine.js`).
- `src/levels/`: each puzzle's rules in plain JS: the Switchboard
  (`switchboard.js`, both bytes), the Pulley (`pulley.js`), the 4 lever
  dials and turntables (`dial.js`, `levers.js`), Act 1 as one live machine
  (`act1.js`: settings, the beam, receivers, the red loop, the Codex
  texts); where each puzzle's pieces stand on the sand (`layout.js`) and
  the placeholder hologram shapes, one per lesson (`shapes.js`). The 3D
  side is in `src/world/` (`SwitchboardScene.jsx`, `PulleyScene.jsx`,
  `TurntableScene.jsx`; shapes `switchboardParts.js`, `act1Parts.js`;
  shaders `switchboardMaterials.js`, `mirrorMaterial.js`; `Holograms.jsx`,
  `Interact.jsx`, `materials.js`, `Laser.jsx`).
- `src/sectors/sectors.js` also holds the beam map's PLAN (which lesson
  each sector holds; GAME_DESIGN.md section 6).
- `src/map/`: the legend map and the full map (SVG).
- `src/engine/`: the frame loop (`loop.js`), the quality ladder and GPU kinds
  (`ladder.js`, plain JS), the GPU check (`gpu.js`), the canvas hook
  (`FrameDriver.jsx`), live shared state (`live.js`), the `?perf` meter,
  the one link (`env.js`: dev tools on locally), sound (`sound.js`), what
  made a frame late for `?perf` (`busy.js`).
- `test/`: Node tests: sectors, the ladder (with replays of real frame
  timings), progress and saving, the puzzle solvers (`act1.test.js`: the
  Pulley, B, C, the second byte, the full aim, the loop, the beam map), the
  sand height and the one link (`world.test.js`), the frame garbage, and
  every shader compiled.
- `artifacts/`: a reference shelf (the portal's code and art). **The game
  never imports from it.**

## Config

Every look and feel number goes in `src/game.config.js`, with a plain comment
saying what it does and its units (meters, seconds, 0 to 1 ...). No magic
numbers in components. Code reads `config.*` directly.

## Frame rate and heat rules

- All drawing goes through one `requestAnimationFrame` loop (`src/engine/loop.js`),
  on the display's own beat. Never `setTimeout` or `setInterval` for animation.
- 60 fps at most. On 120 Hz screens draw every other refresh (even pacing).
- Auto quality ladder: high → medium → low at 60 fps, then low at 30 fps only
  as the last step. Step up carefully (long smooth stretch, trial, backoff).
- Everything moves on real elapsed time; shader times stay small (the clock is
  wrapped by whole 300 s loops).
- Nothing draws while the tab is hidden, while a canvas is idle, or below a
  900 × 600 window. Far things are culled (fog hides them anyway).
- Resolution first on the ladder (`performance.renderScales`), then effects,
  30 fps last. The GPU picks the start (`performance.gpuStart`).
- Every shader is compiled under the black (World.jsx warm-up). Quality
  steps change uniforms, not shader code (no recompiles mid-game).
- Keep `?perf` (target fps, real fps, pacing, missed beats, quality, GPU,
  pixel ratio, draw scale and size, the last step down and why, long task
  causes) working.
- Only many missed beats over time step down: a stall or a long task alone
  never may. The ladder is held before landing and while the map is open.
- No garbage per frame: no new vectors, colors, arrays, objects or
  closures in any frame's work (reuse). Numbers a frame changes live in
  objects' own fields (V8 boxes numbers handed to functions that aren't
  inlined); per-frame logic goes in plain JS so `test/frame-garbage.test.js`
  can run it 10,000 times and check the heap. New per-frame code notes its
  time for `?perf` (`note('world: ...', ms)` in busy.js).
- Never change a postprocessing effect's props mid-game (it rebuilds the
  effect and compiles its shaders): set values on the effect object.
- A puzzle gets a carved picture sign (no words) only if it needs one;
  every puzzle gets a flat sand pad and every piece sits on the sand's real
  height (`layout.js`, tested).

## Hidden switches (one link: `src/engine/env.js`)

- **Locally** (`npm run local` → localhost or 127.0.0.1) the dev tools and
  the full `?perf` meter are on by default: click a sector on either map to
  jump there (always facing north), the dev panel (reset progress, solve
  this sector, unlock everything, skip to the laser, fire the laser, aim
  the mirrors), and `?states` /
  `?states=all` previews. F hides or shows
  the meter. `?play` turns all of that off (test as a player).
- **Any other host** (the public site): no dev tools at all (`?dev` does
  nothing); the meter only with `?perf`.

## Tests

- `npm test` must pass with no failures. Every file with GLSL in it
  exports `SHADERS` (each program it builds, with its defines); the
  shader check builds them exactly as three.js does for WebGL 2 and
  compiles and links them with glslangValidator. A new shader file must
  list its programs there or the test fails. Every puzzle's rules live in plain
  JS under `src/levels/` or `src/beam/` (no three.js) and get a Node solver
  test that proves it can be solved. The unlock graph and saving have tests
  too; keep them passing when they change. The beam engine and the spine
  have their own tests (`test/beam.test.js`), and the frame updates a
  garbage test (`test/frame-garbage.test.js`).

## Hard rules (every run)

1. **No headless browsers** (no Playwright, Puppeteer, Chromium). Check only
   with `npm run build` and `npm test`. Never start a dev server or a preview.
   Leave nothing running when you finish.
2. **Never write or add anything to the keychain.** Never use git's
   osxkeychain helper, never run `gh auth login` or `gh auth setup-git`, never
   change any git config (global, system or local). If any password prompt or
   keychain popup appears, STOP and say so in the summary.
3. **No GitHub, no git remotes, no pushes, no Vercel commands** of any kind.
4. **Work only inside `/Users/pat/projects/binarydroolgame`.** Never read from
   or change `/Users/pat/projects/binarydrool`. The game never imports from
   `artifacts/`. **No npx.** All npm commands use
   `--cache /Users/pat/projects/binarydroolgame/.cache/npm`.
5. **Desktop web only** (Chrome, Safari, Firefox, mouse and keyboard).
6. **Every look and feel number goes in `src/game.config.js`** with a comment.

Also: commit locally only if a git identity already exists (never set one),
and never push. To check that there is no remote, read `.git/config` (no
`[remote]` section); `git remote` itself is denied in `.claude/settings.json`.
