# binarydroolgame

A first person 3D puzzle game, set inside a switched-off computer on the sea
floor, that teaches how computers really work, from one bit up to a running program.
It runs on the web, desktop and touch: on desktops (Chrome, Safari, Firefox) with mouse
and keyboard, and (Run 29) on phones and tablets with its own small touch controls.

## Where things are written down

- **`GAME_DESIGN.md` is the source of truth.** If code and it disagree, it
  wins (or gets updated on purpose). It holds the milestone checklist.
- **`SUMMARY.md` is the run log**, newest first. Every run adds its own
  section at the top, naming the model it used. (Run 27: Runs 1 to 26 moved
  to `docs/history/SUMMARY_runs_1-26.md`.)
- **`TEST_GUIDE.md`** is the play test checklist (its newest run's group
  first; section 1b: on a phone or a tablet).

## Stack

Vite 8, React 19, three.js 0.187, React Three Fiber 9, postprocessing. Plain
JavaScript (no TypeScript). Tests: `node --test` (built in). Dev-only
packages: `glslang-validator-prebuilt-predownloaded` (the shader check),
`sharp` and `fflate` (only for `tools/fetch-assets.mjs`), `ffmpeg-static`
(Run 29: only for `tools/cut-music.mjs`), the `@fontsource` fonts (bundled
through styles.css).

- `npm run build` builds into `dist/`.
- `npm test` runs `test/*.test.js` in plain Node, including the shader
  check (`test/shaders.test.js`).
- `vite.config.js` points `three` at `src/engine/three.js` (three with a
  quiet `Clock` for React Three Fiber: THREE.Clock is deprecated).
- `npm run local` builds and serves at http://localhost:4173. **That one is for
  the user, not for Claude.**
- (Run 29) `npm run phone` builds and serves the game on the home network
  (`tools/phone.mjs`: vite preview with host, the address printed) to open
  on a phone or a tablet. **Also for the user only, never for Claude** (it
  starts a server).
- (Run 29) The music: `public/audio/underboria-01.m4a` to `-10` (tracked),
  cut by `node tools/cut-music.mjs` (by hand, when the music changes) from
  `media/original/audio.m4a` (git ignored, never in the build); it writes
  `src/engine/musicList.js` (never edit by hand).

## Folder map

- `src/game.config.js`: every look and feel number (see Config below).
- `src/App.jsx`: the phases (black while the world builds → the black
  fades, you stand at the landing spot facing north), the map key, the hints.
- `src/world/`: the 3D world (sand with the sector seams, the Gate column,
  orb, binary, rays, bits (`digits.js`), water and dome, the player in
  first person and the close views (`Player.jsx`, `closeView.js`), the
  laser (`Laser.jsx`), the surges (`Surges.jsx`), the sand's height in
  plain JS (`ground.js`), post effects).
- `tools/fetch-assets.mjs` (Run 9): downloads the CC0 textures and the HDR
  (Poly Haven, ambientCG only; with node, never curl) into `.cache/asset-src/`
  and packs and compresses them with sharp into `public/assets/`. Run by
  hand only.
- `public/assets/` (Run 9): the CC0 texture strips (`machine_*.webp`: one
  2D array layer each for brass, patina, dark iron, rusty iron, stone,
  wood, rock; `sand_*.webp`), `env.hdr`, and `LICENSES.md` (every asset's
  source page and its CC0 license). Keep it under 12 MB in all. A new
  asset goes through the tool and gets a line in `LICENSES.md`.
