# Game Design (source of truth)

This file is the source of truth for every run. If code and this file
disagree, this file wins (or gets updated on purpose). It describes the game
as it is; how it got here is in `SUMMARY.md` (Runs 27 to 29) and
`docs/history/SUMMARY_runs_1-26.md` (Runs 1 to 26).

---

## 1. What it is

- A **first person 3D puzzle game** (your eyes are 1.7 m up; no body is
  ever drawn) that teaches how computers really work, from one bit up to a
  running program.
- A **pre game to intro computer science**, for smart kids and curious adults.
- **Challenging, not a quiz.**
- **Web only, desktop and touch.** On a desktop: mouse and keyboard
  (Chrome, Safari, Firefox). (Run 29) On phones and tablets: small touch
  controls (section 11), landscape or portrait, at any size.
- **Its own website**, separate from binarydrool.com. Later, clicking the man
  on binarydrool.com sends you here (that link is built in the binarydrool
  project, not this one).

## 2. The world

- You are **inside a computer that has been switched off**.
- The **sea floor is the machine**. The **Gate** (the glowing portal from
  binarydrool.com, now a 3D round column you can walk around) is its heart:
  the clock and the processor.
- **Light is the signal**: light on = 1, light off = 0.
- Underwater everywhere: sandy sea floor, fog, light rays, floating bits,
  binary falling near the Gate.
- A **dome** closes over the world. A **spinning black cube** hangs at the
  top of the dome.
- No cutscenes, no long backstory. The world tells the story.

## 2b. Art direction and the acts' themes

- **As real as possible. Elegant old world: steampunk meets Mozart meets
  industrial**, sunk in the sea: ornate brass, curled filigree, rivets and
  bolts, pressure gauges with live needles, gears that turn, small organ
  pipes, steam valves and pipes, chains with real links, carved stone
  bases, old gnarly machinery. Lit by the water from above, warm lanterns,
  the crystals and the laser's red. The world is dark, as it should be.
- **Real materials**: free CC0 PBR textures (Poly Haven, ambientCG):
  polished brass, aged brass with patina, dark iron, rusty iron, carved
  stone, old wood, sea rock and the sand (`public/assets/`, each listed with
  its source in `public/assets/LICENSES.md`, made by
  `tools/fetch-assets.mjs`). One small CC0 HDR (Poly Haven,
  `industrial_pipe_and_valve_01`) is prefiltered once under the black and
  tinted by the water, so brass and glass reflect a sea world. Glass, the
  flames, the glowing engravings and the gauge faces are drawn by the shader.
- **One shared machine material family** (`world/switchboardMaterials.js`
  PART_FRAG): every machine piece says what it is made of (its PART); it
  keeps the dissolve (the hologram turning solid), the loop's red, the
  orb's light and the fog.
- **Each act has a theme and a crystal color.** Every level is built in its
  act's look: its theme, its crystals, the shared materials and its life
  (steam, gears, gauges, lanterns).

| Act | Lessons | Theme | Crystals |
| --- | --- | --- | --- |
| 1 | 1–4 | a sunken power station | red |
| 2 Signal | 5–8 | a hive and telegraph works | amber |
| 3 Arithmetic | 9–16 | a clockwork counting house | emerald |
| 4 Logic and Light | 17–24 | a glass and optics observatory | violet |
| 5 The Machine | 25–32 | an organ and engine hall | ice blue |
| The Gate | 33 | the heart: a column of light and water | pale gold and white |

- **Life in every sector**: one pooled particle system (one draw, one
  shader, a fixed pool) for steam puffs from valves, low drifting fog
  wisps, sparks where the laser hits, rising bubbles and glowing motes over
  the crystal clusters; flickering lanterns; turning gears. Every machine
  has it; every unbuilt sector has ambient life on its pad (wisps, a few
  bubbles, its crystals glowing). Only the nearest emitters wake (within
  70 m), so far sectors cost nothing.
- **Lanterns**: ornate brass and glass lanterns stand on the sand at every
  machine (two each; the Pulley also has a brass work lamp under its top
  beam). Their warm, flickering light lights the machine and the sand.
- **Light slots**: no three.js lights. A fixed 4 light slots
  (`lantern.slots`) reach the shaders: the nearest lights in the lanterns'
  list (lanterns and crystal clusters; the list has room for 1,024), plus
  the beam's pieces and the sun's and moon's two slots (section 2e). The
  light count never changes.
- **The Gate**: a little see-through, a real column of light and water;
  besides the drips on its edges, random drips of light run down its whole
  surface (many thin lanes, timed by a seeded hash: they look random, cost
  nothing and repeat on the clock's 300 s loop).
- **Round the Gate**: sea grass that sways, noise shaped rocks, the Gate's
  own pale gold crystal clusters, and sunken old world pieces: broken carved
  columns, fallen column drums, half buried brass pipes (bubbles rise out
  of them) and gears, an old valve wheel. Never in a beam's path, never
  blocking the Gate spot's view north (tested). A thinner scatter of rocks
  and sea grass across the whole disc travels with you like the sand (small
  enough to stay under the beam, never on a puzzle pad).
- **The crystals** (every act's and the Gate's, base and garden clusters;
  `world/Crystals.jsx`, `config.crystals`): thin obelisk crystals (tall,
  narrow, faceted) in same colored clusters, 3 round each sector's pad and
  9 round the Gate. They are **frosted prism glass** (uniforms only:
  `crystals.frost`, `prism`, `edges`): a satin surface, the water seen
  through them blurred and milky, a broad soft sheen instead of a mirror's
  highlight, a dispersed rainbow inside that turns with the view angle and
  the depth through each facet (the cube's thin film idea), soft bright
  edges and a soft inner glow (`crystals.glow` 0.78, a slow 9 s breath,
  ±12%). Only a quarter of the act's color stays in the glass
  (`prism.tint` 0.25).
  - **Their light**: every cluster is one light in the lanterns' list
    (`world/crystalGarden.js` clusterLights, `crystals.light`: 1.25 at
    5.5 m), in its act's color (the glass's rainbow never changes it),
    **breathing slowly** (its own seeded 6 to 10 s breath, ±8%, a whole
    number of breaths per 300 s; never a flicker or a flash).
  - **The crystal garden** (`crystalGarden.js` gardenPlan, `crystals.extra`):
    2 or 3 more clusters in every sector, 15 to 36 m from its pad: inside
    their sector, off pads, beam legs and Act 1's surge paths, the start's
    and the Gate spot's views north, the Gate's machines and the jar, every
    machine, lantern, stone, relay, gate machine and prop, every wall's
    seam, 7 m from any other cluster, on the sand. The gate machines, the
    props and the rabbit's sniffing spots read only the base clusters
    (`crystalPlan`).
- **The finale cube's edges are iridescent** (a thin film: the hue turns
  with the view angle and slowly along the edge and over time, soft oil
  slick colors: `finale.cube.iris`, the machine family's `uIris`).
- **Fog banks** (`config.world.fog.banks`): slow drifting banks across the
  whole disc, a 3D noise density field that is part of the world's one fog
  (`world/shaders.js` fogBankAt, fogB, fogTau, applyFogB: every material
  that fogs sees it). Thick low by the sand, thinning above 6 m, thinner
  near the Gate's area (to a quarter at its middle) so the way stays
  readable. They drift with the current and slowly change shape
  (`world/fog.js`, wrapping where the noise repeats: never a jump). A bank
  veils what lies beyond it; between banks the water is a little clearer.
  Cost: 2 noise samples along each sight line at high and medium, 1 at low
  (`qualityLevels.*.fogSteps`, a uniform: no recompile).
- **The lasers in the fog** (`config.beam.shaft`; `world/Laser.jsx` uShaft,
  uShaft2, uShaft3; `world/laserStrips.js` shaftAt is its JS twin for the
  tests): a laser's light shows as **real scattered light** only where a
  fog bank lies along the beam: the light a sight line gathers passing r
  meters from the beam, through the bank's density **at the beam itself**
  (its own point and height: 1.92 m for the held loop, 2.9 m for the
  branch), round and soft across (a soft inner glow and a halo out to
  1.05 m: `shaft.core` 0.2, `soft` 0.5, `coreShare` 0.45, `halo`; strength
  1.75), stronger looking along the beam (up to 2.4 times), no flicker,
  seen through the fog between you and it a little thinner
  (`shaft.fogLeft` 0.2), so it reads clearly as **a soft beam of light in
  the water from 5 to 120 m** (fading in from 1.5 to 5 m, never a wash of
  light over your eyes under the beam, and out from 115 to 150 m); never a
  solid tube. In clear water: only the thin core and its glow. (Run 29)
  **One look for every beam** (`Laser.jsx` beamLook): the held loop, the
  branch, the finale beam (warm white gold) and the spider's beam (section
  6c, at its own share) all take this one shaft, the same shader and
  uniforms.
- **The hint card** (the rabbit's; there is no other in-world card): dark
  smoked glass in a riveted brass frame with small filigree corners and a
  thin warm inner glow; its title in brass small caps, its text a warm gold
  serif (the Codex's). The same look (`.brass-panel`, `.brass-button` in
  `styles.css`) dresses the big map's side panel, (Run 29) the whole Codex
  and the cheat sheet's window (section 9b), and on a touch screen the
  brass icons and the move ring (section 11).
- **The map marker**: on the corner map and the big map you are a bright
  pulsing gold dot with a ring pulsing out from it and your heading arrow,
  drawn on top of everything (`map/Maps.jsx` YouMark, CSS animations; the
  big map's is an SVG layer over its canvas: `config.map.you`).

## 2c. The Gate's look, the elements, the hills, the sand

**The Gate.**
- **The rings' bands are light inside the column** (the column's own shader,
  `world/GateColumn.jsx`, reads `GateBands.jsx`'s BAND_UNIFORMS; GateBands
  draws nothing): see section 2d for how they read.
- **The Gate's receiver ring**: a slim brass band with a narrow glass
  strip; the strip glows warm red only round where the branch lands
  (`gateReceiver.glowReach`, the machine shader's `uEmitAt`), softly. Its
  mount: section 2d.
- **The beam's red light on surfaces is capped** (`beam.lightCap`); on
  metal most of it is a warm hot spot in the metal's own color
  (`beam.metalShare`, `metalSpot`), so brass stays brass. The Gate's
  sunken ruins and rocks have their own red (never the Act 1 machines').
- **Its cost**: the column's three cloud layers lose octaves the nearer you
  stand (`world.gate.lod`: fractional, so nothing pops), on top of the
  quality's own (`world.gate.octaves`: 11 value noise calls a pixel at high
  and medium; uniforms only); a pixel deep in the fog skips the clouds; the
  edge light's noise runs only where there is edge light; the column's
  level of detail is `world/gateLod.js`. The Workbench and the processor
  are drawn within `gateLod.machine` (40 m), their fine parts (lamps,
  carved digits) are their own draw within `gateLod.fine` (15 m;
  `world/splitGeo.js`). The binary rain is frustum culled and thinned by
  quality (0.65, 0.4 and 0.25 of its 70 columns). A quality step down taken
  at the Gate (within `gateLod.gateZone`, 45 m) steps back up after
  `performance.stepUpAwaySeconds` (20 s) smooth once you are elsewhere
  (still on trial).

**The four elements, one a ring** (`config.elements`, `world/props.js`,
`Props.jsx`, the sand's shader). Ring 1 (outer) WATER, Ring 2 EARTH, Ring 3
AIR, Ring 4 (inner) FIRE. The machines keep their act's look; the element
dresses the land round them, blending across the ring borders:
- **Water**: blue green sand, ribbed current ripples (taller, closer),
  swaying kelp (1.5 to 3.8 m), shells, small coral heads, slow current
  motes drifting round the ring.
- **Earth**: darker, richer sand with pebbles (near you), boulders and rock
  outcrops, fossil spirals and old roots half in the sand, silt slowly
  falling.
- **Air**: pale silvery sand, a light shimmer in its caustics, vents with
  rising bubble columns, drifting jellyfish (soft glowing bells, pulsing).
- **Fire**: warm ash dark sand with glowing ember cracks that breathe
  slowly (worked out within 55 m; not at low quality), hot vents puffing
  heat shimmer and sparks, charred rocks with ember cracks.
- Every prop kind is ONE instanced draw with a fixed pool, placed once in
  plain JS by a seeded layout (World.jsx slices the props' base clusters
  once, `baseClusters`): off every pad (3 m past its flat radius), off
  every beam leg (the held loop, the branch, the finale beam's level leg)
  and Act 1's surge paths by 3 m past its size, off the Gate spot's view
  north and the start's view, off the crystal clusters and the walls'
  lines (`nearFenceLine`), on the sand's real height. Only those within
  `elements.range` (70 m) go to the GPU (chosen again after a 6 m walk),
  thinned by quality (`qualityLevels.*.props`), shrinking away near the
  range's edge. The rigid props use the machine family's shader (parts:
  shell, coral, charred rock); kelp and jellyfish have their own small
  shaders (all compiled under the black). Their life is the particle
  pool's (its `drift` kind for the motes and silt).
- In the final shot the elements step back (`elements.shotKeep`), so the
  solved bits and LOVE still read from the dome.

**The hills** (`world/ground.js` groundAt, hillsAt, capAt; the same math
line by line in the sand's shader, `world/sandHeight.js` SAND_HEIGHT).
Dunes and rolling hills on the open sand between the pads, up to
`sand.hills.height` (4 m). Every pad stays flat (the hills rise only past
`padRadius + hills.padFrom`, over `hills.padEase`); the Gate's area keeps
its gentle mounds. **Under the beams the sand stays low** (`sand.caps`):
within 6 m of a held loop leg at most 0.3 m, of a branch leg 1.2 m, under
the finale beam's level leg 2.5 m, easing back over 10 m (a smooth
minimum, never above the cap). The legs are baked into
`world/terrainLegs.js` by `tools/bake-terrain.mjs` (run it again after a
beam leg moves: a test checks the file matches the live legs). Everything
stands on it: you, the scatter, the grass, rocks, crystals, lanterns, the
relays (their mirrors at the branch's height over the pads' level, their
masts on the sand), the cables, Addresses' rods and posts, the surges, the
jar, map jumps and flights, Fly's ceiling (the dome keeps clear of the
tallest sand). Frame code reads it with `groundInto(p)` / `sandInto(p)`.

**Sand drifts** (`world/drifts.js`): the sand banks up 15 to 25 cm
(`contact.drift` by kind) in a soft skirt about 1 m wide against the base
of every machine, lantern, stone, relay mast and the Gate column's foot,
part of the sand's height (`sandAt`: you, the rabbit and the jester stand
on it; the sand's vertex shader raises it from the slots). A machine's
footprint is a rounded rectangle round its layout's foot points; it fades
in while the machine is drawn (its lanterns' `lightsOn` switches it).
Every base touches the sand, buried at most the drift height, never
floating (tested).

**Contact shadows** (no shadow maps): the sand darkens softly under and
round each footprint, a little more on the side away from the light above
(the nearest `contact.slots` (16) footprints, by uniforms; fewer at lower
quality); the nearest crystal clusters get a small soft dark spot; every
machine darkens toward where it meets the sand (the machine shader, its
first `contact.aoHeight` meters). One helper, `groundContact`, every
machine.

**The jester's touches** on the steampunk:
- a harlequin band round every machine's carved stone base (diamonds in
  the jester's red, or Acts 4 and 5's and the Gate's lamp color, with
  black lacquer and fine brass lines; drawn by the machine shader on any
  stone face in `jester.inlay`'s height band: no vertices);
- small brass bells on every lantern's top, swinging a little (spin
  channels past the machine's 8, swung by the shader on `uWorldTime`).

## 2d. The column's light, the drums, the held loop, the creatures

**The column as a ray of light.** From far away the Gate column reads as
one tall ray of light (`gateBands.ray`: a pale white gold light that sees
little of the fog, brighter in the column's core than at its sides). A lit
bit is a **brighter, warmer stretch** of that light (`gateBands.color`,
`strength`: about 5× the ray); a dark bit is the ray's own light, never
darker. Each bit fades into the next over 25% of a band's height
(`gateBands.soft`); between bits only a very faint thin seam
(`gateBands.line`, never thinner than 1.2 pixels; `gateBands.seam`: 20%
dimmer near you, 13% far away), never a dark ring, still countable from
each Ring Lock. Near the Gate the column's clouds are its own light and a
lit bit glows warm in them. A band is about 21 px tall from Ring Lock L
(195 m), 19 px from O, 15 px from V, 7 px from E, with 88 to 99% of the
light left; a lit bit is 5 to 7 times the ray. The bands plan: section 6.

**The processor's flashes** rise up the column as **8 soft pulses of light
in a short train** (the top one the high bit; `processor.flash`,
`processor.js` writeFlash, GateColumn.jsx flashes()): each a glow with a
soft vertical falloff about 1.5 m tall, a dark bit a faint pulse so you
count 8; the train brightens in at the column's foot and fades out near
`flashTo`. Never a hard edged ring.

**The receiver ring's mount**: four fluted brass struts (`gateReceiver.mount`;
`act5Parts.js` gateRingMount, gateRingStruts) from the collar at the
column's foot up to the ring, each on a small carved stone plinth, with a
riveted clamp where it meets the ring, a small brass gear pair and a
turnbuckle; a thin cable runs up one strut. Part of the ring's one draw.
They stand at 70°, 160°, 250° and 340°: clear of the loop's leg through
the column (0° and 180°), the branch's landing (311°) and the processor's
rods (122°) (tested).

**The drums' odometer windows**: every upright program drum (the four
program machines, the processor, the Workbench: all built by
`programRoll`) sits in a brass housing (`act5Parts.js` drumHousing,
drumWindow, drumLabel) whose faceplate has **one window** showing only the
digit facing you (`program.window`; the digits narrowed to odometer digits,
`window.condense`, so a neighbor never shows from the close view or well
off to the side: tested at every turn). The window's glass is only a faint
diagonal glint (PART.pane). Hit boxes stay 15 cm.

**The held loop, for good**: once the loop has locked its settings are the
aimed ones for good. `progress.js` setAct1 refuses any change to a locked
loop, syncing a locked save always aims it (`act1.js` syncMachine), and if
anything ever traced a locked loop not coming home, the frame sets it back
home at once (the frame meter counts it: `machine.reaimed`). The crown
mirror is never in the loop's beam world, so it can't block it.

**The finale's cues, no words**: once the processor is solved a soft gold
chime, and the corner map's Gate pulses until the cube has opened; once
the jar lands its glow pulses and the corner map shows a small jar mark
beside the Gate until the note is read (`finale.js` finaleCue,
`finale.cue`; `Maps.jsx`, `Finale.jsx`).

**The white rabbit** (`world/critters.js`, `critterParts.js`,
`Critters.jsx`): one small soft white rabbit (about 0.35 m, one draw;
its legs, ears, head and tail are pieces), clearly white (its own small
brightness and a faint cool rim light, `rabbit.look`: no light slot), pink
inner ears and nose (PART.skin), dark eyes. Never saved, never in a close
view, hidden in the final shot.
- **It plays** (`config.jester.rabbit.play`; critters.js PLAYS, startPlay,
  rabbitSpot): while you walk it stays anywhere **3 to 15 m** from you,
  mostly behind or beside you (never straight ahead in your path), on spots
  of its own (a bearing off your back and a distance, kept in the frame of
  the way you go). Every few seconds it plays a little, one kind from a
  list (seeded, never the same twice in a row, 1 to 4 s each): **sniffs**
  at a crystal cluster or a lantern's foot, **chases** a drifting bubble a
  few hops (a bubble emitter of the particle pool), **digs** a little (a
  puff of sand from the pool), hops a quick **loop** round you or a prop,
  **rolls** on its back, sits up and **grooms**, a **binky** (a twisting
  jump). More than 12 m away it bounds back with long hops; past 25 m (a
  jump, a flight) it pops in nearby, out of view.
- **When you stop** it may keep playing near you, or (half the time) hop
  to a spot about 3 m from you (2.4 m if a machine you face is in the way)
  inside a cone 100° wide round where you look, a little to one side, else
  beside you, and sit facing you, ears twitching, now and then looking
  round or grooming. It stays until you have moved 1.5 m. It is **never
  under the center dot while you aim at a machine** (under it, it hops
  out at once). It keeps to the walker's rules (the column, every
  machine's circles, the disc's wall, every shut wall: section 6b) and off
  your sight line.
- **Click it** (the center dot on it within 6 m, E or a click; on touch a tap): it stops
  playing and sits up, its ears up, and its hint card (section 2b) shows at
  the bottom middle of the screen for 8 s, or until you move or click
  again (`src/progress/hintCard.js`, `src/codex/HintCard.jsx`).
- **The hints** (`src/progress/hints.js` hintFor, GATE_HINTS; every one
  listed in TEST_GUIDE.md section 7b): one entry per step of the game (the
  47 walkthrough steps: each lesson, each gate machine, the second byte,
  the loop's aiming, the cradle, the processor, the jar and its note, both
  stones), two levels each. Which: the step at hand where you stand, if it
  is there to do now (the first click a nudge, the next a stronger hint,
  then the stronger one again); otherwise the next step not done, as a
  way to go ("Head northeast. Look for …"). Plain short sentences under 20
  words, warm and a little playful. **Hints are free (no gems: all 7 still
  come from the main path) and never the answer** (never the byte, the
  setting, the letter, or a gate's numbers, settings or orientations: a
  test checks each against the real answers).

**The clockwork jester** (`world/critters.js` JESTER_BONES, his walker and
jesterPose; `critterParts.js` buildJester; `Critters.jsx`): a clockwork
jester about 1.5 m tall with his cap (`jester.walker.height`, under 1.7 m:
always under the beams), ONE SkinnedMesh on a small skeleton built in code
(hips, knees, ankles, shoulders, elbows, wrists, neck, head, his cap's
three points with brass bells, his wind up key, his wrench, three juggling
balls), polished brass ball joints, red and black velvet motley (`uVelvetA`,
`uVelvetB`), a porcelain face (half glad, half sad), pointed shoes; drawn
by the machine family's skinned look (`switchboardMaterials.js`
skinnedMaterial, SKIN_VERT). Never changes a puzzle, never saved, hidden in
the final shot.
- **His walk**: a real gait (the legs bend through each stride, the arms
  swing opposite, the body bobs, the cap's points bounce), a light sneaky
  skip now and then, a quicker skip to catch up when you pull away, smooth
  turns.
- **Roaming**: he stays findable, 12 to 35 m from you (`walker.near`,
  `far`), often crossing ahead of you where you can see him (his spots are
  picked ahead of you, mostly on your other side). Sometimes he stops at a
  machine and fiddles at its side or back (sparks, a tiny tick within
  9 m), juggles three brass balls on open sand, or peeks out from behind a
  machine at you, then skips off. You are a keep out to him: as you reach
  9 m he skips away (`flee` + `fleeMargin`), so you never get within 8 m.
  Never in a beam, on a machine's usable front, through a machine or the
  column, across a shut wall, or in the Gate spot's view north (squeezed
  there, he pops in elsewhere, out of view); after a jump or a flight (60 m
  off) he pops in 20 to 28 m away, out of view. A spot pick that finds
  nothing waits `walker.retry` (0.5 s) before he looks again.
- **Chased, he leads you** (`config.jester.lead`; critters.js state 4:
  startLead, stepLead, arriveLead; `world/leadPath.js`). Close on him for
  1.5 s within 30 m and he leads you to **the next step's machine** (the
  walkthrough's next step: its gate machine while its wall stands). His way
  is the walk you can really make: a distance field over the disc on a
  **2 m grid** (`lead.cell`), machines blocked, every shut wall's wedge
  blocked (grown by `wallPad`), every cell within `wallKeep` (4 m) of a
  shut wall `wallCost` (30) times as costly, the column and the disc's wall
  blocked; the way ends only on cells 4 m off every wall, within
  `lead.seed` (9 m) of the machine. Critters.jsx builds it when the goal or
  the walls change (roughly 8 to 19 ms; the cold build runs in the warm up
  under the black). He skips **9 to 16 m ahead** of you along it, his pace
  holding him there, **following the way from where he stands** (never
  straight across open sand, never back toward you), sliding out of the
  4 m band if you press him toward a wall, **glancing back** at you now and
  then; if you fall **more than 25 m behind** he waits, juggling, until you
  are within 18 m. He never lets you within 8 m. He arrives when the way's
  length or the straight distance to the machine is under `lead.arrive`
  (16 m): he **steps aside** 6 to 10 m, its spot tried round the machine
  from its far side (`asideFrom` 165° off the way back toward you, then
  `asideStep` 8° nearer your side at a time, both sides) until one is 4 m
  off every wall, and **juggles** there. After a lead he waits 8 s before
  he leads again, and none starts when you are nearly there. Once
  everything is done he roams as before. Where he is, the spider knows
  (`live.jester`, written by Critters.jsx).

**The warm ups** (critters.js and spider.js `WARM_KEEP`, `warmCritters`):
the creatures' rare branches (a play beginning and ending, a new spot, a
sit spot, a lead's turns) run at load under the black, so V8 optimizes them
before you see them, and their stand-ins are kept alive (optimized code
holds object shapes weakly: a dead stand-in's shape threw away every
optimized critter function at the first full collection).

## 2e. The sun and the moon

Two small glowing orbs, game made (no real world data): `world/sky.js`
(their clock, places, phase and light, plain JS), `world/skyParts.js`
(their draw), `world/Sky.jsx`; `config.sky`.
- **The sun**: warm yellow, 3 m across, a soft glow. **The moon**: pale
  blue white, 2.5 m across. Both float 18 m up over the middle of Ring 2
  (152.5 m from the Gate's middle).
- (Run 28) **They never stop you**: they are light and a picture only, with
  no keep out, collision or ceiling effect on you, the camera, a map flight
  or the final shot (nothing that moves you reads `world/sky.js`). Flying
  at any height passes through them; Fly's ceiling (`player.fly.ceiling`,
  14 m over the sand) is the same under them as anywhere and keeps you a
  little below them.
- **At a fresh game** the sun is at bearing 180° (south) over Ring 2:
  ahead of you as you stand at the start facing the Gate (between you and
  the Gate, 25° right of the straight line to it, since the start is 36 m
  west of due south), and the moon is across the Gate to the north
  (bearing 0°).
- **Both go round counterclockwise** as seen from the dome (from above,
  north up: south → east → north → west). The sun goes round once every
  60 minutes; the moon a little slower, once every 62.1 minutes (a real
  moon's day against the sun's: 24 h 50 m to 24 h), so it falls behind the
  sun and a whole cycle of phases takes about 29.6 hours of play.
- **The game's clock**: play time (it runs only while the game draws; a
  stall adds at most 0.5 s), saved in the progress (`sky.t`: every 15 s of
  play and when the page hides, quietly), so they carry on where they were
  when you come back. A reset puts them back where a fresh game has them.
