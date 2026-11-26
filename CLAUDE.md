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
JavaScript (no TypeScript). Tests: `node --test` (built in, no extra packages).

- `npm run build` builds into `dist/`.
- `npm test` runs `test/*.test.js` in plain Node.
- `npm run local` builds and serves at http://localhost:4173. **That one is for
  the user, not for Claude.**

## Folder map

- `src/game.config.js`: every look and feel number (see Config below).
- `src/App.jsx`: the phases (painted frame → glide → world), the map key, the hints.
- `src/opening/`: lining up the 3D world with the painting (`align.js`).
- `src/frame/`: the painted portal frame (copied from the portal; its layers in `layers/`).
- `src/world/`: the 3D world (sand with the sector seams, the Gate column,
  orb, binary, rays, bits, water and dome, the player, post effects).
- `src/sectors/`: the 33 sectors (`sectors.js`), the disc's math (`geometry.js`,
  shared by the world, the maps and the tests), what's near (`nearby.js`).
- `src/progress/`: the unlock chain, sector states and saving (`progress.js`,
  plain JS), the live store React reads (`store.js`).
- `src/levels/`: each level's rules in plain JS (`lantern.js`) and the
  placeholder hologram shapes (`shapes.js`). The 3D side is in `src/world/`
  (`LanternScene.jsx`, `Holograms.jsx`, `Interact.jsx`, `materials.js`).
- `src/map/`: the legend map and the full map (SVG).
- `src/engine/`: the frame loop (`loop.js`), the quality ladder and GPU kinds
  (`ladder.js`, plain JS), the GPU check (`gpu.js`), the canvas hook
  (`FrameDriver.jsx`), live shared state (`live.js`), the `?perf` meter,
  `?dev` (`dev.js`), sound (`sound.js`).
- `test/`: Node tests: sectors, the ladder (with replays of real frame
  timings), progress and saving, and the puzzle solvers.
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
- Every shader is compiled under the painting (World.jsx warm-up). Quality
  steps change uniforms, not shader code (no recompiles mid-game).
- Keep `?perf` (target fps, real fps, pacing, missed beats, quality, GPU,
  pixel ratio, draw scale and size) working.

## Hidden switches

- `?perf`: the full frame meter. `?states` / `?states=all`: preview sector
  states (display only). `?dev`: click a sector on either map to jump there,
  plus a panel (reset progress, solve this sector, unlock everything).
  Without `?dev`, none of that exists for players.

## Tests

- `npm test` must pass with no failures. Every puzzle's rules live in plain
  JS under `src/levels/` (no three.js) and get a Node solver test that
  proves every layer can be solved. The unlock chain and saving have tests
  too; keep them passing when they change.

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