- The Run 9 look, in `src/world/`: `assets.js` (loads and uploads the
  textures and the HDR under the black; `envPrefilter.js` sizes and tints
  the HDR), the shared **machine material family**
  (`switchboardMaterials.js` PART_FRAG: every machine piece, the ruins and
  rocks; parts in `switchboardParts.js` PART, ornate pieces in
  `ornate.js`), `lights.js` (the fixed lantern light slots and the beam's
  light), `particles.js` and `Particles.jsx` (the particle pool),
  `motion.js` (gears and gauge needles), `crystals.js` and `Crystals.jsx`,
  `furniture.js` and `Furniture.jsx` (grass, rocks, ruins, the scatter),
  `ambient.js` (every sector's ambient life), `useLanterns.js`.
- Run 10, Act 2's beam and lessons 5 to 10: `src/beam/branch.js` (the
  branch: the prism's spot in the loop's last leg, every stop's layout in
  order, the mirrors' solve, open and close, its legs), `src/levels/act2.js`
  (the live branch: the prism rising, mirrors turning, the beam growing and
  landing; the six levels' codex, solveLevel, skipToAct2), the rules
  (`honeycomb.js`, `liar.js`, `firstWords.js`, `ringLock.js`, `abacus.js`,
  `mirrorRails.js`), `act2Layout.js` (where their pieces stand: each faces
  the way you come in), `pieces.js` (the pieces shader's fixed sizes). The
  3D side: `src/world/act2Parts.js` (their shapes and the carved letters),
  `act2Kits.js` (each machine's kit), `BranchScene.jsx` (one generic scene
  for all six), `BranchExtras.jsx` (the prism, The Multiplier's
  placeholder receiver), `GateBands.jsx` (Ring 1's byte on the Gate),
  `laserStrips.js` (the laser's strips, both beams).
- Run 11, all of Ring 2 (lessons 11 to 16): the branch goes on round
  Ring 2 to Doors' placeholder receiver (`branch.js` STOPS: X, D, T, O, V,
  K, then Z; RUN10 and RUN11 name each run's six). The rules:
  `multiplier.js`, `darkRing.js`, `takeAway.js`, `overflow.js`,
  `vault.js`, `ringLock.js` (L and O), `ripple.js` (the adders' rippling
  sum rows); their places in `act2Layout.js`; the 3D side:
  `src/world/act3Parts.js` (their shapes), `act3Kits.js` (their kits;
  `kitTools.js` holds the kits' shared helpers), the same
  `BranchScene.jsx`; `GateBands.jsx` shows all four rings' bytes on the
  Gate (the bands plan, `gateBands.rings`). Take Away stands off its
  sector's middle (`middleOfSector`): the held loop's first leg runs
  through it.
- Run 12, Act 4 (lessons 17 to 22): the branch goes on from Ring Lock O
  through Ring 3 and out to Full Adder, then The Cipher's placeholder
  receiver (`branch.js` STOPS: G, P, S, N, C, F, then Z; RUN12 names
  them; GATED: the stops whose door, not mirror, opens: L, V, G, S). The
  rules: `logic.js` (the gates, read off 4 bit truth tables, and the
  combination a beat), `doors.js`, `poppyField.js`, `truthStones.js`,
  `oneCrystal.js`, `halfAdder.js`, `fullAdder.js`; their places in
  `src/levels/act4Layout.js` (it reuses act2Layout's exported helpers);
  the 3D side: `src/world/act4Parts.js` (their shapes, the glass rods
  `glassRod` / `glassPath` on select bits, the observatory pieces:
  telescope, armillary, starWheel, glassDome, etched tables),
  `act4Kits.js` (their kits), the same `BranchScene.jsx`
  (`act2Kits.js` hasKit: World mounts only stops with a kit).
- Run 13, lessons 23 to 27: the branch goes on from The Cipher (R1 S7)
  by **a fixed relay mirror** on the open sand (`branch.js` RELAYS,
  `config.cipher.relay`; drawn by `BranchExtras.jsx` Relay) to Ring Lock
  V (R3 S1), across the loop into Ring 4: The Clock (R4 S1), Light Jars,
  Addresses, then Instructions' placeholder receiver (R4 S4) (`branch.js`
  STOPS: Q, U, B, J, Y, then Z; RUN13 names them; GATED adds B: The
  Clock's shutter wheel lifts). Ring Lock V and The Clock stand off the
  loop's first leg (`ringLockV.shift`, `clock.shift`, world meters). The
  rules: `cipher.js`, `ringLock.js` (V), `clock.js`, `lightJars.js`,
  `addresses.js`; their places in `src/levels/act5Layout.js` (Addresses'
  8 glass rods from Light Jars: `rodPath`); the 3D side: The Cipher in
  `act4Parts.js` / `act4Kits.js` (with Ring Lock V's kit), Act 5's organ
  and engine hall in `src/world/act5Parts.js` (shared: ironPlate,
  bellows, flywheel with its piston, governor) and `act5Kits.js`. A kit
  that completes without a click (Light Jars' write lands on a beat;
  Addresses sees Light Jars' byte arrive) has `poll()`, read by
  BranchScene each frame.
- Run 14, lessons 28 to 32: the branch goes on from Instructions (R4 S4)
  by **a second fixed relay** (`RELAYS` 'I relay', `config.relayI`, x 0,
  z +86) to Loops (R4 S6), Choices (R4 S7), The Broken Program (R1 S8)
  and Ring Lock E (R4 S8) into **the Gate's receiver** (LAST 'Z' is now
  the Gate, GATE_ID: a brass ring round the column, BranchExtras.jsx
  Receiver; `gateReceiver`) (`branch.js` STOPS: I, Lp, Ch, Bp, E, then Z;
  RUN14 names them; GATED adds Ch: Choices' iron shutter lifts; their legs
  in aim at the mirror's face, FACE_AIMED: grazing turns). **The Broken
  Program stands 10° round Ring 1** (`brokenProgram.shift`, degrees) and
  **its sand pad moves with it**: `world/ground.js` PAD_SHIFT and
  `padCenter` (the sand's shader, crystals.js and ambient.js use them);
  Ring Lock E stands 4 m south west (`ringLockE.shift`). **The program
  engine** (`src/levels/program.js`: the run, a beat a line, the board's
  look; `programFx.js`: a program machine's look, no garbage) and the
  levels `instructions.js`, `loops.js`, `choices.js` (wheelLevel),
  `brokenProgram.js`, `ringLock.js` (E); their places in
  `act5Layout.js` (programLayout); the 3D side in `act5Parts.js` (the
  roll, hex wheels, the pixel board and bot, target boards, demo plinths,
  the Gate ring) and `act5Kits.js`. A kit may have `tick()` (BranchScene
  calls it every frame, drawn or not, with the time in `kit.t[0]`): Light
  Jars lands its write there, and a program completes there, by the
  Gate's clock wherever you are.
- Run 15, the Gate finale (sector 33): `src/levels/finale.js` (the gem
  cradle, the crown mirror's path (a notch a gem behind A's frame, the 7th
  over the top beam; A's cube stays at notch 6 for good), the word as
  light (a beat a bit), the finale machine (the cube taking the word, its
  petals, the jar), the final shot's path, the cradle's look;
  `finaleMachine` and `finalShot` are this visit's), `processor.js` (the
  processor: the memory wall of letters, its wheel level, its look and
  its flash's light), `program.js` (FLASH, 50: a run keeps its flashes; a
  5th stops it red), `gateLayout.js` (the cradle in the Pulley's frame,
  the processor off the landing view at 122°, 9.6 m, its rods in to a
  collar round the column's foot, the jar's spot, `gateKeep`: what the
  Gate's furniture and crystals keep off); the 3D side: `src/world/
  gateParts.js` (the cradle with the crown and its chain, the processor,
  the cube, the jar), `gateKits.js`, `FinaleScene.jsx` (one generic scene
  for the cradle and the processor), `Finale.jsx` (the finale beam: its
  own laser material and 2 strips, no light slots; the red spot; the
  cube; the jar and its note; the fog thinning in the final shot),
  `note.js` (the note: Caveat loaded and drawn once into a texture under
  the black, its small material warmed up), `GateBands.jsx` (FLASH_UNIFORMS:
  the flashed byte up the column, the same draw), `Player.jsx` (flies the
  final shot), `Sand.jsx` (the shot spreads it and brightens the floor).
  The one font: `@fontsource/caveat` (SIL OFL), in `public/assets/LICENSES.md`.
- Run 16, the Codex, the power ups, the Workbench, polish:
  `src/progress/codex.js` (**the Codex table**: 33 entries, one per
  sector, and 4 extras; its pages), `src/progress/cheatSheet.js` (the one
  page sheet's blocks, its tables and its column flow: the page budget,
  `config.cheatSheet`), `src/codex/Codex.jsx` and `CheatSheet.jsx` (HTML
  overlays: C, the map's button; `@media print` in styles.css prints only
  the sheet). The power ups: `src/levels/runStone.js` (TURN, the turn
  check), `wingStone.js` (x + 0011 = 1010), `powerLayout.js` (the stones'
  and the Workbench's places), `src/engine/fly.js` (**the walker**:
  walking, Run, Fly with its ceiling and keep outs, the map flight;
  Player.jsx runs it), the 3D in `src/world/powerParts.js`,
  `workbenchParts.js` and `powerKits.js` (mounted by `FinaleScene.jsx`
  through gateKits.js's `makeGateKit`). The Workbench's rules:
  `src/levels/workbench.js` (the readouts, the gates, the adder, the
  roll's run and FLASH, its look). The landing cue: `src/levels/landing.js`
  (read by BranchScene.jsx, BranchExtras.jsx and Sand.jsx). The shared
  engraving code (`world/act2Parts.js` stroke, carveText: rounded,
  bevelled strokes, chamfered glyphs; `config.carving`). The program
  drums stand on upright axles (`act5Parts.js` drumGeo). The test guide:
  `TEST_GUIDE.md` (the root).
- `src/sectors/jump.js`: exact map jumps (map point → the sand, pushed to
  the nearest free spot; Run 17: the processor, the cradle and the jar's
  spot are obstacles too). `src/sectors/obstacles.js` (Run 17): the one
  obstacle list (jumpObstacles plus the Gate's furniture) App.jsx, the
  dev panel and the tests share. `src/beam/legs.js`: the beam's legs
  (furniture, crystals and tests keep out of them).
- Run 17, the testing tools: `src/dev/walkthrough.js` (plain JS: **the
  40 steps** (Run 20: 48, each sector gate just before its lesson), TEST_GUIDE.md section 3's 38 then the two stones; each
  step's done(p), solve(p) through the real solve paths, its machine's
  layout; standFor: in front of it, facing it, `config.dev.walk`),
  `src/dev/nextStep.js` (the button's click: the branch grown at once
  (`act2.js` finishBranch), the move, the solve, step 37's fast forward
  (`live.openNote`, set by Finale.jsx) and step 38's shot). **The big
  map**: `src/map/bigMap.js` (plain JS: the view math, the plan of every
  footprint, tickMap (redraw or not, `st.now` set first), drawMap into a
  2D context; `RUN18_LAYERS`: Run 18's hills and element rings hook) and
  `src/map/BigMap.jsx` (the one canvas, the wheel, the drag, the click);
  `config.map.big`. The corner map (Maps.jsx LegendMap) opens it on a click.
- Run 18, the Gate fixes and the world upgrade (GAME_DESIGN.md 2c): the
  rings' bands are drawn by the Gate column's own shader (`GateColumn.jsx`
  reads `GateBands.jsx`'s BAND_UNIFORMS; GateBands draws nothing); the
  column's level of detail (`world/gateLod.js`); **the hills** in
  `world/ground.js` (groundAt, hillsAt, capAt under the beams; the frame's
  garbage free `groundInto(p)`), the same math in the sand's shader
  (`world/sandHeight.js` SAND_HEIGHT and CONTACT, shared with the tests);
  the beam legs it stays low under are baked into `world/terrainLegs.js`
  by `tools/bake-terrain.mjs` (run it again after a beam leg moves: a test
  checks); **the drifts and contact shadows** (`world/drifts.js`:
  footprints from the layouts, `sandAt` / `sandInto` = the hills plus the
  drifts, what you, the rabbit and the jester stand on; the 16 nearest
  slots; a scene's lanterns' `lightsOn` switches its footprints);
  `groundContact` (switchboardMaterials.js: a machine's contact shade and
  its harlequin band); **the four elements** (`world/props.js`: placement,
  the 70 m choice, their emitters; `Props.jsx`: one draw a kind; the
  sand's tints, ripples, pebbles, embers in `Sand.jsx`); the lanterns'
  bells (spin channels past 8 swing on `uWorldTime`, LIGHT_UNIFORMS);
  the Ring Locks' mask (`act2Parts.js` jesterMask); **the rabbit and the
  jester** (`world/critters.js` plain JS walkers and poses,
  `critterParts.js` their shapes, `Critters.jsx`); the big map's layers
  (`map/mapLayers.js`).
- Run 19, the second browser test's fixes (GAME_DESIGN.md 2d): the Gate
  column's bands as one ray of light and the processor's flashes as soft
  pulses (`GateColumn.jsx` bands() and flashes(), `config.gateBands.ray`
  and `seam`, `processor.flash`; `processor.js` writeFlash); the receiver
  ring's mount (`act5Parts.js` gateRingMount, `gateRingStruts`,
  `gateReceiver.mount`); the drums' odometer windows (`act5Parts.js`
  drumHousing, `drumWindow`, `drumLabel`, `program.window`; PART.pane, a
  window's glint only); the held loop locked to its aim for good
  (`progress.js` setAct1 refuses a locked loop, `act1.js` syncMachine and
  the frame's re-aim, `machine.reaimed` in ?perf); step 37's note opened
  from plain JS (`finale.js` jarReading, `JAR_OWNER`) and the finale's cues
  (`finale.js` finaleCue: the corner map's Gate pulse and jar mark in
  `Maps.jsx`, the chime and the jar's pulse in `Finale.jsx`,
  `finale.cue`); **the jester as a real character** (`critters.js`
  JESTER_BONES, his walker and jesterPose; `critterParts.js` buildJester:
  one SkinnedMesh; `switchboardMaterials.js` skinnedMaterial, SKIN_VERT;
  `Critters.jsx` binds the skeleton; the Ring Locks' masks removed);
  **the rabbit and its hints** (`critters.js` stepRabbit: alongside, the
  sit cone, rabbitAlert; `src/progress/hints.js`: every step's hint and
  hintFor; `src/progress/hintCard.js` and `src/codex/HintCard.jsx`: the
  paper card; Interact.jsx's per-usable `reach`); `warmCritters` (their
  rare branches run once at load, under the black, so V8 optimizes them
  before you see them); one more ladder step (`performance.lowScale`,
  0.7x low at 60 fps) and the game's own WebGL renderer string in ?perf
  (`gpu.js` rendererOf, `pace.webglRenderer`).
- Run 20, the pointer, the sector gates, the light installations
  (GAME_DESIGN.md 4, 6b, 2b): **the pointer** (`config.interact.reach`
  4.5 m; `src/engine/hoverRing.js`: the ring's size curve, its width
  strings made once, nearestUsable (the nearest hit wins and hides what is
  behind it); Interact.jsx sets `--ring`; the ring is CSS in styles.css).
  **The sector gates** (`config.fences`, `circuit`, `dwarves`): the rules
  in `src/levels/gates/` (`circuit.js` a tiny DC solver and the settings'
  digits; one file a puzzle: `closedLoop.js`, `seriesParallel.js`,
  `ohm.js`, `divider.js`, `diode.js`, `magnet.js`, `transistor.js`,
  `capacitor.js`; `index.js` PUZZLES, FENCE_SECTORS; `specs.js` each
  machine's board (where its parts and wires sit, their pieces);
  `look.js` the machine's frame look; `fences.js` **the fence plan** (the
  posts, the arch, the gate machine's and the jester's spots, the keep
  outs: fenceBlockers, outsideFences); `fenceLook.js` the strands' fade and
  the doors; `figures.js` the Codex's circuit drawings); the 3D side:
  `world/fenceParts.js` (the fence, one draw), `circuitParts.js` (a gate
  machine, one draw), `fenceKits.js` (their kits, mounted by
  FinaleScene.jsx through gateKits.js: 'fence:H' ...), `Fences.jsx` (the
  fences, their keep outs in live.blockers, the crackle, the dwarves),
  `dwarves.js` (plain JS: the dwarf jesters' walkers and poses on
  DWARF_BONES, the big jester's family) and `dwarfParts.js` (their
  shapes). New machine parts: PART.copper, PART.current (light running
  along a wire), PART.strand (a fence's strand of light), PART.glow (an
  installation's glass); `uVelvetA`, `uVelvetB` (the motley's velvets).
  The progress keeps `fences` (save version 11; a version 10 save is
  carried over with its solved sectors' gates open; solveSector opens a
  fenced sector's gate). **The light installations** (`config.installs`):
  `world/installs.js` (plain JS: the seeded plan, the keep outs, the
  instanced packs, the sand's pools: POOL_UNIFORMS, stepPools, their
  lights), `installParts.js` (12 kinds, each with its 4 element dressings:
  aElem), `Installs.jsx` (one instanced draw a kind, one draw of warm
  points, the pools, the lights, the keep outs); the sand's pool slots in
  `Sand.jsx`; obstacles.js includes them (soft keep outs: the big jester
  may juggle near one).
- Run 21, speed, the wedge gates, the installations rebuilt
  (GAME_DESIGN.md 13, 6b, 2b): **the warm up pass** (`src/engine/warmup.js`
  warmScene: every texture the materials hold and every skeleton's bone
  texture uploaded, everything drawn once with culling off, all under the
  black; `world/shaderNames.js` names each material after its SHADERS
  program; **the late guard** `late`/`stepGuard`, fed by FrameDriver.jsx,
  shown in ?perf: late compiles and late uploads since landing, which must
  stay 0); the sand's cost by quality (`qualityLevels.*.footSlots`,
  `spotSlots`, `sandDetail`: uniforms; no pool slots); the Gate machines'
  fine parts their own near draw (`world/splitGeo.js`). **7 gates** (The
  Vault's gone; `config.fences.keys`). **The wedge fences**
  (`levels/gates/fences.js`: the fence's line round its whole sector,
  posts never within `legClear` of a beam leg, the arch where the branch
  comes in; the keep out is the wedge: `wedgeZone`, `inWedge`,
  `wedgeOut` (the rabbit and the jester), the walker's own copy
  `pushWedge` in `engine/fly.js` (one shape a function: a shared one turns
  megamorphic and boxes), `outOfWedge` (jumps), `riseCheck` (set outside
  its arch); a fence stands once its sector opens: `fenceUp`, `fenceShut`;
  `nearFenceLine` keeps the props and the installations off the lines);
  `world/fenceParts.js` (posts' fine parts by aShow −2 and aPivot, the
  pieces shader's `uFine.y`; strands swelling far off, `uStrand`); the
  dwarves sit on the sand (`dwarves.js`). Save version 12. **The light
  installations rebuilt** (`world/installParts.js`: 11 kinds in the acts'
  machine language; `installLamps.js` their lamps and shafts, plain data;
  `installs.js` one a sector, the breath; `Installs.jsx` one instanced draw
  a kind, one draw of halos, one of soft shafts; lights.js `breath`: a
  light that breathes instead of flickering). Tests: `test/run21.test.js`
  (with `test/helpers/fakeGL.js`, the shader check's stand-in WebGL
  context, which can also report a program's uniforms).
- Run 22, loading, the south start, the walls of light, the parade, the
  spider (GAME_DESIGN.md 6b, 6c, 12): **the loading animation**
  (`src/engine/loader.js`: HTML and CSS only, put into index.html by
  vite.config.js's `game-loader` plugin, so it shows from the first byte;
  App.jsx hideLoader fades it with the black); World.jsx startLoads (every
  download at once). **The start** (`src/sectors/start.js` START,
  inStartView; `config.player.start`): near the far south wall, facing the
  Gate; `player.startDistance` is now **the Gate spot** (the old landing
  spot: its view north, the jar's facing, flights to the Gate's area keep
  using it). **The walls of light** (`src/levels/gates/walls.js`: the seam
  plan, shared seams one piece with two owners, rays, studs and their
  slots, each wall's look, writeWalls, the crackle's nearLiveRing;
  `src/world/wallParts.js`: ONE additive draw for every wall, ONE pieces
  draw for every stud, SHADERS; `config.fences.wall`, `fences.studs`;
  fences.js: on the seams, the gate spot is `fc.arch`, `open` is []).
  `tools/wall-cost.mjs` measures a shut wall's draws, vertices and pixels
  (run by hand). **The parade** (`world/dwarves.js` collectLook,
  joinParade, followDwarf, homeDwarf; Fences.jsx: their aim boxes and use;
  `progress.crew`). **The spider** (`world/spider.js`: its walker, gait,
  IK pose, warmSpider; `spiderParts.js`: its skinned shape, its laser's
  draw; `Spider.jsx`; `config.spider`; PART.gunmetal and PART.lens, the
  `uEye` uniform) and **the lives** (`config.lives`, `progress.lives`,
  `codex/Lives.jsx`, live.js lifeEvent). Save version 13. Tests:
  `test/run22.test.js` (its heap check runs before its spider and parade
  tests: their rare states make V8 re-optimize late).
- Run 23, the spider's sensors, the hangouts, the full walkthrough
  (GAME_DESIGN.md 6c, 6b, 2d, 13): **the spider** (`world/spider.js`: one
  speed, `spider.detect` by jesters collected, modes roaming / hunting /
  searching / aiming / tame / ridden, the laser lock `s.lk` (a typed array
  slot), the ride's capped stride; `world/gridPath.js`: **a grid path** round
  the keep outs (Dial's buckets, typed arrays, no garbage; the spider's and
  the big jester's own grids); `Spider.jsx`: no freeze in close views, the
  lock's glow (`codex/Lives.jsx` LockGlow) and tone (`sound.js` lockTone),
  tame and riding (`live.ride`, Player.jsx), the maps' marker
  (`live.spider`, Maps.jsx, bigMap.js drawSpider)). **The hangouts**
  (`world/hangouts.js`, `config.dwarves.hangouts`; dwarves.js idle there,
  collectable any time; `obstacles.js` adds them); **the big jester leads**
  (critters.js leadJester, presentJester, paradeJester; `jester.walker.lead`,
  `parade`). **The cheats** (`src/dev/cheats.js`: registerCheat, the steps'
  data, createCheatRun / stepCheatRun; each kit's `cheat()`, Act 1's handlers
  and plans in `world/act1Clicks.js`, the gate machines' `gatePlan`;
  `world/flashUniforms.js` so the gate kits load in Node) and **play the
  whole game** (`src/dev/playthrough.js` the director, `playEnv.js` the 3D
  side's world, `devPlay.js` its state, World.jsx DevDriver). 55 walkthrough
  steps (each little jester after his gate, the ride last). Save version 14.
  Tests: `test/run23.test.js` (with `test/helpers/kitCheat.js`, a branch
  kit's cheat in Node, and `test/helpers/playEnv.js`, the whole game in Node
  on fake time).
- Run 24, simpler creatures, no walls (GAME_DESIGN.md 2d, 6b, 6c, 13).
  **Removed** (the Run 20 to 23 entries above name them as history): the
  little jesters (`world/dwarves.js`, `dwarfParts.js`, `hangouts.js`,
  `config.dwarves`, the big jester's leading and parade), the lives
  (`codex/Lives.jsx`, `config.lives`), the hunting spider (its laser, lock,
  detection, taming, riding, map markers; `world/gridPath.js`), the walls of
  light (`levels/gates/walls.js`, `world/wallParts.js`,
  `tools/wall-cost.mjs`, the studs, the crackle, PART.strand's look and
  `uStrand`) and every keep out from the gates (fences.js fenceBlockers,
  closedFenceAt, outsideFences, riseCheck, wedgeOut, wedgeHas, outOfWedge,
  insideBlocker; fly.js pushWedge; the maps' fence lines). **The spider, a
  spy** (`world/spider.js` stepSpider, `config.spider.spy`: 25 to 50 m off,
  peeking from cover, still in the middle of your view, fleeing at 18 m,
  popping past a beam leg out of view; `spyLines` its capsules). **The
  rabbit plays** (`critters.js` PLAYS, startPlay, rabbitSpot;
  `config.jester.rabbit.play`; Critters.jsx its puff and bubble emitters).
  **The gate rule**: `progress.js` gateShut (makeSolid refuses a gated
  lesson until its gate is open), `levels/gates/wake.js` (each gate's surge
  in flight: WAKE, wakeGate, stepWake, waking), `world/Fences.jsx` (the 7
  gates' surges: Act 1's surge ribbon and program, one a gate built at
  load), Holograms.jsx's veiled look (`hologram.veiled`, `veiledColor`),
  `config.fences.surge`; fences.js keeps only the plan (where each gate
  machine stands, unchanged) and the gates' state. Save version 15; 47
  walkthrough steps. **The warm ups keep their stand-ins** (critters.js and
  spider.js `WARM_KEEP`): optimized code holds object shapes weakly, and a
  dead stand-in's shape threw away every optimized critter function at the
  first full collection. Tests: `test/run24.test.js`.
- Run 25, the walls back, the look, the sun and the moon (GAME_DESIGN.md
  6b, 2b, 2e, 13). **The walls of light stand from the start** round all 7
  gated sectors (`levels/gates/fences.js` fenceUp always true, fenceBlockers,
  closedFenceAt, outsideFences, riseCheck, wedgeOut, inWedge back;
  `levels/gates/walls.js` the plan: one continuous sheet a wall in columns
  `wall.segment` apart, `bounds` for culling; `world/wallParts.js` the one
  additive draw and the studs; `world/Fences.jsx`), until their gate
  machine is solved (the drain). The keep outs: the walker's own copy
  (`engine/fly.js` pushWedge), the critters' (`critters.js` pushWedge,
  hasWedge), the spider's (`spider.js` wedgePush, wedgeHit; never routed
  through a wall), jumps (`jump.js` insideBlocker, outOfWedge), flights
  (`fly.js` flightTo with the progress: flightCrosses, the long way round),
  the walkthrough (`standFor(step, obstacles, p)`). Run 24's veil is gone
  (no gateShut, no `wake.js`, no `fences.surge`). **The light installations
  are removed**; **the crystal garden** (`world/crystalGarden.js`:
  gardenPlan = the base crystalPlan, which the gate machines, the props and
  the rabbit still read, plus 2 or 3 clusters a sector; clusterLights: one
  breathing light a cluster in the lanterns' list, `lights.js` taken 1024).
  **The fog banks** (`world/shaders.js` fogBankAt, fogB, fogTau in the one
  applyFog; `world/fog.js` the drift and the tests' `bankAt` twin;
  `qualityLevels.*.fogSteps`); **the lasers' shafts** (`Laser.jsx` uShaft);
  **the cube's iridescent edges** (`uIris` in the machine family's lit
  glass, `finale.cube.iris`); **the hint card** (CSS: smoked glass and
  brass); **the map marker** (`map/Maps.jsx` YouMark, an SVG layer over the
  big map's canvas, `config.map.you`); **the note's heart** (`note.js`, no
  words); play the whole game pauses only on Esc. **The sun and the moon**
  (`world/sky.js` plain JS: the clock, bearings, phase, dimming, their two
  light slots; `world/skyParts.js` the one additive draw; `world/Sky.jsx`;
  `config.sky`; `lights.js` uSkyPos, uSkyCol, SKY_SLOTS 2, read in
  lanternLight). Save version 16 (`p.sky.t`: play seconds, saved quietly
  every 15 s and on pagehide). Tests: `test/run25.test.js`.
- Run 26, the last fix run (GAME_DESIGN.md 2b, 2d, 6c, 13). **The speed
  regression**: World.jsx slices the props' base clusters once
  (`baseClusters`; Run 25's slice in the render remade every prop's
  materials and buffers at every re-render: the late compiles); the branch
  machines' material keyed on `sector.level`; the late guard by program id
  (`warmup.js` lastProgramId, programsSince; `late.nameOf`, set by World.jsx,
  names a late program by the material drawing with it); the fog's hash has
  no sin, 2 samples at high, `applyFogB` (the banks worked out once).
  **`test/helpers/worldMount.js`**: the real World's Scene bundled with
  rolldown and mounted by R3F's createRoot on the stand-in WebGL context
  (frames by R3F's advance; `W.act(fn)` for changes from outside a frame):
  the warm up check runs it through every state. **The spider**
  (`config.spider.spy`: 15 to 30 m, flee 12, never 10; spots by a shut wall
  and beyond the jester, `live.jester` written by Critters.jsx; the Gate
  area's edge while you are in it; the Gate spot's view north in
  `spyLines`; `spider.lensGlow`: a beamMaterial sprite in Spider.jsx, no
  light slot; the plates' rim in PART_FRAG's gunmetal). **The shafts**
  (`config.beam.shaft`, Laser.jsx uShaft, uShaft2, uShaft3; `laserStrips.js`
  shaftAt is the shader's JS twin). **The jester leads** (`config.jester.lead`;
  `critters.js` state 4: startLead, stepLead, arriveLead; `world/leadPath.js`
  the distance field to the next step's machine round every shut wall,
  built by Critters.jsx when the goal or the walls change; `j.look` a typed
  array: V8 kept those fields tagged). Removed leftovers: the little jesters'
  spots as keep outs (`jump.js`, `config.fences.dwarf`, `dwarfKeep`; the
  plan's `seat` stays: it picks every gate machine's side), `insideMachines`.
- Run 27, dev tools hidden, the creatures and the walls, the look and the
  music, trimmed. **The dev switch** (`engine/env.js`: devState, onDev,
  setDev, createSecret, secretPress, loadDevTools; the dev chunk
  `src/dev/DevTools.jsx` with `src/dev/DevPanel.jsx`, `src/dev/PerfMeter.jsx`;
  App.jsx useDevTools and DevNote; see Hidden switches). **The one wall rule**
  (`levels/gates/wallRule.js`: WALL, wallHas, wallPush, wallCrossed,
  wallsCrossed; fences.js wedgeZone's seams sIn, sOut, d0x..d1z): the keep
  out and a step check on every move for you (`engine/fly.js` pushWedge,
  stepWalker's `m.cut`), the rabbit and the jester (`critters.js` keepOut's
  stepCut, sameSide, nearShutWall) and the spider (`spider.js` wedgeHit,
  wedgePush, crossesWall). **The spider's pop rule** (`spider.js` viewHalf,
  fogGone, hiddenAt, hiddenNow, awayFrom; `config.spider.spy.pop`,
  `fleeProbe`) and **its laser dot** (`spider.js` createDot, spiderDot;
  `Spider.jsx` one strip of `laserGeometry`, its own `laserMaterial`, the hit
  glow's `beamMaterial`; `config.spider.dot`; Run 29: replaced by its beam,
  spiderBeam). **The jester's way**
  (`world/leadPath.js`: a 2 m grid, machines blocked, the 4 m band
  `lead.wallKeep` × `lead.wallCost`, `goalFar`, `F.ms`; critters.js stepLead,
  arriveLead `lead.asideFrom`, `asideStep`; `walker.retry`). **The crystals**
  (Crystals.jsx: `crystals.frost`, `prism`, `edges`). **The big map** (Maps.jsx
  FullMap: "Underboria", the click outside via bigMap.js `inDisc`). **The
  brass panels** (styles.css `.brass-panel`, `.brass-button`). **The music and
  the mute** (`engine/sound.js`: one master gain, startMusic, setMuted,
  isMuted, onMute; `src/codex/MuteButton.jsx`; `config.sound`;
  `public/audio.m4a`, 203 MB, kept out of git by .gitignore; Run 29: moved
  to `media/original/`, the game plays its pieces). Trimmed:
  `tools/build-man.mjs`, `tools/gate-counts.mjs`, `gltfpack`, the `?states`
  preview, 23 unused exports, unused imports; `artifacts/` out of git (on
  disk only). Tests: `test/run27.test.js`, `test/run27c.test.js`
  (`test/helpers/worldMount.js` can load the dev chunk: `mods.loadDevTools`).
- Run 28, small fixes: the spider silent (its whir, `config.spider.whir`
  and sound.js `whir` gone); the sun and the moon never stop you (nothing
  that moves you reads `world/sky.js`); the music as early as the browser
  allows (App.jsx tries at landing; `sound.js` MUSIC_GESTURES and
  listenForMusic: every gesture on the whole page from the start); backing
  out of a close view straight along its line (`src/engine/backOut.js`
  backOutSpot, `config.player.backOut`; Player.jsx `m.was`). Tests:
  `test/run28.test.js` (the World mount bundles `src/dev/cheats.js` for it:
  `cheatOwners`).
- Run 29, the last edit before GitHub (GAME_DESIGN.md 1, 2b, 6c, 9b, 10,
  11, 13). **The beams**: the spider's dot gone (`config.spider.dot`,
  createDot, spiderDot); its soft red beam toward your chest while it
  watches you (`world/spider.js` createBeam, spiderBeam, warmed in
  warmSpider; `config.spider.beam`; `Spider.jsx` one laser strip, its own
  laser material); its lenses soft red (`look.eye`, `lensGlow.color`); one
  shaft look for every laser (`Laser.jsx` beamLook, `config.beam.shaft`).
  **The Codex** in brass and glass (`codex/Codex.jsx` on `.brass-panel`;
  `progress/codex.js` ALL numbered `n`, placeOf, entryView: Codex.jsx draws
  only that; the gate entries just before their lesson with a `where`
  line, `config.themes.*.word` the hints' wall words). **The music in
  pieces** (`src/engine/music.js` the player: two elements, the cross
  fade, pause on leave, the place in `music.placeKey`; `musicList.js`;
  `sound.js` wires it: LEAVE_EVENTS, BACK_EVENTS; `tools/cut-music.mjs`).
  **Phones and tablets** (`src/engine/touch.js`: TOUCH, decided at load,
  the gestures in plain JS: the ring, look, tap, long press, two finger
  tap, pinch, swipe, nearestPick's tolerance; `src/codex/TouchControls.jsx`
  the ring and the icons; Player.jsx and Interact.jsx `live.tapUse`, the
  close views' pickers (closeView.js, SwitchboardScene.jsx) at the lift,
  BigMap.jsx's pinch, Codex.jsx's swipe, MuteButton.jsx top right;
  `config.touch`; the walker's tf, ts, tk (fly.js); the touch start:
  `ladder.js` buildLadder(perf, dpr, touch.start), `quality.js`
  levelSettings(level, TOUCH); `tools/phone.mjs`). The scan's fixes:
  geometry never rebuilt on a quality step (Sand, Bits, GateColumn fixed at
  the starting quality), SectorLod garbage free, the bloom wrapper's rest
  args, the hologram's material made once, moving particle emitters
  followed every frame (`particles.js` slotOf). Tests: `test/run29.test.js`,
  `test/run29d.test.js` (the real World on the touch path, its own
  process: TOUCH is decided at load; the World mount's `touch` option and
  `mods.touch`).
- Run 30, the spider leads you into a dead end (GAME_DESIGN.md 6c).
  **The pockets and its way** (`src/world/pockets.js`, plain JS: the plan's
  2 m grid mask, the candidates' rays, each pocket's end spot and mouth,
  `buildPocketPlan` again when the walls change; the spider's way over the
  same grid, `beginWay`/`seedWay`/`stepWay` a few thousand cells a frame,
  `wayTo` its points; `config.spider.pockets`). **The lead, the watch at the
  end spot, the dart past you, never stuck** (`world/spider.js` chaseCheck,
  choosePocket, stepLead, stepEnd, planDart (gridDart on the grid, a
  berth round you, levels down to `dart.pinned`, the last one under a beam
  leg: `s.xl`), stepDart, heldUp, escape, slide; `config.spider.lead`,
  `dart`, `headway`; MODE lead, end, dart). The pop rule counts its size and
  never pops within `spy.pop.near` (hiddenAt; `spiderHidden` for the tests).
  `Spider.jsx` makes the plan and the way (createSpiderPlan, createWay),
  builds it on the walls' key (World passes `progress`) and hands both to
  warmSpider (the plan built twice more, a stand-in led and darting).
  **The spider's literal stays at 128 fields or fewer** (more and V8 makes it
  a dictionary: every number field read or write a heap number; Run 30's
  counts and dart points live in `s.dd`). Tests: `test/run30.test.js`.
- Run 31, the gate machines in order and "not yet" (GAME_DESIGN.md 4, 6b).
  A gate machine works at its turn (its sector no longer locked, its wall
  shut: `fenceKits.js` usable, as before). **A usable may have `waiting()`**
  (its turn not come: a gate machine before the beam reaches its sector,
  `fenceKits.js` k.waiting; a hologram not yet walked into, BranchScene,
  PulleyScene, TurntableScene, the Switchboard and the processor; the
  Switchboard after its first byte) **and `notYet()`** (the card, built only
  on the click): `world/usables.js` aimable is the aim check (enabled or
  waiting: the dot, the glow, the ring); Interact.jsx actOn is the one use
  for E, a click and a tap (its use, or the "not yet" card with a soft
  tick). The card is the rabbit's (`progress/hintCard.js`), owner and title
  `NOT_YET`; its text `progress/hints.js` notYetFor (GATE_PLACES, stepWhat:
  a Ring Lock is "a brass letter ring", firstLine: the walkthrough's next
  step and its compass way); Critters.jsx puts either card away (its own
  seconds and move); `config.interact.notYet`. The World mount
  (`test/helpers/worldMount.js`) keeps the window's, the document's and
  the canvas's listeners: `W.fire(where, type, e)` fires a real key, click
  or pointer event; `mods.usables`, `mods.hintCard`. Tests:
  `test/run31.test.js` (the whole game by the player's path in the real
  World), `test/run31t.test.js` (the touch path, its own process).
- Run 34, the start never hangs and the phone's taps: **the start guard**
  (`engine/loader.js` guardMain: an inline script first in index.html's head,
  written out from the function's own source; its note and Reload button
  styled in the head too; `window.__underboria` step, land, fail, hold) and
  **the time limits** (`engine/startGuard.js` timed, fetchBody, startStep,
  landStart, failStart, holdStart; `config.start.guard`): the textures and
  the HDR (`assets.js`), the column picture (World.jsx loadPicture, no
  useLoader), the digits' font (`digits.js`), the shaders' compileAsync
  (World.jsx WarmUp), a lost 3D context before landing (ContextWatch
  onLost), React's uncaught errors (`main.jsx` onUncaughtError). The phone:
  44 px finger targets round the 32 px icons (`touch.icon.hit`, `::before`),
  hover glows only under `@media (hover: hover)`, no backdrop blur over the
  canvas on a coarse pointer.
- **Number fields a frame writes (Run 22)**: one field of the spider's
  walker allocated a heap number on every write (a field V8 keeps tagged);
  a number a frame rewrites in place can live in a typed array slot
  (spider.js `s.v`). The sand's height for a new walker shape goes through
  a scratch of the player's foot's own shape (`{ x, z, y }`), so sandInto
  never turns megamorphic.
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
- `src/map/`: the legend map (SVG) and the full map (Run 17: its disc is the big map, one canvas).
- `src/engine/`: the frame loop (`loop.js`), the quality ladder and GPU kinds
  (`ladder.js`, plain JS), the GPU check (`gpu.js`), the canvas hook
  (`FrameDriver.jsx`), live shared state (`live.js`), the dev switch
  (`env.js`, Run 27; the frame meter itself is `src/dev/PerfMeter.jsx`),
  sound (`sound.js`) and (Run 29) the music player (`music.js`,
  `musicList.js`), the touch gestures (`touch.js`), what made a frame late
  for the frame meter (`busy.js`).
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
- Nothing draws while the tab is hidden, while a canvas is idle, or (on a
  desktop) below a 900 × 600 window. Far things are culled (fog hides them
  anyway).
- (Run 29) A touch device starts at 1x medium (`config.touch.start`): the
  same ladder down from there. Quality steps never rebuild geometry (the
  sand's cut, the bits' count, the column's sides are fixed at the start).
  The touch path's gestures are plain JS (`engine/touch.js`, heap tested);
  the desktop path must stay unchanged.
- Resolution first on the ladder (`performance.renderScales`), then effects,
  30 fps last. The GPU picks the start (`performance.gpuStart`).
- Every shader is compiled under the black (World.jsx warm-up). Quality
  steps change uniforms, not shader code (no recompiles mid-game).
- Keep the frame meter's full view (Run 27: the dev switch's meter, once called ?perf: target fps, real fps, pacing, missed beats, quality, GPU,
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
- **Fixed lights (Run 9)**: no three.js lights at all. Light reaches the
  shaders only through fixed uniform slots (`lights.js`: the nearest
  `lantern.slots` lanterns, and the beam's pieces): never a changing light
  count, never a define change. Fade or flicker a light by its value only.
  A new light source registers once (`addLights`, `useLanterns`).
- **Textures and the HDR (Run 9)**: every one is loaded and uploaded under
  the black (`assets.js`: the scene suspends on it; the warm-up calls
  `uploadAssets` before compiling). Materials read them through the shared
  `ASSET_UNIFORMS`; the quality ladder changes only `uTexBias` (a mip bias).
- **The machine material family (Run 9)**: every machine piece (and the
  sunken ruins, the rocks) is drawn by `PART_FRAG`; a piece says what it is
  made of by its part (`PART`) and turns by its spin channel (`uSpin`,
  `motion.js`). New machines reuse it (one more part, never a new shader
  per machine) and merge their pieces into a few draws. Run 10's machines
  are ONE draw each (`pieceMaterial`: body and moving pieces together;
  each piece turns, slides, shows or glows by its slot in the fixed
  `uPiece` / `uSel` arrays, `src/levels/pieces.js`); new machines from
  Run 11 on use it too (`act2Parts.js` asPiece, showIf, finish; Run 11's
  in `act3Parts.js`).
- **The Codex and the cheat sheet (Run 16)** are HTML overlays: no 3D
  cost while closed, no shader. While the Codex is open the ladder is
  held (`hold('codex')`), the mouse is freed and walking stops
  (`live.codexOpen`).
- **The finale beam (Run 15)** is not a third laser: it lights nothing
  (no light slots, no spark slot) and is drawn by its own instance of the
  laser material (the same shader, warmed up) with its own fixed 2 strips,
  pulsed by a uniform. The cube, the jar, the cradle and the processor are
  one pieces draw each.
- **Two lasers (Run 10)**: the Act 1 loop and the branch share the laser
  mesh, the beam's light uniforms (a fixed 8 pieces each) and the spark
  slots (0 and 1). A later act's beam extends the branch (more stops in
  `branch.js`), never a third laser without fixed slots for it. Run 11:
  the mesh has 8 strips for the loop and `branch.maxLegs` (16) for the
  branch (`laserStrips.js`); the branch's 8 light slots take only its legs
  near you (`writeBeam`'s `near`, `branch.lightRange`). More than 16 legs
  needs `branch.maxLegs` raised (the mesh, never a shader). Run 12: 19
  legs, `branch.maxLegs` 24. Run 13: 25 legs (24 stops and The Cipher's
  relay), `branch.maxLegs` 28. Run 14: 31 legs (29 stops and both
  relays, to the Gate's receiver), `branch.maxLegs` 36.
- **The heap checks (Run 12)** read each 10,000 frame window in chunks
  of 1,000 frames with a collection before each (a young-generation
  collection inside a reading hid garbage), and measure frame code
  apart from clicks and re-syncs: rare calls run in V8's unoptimized
  code, where every number is a new heap number, so mixed in they look
  like frame garbage (Run 11's 77.6 kB was that).
- **The sand you stand on (Run 18)**: per-frame code reads the height
  with `groundInto(p)` / `sandInto(p)` (p.x, p.z in, p.y out), never
  `groundAt` / `sandAt` (those box their numbers: fine at load and in
  tests). The height function is big: V8 needs some 60,000 calls to
  optimize it, so its heap checks warm up longer.
- **The sector gates and the light installations (Run 20)**: a fence, a
  gate machine and a dwarf jester are one draw each (the pieces material
  and the big jester's skinned material: no new program); the
  installations are one instanced draw a kind plus one draw of warm
  points; their light reaches the machines only through the lanterns'
  fixed slots (one light each in the list) and the sand only through its
  fixed pool slots (`installs.pools.slots`, uniforms). (Run 24: no fence
  or wall keep outs any more.) The critters' rare branches tier up late
  with more keep outs (the Run 18 and 19 heap checks warm 300,000 and
  500,000 frames; Run 19's takes the best of 5 rounds: the jester's walk
  has a few short allocating stretches).
- **Nothing uploads after the start (Run 21)**: three uploads a texture
  only at its first draw and makes a skinned mesh's bone texture then too:
  the warm up pass (`engine/warmup.js`) does both under the black and
  draws everything once. A texture made at runtime (a canvas, a data
  texture, a font drawn into one) is made before the warm up and never
  redrawn after landing. ?perf's "late compiles" and "late uploads" must
  read 0.
- **Shapes a frame function sees (Run 21)**: a frame function shared by
  walkers of different shapes (you, the rabbit, the jester) turns
  megamorphic and boxes numbers every frame once the others have run: give
  each walker shape its own copy (Run 21's pushWedge was one; Run 24: the
  rabbit's and the jester's sand height go through one foot-shaped
  scratch, critters.js FOOT).
- **The particle pool (Run 9)**: one instanced draw, a fixed pool, a fixed
  number of emitter slots (`particles.js`). Never spawn particles on the
  CPU or grow the pool at runtime: register emitters once (`addEmitters`),
  switch them with `setGroup`; the frame only fills the slots with the
  nearest ones.
- A puzzle gets a carved picture sign (no words) only if it needs one;
  every puzzle gets a flat sand pad and every piece sits on the sand's real
  height (`layout.js`, tested).

## Hidden switches (Run 27: the secret dev switch, `src/engine/env.js`)

- **Every dev tool is off for every player on every host**, localhost too,
  at every page load, never saved. No address switch exists any more
  (`?play`, `?perf`, `?dev`, `?states` do nothing).
- **The secret**: hold Shift and press `?` (or `/` with Shift held) three
  times within 2 s (`config.dev.secret`): every dev tool turns on, and the
  same again turns it off; never while typing in a field; a tiny brass note
  says "dev on" or "dev off" for 1.5 s.
- **What it shows** (all of it in the dev chunk, `src/dev/DevTools.jsx`,
  downloaded by a dynamic import the first time the switch turns on, about
  13 kB; its frame work runs through `devState.step`, World.jsx DevDriver):
  the dev panel (`src/dev/DevPanel.jsx`: **next step**, the whole game one
  click at a time, 47 steps from the real progress, you standing in front
  of each machine facing it; play the whole game (pause, next, 1x 2x 4x,
  stop; only Esc pauses); reset progress, solve this sector, unlock
  everything, the skips (to the laser, Act 2, Act 3 end, Act 4, Act 4 end,
  Act 5, the Gate), unlock power ups ("solve this sector" within 6 m of a
  stone does that stone), replay the finale, spider on/off, fire the
  laser, aim the mirrors), the frame meter (`src/dev/PerfMeter.jsx`, the
  full view; F hides or shows it), the close views' brass "cheat" button,
  and on the big map a crosshair with the world x and z and exact jumps (a
  click drops you there facing north; with Fly a Shift click flies). A
  player's Fly flight from the map works with the switch off.
- Turning it off stops whatever it runs (`devState.stop`).

## Tests

- `npm test` must pass with no failures. Run 31's tests (`test/run31.test.js`, `test/run31t.test.js`): the "not yet" texts at every walkthrough state (where the beam goes, the next step, the way; never a number, a setting or a Ring Lock's name); the real World from a fresh game: every gate machine says "not yet" by E (the dot and the ring on it, no close view), the card going after 8 s, a step or the next click; the whole game played to won, each gate at its turn by the player's path (the dot finds it first from the stand and round its front, E opens its close view, real pointer clicks solve it, its keep out gone), the step before each gate checked "not yet" naming that step, the Switchboard waiting for its second byte and the processor's hologram; nothing built, released or uploaded late; the aim check's heap check; (31t, its own process) the same by taps on the touch path (a long press turns a drum back). Run 30's tests (`test/run30.test.js`; Run 31: its pocket rebuild timed over 24 builds): the heap check over the lead, the end spot, the dart, slides; the pockets (each closed on three sides with a shut wall among them, open at its mouth, its end spot 4 m off every side, reachable on foot, off beam legs and machine fronts, the same for the same walls, gone with its wall, none with every wall drained, a warm rebuild under 20 ms); a chase leading to a pocket ahead, 10 to 18 m in front along the way, never across a wall, watching at the end spot (its beam on you), darting past never within 4 m to a stop outside the mouth, watching from there, no lead for 20 s; waiting while you lag; no pocket, the old flight; chased into every pocket, wall corner and the disc's wall (all shut, and mid game): never stuck over 1 s, no pop seen or within 16 m, never across or in a wall, on a beam leg only darting under one walled in; the pop rule's size and nearness; a 20 minute walk with chases; the warm up and the fast object. Run 29's tests (`test/run29.test.js`, `test/run29d.test.js`): the spider's dot gone, its beam toward your chest (0.8 m short, never into your eyes, walking to flying, only while it watches, fading, stopped by a machine, the column or a wall), its red lenses, one shaft look stronger and fuller but soft and round; the Codex's look, its 44 numbered entries with their places and where lines (the hints' wall words), never an answer before it is solved (against the real answers in every form), its foot; the music player with stand-in elements (pieces in order and looping, the next loaded 20 s ahead, the 0.5 s cross fade, only two fetched, never two playing but in the fade; every leave and return; the place across a reload and a piece change; muted silent), the pieces' sizes and rate, the cut tool's plan; the touch gestures (the ring, look, tap, long press, two finger tap, pinch, a third finger, swipe, the 22 px tolerance), their heap check, the touch start quality, the desktop path unchanged, the icons and page rules, `npm run phone` written; (29d, its own process) the real World on the touch path: the ring walks you, a drag looks, every quality step with no geometry rebuilt, nothing built, released or uploaded late. Run 28's tests (`test/run28.test.js`): the spider silent, the orbs never stopping you, the music at landing or the first gesture, every close view backing out along its line in the real World. Run 27's tests (`test/run27.test.js`, `test/run27c.test.js`): the dev switch (`world.test.js` too: off everywhere, Shift ? ? ?, never while typing), the dev code out of the main chunk's import graph, no address switch; the heap check (V8 optimizing on its own thread in the creature heap checks of runs 24, 26 and 27, so a busy machine never skews a reading); the one wall rule's step check against fine sampling; a 20 minute walk with every wall shut and a 10 minute one at mid game (the rabbit, the jester and the spider never inside a walled wedge or across a wall, the jester leading 3.5 m off every shut wall, the spider never popping in your view); the spider's laser dot (Run 29: moved to run29 as its beam); the jester's 2 m way and its rebuild time; the real World with the dev chunk loaded (nothing built or uploaded late); the leftovers gone; (27c) the crystals' frosted prism shader, the map's title and its click outside, the brass panels, the music only once you are in the world (Run 29: its pieces), the mute remembered and applied to all sound. Run 26's tests (`test/run26.test.js`): the heap check first (the spider by the walls and beyond the jester, at the Gate area's edge; the jester leading, waiting, arriving; the way walked); the warm up against the real World mounted in Node (`test/helpers/worldMount.js`) at every state (a walk over the disc, every quality level, close views, the map, the Codex, the sky's phases, everything unlocked, the whole game to won, the finale replayed: nothing built, released or uploaded after landing; every program named); the late guard by id; the props planned once; the fog's cost; the spider's 15 minute walk with every wall shut and its lens glow; the shafts (the density at the beam's height, their shape, 5 to 120 m); the jester never crossing a shut wall and leading to 8 steps' machines; the final check ("next step" to won with every wall drained in its turn, the held loop, saves 10 to 16) and the leftovers gone. Run 25's tests (`test/run25.test.js`): the heap checks first (the walls' looks and you along them, the fog's drift and every cluster's light, the sun and the moon); the walls from the start on every seam (one piece where two share a seam, under the beams, the gate machines where they stood), their look, the drain; no gap anywhere (walking, jogging, flying at every 3 m, every corner, every meeting point, the pinch points closed); no way in by a jump, a flight or next step, the critters never crossing; every step reachable on foot at every walkthrough state, every wall drained at the end, play the whole game at 1x through the walls; the veil gone and the gates' hints; save version 16; the installations gone, the crystal garden's rules and its lights (the slot count unchanged); the fog banks, the shafts, the cube, the card, the marker, the note, the note step; the sun and the moon (start bearings, counterclockwise, periods, the phase and its light, the clock saved, dimmed in the final shot); the warm up. Run 24's tests (`test/run24.test.js`): the heap checks first (the spy spider and the rabbit playing; the gates' waking); the spider's look with no laser, lock, lives, riding or markers; a 15 minute walk (never within 15 m, out of every keep out, beam leg, the Gate's area and both views north, mostly 25 to 50 m, still in the middle of your view, fleeing at 18 m, popping in after a jump); its spots by cover, never on a machine's front, its head tracking you; the rabbit over a long walk (within 15 m, behind or beside, every play, none twice in a row) and never under the dot while you aim; the little jesters and the walls gone (files, config, functions, shaders, map lines); the gate machines where they stood; each gated lesson veiled until its gate is solved, then working; the gate's surge and its waking; no keep out from any gate and every step reachable on foot; the gates' hints; the 47 steps; save version 15 with versions 12 to 14 carried over. Run 23's tests (`test/run23.test.js`, Run 24: its spider and little jester tests gone): every machine's cheat through its real handler (the branch kits from scrambled states too, the gate machines from every setting) and the whole game played at 1x, 2x and 4x to won. Run 22's tests (`test/run22.test.js`, Run 24: its walls, parade, spider and lives tests gone): the loading overlay (8 lamps counting in binary, injected into index.html, removed after the fade), the loads together, the south start's rules (the jar, the Workbench and the processor unchanged) and the warm up covering the spider. Run 20's tests (`test/run20.test.js`):
  the use reach and the hover ring's size curve (the nearest hit wins);
  every gate puzzle's one answer by brute force (no setting starts right,
  whole numbers); every fence and gate machine 3 m off the held loop,
  under the branch, clear of the receivers, crystals and lanterns, its
  posts on the sand, both stones inside a fence; the keep outs (you
  walking and flying, the rabbit, the big jester, jumps, flights, the
  walkthrough; open: you walk in through the arch); the walkthrough's 48
  steps (each gate just before its lesson, the held loop home and locked
  after each, a version 10 save carried on from the right step); the
  gates' hints (never their numbers, settings or orientations); the
  Codex's gate entries and the circuits table; the installations (1 or 2
  a sector, 3 or 4 at the Gate, all 12 kinds, no two neighbors alike,
  their dressings and moving parts; every one off the beams, the fences,
  the machines, crystals and props, on the sand; keep outs); the sand's
  pools (never over the slots, within 60 m, no pop); the instanced draws;
  and the heap checks over the new frame code. Run 19's tests (`test/run19.test.js`):
  the bands' readability from each Ring Lock (and the processor) as a
  ray of light, the pulses (8 soft, fading at both ends), the ring's four
  struts clear of every beam and the processor's rods, every drum's window
  showing only its front digit at every turn (from the close view and 25°
  off), the held loop home and locked after every walkthrough step (and
  nothing can un-aim it), the state after step 37, the finale's cues, the
  renderer string and the ladder's new step, the jester (no masks; one
  SkinnedMesh; his gait; over a long walk his 12 to 35 m range, never
  within 8 m, his acts, every keep out), the rabbit (alongside you; the sit
  cone, never under the dot while aiming, it stays until you move 1.5 m,
  it sits up when clicked), the hints (one entry a step, two levels, under
  20 words, none with its answer, each step's own hint at its machine,
  free, all listed in TEST_GUIDE.md section 7b), and the heap check over
  the new frame code (with a long warm up: rare branches tier up late).
  Run 18's tests (`test/run18.test.js`):
  the bands inside the column (no shell), the receiver ring and the
  beam's cap, the glass crystals, the column's level of detail (no pop),
  the baked legs equal the live ones, the hills (every pad flat, the
  Gate's mounds, the caps under every loop, branch and finale leg, real
  hills between, Fly's ceiling under the dome), the height function the
  same in ground.js and the shader, every base on the sand with the drift
  rule, the contact slots, every prop on the sand and off pads, beams,
  surges and the landing view, the props' 70 m choice, the rabbit and the
  jester over a long walk (out of every keep out, on the sand, the jester
  never within 6 m while he flees, never on the view north or in a beam),
  the rabbit's pop and sit, and the heap check over every new frame
  update. Run 17's tests (`test/run17.test.js`):
  the walkthrough (40 steps in order; all of them from a fresh game
  through the real solve paths: each standing spot free, on the sand, on
  the machine's front side facing it within use reach, the branch ending
  at the next stop; the end won, all 33 sectors solved, 7 gems set, both
  power ups; a second run does nothing; it picks up after a skip), the
  big map's view math (a map point to a world point and back, exact at
  zoom 1, 4 and 8 with a pan; zoom round the mouse; an exact jump), its
  plan (every footprint at its machine, the shifted ones too), and the
  heap check over its redraw check and its whole redraw (a 2D context
  that draws nothing). Run 16's tests (`test/run16.test.js`):
  the Codex table (33 entries, each its own sector, each id the one its
  solve writes), the cheat sheet's page budget with everything earned,
  the Run Stone's turn check (3 turns one way passes; 2.9, mixed, off the
  plate or too slow fail), the Wing Stone (0111 the only x), Fly's
  ceiling and keep outs at every height, the map flight (only to
  unlocked sectors, round the column, inside the dome, landing free),
  the stones on their pads and clear (the Vault's door swing too), the
  Workbench's readouts (every byte, every gate, every 4 bit sum, FLASH)
  and place, the prism's new spot with the branch past Honeycomb
  unchanged, the plaques' 9 cm and the wheels' 4.5 cm digits, the
  column's look past 106 m, the landing cue, save version 10, and the
  heap check over the new frame code (the walker, the flight, the
  stones' looks, the Workbench's look, the landing cue). Run 15's tests (`test/run15.test.js`):
  the cradle (a gem a click, 7 full, the count drops, saved), the crown
  mirror (a notch a gem, the 7th to the front at the beam's height,
  tipped to send it into the cube; its path clear of the held loop and
  the branch; the held loop home and locked with it up), FLASH and the
  processor's solver (only LOAD 4, FLASH, jump if zero to 5, ADD 4, JUMP
  1 of 16 × 6 × 16 × 6), the processor on the sand, off the landing view
  (all but its low rods and collar), the furniture, the crystals and
  every leg, the finale beam clear of every machine, the loop and the
  branch, the word a beat a bit and the cube taking it only with the
  crown up, the jar's spot, the final shot's path (inside the dome, off
  the column, under the cube, back where it began, skipped back), the
  right click wheels, save version 9, and the heap check over the new
  frame code. Run 14's tests (`test/run14.test.js`):
  the program engine (LOAD, ADD with its wrap, JUMP, jump if zero, the
  trail, the end and its rest, the sting, a run that never ends), a
  solver for each of the five (each answer the only one: Instructions of
  16 × 16 × 16 × 7 × 16, Loops of 16 × 16 × 16 × 5, Choices of 4 × 4 × 6
  × 6, The Broken Program's only single line fix, Ring Lock E by 4 on or
  22 back), the Light Jars fix (a write landed late still takes the beat
  after its pull), the new legs clear and live stop by stop to the Gate's
  receiver (31 legs, both relays), the Gate's furniture clear of the last
  leg, The Broken Program's moved pad and Ring Lock E's shift, exactly one
  loop crossing and four branch crossings (over open sand), the held loop
  home and locked with everything solved, the unlock graph, 7 gems, every
  piece on the sand, save version 8, the real hologram shapes, and the
  heap check over the new frame code. Run 13's tests (`test/run13.test.js`):
  a solver for each of the five (each answer the only one: The Cipher's
  key of 256, V by 21 on or 5 back, The Clock's 0110 of 16, Light Jars'
  3rd byte of 4 and the write on the next beat, Addresses' row 110),
  the new legs clear (with the relay) and live stop by stop to
  Instructions' receiver, Ring Lock V and The Clock 3.7 m off every loop
  leg, exactly two loop crossings (both on Ring Lock V to The Clock, over
  open sand, 15 m from every machine) and one branch crossing, the held
  loop home and locked with everything through Addresses solved, the
  unlock graph, 4 gems, every piece on the sand (Addresses' rods too),
  save version 7, the real hologram shapes, and the heap check over the
  new frame code. Run 12's tests (`test/run12.test.js`):
  the gates' tables, a solver for each of Act 4's six levels (each
  answer the only one), the branch's new legs clear and live stop by
  stop to The Cipher's receiver (off the Gate, other pads, machines,
  lanterns, crystals and Act 1's legs; the one crossing of an older
  branch leg over open sand), the held loop home with every machine
  standing and locked with Act 4 solved, the unlock graph, every piece
  on the sand, save version 6, the real hologram shapes, and the heap
  check over the new frame code (frame code alone; its clicks measured
  apart). Run 11's tests (`test/run11.test.js`):
  a solver for each of Ring 2's six levels (each answer the only one),
  the branch's new legs clear and live stop by stop to Doors, Take Away
  and the branch off the held loop (it still comes home and stays locked
  with Ring 2 solved), the unlock graph, 3 gems by Ring Lock O, the bands
  plan, every piece on the sand, the Wing Stone's spot, save version 5 and
  the heap check over the new frame code. Run 10's tests (`test/run10.test.js`):
  a solver for each of the six levels, the branch's legs clear and live
  (each solve extends it to the next receiver), the unlock graph through
  Run 10, every piece on the sand, the save, and the heap check over
  the new frame code. Run 9's tests (`test/run9.test.js`):
  the laser ends at the Pulley after it fires, map jumps, the act themes,
  crystals, the Gate's furniture and the scatter (on the sand, out of the
  beam's legs and the landing view), lanterns and the plaque, the
  turntables' new pieces, the environment's prefilter.
- Every file with GLSL in it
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
5. **Web, desktop and touch** (Chrome, Safari, Firefox; mouse and keyboard
   on a desktop, unchanged; Run 29: phones and tablets with their own touch
   controls).
6. **Every look and feel number goes in `src/game.config.js`** with a comment.

Also: commit locally only if a git identity already exists (never set one),
and never push. To check that there is no remote, read `.git/config` (no
`[remote]` section); `git remote` itself is denied in `.claude/settings.json`.