- **The moon's phase** comes from the angle between them round the Gate:
  they start opposite (full); together it is new and fully dark (no glow,
  no light). Its lit side faces the sun, its terminator soft.
- **Their light**: each its own soft light, the sun warm yellow, the moon
  pale blue (× its phase), reaching about 90 m, never bright, through **two
  fixed light slots of their own** (`lights.js` uSkyPos, uSkyCol,
  SKY_SLOTS 2); the sand, the machines and the props see them
  (`lanternLight`).
- **Never in the final shot's way of LOVE**: both dim to nothing while the
  final shot plays and come back after. Their glow sees the fog thinner
  (`sky.fogLeft`), so they read across the disc as soft lights.
- ONE additive draw for both (a sphere and a soft halo each, placed by the
  shader from one fixed uniform array), compiled at the warm up; nothing
  made per frame.

## 3. The map

- A flat disc shaped like the **UN emblem map**: the Gate in the center plus
  **4 rings of 8 slices = 33 sectors**.
- Rings are numbered from the **outer edge in**: Ring 1 (outer) to Ring 4
  (next to the Gate).
- **Sizes**: the Gate area reaches 40 m from the center, then 4 rings 45 m
  wide each, so the disc's edge is 220 m out (`world.disc`). The invisible
  wall stands 1 m inside the edge.
- **Bit order**: in every ring, **slice 1 holds the byte's first (highest)
  bit** and sits **due north of the Gate**, straight ahead as you face the
  Gate from the south. The bits go **clockwise as seen from the dome**. So
  from above, the floor reads LOVE.
- **North** is slice 1's way. Every map is north up.
- **Sector names** use the level names for now (see Open questions).
- Sector borders are faint glowing seams in the sand along the ring circles
  and the 8 slice lines, like the UN map's lines: readable close up, gone in
  the fog far away.
- Each sector has a **state**: locked (dark and quiet), new (unlocked, not
  visited yet: pulses gold), open (you have been in it, not solved: a pale
  steady glow), solved (lit for good: gold for a 1 bit, cool blue for a 0
  bit). The floor, the seams and both maps follow the real state.
- **Each ring is one byte; each sector is one bit.** The rings spell **LOVE**
  in ASCII:

| Ring | Letter | Byte |
| --- | --- | --- |
| Ring 1 (outer) | L | 01001100 |
| Ring 2 | O | 01001111 |
| Ring 3 | V | 01010110 |
| Ring 4 (inner) | E | 01000101 |

- **The hidden first word is "I"**: the Switchboard's byte is 01001001, a
  capital I, so the whole game says **I LOVE**. It is never named either.
- **The floor reads LOVE whatever order the sectors are solved in**: each
  sector shows its own bit once solved (the beam opens them out of ring
  order, section 4).
- **Nobody tells the player the word.** When a Ring Lock's sector opens,
  its ring's 8 bits appear on the Gate column and the player reads the
  letter themselves.
- **The final shot**: the camera rises to the dome and looks down; the
  floor reads LOVE in binary (section 6, "The Gate (sector 33)").

## 4. Flow: the beam spine

- You **start near the disc's far south wall** (207 m south of the Gate,
  `player.start`), facing north toward the Gate (section 12). **The Gate
  spot** (10 m south of the Gate's middle, `player.startDistance`) keeps
  its own rules: its view north stays clear, the jar lands beside it, a
  flight to the Gate's area lands there.
- **The lantern is a lighthouse.** It is the glass orb of living light on
  top of the Switchboard in Ring 1 slice 1 (sector 1), straight ahead
  across the Gate. Its tall soft beam blinks with the byte and sees the fog
  as if it were much thinner (about half of it shows from the Gate, 195 m
  away), so your walk leads **out to the far edge**. From the Gate spot the
  column hides it; a few steps to either side and it shows. Not too bright.
- **The Gate's horizon glow**: a faint gold pillar of light over the horizon
  in the Gate's direction, seen from anywhere on the disc (once you are
  more than about 30 to 60 m out), so you can always find the center. It is
  part of the water color itself, so fogged things along that line glow
  the same.
- **The Switchboard is the light source from level 1.** Its panel holds a
  small round laser emitter (dark at first). Every later puzzle of Act 1 is
  a stop on the laser's path: **sectors open along the beam's path, not
  ring by ring**, and the lessons still build in order.
- **Act 1** (the beam spine; positions and answers tested in Node:
  `src/beam/spine.js`, `src/levels/act1.js`, `test/act1.test.js`):
  1. **The Switchboard** (Ring 1 slice 1): read a byte of light (the byte
     I, 01001001) and copy it onto 8 levers. Solving it opens **A**.
  2. **A, the Pulley** (Ring 4 slice 5: just south of the Gate): hang
     weights 8, 4, 2, 1 so the mirror cube rides to the carved number,
     **11** (8 + 2 + 1: binary place values). Solving it opens **B and C**
     (a surge runs to each).
  3. **B** (Ring 3 slice 8, upper left) **and C** (Ring 3 slice 2, upper
     right): a mirror cube on a turntable, turned by a **4 lever dial**
     (0 to 15 in binary, 22.5° a step). Turn the mirror to face the carved
     arrow in the sand (B: **3**, C: **10**). Both solved: a surge runs
     from the second one to the Switchboard, which **wakes**.
  4. **Back at the Switchboard**: its levers drop, its lamp goes dark, and
     the orb shows a second, faster byte, **01001100** (L, never named; 1
     beat a slot, the same green start). Matching it **fires the laser**
     from the small center light: straight through the Gate to A, at
     1.92 m, which is A's **notch 6**, not 11 (so it passes under A's
     cube, beside the notch post, into its brass and iron backstop).
  5. **Aim it** (live: the beam moves as you change things): A's weights to
     **6** (4 + 2) and A's own 4 lever dial to **5** send it to B; B's dial
     to **9** sends it to C; C's dial to **14** sends it home into the
     Switchboard's center light. Each leg has exactly one right setting
     (tested). B's and C's receivers (a glass band round each drum) and the
     center light glow and ring softly when the beam reaches them.
  6. **Hold it 9 s**: while the beam feeds back home the whole machine
     (the Switchboard, A, B and C) slowly turns red; at 9 s it locks solid
     red with a deep tone. Broken before, it fades back. Locked, it holds
     for good (the machines no longer move), pays **1 gem**, adds the Codex
     entry *"Light that feeds itself holds its state: that's how a computer
     remembers a bit."*, and **a brass and glass prism rises** beside the
     Switchboard and splits the branch off the held loop toward
     **Honeycomb (Ring 1 slice 2)** (no surge: the branch itself lands
     there; section 6).
- **The unlock graph** is one data table (`src/progress/progress.js`
  UNLOCK_GRAPH): a sector can open more than one sector. A new game starts
  with only the Switchboard new. Switchboard → A; A → B and C; the loop →
  Honeycomb; then the chain of section 6's beam map, to the Gate. Solving a
  sector makes everything it opens new. **In Act 1 a surge of light** runs
  from the puzzle to it (for the Switchboard: straight along the beam's
  line, through the Gate, to A: `src/sectors/surge.js`), and its hologram
  rises where the surge lands. **The veil** (`src/progress/store.js`): a
  just-unlocked sector keeps looking locked until its surge (or the branch)
  reaches it. **From Act 2 on the beam itself opens the next sector**:
  solving a sector turns its top mirror (or opens its blocker) and the
  branch reaches on, live, to the next sector's receiver; where it lands,
  that sector's hologram rises.
- **Holograms**: a new or open sector shows a glowing, flickering shape of
  its machine rising from the sand at the machine's own middle, facing the
  way you come in, seen through most of the fog (new ones glow gold, open
  ones sea-glass blue; `src/levels/shapes.js`: one per lesson; A: the
  pulley frame; B and C: a mirror cube on its turntable, slowly turning).
  **Walk into it (within 6 m) and it turns solid**: that is the puzzle.
  One shared cheap hologram shader for all; only near sectors and every
  new one are mounted, so far ones cost nothing.
- **Using things** (`config.interact`; `src/engine/hoverRing.js`,
  `world/Interact.jsx`): a tiny soft dot marks the center of the view.
  Things you can use glow softly when the dot is on them within **4.5 m**
  of your eyes (the rabbit 6 m: Interact.jsx's per-usable `reach`), and
  **a soft glowing ring forms round the dot**, gently breathing with a slow
  shimmer round its rim, its size telling the distance: small at 4.5 m,
  growing smoothly as you come closer, capped at 3 times that at 1 m
  (`interact.ring`; CSS, `--ring`; no 3D cost). The nearest hit along the
  dot's line wins and hides what stands behind it (nearestUsable). E or a
  click uses them. Every puzzle machine has a **close view**: E or a click
  glides the camera in, frees the mouse (a visible cursor) and you click
  its parts (a note at the bottom says what); Esc, E or a step glides back
  out: (Run 28) **straight back out along the close view's own line**, not
  back to where you clicked from, ending `player.backOut.distance` (2.6 m)
  in front of what it looks at, at eye height, still facing the machine, on
  free sand by the walker's rules (off every machine, the column and every
  shut wall by `backOut.clear`; if that spot is taken, on out along the same
  line, `backOut.step` at a time up to `backOut.far`, only then the nearest
  free spot) (`engine/backOut.js`, Player.jsx). A jump or a flight that
  ends a view (the dev tools) wins. The glide in is unchanged. The jar's
  note closing still plays the final shot the first time.
- **(Run 31) Not yet**: a machine you can see whose turn has not come (a
  gate machine before the beam reaches its sector, a hologram not yet
  walked into, the Switchboard after its first byte waiting to wake for its
  second, the processor's hologram) still takes the dot, its glow and the
  ring (a usable's `waiting()`, `world/usables.js` aimable), so you know it
  is a thing; E, a click or a tap on it shows **the hint card titled "not
  yet"** (the rabbit's card: the same look, size and place) with one plain
  line, never an answer (`progress/hints.js` notYetFor), and a soft dull
  tick (`interact.notYet.tick`). It goes after 8 s, when you move 0.6 m, or
  at your next E, click or tap (`config.interact.notYet`). A machine whose
  turn has come works as before: its first click opens its close view.
- **Solved sectors stay lit.**
- **The finale**: the beam's last stop is the cube at the top of the dome
  (section 6).

## 5. How it teaches and stays hard

- **No tutorials.** Each level shows something working and the player
  figures out the rule.
- After solving, the **Codex** unlocks the real name ("You just built a half
  adder"). It makes a **one page cheat sheet** (section 9b).
- **One play solves a sector.** The game ships with **no Master layers**;
  they are for after launch, and the save keeps room for them.
- **Limited parts and moves** in later puzzles, so clever answers win.
- **The map talks to itself**: answers and keys from one ring are needed in
  others (the Ring 1 key decodes The Cipher).
- **Real equations carved in stone**: 1011 + 0110 = ?, x + 0011 = 1010,
  multiply by shift and add, negative numbers.
- **Hints come from the white rabbit, free, never the answer.** Click the
  rabbit and its card nudges you (a second click, a stronger hint); away
  from the next step it points the way (a compass direction and what to
  look for). Every gem still comes from the main path (section 2d).
- **No game over.** Wrong answers just don't work. Nothing can hurt you.
- **A puzzle gets a carved picture sign only if it needs one** (no words: a
  stone plaque at its site showing the rule as pictures, never the
  answer). The Switchboard has none: the light on top is enough.
- **Every puzzle stands on a sand pad**: each sector's middle is a flat,
  soft pad of sand (`world.sand.padRadius` 8.5 m, `padEase`), and every
  stone, panel and piece sits on the sand's real height at its own spot
  (`src/levels/layout.js`, tested in Node to within 2 cm); the drifts rise
  against every base (section 2c).
- **Pacing**: early levels take minutes, late ones 30 to 45 minutes. A
  full run is 10 to 15 hours.
- **Every puzzle has a solver test that runs in Node**, so no level can be
  impossible.

## 6. The beam map: where the 32 lessons sit

The 32 lessons build in order (Signal, then Arithmetic, then Logic and
Light, then the Machine), but they sit **along the beam's path**, not ring
by ring. Every sector shows **its own LOVE bit** once solved (so the floor
reads LOVE whatever the order), and each **Ring Lock** stays in its own
ring. The chain below is the unlock graph in code (`src/progress/progress.js`
UNLOCK_GRAPH; the plan: `src/sectors/sectors.js` PLAN; the branch's stops:
`src/beam/branch.js` STOPS). R = ring, S = slice (S1 north, then clockwise
from the dome: S3 east, S5 south, S7 west). Every lesson is built.

| Sector | Bit | Name | Lesson | Opened by | Opens | Beam role |
| --- | --- | --- | --- | --- | --- | --- |
| **Act 1** | | | | | | |
| 1 (R1 S1) | 0 | The Switchboard | 1 bits and bytes | the start | 29 | source and receiver: the laser leaves its center light and comes home into it |
| 29 (R4 S5) | 0 | The Pulley (A) | 2 the Scale: place values 8 4 2 1 | 1 | 24, 18 | mirror (notch and turn); at the finale, the frame the crown mirror rides |
| 24 (R3 S8) | 0 | The West Mirror (B) | 3 the Pulse: 4 bits count 0 to 15 | 29 | (with 18) wakes 1 | mirror |
| 18 (R3 S2) | 1 | The East Mirror (C) | 4 Carved Numbers: a number into bits | 29 | (with 24) wakes 1 | mirror |
| (the loop) | | held 9 s at 1 | Light Jars' first taste | 1's second byte | 2 | the beam's first loop: a remembered bit, 1 gem |
| **Act 2: Signal** | | | | | | |
| (the prism) | | beside the Switchboard | | the loop | | splits the branch off the held loop |
| 2 (R1 S2) | 1 | Honeycomb | 5 hex: 4 bits a cell | the loop | 3 | mirror: its hex crystal turns and sends the branch east along Ring 1 |
| 3 (R1 S3) | 0 | The Liar | 6 parity: a 4 by 4 grid with parity stones | 2 | 4 | blocker: the grid of shutters stands in the branch; solved, it slides down and a fixed mirror sends the branch on |
| 4 (R1 S4) | 0 | First Words | 7 letters are numbers (ASCII) | 3 | 5 | receiver: a telegraph that punched DROOL; its relay mirror flips (the Run Stone stands here) |
| 5 (R1 S5) | 1 | Ring Lock (L) | 8 read L off the Gate | 4 | 13 | receiver; its mirror sends the branch inward; 1 gem |
| **Act 3: Arithmetic** | | | | | | |
| 13 (R2 S5) | 1 | The Abacus | 9 adding with carries | 5 | 14 | receiver: its top mirror turns once row 3 holds the sum |
| 14 (R2 S6) | 1 | Mirror Rails | 10 shifting doubles and halves | 13 | 15 | mirror: the rails lock and send the branch on |
| 15 (R2 S7) | 1 | The Multiplier | 11 shift and add | 14 | 16 | receiver: its top mirror turns once the right rows are in |
| 16 (R2 S8) | 1 | The Dark Ring | 12 negatives (two's complement) | 15 | 9 | receiver: its ring's shutters flip every bit; its top mirror turns at −6 |
| 9 (R2 S1) | 0 | Take Away | 13 subtract by adding a negative | 16 | 10 | receiver; it stands off the held loop's first leg, which runs through this sector |
| 10 (R2 S2) | 1 | Overflow | 14 past 255 wraps to 0 | 9 | 11 | receiver: a counter that wraps; brass weights (no gems) |
| 11 (R2 S3) | 0 | The Vault | 15 solve for x in binary | 10 | 12 | blocker: its door stands in the branch; open, the mirror inside sends it on (the Wing Stone stands here) |
| 12 (R2 S4) | 0 | Ring Lock (O) | 16 read O off the Gate | 11 | 19 | receiver; its mirror sends the branch inward; 1 gem |
| **Act 4: Logic and Light** | | | | | | |
| 19 (R3 S3) | 0 | Doors | 17 NOT, AND, OR | 12 | 20 | blocker: tall glass doors stand in the branch; solved, they swing open and the fixed mirror behind sends it on |
| 20 (R3 S4) | 1 | Poppy Field | 18 XOR (lights out) | 19 | 21 | receiver: its top mirror turns once all 12 poppies are lit |
| 21 (R3 S5) | 0 | Truth Stones | 19 find the hidden gate | 20 | 22 | blocker: a great round stone door stands in the branch; solved, it rolls aside |
| 22 (R3 S6) | 1 | One Crystal | 20 every gate from NAND | 21 | 23 | mirror: the great NAND crystal on top turns |
| 23 (R3 S7) | 1 | Half Adder | 21 1 + 1 with light | 22 | 6 | receiver: its top mirror sends the branch out across Ring 2 |
| 6 (R1 S6) | 1 | Full Adder | 22 chain adders across the sector | 23 | 7 | mirror: four stations across the wide outer sector |
| 7 (R1 S7) | 0 | The Cipher | 23 XOR decode with a Ring 1 key | 6 | 17 | receiver: its top mirror turns once the wheels read OPEN; its branch goes by a fixed relay mirror to Ring Lock V |
| 17 (R3 S1) | 0 | Ring Lock (V) | 24 read V off the Gate | 7 | 25 | receiver; it stands off the held loop's first leg; 1 gem |
| **Act 5: The Machine** | | | | | | |
| 25 (R4 S1) | 0 | The Clock | 25 sync to the Gate's pulse | 17 | 26 | blocker: a great shutter wheel in the branch (never the loop) stays shut until the tick matches the Gate's beat; it stands off the loop's first leg |
| 26 (R4 S2) | 1 | Light Jars | 26 memory: jars hold light | 25 | 27 | receiver: the Act 1 loop grown into a byte; its top mirror turns once the jars hold 45 |
| 27 (R4 S3) | 0 | Addresses | 27 choose which jar to read | 26 | 28 | mirror: its top mirror turns once the read register matches Light Jars |
| 28 (R4 S4) | 0 | Instructions | 28 hex opcodes move a pixel bot | 27 | 30 | receiver: its top mirror turns once the bot draws 9, 8, 4, 5; its branch goes by a second fixed relay mirror south of the Pulley to Loops |
| 30 (R4 S6) | 1 | Loops | 29 a program that counts | 28 | 31 | mirror: its top mirror, in a ring of small mirrors where a bead of light runs round |
| 31 (R4 S7) | 0 | Choices | 30 jump if zero | 30 | 8 | blocker: a great iron shutter in the branch lifts once the bot reaches the nest; 1 gem |
| 8 (R1 S8) | 0 | The Broken Program | 31 find and fix the bug | 31 | 32 | receiver: its top mirror turns once the bot draws the E; it stands 10° round Ring 1 toward slice 7; 1 gem |
| 32 (R4 S8) | 1 | Ring Lock (E) | 32 read E off the Gate | 8 | 33 | receiver; its mirror sends the branch into the Gate's receiver; it stands 4 m south west of its sector's middle; 1 gem (7) |
| 33 | | The Gate | the finale | 32 | | the branch ends in a brass ring round its column; the processor at its foot flashes L, O, V, E as a beam to the Pulley, off the crown mirror (lifted by the 7 gems in the cradle) up into the cube |

Seven sectors also have a **sector gate** (a wall of light and a gate
machine: section 6b): Honeycomb, First Words, The Abacus, Doors, One
Crystal, Light Jars, Loops.

**Notes.**
- **Ring Locks**: each opens when its act's other lessons are done and
  reads its ring's byte as light on the Gate column (not the floor), so it
  never waits for sectors of later acts. L is the byte the Switchboard's
  second play already showed (never named).
- **Gems (7 lift the crown mirror)**: the Act 1 loop and the four Ring
  Locks pay one each, and Choices and The Broken Program one each, so **the
  main path pays all 7**: 3 by Ring Lock O (the loop, L, O), 4 at Ring Lock
  V, 5 at Choices, 6 at The Broken Program, 7 at Ring Lock E. Every other
  lesson pays none. A gem is never spent to solve a lesson (Overflow has its
  own brass weights). Hints are free.
- **Power ups** (section 8): the **Run Stone** stands at the front right
  edge of First Words' pad (sector 4), readable once lesson 7 teaches
  letters; the **Wing Stone** at the left edge of The Vault's pad (sector
  11), solvable once lesson 15 teaches equations. Both optional.
- Each act's beam grows out of the one before (Act 2 splits the held loop's
  light; later acts add mirrors, blockers and receivers to it), so the
  light the player first held keeps feeding the machine.
- **The branch** (`src/beam/branch.js`, `src/levels/act2.js`): when the
  loop locks, a **brass and glass prism** rises out of the sand beside the
  Switchboard, on its east side, standing in the loop's last leg (C back
  home, **7.5 m** before the Switchboard's face, `branch.prismAlong`; on
  the pad; Honeycomb faces where it stood at 5 m, `branch.prismFaceAlong`,
  so the branch past Honeycomb's mirror keeps its line; the held loop
  passes through its glass at 1.92 m). It splits a second beam off the
  loop, **the branch**, which leaves the prism's top at **2.9 m**, high
  over every machine. It exists only while the loop is locked (and that is
  for good). Its path is STOPS' order: Honeycomb → The Liar → First Words
  → Ring Lock L (chords along Ring 1) → inward to The Abacus → round all of
  Ring 2 (Mirror Rails, The Multiplier, The Dark Ring, Take Away, Overflow,
  The Vault, Ring Lock O) → inward to Doors → round Ring 3's east, south
  and west (Poppy Field, Truth Stones, One Crystal, Half Adder: 99 m from
  the Gate's middle) → one long leg out across Ring 2 (between Mirror
  Rails' and The Multiplier's pads, 24 m and 44 m off them) to Full Adder →
  The Cipher → **The Cipher's relay** → Ring Lock V → The Clock → Light
  Jars → Addresses → Instructions → **Instructions' relay** → Loops →
  Choices → out to The Broken Program → Ring Lock E → **the Gate's
  receiver**: **31 legs** (29 stops and both relays), so `branch.maxLegs`
  is **36** (the laser mesh's strips, built once at the start; more legs
  need it raised, never a shader change). Never near the Gate (until its
  last leg), never over another sector's pad, clear of the machines, the
  crystals and the lanterns (all tested).
- **Each stop's top mirror is a thin mirror plate** (0.5 m, 10 cm thick:
  a chord round a ring turns only 45°, so the branch strikes at a grazing
  67°, which a cube would catch on its side). Unsolved, a sector's mirror
  is **turned away** (8 of its 16 steps: `branch.closedTurn`): its back,
  the receiver, catches the branch and its glass glows red. Solving the
  sector turns it (1.4 s) to its one right turn and the branch **reaches
  on live** (40 m a second) to the next receiver; where it lands, that
  sector's hologram rises (and the landing cue plays: section 9d). The
  blockers' mirrors never turn: The Liar's grid slides down, The Vault's
  door and Doors' glass doors swing open, Truth Stones' round door rolls
  aside, The Clock's shutter wheel lifts (its open hub lets the branch
  through), Choices' iron shutter lifts. Every machine **faces the way you
  come in** (toward the stop the branch arrives from), so the branch comes
  in over your head from behind you, into the top mirror. Where a stop's
  turn is small (24° at Instructions and Loops, 19° at Choices, 9° at Ring
  Lock E) its leg in aims at the mirror's face, not its middle (FACE_AIMED:
  a ray through the middle would meet the plate's edge first).
- **Sharp turns**: at Doors, Half Adder and Full Adder the branch turns back
  sharply (157° at Doors, 144° at the other two), leaving forward over your
  head toward the next stop; at Doors it leaves through the open doorway
  (the frame's posts reach over the branch's height and are in the beam
  engine: it passes between them, tested). 87° at Instructions' relay,
  164° back at The Broken Program. Choices' shutter stands in a riveted
  iron frame whose posts reach over the branch (it passes between them).
- **Off the held loop**: the loop's first leg (x = 0, the Switchboard to
  A, 1.92 m) runs through Ring 2 slice 1, Ring 3 slice 1 and Ring 4 slice
  1. So **Take Away stands 4.5 m west of its sector's middle**
  (`takeAway.shift`; the leg would run through its middle, and the C to
  Switchboard leg passes about 24 m east), **Ring Lock V 4.6 m west and
  2.5 m south** (`ringLockV.shift`), **The Clock 5.8 m east and 2.2 m
  south** (`clock.shift`), each piece at least 3.7 m off every loop leg
  (tested; the nearest are 4.1 m and 3.8 m), on its flat pad
  (`middleOfSector`), its hologram at the machine's own middle. **Truth
  Stones** stands due south, 45 m beyond the Pulley, every piece more than
  30 m off every Act 1 leg and well beyond A's backstop.
- **The relays** (`branch.js` RELAYS; drawn by `BranchExtras.jsx` Relay):
  fixed brass mirror masts on the open sand, always turned right (no
  puzzle; mirrors in the beam engine that never turn), one small draw each,
  shown once the sector before them opens, their rims glowing while the
  branch passes. **The Cipher's relay** (`config.cipher.relay`, x −80,
  z −100, Ring 3 slice 8's far side, 24 m past the West Mirror): a straight
  leg from The Cipher to Ring Lock V would pass 9 m from the West Mirror and
  cross the loop twice beside it; out of the relay the branch runs east
  over Ring 3, 24 m north of the B to C leg (both relay legs pass the West
  Mirror's middle 21 m and 24 m off). **Instructions' relay**
  (`config.relayI`, x 0, z +86, south of the Pulley's backstop, 23.5 m past
  the Pulley's middle, 21.5 m short of Truth Stones'): a straight Ring 4
  chord from Instructions to Loops would pass 4 m outside the Gate area
  and cross the loop twice there; out of the relay both legs pass 62 m from
  the Gate's middle and 17 m from the Pulley's.
- **The Broken Program stands 10° round Ring 1 toward slice 7**
  (`brokenProgram.shift`, degrees: 34.5 m along the ring, at x −161.8,
  z −113.3): a straight leg from slice 8's middle to Ring Lock E would run
  down slice 8 through The Dark Ring and the West Mirror. **Its sand pad
  goes with it** (`world/ground.js` PAD_SHIFT and `padCenter`, the same in
  the sand's shader, `crystals.js` and `ambient.js`), its hologram at the
  machine's own middle. **Ring Lock E stands 4 m south west of its sector's
  middle** (`ringLockE.shift`), so the leg in from The Broken Program passes
  the West Mirror's middle 13.9 m off and The Dark Ring's 23.9 m off; every
  piece of it at least 6.2 m off every loop leg.
- **Every crossing** (light passes light: the branch at 2.9 m over the
  loop's 1.92 m, or branch over branch; each over open sand with nothing
  within 2 m, tested):
  - over the loop: Take Away's leg out, twice (4 m behind its mirror, and
    40 m off its pad over the C to Switchboard leg); Ring Lock V to The
    Clock, twice (the first leg at x 0, z −86.1, and the B to C leg at
    x 2.3, z −75.9: Ring Lock V sits north of the B to C leg, The Clock
    south of it); The Broken Program to Ring Lock E over the A to B leg at
    x −62.2, z −50.8;
  - over the branch: Half Adder to Full Adder over Mirror Rails to The
    Multiplier (once); The Cipher to its relay over The Multiplier to The
    Dark Ring (x −127.9, z −59.6, 52 m from the nearest machine); Choices to
    The Broken Program over The Multiplier to The Dark Ring (x −123.6,
    z −69.9) and over The Cipher to its relay (x −120.2, z −66.1); The
    Broken Program to Ring Lock E over The Multiplier to The Dark Ring
    (x −117.1, z −85.4) and over The Cipher to its relay (x −105.8,
    z −78.3).
- **The last leg** runs from Ring Lock E into the Gate area, to **a brass
  ring with a glass band round the Gate column at 2.9 m** (`gateReceiver`:
  3.12 m from its middle; LAST 'Z', GATE_ID; `BranchExtras.jsx` Receiver),
  ending on the side facing Ring Lock E; its glass glows red when the branch
  lands. It is shown once Ring Lock E's sector opens. The Gate's rocks, sea
  grass, ruins and crystals keep clear of that leg (tested); the Gate
  spot's view north stays clear.
- **The held loop with everything standing**: traced with every branch
  machine and both relays standing as tall posts, it still comes home, and
  with everything solved it stays locked (tested).
- **The bands on the Gate** (the bands plan, `gateBands.rings`): when a
  Ring Lock's sector opens, its ring's byte fades in on the Gate column as
  **8 bands of light**, top to bottom (lit = 1), and stays. Each ring has
  its own place, stacked upward in the order the Ring Locks open, each
  shorter than the one below because you read it from nearer the Gate (the
  middle of each range is under 60° up from its own Ring Lock; you can
  look up 80°). They see very little of the fog, so each reads from its
  Ring Lock across the disc. Nobody names the letter.

  | Ring | Letter | Byte | Bands (m up the column) | Band height | Read from |
  | --- | --- | --- | --- | --- | --- |
  | 1 | L | 01001100 | 13 to 43 | 3.75 m | Ring Lock L, 197 m out (about 8° up) |
  | 2 | O | 01001111 | 46 to 70 | 3 m | Ring Lock O, 152 m out (about 20° up) |
  | 3 | V | 01010110 | 73 to 91 | 2.25 m | Ring Lock V, 107 m out (about 37° up) |
  | 4 | E | 01000101 | 94 to 106 | 1.5 m | Ring Lock E, 62 m out (about 57° up) |

  All four are drawn by the column's own shader (one draw), so at the
  finale the column reads L, O, V and E at once, bottom to top. The column
  is 124 m tall and holds its look to 108 m (fading out by 122 m).

### The lessons, by what they teach

#### Signal (what a bit is): lessons 1 to 8

| # | Name | What it teaches |
| --- | --- | --- |
| 1 | The Switchboard | On and off: read a byte of light off the lantern and copy it onto 8 levers. The light source of the beam spine. |
| 2 | The Scale | Place values: weights 8, 4, 2, 1 hit a carved number. Held by A, the Pulley. |
| 3 | The Pulse | Count up in binary: 4 bits count 0 to 15. Held by B, the West Mirror (its dial counts the turn). |
| 4 | Carved Numbers | Turn a number into bits. Held by C, the East Mirror (a direction counted, then set in bits). |
| 5 | Honeycomb | Hex: 4 bits fill one hexagon cell (hornets). B and C's 16 step dials are its first step. |
| 6 | The Liar | One stone in a 4 by 4 grid lies; its row and column parity stones find it. |
| 7 | First Words | Letters are numbers (ASCII): the telegraph's tape reads DROOL (a piece of "Binary Drool"); type it. |
| 8 | Ring Lock | Read the ring's byte off the Gate (L). |

#### Arithmetic: lessons 9 to 16

| # | Name | What it teaches |
| --- | --- | --- |
| 9 | The Abacus | Adding with carries. |
| 10 | Mirror Rails | Shifting doubles and halves. |
| 11 | The Multiplier | Multiply with shift and add. |
| 12 | The Dark Ring | Negative numbers (two's complement). |
| 13 | Take Away | Subtract by adding a negative. |
| 14 | Overflow | 8 bit overflow: past 255 wraps to 0 (brass weights, no gems). |
| 15 | The Vault | A wall of equations; solve for x in binary. |
| 16 | Ring Lock | O. |

#### Logic and Light: lessons 17 to 24

| # | Name | What it teaches |
| --- | --- | --- |
| 17 | Doors | NOT, AND, OR made of beams and crystals. |
| 18 | Poppy Field | XOR (lights out). |
| 19 | Truth Stones | Work out which hidden gate is inside a door. |
| 20 | One Crystal | Build every gate from NAND only. |
| 21 | Half Adder | 1 + 1 with light. |
| 22 | Full Adder | Chain them; add two numbers with beams across the sector. |
| 23 | The Cipher | XOR decode a message using a key from Ring 1. |
| 24 | Ring Lock | V. |

#### The Machine: lessons 25 to 32

| # | Name | What it teaches |
| --- | --- | --- |
| 25 | The Clock | Sync to the Gate's pulse. |
| 26 | Light Jars | Memory: a jar holds light after the beam is gone; build one byte. (Act 1's 9 s loop is its first taste.) |
| 27 | Addresses | Choose which jar to read. |
| 28 | Instructions | Hex opcodes (LOAD, ADD, JUMP) move a little pixel bot. |
| 29 | Loops | A program that counts. |
| 30 | Choices | Jump if zero walks the bot through the hornet maze. |
| 31 | The Broken Program | Find and fix the bug. |
| 32 | Ring Lock | E. |

### The Gate (sector 33): the finale

Program the Gate's processor to flash the 4 ring bytes, L, O, V, E, as
light from the column to the Pulley, onto the crown mirror the 7 gems
lifted, and up into the cube at the top of the dome. The cube stops
spinning and opens; a jar sinks through the water and lands at the Gate.
The note inside shows only **"♥"**, a heart drawn by hand (no words).
Then the final shot. Rules in plain JS: `src/levels/finale.js` (the
cradle, the crown's path, the word as light, the cube, the jar, the final
shot; `finaleMachine` and `finalShot` are this visit's; jarReading,
`JAR_OWNER`), `src/levels/processor.js` (the processor),
`src/levels/program.js` (FLASH); places: `src/levels/gateLayout.js`
(`gateKeep`: what the Gate's furniture and crystals keep off); shapes:
`src/world/gateParts.js`; kits: `src/world/gateKits.js`; the 3D:
`src/world/FinaleScene.jsx` (the cradle and the processor),
`src/world/Finale.jsx` (the beam, the red spot, the cube, the jar),
`src/world/note.js` (the note); tests: `test/run15.test.js`.

- **The crown mirror, and why the cube stays.** The held loop must never
  break: A's mirror cube stays at **notch 6 for good**. The 7 gems lift a
  **second mirror** instead: **the crown mirror**, a thin mirror plate in a
  brass bezel, on its own iron chain. It rests low **behind the frame**
  (0.62 m up, 0.62 m behind the posts, away from the Gate) on two brass
  rails. Each gem set rides it **one notch** up its rails (6 notches behind
  the frame, to 4.9 m); the 7th takes it **over the top beam** (along a
  curved rail, through 5.35 m) to the front, where it hangs at the finale
  beam's height (4.52 m) and **tips up 37°** to face the cube. Its chain
  runs from a sheave on a brass gantry over the top beam (5.75 m), its
  links running as it rides; the Pulley's wheel and gears turn with it.
  Its whole path keeps **0.88 m** from the held loop and **16.6 m** from
  the branch (tested: at least 0.35 m), and with it up (or anywhere on its
  path) the held loop still comes home and stays locked (tested).
- **The gem cradle** (a carved stone pedestal beside the Pulley, 2.6 m to
  its left as you face it from the Gate): a brass ring of **7 sockets**,
  leaning toward you, shown once sector 33 is new (the branch has landed in
  the Gate's receiver). A close view; **each click sets one gem**: the gem
  count drops by one, the socket glows with the gem's pale gold light, the
  crown rides a notch. No gem to set: a dull tick. Gems set stay set
  (saved). The 7th: a chime, and the crown goes over.
- **The processor** (sector 33's puzzle): a brass and carved stone console
  at the Gate's foot on the side facing the Pulley (122° round from north,
  9.6 m from the middle: off the Gate spot's view north), its 8 glass rods
  running low along the sand (0.22 m) into **a brass and stone collar
  round the column's foot** (0.32 m tall). When the branch lands in the
  Gate's receiver, sector 33 is new and **its hologram rises at the Gate's
  foot**; walk in (2.6 m) and it turns solid. ONE draw, Act 5's organ and
  engine hall look (organ pipes, bellows, a flywheel and piston, a gauge,
  gears, steam, two lanterns), its close view as the program machines'.
  - **It runs the program engine with one more opcode: 50 FLASH** (its
    number is punched 0): it sends the byte at memory address A up the
    column as light: that memory row's brass shutter swings open, its
    glass rods glow with its bits, and its byte rises up the column as 8
    soft pulses (section 2d; 0.7 m to 11.5 m in 2.2 s).
  - **The memory wall**: 16 rows of 8 lamps, address 0 at the top, each
    address carved as 4 dots (filled = 1), a pointer lamp on the row
    register A points at. Each row holds a capital letter's ASCII byte:
    **0 E, 1 I, 2 D, 3 R, 4 L, 5 A, 6 W, 7 N, 8 O, 9 S, A T, B H, C V,
    D G, E K, F U**. The player matches rows against the four rings' bands
    on the column.
  - **The flash register**: the bytes flashed this run, in order, as rows
    of 8 lamps (up to 4; a 5th flash clears it red: the run stops, like a
    sting, and reruns).
  - **The roll has 5 lines**, opcodes punched: **LOAD, FLASH, jump if zero,
    ADD, JUMP**; the player sets the four numbers (LOAD and ADD 0 to F, the
    jumps 0 to 5, the end stop). It completes when a run flashes **exactly
    L, O, V, E and ends**: **LOAD 4, FLASH, jump if zero to 5, ADD 4, JUMP
    1** (14 50 45 24 31: A = 4, 8, C, 0 wraps to 0 and the jump if zero
    lets it out; the only one of 16 × 6 × 16 × 6 = 9,216 settings:
    tested). It completes by the Gate's clock the beat its run ends (15
    beats). Codex: *"You just ran the whole machine: memory, a loop and a
    choice, all in light."*
- **The finale beam.** Once the processor is solved, its word runs as **a
  beam of light** (warm white gold; the bits pulse **1 beat a bit, lit = 1**
  bright, 0 faint, 32 beats, then 4 dark beats) **leaving the column toward
  the Pulley at 4.52 m**, high over everything (the Gate spot, the held
  loop's first leg 2.6 m under it, every machine; nothing but the Pulley
  stands within 2 m of its line: tested). **Until the crown mirror is up it
  burns a red spot** (a hot glow and sparks) on the Pulley's top beam's
  brass face. **With it up it bounces up into the cube** (236 m up over the
  Gate; the up leg passes 34 m from the column at the top of its bands).
  One draw: its own instance of the laser material and its own 2 strips,
  pulsed by a uniform; it lights nothing (no light slots, no spark slot).
- **The cube**: the spinning black cube at the top of the dome (16 m, its
  middle 236 m up, its iridescent edges, a glowing ring on each face; it
  sees the fog thin, so it shows from the Gate). **When the cube has taken
  the whole word once** (the crown up from its first bit to its last): **a
  deep chord**; the cube slows to a stop (3.5 s), **its faces open like
  petals** (the four sides swing out, the lid lifts; 3 s after, over 5 s),
  its core glows. Saved: won; sector 33 solved.
- **The jar**: 7.5 s after, **a glass jar sinks slowly through the water**
  (26 s, from 70 m up; bubbles from the particle pool), swaying a little,
  and **lands on the sand beside the Gate spot** (x −2.6, z 6.2: 4.8 m from
  it, in sight), glowing softly. **Click it** (E or a click): a close view
  facing the Gate spot; **its lid lifts and the rolled note rises and
  opens: a hand drawn "♥"** in warm ink on old paper (drawn once into a
  texture under the black; no words, no font: `world/note.js`). On a touch
  screen a tap opens it.
- **The final shot** (`Player.jsx` flies it; `Sand.jsx` spreads and
  brightens the floor): when the note's close view is closed (the first
  time), **the camera rises smoothly from where it is to the top of the
  dome** (220 m, under the open cube) and turns to **look straight down**,
  north at the top of the view: the floor reads **LOVE** in its solved bits
  (the fog thins, the floor's glow brightens and its seams show from there;
  the field of view widens to 92°). It rises straight up until it is over
  the column and its bands (126 m, `shot.clearColumn`), gliding in over the
  middle as it goes on up (from far out it glides in from the start, in a
  straight line), never through the dome (4 m inside it), the column or the
  cube (tested). It holds **8 s**, then glides back down to you (8 s up,
  7 s down). **Walking or Esc during it skips back** (1.6 s). The corner
  map, the dot and the notes hide while it flies; the sun and moon dim;
  the elements step back.
- **After**: the world stays won (saved): the cube stays open, the jar
  stays (its note can be read again; the shot plays only the first time),
  the processor keeps flashing LOVE into the cube.

### Every machine's shared rules

Every puzzle machine stands on its sand pad **facing the way you come in**
(Act 1's face the Gate), every piece on the sand (tested within 2 cm),
turns solid out of its hologram, and has a close view (E or a click glides
in, the mouse is freed, a note at the bottom says what to click; Esc, E or
a step backs out). Every clickable part has an invisible hit box at least
12 cm across (15 cm on every program wheel and line number). No words: each
shows something working. It **completes by itself** when right; wrong just
doesn't work. Each solve: a chime, its Codex entry, saved progress (each
machine's state is kept, so a visit comes back to it); from Act 2 on its top
mirror turns (1.4 s) or its blocker opens, and the branch reaches on live to
the next receiver. Beats are the Gate's heartbeat (0.75 s). From lesson 5
on each machine is **ONE draw** (body and moving pieces together: the
pieces shader, `pieceMaterial`; each piece turns, slides, shows or glows by
its slot in the fixed `uPiece` / `uSel` arrays, `src/levels/pieces.js`),
built in its act's look with filigree, a live gauge, turning gears, a steam
valve and two lanterns, and life from the particle pool. Every small beam
inside a machine (a gate's inputs and outputs, a reading beam) is a
**glowing glass rod** of that machine's own draw, lit or dark glass by a
select bit: never the laser mesh. Rules in plain JS with Node solver tests,
each answer the only one (tested).

| Lessons | Rules (`src/levels/`) | Places | Shapes and kits (`src/world/`) |
| --- | --- | --- | --- |
| 1 to 4 | `switchboard.js`, `pulley.js`, `dial.js`, `levers.js`, `act1.js` | `layout.js` | `switchboardParts.js`, `act1Parts.js`, `SwitchboardScene.jsx`, `PulleyScene.jsx`, `TurntableScene.jsx`, `act1Clicks.js` |
| 5 to 10 | `honeycomb.js`, `liar.js`, `firstWords.js`, `ringLock.js`, `abacus.js`, `mirrorRails.js` | `act2Layout.js` | `act2Parts.js`, `act2Kits.js` |
| 11 to 16 | `multiplier.js`, `darkRing.js`, `takeAway.js`, `overflow.js`, `vault.js`, `ringLock.js`, `ripple.js` | `act2Layout.js` | `act3Parts.js`, `act3Kits.js`, `kitTools.js` |
| 17 to 22 | `logic.js`, `doors.js`, `poppyField.js`, `truthStones.js`, `oneCrystal.js`, `halfAdder.js`, `fullAdder.js` | `act4Layout.js` | `act4Parts.js`, `act4Kits.js` |
| 23 to 27 | `cipher.js`, `ringLock.js`, `clock.js`, `lightJars.js`, `addresses.js` | `act5Layout.js` | `act4Parts.js` (The Cipher), `act5Parts.js`, `act4Kits.js`, `act5Kits.js` |
| 28 to 32 | `program.js`, `programFx.js`, `instructions.js`, `loops.js`, `choices.js`, `brokenProgram.js`, `ringLock.js` | `act5Layout.js` (programLayout) | `act5Parts.js`, `act5Kits.js` |

The branch machines are mounted by one generic scene (`BranchScene.jsx`;
`act2Kits.js` hasKit), the Gate's by `FinaleScene.jsx` (`gateKits.js`
makeGateKit). A kit that completes without a click has `poll()`; a kit may
have `tick()` (called every frame, drawn or not: Light Jars lands its write
there and a program completes there, by the Gate's clock wherever you
are). Each kit has `cheat()` (section 13).

### Lesson 1: the Switchboard

- **Scene**: a tall dark stone and brass machine rising out of the
  sector's sand pad, like an old relay panel from a sunken power station:
  a plinth, a stone body between two taller pillars with brass caps, a
  brass frame round its face. It faces the Gate. Before you walk into the
  sector it is a hologram (the panel's shape) with the real orb glowing
  above it.
- **The lantern** sits on top on a brass crown: a glass orb of **real
  light**, bright in the slot's color, white-hot in its middle, alive like a
  flame (a fixed sum of waves moves its brightness; never random, each
  color steady through its slot). It lights the panel and the sand round
  it, and it is the **lighthouse**: the tall soft beam above it.
- **How the orb talks**: **yellow = 1, blue = 0**, one slot per bit, left
  to right, **1.5 beats a slot**, every slot the same length with a short
  dark gap at its end (so two of a color in a row read as two). **ONE green
  blink**, as long as a slot, marks the start; then the 8 bits; then it
  repeats. Fully preprogrammed.
- **The byte** is `01001001`, a **capital I** (never named).
- **8 big brass toggle levers** in carved slots in a row: **up = 1, down =
  0**, read left to right. No glow on them: just metal, the orb's light and
  shade. A flip swings the lever with weight (slow start, a snap over, a
  small rebound) and lands with a heavy clack (made in code).
- **One lamp** at the top of the face: dark glass until solved, then
  steady green. **The laser emitter** (the center light): one small round
  dark glass eye in the middle of the face, under the lamp; it glows red
  while the laser fires, brighter while the beam comes home into it.
- **The close view**: the orb at the top, the 8 levers across the view;
  hovering a lever shows only a thin pale outline on it, a click flips it.
- **Cables**: three thick cables run from the panel's base into the sand
  toward the Gate, a faint pulse of the Gate's heartbeat running along them.
- **On solve**: a rising chime, the lamp turns green, the orb locks steady
  green, the close view glides back out, and a **surge of light** shoots
  out of the cables and runs along the sand **straight along the beam's
  line, through the Gate's middle, to A** (about 260 m, under 8 s). Only
  when it lands does A's hologram rise there and its wedge start pulsing on
  the maps. The sector's floor turns blue (L's first bit is 0). Codex:
  *"You just read a byte: 8 bits, each one on or off."* The levers stay
  showing the byte.
- Node tests read the light like a player (wait for the green, then 8
  colors) and solve it, and check the byte, the timing, the surge's
  straight path, the pieces on the sand and no frame garbage.

### Lessons 2 to 4 and the loop: the rest of Act 1

All in the Switchboard's dark stone and brass.

- **A, the Pulley**: a tall brass frame (two fluted posts and a riveted
  iron top beam with a crest and a spoked wheel) on a carved stone plinth;
  a polished mirror cube hangs on a chain of real links between the posts.
  **16 notch marks** (0 to 15, every 5th longer) run up the left post's
  outside. On the right a brass bar holds **4 hooks**: weights **8, 4, 2,
  1**, left to right, each a stack of that many brass discs (count them).
  A click hangs a weight on its hook or lifts it onto the stone shelf
  below; the cube rides (4 notches a second) to the notch the hung weights
  add up to. **The goal, 11, is on an ornate brass plaque at eye level
  (1.6 m)** on a bracket off the left post, engraved big and glowing
  softly: hang 8, 2 and 1 and it completes (Codex: "You just weighed a
  number in binary ..."; surges run to B and C, whose holograms rise where
  they land). A 4 lever dial on a small pedestal at the left turns the cube
  (it matters only once the laser fires). Behind the frame **the backstop**
  (an iron plate in a riveted brass frame with a target ring, scorched
  where the beam burns it, sparking) catches the beam while the cube is
  out of it. A gear train turns as the cube rides; a pressure gauge's
  needle reads the weights hung; a steam valve, small organ pipes, two
  lanterns and a work lamp.
- **B and C, the mirrors**: a stone drum with a brass rim and a glass
  receiver band, 16 turn marks round its top (step 0's longer and
  glowing), a brass spindle, and the mirror cube on top at the laser's
  height; a carved round base, riveted brass bands, a ring gear that turns
  with the cube, a gauge that swings up when light reaches the cube. A
  **carved arrow** in the sand points out from the drum (bright, with a
  brass inlay round its edge). A 4 lever dial (up = 1, left = 8) on a
  pedestal at the front left turns the cube: the number is the turn. Set it
  so the mirror faces along the arrow: **B 3 (0011), C 10 (1010)**. The
  second of the two sends a surge to the Switchboard, which wakes when it
  lands.
- **The Switchboard's second byte**: its levers drop with a clatter, the
  lamp goes dark, and the orb shows **01001100** (L) at 1 beat a slot after
  the green start. Matching it: the chime, the lamp green, the laser fires
  (Codex: "A faster byte ...").
- **Aiming and the loop**: section 4 (A: weights 6 and dial 5; B: 9; C:
  14; held 9 s it locks red, 1 gem, Honeycomb opens). While locked the
  machines no longer move (a click only ticks).
- **Mirror cubes, the lens side**: only the front face is a mirror (the
  lens), set in a thick brass bezel with rivets and a glowing rim; the
  other five faces are dark iron casing. The lens is polished mirror metal
  with a cheap fake reflection (the water's own gradient, a gold streak
  where it would see the Gate's column, the lantern's glint, a slow
  shimmer; no real reflection pass; `mirrorMaterial.js`). Its middle band
  (the window) is clearest between two thin brass lines; when the beam
  reaches it a red spot burns there and the lens and its rim glow red.
- **Saved**: the laser fired, the loop locked, A's weights and the three
  dials' turns. Act 1's click handlers are plain JS (`world/act1Clicks.js`),
  shared by the scenes, the cheats and the tests.

### Lessons 5 to 10 (Act 2's hive and telegraph works, amber; Act 3 begins, emerald)

- **5, Honeycomb** (sector 2, hex): a great honeycomb wall of **16 hex
  cells in order, 0 1 2 ... 9 A B C D E F**, four to a row (odd rows set
  half a cell over), each with its digit carved big and its **4 bit
  pattern in 4 small lamps** under it (0000 to 1111, lit warm). Five
  **brass clockwork hornets** crawl over the comb (moving pieces of its one
  draw). The **hex crystal** at the top is the mirror. In front, a carved
  stone console with **8 brass levers (up = 1) in two groups of 4**, a
  gauge reading their byte, and an **ornate plaque carved 4C** at eye
  level. Set the levers to **01001100** and it completes. Codex: *"You just
  read hex: each digit is 4 bits, so two digits make a byte."*
- **6, The Liar** (sector 3, parity): a **4 by 4 grid of carved stone
  shutters** in the branch's path, each lit (an amber glass face) or dark
  (its carved back), with **one parity stone** (ringed in polished brass)
  at the end of each row and the foot of each column, fixed. Three small
  **example grids** on plinths nearby always have an even number of lit
  stones in every row and column counting their parity stone, and glow
  content. In the main grid **exactly one data stone lies** (row 2, column
  3, counting from 1), so one row and one column are odd (a gauge on the
  sill reads how many lines are odd). One **flip** at a time: flip the liar
  and every line is even, it completes, and **the whole grid slides down**
  into its sill so the branch passes to the fixed mirror behind. A wrong
  flip makes it worse (the gauge jumps); after a moment it clacks back.
  Exactly one of the 16 single flips solves it. It keeps no state. Codex:
  *"You just used parity: an extra bit that tells you when one bit has
  lied."*
- **7, First Words** (sector 4, ASCII): telegraph works. The branch
  arrives into the **relay mirror on top of a telegraph mast** (glass
  insulators, wires down to an iron telegraph box with turning gears and a
  punch arm on an oak desk). The telegraph has punched a paper tape: the
  word **DROOL as 5 ASCII bytes** (8 holes across, highest bit on top, a
  hole = 1; small feed holes between), hanging in view on a brass frame.
  Beside it a **brass typewriter** with **keys A to Z** (three rows, cream
  caps; keys 12 × 10 × 12 cm, 12.5 cm apart) and **a back key** (an arrow):
  each key typed punches its own byte onto **a second tape under the
  first**, byte under byte, and shows the letter on the carriage's paper,
  so the player compares the holes. It takes 5 letters. When it reads
  **DROOL** it completes: the telegraph's mirror flips. The Run Stone
  stands at the pad's front right edge. Codex: *"You just read ASCII: every
  letter is a number, and every number is a byte."*
- **8, Ring Lock L** (sector 5): when the sector opens, **Ring 1's byte
  shows on the Gate column as 8 bands** (section 6). The lock: **a great
  round brass lock** on a carved base, with a **letter wheel (A to Z** round
  its rim, A at the top, clockwise) under a brass pointer; two big handles
  turn it a letter back (left) or on (right), and a click on the wheel turns
  it on. Gears behind it turn with it. Set it to **L** and it opens: a deep
  tone, its four bolts slide back, **1 gem**, and its mirror sends the
  branch inward. Codex: *"You just read a letter straight off the machine:
  01001100 is L."*
- **9, The Abacus** (sector 13, adding with carries): a tall brass abacus
  of **three rows of 8 bead rods (bead up = 1)**. **Rows 1 and 2 are fixed:
  01011011 and 00110110**; a carved **+** and **=** at the left, a polished
  sum line under row 2. **Row 3 the player sets.** Beside it a **small
  working adder** counts up by one each beat on 4 bead rods, so a **carry
  ripples** across (rod by rod, from the right). Set row 3 to **10010001**
  and it completes. Codex: *"You just added in binary: 1 + 1 is 0, carry
  the 1."*
- **10, Mirror Rails** (sector 14, shifting): a brass register of **8
  lamps** on a carved stone panel, lit by **a comb of thin beams** off small
  mirrors that ride a rail above it (a lamp at the rail's end feeds them
  light); it starts at **01011000**. Two big levers slide the whole comb
  **one place left or right per pull** (bits that fall off the end are
  gone), a third **resets** it (arrows and a ring carved under them). An
  ornate plaque carved **11**. Shift right 3 times (**00001011**) and it
  completes: the rails lock. Every way to 11 without a reset is a net 3
  right shifts, the shortest exactly right, right, right. Codex: *"You just
  shifted: one place left doubles a number, one place right halves it."*

### Lessons 11 to 16 (all of Ring 2: Act 3's clockwork counting house, emerald)

- **11, The Multiplier** (sector 15, shift and add): a brass multiplying
  engine. On top a **fixed carved register 00001011**; under it **4 rows
  that hold it shifted 0, 1, 2 and 3 places left** (00001011, 00010110,
  00101100, 01011000; each row's shift carved as small notches at its left
  end), each with **a big lever** on the right post that drops it into the
  sum (the row slides forward and its 1s glow) or lifts it out. Under the
  rows a **running sum register** of 8 lamps: when a row drops in, its
  carries ripple across from the right (carry lamps one after another,
  0.09 s a column; `ripple.js`). A plaque carved **×0101**. Drop in **rows
  0 and 2 only**: the sum reads **00110111** (11 × 5 = 55) and it
  completes (only that choice of the 16). Codex: *"You just multiplied:
  shift and add, one row for every 1."*
- **12, The Dark Ring** (sector 16, two's complement): a **dark iron ring
  of 16 carved marks** round a brass hub with a pointer. Marks **0 to 7**
  are bright (patina, glowing digits); **8 to 15** are dark iron, carved
  **−8 to −1**, each with a small dark notch (the minus). The pointer steps
  round one mark a beat with its **4 bit pattern lit under the hub**, so
  1111 (−1) sits just before 0000. On a stone console: **8 levers (up = 1)**
  with a lamp register over them, an **invert lever** (left: flips all 8,
  and the ring's 16 shutters flip round with them, one after another) and a
  **+1 lever** (right), and a plaque carved **−6**; a gauge reads the byte
  signed. Set **11111010** any way and it completes (only that byte).
  Codex: *"You just made a negative number: flip every bit, then add one."*
- **13, Take Away** (sector 9): a brass adding engine like the Abacus,
  with **no minus anywhere** (only a carved + and =): row 1 fixed and
  carved **01011001** (89), **row 2 the player's 8 bead rods**, the sum row
  worked by the engine (its beads ripple to each new sum, carry lamps over
  them), and a carry past the 8th rod drops as **a brass ball into a little
  tray** with a clink. The Dark Ring's **invert and +1 levers** stand beside
  it. A plaque carved **01011001** over **−00011101** (89 − 29). Set row 2
  to −29, **11100011**: the sum reads **00111100** (60) and it completes;
  the extra carry falls into the tray. It stands 4.5 m west of its sector's
  middle (section 6). Codex: *"You just subtracted by adding a negative:
  the extra carry falls away."*
- **14, Overflow** (sector 10, 8 bit wrap): a tall brass **odometer of 8
  bit wheels** (0 on one face, 1 on the other, rolling half a turn whenever
  its bit flips) reading **11111010** (250) to start, and **5 hooks** under
  it for **5 brass weights, 16, 8, 4, 2 and 1** on an oak shelf (each with
  as many studs as its value). Hanging a weight adds its value, lifting it
  takes it away; the wheels roll a count at a time (9 a second), and past
  11111111 they **roll over to 00000000** and the 9th bit **drops a ball
  into a tray**. A plaque carved **3**. Hang **8 and 1** (250 + 9 = 259,
  read in 8 bits as 00000011) and it completes (only 8 + 1 of the 32
  choices). **No gems.** Codex: *"You just overflowed: 8 bits can't hold
  past 255, so it wraps round to 0."*
- **15, The Vault** (sector 11, solve for x): **a great round vault door**
  in a carved stone and brass frame (a handwheel, rivets, top and bottom
  bolts), on a left hinge outside the frame. In front stand **three stone
  lecterns**, each with **an equation plaque, its own lamp and a row of 4
  levers for x** (14.5 × 50 × 36 cm hit boxes): **x+0101=1100** (x =
  0111), **x−0101=0110** (x = 1011), **x×0010=1100** (x = 0110). A plaque's
  lamp lights when its x is right. All three right: the **bolts slide
  back**, the handwheel spins, **the door swings open** (100°, clear of the
  lecterns), and the **mirror inside** sends the branch on (the branch
  strikes a glass eye at the door's top until then). The Wing Stone stands
  at the pad's left edge, clear of the door's swing. Codex: *"You just
  solved for x in binary: the same algebra, in 1s and 0s."*
- **16, Ring Lock O** (sector 12): like Ring Lock L; when its sector opens
  Ring 2's byte **01001111** shows as its own 8 bands, above L's. Set it to
  **O** (14 clicks on from A, or 12 back): a deep tone, its bolts slide
  back, **1 gem** (3 by now), and its mirror sends the branch inward to
  Doors. Codex: *"You just read O off the machine: 01001111."*

### Lessons 17 to 22 (Act 4's glass and optics observatory, violet)

Brass telescopes on tripods, lens mounts, glass prisms and crystals,
armillary rings that turn, glass domes and brass glass cases, star wheels
carved in stone (`act4Parts.js`: telescope, armillary, starWheel,
glassDome, etched tables; the glass rods `glassRod` / `glassPath`).
**Inputs that cycle step one combination a beat** (`act4.beat`): 00, 01,
10, 11 (A the high bit). **A truth table is 4 lamps in that order**, left
to right: AND 0001, OR 0111, XOR 0110, NAND 1110, NOR 1000, XNOR 1001;
every crystal is **etched with its own table** (`logic.js`), so the
crystals need no words.

- **17, Doors** (sector 19, NOT, AND, OR; a blocker): **tall glass doors
  in a brass observatory frame** on a carved stone step, standing in the
  branch (a glass eye at their meeting edge catches it and glows red; on the
  lintel a glass dome with a turning armillary and one with a small
  telescope). On the left, **three small demo gates on plinths** (NOT,
  AND, OR), each with its input rods cycling every beat, its output rod lit
  when it should be, its table etched under it. In front, a carved stone
  console with a brass board: **two input rods A and B** cycle; **three
  crystal sockets**: one on A (clear glass, etched 01, or NOT, etched 10
  with a little ring), one on B (the same), one joining them (AND, 0001, or
  OR, 0111); a click turns a crystal to its other kind. On the step's face:
  **a carved row of 4 lamps shows the target 0010** (lit only for A 1, B 0)
  and **a live row beside it** shows the door's own output (a pointer lamp
  over the combination now). It starts A clear, B clear, join OR. **A
  clear, B NOT, join AND** completes it: **the doors swing open** (100°,
  inward, each on its outer hinge) and the fixed mirror behind sends the
  branch out through the doorway toward Poppy Field. Of the 8 settings only
  that one makes 0010; all 8 functions differ. Codex: *"You just built
  logic out of light: NOT flips it, AND needs both, OR needs either."*
- **18, Poppy Field** (sector 20, XOR as lights out; a receiver): **a
  field of 3 rows by 4 glass poppies** on brass stems in a carved stone bed
  (star wheels carved on its side). Pressing a poppy flips it and its up,
  down, left and right neighbors, lit violet or dark (it dips as it is
  pressed). Beside it **a small demo bed: 2 poppies pressed in turn by a
  little brass arm**: the first press lights both, the second darkens both
  again, so pressing twice cancels. It starts with only **row 1 column 3
  and row 2 column 2** lit (row 1 the far row). All 12 lit completes it.
  The one press set: **row 1 col 1, row 1 col 4, row 2 col 3, row 3 col 2,
  row 3 col 4**, in any order (exactly 1 of the 4096 press sets). The gauge
  reads how many are lit. Codex: *"You just used XOR: flipping twice is the
  same as never flipping."*
- **19, Truth Stones** (sector 21, find the hidden gate; a blocker): **a
  great round carved stone door** in a track (the branch strikes the glass
  eye at its top), carved pillars and a lintel behind it (an armillary on
  top), **three sealed truth stones set in it** (left, middle, right), each
  with **its output lamp**. On a carved stone bench in front, each stone
  has **two input levers, A and B** (up = 1), feeding glass rods up into
  it, and **a brass cradle holding one of six crystals**, turned by clicks:
  AND, OR, XOR, NAND, NOR, XNOR, each etched with its table and lit with
  its own output for its stone's levers. The cradles start with OR. The
  hidden gates: **left XOR, middle NOR, right AND**. All three right and
  **the door rolls aside** (3.25 m to the right, turning as it rolls).
  Only 1 of the 216 settings opens it, and each stone's 4 input pairs read
  as exactly one crystal. It stands due south, 45 m beyond the Pulley.
  Codex: *"You just read a gate by its truth table: try every input and
  watch what comes out."*
- **20, One Crystal** (sector 22, every gate from NAND; a mirror): **three
  brass boards in glass cases** (a glass dome on each, an armillary on the
  middle one), turned a little toward the middle, each with **a carved
  target table** on top: **NOT** (1100), **AND** (0001), **OR** (0111), and
  its live table under it. Every crystal is a **NAND** (etched 1110). Each
  crystal has **two small feed mirrors** (12 cm hit boxes); a click turns a
  feed mirror to its next source, and a glass rod shows the light it takes.
  What each feed can see: NOT board: crystal 1 sees A or B. AND board:
  crystal 1 sees A or B; crystal 2 sees A, B or crystal 1. OR board: crystal
  1 sees A only; crystal 2 sees A or B; crystal 3 sees A, B, crystal 1 or
  crystal 2. A board's lamp lights when its live table matches. The
  answers: **NOT: both feeds A. AND: crystal 1 A and B, crystal 2 both
  crystal 1. OR: crystal 1 both A, crystal 2 both B, crystal 3 crystal 1 and
  crystal 2** (each board's only wiring, a crystal's two feeds unordered;
  none starts right). All three right and **the great NAND crystal on top**
  (the top mirror, violet glass) turns. Codex: *"You just built every gate
  from NAND alone: one kind of crystal can make them all."*
- **21, Half Adder** (sector 23; a receiver): inputs A and B (emitters
  across its top) cycle every beat, their rods fanning down into **two gate
  sockets, CARRY (left) and SUM (right)**, each turned by clicks through
  AND, OR, XOR and NAND, each with its output lamp. On a stone stand to the
  left, **a carved table of 4 rows**: 0+0 = 00, 0+1 = 01, 1+0 = 01, 1+1 =
  10 (carry and sum as lamp pairs), and **a live pair beside each row** (a
  pointer lamp steps down the rows with the beat). It starts **SUM AND,
  CARRY OR** (neither right). **SUM XOR, CARRY AND** completes it (only 1 of
  the 16); its top mirror sends the branch **out across Ring 2 to Full
  Adder**. Codex: *"You just built a half adder: XOR makes the sum, AND
  makes the carry."*
- **22, Full Adder** (sector 6, Ring 1; a mirror): **four full adder
  stations in a row** across the wide outer sector's pad (the right one the
  1s), each **a small glass case** on a carved plinth with **two half
  adders** (each a pair of etched crystals, XOR and AND) and **one carry
  gate socket** (AND, OR, NAND or NOR, turned by clicks; 24 × 34 × 22 cm hit
  boxes). Between stations, **three carry mirrors** on brass posts start
  turned away; a click turns each to link (30 × 30 × 20 cm hit boxes). Each
  station takes **one bit of each number from two carved stones above it**
  and lights **its sum lamp**; the last carry lights **a fifth lamp on the
  left**. Glass rods show every bit moving. In front, **three lecterns
  carve three sums**, fed to the stations in turn (4 beats each; the active
  one's lamp glows, and each has a lamp that lights when its sum comes out
  right): **1011 + 0110 =** (10001), **0011 + 0001 =** (00100) and **1110 +
  0101 =** (10011). The sockets start NAND, AND, NOR, NAND. **Every carry
  gate OR, all three mirrors linked** completes it (only that one of the
  2048 settings). Codex: *"You just chained adders: each carry runs on to
  the next, the way a computer adds."*

### Lessons 23 to 27 (the end of Act 4, the start of Act 5's organ and engine hall, ice blue)

The Cipher and Ring Lock V are Act 4's observatory. The Clock, Light Jars
and Addresses are **Act 5's organ and engine hall**: organ pipe ranks,
bellows that breathe, flywheels with pistons riding their cranks, a
spinning flyball governor, riveted iron and brass (`act5Parts.js` shared:
ironPlate, bellows, flywheel with its piston, governor).

- **23, The Cipher** (sector 7, R1 S7, XOR decode with a Ring 1 key; a
  receiver): **a carved stone tablet** holds **4 coded bytes as lamp rows**:
  **00000011, 00011100, 00001001, 00000010**. Under it **a brass XOR
  engine**: **8 key levers** (up = 1, the left one the highest bit), each
  with its key lamp and a glass rod up its live column, and beside them **a
  carved Ring 1 emblem** (the disc's 4 rings round the Gate and its 8
  slices; the outer ring lit, Ring Lock L's wedge, slice 5, marked in
  brass), so the key is Ring 1's byte. Beside each coded row, after a
  carved XOR ring, **a live row shows coded XOR key**, and **a type wheel**
  shows that byte's letter (a byte that is no capital letter shows a blank
  face). **A small demo** on a plinth: a byte row and a carved key, a brass
  arm passing over the key once every 2 beats, each pass XORing the row, so
  after two passes it is back to itself. **Answer: key 01001100**; the four
  wheels read **O P E N** and it completes (only that key of the 256); its
  branch goes by its relay to Ring Lock V. A gauge reads the key's value.
  Codex: *"You just decoded a secret: XOR with the key hides it, XOR with
  the key again brings it back."*
- **24, Ring Lock V** (sector 17, R3 S1): like L and O, in Act 4's violet;
  Ring 3's byte **01010110** fades in as its own 8 bands (73 to 91 m). Set
  it to **V** (21 clicks on from A, or 5 back): **1 gem (4 by now)**, and
  its mirror sends the branch inward to The Clock. It stands off the loop's
  first leg (section 6). Codex: *"You just read V off the machine:
  01010110."*
- **25, The Clock** (sector 25, R4 S1, sync to the Gate's pulse; a
  blocker): **a beat lamp** (ice blue glass in a brass cage) fed by **three
  brass cables from the Gate** (they run along the sand toward it and dive
  in) **pulses with the Gate's heartbeat**. Beside it **an escapement** on a
  stone pedestal (its escape wheel steps a tooth a tick) with **a hammer
  that strikes a small bell each tick** (the bell glows and, in the close
  view, rings). Its tick is set by **4 levers** (up = 1, worth 8, 4, 2 and
  1: carved dots under each), **the count times 1/8 s** (0 = stopped: the
  hammer waits, drawn back). Its ticks start on the Gate's beat (the next
  beat after a change), so only the period matters. **A great shutter
  wheel** (8 iron blades in a brass rim, an open brass hub) stands in the
  branch in a riveted iron frame, **closed** (its top blade's glass eye
  catches the branch and glows red) until the tick matches the beat.
  **Answer: 0110** (6/8 s = 0.75 s; only that of the 16: 12 strikes on
  every other beat and does not; 3 strikes between beats). Solved, **the
  shutter wheel lifts** (0.72 m) **and turns a blade a beat**; its open hub
  lets the branch through (the beam engine sees it open), **the flyball
  governor** spins up, and the fixed mirror behind sends the branch on. A
  gauge reads the count. It stands off the loop's first leg. Codex: *"You
  just set the clock: every part of a computer moves on the same beat."*
- **26, Light Jars** (sector 26, R4 S2, memory; a receiver): the Act 1 loop
  grown into a byte. **8 glass jars in a row** on a riveted iron bench,
  each ringed by **a tiny loop of 4 mirrors** round which, once filled, its
  light runs (an ice blue bead going round; the jar glows). Above them **a
  data rail of 8 lamps**, fed by a glass rod from the top mirror, **flashes
  4 bytes, one a beat: 01000100, 01010101, 01000101, 01000111, then dark
  for 4 beats**, and repeats. **A plaque carves 45** (hex). **The write
  lever** (left, a carved arrow down) stores **whatever the rail shows on
  the next beat** (a jar fills where its rail lamp is lit, empties where it
  is dark; the rods from the rail to the jars flash as it lands); writing
  again overwrites; **the clear lever** (right, a carved empty ring)
  empties them all. **The jars keep their light while the rail is dark:
  that is the lesson.** **Answer: pull write during the 2nd byte's beat**,
  so the 3rd (01000101) is stored; it completes the moment the jars hold
  it. **The write lands on the beat after the pull wherever the player
  is**: the jars take the byte the rail showed on the beat after the pull's
  own beat (however late it is landed), and the kit lands it from the
  Gate's clock every frame, drawn or not (tested on every beat of the
  cycle and across the clock's wrap). A gauge reads how many jars hold
  light. Codex: *"You just stored a byte: light that holds itself is
  memory."*
- **27, Addresses** (sector 27, R4 S3, choose which jar to read; a mirror):
  **a riveted iron memory wall of 8 rows of 8 small jars** behind iron
  shutters, each row a fixed byte, its number carved as **3 dots** at its
  left: **000 01001100, 001 01000100, 010 01010101, 011 01000111, 100
  01001001, 101 01000001, 110 01000101, 111 01001111**. **A 3 lever address
  dial** (up = 1, worth 4, 2, 1) **turns a reading mirror** to its row:
  **only that row's shutter swings up**, a glass reading beam runs from it
  to the mirror and on down, and its byte lights **the read register**.
  **8 glass rods** (a bit each) **run over the sand from Light Jars** on
  brass posts (46 m, under the branch's leg; `act5Layout.js` rodPath),
  carrying whatever its jars hold, live, into a junction box and up to
  their own row of lamps, with **a comparator lamp** beside the read
  register. **Answer: address 110.** It completes when the read register
  equals the byte Light Jars holds and that byte is 01000101 (only row 110
  holds it; if Light Jars comes to hold it after the dial was set, it
  completes then, by itself). A gauge reads the address. Codex: *"You just
  read memory by address: the number says where, the byte is what."*

### Lessons 28 to 32 (the end of Act 5)

All five in Act 5's organ and engine hall.

**The program engine** (`src/levels/program.js`; its look `programFx.js`,
no garbage; shared by lessons 28 to 31, the processor and the Workbench):
- **A 4 by 4 pixel board of lamps**, cells 0 to F in reading order (top
  left 0, top right 3, bottom right F), each with its hex digit carved
  faint, leaning back on an iron stand in a brass frame. **A little brass
  pixel bot** rides on it (its eye glows). **Register A** (4 lamps under the
  board) is the bot's cell: the bot always stands on cell A. It starts in
  **a dock** (a brass shelf off the board's bottom left) with A = 0, the
  program pointer on line 0.
- **A program is a punched brass roll** of lines (an organ roll: paper
  between brass rollers, brass cheeks with filigree). Each line: **a
  pointer lamp** (lit while it runs), **its line number carved**, **an
  opcode drum and a number drum** (16 sided brass drums on upright axles,
  `act5Parts.js` drumGeo, 10 cm in radius, a hex digit 4.8 cm tall on each
  face, read through its odometer window: section 2d; a punched drum
  carries a brass pin and is not clickable; a click turns a drum one face
  on, round again after the last; a right click or a Shift click turns it
  one face back) and **8 lamps showing the line's byte**. Under the last
  line **the carved end stop**: a brass bar and the line count.
- **Opcodes** (the line's high hex digit): **1n LOAD** (A = n), **2n ADD**
  (A = A + n, wrapping in 4 bits: 1 is a step right, 4 down, F left, C up),
  **3n JUMP** (go to line n), **4n jump if zero** (go to line n if A is 0,
  else the next line), and (the processor and the Workbench only) **50
  FLASH**. A jump's number drum offers 0 to the line count (the end stop:
  jumping there ends the run).
- **One line runs a beat**; the pointer lamp shows it. After each LOAD or
  ADD the bot slides to cell A and that cell lights (**the trail**). The run
  **ends** when the pointer passes the last line: the bot rests and glows;
  after 4 beats the board clears and it runs again. **Any drum change
  clears the board and the run starts again on the next beat.** A run that
  never ends keeps going.
- **Hornets** (Choices): brass clockwork hornets on some cells; a run that
  lands the bot on one stops: it buzzes, the machine flushes red, and it
  reruns after 2 beats.
- **It completes by the Gate's clock, wherever you are**: a right program
  shows complete the beat its run gets there (Instructions, Choices and The
  Broken Program: the beat it ends; Loops: the beat the bot comes round to
  step 1 again), counted from the beat it was set.

- **28, Instructions** (sector 28, R4 S4, hex opcodes; a receiver). **A
  demo plinth** runs a fixed program forever: **10 21 24 31** (LOAD 0, ADD
  1, ADD 4, JUMP 1: the bot staircases, the last 4 cells it passed stay
  lit). **The main roll has 6 lines**, their opcodes punched: LOAD, ADD,
  ADD, JUMP, ADD, ADD; **line 4's number is punched too: 8** (a trap). The
  player sets the other five numbers. **The target board** (a carved stone
  slab on a plinth) carves the path as step digits: 1 on cell 9, 2 on 8, 3
  on 4, 4 on 5. It completes when the run's moves are exactly 9, 8, 4, 5
  and it ends. **Answer: LOAD 9, ADD F, ADD C, JUMP 5, (ADD 8), ADD 1** (the
  only one of 16 × 16 × 16 × 7 × 16; JUMP 4 runs the trap and the bot ends
  on D). Its branch goes by Instructions' relay to Loops. Codex: *"You just
  ran a program: each line is one byte, a hex opcode and the number it
  works on."*
- **29, Loops** (sector 30, R4 S6, a program that counts; a mirror). **A
  roll of only 4 lines**, the opcodes punched LOAD, ADD, ADD, JUMP. **The
  target board carves an 8 step cycle** (step digits 1 to 8, and a carved
  arrow from 8 back to 1): **0, 5, 4, 9, 8, D, C, 1**, then 0 again. It
  completes when the run never ends and its first 32 moves are that cycle
  four times. **Answer: LOAD 0, ADD 5, ADD F, JUMP 1** (unique of 16 × 16 ×
  16 × 5). Its top mirror sits in **a ring of 8 small mirrors**; once
  solved **a bead of light runs round it**. Codex: *"You just wrote a loop:
  a few lines run again and again, so a short program can count on
  forever."*
- **30, Choices** (sector 31, R4 S7, jump if zero through the hornet maze;
  a blocker). **A demo plinth** runs **13 2F 44 31** forever: the bot
  counts down 3, 2, 1, 0 and the jump if zero line lets it out. **The main
  roll has 5 lines**: line 0 punched **LOAD F**; then ADD, ADD, jump if
  zero, JUMP, the player setting their numbers. **The ADD drums are step
  drums with only 4 faces: 1, 4, C, F** (a carved arrow under each: right,
  down, up, left). **The nest** (a ring of woven wood) is cell 0;
  **hornets** sit on cells 2, 3, 4, 8, 9, D and E. It completes when a run
  ends with the bot on 0 and no sting. **Answer: ADD C, ADD F, jump if zero
  to 5 (the end stop), JUMP 1** (the path F, B, A, 6, 5, 1, 0; unique of 4
  × 4 × 6 × 6). **A great iron shutter** (riveted, its glass eye red) stands
  in the branch in front of the fixed mirror; solved, it lifts 1.2 m. **Pays
  1 gem (5).** Codex: *"You just made a choice: jump if zero lets a program
  stop when it gets there."*
- **31, The Broken Program** (sector 8, R1 S8, find and fix the bug; a
  receiver; it stands 10° round Ring 1 toward slice 7, its pad with it).
  **A roll of 10 lines, every drum clickable** (opcodes 1 to 4; numbers 0
  to F, a jump's 0 to A, the end stop). **A target board carves an E**:
  cells 0, 1, 2, 4, 8, 9, C, D, E. The program that draws it is **12 2F 44
  31 24 24 21 23 21 21**; the roll starts with **one bug: line 2 reads 34
  (JUMP 4) instead of 44**, so the bot draws a slid, broken E (cells 1, 2,
  5, 9, A, D, E, F). **Only one line can be open at a time**: a click on a
  line's number (a brass button) opens its drums (their pins come out, a
  ring of light round the number); opening another line, or clicking the
  open one's number again, puts the last one back as it was punched. It
  completes when the run ends and its trail is exactly the E. **Answer:
  open line 2 and turn its opcode drum on once (3 to 4)**: of every single
  line edit, only that one completes. **Pays 1 gem (6).** Codex: *"You just
  fixed a bug: one wrong bit can break a whole program, so you read it line
  by line."*
- **32, Ring Lock E** (sector 32, R4 S8): like the other Ring Locks, in
  Act 5's ice blue, 4 m south west of its sector's middle; Ring 4's byte
  **01000101** fades in as its own 8 bands (94 to 106 m). Set it to **E**
  (4 clicks on from A, or 22 back): **1 gem (7 by now)**, and its mirror
  sends the branch into **the Gate's receiver**. Codex: *"You just read E
  off the machine: 01000101."*

## 6b. The sector gates: walls of light and their gate machines

**Seven sectors are gated** (a prism's 7 colors, the 7 SI base units, the
7 gems): **Honeycomb** (sector 2) and **First Words** (4) in Act 2, **The
Abacus** (13) in Act 3, **Doors** (19) and **One Crystal** (22) in Act 4,
**Light Jars** (26) and **Loops** (30) in Act 5 (`config.fences.keys`;
plain JS in `src/levels/gates/`: `index.js` PUZZLES, FENCE_SECTORS).

**The walls of light** (`levels/gates/walls.js` the plan: wallPlan, each
wall's look, writeWalls, nearLiveRing; `levels/gates/fences.js` the plan's
lines and the keep outs; `world/wallParts.js` the draws;
`world/Fences.jsx`):
- **They stand from the start** (a fresh game, every state of the game;
  `fenceUp` is always true) round all 7 gated sectors, on every seam of the
  sector (both slice lines and both ring edges; none along the disc's edge),
  until that sector's gate machine is solved. A seam two gated sectors share
  (One Crystal's inner arc is Loops' outer arc) is one piece with two
  owners: drawn once, lit while either is shut.
- **Their look** (`config.fences.wall`): one thin continuous sheet of light
  1.8 m tall (`fences.top`), in the act's lamp color (`fences.lamp`),
  translucent: brightest at its foot and along a thin line at its top edge,
  faint in between (you see through it), slow streaks of light flowing up
  through it, a soft ripple running along it, a glowing line on the sand at
  its foot, small flush brass studs (`fences.studs`, every 3 m). Never a
  slab: up close its body and streaks dim. Near a live wall (3.2 m) a faint
  crackle now and then (`fences.crackle`). ONE additive draw for every wall
  (one tiny shader, no textures) and ONE pieces draw for every stud; each
  wall is drawn within 170 m and culled whole past it (`bounds`); its vertex
  shader collapses a drained or far wall (no pixels). Where a beam crosses
  it stays 0.3 m under the beam (the held loop at 1.92 m, the branch at
  2.9 m).
- **The one wall rule** (`levels/gates/wallRule.js`), the same for you, the
  rabbit, the jester and the spider: a shut wall's wedge (`fences.js`
  wedgeZone: the whole sector, grown by `fences.keep` 0.35 m; it carries
  the seams too: `sIn`, `sOut`, `d0x`/`d0z`, `d1x`/`d1z`) is **a keep out**
  (a walker inside it slides out the shortest way, its velocity into it
  gone: wallPush) **and a line no step crosses** (a step whose line from
  where it was to where it lands crosses the wall's seams is not taken:
  wallsCrossed; a step that starts inside a shut wedge never counts). Every
  walker's numbers go through one scratch object of one shape (`WALL`), so
  the rule sees one shape only (`engine/fly.js` pushWedge, `critters.js`
  pushWedge, `spider.js` wedgePush and wedgeHit). Every creature's spots,
  pops and pop ins land only on your side of every shut wall.
- **No way through**: you can't walk, jog, run or fly (at any height)
  through one; a map jump into a walled sector lands you outside, 2.6 m in
  front of its gate spot (`fences.stand`; `jump.js` insideBlocker,
  outOfWedge); a map flight's arc never passes through a shut wall
  (`fly.js` flightTo with the progress, flightCrosses: the short way round,
  else the long way, else it lands 3 m short of the first wall in its way);
  "next step" stands you outside every shut wall (`standFor(step,
  obstacles, p)`). `fenceBlockers`, `closedFenceAt`, `outsideFences`,
  `riseCheck`, `inWedge`, `wedgeOut` in `fences.js` serve the rest.
- **The pinch points are closed**: Doors' and Light Jars' corners, The
  Abacus' and One Crystal's corners, and One Crystal's and Loops' shared
  edge: you go round.
- **The gate machine** stands just outside the wall where the branch comes
  in (the gate spot, `fences.gate`: a 2.2 m stretch of seam clear of every
  beam, `legClear`; the machine beside it, outside, its side picked by the
  plan's `seat`). Solved: its chime, then the whole wall **drains into the
  sand** in a ripple running both ways from the gate machine (4 s), its
  studs sink, its keep out ends, and it is gone for good (saved). A gated
  lesson's hologram is a normal one: the wall is what keeps you out.
- **(Run 31) The gate's turn, in order**: a gate machine works once the
  beam has reached its sector (the lesson before it solved: its sector no
  longer locked, `fenceKits.js` usable), with its wall still shut. Its first
  E, click or tap then opens its close view. **Before its turn** it is
  still a thing you can aim at (the dot, its glow, the ring: `waiting()`),
  and E, a click or a tap shows **the "not yet" card** (section 4): "This
  gate wakes when the beam reaches the honeycomb. First: the Switchboard.
  Head north." Where its beam goes (`hints.js` GATE_PLACES, as its hints
  call its lesson), the walkthrough's next step by its plain name
  (`stepWhat`: a Ring Lock is "a brass letter ring", since its name carries
  its letter) and the compass way to that step's machine ("right here"
  within `interact.notYet.here`, 8 m). Never a number, a setting or a
  letter. Tested in the real World from a fresh game played to every
  gate's turn, by E, a click and a tap.
- **Placement** (tested): every gate machine 3 m or more off every held
  loop leg (the nearest are 22 m), under the branch, clear of the
  receivers, mirrors, relays, crystals and lanterns, on the sand; the props
  and the crystal garden are kept off the walls' lines (`nearFenceLine`).
- **Tested**: no gap anywhere (walking, jogging and flying straight and at
  a slant at every 3 m of every wall and at every corner, and diagonally
  through every meeting point); every one of the 47 steps reachable on foot
  from the start at every state the walkthrough passes through; the beam
  traces unchanged, the held loop home and locked; an opened wall leaves no
  keep out; the creatures never cross a shut wall.

**The gate machines** (one each, ONE draw, the act's look, a close view, hit
boxes at least 14 cm, no words, complete by themselves with a chime, a
Codex entry; `levels/gates/specs.js` each board, `look.js` its frame look,
`circuit.js` a tiny DC solver and the settings' digits, one file a puzzle;
the 3D: `world/circuitParts.js`, `fenceKits.js`, mounted by
`FinaleScene.jsx` through `gateKits.js` as `'fence:H'` ...): a carved stone
base, an upright dark iron board in a brass frame, and on it a circuit of
brass cells, glass bulbs, copper coils, knife switches, plug links, number
drums, glass diodes and needle meters; **current shows as light running
along the copper wires** (PART.current; a shorted wire glows hot orange;
copper is PART.copper). Whole numbers only; exactly one answer each (brute
forced in Node); no setting starts right:

| Gate | Name | Teaches | The machine | Answer |
| --- | --- | --- | --- | --- |
| Honeycomb | The Closed Loop | a closed circuit (and a short) | a 6 V battery, a lamp, 4 knife switches: 3 in the loop, 1 straight across the lamp | close the 3 in the loop, leave the one across the lamp open (closing it shorts the lamp: dark, the wire hot) |
| First Words | Two Lamps | series and parallel | a battery, two lamps, 3 plug links (end to end; each lamp's own path); a carved picture of two bright lamps; it starts in series (both dim) | parallel: the end to end plug out, the other two in |
| The Abacus | The Coil Bank | Ohm's law, V = I × R | 12 V (12 studs), coils of 1, 2, 4 and 8 ohms (that many turns), each switched into series by a lever, an ammeter carved 2 A | the 4 and the 2: 12 ÷ 6 = 2 A |
| Doors | The One Way Glass | a diode | a battery, 3 flippable glass diodes (an arrow of light inside each), 2 lamps; a carved picture: the left lamp dark, the right lit | flip only the diode feeding the left lamp |
| One Crystal | The Lifting Coil | an electromagnet: pull = turns × current | levers of 8, 4, 2 and 1 turns, 1 or 2 cells, a latch carved 22 with a red limit 23 (a stronger pull jams it) | 11 turns (8, 2, 1) and 2 cells |
| Light Jars | The Little Lever | a transistor as a switch | a tiny base lever and small lamp, a big battery, a main switch, the big lamp's plug (the collector or, a decoy, the base: the fuse burns and the plug clacks back); a carved picture of both lamps lit | the base lever on, the plug in the collector, the main switch on |
| Loops | The Charging Jar | a capacitor's charge time (R × C) | a resistor drum and a capacitor drum (1 to 8), a jar that fills and dumps every R × C beats, a beat lamp fed from the Gate every 9 beats | 3 and 3: it completes when the jar blinks with the beat lamp |

- **The Codex**: each gate an entry on its act's page just **before** its
  lesson's (Run 29: play order; its wall stands until it is solved), with
  its name, its place and "a gate machine by the amber wall" (its act's
  wall color, the same words as the hints: `config.themes.*.word`); "not
  yet solved" until then; solved, its real name and a small circuit drawing
  in warm gold lines (`levels/gates/figures.js`). **The cheat
  sheet** gets one table once any gate is solved: Ohm's law (V = I × R) and
  the series and parallel rules in plain words.
- **Hints** (`progress/hints.js` GATE_HINTS): at its gate machine (its wall
  shut) the rabbit's hints are about it (a nudge, then stronger, never its
  numbers, settings or orientations); the "this way" hint for a gate step
  points at the gate machine ("a brass gate machine by the amber wall round
  the honeycomb", ...).
- **The walkthrough**: each gate is a step just before its sector's lesson
  (steps 7, 10, 13, 22, 26, 33 and 37 of 47).
- **The maps**: each shut wall is a thin line round its sector in its act's
  lamp color with a short mark at its gate spot (`map.big.fenceWidth`,
  `archWidth`, `map.fence`); a drained wall is gone from the maps.
- **The save**: each gate's `{ open, set }` (`p.fences`). Solving a gated
  sector by a dev tool (the skips, "solve this sector") opens its gate too.

## 6c. The spider robot

**A harmless creature that spies on you**, like the jester: it can't
catch or hurt you, and nothing about it is saved. It ignores the rabbit; it watches the
jester. It pauses only while the big map or the Codex is open; hidden in
the final shot.

**Its look**, a sharp contrast with the steampunk: a modern, futuristic
**spider robot** (`world/spider.js` its walker, gait, IK pose and
warmSpider; `spiderParts.js` its skinned shape; `Spider.jsx` its draw and
its beam's; `config.spider`), about 1.2 m tall and 2.4 m across. Dark
**gunmetal armored plates** with fine panel lines and worn bright edges
catching a faint cold rim light (PART.gunmetal, PART.lens; no brass), a
flattened hull with a raised spine of plates and a rear pod with vents, **8
jointed legs** (a hip drum, an armored upper leg with a hydraulic piston, a
knee drum, a lower leg tapering to a hard foot), **a head cluster of camera
lenses** (one big, five small, (Run 29) a soft red glint in each: `uEye`,
`look.eye`, a little brighter while it watches you). ONE SkinnedMesh (27 bones built in code: a
root, its body, its head, each leg's three; the machine family's skinned
look, drawn at the warm up). **Its gait**: two alternating sets of four
legs, each standing foot planted where it landed, each swinging foot lifted
in an arc to a quarter stride ahead of its rest; the phase goes round with
the ground it covers and its turning; standing still, a foot far from its
rest steps back; the body bobs a little. Each leg reaches its foot by two
bone IK (the knee up). (Run 28) It is **silent**: no whir, no sound of any
kind.
**Its lenses glow** a soft red (Run 29) in front of its head (`spider.lensGlow`:
one small soft sprite on the laser hit glow's program, no light slot),
seeing the fog thinner so 81% of it shows at 40 m, brighter while it
watches you, fading out from 80% of the pop's fog distance to all of it.

**Its behavior** (`spider.js` stepSpider, spiderPop; `config.spider.spy`):
- It keeps **15 to 30 m** from you (its new spots 17 to 27 m off, round
  where you will be 4 s on as you are going, favoring spots ahead of you,
  often at the edge of your view). It **lurks by cover on your side of
  it**: beside or behind a machine or a lantern, a hill (the sand rising
  between it and you), or just outside a shut wall of light (within 4 m);
  and often **beyond the big jester** as you see him (on the far side of
  him, near the line from you through him), watching you both, its head
  glancing at him when he is within 22 m of it. There it **watches you**
  (5 to 12 s), its head and lenses tracking you.
- It **creeps while you look away (1.6 m/s) and goes still while it is in
  the middle of your view** (within 20° of where you look; a step that
  would take it there is not taken); now and then it scuttles (5 m/s) to a
  new spot. **Walk at it**: as you reach 12 m it scuttles away at 6 m/s to
  20 to 28 m off, so you never get within **10 m** (you are a keep out to
  it) but while it darts or slides past you (below).
- **With you in the Gate's area** it waits at the area's edge (2 to 8 m
  past its 42.5 m keep from the Gate's middle), where you can see it from
  the Gate, and pops in there.
- **Never** in a beam's way (it never crosses a leg of the held loop, the
  branch or the finale beam, but one emergency below), on a machine's front (4 m past its
  footprint), through a machine or the column, across a shut wall (the one
  wall rule, section 6b), within 42.5 m of the Gate's middle
  (`spider.gateKeep`), or in the start's view or the Gate spot's view north
  (out to 56 m, `gateViewLength`; `spyLines`).
- **It never vanishes in view.** A pop (squeezed, cut off by a beam leg,
  more than 62 m behind after a jump or a flight (`popFar`), a new spot) happens
  only when both the spot it leaves and the spot it lands on are 20°
  (`spy.pop.margin`) past the edge of your view cone (Spider.jsx sets the
  cone from the camera: `viewHalf`) **with its whole body** (Run 30: its
  legs reach 1.9 m round its middle, `pop.body`), or both lie past 90%
  (`spy.pop.fog`) of the fog in its clearest water (about 46 m: `fogGone`),
  and **never within 16 m of you** (`pop.near`), and never while it leads
  you or darts; it pops in 22 to 30 m from you, at least 78° off where you
  look. Otherwise it goes on foot: fleeing straight away, or the first clear
  way fanned out to either side (`spy.fleeProbe`, Run 30: 12 m, then 6 m;
  never past the disc's wall, never through the pinch where two walls
  touch).
- **(Run 30) It is never stuck.** Wanting to move, it must make 0.3 m of
  headway in 0.75 s (`spider.headway`); a step refused or held to a quarter
  of itself a few frames running, or squeezed, counts too. Held up near you
  (within 16 m, `dart.range`) it slides along what holds it (`dart.slide`)
  or **darts past you** (below); farther off it slides or picks another
  spot. Fleeing with you within 10 m it looks again for its way away every
  half second, and with none clear it darts past you. Pinned nearer you
  than a dart's berth already, its way out keeps at least 3 m off you
  (`dart.pinned`, and never nearer than it stands, never within 1.6 m:
  `dart.squeeze`). Walled in between a shut wall and a beam leg with you in
  its one way out, its last way out darts under the beam leg (it is 1.2 m
  tall, the beams run at 1.92 m and up; it never stops there).
- **(Run 30) Chased, it leads you into a dead end** (the jester's opposite).
  **The dead ends** (`world/pockets.js`, `config.spider.pockets`): free sand
  closed on three sides (behind, left and right: a quarter of the way round
  each, rays out to 26 m) by shut walls of light, the disc's wall, the
  column's keep or the machines, open at its mouth: the walls' inside
  corners, where two walled sectors touch at a corner, where a wall meets
  the disc's wall or the column's keep. At least a quarter of what closes
  one is a shut wall, so a drained wall's pockets are gone. Worked out on a
  2 m grid (the walls, the column, the disc's wall and the machines grown
  by its radius; the beam legs and views north, which it never crosses
  but which close nothing) from a lattice of candidates near the walls:
  17 pockets with every wall shut, none with every wall drained. Each end
  spot lies deep in its pocket, 4 m off every side, reachable on foot, off
  every beam leg and machine front; its mouth is where the sides open
  (at least 6 m out). Built at load under the black (the cold build, 20 to
  40 ms; the warm up builds it twice more) and again whenever a wall
  drains (7 to 12 ms warm, under 20 ms). **The chase**: you closing on it for
  1.5 s within 30 m (as the jester's). It works out its way from where it
  stands over the same grid (`stepWay`, 5,000 cells a frame, a few frames,
  out to 150 m), picks the **nearest pocket 30 to 140 m along the way**,
  on its side of you and farther from you than it is, whose way never comes
  back toward you, and **leads you** there 10 to 18 m in front of you along
  the way (`lead.ahead`), looking where it goes and glancing back at you
  every 2.4 s; you fall behind (30 m, or so far back its pace is nothing)
  and it **waits**, still, facing you, its beam on you. Its last 25 m it
  sprints, so it is there first. **At the end spot** it turns and watches
  you come, its beam on you, still. Within 14 m (`dart.at`) **it darts past
  you** at 8 m/s along the pocket's widest side, never within 4 m of you
  (`dart.near`), never through you, a wall, a machine or a beam leg, to a
  stop 20 to 25 m outside the mouth (`dart.out`), and **watches you from
  there**, its beam on you, for 4 s whatever (`dart.watch`); then it spies
  as before and won't lead again for 20 s (`lead.cool`). That is the one
  time it passes nearer than 10 m. You cutting across to it (level with it
  or past it along its way, within 12 m) ends the lead; a jump ends it too.
  With no pocket left (every wall drained) a chase makes it flee as before.
- **Why Run 29's spider got stuck in a corner and vanished**: its flight
  wanted a spot 20 to 28 m off in a straight line, or the first clear way
  away from you over 6 m; in a corner every such way runs into a wall, the
  disc's wall (never checked) or through the pinch where two walls touch
  (no seam to cross, but no room), so it ran on the spot, pushed into the
  corner by your 10 m keep out, re-picking every 2.2 s. Its only way out was
  a pop, allowed as soon as its middle was 20° past your view's edge: 10 m
  from you its legs reach 11° nearer your view than its middle, and a camera
  looking down sees more of the sand at its sides, so a glance aside and
  back and it was gone from right in front of you.
- At a fresh game it starts far off (150 m north) and pops in near you, out
  of view.

**Its harmless soft red beam** (Run 29: `spider.js` createBeam,
spiderBeam; `config.spider.beam`; no dot any more): only **while it watches
you** (fading in and out with its watching, no pop: `beam.watch`,
`fadeRate`), from its main lens **toward your chest** (1.2 m over your
feet, flying too: `beam.chest`), **ending 0.8 m short of it** (`beam.short`),
never into your eyes. A machine, the Gate column or a shut wall in between
stops it there. A little stronger than Run 27's thin beam (0.46, 4.5 cm).
Drawn with one fixed strip of the laser's strip geometry and its own
instance of the laser material (the same shader program, warmed up; its
own red; the main lasers' shaft at its own share: `beam.shaft` 0.5 of their
strength, `shaftWidth` 0.45 of their width, section 2b); no light slot, no
sparks, no tone, never saved, hidden in the final shot and while the
spider is off. Its rare branches run once in the warm up (warmSpider).

The dev panel has "spider off / spider on"; the frame meter a short
"spider:" line (its mode: creeping, watching, scuttling, fleeing, leading,
at the dead end, darting, still, paused, hidden or off; how far from you).
A fresh game's spider is on.

## 7. The beam, mirrors and gems

- **The beam engine** (`src/beam/beam.js`, plain JS; the Node tests trace
  it): a laser starts at a point with a direction and a height and keeps
  that height, running in straight lines until it hits something or leaves
  the disc.
  - **Mirror cubes** (0.5 m): a mirror window on the front face. Each has a
    position, a **height in notches** (0 to 15, 0.18 m each; notch 0's
    bottom is 0.59 m up) and a **turn of 16 steps** (22.5° each). The beam
    bounces off the window only if the window (one notch tall) spans the
    beam's height there, so exactly one notch works: for the laser at
    1.92 m that is **notch 6**. Any other part of the cube absorbs it;
    above or below the cube the beam passes.
  - **Mirror plates** (the branch's top mirrors, the relays: section 6).
  - **Blockers** (pillars, rocks, posts, doors, shutters) stop it if they
    are tall enough there. **The Gate column lets it pass.**
  - **Targets** (receivers) report a hit. **The Switchboard itself is a
    target.**
  - **The loop**: while the beam returns into the Switchboard a hold timer
    runs; held 9 s it reports "locked". Breaking it before resets it.
- **Two lasers**: the Act 1 loop and the branch (section 6). Each is
  traced on its own (no garbage); the renderer draws both in one mesh
  (`laserStrips.js`: 8 strips for the loop and `branch.maxLegs`, 36, for
  the branch, built once). The beam's light uniforms keep a fixed 8 pieces a
  laser; the branch fills its 8 with only its legs within 85 m of you
  (`branch.lightRange`, `writeBeam`'s `near`), chosen again whenever you
  have walked 6 m. Each has its own red spot, hot glow and sparks where it
  ends (the particle pool's slots 0 and 1). The branch grows from where it
  was to its new end. A later beam extends the branch, never a third laser
  (the finale beam and the spider's beam are their own material instances
  with fixed strips, lighting nothing; one shaft look for all: section 2b).
- **Drawn** (`src/world/Laser.jsx`) as straight pieces (one per bounce),
  one mesh, one shared material: **a thick glowing red beam you can see
  across the whole disc**: a bright core 4 cm wide with a soft red glow
  round it (42 cm), never thinner than a few pixels (the core 3, the glow
  16), seeing very little of the fog. The shaft strips are 2.1 m wide (twice `beam.shaft.halo`), drawn
  only while a shaft can show (section 2b).
- **Its light**: red light falls on the sand under it (a soft glow by
  distance to each piece) and on the machines it passes (capped:
  section 2c). Where it hits anything: a red spot, a small hot glow, and
  sparks (a burst from the particle pool). The Pulley's backstop is brass
  and iron, scorched where the beam burns it.
- **Gems**: **7 gems lift the crown mirror** at the finale, all from the
  main path (section 6's notes).

## 8. Bonus puzzles (not on the main path; after launch)

- **Bells**: high note = 1, low note = 0.
- **Clockwork Turtle**: a binary clock.
- **Tarot**
- **Constellation**
- **Shattered Painting**: a slide puzzle of the artist's own art.
- **Mirror Maker**: teaches light bouncing.

### Power ups (optional side unlocks)

- **Walking stays the base** (3.2 m/s). From the start, **Shift is a light
  jog** (`player.jogSpeed`, 4.8 m/s).
- **Run: the Run Stone** (`src/levels/runStone.js` TURN, the turn check;
  its place `src/levels/powerLayout.js`, its shapes `src/world/powerParts.js`,
  its kit `src/world/powerKits.js`): a carved stone slab at **the front
  right edge of First Words' pad** (sector 4), facing the way First Words
  does, shown once its sector opens. A brass punched strip carries **the
  ASCII bytes of TURN as holes** (8 holes across, the high bit on top, a
  hole = 1), then **3 carved dots**. A **round brass plate** lies on the
  sand in front, carved with a turning arrow, its rim lit while you stand
  on it, with **3 lamps** that light one a whole turn. **Stand on the plate
  (within 0.9 m of its middle) and turn round 3 full times the same way
  within 20 s**: the strip's holes glow, a chime, and **Run** unlocks:
  **Shift runs** (`player.runSpeed`, 9 m/s). Turning back more than 0.45
  rad, stepping off, flying or taking longer starts the count again.
  Tested: 3 turns either way passes; 2.9 turns, mixed directions, off the
  plate or too slow fail.
- **Fly: the Wing Stone** (`src/levels/wingStone.js`, the same files): a
  carved slab at **the left edge of The Vault's pad** (sector 11, clear of
  the door's swing), carved **x + 0011 = 1010**, then x = and **a row of 4
  small stones** (click to light: lit = 1, the left the high bit). Light
  **0111** (the only x of 16 that fits): **wings of light unfold** from the
  slab (10 feathers, pieces of its one draw), a chime, and **Fly** unlocks:
  **Space jumps; held, you rise** (`player.fly.lift`) **to a ceiling of
  14 m** over the sand (never past the dome less `shot.domeClear`) **and
  hover, gliding** (`glideSpeed`, 7.5 m/s; Shift: run); let go and you
  settle back to the sand (a tap is a small hop). You never pass through
  the column, a machine, a shut wall or the disc's wall at any height (the
  walker, `src/engine/fly.js`: tested). **With Fly, a click on an unlocked
  sector on the big map flies you there** in a smooth arc (by angle and
  radius round the Gate, so it never comes nearer the middle than its ends;
  12 to 42 m up; landing on a free spot by the sector's machine, round every
  shut wall: section 6b); locked sectors do nothing.
- Both are **optional**: never on the main path, never needed to finish.
  Saved. Each has a Codex entry (on Act 2's page and Act 3's).

## 9. Extras

- **The Workbench** at the Gate: a free play table with every tool
  unlocked so far (section 9c).
- Later maybe: **ring save points**; replay rings; a **hex save code**.
- **Saves live in the browser**: one versioned key in localStorage
  (`config.save`: `binarydroolgame.save`, **version 16**), read and written
  inside try/catch, loaded on start. It keeps the sector states, which
  sectors have turned solid, the layers done, the gems and the Codex
  entries, every machine's state as left (Act 1's laser, loop, weights and
  dials; every lesson's settings), each gate's `{ open, set }`
  (`p.fences`), Run and Fly, the Wing Stone's stones, the Workbench's tools
  as left, the gems set in the cradle, the processor's drums, won, the final
  shot played, and the sun and moon's clock (`p.sky.t`). A save of version
  10 to 15 carries over with its progress kept (a version 10 save with the
  gates of its solved sectors open; a version 11 save drops The Vault's old
  gate; old creature fields ignored); older, broken or odd saves (or
  storage switched off) fall back to a fresh game. Never saved: the
  creatures, the dev switch. The mute toggle keeps its own key, and (Run
  29) so does the music's place (`binarydroolgame.music`: its piece and the
  time in it; section 11).

## 9b. The Codex and the cheat sheet

- **One data table** (`src/progress/codex.js`): **33 entries, one per
  sector** (the 32 lessons and the Gate; 44 with the extras below, all
  numbered 1 to 44 in play order), each tied to its sector: its
  name, its real name (e.g. "a half adder"), the Codex line its solve writes
  (its id in the save's codex list) and, where it helps, a small drawing of
  its rule (rows of bytes as lamps, or a small table: a truth table, the 8 4
  2 1 weights, the opcodes, a ring's byte). Four extras: the Switchboard's
  second byte, the held loop, the Run Stone and the Wing Stone; and the 7
  gate machines' entries (section 6b). Tested: 33 entries, each its own
  sector, each id the one its solve writes, every one earned by the end.
- **The Codex** (`src/codex/Codex.jsx`, an HTML overlay: nothing in the 3D
  world costs anything while it is closed): **C** opens it, or the "the
  Codex (C)" button on the big map; the mouse is freed, walking stops
  (`live.codexOpen`) and the ladder is held (`hold('codex')`); **C or Esc
  closes it** (a click outside it closes it and looks around). (Run 29)
  **In the game's own style, no parchment**: dark smoked glass in a
  riveted brass frame with filigree corners and a thin warm inner glow
  (`.brass-panel`, the hint card's), its title in brass small caps, its
  text the warm gold serif, brass tabs (the current one lit), brass buttons
  with a soft hover, the drawings in warm gold lines. **Pages by act** (Act
  1 to 5, the Gate: tabs, ‹ › or the arrow keys; on touch a swipe): **every
  entry always shows its number in play order, its own name and its place
  as the map has it** ("Ring 1 · slice 1", "the Gate": `placeOf`); the
  extras say where to look ("a carved stone near First Words", "a carved
  stone by The Vault", "the Switchboard's second byte", "the held loop", "a
  gate machine by the amber wall"); solved, its real name, its line and its
  drawing; unsolved, **"not yet solved"** (dim) and nothing of its lesson
  (`entryView`: tested against the real answers). At its foot: the page
  arrows, **"solved N of 44"**, **"gems N of 7"**, "make a cheat sheet",
  "close"; a help line "C or Esc closes · arrows turn pages" (on touch:
  "the back arrow closes · swipe to turn pages").
- **"Make a cheat sheet"** (a brass button: `.brass-button`;
  `src/codex/CheatSheet.jsx`, its content `src/progress/cheatSheet.js`):
  opens the sheet in a window of smoked glass and brass (`.brass-panel`);
  the printed page itself is dark ink on white, **one page** (190 × 255 mm:
  it fits A4 and US Letter with 10 mm margins; `@media print` in
  `styles.css` prints only the sheet) in **three columns**: every entry
  earned, by act, then the reference tables earned: **bits and place
  values** (the Pulley), **hex 0 to F** (Honeycomb), **the ASCII capitals**
  (First Words), **the six gate tables** and NOT (each once its lesson is
  solved: AND and OR at Doors, XOR at Poppy Field, NAND at One Crystal, NOR
  and XNOR at Truth Stones), **two's complement** (The Dark Ring), **the
  opcodes 1 to 5** (Instructions, Choices, the Gate solved), **the rings in
  binary** (each ring's row once its bands have shown on the Gate) and the
  circuits table (section 6b). "Print or save as PDF" opens the browser's
  print dialog. **Its page budget** (`config.cheatSheet`: 86 lines a column,
  7 pt text on 7.8 pt lines, wrapping at 40 characters, a block's gap 0.25
  of a line) is tested in Node with everything earned.

## 9c. The Workbench

- **Where**: at the Gate, **on the Gate spot's left as you face north**
  (232° round, 10.4 m from the middle: about 9 m west south west of the
  Gate spot), facing it, **off its view north**, clear of the jar, the
  processor, the furniture, the crystals and every beam leg (tested; the
  Gate's furniture and crystals keep off it: `gateKeep`). **Present from
  the start.** Rules `src/levels/workbench.js`, place
  `src/levels/powerLayout.js`, shapes `src/world/workbenchParts.js`, kit
  `src/world/powerKits.js`; **one draw** (the pieces shader, its fine parts
  their own near draw), a close view.
- A long brass and stone table with **three tools' upright stone panels**
  on it and **the program roll** standing on its own legs behind its right
  end (its little **pixel board** on a stand beside it, its flash lamps on
  the table). **Each tool appears once its lesson is solved; until then a
  covered brass plate.**
- **The byte register** (the Switchboard): 8 levers; their byte as 8 lamps
  (binary) and **hex** (two carved digits); **its capital letter** (First
  Words; blank if none) and **signed** (The Dark Ring: −128 to 127).
- **The gate bench** (Doors: AND, OR, NOT on A; One Crystal: NAND; Truth
  Stones: XOR, NOR, XNOR): A and B levers with lamps, **a crystal socket** a
  click turns to the next gate it knows (a right click back), its **truth
  table as 4 lit squares** (A B = 00, 01, 10, 11) and the output lamp.
- **The 4 bit adder** (The Abacus): two rows of 4 levers and **the sum
  with its carry** (5 lamps).
- **The program roll** (Instructions: LOAD, ADD, JUMP; Choices: jump if
  zero; the Gate solved: **5 FLASH**): **8 lines**, each an opcode drum and
  a number drum, run a line a beat on its own board; **FLASH lights a small
  row of 8 lamps** with the byte at memory address A (the Gate's memory
  wall).
- Saved: the levers, the crystal, the rows and the roll as left. Tested:
  every byte's readouts, every gate, every 4 bit sum, FLASH, the tools
  appearing lesson by lesson, its place.

## 9d. Carving, small text and the landing cue

- **Carved letters and digits everywhere** (the shared engraving code,
  `world/act2Parts.js` carveText and stroke; the Pulley's digits use it
  too): every stroke is **a rounded stadium with a slight bevel** (smooth
  normals; 16 vertices), and every glyph's corners are cut by a small
  chamfer (`config.carving`), so no glyph reads boxy.
- **Small text**: **every plaque's digits at least 9 cm** (Take Away's two
  rows, The Vault's equations, the Full Adder's sums, the Half Adder's
  table, the target boards' step digits in 12 cm cells: tested); **the
  program drums' digits 4.8 cm**; every drum's hit box 15 cm.
- **A branch that lands behind you** (`src/levels/landing.js`, read by
  BranchScene.jsx, BranchExtras.jsx and Sand.jsx; `config.landing`): when
  it lands on a new sector's receiver, **that receiver's rim pulses gold
  until you look at it once** (within 14° of the middle of your view,
  160 m), and **a faint gold glow runs along the sand under the branch's
  last leg for 6 s** (a band running toward the receiver; the sand's
  shader, by uniforms), so you know to look up and behind.

## 10. The legend map

- A small round **UN style map in the bottom right corner** (`map/Maps.jsx`
  LegendMap) showing the 33 sectors (the Gate in the center, ring circles
  and slice lines), **north up**, your marker (section 2b).
  - New sectors pulse gold, solved ones stay lit (gold for 1, cool blue for
    0), locked ones are dark; shut walls are lines in their act's lamp
    color; the finale's cues (section 2d).
  - It updates about 15 times a second, not every frame.
  - **A click on it opens the big map.**
- **M** (or that click) opens the big map, large and centered, with a side
  panel (smoked glass and brass, `.brass-panel`) holding the gems, the key
  and a button that opens **the Codex**. Its title reads **"Underboria"**.
  While it's open the mouse is free, walking stops and the ladder is held.
  **M or Esc closes it; a click anywhere outside the disc's circle and the
  side panel (pressed and released there) closes it and locks the mouse to
  look** (`bigMap.js` inDisc).
- **The big map** (`src/map/bigMap.js`, `BigMap.jsx`; `config.map.big`):
  the disc is one canvas, north up, a round window onto the disc. It shows:
  - the ring circles and slice lines, each sector's state color (new pulses
    gold) and its name (locked ones read "???"; solved ones their bit under
    the name), "The Gate";
  - the sand's hills softly shaded and the four element rings' tints
    (`RUN18_LAYERS`: `hills`, worked out once into a picture under the
    black; `elements`; `map/mapLayers.js`);
  - **every machine's footprint** from the layout files: the outline of its
    pieces on the sand, at its real spot and turn, with a short tick on its
    front side; the shifted machines are in the layouts, so on the map too.
    Brass for the 32 lessons' machines; sea-glass for the Gate's own pieces
    (the processor, the cradle, the Workbench), both relay masts, both
    stones and the prism. The Gate column in the middle;
  - each shut wall of light and its gate spot (section 6b);
  - **the held loop's legs and the branch's legs as they are live** (the
    branch only as far as it has grown);
  - your marker on top (an SVG layer).
  - **The mouse wheel zooms** from the whole disc down to **8×**
    (`map.big.zoomMax`), round the point under the mouse. **Dragging pans**
    (the disc never leaves the window). A press that moves more than 5 px is
    a pan, never a click.
  - **With Fly**, a click on an opened sector flies you there (section 8);
    locked ones do nothing. Without Fly a click on the disc does nothing
    (zoom and pan still work).
  - (Run 29) **On a touch screen**: a two finger tap on the world (or the
    map icon, top right) opens it; **two fingers pinch to zoom** round
    their middle, one finger pans, a tap picks (with Fly, a flight); a third
    finger is ignored; the back arrow or a tap outside closes it; its help
    text in touch words. Its disc is never wider than 92% of the screen
    (`map.fullWidth`; a desktop's 900 px minimum never reaches it), its side
    panel under the disc on a phone held upright.
  - **With the dev tools on** (section 13): a thin crosshair follows the
    mouse with the world x and z under it (to 0.1 m), and **a click jumps
    you to exactly that spot of sand, facing north**, pushed to the nearest
    free spot only if it is inside the column, a machine (the processor,
    the cradle and the jar's spot count too), a shut wall's wedge or past
    the disc's wall (`sectors/jump.js`, `sectors/obstacles.js`); with Fly,
    a **Shift click** flies you instead. The map stays exact at every zoom
    (Node tested).
  - It is redrawn only when something changes (`bigMap.js` tickMap, drawMap):
    a pan, a zoom or the crosshair on the next frame; the progress; your
    the live beams and the pulse about 15 times a second (`map.big.hz`);
    your marker (an SVG layer) moves on the frame, its transform written
    only when you have moved or turned.
    No 3D cost, no garbage in a redraw (Node tested).

## 11. Controls

| Input | Action |
| --- | --- |
| Click | Lock the mouse and look; "click to look around" shows until you do (a click during the fade in is fine). The music starts as the black lifts if the browser allows it, else at your first click, key, touch or wheel |
| Mouse | Look around (first person) |
| Esc | Free the mouse, close the map or the Codex, back out of a close view, or skip the final shot |
| W A S D or arrow keys | Walk (relative to where you look); a step also backs out of a close view |
| Shift | A light jog (with the Run power up: run) |
| Space | With the Fly power up: jump; held, rise to 14 m and glide; let go to settle back |
| C | Open or close the Codex (Esc closes it too; the arrow keys turn its pages) |
| E or click | Use what's under the center dot (within 4.5 m of your eyes; a ring round the dot shows how near); in a close view a click works the part under the mouse, E backs out |
| Right click (or Shift click) | In a program machine's, the processor's or the Workbench's close view: turns a drum (or its crystal) back a face (a close view never shows the browser's menu) |
| M | Open or close the big map (a click on the corner map opens it too; the wheel zooms to 8×, a drag pans; with Fly: click an unlocked sector to fly there; its button opens the Codex) |
| The mute button | Bottom left: all sound off or on |
| Shift + ? three times within 2 s | The secret dev switch (section 13); then F shows or hides the frame meter (a keyboard only: not on a phone) |

### (Run 29) Phones and tablets

Only on a touch screen (a coarse pointer with touch points: `engine/touch.js`
TOUCH, decided at load; a laptop with a touch screen keeps the desktop's
controls). The desktop's controls and look are unchanged. No mouse lock, no
center dot. The gestures are plain JS (`engine/touch.js`, `config.touch`;
Node tested with no garbage); the icons and the ring are HTML
(`codex/TouchControls.jsx`).

| Touch | Action |
| --- | --- |
| The left thumb (left half of the screen) | A small floating brass ring with a glass knob (96 px) appears where it lands; drag its knob for the way and the speed (walking, slower near the middle; past 82% of the way to its edge a jog, with Run a run); it fades away when lifted (the walker's tf, ts, tk) |
| A drag anywhere else | Look (0.0058 rad a pixel, smoothed over a few frames, never lost) |
| A short tap (under 250 ms, under 12 px) | Use what is under it within reach, as E does (Interact.jsx `live.tapUse`; the nearest within 22 px counts: `nearestPick`), the rabbit and the jar too; in a close view, work the part under it (the same tolerance); in a close view with nothing to work, back out; in the final shot, skip it |
| A long press (450 ms) | In a close view: the right click (a wheel turned back) |
| A two finger tap | Open the map |
| Icons top right | The Codex, the map, mute (32 px brass, in the mute button's style; inside the safe area) |
| The back arrow, top left | Only in a close view, the map or the Codex: back (the cheat sheet to the Codex, the Codex or the map closed, a close view backed out of) |
| The rise arrow, bottom right above the corner map | With Fly: Space (press: a jump; hold: rise) |
| In the big map / the Codex | Pinch to zoom, drag to pan, tap to fly / swipe to turn pages |

- **Screens**: landscape and portrait; a close view narrower than 3:2
  (`touch.fitAspect`) pulls back along its line so its machine still fits;
  the page never scrolls, bounces or zooms (the viewport meta with
  `viewport-fit=cover`, `touch-action: none`, Safari's gesture events);
  the notch and the home bar kept clear (`env(safe-area-inset-*)`); the
  hint card, the notes and the Codex scale to the screen. "Make the window
  bigger" only on a desktop.
- A keyboard on a tablet still works (the ring and the rise arrow set the
  jog and Space only while in use).

### You: first person

- **Your eyes** are 1.7 m up (`player.eyeHeight`); no body is ever drawn.
  The mouse looks around; the Gate column, the machines, every shut wall
  and an invisible wall at the disc's edge stop you.

### Sound and the mute toggle

- Every sound is made in code (Web Audio) except the music, and all of it
  goes through **one master gain** (`engine/sound.js`).
- **The music** (`config.sound.music`), (Run 29) **in pieces**: 10 pieces
  of about 20 minutes (20.9), AAC 80 kb/s stereo, about 12.9 MB each, in
  `public/audio/` (`underboria-01.m4a` to `-10`, tracked in git), listed in
  `engine/musicList.js` (written by `tools/cut-music.mjs`, which cuts
  `media/original/audio.m4a`, git ignored and out of `public/`, with
  `ffmpeg-static`; each piece runs 0.5 s into the next). **The player**
  (`engine/music.js`, plain JS): the pieces in order, looping back to the
  first; two audio elements take turns: the next piece starts loading
  20 s before the end (`music.ahead`) and a **0.5 s cross fade**
  (`music.crossfade`, each element's own gain) hides the join; only the
  playing piece and the next are fetched; never two playing but for that
  half second. (Run 28) **As early as the browser allows**: App.jsx tries
  to start it the moment the black lifts; a browser that blocks sound
  until a gesture refuses that, and then the very first gesture of any
  kind starts it (`sound.js` MUSIC_GESTURES, listenForMusic). Its elements
  are made only then (preload none); muted, nothing starts. It fades in
  over 4 s to 0.3 (once a visit) into the master gain. **It pauses whenever
  you leave** (the tab hidden, the window losing focus, minimized, the
  screen locked, pagehide) **and resumes exactly where it stopped** when
  you come back (focus, pageshow or visible), unless muted. **Its place**
  (the piece and the time) is saved every 10 s while it plays and whenever
  it pauses (`music.placeKey`, try/catch), and a new visit starts there.
- **The mute toggle** (`src/codex/MuteButton.jsx`, `config.sound.mute`): a
  28 px round brass button with a glass face and an engraved speaker (a
  slash when muted), bottom left (on touch: 32 px, top right with the map
  and the Codex), above every overlay, shown in close
  views, the map and the Codex (hidden only in the final shot). It mutes
  all sound (the master gain to 0, the music paused), remembered in its own
  localStorage key (`binarydroolgame.muted`). Its press never reaches the
  world (it never locks the mouse).

## 12. Opening

- **While the world builds** the black shows a small **brass ring of 8 bit
  lamps counting up in binary** (the highest bit at the top, the bits
  clockwise, as the rings' bytes go; the lowest blinks every 2 ticks,
  `start.loader.tick`), a soft pale gold **Gate pulse** breathing in its
  middle, and a few **0s and 1s drifting slowly** round it in the digits'
  own font (Noto Sans Mono). No words. It is HTML and CSS only (no WebGL),
  put into index.html by vite.config.js's `game-loader` plugin
  (`src/engine/loader.js`), so it shows from the page's first byte, while
  the code downloads and parses too. It fades out with the black and
  leaves the page (App.jsx hideLoader).
- **The loads start together** (World.jsx startLoads): the desktop
  picture (the Gate column's painted clouds), the textures and the HDR,
  and the digits' font (the note is drawn, no font).
- Under the black the 3D world loads, builds and warms up (section 13),
  with the camera already at the start. Then the black **fades away (about
  1 s, `start.fadeSeconds`)** and you are in first person.
- **You start near the disc's far south wall**: bearing 190°, 207 m from
  the Gate's middle (`player.start`; `sectors/start.js` START, inStartView),
  on open sand at least 20 m from every pad, beam leg, surge path and
  machine and far from every gated sector's seams (tested), **facing north
  toward the Gate**. Its own view toward the Gate (70 m long, 6 m either
  side) and 6 m round it stay clear of props. A fresh game and the dev
  panel's "reset progress" set you here.
- Browsers only lock the mouse after a click, so a soft "click to look
  around" note (with the controls) shows until the first click; a click or
  a key during the fade is fine. (Run 29) On a touch screen: "drag to look
  around · your left thumb walks · tap to use ..." until your first touch.

## 13. Performance and testing

**The frame and the ladder.**
- **60 fps, evenly paced**, driven by `requestAnimationFrame` and the
  display's own refresh (never `setTimeout`; `src/engine/loop.js`). A 60 Hz
  screen draws every frame; a 120 Hz screen draws every other frame. Never
  more than 60: a 75 Hz screen draws every other refresh (37.5 fps), 144 Hz
  every third (48 fps) (`performance.maxOverTarget`).
- **The screen's rate** is measured from the frames: each window's typical
  (median) gap is snapped to a real screen rate (48, 50, 60, 72, 75, 90,
  100, 120, 144, 165 Hz), and the guess changes only when several windows in
  a row agree (a slower rate must also be as steady as a real screen's). A
  screen faster than the frames really arriving is never assumed.
- **Auto quality ladder, resolution first** (`src/engine/ladder.js`): every
  step is a draw resolution (device pixels per CSS pixel, never above the
  screen's own) plus an effects level plus a frame rate. On a retina
  screen: 1.5x high → 1.25x high → 1x high → 0.85x high → 0.85x medium →
  0.85x low → 0.7x low (all at 60 fps: `performance.lowScale`) → 0.7x low at
  30 fps, the very last step. A plain screen skips the scales above 1x.
  Bloom works at half the drawn size.
- **The GPU picks the starting step** (`gpu.js`): every 3D canvas asks for
  the strong GPU (powerPreference 'high-performance'). Intel and other
  built-in graphics start at 1x, unknown GPUs (Safari says "Apple GPU";
  Brave hides the name) at 1x, strong GPUs at 1.5x (`performance.gpuStart`).
- (Run 29) **A touch device starts at 1x and medium** whatever its GPU
  (never the phone's full pixel ratio: `config.touch.start`, `buildLadder`
  with it, `startStepFor` 0), and every level there takes the lightest fog
  steps (1) and at most 0.45 of the props (`quality.js` levelSettings(level,
  true): uniforms and counts only, made once a level); the same ladder steps
  down from there (0.85x medium, 0.85x low, 0.7x low, 30 fps). Tested in the
  real World on the touch path (`test/run29d.test.js`, its own process).
- **Stepping down: only many missed beats over time; a stall or a long
  task alone never does.** A second is slow when more than 15% of its
  frames missed their beat **and** at least 6 did, or when its *typical*
  frame (the median) is under about 52 fps, or when it holds 2 or more
  stalls. A stall over 250 ms is left out of the numbers, and the second it
  falls in and the next never count as slow. Three slow seconds in a row →
  one step down. **Nothing is judged before landing** (until 6 s after the
  black begins to fade: `performance.landSettleSeconds`) **or while the map
  or the Codex is open**, and after the tab comes back it waits 3 s. It
  steps back up only after a long smooth stretch (90 s), on trial, with
  backoff and no flip flopping; a step down taken at the Gate steps back
  up sooner once you leave (section 2c).
- Quality steps change only uniforms and instance counts (the grass, rocks,
  crystals, props, particles, the binary rain), the texture detail (a mip
  bias, `uTexBias`) and the draw size, never shader code, and (Run 29) never
  geometry: the sand's cut, the floating bits' count and the column's sides
  are fixed at the starting quality (tested: no geometry rebuilt across the
  quality steps). The glow (bloom)
  is never rebuilt: its strength is set on the effect object, and at "low"
  it is only switched off (strength 0, its blur skipped).
- Every moving thing runs on real elapsed time; the animation clock is
  wrapped back by whole 300 s loops so nothing loses precision in a long
  session. Fog hides distance; only nearby sectors are fully drawn, far
  things are culled. Beams are math plus glowing lines (no physics engine).
  The render loop stops when the tab is hidden; on a desktop, below a 900 ×
  600 window a "make the window bigger" note shows and nothing draws
  (phones and tablets play at any size).

**Nothing compiles or uploads after the black lifts.**
- Every texture and the HDR are loaded, decoded and uploaded under the
  black (`world/assets.js`; materials read them through `ASSET_UNIFORMS`).
  Every shader is compiled under the black (compileAsync over every mounted
  material, hidden or not; Act 1's machines and surges built at load,
  shown once their sectors unlock).
- **The warm up pass** (`engine/warmup.js` warmScene, World.jsx's WarmUp)
  uploads **every texture the materials hold and every skeleton's bone
  texture**, then **draws everything once** with every drawable shown and
  culling off (every geometry's buffers, every program variant a draw
  picks, every pipeline the driver builds at a first draw), all under the
  black; the big map's hills picture, the note and the digits' font are
  made there too. A texture made at runtime is made before the warm up and
  never redrawn after landing. Every material is named after its program
  (the SHADERS lists: `world/shaderNames.js`).
- **The late guard** (`late`, `stepGuard`, fed by FrameDriver.jsx; programs
  counted by id: `lastProgramId`, `programsSince`; `late.nameOf`, set by
  World.jsx, names a late program by the material drawing with it): the
  frame meter's line "since landing: late compiles: N (their names) · late
  uploads: N" must stay 0.
- **No rebuilds in a render**: what a render hands down is made once
  (World.jsx slices the props' base clusters once; the branch machines'
  material is keyed on `sector.level`), so a re-render never remakes
  materials, buffers or programs.

**The sand's cost by quality** (uniforms only). Per pixel, worst case (a
pixel near you in the Fire ring):

| | value noise calls | texture fetches | caustic iterations | slot loop steps (contact feet + crystal spots + lanterns + beam pieces) |
| --- | --- | --- | --- | --- |
| high | 20 | 4 | 8 | 16 + 8 + 4 + 18 = 46 |
| medium | 4 | 4 | 6 | 8 + 4 + 4 + 18 = 34 |
| low | 4 | 4 | 3 | 4 + 2 + 4 + 18 = 28 |

(a value noise call is 4 hashes; the ripples are 9 of them, the fire's
ember cracks 7, the grain and the patches 4; at medium and low the ripples,
the earth's pebbles and the ember cracks drop out by a uniform branch,
`qualityLevels.*.sandDetail`; the contact shadows take only the nearest
`footSlots` footprints and `spotSlots` crystal spots). The hills stay in
the vertex shader only. The fog banks add 2, 2 or 1 samples a sight line
(an arithmetic hash, no sin; the crystals' banks worked out once).

**No garbage per frame.** No new vectors, colors, arrays, objects or
closures in any frame's work; numbers a frame rewrites live in objects' own
fields or typed array slots; per-frame logic is plain JS so the Node heap
checks can run it 10,000 times (in chunks of 1,000 frames with a
collection before each, frame code apart from clicks and re-syncs, with
long warm ups where V8 tiers up late). A frame function shared by walkers
of different shapes gets one copy per shape (or one scratch of one shape:
the wall rule's `WALL`, the critters' `FOOT`). New per-frame code notes its
time for the frame meter (`note('world: ...', ms)` in `busy.js`).

**Fixed slots** (no changing counts, no define changes): the light slots
(`lights.js`: 4 nearest lights, the beam's 8 pieces a laser, the sky's 2),
the particle pool (`particles.js`: 1,536 particles, 48 emitter slots; slot
0 the loop's sparks, slot 1 the branch's), the contact slots, the laser
strips. A new light source registers once (`addLights`, `useLanterns`);
emitters register once (`addEmitters`) and are switched with `setGroup`.

**The dev tools** (all of them, on every host, localhost too):
- **Off for every player**, off at every page load, never saved. **The
  secret switch** (`src/engine/env.js` setDev, secretPress;
  `config.dev.secret`): hold Shift and press **?** (or / with Shift) three
  times within 2 s; it toggles every dev tool on, and again off, never
  while typing in a field; a tiny brass note says "dev on" or "dev off" for
  1.5 s. No URL switch turns anything on (the address's query does
  nothing).
- **The dev code is its own chunk** (`src/dev/DevTools.jsx`: DevPanel,
  PerfMeter, CheatButton, devJump; its frame work wired through env.js
  `devState.step`), loaded by a dynamic import the first time the switch
  turns on (about 13 kB), so players never download it. A player's Fly map
  flight works without it.
- **The frame meter** (`src/dev/PerfMeter.jsx`; F shows or hides it, only
  with the switch on): target and real fps, frame pacing, missed beats,
  stalls, the quality step and draw scale (and whether the ladder is held),
  the typical frame rate it judges by, **the last step down with its reason
  and time**, the GPU the browser reports and the game's own WebGL
  renderer string (`gpu.js` rendererOf), the screen's pixel ratio and the
  real drawn size, long tasks while loading and since landing, **the top
  causes of long frames** (`src/engine/busy.js`), the late guard, the held
  loop's state and re-aims, the spider's line.
- **The dev panel** (`src/dev/DevPanel.jsx`): **next step** at its top,
  play the whole game, reset progress, solve this sector (the sector you
  stand in, by its real answer, the branch reaching on; within 6 m of a
  stone, that stone; at the Gate, the processor; at the Pulley, every gem
  the cradle lacks), unlock everything, the skips (to the laser; to Act 2:
  the loop locked, the prism up, the branch toward Honeycomb; to Act 3 end:
  the branch at The Multiplier; to Act 4: at Doors, 3 gems; to Act 4 end:
  at The Cipher, 3 gems; to Act 5: at Instructions, 4 gems; to the Gate: in
  the Gate's receiver, 7 gems), unlock power ups (Run and Fly, both stones
  done), replay the finale (the cradle full, the processor solved, the cube
  shut and spinning again), spider off / on, fire the laser (on or off
  whatever the progress says), aim the mirrors (the solver's answers; again:
  back to start; a locked loop keeps its aim: section 2d).
- **Next step** (`src/dev/walkthrough.js` STEPS, plain JS, Node tested;
  `src/dev/nextStep.js`, its 3D side; its label "step 7 of 47: Honeycomb's
  gate", "all done" after the last): **the whole game one click at a time,
  47 steps**: the Switchboard, the Pulley, the two mirrors, the second
  byte, the aim and the loop (6), then every branch stop in order with each
  gate machine just before its lesson (the gates are steps 7, 10, 13, 22,
  26, 33, 37), the cradle (42), the processor (43), the word going up (44:
  the cube's opening and the jar's sink fast forwarded, the jar landed and
  its note's close view open, `live.openNote`), the final shot (45: "close
  the note"), the Run Stone (46) and the Wing Stone (47). Each click works
  out the first step not done from the real saved progress (so it works
  after a reset, a skip or mid game, and never does a step twice); grows a
  still-growing branch at once (`act2.js` finishBranch); stands you about
  3 m out on the step's machine's front side, on free sand outside every
  shut wall (`dev.walk`, `standFor`), **facing the machine**, looking a
  little down; and solves the step through the same code as "solve this
  sector" and the skips.
- **A cheat for every machine** (`src/dev/cheats.js` registerCheat,
  createCheatRun, stepCheatRun): each machine (every puzzle, every gate
  machine, the cradle, the processor, both stones, the jar's note) has a
  click script computed from its own state (the kits' `cheat()`, Act 1's in
  `world/act1Clicks.js`, the gate machines' `gatePlan`, a search over their
  settings), run through **the same click handlers the mouse uses** (each
  scene registers its own `use`: never a state set), one click every 0.45 s
  at 1x, waiting for the timed ones. In every close view a small brass
  "cheat" button at the bottom right runs it.
- **Play the whole game** (`src/dev/playthrough.js` the director,
  `playEnv.js` the 3D side's world, `devPlay.js` its state, World.jsx
  DevDriver): from the first step not done, each step is a glide (a map
  flight arc rising 6 m, 2 to 4 s at 1x, turning you to face the machine),
  its close view held 1.5 s, its cheat, its completion held 2 s, then up to
  6 s following the light (the surge, the branch to its next receiver, a
  wall draining, a Ring Lock's new bands); the finale at real speed (the
  note held 4 s, the final shot); the Run Stone's turns are camera turns.
  Pause / resume (only Esc or the button pauses it), next, 1x 2x 4x, stop.
  A full play from a fresh game takes about 12.5 min at 1x.

**Tests** (`npm test`, plain Node, `test/*.test.js`): every puzzle's solver
(each answer the only one), the unlock graph, the saves of every version,
the beam engine and every leg clear, every piece on the sand, the walls'
rules, the creatures' long walks (`test/helpers/playEnv.js`: the whole game
in Node on fake time; `test/helpers/kitCheat.js`: a branch kit's cheat in
Node), the heap checks, **the shader check** (every file with GLSL exports
`SHADERS`; `npm test` builds every program the way three.js does for WebGL
2 and compiles and links it with glslangValidator), the warm up against a
real three.js renderer on a stand-in WebGL context
(`test/helpers/fakeGL.js`) and **against the real World**
(`test/helpers/worldMount.js`: the real World's Scene bundled with rolldown
and mounted by R3F's createRoot, run through every state: a walk over the
disc, every quality level, close views, the map, the Codex, the sky's
phases, everything unlocked, the whole game to won, the finale replayed:
nothing built, released or uploaded after landing; every program named).

## 14. Build order

| Milestone | What |
| --- | --- |
| M1 | Walk the Gate area. |
| M2 | The full disc, sectors and legend map. |
| M3 | The sector system, holograms and the Ring 1 lantern. |
| M4 | The light, mirror and receiver system (the beam engine), and Act 1 of the beam spine. |
| M5 | The rest of the Signal lessons, along the beam path. |
| M6 to M8 | Arithmetic, Logic and Light, The Machine, along the beam path. |
| M9 | The Gate finale, cube and jar. |
| M10 | The Codex, Workbench, saves, polish. |

**The runs** (the full story of each: `docs/history/SUMMARY_runs_1-26.md`,
then `SUMMARY.md`):

| Run | What |
| --- | --- |
| 1 to 6 | The Gate area, the disc and its sectors, both maps, the sector system and saving, holograms, the lantern lighthouse, the frame rate rules and the quality ladder, the Switchboard (M1 to M3) |
| 7 | The speed fixed (no garbage, no mid-game compiles), first person only, the beam spine's unlock graph, the surge to A |
| 8 | Act 1 playable start to finish: the Pulley, B and C, the second byte, the laser, live aiming, the held loop (M4) |
| 9 | The look: CC0 materials and an HDR, the act themes and crystals, life in every sector, lanterns, the Gate's furniture |
| 10 | Act 2's branch and lessons 5 to 10 (M5) |
| 11 | Lessons 11 to 16, all of Ring 2 (M6) |
| 12 | Lessons 17 to 22, Act 4 |
| 13 | Lessons 23 to 27, The Cipher's relay (M7) |
| 14 | Lessons 28 to 32, the program engine, the branch into the Gate's receiver (M8) |
| 15 | The Gate finale: the cradle, the crown mirror, the processor, the cube, the jar, the final shot (M9) |
| 16 | The Codex and cheat sheet, the power ups, the Workbench, polish, `TEST_GUIDE.md` (M10) |
| 17 | Next step and the big map |
| 18 | The Gate fixes, hills, drifts, contact shadows, the four elements, the rabbit and the jester |
| 19 | The column as a ray of light, the drums' windows, the held loop for good, the jester as a real character, the rabbit's hints |
| 20 | The pointer and hover ring, the sector gates' machines |
| 21 | The warm up pass and the late guard, 7 gates |
| 22 | The loading animation, the south start, the spider |
| 23 | Every machine's cheat, play the whole game |
| 24 | Simpler creatures: the spider a spy, the rabbit plays |
| 25 | The walls of light from the start, the crystals' light and garden, fog banks, the sun and the moon |
| 26 | The speed regression fixed, the warm up checked against the real World, the shafts, the jester leads; feature complete |
| 27 | The dev tools hidden behind the secret switch; one wall rule for every walker, the spider never vanishing in view and its red dot, the jester's lead on a finer grid; frosted prism crystals, the big map's title and closing, the brass panels, the music and the mute toggle; dead exports and tools trimmed |
| 28 | The spider silent, flying through the orbs, the music as early as the browser allows, backing out of a close view straight along its line |
| 29 | The spider's soft red beam toward you and its red lenses, one shaft look for every laser; the Codex in brass and glass, numbered with places; the music in 10 pieces, pausing whenever you leave; phones and tablets; the full scan before GitHub |
| 30 | The spider, chased, leads you into a dead end and watches, then darts past you; never stuck, never gone in view |
| 31 | The gate machines in order: each works at its turn, and before it (or any machine whose turn has not come) a click shows the "not yet" card |

## Milestone checklist

- [x] **M1** to **M10** (Runs 1 to 16): every milestone above.
- [x] **Runs 17 to 26**: the testing tools, the world upgrade, the browser
      test fixes, the sector gates and walls of light, the creatures, speed,
      the sun and the moon. **The game is feature complete** (Run 26).
- [x] **Run 27 A**: every dev tool off for every player on every host, off
      at every load, never saved; the secret switch (Shift + ? three times
      within 2 s, its brass note); the URL switches gone; the dev code its
      own chunk (`src/dev/DevTools.jsx`, about 13 kB, loaded on first use).
- [x] **Run 27 B**: one wall rule (`levels/gates/wallRule.js`) for you, the
      rabbit, the jester and the spider (the keep out and the step check;
      every spot, pop and pop in on your side of every shut wall); the
      spider never vanishing in view (pops only out of your view cone or
      deep in the fog; on foot otherwise) and its harmless red laser dot
      (Run 29: replaced by its beam toward you);
      the jester's lead on a 2 m grid, 4 m off every wall, arriving and
      stepping aside round the machine's far side.
- [x] **Run 27 C**: the crystals as frosted prism glass; the big map titled
      Underboria, closed by a click outside its disc and panel; the brass
      and smoked glass panels and buttons; the music (then one file; Run 29:
      in pieces in `public/audio/`) and the mute toggle.
- [x] **Run 27 D**: trimmed: the dead exports, `tools/build-man.mjs`,
      `tools/gate-counts.mjs`, gltfpack, the unused config; `artifacts/`
      out of git (on disk only); this document rewritten to describe only
      the game as it is.
- [x] **Run 28**: the spider silent; nothing that moves you reads the sun
      or the moon; the music at landing or the first gesture; backing out
      of a close view along its line.
- [x] **Run 29**: the spider's beam (no dot) and red lenses, one beam look;
      the Codex restyled and making sense; the music in pieces (pause on
      leave, its place kept); phones and tablets (`npm run phone`); a full
      scan of every file.
- [x] **Run 30**: the dead end pockets (`world/pockets.js`); chased, the
      spider leads you into one, watches you come and darts past you;
      never stuck (headway, slides, darts), never popping in view or near
      you.
- [x] **Run 31**: every gate machine played to its turn by the player's
      path in the real World (E, a click, a tap; the dot finds it first
      from every side); before its turn, and for any machine whose turn
      has not come, the "not yet" card (what comes first and which way).
- [ ] **Next**: testing from `TEST_GUIDE.md` on the 2018 MacBook Pro in
      Brave and on a phone and a tablet (section 1 of the guide), and fixes
      from what it finds. After launch: Master layers, the
      bonus puzzles (section 8), a hex save code.

## 15. Standing rules for every run

- No headless browsers. Check with `npm run build` and `npm test` (which also compiles every shader). Never leave a server running.
- Never touch the keychain or git config; no GitHub, remotes, pushes or Vercel.
- Work only inside this folder. `artifacts/` is a reference shelf (on disk
  only, out of git): the game never imports from it.
- All npm commands use `--cache /Users/pat/projects/binarydroolgame/.cache/npm`. No npx.
- Web, desktop and touch (Run 29: phones and tablets with their own small
  controls; the desktop's unchanged). 60 fps cap (evenly paced: every other
  frame on 120 Hz), auto quality ladder (30 fps only as the last step),
  render loop stops when the tab is hidden, on a desktop nothing draws
  below 900 × 600.
- Every look and feel number lives in `src/game.config.js` with a comment.
- First person only.
- A puzzle gets a carved picture sign (no words) only if it needs one.
  Every puzzle stands on a flat sand pad, every piece on the sand's real
  height (tested).
- No garbage per frame; nothing compiles or uploads after the start
  (tested in Node: the frame updates' heap, every shader compiled, the warm
  up against the real World).
- `npm test` (plain Node) must pass; every puzzle gets a solver test there.
  Puzzle rules live in plain JavaScript (`src/levels/`, `src/beam/`, no
  three.js) so Node can solve them; the 3D side only shows them.
- Every run adds its section at the top of `SUMMARY.md`, with the model
  used (Runs 1 to 26: `docs/history/SUMMARY_runs_1-26.md`).
- `CLAUDE.md` holds the working rules for every run.

## Open questions

- **The game's name.** (Working name: binarydroolgame; the big map reads
  "Underboria".)
- **Sector names**: do the sectors on the map use the level names, or their
  own place names? (For now: the level names.)
- **Ring names on the map**: Signal, Arithmetic, Logic and Light, The
  Machine, or something more in-world?
- **Which art** goes in the Shattered Painting bonus puzzle.
- **Hex save code**: wanted at launch, or later?
- **Master layers**: after launch.
