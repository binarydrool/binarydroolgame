# Game Design (source of truth)

This file is the source of truth for every run. If code and this file
disagree, this file wins (or gets updated on purpose).

---

## 1. What it is

- A **first person 3D puzzle game** (your eyes are 1.7 m up; no body is
  ever drawn) that teaches how computers really work, from one bit up to a
  running program.
- A **pre game to intro computer science**, for smart kids and curious adults.
- **Challenging, not a quiz.**
- **Web only, desktop, mouse and keyboard.** No phones.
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

## 2b. Art direction and the acts' themes (Run 9)

- **As real as possible. Elegant old world: steampunk meets Mozart meets
  industrial**, sunk in the sea: ornate brass, curled filigree, rivets and
  bolts, pressure gauges with live needles, gears that turn, small organ
  pipes, steam valves and pipes, chains with real links, carved stone
  bases, old gnarly machinery. Everything is lit by the water from above,
  warm lanterns and the laser's red.
- **Real materials**: free CC0 PBR textures (Poly Haven, ambientCG):
  polished brass, aged brass with patina, dark iron, rusty iron, carved
  stone, old wood, sea rock and the sand (`public/assets/`, listed with
  their sources in `public/assets/LICENSES.md`, made by
  `tools/fetch-assets.mjs`). One small CC0 HDR (Poly Haven,
  `industrial_pipe_and_valve_01`) is prefiltered once under the black and
  tinted by the water, so brass and glass reflect a sea world. Glass, the
  flames, the glowing engravings and the gauge faces are drawn by the shader.
- **One shared machine material family** (`world/switchboardMaterials.js`):
  every machine piece says what it is made of; it keeps the dissolve (the
  hologram turning solid), the loop's red, the orb's light and the fog.
- **Each act has a theme and a crystal color.** Thin obelisk crystals
  (tall, narrow, faceted, glowing softly inside, a slow pulse) grow out of
  the sand in same colored clusters round each sector's pad in its act's
  color. Every new level (Run 10 on) is built in its act's look: its theme,
  its crystals, the shared materials and its life (steam, gears, gauges,
  lanterns).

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
  the crystal clusters; flickering lanterns; turning gears. Every built
  machine has it; every unbuilt sector has ambient life on its pad (wisps,
  a few bubbles, its crystals glowing). Only the nearest emitters wake (the
  nearby sectors range), so far sectors cost nothing.
- **Lanterns**: ornate brass and glass lanterns stand on the sand at every
  machine (two each; the Pulley also has a brass work lamp under its top
  beam). Their warm, flickering light lights the machine and the sand. A
  fixed number of light slots reaches the shaders (the nearest lanterns):
  the light count never changes.
- **The Gate**: a little see-through, a real column of light and water;
  besides the drips on its edges, random drips of light run down its whole
  surface (many thin lanes, timed by a seeded hash: they look random, cost
  nothing and repeat on the clock's 300 s loop).
- **Round the Gate**: sea grass that sways, noise shaped rocks, the Gate's
  own pale crystal clusters, and sunken old world pieces: broken carved
  columns, fallen column drums, half buried brass pipes (bubbles rise out
  of them) and gears, an old valve wheel. Never in the beam's path, never
  blocking the landing spot's view north (tested). A thinner scatter of
  rocks and sea grass across the whole disc travels with you like the sand
  (small enough to stay under the beam, never on a puzzle pad).

- **(Run 25) The look** (where this and the Run 20 and 21 text below disagree, this wins):
  - **The light installations are removed entirely** (their plan, shapes, lamps, halos, shafts, config, keep outs,
    map dots, warm up and shader entries, the machine family's glass part 33). The Run 20 and 21 bullets below are
    history.
  - **The crystals take their light**: every crystal cluster is one light in the lanterns' list
    (`world/crystalGarden.js` clusterLights, `config.crystals.light`), in its act's color, **breathing slowly**
    (its own seeded 6 to 10 s breath, ±8%, a whole number of breaths per 300 s; never a flicker or a flash); the
    nearest win the fixed 4 light slots (the slot count unchanged). The crystals' glow is a little brighter (0.78,
    was 0.62) and their inner pulse a slow breath (9 s, ±12%). Each light is weaker than an installation's was
    (1.25 at 5.5 m against 1.7 at 6 m), so the darkness stays.
  - **The crystal garden**: 2 or 3 more clusters in every sector (`config.crystals.extra`), spread 15 to 36 m from
    its pad, placed by the installations' old rules (inside their sector, off pads, beam legs and Act 1's surge
    paths, the start's and the Gate spot's views north, the Gate's machines and the jar, every machine, lantern,
    stone, relay and gate machine, the props, every wall's seam, 7 m from any other cluster), on the sand. The base
    clusters (3 round each pad and the Gate's 9) are unchanged, and the gate machines, the props and the rabbit's
    sniffing spots read only those, so nothing else moved.
  - **The finale cube's edges are iridescent** (a thin film: the hue turns with the view angle and slowly along the
    edge and over time, oil slick colors, soft: `finale.cube.iris`, the machine family's `uIris`), not yellow.
  - **Fog banks** (`config.world.fog.banks`): slow drifting banks across the whole disc, a 3D noise density field
    that is part of the world's one fog (`world/shaders.js` fogBankAt, fogB, fogTau: every material that fogs
    sees it). They are thick low by the sand, thinning above 6 m, and thinner near the Gate's area (to a quarter
    at its middle) so the way stays readable. They drift with the current and slowly change shape
    (`world/fog.js`, wrapping where the noise repeats: never a jump). A bank veils what lies beyond it (its own
    fog per meter of it on the way); between banks the water is a little clearer. Cost: 3 noise samples along
    each sight line at high quality, 2 at medium, 1 at low (`qualityLevels.*.fogSteps`, a uniform: no
    recompile).
  - **The lasers in the fog** (`config.beam.shaft`): the held loop's and the branch's red light shows as a soft
    red shaft only where a fog bank lies along the beam (its density at that point of the beam, soft across, a
    little brighter looking along it, fading from 45 m to nothing at 120 m and seen through the fog between); in
    clear water only the thin core and glow, as before. The finale beam's shaft is warm (the same shader).
    **(Run 26) As real scattered light** (where this and the lines above disagree, this wins): the light a sight
    line gathers passing r meters from the beam, through the bank's density **at the beam itself** (its own point
    and height: 1.92 m for the held loop, 2.9 m for the branch, where the banks are about 0.97 and 0.76 of the
    sand's), round and soft across (a soft core and a halo out to 0.6 m: `beam.shaft.core`, `soft`, `halo`),
    stronger looking along the beam (the path through its light is longer: up to 2.4 times), no flicker (nothing in
    it moves with the clock), seen through the fog between you and it a little thinner (`shaft.fogLeft`) so it
    reads **from 5 to 120 m** (fading in from 1.5 to 5 m, so never a red wash over your eyes under the beam, and out
    from 115 to 150 m). In a bank of density 0.7 at the beam, 5 cm off its line, it is about 0.66 of the beam's color at 20 m and 0.24 at 120 m. Clear water:
    nothing, only the core and its glow. `world/laserStrips.js` shaftAt is its JS twin (the tests).
  - **The hint card** (the rabbit's; there is no other in-world card): dark smoked glass in a riveted brass frame
    with small filigree corners and a thin warm inner glow; its title in brass small caps, its text a warm gold
    serif (the Codex's); no paper. The same size, place and timing.
  - **The map marker**: on the corner map and the big map you are a bright pulsing gold dot with a ring pulsing
    out from it and your heading arrow, drawn on top of everything (`map/Maps.jsx` YouMark, CSS animations; the
    big map's is an SVG layer over its canvas: `config.map.you`).
  - **The jar's note reads only "♥"** (a heart drawn by hand; no words).
- **(Run 21) The light installations, rebuilt in the game's own look**:
  the Run 20 kinds read as random objects and flashing lights, so all 12
  are gone. Now **one stands by every sector's pad, and 3 round the Gate**
  (35), each **built from its act's own machine language** (its brass,
  iron, carved stone and wood, its lamps and its crystal glass in its lamp
  color; `installParts.js`), so they read as part of the world's
  machinery: **Act 1** a sunken power station's **insulator post** (three
  ribbed glass insulators on an iron crossarm, a soft spill of light
  below) and a **cable drum** in an iron cradle with a glowing glass core;
  **Act 2** a **telegraph pole** with glowing glass insulators and a
  **honeycomb lantern** (a hexagonal brass lantern of glowing cells);
  **Act 3** a **clockwork gear lamp** (a brass gear turning slowly round a
  glass globe) and a **counting frame lamp** (rods of glowing glass beads);
  **Act 4** a **brass observatory lamp on a tripod** (a soft beam from its
  lens) and an **armillary** of slowly turning rings round a glowing
  crystal heart; **Act 5** an **organ pipe lamp cluster** (each pipe's
  mouth a glowing glass band) and a **steam lantern on a small flywheel
  stand**; **the Gate** pale gold **crystal braziers**. The ring's element
  dressing stays as it was. No two of a kind within 30 m.
  - **Real light, never a block** (no solid geometry for light): every
    lamp has a **soft additive halo** that fades smoothly to nothing at its
    edge (one draw for all, far or near: from afar they read as warm
    points); a beam (the observatory lamp's, the insulator post's spill) is
    a **soft additive volume** that fades along its length and toward its
    silhouette (by the view angle), sees the fog, carries a few slow
    drifting motes, never brighter than a soft haze (one draw for all).
    Their glass glows softly in the act's lamp color.
  - **No flashing**: each lamp **breathes slowly**, its own seeded breath
    of 4 to 8 s (a whole number of breaths per 300 s), at most 14% (± 7%):
    its glass, its halo, its shaft and its light on the machines together;
    never a flicker. Only the slow turning parts move (a gear, an
    armillary's rings, a flywheel).
  - **Their light**: one light each in the lanterns' list (the existing 4
    nearest light slots), breathing with it; **no pools on the sand** (the
    sand's 12 pool slots and their loop are gone: section 13). One
    instanced draw a kind (11) within 70 m, as before.
  - Placed as in Run 20 (off pads, beams, surges, the view north and every
    machine; on the sand), now also 2 m off every sector gate's fence line
    (inside or outside a fenced wedge is fine).

- **(Run 20, replaced in Run 21) The light installations**: the world is dark (as it should
  be) but needs a little more light across the map, so **1 or 2 small,
  purely visual light installations stand by every sector's pad, and 3 or
  4 round the Gate's area** (55 in all; no use, no puzzle;
  `world/installs.js` the seeded plan, `installParts.js` the shapes,
  `Installs.jsx` the draws; `config.installs`). Twelve kinds, steampunk
  meets Mozart meets jester: a lone ornate brass **street lamp** leaning a
  little; a brass **tree of glass globes**; a half buried crystal
  **chandelier**; a brass **birdcage** with a glowing orb inside, swinging
  from its hook; an old **diving helmet** glowing from inside its
  portholes; a sunken **ship's lantern** on a broken mast with a torn sail;
  a cluster of glass **mushroom lamps**; a **lighthouse lens** on a stone
  stump, turning slowly; a ring of little **lamp buoys** bobbing on chains;
  a **jester's lantern** on a crooked pole with bells and a harlequin
  pennant; a glowing **music box** with a tiny turning dancer; a tipped
  over brass **telescope**, light spilling from its lens. Their light is
  the act's, warm and tinted (`installs.tints`); their dressing the ring's
  element: kelp wrapped round them in Water, rocks nesting them in Earth, a
  jellyfish float with a hanging lamp in Air, an ember brazier beside them
  in Fire (none at the Gate). Each lamp flickers or breathes gently by its
  own seeded rhythm; the lens, the cage, the buoys and the dancer move in
  the vertex shader (rates in whole turns per 300 s).
  - **Placement** (a seeded plan, tested): 11.5 to 18 m from a pad's
    middle (16 to 34 m from the Gate's), off every pad, 2 m outside every
    sector gate's fence, 3 m (past their size) off every beam leg (the held
    loop, the branch, the finale beam's level leg) and Act 1's surge
    paths, never in the landing spot's view north, off the Gate's machines
    and the jar, clear of every machine, lantern, stone, relay, crystal
    cluster and prop; on the sand's real height (their feet sunk 3 cm); no
    two of a kind within 50 m. They are **keep outs** (small soft circles):
    you, the rabbit and the jester walk round them, and no jump, flight or
    "next step" stands you in one (the big jester may still juggle near
    one: it is no machine).
  - **Light, cheap**: their glass glows (a new machine part, PART.glow, in
    its tint; it sees the fog a little thinner, so from a distance they read
    as warm points in the dark), and **one draw of soft warm points** marks
    every installation, far or near (additive, seeing the fog thinner). Each
    throws **a soft warm pool on the sand**: the nearest 12 within 60 m go
    into fixed uniforms (`installs.pools`), fading with distance and as one
    is about to give its slot up, so none pops. Nearby machines and props
    catch their light through the existing nearest light slot picking (one
    light each in the lanterns' list; the slot count unchanged: the nearest
    lights win, lanterns or installations).
  - **Draws**: one instanced draw a kind (12), only kinds within 70 m drawn,
    instances within 70 m sent after a 6 m walk, shrinking away at the edge;
    medium and low quality thin the instances and the pools
    (`qualityLevels.*.installs` 1, 0.7, 0.45; `pools` 12, 8, 4). In the
    final shot they are soft warm dots, stepped back so LOVE reads
    (`sprite.shotKeep`). The big map shows small warm dots.

## 2c. The world upgrade and the Gate fixes (Run 18)

**The Gate (fixes from the first browser test).**
- **The rings' bands are light inside the column**, not a shell round it:
  the column's own shader reads the band ranges and the 32 bits
  (`GateBands.jsx` only fades them in). A lit band is a soft warm glow in
  the column's clouds with soft top and bottom edges (`gateBands.soft`);
  a dark band is only a faint thin outline (`gateBands.line`, never thinner
  than a pixel and a half), so you can still count 8. No hard black gaps,
  no rim past the column's sides. They still see very little of the fog
  (`fogLeft` 0.05), so they read from each Ring Lock, and the column is
  drawn from anywhere while any band shows. The processor's flashed bytes
  (0.7 to 11.5 m) are the same soft bands.
- **The Gate's receiver ring**: a slim brass band with a narrow glass
  strip; the strip glows warm red only round where the branch lands
  (`gateReceiver.glowReach`, the machine shader's `uEmitAt`), softly.
- **The beam's red light on surfaces is capped** (`beam.lightCap`); on
  metal most of it is a warm hot spot in the metal's own color
  (`beam.metalShare`, `metalSpot`), so brass stays brass. The Gate's
  sunken ruins and its rocks have their own red now (never the Act 1
  machines' shared one: the held loop had turned them glossy red).
- **The crystals are glass** (every act's): the water seen through them,
  bent by the facet; a reflection stronger at grazing angles; each facet
  a little different; a soft glow deep inside and light along the edges;
  dimmer (`crystals.glow` 0.62). The Gate's are pale gold (`#e8c47a`).
- **The speed pass**: the column's three cloud layers lose octaves the
  nearer you stand (`world.gate.lod`: fractional, so nothing pops; at the
  landing spot about half the noise), on top of the quality's own (uniforms
  only); a pixel deep in the fog skips the clouds; the edge light's noise
  runs only where there is edge light. The Workbench and the processor are
  drawn within `gateLod.machine` (40 m), their lamps and carved digits within
  `gateLod.fine` (15 m; the pieces shader drops them past it). The binary
  rain is frustum culled and thinned by instance count (medium 0.5, low
  0.3). A quality step down taken at the Gate steps back up after
  `performance.stepUpAwaySeconds` (20 s) smooth once you are elsewhere
  (still on trial). `tools/gate-counts.mjs` counts the Gate's draws and
  vertices (run by hand).

**The four elements, one a ring** (`config.elements`, `world/props.js`,
`Props.jsx`, the sand's shader). Ring 1 (outer) WATER, Ring 2 EARTH, Ring 3
AIR, Ring 4 (inner) FIRE. The machines keep their act's look; the element
dresses the land round them, blending across the ring borders:
- **Water**: blue green sand, ribbed current ripples (taller, closer),
  swaying kelp (1.5 to 3.8 m, taller than the grass), shells, small coral
  heads, slow current motes drifting round the ring.
- **Earth**: darker, richer sand with pebbles (near you), boulders and rock
  outcrops, fossil spirals and old roots half in the sand, silt slowly
  falling.
- **Air**: pale silvery sand, a light shimmer in its caustics, vents in the
  sand with rising bubble columns, drifting jellyfish (soft glowing bells,
  pulsing; added light).
- **Fire**: warm ash dark sand with glowing ember cracks that breathe
  slowly (worked out within 55 m; not at low quality), hot vents puffing
  heat shimmer and sparks, charred rocks with ember cracks.
- Every prop kind is ONE instanced draw with a fixed pool, placed once in
  plain JS by a seeded layout: off every pad (3 m past its flat radius),
  off every beam leg (the held loop, the branch, the finale beam's level
  leg) and Act 1's surge paths by 3 m past its size, off the landing
  view, off the crystal clusters, on the sand's real height. Only those
  within `elements.range` (70 m) go to the GPU (chosen again after a 6 m
  walk), thinned by the quality (`qualityLevels.*.props`); near the range's
  edge each one shrinks away. The rigid props use the machine family's
  shader (new parts: shell, coral, charred rock); kelp and jellyfish have
  their own small shaders (all three compiled under the black). Their
  life is the particle pool's (a new `drift` kind for the motes and silt).
- In the final shot the elements step back (`elements.shotKeep`), so the
  solved bits and LOVE still read from the dome.

**The hills** (`world/ground.js` groundAt and hillsAt; the same math line by
line in the sand's shader, `world/sandHeight.js`). Dunes and rolling hills
on the open sand between the pads, up to `sand.hills.height` (4 m). Every
pad stays flat (the hills rise only past `padRadius + hills.padFrom`, over
`hills.padEase`); the Gate's area keeps its gentle mounds. **Under the
beams the sand stays low** (`sand.caps`): within 6 m of a held loop leg at
most 0.3 m, of a branch leg 1.2 m, under the finale beam's level leg
2.5 m, easing back over 10 m (a smooth minimum, never above the cap). The
legs are baked into `world/terrainLegs.js` by `tools/bake-terrain.mjs`
(the layouts stand on the height function and the legs come from the
layouts: reading them live would be a circle; a test checks the file
matches the live legs). Everything stands on it: you, the scatter, the
grass, the rocks, the crystals, the lanterns, the relays (their mirrors
stay at the branch's height over the pads' level, their masts on the
sand), the cables, Addresses' rods and posts, the surges, the jar, map
jumps and flights, Fly's ceiling (over the sand; the dome keeps clear of
the tallest sand).

**Sand drifts** (`world/drifts.js`): the sand banks up 15 to 25 cm
(`contact.drift` by kind) in a soft skirt about 1 m wide against the base
of every machine, lantern, stone, relay mast and the Gate column's foot,
part of the sand's height (`sandAt`: you, the rabbit and the jester stand
on it; the sand's vertex shader raises it from the slots below). A
machine's footprint is a rounded rectangle round its layout's foot
points; it fades in while the machine is drawn (its lanterns' `lightsOn`
switches it). The pieces stand on `groundAt` and may sink into the drift:
every base touches the sand, buried at most the drift height, never
floating (tested).

**Contact shadows** (no shadow maps): the sand darkens softly under and
round each footprint, a little more on the side away from the light above
(the nearest `contact.slots` (16) footprints shown, by uniforms); the
nearest crystal clusters get a small soft dark spot; every machine darkens
toward where it meets the sand (the machine shader, its first
`contact.aoHeight` meters). One helper, `groundContact`, every machine.

**The jester** (on top of the steampunk, never replacing it):
- a harlequin band round every machine's carved stone base (diamonds in
  the jester's red, or Acts 4 and 5's and the Gate's lamp color, with
  black lacquer, fine brass lines; drawn by the machine shader on any
  stone face in `jester.inlay`'s height band: no vertices);
- small brass bells on every lantern's top, swinging a little (their own
  spin channels past the machine's 8: the shader swings them on the
  world's clock);
- (Run 18, removed in Run 19: section 2d) a jester's mask relief, half smiling and half sad, in a three pointed
  cap with brass bells, on each Ring Lock's face at the top of its ring
  (its bells stay under the branch).

**The white rabbit** (Run 18; Run 19 changed how it keeps you company and gave it hints: section 2d) (`world/critters.js`, `critterParts.js`,
`Critters.jsx`): one small soft white rabbit (about 0.35 m, one draw, about
1,650 vertices; its legs, ears, head and tail are pieces). It follows you
a few meters behind and to one side, hopping in arcs, sits when you stop,
twitches its ears, looks round; it keeps to the walker's rules (the column,
every machine's circles, the wall) and off your sight line (the center
dot, a close view's look). Left over 25 m behind (a map jump, a flight)
it pops back in behind you, out of view. No use, never saved, hidden in
the final shot.

**The clockwork jester** (Run 18; Run 19 rebuilt him as a real walking character: section 2d): a brass automaton about 1.4 m tall with his cap
(never over 1.7 m: always under the beams), in worn red and black velvet
motley, a painted porcelain face (half glad, half sad), a three pointed
cap with brass bells, a wind up key turning in his back (one draw, about
5,150 vertices). He creeps from machine to machine among those shown
within 60 m of you, crouches at one's side or back (never its front),
tinkers with a little wrench (sparks from the particle pool, a tiny tick
only within 9 m). Come within 6 m and he scurries off to another (you
are a keep out while he runs). Never in a beam's way, never on the
landing spot's view north, never changes a puzzle, never saved; gone
when you are over 60 m from every machine; hidden in the final shot.

**The big map**: the `hills` layer (the sand's hills softly shaded, worked
out once into a picture) and the `elements` layer (the four ring tints).

## 2d. The column's light, the drums, the finale step, the jester, the rabbit's hints (Run 19)

Fixes from the second browser test (Brave, the 2018 MacBook Pro).

**The column as a ray of light.** From far away the Gate column reads as
one tall ray of light (`gateBands.ray`: a pale white gold light that sees
little of the fog, brighter in the column's core than at its sides). A lit
bit is a **brighter, warmer stretch** of that same light (`gateBands.color`,
`strength`: about 5× the ray); a dark bit is the ray's own light, never
darker than it. Each bit fades into the next over 25% of a band's height
(`gateBands.soft`); between bits there is only a very faint thin seam
(`gateBands.line`, never thinner than 1.2 pixels; `gateBands.seam`: 20%
dimmer near you, 13% far away), never a dark ring, still countable from
each Ring Lock. Near the Gate the column's clouds are its own light and a
lit bit glows warm in them. Readability (TEST_GUIDE.md, the Run 19 test):
a band is about 21 px tall from Ring Lock L (195 m), 19 px from O, 15 px
from V, 7 px from E (its bands are 1.5 m, 98 m up), with 88 to 99% of the
light left; a lit bit is 5 to 7 times the ray.

**The processor's flashes** rise up the column as **8 soft pulses of light
in a short train** (the top one the high bit; `processor.flash`): each a
glow with a soft vertical falloff about 1.5 m tall, a dark bit a faint
pulse so you count 8; the train brightens in at the column's foot and fades
out near `flashTo`. Never a hard edged ring.

**The receiver ring's mount**: four fluted brass struts (`gateReceiver.mount`)
from the collar at the column's foot up to the ring, each on a small carved
stone plinth, with a riveted clamp where it meets the ring, a small brass
gear pair and a turnbuckle; a thin cable runs up one strut to the ring
(Act 5's organ and engine hall look). Part of the ring's one draw. They
stand at 70°, 160°, 250° and 340°: clear of the loop's leg through the
column (0° and 180°), the branch's landing (311°) and the processor's rods
(122°) (tested).

**The drums' odometer windows**: every upright program drum (the four
program machines, the processor, the Workbench: all built by
`programRoll`) sits in a brass housing back to the roll's face, its
faceplate with **one window** that shows only the digit facing you
(`program.window`; the drums' carved digits narrowed to odometer digits,
`window.condense`, so a neighbor never shows through the window from the
close view or well off to the side, tested at every turn). The window's
glass is drawn only as a faint diagonal glint (PART.pane). Hit boxes stay
15 cm.

**The held loop, for good**: once the loop has locked its settings are the
aimed ones for good. `setAct1` refuses any change to a locked loop (the
dev panel's "skip to the laser" and "mirrors back to start" could leave it
"LOCKED" but ending at the Pulley's backstop: the only ways found to get
?perf's "ends at A backstop · LOCKED"; the saved progress itself stays
aimed through all 40 steps), syncing a locked save always aims it, and if
anything ever traced a locked loop not coming home, the frame sets it back
home at once (?perf counts it: "re-aimed"). The crown mirror is never in
the loop's beam world, so it can't block it.

**The finale step**: ?dev's "next step" at step 37 opens the cube and lands
the jar at once and opens its note's close view, wherever you stand; step
38's label reads "The final shot: close the note". **For a player, no
words**: once the processor is solved a soft gold chime, and the corner
map's Gate pulses until the cube has opened; once the jar lands its glow
pulses and the corner map shows a small jar mark beside the Gate until the
note is read (`finale.cue`).

**The jester, a real character** (the masks on the Ring Locks are gone; the
harlequin bands and the lantern bells stay): a clockwork jester about 1.5 m
tall with his cap (`jester.walker.height`, under 1.7 m), ONE SkinnedMesh on a
small skeleton built in code (critters.js `JESTER_BONES`: hips, knees,
ankles, shoulders, elbows, wrists, neck, head, his cap's three points with
brass bells, his wind up key, his wrench, three juggling balls), polished
brass ball joints at every joint, red and black velvet motley, a porcelain
face (half glad, half sad), pointed shoes; drawn by the machine family's
look (a skinned vertex shader, compiled under the black). **His walk**: a
real gait (the legs bend through each stride, the arms swing opposite, the
body bobs, the cap's points bounce), a light sneaky skip now and then, a
quicker skip to catch up when you pull away, smooth turns. **His
behavior**: he roams near you and stays findable, 12 to 35 m from you
(`near`, `far`), often crossing ahead of you where you can see him (his
spots are picked ahead of you, mostly on your other side). Sometimes he
stops at a machine and fiddles at its side or back (sparks, a tiny tick
near), juggles three brass balls on open sand, or peeks out from behind a
machine at you, then skips off. You are a keep out to him: as you reach 9
m he skips away (`flee` + `fleeMargin`), so you never get within 8 m.
Never in a beam, on a machine's usable front, through a machine or the
column, or in the landing spot's view north (squeezed there, he pops in
elsewhere, out of view); after a jump or a flight he pops in 20 to 28 m
away, out of view; hidden in the final shot; never saved.

(Run 23's leading you to the little jesters and his parade were removed in
Run 24 with the little jesters: he is exactly his Run 19 self again.)

**(Run 24) The spider, a creature that spies on you** (`world/spider.js`
stepSpider, `config.spider.spy`; its look and gait in section 6c): harmless,
like the jester; no laser, no lives, no riding. It keeps **25 to 50 m** from
you, roaming near you so you can find it, often at the edge of your view: it
picks its spots (28 to 42 m off, round where you will be 4 s on as you are
going, favoring spots ahead of you) **beside or behind cover on your side
of it**: a machine, a lantern, an installation (a keep out circle) or a hill
(the sand rising between it and you); it creeps there and **watches you**, its
head and lenses turning to track you (their cold blue glint a little brighter
while it watches). It **creeps while you look away and goes still while it is
in the middle of your view** (within 20° of where you look; a step that would
take it there is not taken); now and then it scuttles (5 m/s) to a new hiding
spot. **Walk at it**: as you reach 18 m it scuttles away at 6 m/s, so you
never get within 15 m (you are a keep out to it). Never in a beam's way (any
leg of the held loop, the branch or the finale beam: it never crosses one),
never on a machine's front, never through a machine, an installation or the
column, never in the Gate's area (42.5 m) or the start's or the Gate spot's
view north. With no way to a new spot (a beam leg between) it pops past, out
of your view; squeezed, it pops in elsewhere; 80 m behind you (a jump, a
flight) it pops in 35 to 50 m away, out of view. Hidden in the final shot;
never saved; it ignores the rabbit and the jester and they ignore it. The dev
panel keeps "spider off / spider on"; ?perf a short "spider:" line (its mode
and how far from you).

**(Run 24) The rabbit plays** (`config.jester.rabbit.play`, critters.js):
while you walk it stays anywhere **3 to 15 m** from you, mostly behind or
beside you (never straight ahead in your path), on spots of its own in that
area (a bearing off your back and a distance, kept in the frame of the way
you go). Every few seconds it plays a little, one kind from a list (seeded,
never the same twice in a row, 1 to 4 s each): **sniffs** at a crystal
cluster or a lantern's foot, **chases** a drifting bubble a few hops (a
bubble emitter of the particle pool), **digs** a little (a puff of sand from
the pool), hops a quick **loop** round you or a prop, **rolls** on its back,
sits up and **grooms**, a **binky** (a twisting jump). More than 15 m away it
bounds back with long hops; past 25 m (a jump, a flight) it pops in nearby,
out of view. When you stop it may keep playing near you, or hop to about 3 m
and sit facing you as below; clicked it stops playing and sits up. Never
under the center dot while you aim at a machine (under it, it hops out at
once), never in a close view, hidden in the final shot. The text below is its
Run 19 self (what it does when it sits).

**The white rabbit and its hints**: clearly soft white (its own small
brightness and a faint cool rim light, `rabbit.look`: no light slot), pink
inner ears and nose (PART.skin), dark eyes. While you walk it hops
alongside you, 2 to 4 m away, a little ahead or to one side (never
straight behind), bounding longer hops when it has ground to make up. When
you stop it hops to a spot about 3 m from you (2.4 m if a machine you face
is in the way) inside a cone 100° wide round where you look, a little to
one side (never under the center dot while you aim at a machine), else
beside you, and sits facing you, ears twitching, now and then looking
round or grooming. It stays until you have moved 1.5 m. After a jump or a
flight it pops in nearby, out of view. Never in a close view or the final
shot. **Click it** (the center dot on it within 6 m, E or a click): it sits
up, its ears up, and a small paper card (the note's old paper, the Codex's
Caveat title, a clear serif text, no new font) shows at the bottom middle
of the screen for 8 s, or until you move or click again.
**The hints** (`src/progress/hints.js`, every one listed in TEST_GUIDE.md
section 7b): one entry per step of the game (each of the 33 sectors, the
second byte, the loop's aiming, the cradle, the jar and its note, both
stones), two levels each. Which: the sector you stand in, if its puzzle is
not done and is there to do now (the first click a nudge, the next a
stronger hint, then the stronger one again); otherwise the next step not
done, as a way to go ("Head northeast. Look for …"). Plain short
sentences under 20 words, warm and a little playful. **Free (no gems: all
7 still come from the main path), never the answer** (never the byte, the
setting or the letter itself: a test checks each against the real answers).

**Speed**: one more ladder step before 30 fps, **0.7x low at 60 fps**
(`performance.lowScale`; the draw size only, as the others); ?perf shows
the game's own WebGL renderer string.

**(Run 26) Chased, the big jester leads you** (`config.jester.lead`;
`world/critters.js` state 4, `world/leadPath.js`). Close on him for 1.5 s
within 30 m and he leads you to **the next step's machine** (the
walkthrough's next step: its gate machine while its wall stands, since the
gate step comes first). His way is the walk you can really make: a distance
field over the disc on a 3 m grid, round every shut wall of light, the column
and the disc's wall, worked out once a goal (when the next step or the walls
change: under 2 ms after the warm up builds one under the black). He skips
**9 to 16 m ahead** of you along it (one length a lead), his pace holding him
there (faster as you close in, still once you lag), following the way on from
where he stands (round every wall, never back toward you), **glancing back**
at you now and then; if you fall **more than 25 m behind** he waits for you,
juggling, until you are within 18 m. He never lets you within 8 m (you are a
keep out to him, as before). Within 16 m of the machine (along the way) he
**steps aside** 6 to 10 m, off your way to it, and **juggles** there. After a
lead he waits 8 s before he leads again, and none starts when you are nearly
there. **Once everything is done he roams as before.** He never crosses a
shut wall (tested over 20 minutes with every wall shut). He is where the
spider looks for him too (`live.jester`).

## 2e. The sun and the moon (Run 25)

Two small glowing orbs, game made (no real world data): `world/sky.js` (their clock, places, phase and light, plain
JS), `world/skyParts.js` (their draw), `world/Sky.jsx`; `config.sky`.
- **The sun**: warm yellow, 3 m across, a soft glow. **The moon**: pale blue white, 2.5 m across. Both float 18 m
  up over the middle of Ring 2 (the third ring out from the Gate: 152.5 m from its middle).
- **At a fresh game** the sun is at bearing 180° (south) over Ring 2: ahead of you as you stand at the start facing
  the Gate (between you and the Gate, 25° right of the straight line to it, since the start is 36 m west of due
  south), and the moon is across the Gate over Ring 2 to the north (bearing 0°).
- **Both go round counterclockwise** as seen from the dome (from above, north up: south → east → north → west). The
  sun goes round once every 60 minutes; the moon a little slower, once every 62.1 minutes (a real moon's day
  against the sun's: 24 h 50 m to 24 h), so it falls behind the sun and a whole cycle of phases takes about 29.6
  hours of play.
- **The game's clock**: play time (it runs only while the game draws; a stall adds at most 0.5 s), saved in the
  progress (`sky.t`, save version 16: every 15 s of play and when the page hides, quietly), so they carry on where
  they were when you come back. A reset of the progress puts them back where a fresh game has them.
- **The moon's phase** comes from the angle between them round the Gate: they start opposite (full); together it
  is new and fully dark (no glow, no light). Its lit side faces the sun (the light on it is turned from you toward
  the sun by that angle), its terminator soft.
- **Their light**: each its own soft light, the sun warm yellow, the moon pale blue (× its phase), reaching about
  90 m (two sector lengths), never bright, through **two fixed light slots of their own** (`lights.js` uSkyPos,
  uSkyCol: the slot count fixed for good); the sand, the machines and the props see them (`lanternLight`).
- **Never in the final shot's way of LOVE**: both dim to nothing while the final shot plays and come back after.
  Their glow sees the fog (thinner: `sky.fogLeft`), so they read across the disc as soft lights.
- ONE additive draw for both (a sphere and a soft halo each, placed by the shader from one fixed uniform array),
  compiled at the warm up; nothing made per frame.

## 3. The map

- A flat disc shaped like the **UN emblem map**: the Gate in the center plus
  **4 rings of 8 slices = 33 sectors**.
- Rings are numbered from the **outer edge in**: Ring 1 (outer) to Ring 4
  (next to the Gate).
- **Sizes**: the Gate area reaches 40 m from the center, then 4 rings about
  45 m wide each, so the disc's edge is about 220 m out (`world.disc` in
  `src/game.config.js`). The invisible wall stands just inside the edge.
- **Bit order**: in every ring, **slice 1 holds the byte's first (highest)
  bit** and sits **centered straight ahead of where you land** (across the
  Gate). The bits go **clockwise as seen from the dome**. So from above, the
  floor reads LOVE.
- **North** is straight ahead of where you land. Every map is north up.
- **Sector names** use the level names for now (see Open questions).
- Sector borders are faint glowing seams in the sand along the ring circles
  and the 8 slice lines, like the UN map's lines: readable close up, gone in
  the fog far away.
- Each sector has a **state**: locked (dark and quiet), new (unlocked, not
  visited yet: pulses gold), open (you have been in it, not solved: a pale
  steady glow), solved (lit for good: gold for a 1 bit, cool blue for a 0
  bit). The floor, the seams and both maps follow the real state (`?states`
  still shows a preview mix instead).
- **Each ring is one byte; each sector is one bit.** The rings spell **LOVE**
  in ASCII:

| Ring | Letter | Byte |
| --- | --- | --- |
| Ring 1 (outer) | L | 01001100 |
| Ring 2 | O | 01001111 |
| Ring 3 | V | 01010110 |
| Ring 4 (inner) | E | 01000101 |

- A solved sector whose bit is **1 glows gold**; a solved **0 glows a cool dim
  blue**.
- **The hidden first word is "I"**: the Switchboard's byte is 01001001, a
  capital I, so the whole game says **I LOVE**. It is never named either.
- **The floor reads LOVE whatever order the sectors are solved in**: each
  sector shows its own bit once solved (the beam spine opens them out of
  ring order, section 4).
- **Nobody tells the player the word.** When a ring is done, its 8 bits
  appear on the Gate column and the player reads the letter themselves.
- **Final shot** (Run 15): the camera rises to the dome and looks down; the
  floor reads LOVE in binary (section 6, "The Gate (sector 33): the finale").

## 4. Flow: the beam spine

- (Run 22) You **start near the disc's far south wall** (207 m south of
  the Gate, `player.start`), facing north toward the Gate (section 12).
  (Runs 8 to 21: at the Gate spot, 10 m south of the Gate's middle; that
  spot keeps its rules: its view north stays clear, the jar lands beside
  it.)
- **The lantern is a lighthouse.** It is the glass orb of living light on
  top of the Switchboard in Ring 1 slice 1 (sector 1), straight ahead
  across the Gate. Its tall soft beam blinks with the byte and sees the fog
  as if it were much thinner (about half of it shows from the Gate, 195 m
  away), so your first walk is **out to the edge**. Right at the landing
  spot the Gate column hides it; a few steps to either side and it shows.
  Not too bright.
- **The Gate's horizon glow**: a faint gold pillar of light over the horizon
  in the Gate's direction, seen from anywhere on the disc (once you are more
  than about 30 to 60 m out), so you can always find the center. It is part
  of the water color itself, so fogged things along that line glow the same.
- **The Switchboard is the light source from level 1.** Its panel holds a
  small round laser emitter (dark at first). Every later puzzle of Act 1 is
  a stop on the laser's path: **sectors open along the beam's path, not
  strictly ring by ring**, and the lessons still build in order inside the
  beam puzzles.
- **Act 1** (the beam spine, **built in Run 8**, playable start to finish;
  positions and answers are tested in Node: `src/beam/spine.js`,
  `src/levels/act1.js`, `test/act1.test.js`):
  1. **The Switchboard** (Ring 1 slice 1): read a byte of light (the byte
     I, 01001001) and copy it onto 8 levers. Solving it opens **A**.
  2. **A, the Pulley** (Ring 4 slice 5: just south of the Gate, behind
     where you land): hang weights 8, 4, 2, 1 so the mirror cube rides to
     the carved number, **11** (8 + 2 + 1: the Scale's lesson, binary place
     values). Solving it opens **B and C** (a surge runs to each).
  3. **B** (Ring 3 slice 8, upper left) **and C** (Ring 3 slice 2, upper
     right): a mirror cube on a turntable, turned by a **4 lever dial**
     (0 to 15 in binary, 22.5° a step). Turn the mirror to face the carved
     arrow in the sand (B: **3**, C: **10**). Both solved: a surge runs
     from the second one to the Switchboard, which **wakes**.
  4. **Back at the Switchboard**: its levers drop, its lamp goes dark, and
     the orb shows a second, faster byte, **01001100** (L, never named; 1
     beat a slot, the same green start). Matching it **fires the laser**
     from the small center light: straight through the Gate to A, at 1.92 m,
     which is A's **notch 6**, not 11 (so it passes under A's cube, beside
     the notch post, into its brass and iron backstop).
  5. **Aim it** (live: the beam moves as you change things): A's weights to
     **6** (4 + 2) and A's own 4 lever dial to **5** send it to B; B's dial
     to **9** sends it to C; C's dial to **14** sends it home into the
     Switchboard's center light. Each leg has exactly one right setting
     (tested). B's and C's receivers (a glass band round each drum) and the
     center light glow and ring softly when the beam reaches them.
  6. **Hold it 9 s**: while the beam feeds back home the whole machine
     (the Switchboard, A, B and C) slowly turns red; at 9 s it locks solid
     red with a deep tone. Broken before, it fades back. Locked, it holds
     (the machines no longer move), pays **1 gem**, adds the Codex entry
     *"Light that feeds itself holds its state: that's how a computer
     remembers a bit."*, and (Run 10) **a brass and glass prism rises**
     beside the Switchboard and splits the branch off the held loop toward
     the next sector: **Honeycomb (Ring 1 slice 2)**, Act 2's first (no
     surge: the branch itself lands there; section 6).
- **The unlock graph** is one data table (`src/progress/progress.js`): a
  sector can open more than one sector. A new game starts with only the
  Switchboard new. Switchboard → A; A → B and C; the loop → Honeycomb; then
  the chain of section 6's beam map, to the Gate. Solving a sector makes everything it opens new; in
  Act 1 a surge of light runs from the puzzle to it (for the Switchboard:
  straight along the beam's line, through the Gate, to A), and its
  hologram rises where the surge lands (until then it is veiled: it looks
  locked). **From Act 2 on (Run 10) the beam itself opens the next
  sector**: solving a sector turns its top mirror (or slides its
  shutters) and the branch reaches on, live, to the next sector's
  receiver; where it lands, that sector's hologram rises.
- **Holograms**: a new or open sector shows a glowing, flickering shape of
  its scene rising from the sand at its middle, seen through most of the fog
  (new ones glow gold, open ones sea-glass blue). Every level has a simple
  placeholder shape that hints at its puzzle, one per lesson, so it
  follows its lesson on the beam map (`src/levels/shapes.js`; A: the
  pulley frame; B and C: a mirror cube on its turntable, slowly turning;
  Runs 10 to 14: lessons 5 to 32 show their real scenes' shapes, facing
  the way you come in, at the machine's own middle). **Walk into it and it
  turns solid**: that is the puzzle (the real machines, Act 1's and Runs
  10 to 14's, turn solid out of their holograms). A level without a puzzle
  yet stays a plain, quiet stone shape. One shared cheap hologram shader for all of them; they hang on the
  nearby sectors hook (only near sectors, plus every new one, are mounted),
  so far ones cost nothing.
- **Using things**: a tiny soft dot marks the center of the view. Things you
  can use glow softly when the dot is on them and they are within reach of
  your eyes (Run 20: **4.5 m**, was 3.2 m; the rabbit 6 m), and the dot
  brightens; (Run 20) **a soft glowing ring forms round the dot**, gently
  breathing with a slow shimmer round its rim, its size telling the
  distance: small at 4.5 m, growing smoothly as you come closer, capped at
  3 times that at 1 m (`interact.ring`; an HTML overlay, no 3D cost, set
  with the use check; the nearest hit along the dot's line wins, and a
  thing in front hides what stands behind it). E or a click uses them. Every
  puzzle machine (the Switchboard, the Pulley, the two turntables, and
  Runs 10 to 14's twenty eight) has a **close view**: E or a click glides the camera in, frees the mouse (a
  visible cursor) and you click its parts (a note at the bottom says
  what); Esc, E or a step glides back out.
- **Solved sectors stay lit.**
- **The finale stays**: the beam's last stop is the cube at the top of the
  dome (section 6).

## 5. How it teaches and stays hard

- **No tutorials.** Each level shows something working and the player figures
  out the rule.
- After solving, the **Codex** unlocks the real name ("You just built a half
  adder"). The Codex can be exported as a **one page cheat sheet** (built
  in Run 16: section 9b).
- **One play solves a sector.** (Run 16: the game ships with **no Master
  layers**; they are for after launch, and the save keeps room for them.)
- **Limited parts and moves** in later puzzles, so clever answers win.
- **The map talks to itself**: answers and keys from one ring are needed in
  others (the Ring 1 key decodes the Ring 3 cipher).
- **Real equations carved in stone**: 1011 + 0110 = ?, x + 0011 = 1010,
  multiply by shift and add, negative numbers.
- **Hints exist now, from the white rabbit (Run 19), free, never the
  answer.** Click the rabbit and its little card nudges you (a second
  click, a stronger hint); away from the next step it points the way (a
  compass direction and what to look for). Hints cost nothing: every gem
  still comes from the main path (the loop, the four Ring Locks, Choices
  and The Broken Program: 7). A hint never gives the byte, the setting or
  the letter itself (tested). Master layers are still after launch.
  (Run 16 had decided on no hints at launch.)
- **No game over.** Wrong answers just don't work.
- **A puzzle gets a carved picture sign only if it needs one** (no words: a
  stone plaque at its site showing the rule as pictures, never the
  answer). The Switchboard has none: the light on top is enough.
- **Every puzzle stands on a sand pad**: each sector's middle is a flat,
  soft pad of sand (the mounds ease down to flat around it,
  `world.sand.padRadius` and `padEase`), and every stone, panel and piece
  sits on the sand's real height at its own spot (`src/levels/layout.js`,
  tested in Node to within 2 cm), so nothing sinks or floats. (Run 18: the
  sand drifts up against every base, section 2c: every base touches the
  sand, buried at most the drift height, never floating.)
- **Pacing**: early levels take minutes, late ones 30 to 45 minutes. A full run
  is 10 to 15 hours.
- **Every puzzle has a solver test that runs in Node**, so no level can be
  impossible.

## 6. The beam map: where the 32 lessons sit (Run 8)

The 32 lessons still build in order (Signal, then Arithmetic, then Logic
and Light, then the Machine), but they sit **along the beam's path**, not
ring by ring. Every sector still shows **its own LOVE bit** once solved
(so the floor reads LOVE whatever the order), and each **Ring Lock** stays
in its own ring. The chain below is the unlock graph in code
(`src/progress/progress.js` UNLOCK_GRAPH; the plan: `src/sectors/sectors.js`
PLAN; tested in `test/act1.test.js`). R = ring, S = slice (S1 north, then
clockwise from the dome: S3 east, S5 south, S7 west).

| Sector | Bit | Name | Lesson | Opened by | Opens | Beam role |
| --- | --- | --- | --- | --- | --- | --- |
| **Act 1** (built) | | | | | | |
| 1 (R1 S1) | 0 | The Switchboard | 1 bits and bytes | the start | 29 | source and receiver: the laser leaves its center light and comes home into it |
| 29 (R4 S5) | 0 | The Pulley (A) | 2 the Scale: place values 8 4 2 1 | 1 | 24, 18 | mirror (notch and turn); at the finale, the pulley mirror that sends the beam up |
| 24 (R3 S8) | 0 | The West Mirror (B) | 3 the Pulse: 4 bits count 0 to 15 | 29 | (with 18) wakes 1 | mirror |
| 18 (R3 S2) | 1 | The East Mirror (C) | 4 Carved Numbers: a number into bits | 29 | (with 24) wakes 1 | mirror |
| (the loop) | | held 9 s at 1 | Light Jars' first taste | 1's second byte | 2 | the beam's first loop: a remembered bit, 1 gem |
| **Act 2: Signal** | | | | | | |
| (the prism) | | beside the Switchboard | | the loop | | splits the branch off the held loop (Run 10) |
| 2 (R1 S2) | 1 | Honeycomb (built, Run 10) | 5 hex: 4 bits a cell | the loop | 3 | mirror: its hex crystal turns and sends the branch east along Ring 1 |
| 3 (R1 S3) | 0 | The Liar (built) | 6 parity: a 4 by 4 grid with parity stones | 2 | 4 | blocker: the grid of shutters stands in the branch; solved, it slides down and a fixed mirror sends the branch on |
| 4 (R1 S4) | 0 | First Words (built) | 7 letters are numbers (ASCII) | 3 | 5 | receiver: a telegraph that punched DROOL; its relay mirror flips (the Run Stone stands here) |
| 5 (R1 S5) | 1 | Ring Lock (L) (built) | 8 read L off the Gate | 4 | 13 | receiver; its mirror sends the branch inward; 1 gem |
| **Act 3: Arithmetic** | | | | | | |
| 13 (R2 S5) | 1 | The Abacus (built) | 9 adding with carries | 5 | 14 | receiver: its top mirror turns once row 3 holds the sum |
| 14 (R2 S6) | 1 | Mirror Rails (built) | 10 shifting doubles and halves | 13 | 15 | mirror: the rails lock and send the branch on |
| 15 (R2 S7) | 1 | The Multiplier (built, Run 11) | 11 shift and add | 14 | 16 | receiver: its top mirror turns once the right rows are in |
| 16 (R2 S8) | 1 | The Dark Ring (built) | 12 negatives (two's complement) | 15 | 9 | receiver: its ring's shutters flip every bit; its top mirror turns at −6 |
| 9 (R2 S1) | 0 | Take Away (built) | 13 subtract by adding a negative | 16 | 10 | receiver; it stands off the held loop's first leg, which runs through this sector |
| 10 (R2 S2) | 1 | Overflow (built) | 14 past 255 wraps to 0 | 9 | 11 | receiver: a counter that wraps; brass weights (no gems) |
| 11 (R2 S3) | 0 | The Vault (built) | 15 solve for x in binary | 10 | 12 | blocker: its door stands in the branch; open, the mirror inside sends it on (the Wing Stone stands here) |
| 12 (R2 S4) | 0 | Ring Lock (O) (built) | 16 read O off the Gate | 11 | 19 | receiver; its mirror sends the branch inward; 1 gem |
| **Act 4: Logic and Light** | | | | | | |
| 19 (R3 S3) | 0 | Doors (built, Run 12) | 17 NOT, AND, OR | 12 | 20 | blocker: tall glass doors stand in the branch; solved, they swing open and the fixed mirror behind sends it on |
| 20 (R3 S4) | 1 | Poppy Field (built) | 18 XOR (lights out) | 19 | 21 | receiver: its top mirror turns once all 12 poppies are lit |
| 21 (R3 S5) | 0 | Truth Stones (built) | 19 find the hidden gate | 20 | 22 | blocker: a great round stone door stands in the branch; solved, it rolls aside |
| 22 (R3 S6) | 1 | One Crystal (built) | 20 every gate from NAND | 21 | 23 | mirror: the great NAND crystal on top turns |
| 23 (R3 S7) | 1 | Half Adder (built) | 21 1 + 1 with light | 22 | 6 | receiver: its top mirror sends the branch out across Ring 2 |
| 6 (R1 S6) | 1 | Full Adder (built) | 22 chain adders across the sector | 23 | 7 | mirror: four stations across the wide outer sector |
| 7 (R1 S7) | 0 | The Cipher (built, Run 13) | 23 XOR decode with a Ring 1 key | 6 | 17 | receiver: its top mirror turns once the wheels read OPEN; its branch goes by a fixed relay mirror on the open sand to Ring Lock V |
| 17 (R3 S1) | 0 | Ring Lock (V) (built) | 24 read V off the Gate | 7 | 25 | receiver; it stands off the held loop's first leg, which runs through this sector; 1 gem |
| **Act 5: The Machine** | | | | | | |
| 25 (R4 S1) | 0 | The Clock (built) | 25 sync to the Gate's pulse | 17 | 26 | blocker: a great shutter wheel in the branch (never the loop) stays shut until the tick matches the Gate's beat; it stands off the loop's first leg |
| 26 (R4 S2) | 1 | Light Jars (built) | 26 memory: jars hold light | 25 | 27 | receiver: the Act 1 loop grown into a byte; its top mirror turns once the jars hold 45 |
| 27 (R4 S3) | 0 | Addresses (built) | 27 choose which jar to read | 26 | 28 | mirror: its top mirror turns once the read register matches Light Jars |
| 28 (R4 S4) | 0 | Instructions (built, Run 14) | 28 hex opcodes move a pixel bot | 27 | 30 | receiver: its top mirror turns once the bot draws 9, 8, 4, 5; its branch goes by a second fixed relay mirror south of the Pulley to Loops |
| 30 (R4 S6) | 1 | Loops (built) | 29 a program that counts | 28 | 31 | mirror: its top mirror, in a ring of small mirrors where a bead of light runs round |
| 31 (R4 S7) | 0 | Choices (built) | 30 jump if zero | 30 | 8 | blocker: a great iron shutter in the branch lifts once the bot reaches the nest; 1 gem |
| 8 (R1 S8) | 0 | The Broken Program (built) | 31 find and fix the bug | 31 | 32 | receiver: its top mirror turns once the bot draws the E; it stands 10° round Ring 1 toward slice 7; 1 gem |
| 32 (R4 S8) | 1 | Ring Lock (E) (built) | 32 read E off the Gate | 8 | 33 | receiver; its mirror sends the branch into the Gate's receiver; it stands 4 m south west of its sector's middle; 1 gem (7) |
| 33 | | The Gate (built, Run 15) | the finale | 32 | | the branch ends in a brass ring round its column (Run 14); the processor at its foot flashes L, O, V, E as a beam to the Pulley, off the crown mirror (lifted by the 7 gems in the cradle) up into the cube (Run 15) |

**Notes.**
- **Ring Locks**: each opens when its act's other lessons are done and
  reads its ring's byte as light on the Gate column (not the floor), so it
  never waits for sectors of later acts. L is the byte the Switchboard's
  second play already showed (never named).
- **Gems (7 lift the pulley)**: the Act 1 loop and the four Ring Locks pay
  one each (5), and (Run 14) **Choices and The Broken Program one each**,
  so **the main path pays all 7**. (Run 16: no hints and no Master layers
  at launch. Run 19: hints from the rabbit, free; Master layers still after launch.) By Ring Lock O (Run
  11) the player has **3** (the loop, L, O); Act 4's six lessons (Run 12)
  pay none, so still 3 until Ring Lock V, which (Run 13) makes **4**. The
  Cipher, The Clock, Light Jars, Addresses, Instructions and Loops pay
  none; Choices makes **5**, The Broken Program **6**, Ring Lock E **7**.
  Overflow (Run 11) no longer uses gems as its weights: it has its own 5
  brass weights, so a gem is never spent to solve a lesson.
- **The finale (Run 15)**: A's cube stays at notch 6 for good (the held
  loop never breaks). The 7 gems, set one by one in **the gem cradle**
  beside the Pulley, lift a **second mirror, the crown mirror**, on its
  own chain behind A's frame, a notch a gem; the 7th takes it over the
  top beam, where it tips up to face the cube. The Gate's processor
  (sector 33) flashes L, O, V, E as a beam of light from the column to
  the Pulley at 4.52 m (it burns a red spot on the top beam until the
  crown is up), off the crown mirror and up into the cube at the top of
  the dome (section 6, "The Gate (sector 33): the finale").
- **Power ups** (built in Run 16, section 8): the **Run Stone** stands at
  the front right edge of First Words' pad (sector 4, Ring 1), readable
  once lesson 7 teaches letters; the **Wing Stone** at the left edge of
  The Vault's pad (sector 11, Ring 2), solvable once lesson 15 teaches
  equations. Both optional.
- Each act's beam grows out of the one before (Act 2 splits the held
  loop's light; later acts add mirrors, blockers and receivers to it), so
  the light the player first held keeps feeding the machine.
- **The branch (Run 10, `src/beam/branch.js`, `src/levels/act2.js`)**:
  when the loop locks, a **brass and glass prism** rises out of the sand
  beside the Switchboard, on its east side, standing in the loop's last
  leg (C back home, **7.5 m** before the Switchboard's face: Run 16 moved
  it from 5 m, where it crowded the panel; it stays on the pad. Honeycomb
  still faces where it stood, `branch.prismFaceAlong`, so the branch past
  Honeycomb's mirror is unchanged, tested; the held loop passes through
  its glass at 1.92 m). It splits a second beam off the
  loop, **the branch**, which leaves the prism's top at **2.9 m**, high
  over every machine, toward Honeycomb. It exists only while the loop is
  locked (and that is for good). Its path: prism → Honeycomb (R1 S2) →
  The Liar (R1 S3) → First Words (R1 S4) → Ring Lock L (R1 S5) → The
  Abacus (R2 S5) → Mirror Rails (R2 S6) → (Run 11, all of Ring 2) The
  Multiplier (R2 S7) → The Dark Ring (R2 S8) → Take Away (R2 S1) →
  Overflow (R2 S2) → The Vault (R2 S3) → Ring Lock O (R2 S4) → (Run 12,
  Act 4) inward to **Doors** (R3 S3) → Poppy Field (R3 S4) → Truth
  Stones (R3 S5) → One Crystal (R3 S6) → Half Adder (R3 S7) → out across
  Ring 2 to **Full Adder** (R1 S6) → **The Cipher's placeholder
  receiver** (R1 S7, a brass post at its pad's edge toward Full Adder,
  until Run 13). Its **19 legs** are chords along Ring 1, one step inward
  to Ring 2 at the south, chords all the way round Ring 2, one step
  inward to Ring 3 at the east, chords round Ring 3's east, south and
  west (they pass 99 m from the Gate's middle), one long leg out across
  Ring 2 (between Mirror Rails' and The Multiplier's pads, 24 m and 44 m
  off them) and one chord along Ring 1: never near the Gate, never over
  another sector's pad, clear of the machines, the crystals and the
  lanterns, and never over an Act 1 leg (all tested). **Run 13** takes it
  on: The Cipher (R1 S7) → **The Cipher's relay** (a fixed brass mirror
  mast on the open sand at x −80, z −100, Ring 3 slice 8's far side, 24
  m past the West Mirror) → **Ring Lock V** (R3 S1) → **The Clock** (R4
  S1) → **Light Jars** (R4 S2) → **Addresses** (R4 S3) →
  **Instructions' placeholder receiver** (R4 S4, a brass post 3.6 m from
  its middle toward Addresses, until Run 14): **25 legs** (24 stops and
  the relay), so `branch.maxLegs` is **28** (built once at the start).
- **The branch through Act 4 (Run 12)**: at Doors, Half Adder and Full
  Adder the branch turns back sharply (157° at Doors, 144° at the
  other two): it leaves forward, over your head again, toward the next
  stop. At Doors it leaves through the open doorway (the frame's posts
  reach over the branch's height and are in the beam engine: it passes
  between them, tested). **Truth Stones** stands due south, 45 m beyond
  the Pulley: every piece more than 30 m off every Act 1 leg, and well
  beyond A's backstop (the loop's first leg ends there). The Half Adder
  to Full Adder leg **crosses** the Mirror Rails to The Multiplier leg
  in plan, once (both at 2.9 m: light passes light), over open sand:
  nothing stands within 2 m of the crossing (tested). The held loop,
  traced with every branch machine standing, still comes home, and with
  all of Act 4 solved it stays locked (tested).
- **The branch into Act 5 (Run 13)**: a straight leg from The Cipher to
  Ring Lock V would pass 9 m from the West Mirror (B, R3 S8) and cross
  the loop twice right beside it (the A to B and B to C legs meet
  there). So The Cipher's top mirror sends the branch to **a fixed relay
  mirror** (always turned right, no puzzle; one small draw, shown once
  The Cipher's sector opens, its rim glowing while the branch passes):
  out of the relay it runs east over Ring 3, 24 m north of the B to C
  leg, into Ring Lock V. Both relay legs pass the West Mirror's middle
  21 m and 24 m off, and cross no loop leg. **Ring Lock V** stands
  **4.6 m west and 2.5 m south** of its sector's middle
  (`ringLockV.shift`), **The Clock 5.8 m east and 2.2 m south**
  (`clock.shift`), both off the loop's first leg (x = 0), which runs
  right through both sectors: every piece at least 3.7 m off every loop
  leg (tested; the nearest are 4.1 m and 3.8 m), on its flat pad, its
  hologram at the machine's own middle. Ring Lock V sits north of the
  loop's B to C leg (inside the loop's B, C and Switchboard triangle)
  and The Clock south of it, so the leg between them **crosses the loop
  twice**, the only loop crossings of Run 13, both over open sand with
  nothing within 2 m (tested): **the first leg at x 0, z −86.1** (19.4 m
  from Ring Lock V, 26.5 m from The Clock, 21.4 m from sector 17's
  middle) and **the B to C leg at x 2.3, z −75.9** (16.0 m from The
  Clock, 29.9 m from Ring Lock V; 13.6 m from sector 25's middle, 5 m
  off its pad's edge: the B to C leg runs only 13.5 m north of that
  sector's middle, so no crossing there can be farther from it). The
  Cipher to relay leg also crosses one older branch leg (The Multiplier
  to The Dark Ring) in plan at x −127.9, z −59.6, over open sand, 52 m
  from the nearest machine (both at 2.9 m: light passes light). The
  Ring 4 chords (The Clock on to Instructions) pass 57.5 m and more from
  the Gate's middle (its area ends at 40 m). **The Clock chops the
  branch, never the loop**: its shutter wheel stands in the branch at
  2.9 m. Tested: the held loop, traced with every machine (and the
  relay) standing as tall posts, still comes home, and with everything
  through Addresses solved it stays locked.
- **The branch to the Gate (Run 14, `src/beam/branch.js`)**: Addresses
  → **Instructions** (R4 S4) → **Instructions' relay** (a second fixed
  brass relay mirror, like The Cipher's: it never turns, one small draw,
  shown once Instructions' sector opens, its rim glowing ice blue while
  the branch passes; on the open sand at **x 0, z +86**, south of the
  Pulley's backstop, 23.5 m past the Pulley's middle and 21.5 m short of
  Truth Stones') → **Loops** (R4 S6) → **Choices** (R4 S7) → out to **The
  Broken Program** (R1 S8) → **Ring Lock E** (R4 S8) → **the Gate's
  receiver**: **31 legs** (29 stops and both relays), so
  `branch.maxLegs` is **36** (the laser mesh, built once at the start; no
  shader changed). A straight Ring 4 chord from Instructions to Loops
  would pass 4 m outside the Gate area and cross the loop twice there;
  out of the relay both legs pass 62 m from the Gate's middle and 17 m
  from the Pulley's. **The Broken Program stands 10° round Ring 1 toward
  slice 7** (`brokenProgram.shift`, degrees: 34.5 m along the ring, at x
  −161.8, z −113.3): a straight leg from slice 8's middle to Ring Lock E
  would run down slice 8 through The Dark Ring and the West Mirror. **Its
  sand pad goes with it** (`world/ground.js` PAD_SHIFT, the same in the
  sand's shader), and so do its crystals and its wisps; its hologram rises
  at the machine's own middle. **Ring Lock E stands 4 m south west of its
  sector's middle** (`ringLockE.shift`), so the leg in from The Broken
  Program passes the West Mirror's middle 13.9 m off (outside its pad and
  crystals) and The Dark Ring's 23.9 m off; every piece of it is at least
  6.2 m off every loop leg. **Every crossing** (both at 2.9 m over the
  loop's 1.92 m, or light over light; over open sand, nothing within 2 m,
  tested): **one loop crossing**, The Broken Program to Ring Lock E over
  the loop's A to B leg at **x −62.2, z −50.8** (17.9 m from Ring Lock E,
  19.2 m from sector 32's middle, 28.7 m from the West Mirror's); and
  **four branch crossings**: Choices to The Broken Program over The
  Multiplier to The Dark Ring at x −123.6, z −69.9 (41.1 m from The Dark
  Ring) and over The Cipher to its relay at x −120.2, z −66.1 (43.6 m);
  The Broken Program to Ring Lock E over The Multiplier to The Dark Ring
  at x −117.1, z −85.4 (24.2 m) and over The Cipher to its relay at x
  −105.8, z −78.3 (29.6 m). **The last leg** runs from Ring Lock E into
  the Gate area, to **a brass ring with a glass band round the Gate
  column at 2.9 m** (`gateReceiver`: 3.12 m from its middle), ending on
  the side facing Ring Lock E; its glass glows red when the branch lands
  (Run 15 builds the finale on it). It is shown once Ring Lock E's sector
  opens. The Gate's rocks and sea grass keep clear of that leg (they are
  placed out of every beam's legs now), as do its ruins and crystals
  (tested); the landing spot's view north stays clear. **The branch's
  turns are small at most Run 14 stops** (24° at Instructions and Loops,
  19° at Choices, 9° at Ring Lock E; 87° at the relay, 164° back at The
  Broken Program), so those mirrors are struck at a grazing angle: their
  legs in aim at the mirror's face, not its middle (a ray through the
  middle would meet the plate's edge first). Choices' great iron shutter
  stands in the branch in a riveted iron frame whose posts reach over the
  branch (it passes between them, tested). Tested: the held loop, traced
  with every machine and both relays standing as tall posts, still comes
  home, and with everything solved it stays locked.
- **Take Away and the held loop (Run 11)**: Ring 2 slice 1 sits on Act
  1's first leg (the loop's line x = 0, the Switchboard to A, at 1.92 m),
  which runs right through the sector's middle, and near the loop's C to
  Switchboard leg (about 24 m east of the middle). So Take Away stands
  **4.5 m west of its sector's middle** (`takeAway.shift`), every piece at
  least 3.7 m off every loop leg; its hologram rises (and you walk into
  it) at the machine's own middle. The branch (2.9 m) crosses over a loop
  leg only twice, both on the leg out of Take Away: 4 m behind its mirror
  (over open sand, nothing within 2 m) and 40 m off its pad, where it
  passes over the C to Switchboard leg. Tested: the held loop, traced with
  every branch machine standing, still comes home, and with all of Ring 2
  solved it stays locked.
- **Each stop's top mirror is a thin mirror plate** (0.5 m, 10 cm thick:
  a chord round a ring turns only 45°, so the branch strikes at a grazing
  67°, which a cube would catch on its side). Unsolved, a sector's mirror
  is **turned away** (180°): its back, the receiver, catches the branch
  and its glass glows red. Solving the sector turns it (1.4 s) to its one
  right turn of 16 and the branch **reaches on live** (40 m a second) to
  the next receiver; where it lands, that sector's hologram rises (the
  branch replaces the surge from here on). The Liar's mirror never turns:
  its grid of shutters stands in front of it until solved, then slides
  down; nor does the Vault's (Run 11): its great door stands in front of
  it until solved, then swings open; nor Doors' (Run 12: its glass doors
  swing open) or Truth Stones' (its round stone door rolls aside), nor (Run
13) The Clock's (its great shutter wheel lifts, its open hub lets the
branch through). Every machine **faces the way you come in** (toward the stop the
  branch arrives from), so the branch comes in over your head from behind
  you, into the top mirror.
- **Ring Lock L's bands on the Gate**: when Ring Lock L's sector opens,
  Ring 1's byte **01001100** shows on the Gate column as **8 tall bands of
  light**, top to bottom (13 m to 43 m up; lit = 1, a dark band only a
  faint outline so you can count 8). They see very little of the fog, so
  they read from Ring 1, across the disc. They fade in when the sector
  opens and stay lit. Nobody names the letter.
- **The bands plan (Run 11)**: each ring's byte has its own place on the
  column, stacked upward in the order the Ring Locks open, each shorter
  than the one below because you read it from nearer the Gate (the
  middle of each range is under 60° up from its own Ring Lock; you can
  look up 80°):

  | Ring | Letter | Byte | Bands (m up the column) | Band height | Read from |
  | --- | --- | --- | --- | --- | --- |
  | 1 | L | 01001100 | 13 to 43 (kept from Run 10) | 3.75 m | Ring Lock L, 197 m out (about 8° up) |
  | 2 | O | 01001111 | 46 to 70 | 3 m | Ring Lock O, 152 m out (about 20° up) |
  | 3 | V | 01010110 | 73 to 91 | 2.25 m | Ring Lock V, 107 m out (about 37° up) |
  | 4 | E | 01000101 | 94 to 106 | 1.5 m | Ring Lock E, 62 m out (about 57° up) |

  All four are one draw (Run 18: drawn by the Gate column's own shader,
  `world/GateColumn.jsx`, from `GateBands.jsx`'s uniforms; `gateBands.rings`), so at
  the finale the column reads L, O, V and E at once, bottom to top. Ring
  Lock O's bands (Run 11) fade in when its sector opens, (Run 13) Ring
  Lock V's, 01010110 at 73 to 91 m, when sector 17 opens, and (Run 14)
  Ring Lock E's, 01000101 at 94 to 106 m, when sector 32 opens.

**The next runs** (every new level from Run 10 on is built in Run 9's
look: its act's theme, crystals, materials and life; section 2b)

| Run | What |
| --- | --- |
| 10 | Lessons 5 to 10: Honeycomb, The Liar, First Words, Ring Lock L, The Abacus, Mirror Rails, including how Act 2's beam leaves the locked loop (**done**) |
| 11 | Lessons 11 to 16: The Multiplier, The Dark Ring, Take Away, Overflow, The Vault, Ring Lock O, all of Ring 2 (**done**) |
| 12 | Lessons 17 to 22: Doors, Poppy Field, Truth Stones, One Crystal, Half Adder, Full Adder, Act 4 Logic and Light (**done**) |
| 13 | Lessons 23 to 27: The Cipher, Ring Lock V, The Clock, Light Jars, Addresses, the end of Act 4 and the start of Act 5 (**done**) |
| 14 | Lessons 28 to 32: Instructions, Loops, Choices, The Broken Program, Ring Lock E, the end of Act 5, the branch to the Gate (**done**) |
| 15 | The Gate finale: the gem cradle and the crown mirror, the Gate's processor, LOVE up into the cube, the jar, "you won ♥", the final shot (**done**) |
| 16 | The Codex and its cheat sheet, the Workbench, the power ups (Run Stone, Wing Stone), polish, and a full step by step test guide (`TEST_GUIDE.md`) for playing the whole game start to finish (**done**) |
| 17 | Two testing tools: the dev panel's **"next step"** button (the whole game, 40 steps, one click at a time, from the real progress) and **the big map** (a click on the corner map opens it; every machine's footprint, the live beams, zoom to 8×, pan, the dev crosshair and exact jumps) (**done**) |
| 18 | **The Gate fixes and its speed pass** (the bands drawn inside the column, the receiver ring, the beam's red capped, glassy crystals, the column's clouds by distance and quality, the Gate's machines culled), then **the world upgrade**: hills; sand drifted against the machines; contact shadows; **the four elements, one per ring** (Ring 1 Water, Ring 2 Earth, Ring 3 Air, Ring 4 Fire); jester accents; **a white rabbit that follows you**; **a clockwork jester who tinkers with machines**; the big map's hills and element rings (section 2c) (**done**) |
| 19 | **The second browser test's fixes**: the column's bands as one ray of light, the processor's soft pulses, the receiver ring's mount, odometer windows on the drums, the held loop locked for good, step 37's note, the finale's cues, the jester a real walking character, the rabbit's company and hints, one more ladder step (section 2d) (**done**) |
| 20 | **The pointer** (a 4.5 m use reach, a growing hover ring round the dot: section 4), **the sector gates** (8 fenced sectors, their gate machines teaching electricity, their dwarf jesters: section 6b) and **the light installations** (1 or 2 in every sector, 3 or 4 at the Gate: section 2b); save version 11 (**done**) |
| 21 | **Speed** (one warm up pass: every texture and bone texture uploaded and everything drawn once under the black; ?perf's late compiles and late uploads; the sand's cost cut by quality; the Gate cut; an unknown GPU starts at 1x high: section 13), **the sector gates changed** (7 gates, each fence round its whole sector, the jesters sitting on the sand: section 6b), **the light installations rebuilt** in each act's machine language with soft real light (section 2b); save version 12 (**done**) |
| 22 | **The loading animation** (a brass ring of 8 bit lamps counting in binary, HTML and CSS, in index.html from its first byte) and **the south start** (section 12), **the sector gates as walls of light** on the seams, draining away when opened, **the dwarf parade** (section 6b), **the spider robot and your 3 lives** (section 6c); save version 13 (**done**; Run 24 removed the walls, the parade and the lives) |
| 23 | **The spider's sensors** (not its speed) weakening with each little jester, its **laser lock** (3 s on you takes a life), no freeze in close views, **tame and rideable at 7**, on the maps (section 6c); **the little jesters' hangouts** (section 6b) and **the big jester leading you to them**, joining the parade at 7 (section 2d); **the full walkthrough**: a cheat for every machine through its real click handlers (the close views' cheat button) and **"play the whole game"**, 55 steps (section 13); save version 14 (**done**; Run 24 removed its spider and little jester parts) |
| 24 | **Simpler creatures, no walls**: the spider a harmless spy, the little jesters gone, the big jester his Run 19 self, the rabbit playing (section 2d); the walls of light gone, each gate machine waking its lesson's veiled hologram with a surge (section 6b); no lives; 47 steps; save version 15 (section 13) (**done**) |
| 25 | **The walls of light back, standing from the start** round all 7 gated sectors (one thin continuous sheet, no way through, drained by their gate machine; the veil removed), **the look** (glass and brass hint cards, the light installations removed and the crystals glowing instead with 2 or 3 more clusters a sector, the cube's iridescent edges, drifting fog banks with the red lasers' shafts in them, the map marker, the note's heart, the walkthrough's note step), **the sun and the moon** over Ring 2 on the game's clock (section 2e) |
| 26 | **The last fix run**: the speed regression fixed (Run 25's props rebuilt at every render) and the warm up checked against the real World mounted in Node at every state; the spider findable (15 to 30 m, by the walls and beyond the jester, waiting at the Gate area's edge, its lenses glowing); the lasers' shafts as real scattered light; the big jester leading you to the next step's machine round the walls; the final check (section 13). **Feature complete.** |
| after | **Testing from `TEST_GUIDE.md`**: the whole game played start to finish on the 2018 MacBook Pro in Brave; fixes from what it finds. Later, after launch: hints and Master layers, the bonus puzzles (section 8), a hex save code |

### The lessons, by what they teach

#### Signal (what a bit is): lessons 1 to 8

| # | Name | What it teaches |
| --- | --- | --- |
| 1 | The Switchboard | On and off: read a byte of light off the lantern and copy it onto 8 levers. The light source of the beam spine. |
| 2 | The Scale | Place values: weights 8, 4, 2, 1 hit a carved number. Held by A, the Pulley (Act 1). |
| 3 | The Pulse | Count up in binary: 4 bits count 0 to 15. Held by B, the West Mirror (its dial counts the turn). |
| 4 | Carved Numbers | Turn a number into bits. Held by C, the East Mirror (a direction counted, then set in bits). |
| 5 | Honeycomb | Hex: 4 bits fill one hexagon cell (hornets). B and C's 16 step dials are its first step. |
| 6 | The Liar | One stone in a 4 by 4 grid lies; its row and column parity stones find it (Run 10). |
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
| 14 | Overflow | 8 bit overflow: past 255 wraps to 0 (brass weights; Run 11: no gems). |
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

### The Gate (sector 33): the finale (Run 15)

Program the Gate's processor to flash the 4 ring bytes, L, O, V, E, as
light from the column to the Pulley, onto the crown mirror the 7 gems
lifted, and up into the cube at the top of the dome. The cube stops
spinning and opens; a jar sinks through the water and lands at the Gate.
The note inside says **"you won ♥"** (Run 25: only **"♥"**, a heart drawn by hand) in Caveat, a handwriting font (SIL
OFL). Then the final shot. Rules in plain JS: `src/levels/finale.js` (the
cradle, the crown's path, the word as light, the cube, the jar, the final
shot), `src/levels/processor.js` (the processor), `src/levels/program.js`
(FLASH); places: `src/levels/gateLayout.js`; shapes: `src/world/gateParts.js`;
kits: `src/world/gateKits.js`; the 3D: `src/world/FinaleScene.jsx` (the
cradle and the processor), `src/world/Finale.jsx` (the beam, the cube, the
jar), `src/world/note.js` (the note); tests: `test/run15.test.js`.

- **The crown mirror, and why the cube stays.** The held loop must never
  break: A's mirror cube stays at **notch 6 for good** (the loop's
  light still runs A → B → C → home and stays locked). The 7 gems lift a
  **second mirror** instead: **the crown mirror**, a thin mirror plate in
  a brass bezel, on its own iron chain. It rests low **behind the frame**
  (0.62 m up, 0.62 m behind the posts, away from the Gate) on two brass
  rails. Each gem set rides it **one notch** up its rails (6 notches
  behind the frame, to 4.9 m); the 7th takes it **over the top beam**
  (along a curved rail, through 5.35 m) to the front, where it hangs in
  front of the top beam at the finale beam's height (4.52 m) and **tips
  up 37°** to face the cube. Its chain runs from a sheave on a brass
  gantry over the top beam (5.75 m), its links running as it rides; the
  Pulley's wheel and gears turn with it. Its whole path keeps **0.88 m**
  from the held loop and **16.6 m** from the branch (tested: at least
  0.35 m), and with it up (and standing anywhere on its path) the held
  loop still comes home and stays locked (tested).
- **The gem cradle** (a carved stone pedestal beside the Pulley, 2.6 m to
  its left as you face it from the Gate): a brass ring of **7 sockets**,
  leaning toward you, shown once sector 33 is new (the branch has landed
  in the Gate's receiver). Look at it and press E (or click): a close
  view. **Each click sets one gem**: the gem count drops by one, the
  socket glows with the gem's pale gold light, the crown rides a notch.
  Fewer than 7: it rides partway and waits. No gem to set: a dull tick.
  Gems set stay set (saved). The 7th: a chime, and the crown goes over.
- **The processor** (sector 33's puzzle): a brass and carved stone console
  at the Gate's foot on the side facing the Pulley (122° round from north,
  9.6 m from the middle: off the landing spot's view north), its 8 glass
  rods running low along the sand (0.22 m) into **a brass and stone collar
  round the column's foot** (0.32 m tall). When the branch lands in the
  Gate's receiver, sector 33 is new and **its hologram rises at the Gate's
  foot**; walk in (2.6 m) and it turns solid. ONE draw, Act 5's organ and
  engine hall look (organ pipes, bellows, a flywheel and piston, a gauge,
  gears, steam, two lanterns), its close view as the program machines'.
  - **It runs the program engine with one more opcode: 50 FLASH** (its
    number is punched 0): it sends the byte at memory address A up the
    column as light: that memory row's brass shutter swings open, its
    glass rods glow with its bits, and **its byte runs up the column as 8
    bands of light** (lit = 1; 0.7 m to 11.5 m in 2.2 s; GateBands.jsx).
  - **The memory wall**: 16 rows of 8 lamps, address 0 at the top, each
    address carved as 4 dots (filled = 1), a pointer lamp on the row
    register A points at. Each row holds a capital letter's ASCII byte:
    **0 E, 1 I, 2 D, 3 R, 4 L, 5 A, 6 W, 7 N, 8 O, 9 S, A T, B H, C V,
    D G, E K, F U**. The player matches rows against the four rings'
    bands on the column (L, O, V, E: Ring Locks L, O, V and E showed them).
  - **The flash register**: the bytes flashed this run, in order, as rows
    of 8 lamps (up to 4; a 5th flash clears it red: the run stops, like a
    sting, and reruns).
  - **The roll has 5 lines**, opcodes punched: **LOAD, FLASH, jump if
    zero, ADD, JUMP**; the player sets the four numbers (LOAD and ADD 0 to
    F, the jumps 0 to 5, the end stop). It completes when a run flashes
    **exactly L, O, V, E and ends**: **LOAD 4, FLASH, jump if zero to 5,
    ADD 4, JUMP 1** (14 50 45 24 31: A = 4, 8, C, 0 wraps to 0 and the
    jump if zero lets it out; the only one of 16 × 6 × 16 × 6 = 9,216
    settings: tested). It completes by the Gate's clock the beat its run
    ends (15 beats). Codex: *"You just ran the whole machine: memory, a
    loop and a choice, all in light."*
- **The finale beam.** Once the processor is solved, its word runs as **a
  beam of light** (warm white gold; the bits pulse **1 beat a bit, lit =
  1** bright, 0 faint, 32 beats, then 4 dark beats) **leaving the column
  toward the Pulley at 4.52 m**, high over everything (the landing spot,
  the held loop's first leg 2.6 m under it, every machine; nothing but
  the Pulley stands within 2 m of its line: tested). **Until the crown
  mirror is up it burns a red spot** (a hot glow and sparks) on the
  Pulley's top beam's brass face. **With it up it bounces up into the
  cube** (236 m up over the Gate; the up leg passes 34 m from the column
  at the top of its bands). One draw (the laser's shader, its own two
  strips; it lights nothing, so it takes no light slots).
- **The cube**: the spinning black cube at the top of the dome (16 m, its
  middle 236 m up, its edges glowing faintly, a glowing ring on each face;
  it sees the fog thin, so it shows from the Gate). **When the cube has
  taken the whole word once** (the crown up from its first bit to its
  last): **a deep chord**; the cube slows to a stop (3.5 s), **its faces
  open like petals** (the four sides swing out, the lid lifts; 3 s after,
  over 5 s), its core glows. Saved: won; sector 33 solved.
- **The jar**: 7.5 s after, **a glass jar sinks slowly through the water**
  (26 s, from 70 m up; bubbles from the particle pool), swaying a little,
  and **lands on the sand at the landing spot's side of the Gate** (x −2.6,
  z 6.2: 4.8 m from the landing spot, in sight as you land), glowing
  softly. **Click it** (E or a click): a close view; **its lid lifts and
  the rolled note rises and opens: "you won ♥"** in Caveat, warm ink on
  old paper (the game's only words; drawn once into a texture under the
  black).
- **The final shot**: when the note's close view is closed (the first
  time), **the camera rises smoothly from where it is to the top of the
  dome** (220 m, under the open cube) and turns to **look straight down**,
  north at the top of the view: the floor reads **LOVE** in its solved
  bits (the fog thins, the floor's glow brightens and its seams show from
  there while it is up; the field of view widens to 92°). It rises
  straight up until it is over the column and its bands (112 m), gliding
  in over the middle as it goes on up (from far out it glides in from the
  start, in a straight line), never through the dome (4 m inside it),
  the column or the cube (tested). It holds **8 s**, then glides back down
  to you (8 s up, 7 s down). **Walking or Esc during it skips back** (1.6 s).
  The corner map, the dot and the notes hide while it flies.
- **After**: the world stays won (saved): the cube stays open, the jar
  stays (its note can be read again; the shot plays only the first time),
  the processor keeps flashing LOVE into the cube. Sector 33 solved.

### Lesson 1 in detail: the Switchboard (its first play; its second byte below)

- **Scene**: a tall dark stone and brass machine rising out of the
  sector's sand pad, like an old relay panel from a sunken power station:
  a plinth, a stone body between two taller pillars with brass caps, a
  brass frame round its face. It faces the Gate (you come at it from the
  Gate's side). Before you walk into the sector it is a hologram (the
  panel's shape) with the real orb glowing above it; walk in and the panel
  turns solid out of the hologram.
- **The lantern** sits on top on a brass crown: a glass orb of **real
  light**, bright in the slot's color, white-hot in its middle, glowing at
  its edge, alive like a flame (a fixed sum of waves moves its brightness;
  never random, and each color holds steady through its slot). It lights
  the panel and the sand around it. It is still the **lighthouse**: the
  tall soft beam above it, in the slot colors.
- **How the orb talks**: **yellow = 1, blue = 0**, one slot per bit, left
  to right, **1.5 beats a slot** (a beat is the Gate's heartbeat, 0.75 s),
  every slot the same length with a short dark gap at its end (so two of a
  color in a row read as two). **ONE green blink**, as long as a slot,
  marks the start; then the 8 bits; then it repeats. Fully preprogrammed:
  no randomness in the timing ever.
- **The byte** is `01001001`, a **capital I** (never named).
- **8 big brass toggle levers** in carved slots in a row: **up = 1, down
  = 0**, read left to right. No glow on them at all: just metal, the orb's
  light and shade. A flip swings the lever with weight (slow start, a snap
  over, a small rebound) and lands with a heavy clack (made in code).
- **One lamp** at the top of the face: dark glass until solved, then
  steady green.
- **The laser emitter** (the center light): one small round dark glass eye
  in the middle of the face, under the lamp. It fires after the second
  byte (Act 1 below), glows red while the laser fires, brighter while the
  beam comes home into it.
- **No picture sign**: the light on top is enough.
- **The close view**: looking at the panel shows the usable glow on its
  brass frame. E or a click glides the camera in close: the orb at the top,
  the 8 levers across the view. The mouse is freed with a visible cursor:
  hovering a lever shows only a thin pale outline on it, and a click flips
  it. Esc, E or a walking key glides back out (E or a step locks the mouse
  again).
- **Cables**: three thick cables run from the panel's base into the sand
  toward the Gate, with a faint pulse of the Gate's heartbeat running
  along them toward the panel.
- **It completes by itself** the moment the levers match (no enter button).
  Wrong answers just don't work; no game over.
- **On solve**: a rising chime, the lamp turns green, the orb locks steady
  green, the close view glides back out, and a **surge of light** shoots
  out of the cables and runs along the sand **straight along the beam's
  line, through the Gate's middle, to Sector A** (about 260 m, under 8 s).
  Only when it lands does A's hologram rise, exactly there, and its wedge
  start pulsing on the maps. The sector's floor turns blue (L's first bit
  is 0). The Codex gets "You just read a byte: 8 bits, each one on or off."
  The levers stay showing the byte.
- All the rules and the per-frame look are plain JavaScript
  (`src/levels/switchboard.js`; where the pieces stand:
  `src/levels/layout.js`; the surge's path: `src/sectors/surge.js`). Node
  tests read the light like a player (wait for the green, then 8 colors)
  and solve it, check the byte, the timing, the surge's straight path, that
  the pieces sit on the sand within 2 cm, and that the frame update makes
  no garbage.

### The rest of Act 1 in detail (Run 8)

All in the Switchboard's dark stone and brass, each on its sand pad facing
the Gate, each with a close view (E or a click glides in, the mouse is
freed, a note says what to click; Esc, E or a step backs out). Rules in
plain JS with Node solver tests (`src/levels/pulley.js`, `dial.js`,
`act1.js`; where pieces stand: `layout.js`; shapes: `src/world/act1Parts.js`;
scenes: `PulleyScene.jsx`, `TurntableScene.jsx`).

- **A, the Pulley**: a tall brass frame (two posts and a top beam with a
  wheel) on a stone plinth; a polished mirror cube hangs on a chain
  between the posts. **16 notch marks** (0 to 15, every 5th longer) run up
  the left post's outside. On the right a brass bar holds **4 hooks**:
  weights **8, 4, 2, 1**, left to right, each a stack of that many brass
  discs (count them). A click hangs a weight on its hook or lifts it onto
  the stone shelf below; the cube rides (4 notches a second) to the notch
  the hung weights add up to. **The goal, 11, is on an ornate brass plaque
  at eye level (1.6 m)** on a bracket off the frame's left post, facing
  you, engraved big and glowing softly (Run 9: the low carved stone is
  gone): hang 8, 2 and 1 and it completes (a chime, the Codex: "You just
  weighed a number in binary ..."; surges run along the sand to B and C,
  whose holograms rise where they land). A 4 lever dial on a small
  pedestal at the left turns the cube (it matters only once the laser
  fires). Behind the frame **the backstop** (brass and iron, part of the
  Pulley: an iron plate in a riveted brass frame with a target ring,
  scorched where the beam burns it, sparking) catches the beam while the
  cube is out of it. Run 9 also gives it a carved stone base, fluted brass
  posts, a riveted iron top beam with a crest, a spoked wheel and a gear
  train that turn as the cube rides, real chain links, a pressure gauge
  whose needle reads the weights hung, a steam valve, small organ pipes,
  two lanterns and a work lamp.
- **B and C, the mirrors**: a stone drum with a brass rim and a glass
  receiver band, 16 turn marks round its top (step 0's longer and
  glowing), a brass spindle, and the polished mirror cube on top at the
  laser's height. A **carved arrow** in the sand points out from the drum
  (Run 9: brighter, with a brass inlay round its edge, easy to read). Run
  9 adds a carved round base, riveted brass bands, a ring gear that turns
  with the cube, a gauge that swings up when light reaches the cube, small
  organ pipes, a steam valve and two lanterns.
  A 4 lever dial (up = 1, left = 8) on a pedestal at the front left turns
  the cube: the number is the turn. Set it so the mirror faces along the
  arrow: **B 3 (0011), C 10 (1010)**. Each completes by itself (a chime,
  its Codex entry); the second one of the two sends a surge to the
  Switchboard, which wakes when it lands.
- **The Switchboard's second byte**: its levers drop with a clatter, the
  lamp goes dark, and the orb shows **01001100** (L) at 1 beat a slot after
  the green start. Matching it: the chime, the lamp green, the laser fires
  from the center light (the Codex: "A faster byte ...").
- **Aiming and the loop**: see section 4 (A: weights 6 and dial 5; B: 9;
  C: 14; held 9 s it locks red, 1 gem, Honeycomb opens). While locked the
  machines no longer move (a click only ticks).
- **Mirror cubes** (Run 9: **the lens side**): only the front face is a
  mirror (the lens), set in a thick brass bezel with rivets and a glowing
  rim; the other five faces are dark iron casing. The lens is polished
  mirror metal: a cheap fake reflection (the reflected view picks the
  water's own gradient, a gold streak where it would see the Gate's
  column, the lantern's glint, a slow shimmer; no real reflection pass).
  Its middle band (the window) is clearest between two thin brass lines;
  when the beam reaches it the lens catches it: a red spot burns there and
  the lens and its rim glow red. The beam engine's rules are unchanged.
- **Saving**: the save (version 3) keeps the laser fired, the loop locked,
  A's weights and the three dials' turns, so a visit comes back to them.

### Lessons 5 to 10 in detail (Run 10)

Each is built in its act's look (section 2b: Act 2, a hive and telegraph
works, amber crystals and amber lamps; Act 3, a clockwork counting
house, emerald crystals and emerald lamps), in the shared machine
materials (brass, patina, iron, stone, wood) with filigree, gauges with
live needles, turning gears, a steam valve and two lanterns each, and
life from the particle pool. Each stands on its sand pad **facing the way
you come in**, every piece on the sand (tested within 2 cm), turns solid
out of its hologram, and has a close view (E or a click glides in, the
mouse is freed, a note says what to click; Esc, E or a step backs out).
No words: each shows something working. It completes by itself when
right; wrong just doesn't work. Each solve: a chime, its Codex entry,
saved progress, its top mirror turns and the branch reaches on. Each is
ONE draw (body and moving pieces together: the pieces shader). Rules in
plain JS with Node solver tests (`src/levels/honeycomb.js`, `liar.js`,
`firstWords.js`, `ringLock.js`, `abacus.js`, `mirrorRails.js`; where
pieces stand: `act2Layout.js`; shapes: `src/world/act2Parts.js`; scenes:
`BranchScene.jsx` with `act2Kits.js`).

- **5, Honeycomb** (sector 2, hex): a great honeycomb wall of **16 hex
  cells in order, 0 1 2 ... 9 A B C D E F**, four to a row (odd rows set
  half a cell over), each with its digit carved big and its **4 bit
  pattern in 4 small lamps** under it (0000 to 1111, lit warm), so 4 bits
  make one hex digit. Five **brass clockwork hornets** crawl over the comb
  (moving pieces of the comb's one draw: no per-frame cost but uniforms).
  The **hex crystal** at the top is the mirror. In front, a carved stone
  console with **8 brass levers (up = 1) in two groups of 4**, a gauge
  reading their byte, and an **ornate plaque carved 4C** at eye level.
  Set the levers to **01001100** and it completes: the hex crystal turns
  and sends the branch on to The Liar. Codex: *"You just read hex: each
  digit is 4 bits, so two digits make a byte."*
- **6, The Liar** (sector 3, parity): a **4 by 4 grid of carved stone
  shutters** in the branch's path, each lit (an amber glass face) or dark
  (its carved back), with **one parity stone** (ringed in polished brass)
  at the end of each row and the foot of each column, fixed. Three small
  **example grids** on plinths nearby always have an even number of lit
  stones in every row and column counting their parity stone, and glow
  content (a steady crystal on each). In the main grid **exactly one data
  stone lies** (row 2, column 3, counting from 1), so one row and one
  column are odd (a gauge on the sill reads how many lines are odd). The
  player gets **one flip** at a time: flip the liar and every row and
  column is even, it completes, and **the whole grid slides down** into
  its sill so the branch passes to the fixed mirror behind and on to
  First Words. A wrong flip makes it worse (the gauge jumps); after a
  moment it clacks back (no game over). Exactly one of the 16 single
  flips solves it (tested). Codex: *"You just used parity: an extra bit
  that tells you when one bit has lied."*
- **7, First Words** (sector 4, ASCII): telegraph works. The branch
  arrives into the **relay mirror on top of a telegraph mast** (glass
  insulators, wires down to an iron telegraph box with turning gears and
  a punch arm on an oak desk). The telegraph has punched a paper tape: the
  word **DROOL as 5 ASCII bytes** (8 holes across, highest bit on top,
  a hole = 1; small feed holes between), hanging in view on a brass frame.
  Beside it a **brass typewriter** with **keys A to Z** (three rows, cream
  caps, letters in ink) and **a back key** (an arrow): each key typed
  punches its own byte onto **a second tape under the first**, byte under
  byte, and shows the letter on the carriage's paper (the carriage moves
  a place per letter), so the player compares the holes and learns
  letters are numbers. It takes 5 letters. When it reads **DROOL** it
  completes: the telegraph's mirror flips and relays the branch to Ring
  Lock L. Room is kept at the pad's front right edge for **the Run Stone**
  (Run 16; tested free). Codex: *"You just read ASCII: every letter is a
  number, and every number is a byte."*
- **8, Ring Lock L** (sector 5): when the sector opens, **Ring 1's byte
  shows on the Gate column as 8 tall bands** (section 6). The lock: **a
  great round brass lock** on a carved base, with a **letter wheel (A to
  Z** round its rim, A at the top, clockwise) under a brass pointer; two
  big handles turn it a letter back (left) or on (right), and a click on
  the wheel turns it on. Gears behind it turn with it. Set it to **L** and
  it opens: a deep tone, its four bolts slide back, **1 gem**, and its
  mirror sends the branch inward to The Abacus. The bands stay lit.
  Codex: *"You just read a letter straight off the machine: 01001100 is
  L."*
- **9, The Abacus** (sector 13, Act 3, adding with carries): a tall brass
  abacus of **three rows of 8 bead rods (bead up = 1)**. **Rows 1 and 2
  are fixed: 01011011 and 00110110**; a carved **+** and **=** stand at the
  left, and a polished sum line under row 2. **Row 3 the player sets.**
  Beside it a **small working adder** counts up by one each beat (the
  Gate's 0.75 s) on 4 bead rods, so a **carry ripples** across (rod by
  rod, from the right) when a rod passes 1. Set row 3 to **10010001** and
  it completes: its top mirror turns and sends the branch to Mirror
  Rails. Codex: *"You just added in binary: 1 + 1 is 0, carry the 1."*
- **10, Mirror Rails** (sector 14, shifting): a brass register of **8
  lamps** on a carved stone panel, lit by **a comb of thin beams** off
  small mirrors that ride a rail above it (a lamp at the rail's end feeds
  them light); it starts at **01011000**. Two big levers slide the whole
  comb **one place left or right per pull** (bits that fall off the end
  are gone), a third **resets** it to the start (arrows and a ring carved
  under them). An ornate plaque at eye level is carved **11**. Shift right
  3 times (**00001011**) and it completes: the rails lock and send the
  branch to The Multiplier's receiver. Every way to 11 without a reset is
  a net 3 right shifts, and the shortest is exactly right, right, right
  (tested). Codex: *"You just shifted: one place left doubles a number,
  one place right halves it."*
- **Saving** (version 4): each machine's state (Honeycomb's levers, what
  the typewriter reads, the lock's letter, row 3's beads, the register)
  is kept, so a visit comes back to it; the Liar keeps nothing (a wrong
  flip always clacks back). An older save starts a fresh game.

### Lessons 11 to 16 in detail (Run 11: all of Ring 2)

Built like Run 10's: Act 3's clockwork counting house (emerald crystals
and emerald lamps), the shared machine materials with filigree, live
gauges, turning gears, a steam valve and two lanterns each, and life from
the particle pool. Each stands on its sand pad **facing the way you come
in**, every piece on the sand (tested within 2 cm), turns solid out of
its hologram, has a close view, completes by itself when right (wrong
just doesn't work), and is ONE draw (the pieces shader). Each solve: a
chime, its Codex entry, saved progress, its top mirror turns (1.4 s) and
the branch reaches on live to the next receiver, where that sector's
hologram rises. Rules in plain JS with Node solver tests
(`src/levels/multiplier.js`, `darkRing.js`, `takeAway.js`,
`overflow.js`, `vault.js`, `ringLock.js`; the adders' rippling sum rows:
`ripple.js`; places: `act2Layout.js`; shapes: `src/world/act3Parts.js`;
kits: `act3Kits.js`; tests: `test/run11.test.js`).

- **11, The Multiplier** (sector 15, shift and add): a brass multiplying
  engine. On top a **fixed carved register 00001011**; under it **4 rows
  that hold it shifted 0, 1, 2 and 3 places left** (00001011, 00010110,
  00101100, 01011000; each row's shift carved as small notches at its
  left end), each with **a big lever** on the right post that drops it
  into the sum (the row slides forward and its 1s glow) or lifts it out.
  Under the rows a **running sum register** of 8 lamps, an adder like the
  Abacus: when a row drops in, its carries ripple across from the right
  (carry lamps light one after another, 0.09 s a column). An ornate
  plaque carved **×0101**. Drop in **rows 0 and 2 only** (one row for
  every 1 in 0101): the sum reads **00110111** (11 × 5 = 55) and it
  completes. Only that choice of the 16 makes 1011 × 0101 (tested).
  Codex: *"You just multiplied: shift and add, one row for every 1."*
- **12, The Dark Ring** (sector 16, two's complement): a **dark iron ring
  of 16 carved marks** round a brass hub with a pointer. The marks **0 to
  7** are bright (patina, glowing digits); the marks **8 to 15** are dark
  iron, carved **−8 to −1**, each with a small dark notch (the minus). The
  pointer steps round one mark a beat (0.75 s, the Gate's heartbeat) with
  its **4 bit pattern lit under the hub**, so the player sees 1111 (−1)
  sit just before 0000. In front, on a stone console: **8 levers (up =
  1)** with a lamp register over them, an **invert lever** (left: flips
  all 8, and the ring's 16 shutters flip round with them, one after
  another) and a **+1 lever** (right), and a plaque carved **−6**; a gauge
  reads the byte signed. Set **11111010** any way (6 is 00000110: flip
  every bit, add one) and it completes. Only that byte (tested, whatever
  lever is pulled into it). Codex: *"You just made a negative number:
  flip every bit, then add one."*
- **13, Take Away** (sector 9): a brass adding engine like the Abacus,
  with **no minus anywhere** (only a carved + and =): row 1 fixed and
  carved **01011001** (89), **row 2 the player's 8 bead rods**, the sum
  row worked by the engine (its beads ripple to each new sum, carry lamps
  over them), and a carry that falls past the 8th rod drops as **a brass
  ball into a little tray** with a clink. The Dark Ring's **invert and +1
  levers** stand beside it (the lesson carries over). A plaque at eye
  level carved **01011001** over **−00011101** (89 − 29). The engine only
  adds, so set row 2 to −29, **11100011**: the sum reads **00111100** (60)
  and it completes; the extra carry falls away into the tray. Only that
  row 2 (tested; the sum equals 89 − 29). It stands **4.5 m west of its
  sector's middle**, off the held loop (section 6). Codex: *"You just
  subtracted by adding a negative: the extra carry falls away."*
- **14, Overflow** (sector 10, 8 bit wrap): a tall brass **odometer of 8
  bit wheels** (each shows 0 on one face and 1 on the other and rolls on
  half a turn whenever its bit flips) reading **11111010** (250) to
  start, and **5 hooks** under it for **5 brass weights, 16, 8, 4, 2 and
  1** resting on an oak shelf (each carries as many studs as its value:
  count them, like the Pulley's discs). Hanging a weight adds its value,
  lifting it takes it away; the wheels roll a count at a time (9 a
  second), and when they pass 11111111 they **roll over to 00000000** and
  the 9th bit **drops a ball into a tray**. A plaque carved **3**. Hang
  **8 and 1** (250 + 9 = 259, read in 8 bits as 00000011) and it
  completes. Only 8 + 1 of the 32 choices (tested). **No gems.** Codex:
  *"You just overflowed: 8 bits can't hold past 255, so it wraps round to 0."*
- **15, The Vault** (sector 11, solve for x): **a great round vault
  door** in a carved stone and brass frame (a handwheel, rivets, top and
  bottom bolts), on a left hinge outside the frame. In front stand **three
  stone lecterns**, each with **an equation plaque, its own lamp and a
  row of 4 levers for x**: **x+0101=1100** (x = 0111), **x−0101=0110**
  (x = 1011), **x×0010=1100** (x = 0110). A plaque's lamp lights when its
  x is right. All three right and it completes: the **bolts slide back**,
  the handwheel spins, **the door swings open** (100°, clear of the
  lecterns: tested), and the **mirror inside** sends the branch to Ring
  Lock O (the door, like the Liar's shutters, is what catches the branch
  until then; the branch strikes a glass eye at its top). Each x is the
  only 4 bits that fit its plaque, as whole numbers (tested). **Room is
  kept at the pad's left edge for the Wing Stone** (Run 16; tested free,
  clear of the door's swing). Codex: *"You just solved for x in binary:
  the same algebra, in 1s and 0s."*
- **16, Ring Lock O** (sector 12): like Ring Lock L. When its sector
  opens, **Ring 2's byte 01001111 shows on the Gate column as its own 8
  bands**, above L's (the bands plan, section 6). The same great brass
  lock and letter wheel; set it to **O** (14 clicks on from A, or 12
  back): a deep tone, its bolts slide back, **1 gem** (3 by now), and its
  mirror sends the branch **inward to Doors' placeholder receiver** (R3
  S3). Codex: *"You just read O off the machine: 01001111."*
- **Saving** (version 5): each machine's state is kept (the rows in, the
  Dark Ring's byte, row 2's beads, the weights hung, the Vault's 12
  levers, the O wheel's letter). An older save starts a fresh game.

### Lessons 17 to 22 in detail (Run 12: Act 4, Logic and Light)

Built like Runs 10 and 11: Act 4's **glass and optics observatory**
(violet crystals and violet lamps): brass telescopes on tripods, lens
mounts, glass prisms and crystals, armillary rings that turn, glass domes
and brass glass cases, star wheels carved in stone (no words), in the
shared machine materials with filigree, a live gauge, turning gears, a
steam valve and two lanterns each, and life from the particle pool. Each
stands on its sand pad **facing the way you come in**, every piece on the
sand (tested within 2 cm), turns solid out of its real hologram shape,
has a close view (E or a click; the note says what to click; Esc, E or a
step backs out), completes by itself when right (wrong just doesn't
work), and is ONE draw (the pieces shader). **Every small logic beam
inside a machine** (a gate's inputs and outputs) is a **glowing glass
rod** of that machine's own draw, lit violet or dark glass by a select
bit: never the laser mesh. **Inputs that cycle step one combination a
beat** (the Gate's 0.75 s, `act4.beat`): 00, 01, 10, 11 (A the high
bit). **A truth table is 4 lamps in that order**, left to right: AND is
0001, OR 0111, XOR 0110, NAND 1110, NOR 1000, XNOR 1001; every crystal
is **etched with its own table** (lit squares glowing), so the crystals
need no words. Each solve: a chime, its Codex entry, saved progress; its
top mirror turns (1.4 s) or its door opens, and the branch reaches on live
to the next receiver, where that sector's hologram rises. Rules in plain
JS with Node solver tests (`src/levels/logic.js` for the gates and
tables; `doors.js`, `poppyField.js`, `truthStones.js`, `oneCrystal.js`,
`halfAdder.js`, `fullAdder.js`; places: `act4Layout.js`; shapes:
`src/world/act4Parts.js`; kits: `act4Kits.js`; tests:
`test/run12.test.js`).

- **17, Doors** (sector 19, NOT, AND, OR; a blocker): **tall glass doors
  in a brass observatory frame** on a carved stone step, standing in the
  branch (a glass eye at their meeting edge catches it and glows red; a
  glass dome with a turning armillary and one with a small telescope sit
  on the lintel). On the left, **three small demo gates on plinths**
  (NOT, AND, OR), each with its input rods cycling every beat and its
  output rod lit when it should be, and its table etched under it. In
  front, a carved stone console with a brass board: **two input rods A
  and B** cycle 00, 01, 10, 11; **three crystal sockets**: one on A
  (clear glass, etched 01, or NOT, etched 10 with a little ring), one on
  B (the same), one joining them (AND, 0001, or OR, 0111); a click turns
  a crystal to its other kind (a quick half turn). The door's output rod
  runs down the console's back and over the sand into the step. On the
  step's face, under the doors: **a carved row of 4 lamps shows the
  target 0010** (lit only for A 1, B 0) and **a live row beside it**
  shows the door's own output for each of the 4 combinations (a small
  pointer lamp over the combination now). It starts A clear, B clear,
  join OR (0111). When both rows match (**A clear, B NOT, join AND**) it
  completes: **the doors swing open** (100°, inward, each on its outer
  hinge) and the fixed mirror behind sends the branch on (it leaves back
  out through the doorway, forward and to the left, toward Poppy Field).
  Of the 8 settings only that one makes 0010; all 8 functions differ
  (tested). Codex: *"You just built logic out of light: NOT flips it,
  AND needs both, OR needs either."*
- **18, Poppy Field** (sector 20, XOR as lights out; a receiver): **a
  field of 3 rows by 4 glass poppies** on brass stems in a carved stone
  bed (star wheels carved on its side). Pressing a poppy flips it and its
  up, down, left and right neighbors, lit violet or dark (it dips as it
  is pressed). Beside it **a small demo bed: 2 poppies pressed in turn by
  a little brass arm**: the first press lights both, the second (on the
  other poppy) darkens both again, so pressing twice cancels. It starts
  with only **row 1 column 3 and row 2 column 2** lit (row 1 is the far
  row, counting from 1). All 12 lit and it completes: its top mirror
  turns. The one press set: **row 1 col 1, row 1 col 4, row 2 col 3, row
  3 col 2, row 3 col 4**, in any order (the 3 by 4 flip matrix is
  invertible: exactly 1 of the 4096 press sets solves it, tested). The
  gauge reads how many are lit. Codex: *"You just used XOR: flipping
  twice is the same as never flipping."*
- **19, Truth Stones** (sector 21, find the hidden gate; a blocker): **a
  great round carved stone door** in a track (the branch strikes the
  glass eye at its top), carved pillars and a lintel just behind its
  track (an armillary on top), **three sealed truth stones set in it**
  (left, middle, right), each with **its output lamp**. On a carved stone
  bench in front, each stone has **two input levers, A and B** (up = 1),
  feeding glass rods up into it, and **a brass cradle holding one of six
  crystals**, turned by clicks: AND, OR, XOR, NAND, NOR, XNOR, each
  etched with its own 4 lamp table, and lit with its own output for its
  stone's levers (so the player compares it with the stone's lamp, input
  by input). The cradles start with OR. The hidden gates: **left XOR,
  middle NOR, right AND**. All three cradles right and **the door rolls
  aside** (3.25 m to the right, turning as it rolls); the fixed mirror
  behind sends the branch on. Only 1 of the 216 cradle settings opens it,
  and each stone's 4 input pairs read as exactly one crystal (tested). It
  stands due south, 45 m beyond the Pulley (section 6). Codex: *"You just
  read a gate by its truth table: try every input and watch what comes
  out."*
- **20, One Crystal** (sector 22, every gate from NAND; a mirror):
  **three brass boards in glass cases** (brass edges, a glass dome on
  each, an armillary on the middle one), turned a little toward the
  middle, each with **a carved target table** on top: **NOT** (1100),
  **AND** (0001), **OR** (0111), and its live table under it. Inputs A and
  B cycle every beat (their emitters on each board's left). Every crystal
  is a **NAND** (one shape, etched 1110). Each crystal has **two small
  feed mirrors**; a click turns a feed mirror to its next source, and a
  glass rod shows the light it takes (lit or dark) from that source to
  the mirror and into the crystal. What each feed can see: NOT board:
  crystal 1 sees A or B. AND board: crystal 1 sees A or B; crystal 2 sees
  A, B or crystal 1. OR board: crystal 1 sees A only; crystal 2 sees A or
  B; crystal 3 sees A, B, crystal 1 or crystal 2. A board's lamp lights
  when its live table matches. The answers: **NOT: both feeds A. AND:
  crystal 1 A and B, crystal 2 both crystal 1. OR: crystal 1 both A,
  crystal 2 both B, crystal 3 crystal 1 and crystal 2.** Each board has
  exactly one wiring that works, counting a crystal's two feeds as
  unordered (tested); none starts right. All three right and **the great
  NAND crystal on top** (the top mirror, violet glass) turns and sends
  the branch on. Codex: *"You just built every gate from NAND alone: one
  kind of crystal can make them all."*
- **21, Half Adder** (sector 23; a receiver): **a brass and glass
  adder**: inputs A and B (emitters across its top) cycle every beat,
  their rods fanning down into **two gate sockets, CARRY (left) and SUM
  (right)**, each turned by clicks through AND, OR, XOR and NAND (each
  crystal etched with its table), each with its output lamp under it.
  On a stone stand to the left, **a carved table of 4 rows**: 0+0 = 00,
  0+1 = 01, 1+0 = 01, 1+1 = 10 (the carry and sum as lamp pairs), and
  **a live pair beside each row** (what the adder makes for it; a
  pointer lamp steps down the rows with the beat). It starts **SUM AND,
  CARRY OR** (Run 13: neither starts right; Run 12 started both AND). **SUM
  XOR, CARRY AND** and it completes: its top mirror turns and sends the
  branch **out across Ring 2 to Full Adder**. Only 1 of the 16 works
  (tested). Codex: *"You just built a half adder: XOR makes the sum, AND
  makes the carry."*
- **22, Full Adder** (sector 6, Ring 1; a mirror): **four full adder
  stations in a row** across the wide outer sector's pad (the right one
  is the 1s), each **a small glass case** on a carved plinth with **two
  half adders** (each a pair of etched crystals, XOR and AND) and **one
  carry gate socket** (AND, OR, NAND or NOR, turned by clicks). Between
  stations, **three carry mirrors** on brass posts start turned away; a
  click turns each to link (two states). Each station takes **one bit of
  each number from two carved stones above it** (the first number's on
  top) and lights **its sum lamp**; the last carry lights **a fifth lamp
  on the left**. Glass rods show every bit moving: the two inputs, the
  half adders' sum, the carry in, the carry out to the next mirror. In
  front, **three lecterns carve three sums**, fed to the stations in
  turn (4 beats each; the active one's lamp glows, and each has a lamp
  that lights when its sum comes out right): **1011 + 0110 =** (10001),
  **0011 + 0001 =** (00100) and **1110 + 0101 =** (10011). The sockets
  start mixed (NAND, AND, NOR, NAND, so clicking every part once is not
  the answer). **Every carry gate OR, all three mirrors linked**, and all
  three come out right: it completes, its top mirror turns and sends the
  branch on to The Cipher (Run 13's machine). Of the 2048 settings only that one
  makes all three sums right (tested). Codex: *"You just chained adders:
  each carry runs on to the next, the way a computer adds."*
- **Saving** (version 6): each machine's state is kept (Doors' three
  crystals, the lit poppies, the Truth Stones' 6 levers and 3 cradles,
  One Crystal's 12 feed mirrors, the Half Adder's two sockets, the Full
  Adder's 4 sockets and 3 mirrors). An older save starts a fresh game.

### Lessons 23 to 27 in detail (Run 13: the end of Act 4, the start of Act 5)

The Cipher and Ring Lock V are Act 4's glass and optics observatory
(violet lamps and crystals). The Clock, Light Jars and Addresses are
**Act 5's organ and engine hall** (section 2b: ice blue crystals and ice
blue lamps): **organ pipe ranks, bellows that breathe, flywheels with
pistons riding their cranks, a spinning flyball governor (The Clock's),
riveted iron and brass**, in the shared machine materials with filigree,
a live gauge, turning gears, a steam valve and two lanterns each, and
life from the particle pool. Each is built like Runs 10 to 12's: on its
sand pad facing the way you come in, every piece on the sand (tested
within 2 cm), it turns solid out of its real hologram shape, has a close
view (E or a click; a note says what to click; Esc, E or a step backs
out), every clickable part has an invisible hit box at least 12 cm
across, no words (each shows something working), it completes by itself
when right (wrong just doesn't work), its beats are the Gate's heartbeat
(0.75 s), and it is ONE draw (the pieces shader; every inner beam a
glowing glass rod of that draw, never the laser mesh). Each solve: a
chime, its Codex entry, saved progress; its top mirror turns (1.4 s) or
its blocker opens, and the branch reaches on live to the next receiver,
where that sector's hologram rises. Rules in plain JS with Node solver
tests (`src/levels/cipher.js`, `ringLock.js`, `clock.js`,
`lightJars.js`, `addresses.js`; places: `src/levels/act5Layout.js`;
shapes: `src/world/act4Parts.js` (The Cipher) and `act5Parts.js`; kits:
`act4Kits.js` (The Cipher, Ring Lock V) and `act5Kits.js`; tests:
`test/run13.test.js`).

- **23, The Cipher** (sector 7, Ring 1 slice 7, XOR decode with a Ring 1
  key; a receiver): **a carved stone tablet** holds **4 coded bytes as
  lamp rows** (lit = 1): **00000011, 00011100, 00001001, 00000010**.
  Under it **a brass XOR engine**: **8 key levers** (up = 1, the left one
  the highest bit), each with its key lamp and a glass rod up its live
  column, and beside them **a carved Ring 1 emblem** (the disc's 4 rings
  round the Gate and its 8 slices; the outer ring lit, Ring Lock L's
  wedge, slice 5, marked in brass; no words), so the key is Ring 1's
  byte, the one the Gate's L bands show. Beside each coded row, after a
  carved XOR ring, **a live row shows coded XOR key**, and **a type
  wheel** beside it shows that byte's letter (as First Words prints; a
  byte that is no capital letter shows a blank face; a wheel rolls when
  its letter changes). **A small demo** on a plinth: a byte row and a
  carved key, a brass arm passing over the key once every 2 beats; each
  pass XORs the row, so after two passes it is back to itself.
  **Answer: key 01001100**; the four wheels read **O P E N** and it
  completes: its top mirror turns and sends the branch (by its relay,
  section 6) to Ring Lock V. Only that key of the 256 does (tested). A
  gauge reads the key's value. Codex: *"You just decoded a secret: XOR
  with the key hides it, XOR with the key again brings it back."*
- **24, Ring Lock V** (sector 17, Ring 3 slice 1): like Ring Locks L and
  O, in Act 4's violet. When its sector opens, **Ring 3's byte 01010110
  fades in on the Gate column as its own 8 bands** (73 to 91 m, the
  bands plan). The same great brass lock: set it to **V** (21 clicks on
  from A, or 5 back): a deep tone, its bolts slide back, **1 gem (4 by
  now)**, and its mirror sends the branch inward to The Clock. It stands
  off the loop's first leg (section 6). Codex: *"You just read V off the
  machine: 01010110."*
- **25, The Clock** (sector 25, Ring 4 slice 1, sync to the Gate's pulse;
  a blocker): an organ hall clock. **A beat lamp** (ice blue glass in a
  brass cage) fed by **three brass cables from the Gate** (they run along
  the sand toward it and dive in) **pulses with the Gate's heartbeat**
  (0.75 s). Beside it **an escapement** on a stone pedestal (its escape
  wheel steps a tooth a tick) with **a hammer that strikes a small bell
  each tick** (the bell glows and, in the close view, rings). Its tick is
  set by **4 levers** on a console (up = 1, worth 8, 4, 2 and 1: carved
  dots under each), **the count times 1/8 s** (0 = stopped: the hammer
  waits, drawn back). Its ticks start on the Gate's beat (the next beat
  after a change), so only the period matters. **A great shutter wheel**
  (8 iron blades in a brass rim, an open brass hub) stands in the branch
  in a riveted iron frame, **closed**: its top blade's glass eye catches
  the branch and glows red, until the tick matches the beat. **Answer:
  0110** (6/8 s = 0.75 s). Only that of the 16 completes (tested: 12
  strikes on every other beat and does not; 3 strikes between beats).
  Solved, **the shutter wheel lifts** (0.72 m) **and turns a blade a
  beat, in time with the Gate**; its open hub lets the branch through
  (the beam engine sees it open: the branch stays steady), **the flyball
  governor** on the frame's top beam spins up, and the fixed mirror
  behind sends the branch on to Light Jars. It stands off the loop's
  first leg (section 6). A gauge reads the count. Codex: *"You just set
  the clock: every part of a computer moves on the same beat."*
- **26, Light Jars** (sector 26, Ring 4 slice 2, memory; a receiver): the
  Act 1 loop grown into a byte. **8 glass jars in a row** on a riveted
  iron bench, each ringed by **a tiny loop of 4 mirrors** round which,
  once filled, its light runs (an ice blue bead going round and round;
  the jar glows ice blue). Above them **a data rail of 8 lamps**, fed by
  a glass rod from the top mirror (the branch's light), **flashes 4
  bytes, one a beat: 01000100, 01010101, 01000101, 01000111, then dark
  for 4 beats**, and repeats. **A plaque carves 45** (hex). **The write
  lever** (left, a carved arrow down) stores **whatever the rail shows
  on the next beat** (a jar fills where its rail lamp is lit, empties
  where it is dark; the glass rods from the rail to the jars flash as it
  lands); writing again overwrites; **the clear lever** (right, a carved
  empty ring) empties them all. **The jars keep their light while the
  rail is dark: that is the lesson.** **Answer: pull write during the
  2nd byte's beat**, so the 3rd (01000101) is stored. It completes the
  moment the jars hold 01000101 (its top mirror turns). Of the 4 bytes
  only the 3rd completes, and the write lands on the beat after the pull
  (tested on every beat of the cycle, and across the clock's wrap). A
  gauge reads how many jars hold light. Codex: *"You just stored a byte:
  light that holds itself is memory."*
- **27, Addresses** (sector 27, Ring 4 slice 3, choose which jar to read;
  a mirror): **a riveted iron memory wall of 8 rows of 8 small jars**
  behind iron shutters, each row a fixed byte (lit = 1), its number
  carved as **3 dots** (filled = 1) at its left: **000 01001100, 001
  01000100, 010 01010101, 011 01000111, 100 01001001, 101 01000001, 110
  01000101, 111 01001111**. **A 3 lever address dial** (up = 1, worth 4,
  2, 1) **turns a reading mirror** to its row: **only that row's shutter
  swings up**, a glass reading beam runs from it to the mirror and on
  down, and its byte lights **the read register**. **8 glass rods** (a
  bit each) **run over the sand from Light Jars** on brass posts (46 m,
  under the branch's leg, so the crystals keep clear of them), carrying
  whatever its jars hold, live, into a junction box and up to their own
  row of lamps, with **a comparator lamp** beside the read register (lit
  when they match). **Answer: address 110.** It completes when the read
  register equals the byte Light Jars holds and that byte is 01000101
  (only row 110 holds it: tested; if Light Jars came to hold it after the
  dial was set, it completes then, by itself). Solved, its top mirror
  turns and sends the branch to Instructions' receiver. A gauge reads
  the address. Codex: *"You just read memory by address: the number
  says where, the byte is what."*
- **Saving** (version 7): each machine's state is kept (The Cipher's key,
  Ring Lock V's letter, The Clock's count, what Light Jars hold, the
  address). An older save starts a fresh game.
- **Run 12 fixes**: bigger hit boxes (One Crystal's feed mirrors 12 cm,
  were 9; the Full Adder's carry crystals 24 × 34 × 22 cm, were 16 × 28
  × 16, and its carry mirrors 30 × 30 × 20 cm, were 20 × 22 × 14; the
  Vault's lectern levers 14.5 × 50 × 36 cm, were 12 × 42 × 30; the
  typewriter's keys 12 × 10 × 12 cm, were 9.7 × 6 × 9, the keys now
  12.5 cm apart in rows 12 cm apart, the typewriter as wide as them). The
  **Half Adder now starts SUM AND, CARRY OR**: no socket starts right.

### Lessons 28 to 32 in detail (Run 14: the end of Act 5)

All five are **Act 5's organ and engine hall** (section 2b), built like
Runs 10 to 13's: on its sand pad facing the way you come in, every piece
on the sand (tested within 2 cm), turning solid out of its real hologram
shape, a close view (E or a click; a note says what to click; Esc, E or a
step backs out), an invisible hit box at least 12 cm across on every
clickable part (15 cm on every wheel and line number), no words, ONE draw
each (the pieces shader), organ pipes, bellows that breathe, a flywheel
and its piston, a live gauge, turning gears, a steam valve and two
lanterns each. Each completes by itself when right (wrong just doesn't
work); its beats are the Gate's heartbeat (0.75 s). Each solve: a chime,
its Codex entry, saved progress; its top mirror turns (or Choices'
shutter lifts) and the branch reaches on live to the next receiver.
Rules: `src/levels/program.js` (the engine), `instructions.js`,
`loops.js`, `choices.js`, `brokenProgram.js`, `ringLock.js` (E); the
look: `programFx.js`; places: `src/levels/act5Layout.js`; shapes and
kits: `src/world/act5Parts.js`, `act5Kits.js`; tests:
`test/run14.test.js`.

**The program engine** (shared by lessons 28 to 31):
- **A 4 by 4 pixel board of lamps**, cells 0 to F in reading order (top
  left 0, top right 3, bottom right F), each with its hex digit carved
  faint, leaning back on an iron stand in a brass frame. **A little brass
  pixel bot** rides on it (its eye glows). **Register A** (4 lamps under
  the board, an A carved by them) is the bot's cell: the bot always
  stands on cell A. It starts in **a dock** (a brass shelf off the
  board's bottom left) with A = 0, the program pointer on line 0.
- **A program is a punched brass roll** of lines (an organ roll: paper
  between brass rollers, brass cheeks with filigree). Each line: **a
  pointer lamp** (lit while it runs), **its line number carved** (a hex
  digit), **an opcode wheel and a number wheel** (16 sided brass drums, a
  hex digit carved on each face; a punched wheel carries a brass pin and
  is not clickable; a click turns a wheel one face on, round again after
  the last; Run 15: a right click or a Shift click turns it one face back;
  **Run 16: the drums stand on upright axles and turn sideways**, 10 cm
  in radius, so each digit runs along the axle **4.8 cm tall** (was 3 cm
  on 8.5 cm drums turning on a level axle); the line's parts sit wider
  apart for them; every hit box stays 15 cm) and **8 lamps showing the line's byte**. Under the last line
  **the carved end stop**: a brass bar and the line count.
- **Opcodes** (the line's high hex digit): **1n LOAD** (A = n), **2n
  ADD** (A = A + n, wrapping in 4 bits: 1 is a step right, 4 down, F
  left, C up), **3n JUMP** (go to line n), **4n jump if zero** (go to
  line n if A is 0, else the next line). A jump's number wheel offers 0 to
  the line count (the end stop: jumping there ends the run).
- **One line runs a beat**; the pointer lamp shows it. After each LOAD or
  ADD the bot slides to cell A and that cell lights (**the trail**). The
  run **ends** when the pointer passes the last line: the bot rests and
  glows; after 4 beats the board clears and it runs again. **Any wheel
  change clears the board and the run starts again on the next beat.** A
  run that never ends keeps going.
- **Hornets** (Choices): brass clockwork hornets (Honeycomb's) on some
  cells; a run that lands the bot on one stops: it buzzes, the machine
  flushes red, and it reruns after 2 beats.
- **It completes by the Gate's clock, wherever you are**: a right program
  shows complete the beat its run gets there (Instructions, Choices and
  The Broken Program: the beat it ends; Loops: the beat the bot comes
  round to step 1 again), counted from the beat it was set.

- **28, Instructions** (sector 28, Ring 4 slice 4, hex opcodes; a
  receiver). **A demo plinth** runs a fixed program on a small board
  forever: **10 21 24 31** (LOAD 0, ADD 1, ADD 4, JUMP 1: the bot
  staircases, the pointer shows each line, the last 4 cells it passed
  stay lit). **The main roll has 6 lines**, their opcodes punched: LOAD,
  ADD, ADD, JUMP, ADD, ADD; **line 4's number is punched too: 8** (a
  trap). The player sets the other five numbers. **The target board**
  (a carved stone slab on a plinth) carves the path as step digits: 1 on
  cell 9, 2 on 8, 3 on 4, 4 on 5. It completes when the run's moves are
  exactly 9, 8, 4, 5 and it ends. **Answer: LOAD 9, ADD F, ADD C, JUMP 5,
  (ADD 8), ADD 1** (only that of all 16 × 16 × 16 × 7 × 16 settings:
  tested; JUMP 4 runs the trap and the bot ends on D). Codex: *"You just
  ran a program: each line is one byte, a hex opcode and the number it
  works on."*
- **29, Loops** (sector 30, Ring 4 slice 6, a program that counts; a
  mirror). **A roll of only 4 lines**, the opcodes punched LOAD, ADD,
  ADD, JUMP. **The target board carves an 8 step cycle** (step digits 1
  to 8, and a carved arrow from 8 back to 1): **0, 5, 4, 9, 8, D, C, 1**,
  then 0 again. It completes when the run never ends and its first 32
  moves are that cycle four times. **Answer: LOAD 0, ADD 5, ADD F, JUMP
  1** (unique of 16 × 16 × 16 × 5: tested). Its top mirror sits in **a
  ring of 8 small mirrors**; once solved **a bead of light runs round
  it**. Codex: *"You just wrote a loop: a few lines run again and again,
  so a short program can count on forever."*
- **30, Choices** (sector 31, Ring 4 slice 7, jump if zero through the
  hornet maze; a blocker). **A demo plinth** runs **13 2F 44 31**
  forever: the bot counts down 3, 2, 1, 0 and the jump if zero line lets
  it out (it rests on cell 0, glowing, then reruns). **The main roll has 5
  lines**: line 0 punched **LOAD F**; then ADD, ADD, jump if zero, JUMP,
  the player setting their numbers. **The ADD wheels are step wheels with
  only 4 faces: 1, 4, C, F** (a carved arrow under each: right, down, up,
  left). **The nest** (a ring of woven wood) is cell 0; **hornets** sit
  on cells 2, 3, 4, 8, 9, D and E. It completes when a run ends with the
  bot on 0 and no sting. **Answer: ADD C, ADD F, jump if zero to 5 (the
  end stop), JUMP 1** (the path F, B, A, 6, 5, 1, 0; unique of 4 × 4 × 6
  × 6: tested). **A great iron shutter** (riveted, its glass eye red)
  stands in the branch in front of the fixed mirror, in a riveted iron
  frame whose posts reach over the branch; solved, it lifts 1.2 m.
  **Pays 1 gem (5).** Codex: *"You just made a choice: jump if zero lets
  a program stop when it gets there."*
- **31, The Broken Program** (sector 8, Ring 1 slice 8, find and fix the
  bug; a receiver; it stands 10° round Ring 1 toward slice 7, its pad
  with it: section 6). **A roll of 10 lines, every wheel clickable**
  (opcodes 1 to 4; numbers 0 to F, a jump's 0 to A, the end stop). **A
  target board carves an E**: cells 0, 1, 2, 4, 8, 9, C, D, E. The
  program that draws it is **12 2F 44 31 24 24 21 23 21 21**; the roll
  starts with **one bug: line 2 reads 34 (JUMP 4) instead of 44**, so the
  bot draws a slid, broken E (cells 1, 2, 5, 9, A, D, E, F). **Only one
  line can be open at a time**: a click on a line's number (a brass
  button) opens its wheels (their pins come out, a ring of light round
  the number); opening another line, or clicking the open one's number
  again, puts the last one back as it was punched. It completes when the
  run ends and its trail is exactly the E. **Answer: open line 2 and turn
  its opcode wheel on once (3 to 4).** Of every single line edit (10
  lines, every opcode and number), only line 2 back to 44 completes
  (tested). **Pays 1 gem (6).** Codex: *"You just fixed a bug: one wrong
  bit can break a whole program, so you read it line by line."*
- **32, Ring Lock E** (sector 32, Ring 4 slice 8): like Ring Locks L, O
  and V, in Act 5's ice blue, 4 m south west of its sector's middle. When
  its sector opens, **Ring 4's byte 01000101 fades in on the Gate column
  as its own 8 bands** (94 to 106 m, the bands plan). Set it to **E** (4
  clicks on from A, or 22 back): a deep tone, its bolts slide back, **1
  gem (7 by now)**, and its mirror sends the branch into **the Gate's
  receiver** (section 6). Codex: *"You just read E off the machine:
  01000101."*
- **Saving** (version 8): each machine's state is kept (each roll's open
  wheels, The Broken Program's open line and its byte, Ring Lock E's
  letter). An older save starts a fresh game.
- **Run 13 fix**: **a Light Jars write lands on the beat after the pull
  wherever the player is**: the jars take the byte the rail showed on the
  beat after the pull's own beat (however late it is landed), and the
  kit lands it from the Gate's clock every frame, drawn or not (tested).

## 6b. The sector gates (Run 20; changed in Runs 21, 22, 23, 24 and 25)

**(Run 25) THE WALLS OF LIGHT, FROM THE START** (where this and the text below disagree, this wins; Run 24's "no
walls" text below is history):
- **They stand from the start** (a fresh game, every state of the game) round all 7 gated sectors (Honeycomb,
  First Words, The Abacus, Doors, One Crystal, Light Jars, Loops), on every seam of the sector (both slice lines
  and both ring edges; none along the disc's edge), until that sector's gate machine is solved
  (`levels/gates/fences.js` fenceUp is always true; `levels/gates/walls.js` the plan; `world/wallParts.js` the
  draws; `world/Fences.jsx`). A seam two gated sectors share (One Crystal's inner arc is Loops' outer arc) is one
  piece with two owners: drawn once, lit while either is shut.
- **Their look** (`config.fences.wall`): one thin continuous sheet of light 1.8 m tall (`fences.top`), in the act's
  lamp color, translucent: brightest at its foot and along a thin line at its top edge, faint in between (you see
  through it), slow streaks of light flowing up through it, a soft ripple running along it, a glowing line on the
  sand at its foot, the small flush brass studs. Never a slab: up close its body and streaks dim. ONE additive
  draw for every wall (one tiny shader, no textures), each wall culled whole past 170 m; under a beam leg it stays
  0.3 m under the beam (the held loop at 1.92 m, the branch at 2.9 m).
- **No way through**: you can't walk, jog, run or fly (at any height) through one (the walker's wedge keep out,
  `engine/fly.js` pushWedge); a map jump into a walled sector lands you outside, in front of its gate spot; a map
  flight's arc never passes through a shut wall (the short way round, else the long way, else it lands just short
  of the first wall in its way); "next step" stands you outside every shut wall. The rabbit, the jester and the
  spider never cross one (each has its own copy of the wedge rules).
- **The gate machine** stands just outside the wall where the branch comes in (where it stood in Runs 22 to 24).
  Solved: its chime, then the whole wall drains into the sand in a ripple running both ways from the gate machine
  (4 s), its studs sink, its keep out ends, and it is gone for good (saved).
- **The pinch points stay closed**: because the walls stand from the start, Doors' and Light Jars' corners, The
  Abacus' and One Crystal's corners, and One Crystal's and Loops' shared edge are closed: you go round.
- **Run 24's veil is removed** (`progress.js` gateShut, the grey hologram, the gate's wake surge, `wake.js`): a gated
  lesson's hologram is a normal one; the wall is what keeps you out.
- **Hints**: inside a walled sector you can't be; outside its wall by its gate machine the rabbit gives the gate
  machine's own hints; the "this way" hint for a gate step points at the gate machine ("a brass gate machine by
  the amber wall round the honeycomb", ...).
- **Tested**: no gap anywhere (walking, jogging and flying straight and at a slant at every 3 m of every wall and
  at every corner, and diagonally through every meeting point); every one of the 47 steps reachable on foot from
  the start at every state the walkthrough passes through (a grid path search); the beam traces unchanged, the held
  loop home and locked; an opened wall leaves no keep out; play the whole game at 1x to won through the walls.


**(Run 24) No walls: the gate machines unlock their lessons** (where this
and the text below disagree, this wins):
- **Nothing keeps you out of a gated sector.** Run 22's walls of light (and
  Run 20 and 21's fences before them) are gone: no light, no studs, no
  draining, no keep out, no map lines (`levels/gates/walls.js`,
  `world/wallParts.js` and `tools/wall-cost.mjs` deleted). You walk, jump and
  fly anywhere at any time. The sand keeps its normal seams.
- **The 7 gate machines stay exactly as built** (Honeycomb, First Words, The
  Abacus, Doors, One Crystal, Light Jars, Loops: the same look, parts,
  answers, hints, Codex entries and cheats), standing where they stood, just
  outside the sector's seam where the branch comes in (their plan,
  `levels/gates/fences.js`, is worked out exactly as before: the seam's
  line, the gate spot on it clear of every beam, the machine beside it).
- **The rule**: when the branch reaches a gated sector the sector opens (its
  state, its hologram rising) and its gate machine is there, but **its
  lesson stays a veiled hologram** (faint and cold grey: `hologram.veiled`,
  `veiledColor`; it looks locked, walking in does nothing, so its machine
  can't turn solid or be used: `progress.js` gateShut, makeSolid) **until
  its gate machine is solved**. Solved: its chime, then **a soft surge of
  light in the act's lamp color runs along the sand from the gate machine to
  the lesson's hologram** (`fences.surge`, 2 s; Act 1's surge ribbon and
  program, one ribbon a gate built at load: `world/Fences.jsx`,
  `levels/gates/wake.js`), a soft chime as it lands, and the hologram wakes
  to its full glow and works as every other (walk in, it turns solid). A
  gate already open when the game loads sends none. The branch's path and
  every receiver are unchanged.
- **The rabbit's gate hints stay** (at the gate machine); inside a gated
  sector whose gate is not solved the rabbit points you to the gate machine
  ("This one sleeps until its gate machine, just outside where the beam
  comes in, wakes it. Head …"); the "this way" hint for a gate step points
  at the gate machine ("a small brass gate machine by the … sleeping
  hologram").
- **"Solve this sector"** inside a gated sector solves its gate first, then
  its lesson on the next press. "Next step" and "play the whole game" do
  the gate step just before its lesson (steps 7, 10, 13, 22, 26, 33, 37);
  play the whole game follows the surge to the lesson's hologram.

(Run 23's little jesters at their own hangouts, collected into a parade,
were **removed in Run 24** with every trace of them: their figures, the
hangouts, the parade, their idles, hints, steps and save field.)

(Run 22's **walls of light** (a curtain of thin rays on a shut sector's
seams, brass studs, draining into the sand once solved, the wedge keep out,
the dwarf parade) were **removed in Run 24**. What stays from Run 22: the
gate spot on the seam where the branch comes in (`fences.gate`, a 2.2 m
stretch of seam clear of every beam), the gate machine just outside it.)

**(Run 21) What changed** (where this and the Run 20 text below disagree, this wins):
- **7 gates**, not 8 (a prism splits light into 7 colors; there are 7 SI
  base units; 7 gems): **Honeycomb, First Words, The Abacus, Doors, One
  Crystal, Light Jars, Loops**. The Vault's gate (The Divider) is gone
  entirely: its fence, machine, jester, rules, Codex entry, hints,
  walkthrough step and map line. The Wing Stone is free.
- The plan's line runs round the gated sector's whole wedge (its slice
  lines and ring edges; Ring 1's none along the disc's wall); the props and
  the installations are still kept off it when they are placed (so they
  stand where they stood), and the gate spot on it stays clear of every
  held loop, branch and finale leg (`fences.legClear`). (Run 21's fences
  round it, their posts, strands, arches, doors, keep outs and the little
  jesters sitting by them were removed in Runs 22 and 24.)
- **Save version 12**: a version 11 save drops The Vault's gate (its fence
  and its Codex line) and keeps the rest; a version 10 save carries over
  as in Run 20.
- **The walkthrough has 47 steps**: the gates are steps 7, 10, 13, 22, 26,
  33 and 37. The Codex has 7 gate entries (the cheat sheet's Ohm's law
  table stays); 7 gates' hints.

**(Run 20)** 
**Eight sectors were fenced** (Run 21: seven, The Vault's removed), two an act from Act 2: **Honeycomb** (sector 2)
and **First Words** (4) in Act 2, **The Abacus** (13) and **The Vault** (11)
in Act 3, **Doors** (19) and **One Crystal** (22) in Act 4, **Light Jars**
(26) and **Loops** (30) in Act 5 (`config.fences.keys`; plain JS in
`src/levels/gates/`). None had to move: every fence and gate machine is 22
m or more from the nearest held loop leg (Loops' 22.5 m, Light Jars' 24.2
m; the rule asks 3 m), the branch flies over every one, and no receiver,
mirror or relay is near a post (tested).

- (Run 20's fence rings round the pads, their keep out circles and the
  dwarf gatekeepers were removed: the fences in Runs 21 and 22, the keep
  outs and the little jesters in Run 24. Their velvets' uniforms `uVelvetA`
  and `uVelvetB` stay on the big jester's material.)
- **The gate machines** (one each, ONE draw, the act's look, a close view,
  hit boxes at least 14 cm, no words, complete by themselves with a chime,
  a Codex entry): a carved stone base, an upright dark iron board in a
  brass frame, and on it a circuit of brass cells, glass bulbs, copper
  coils, knife switches, plug links, number drums, glass diodes and needle
  meters; **current shows as light running along the copper wires** (a
  new part, PART.current; a shorted wire glows hot orange) and copper is
  its own part too (PART.copper). Whole numbers only; exactly one answer
  each (brute forced in Node); no setting starts right:
  | Gate | Name | Teaches | The machine | Answer |
  | --- | --- | --- | --- | --- |
  | Honeycomb | The Closed Loop | a closed circuit (and a short) | a 6 V battery, a lamp, 4 knife switches: 3 in the loop, 1 straight across the lamp | close the 3 in the loop, leave the one across the lamp open (closing it shorts the lamp: dark, the wire hot) |
  | First Words | Two Lamps | series and parallel | a battery, two lamps, 3 plug links (end to end; each lamp's own path); a carved picture of two bright lamps; it starts in series (both dim) | parallel: the end to end plug out, the other two in |
  | The Abacus | The Coil Bank | Ohm's law, V = I × R | 12 V (12 studs), coils of 1, 2, 4 and 8 ohms (that many turns), each switched into series by a lever, an ammeter carved 2 A | the 4 and the 2: 12 ÷ 6 = 2 A (binary weights again) |
  | Doors | The One Way Glass | a diode | a battery, 3 flippable glass diodes (an arrow of light inside each), 2 lamps; a carved picture: the left lamp dark, the right lit | flip only the diode feeding the left lamp |
  | One Crystal | The Lifting Coil | an electromagnet: pull = turns × current | levers of 8, 4, 2 and 1 turns, 1 or 2 cells, a latch carved 22 with a red limit 23 (a stronger pull jams it) | 11 turns (8, 2, 1) and 2 cells |
  | Light Jars | The Little Lever | a transistor as a switch | a tiny base lever and small lamp, a big battery, a main switch, the big lamp's plug (the collector or, a decoy, the base: the fuse burns and the plug clacks back); a carved picture of both lamps lit | the base lever on, the plug in the collector, the main switch on |
  | Loops | The Charging Jar | a capacitor's charge time (R × C) | a resistor drum and a capacitor drum (1 to 8), a jar that fills and dumps every R × C beats, a beat lamp fed from the Gate every 9 beats | 3 and 3: it completes when the jar blinks with the beat lamp |
- **The Codex**: each gate an entry on its act's page just after its
  lesson's ("???", "a sector gate", until solved), with its real name and a
  small ink circuit drawing (`levels/gates/figures.js`). **The cheat
  sheet** gets one table once any gate is solved: Ohm's law (V = I × R) and
  the series and parallel rules in plain words; it stays one page (Run
  20: 86 lines a column at 7.8 pt, a block's gap 0.25 of a line: the
  spacing trimmed, nothing cut).
- **Hints**: the rabbit knows every gate. At its gate machine (its gate
  shut) his hints are about it (a nudge, then stronger, never its numbers,
  settings or orientations); elsewhere he points the way to the next step,
  gates included (`progress/hints.js` GATE_HINTS; TEST_GUIDE.md section 7b).
- **The walkthrough** ("next step"): (Run 24) 47 steps; each gate is a step
  just before its sector's lesson: it stands you in front of the gate
  machine facing it and solves it (its surge wakes the lesson); the next
  click does the lesson.
- (The maps' fence rings were removed with the walls in Run 24.)
- **The save** (version 11): each gate's `{ open, set }`. A version 10
  save loads with every gate of an already solved sector open (its Codex
  line with it); the gates of unsolved sectors start shut. Older saves
  start fresh as before. Solving a fenced sector (the dev panel's skips,
  "solve this sector") opens its gate too.

## 6c. The spider robot (Run 22; changed in Runs 23, 24 and 26)

**(Run 24) A harmless creature that spies on you**, like the jester (its
behavior: section 2d). **Removed in Run 24**: its laser and the emitter's
beam and dot, the lock, the red edge glow and its tone, the zap, your 3
lives and their bulbs (`codex/Lives.jsx`), the catch and reappearing, the
detection table, the hunting and its grid path (`world/gridPath.js`), the
tame state, the riding, its map markers, the dev panel's "spider to me",
the rabbit's life lost hint, ?perf's lock and catches. Nothing about it is
saved. What stays: its look, its gait, its soft servo whir near you, the
dev panel's "spider off / spider on" and a short ?perf line (its mode:
creeping, watching, scuttling, fleeing, still, paused, hidden or off; how
far from you). It pauses only while the big map or the Codex is open.

**Its look** (Run 22), a sharp contrast with the steampunk: a modern,
futuristic **spider robot** (`world/spider.js` its walker, gait and pose;
`spiderParts.js` its shape; `Spider.jsx`), about 1.2 m tall and
2.4 m across. Dark **gunmetal armored plates** with fine panel lines and
worn bright edges (two new parts of the machine family: `PART.gunmetal`,
`PART.lens`; no brass), a flattened hull with a raised spine of plates and a
rear pod with vents, **8 jointed legs** (a hip drum, an armored upper leg
with a hydraulic piston, a knee drum, a lower leg tapering to a hard foot),
**a head cluster of camera lenses** (one big, five small, a cold blue glint
in each: `uEye`, a little brighter while it watches you; Run 24: no laser
emitter). ONE SkinnedMesh (27 bones built in code: a root, its body, its
head, each leg's three; the machine family's skinned look, drawn under the
sand at the warm up). **Its gait**: two alternating sets of four legs (left 1, right 2,
left 3, right 4, and the others), each standing foot planted where it
landed, each swinging foot lifted in an arc to a quarter stride ahead of
its rest; the phase goes round with the ground it covers and its turning;
standing still, a foot far from its rest steps back; the body bobs a little
with each step. Each leg reaches its foot by two bone IK (the knee up). A
soft servo whir at its steps near you.

**Its behavior** (Run 24): it spies on you (section 2d): 25 to 50 m off,
peeking from beside or behind cover, its head and lenses tracking you,
still in the middle of your view, scuttling off as you near 18 m (you never
get within 15 m), never in a beam's way, the Gate's area (42.5 m,
`spider.gateKeep`) or a view north. At a fresh game it starts far off and
pops in near you, out of view. (Runs 22 and 23's hunting, its strength by
the little jesters collected, powering down or turning tame, and your 3
lives were removed in Run 24; save version 15 drops their fields.)

**(Run 26) Findable** (where this and the text above disagree, this wins;
`config.spider.spy`, `spider.lensGlow`). It keeps **15 to 30 m** from you
(its spots 17 to 27 m off), **flees at 12 m** and you never get within
**10 m** (with no spot that fits it runs straight away from you, so it is
never shoved along while still in your view). It **lurks by the walls of
light** (spots just outside a shut wall), the machines and the hills, and
often **beyond the big jester** as you see him (on the far side of him,
within 15° of the line from you through him), watching you both: its head
glances at him now and then when he is within 22 m of it. **With you in the
Gate's area it waits at the area's edge** (2 to 8 m past its 42.5 m keep from
the Gate's middle), where you can see it from the Gate, and pops in there; the
Gate spot's view north is a keep out of its own, out to 56 m. **Its lenses
glow a soft cold blue** in front of its head, a small soft sprite on the
laser hit glow's program (nothing new to build, no light slot), seeing the
fog thinner so 81% of it shows at 40 m, brighter while it watches you; **its
plates catch a faint cold rim light** (PART.gunmetal's edges). Still
harmless, still in the middle of your view, never in a beam's way, a view
north or a wall. (Measured over a 15 minute walk with every wall shut: never
nearer than 10 m, 15 to 30 m about 60% of the time while you walk about,
always at the Gate area's edge while you stand at the Gate.)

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
  - **Blockers** (pillars, rocks, posts) stop it if they are tall enough
    there. **The Gate column lets it pass.**
  - **Targets** (receivers) report a hit. **The Switchboard itself is a
    target.**
  - **The loop**: while the beam returns into the Switchboard a hold timer
    runs; held 9 s it reports "locked". Breaking the beam resets it.
- **Two lasers** (Run 10): the Act 1 loop and the branch (section 6).
  Each is traced on its own (no garbage); the renderer draws both in the
  same one mesh (a fixed 8 pieces each), the sand's red glow and the
  machines' red light read both (a fixed 16 pieces), and each has its own
  red spot, hot glow and sparks where it ends (the particle pool's slots
  0 and 1). The branch grows from where it was to its new end.
  **Run 11**: the branch runs 13 legs (prism to Doors), so the laser mesh
  has 8 strips for the loop and 16 for the branch (`branch.maxLegs`); the
  light uniforms keep their fixed 8 slots a laser, and the branch fills
  its 8 with only the legs within 85 m of you (`branch.lightRange`),
  chosen again whenever you have walked 6 m (a leg further off is fogged
  out anyway). The shaders never change. **Run 12**: the branch runs 19
  legs (prism to The Cipher's receiver), so `branch.maxLegs` is 24 (the
  laser mesh, built once at the start); the light uniforms keep their
  fixed 8 nearest legs. No shader changed. **Run 13**: the branch runs
  25 legs (prism to Instructions' receiver, with The Cipher's fixed relay
  mirror: a mirror in the beam engine that never turns), so
  `branch.maxLegs` is 28. No shader changed. **Run 14**: the branch runs
  31 legs (prism to the Gate's receiver, with both relays), so
  `branch.maxLegs` is 36. No laser shader changed.
- **Drawn** (`src/world/Laser.jsx`, Run 9) as a few straight pieces (one
  per bounce), one mesh, one shared material: **a thick glowing red beam
  you can see across the whole disc**: a bright core about 4 cm wide with
  a soft red glow round it (about 40 cm), never thinner than a few pixels
  (the core 3, the glow 16), seeing very little of the fog, so it shows
  from anywhere along its length and from the Gate.
- **Its light**: red light falls on the sand under it (a soft glow by
  distance to each piece) and on the machines it passes (the Pulley's
  posts at its height). Where it hits anything: a red spot, a small hot
  glow, and sparks (a burst from the particle pool). The Pulley's backstop
  is brass and iron, scorched where the beam burns it.
- **Gems**: **7 gems lift the pulley** at the finale. Gems come from the
  loop locking (Act 1 pays one), the Ring Locks (Ring Lock L pays one,
  Run 10; Ring Lock O one, Run 11: 3 by then). Run 13: Ring Lock V pays
  the 4th. Run 14: Choices the 5th, The Broken Program the 6th and Ring
  Lock E the 7th, so the main path pays all 7. (Run 16: no hints and no
  Master layers at launch. Run 19: the rabbit's hints, free, never the
  answer: section 2d; Master layers after launch.)

## 8. Bonus puzzles (not on the main path)

- **Bells**: high note = 1, low note = 0.
- **Clockwork Turtle**: a binary clock.
- **Tarot**
- **Constellation**
- **Shattered Painting**: a slide puzzle of the artist's own art.
- **Mirror Maker**: teaches light bouncing.

### Power ups (optional side unlocks; built in Run 16)

- **Walking stays the base.** From the start, **Shift is a light jog**
  (`player.jogSpeed`).
- **Run: the Run Stone** (`src/levels/runStone.js`; its place
  `src/levels/powerLayout.js`, its shapes `src/world/powerParts.js`, its
  kit `src/world/powerKits.js`): a carved stone slab at **the front right
  edge of First Words' pad** (sector 4: the room kept since Run 10),
  facing the way First Words does, shown once its sector opens. A brass
  punched strip carries **the ASCII bytes of TURN as holes** (8 holes
  across, the high bit on top, a hole = 1, like First Words' tape), then
  **3 carved dots**. A **round brass plate** lies on the sand in front,
  carved with a turning arrow, its rim lit while you stand on it, with
  **3 lamps** that light one a whole turn. **Stand on the plate (within
  0.9 m of its middle) and turn round 3 full times the same way within 20
  s**: the strip's holes glow, a chime, and **Run** unlocks: **Shift
  runs** (`player.runSpeed`, 9 m/s). Turning back more than 0.45 rad,
  stepping off, flying or taking longer starts the count again. Tested:
  3 turns either way passes; 2.9 turns, mixed directions, stepping off,
  off the plate or too slow fail.
- **Fly: the Wing Stone** (`src/levels/wingStone.js`, the same files): a
  carved slab at **the left edge of The Vault's pad** (sector 11: the
  room kept since Run 11, clear of the door's swing: tested), carved **x
  + 0011 = 1010**, then x = and **a row of 4 small stones** (click to
  light: lit = 1, the left the high bit). Light **0111** (the only x of
  16 that fits, as whole numbers: tested): **wings of light unfold** from
  the slab (10 feathers, pieces of its one draw), a chime, and **Fly**
  unlocks: **Space jumps; held, you rise** (`player.fly.lift`) **to a
  ceiling of 14 m** over the sand (never past the dome less
  `shot.domeClear`) **and hover, gliding** (`glideSpeed`; Shift: run);
  let go and you settle back to the sand (a tap is a small hop). You
  never pass through the column, a machine or the wall at any height (the
  walker, `src/engine/fly.js`: tested). **With Fly, a click on an
  unlocked sector on the M map flies you there** in a smooth arc (by
  angle and radius round the Gate, so it never comes nearer the middle
  than its ends; 12 to 42 m up; landing on a free spot by the sector's
  machine: tested); locked sectors do nothing.
- Both are **optional**: never on the main path, never needed to finish.
  Saved (version 10). Each has a Codex entry (on Act 2's page and Act
  3's). Dev mode: "unlock power ups"; "solve this sector" within 6 m of a
  stone does that stone.

## 9. Extras

- **The Workbench** (built in Run 16) at the Gate: a free play table
  with every tool unlocked so far (section 9c).
- **Ring save points**; replay rings for missed gems.
- **Saves live in the browser** (from M3): sector states, which sectors have
  turned solid, which layers are done, gems and codex entries, saved to
  localStorage under one versioned key (`binarydroolgame.save`, (Run 20)
  version 11: each sector gate open or not and its machine as left; a
  version 10 save is carried over with the gates of its solved sectors
  open, section 6b; version 10 since Run 16: Run and Fly unlocked, the Wing Stone's stones, the
  Workbench's tools as left; version 9 was Run 15's finale: the gems set
  in the cradle, the processor's wheels, won, the final shot played),
  read and written inside try/catch, loaded on start. A broken, old or odd
  save (or storage switched off) falls back to a fresh game. Later maybe a
  hex save code.

## 9b. The Codex and the cheat sheet (Run 16)

- **One data table** (`src/progress/codex.js`): **33 entries, one per
  sector** (the 32 lessons and the Gate), each tied to its sector: its
  name, its real name (e.g. "a half adder"), the Codex line its solve
  writes (its id in the save's codex list) and, where it helps, a small
  drawing of its rule (rows of bytes as lamps, or a small table: a truth
  table, the 8 4 2 1 weights, the opcodes, a ring's byte). Four extras:
  the Switchboard's second byte, the held loop, the Run Stone and the
  Wing Stone. Tested: 33 entries, each its own sector, each id the one
  its solve writes, every one earned by the end.
- **The Codex** (`src/codex/Codex.jsx`, an HTML overlay: nothing in the
  3D world costs anything while it is closed): **C** opens it, or the
  "the Codex (C)" button on the M map; the mouse is freed and walking
  stops (`live.codexOpen`); **C or Esc closes it** (a click outside it
  closes it and looks around). A brass bound book: old paper, brass
  corners, **Caveat only for its title**, a clear serif for the text.
  **Pages by act** (Act 1 to 5, the Gate: tabs, ‹ › or the arrow keys):
  each solved lesson's name, real name, line and drawing; an unsolved
  one shows **"???"** in its place. At its foot: the page count, the
  entries earned and the gems.
- **"Make a cheat sheet"** (`src/codex/CheatSheet.jsx`, its content
  `src/progress/cheatSheet.js`): a print ready **one page** sheet (190 ×
  255 mm: it fits A4 and US Letter with 10 mm margins) in **three
  columns**: every entry earned, by act, then the reference tables
  earned: **bits and place values** (the Pulley), **hex 0 to F**
  (Honeycomb), **the ASCII capitals** (First Words), **the six gate
  tables** and NOT (each once its lesson is solved: AND and OR at Doors,
  XOR at Poppy Field, NAND at One Crystal, NOR and XNOR at Truth Stones),
  **two's complement** (The Dark Ring), **the opcodes 1 to 5**
  (Instructions, Choices, the Gate solved) and **the rings in binary**
  (each ring's row once its bands have shown on the Gate). "Print or
  save as PDF" opens the browser's print dialog (only the sheet prints).
  **Its page budget** (`config.cheatSheet`: 74 lines a column at 7 pt,
  wrapping at 40 characters) is tested in Node with everything earned.

## 9c. The Workbench (Run 16)

- **Where**: at the Gate, **on the landing spot's left as you face
  north** (232° round, 10.4 m from the middle: about 9 m west south west
  of the landing spot), facing it, **off its view north**, clear of the
  jar, the processor, the furniture, the crystals and every beam leg
  (tested; the Gate's furniture and crystals keep off it: `gateKeep`).
  **Present from the start.** Rules `src/levels/workbench.js`, place
  `src/levels/powerLayout.js`, shapes `src/world/workbenchParts.js`, kit
  `src/world/powerKits.js`; **one draw** (the pieces shader), a close view.
- A long brass and stone table with **three tools' upright stone panels**
  on it and **the program roll** standing on its own legs behind its
  right end (its little **pixel board** on a stand beside it, its flash
  lamps on the table). **Each tool appears once its lesson is solved;
  until then a covered brass plate** (its levers gone).
- **The byte register** (the Switchboard): 8 levers; their byte as 8
  lamps (binary) and **hex** (two carved digits); **its capital letter**
  (First Words; blank if none) and **signed** (The Dark Ring: −128 to 127).
- **The gate bench** (Doors: AND, OR, NOT on A; One Crystal: NAND; Truth
  Stones: XOR, NOR, XNOR): A and B levers with lamps, **a crystal socket**
  a click turns to the next gate it knows (a right click back), its
  **truth table as 4 lit squares** (A B = 00, 01, 10, 11) and the output
  lamp.
- **The 4 bit adder** (The Abacus): two rows of 4 levers and **the sum
  with its carry** (5 lamps).
- **The program roll** (Instructions: LOAD, ADD, JUMP; Choices: jump if
  zero; the Gate solved: **5 FLASH**): **8 lines**, each an opcode wheel
  and a number wheel, run a line a beat (the program engine) on its own
  board; **FLASH lights a small row of 8 lamps** with the byte at memory
  address A (the Gate's memory wall).
- Saved (version 10): the levers, the crystal, the rows and the roll as
  left. Tested: every byte's readouts, every gate, every 4 bit sum,
  FLASH, the tools appearing lesson by lesson, its place.

## 9d. Run 16's polish

- **The prism** moved farther from the Switchboard along the loop's C to
  Switchboard leg (7.5 m, was 5): section 6.
- **Carved letters and digits everywhere** (the shared engraving code,
  `world/act2Parts.js` carveText and stroke; the Pulley's digits use it
  too): every stroke is **a rounded stadium with a slight bevel** (smooth
  normals; 16 vertices, a box was 24), and every glyph's corners are cut
  by a small chamfer (`config.carving`), so no glyph reads boxy.
- **The Gate column** is 124 m tall and **holds its look to 108 m**
  (fading out by 122 m; it faded from 16 to 45 m), so **Ring 2's, 3's and
  4's bands sit on it** (the E bands end at 106 m). The final shot rises
  straight up to 126 m before it glides in (`shot.clearColumn`).
- **Small text**: **every plaque's digits at least 9 cm** (Take Away's
  two rows, The Vault's equations, the Full Adder's sums, the Half
  Adder's table, the target boards' step digits in 12 cm cells: tested);
  **the program wheels' digits 4.8 cm** (upright drums: lessons 28 to 32
  in section 6); every wheel's hit box 15 cm.
- **A branch that lands behind you** (`src/levels/landing.js`): when it
  lands on a new sector's receiver, **that receiver's rim pulses gold
  until you look at it once** (within 14° of the middle of your view, 160
  m), and **a faint gold glow runs along the sand under the branch's
  last leg for 6 s** (a band running toward the receiver; the sand's
  shader, by uniforms), so you know to look up and behind.
- **Hints (Run 19)**: the white rabbit's card (section 2d), free and never
  the answer; every gem still comes from the main path. Master layers are
  after launch (section 5).

## 10. The legend map

- A small round **UN style map in the bottom right corner** showing the 33
  sectors (the Gate in the center, ring circles and slice lines), **north
  up**, your dot and a facing arrow.
  - New sectors pulse gold, solved ones stay lit (gold for 1, cool blue for
    0), locked ones are dark.
  - It updates about 15 times a second, not every frame.
  - (Run 17) **A click on it opens the full map** (in dev and in player
    mode); it no longer jumps you anywhere.
- **M** (or that click) opens the full map, large and centered, with the
  gems, the key and a button that opens **the Codex** beside it. While
  it's open the mouse is free and walking stops. M or Esc closes it; one
  click outside it locks the mouse again.
- **(Run 17) The big map**: the full map's disc is one canvas
  (`src/map/bigMap.js`, `BigMap.jsx`), north up, a round window onto the
  disc. It shows:
  - the ring circles and slice lines, each sector's state color (as the
    corner map: new pulses gold) and its name (locked ones read "???";
    solved ones their bit under the name), "The Gate";
  - **every machine's footprint** from the layout files: the outline of
    its pieces on the sand, at its real spot and turn, with a short tick
    on its front side (the way you face it); The Broken Program's, Take
    Away's, the Ring Locks' and The Clock's shifts are in the layouts, so
    on the map too. Brass for the 32 lessons' machines; sea-glass for the
    Gate's own pieces (the processor, the cradle, the Workbench), both
    relay masts, both stones and the prism. The Gate column in the
    middle;
  - **the held loop's legs and the branch's legs as they are live** (the
    branch only as far as it has grown);
  - your dot with its facing arrow.
  - **The mouse wheel zooms** from the whole disc down to **8×**
    (`map.big.zoomMax`), round the point under the mouse. **Dragging
    pans** (the disc never leaves the window). A press that moves more
    than 5 px is a pan, never a click.
  - **Dev (locally)**: a thin crosshair follows the mouse with the world
    x and z under it (to 0.1 m). **A click jumps you to exactly that spot
    of sand, facing north**, pushed to the nearest free spot only if it is
    inside the column, a machine (Run 17: the processor, the cradle and
    the jar's spot count too) or past the wall (`sectors/jump.js`). The
    map stays exact at every zoom (Node tested). With Fly, a **Shift
    click** flies you instead.
  - **Player mode with Fly**: a click on an opened sector flies you there
    (section 8); locked ones do nothing. Without Fly a click does nothing
    (zoom and pan still work).
  - It is redrawn only when something changes: a pan, a zoom or the
    crosshair on the next frame; the progress; your dot, the live beams
    and the pulse about 15 times a second (`map.big.hz`). No 3D cost, no
    garbage in a redraw (Node tested).
  - **Run 18's hook**: `RUN18_LAYERS` in `bigMap.js` (`hills`: the
    sand's hills shaded, under the sectors' colors; `elements`: the four
    element rings, over the colors and under the lines and machines).

## 11. Controls

| Input | Action |
| --- | --- |
| Click | Lock the mouse and look; "click to look around" shows until you do (a click during the fade in is fine) |
| Mouse | Look around (first person) |
| Esc | Free the mouse, close the map, or back out of a close view |
| W A S D or arrow keys | Walk (relative to where you look); a step also backs out of a close view |
| Shift | A light jog (with the Run power up: run, Run 16) |
| Space | (Run 16) with the Fly power up: jump; held, rise to 14 m and glide; let go to settle back |
| C | (Run 16) open or close the Codex (Esc closes it too; the arrow keys turn its pages) |
| E or click | Use what's under the center dot (within 4.5 m of your eyes, Run 20; a ring round the dot shows how near); in a machine's close view a click works the part under the mouse (a lever, a weight), E backs out |
| Right click (or Shift click) | (Run 15) in a program machine's or the processor's close view (Run 16: and the Workbench's): turns a wheel (or its crystal) back a face (a close view never shows the browser's menu) |
| M | Open or close the full map (Run 17: a click on the corner map opens it too; the wheel zooms to 8×, a drag pans; with the Fly power up: click an unlocked sector to fly there; locally a click jumps to that exact spot; its button opens the Codex) |
| F | Show or hide the frame rate meter (on by default when run locally) |
| Run power up | Shift runs (Run 16: the Run Stone) |
| Fly power up | Space: jump, hover and glide; map flights (Run 16: the Wing Stone) |

(Run 22's 3 lives, three brass bulbs by the corner map, were removed in
Run 24: nothing can hurt you.)

### You: first person

- **Your eyes** are 1.7 m up (`player.eyeHeight`); no body is ever drawn
  (Run 8 removed the man and his model; only `tools/build-man.mjs` stays,
  never run by the game). The mouse looks around; the Gate column, the
  machines (the Switchboard, the Pulley, the turntables) and an invisible
  wall at the disc's edge stop you.

## 12. Opening

**(Run 22) The loading animation and the south start** (where this and
the Run 8 text below disagree, this wins):
- **While the world builds** the black shows a small **brass ring of 8 bit
  lamps counting up in binary** (the highest bit at the top, the bits
  clockwise, as the rings' bytes go; the lowest blinks every 2 ticks,
  `start.loader.tick`), a soft pale gold **Gate pulse** breathing in its
  middle, and a few **0s and 1s drifting slowly** round it in the digits'
  own font (Noto Sans Mono). No words. It is HTML and CSS only (no WebGL:
  it costs the build nothing), put into index.html by vite.config.js
  (`src/engine/loader.js`), so it shows from the page's first byte, while
  the 2 MB of code downloads and parses too. It fades out with the black
  and leaves the page.
- **The loads start together** (World.jsx startLoads): the desktop
  picture, the textures and the HDR, the note's font and the digits' font
  used to start one after another (the scene suspended on each in turn).
- **You start near the disc's far south wall**: bearing 190°, 207 m from
  the Gate's middle (`player.start`; `sectors/start.js` START), on open
  sand at least 20 m from every pad, beam leg, surge path, machine and
  installation and far from every gated sector's seams (tested), **facing north toward
  the Gate**. Its own view toward the Gate (70 m long, 6 m either side)
  and 6 m round it stay clear of props and installations (the props in it
  are left out after the plan: every other prop stands where it did). A
  fresh game and the dev panel's "reset progress" set you here (Run 24:
  no lives to lose). The Gate spot (10 m south of the Gate's
  middle, `player.startDistance`) keeps every rule it had: its view north
  stays clear, the jar lands beside it and its close view faces it, a
  flight to the Gate's area lands there, the Workbench and the processor
  stand where they did.

**(Run 8)** There is no painting and no glide (Run 8). The page starts **black**.
Under the black the 3D world loads, builds and warms up every shader and
draws a few hidden frames, with the camera already at the landing spot.
Then the black **fades away (about 1 s, `start.fadeSeconds`)** and you are
already in first person at the landing spot (10 m south of the Gate's
middle), eyes 1.7 m up, **facing north at the Gate**. Browsers only lock
the mouse after a click, so a soft "click to look around" note (with the
controls) shows until the first click; a click or a key during the fade is
fine.

## 13. Performance and testing

**(Run 26) The speed regression and the warm up check.** Run 25's browser
test read 55 late compiles ("unnamed") and long frames. The cause: World.jsx
handed the props `plan.clusters.slice(...)`, a new list at every render, so
every re-render of the scene (a new sector near, a progress change)
re-planned every prop and disposed and remade its 10 materials and buffers;
the double sided props' program was released with them and rebuilt (about a
second each on the Intel GPU), and a frame that released one program and
built another read as "drawing" in ?perf. Fixed (sliced once), with the
branch machines' material keyed on its level (all 28 were remade at every
progress change). The late guard now counts programs by id and names a late
one by the material drawing with it; the hidden aim boxes' program is named.
**The warm up check mounts the real World in Node** (`test/helpers/
worldMount.js`: R3F's createRoot on the stand-in WebGL context) and runs it
through every state (a walk over the disc, every quality level, close views,
the map, the Codex, the sky's phases, everything unlocked, the whole game to
won with every wall drained, the final shot, the finale replayed): no
program built or released after landing, nothing uploaded late. The fog's
cost: an arithmetic hash in the banks (no sin), 2 samples at high (was 3:
within 0.4% of the true fog on 95% of sight lines), the crystals' banks
worked out once; the lasers' strips 1.2 m wide (was 1.3).

**(Run 25)** New frame work and its cost: the walls of light are one additive draw (each wall culled whole past
170 m; its vertex shader collapses a drained or far wall: no pixels); the fog banks cost 3, 2 or 1 noise samples
along each sight line by quality (`qualityLevels.*.fogSteps`, a uniform), in the one fog every material shares; the
lasers' shafts are their own strips drawn 1.3 m wide only while a shaft can show (one noise sample a fragment); the
sun and the moon are one additive draw; every crystal cluster's light joins the lanterns' list (the nearest still
win the same 4 slots; the list has room for 1,024). Nothing new compiles or uploads after the start (all of it is
in the warm up), and the heap checks over the new frame code read 1.5 to 2.5 kB per 10,000 frames.

**(Run 24) The save, the walkthrough, the dev tools**:
- **Save version 15**: drops what Runs 22 and 23 added and Run 24 removed:
  `crew` (the little jesters), `lives`, the spider's fields (`tame`, `gone`,
  `rode`). Versions 14, 13, 12, 11 and 10 carry over, their progress kept and
  those fields ignored. Nothing about the creatures is saved.
- **The walkthrough is 47 steps again** (Run 21 and 22's): the 7 gate steps
  right before their lessons (7, 10, 13, 22, 26, 33, 37), the finale's two
  (44 the word goes up, 45 the final shot), the stones last (46, 47). The 7
  little jester steps and "Ride the spider" are gone. "Next step", "play the
  whole game" and the cheat button use the same 47; a gate step's "follow
  the light" follows its surge to the lesson's hologram. The walkthrough no
  longer switches the spider off: harmless, it stays as it is. A full play
  from a fresh game: about 12.5 min at 1x, 7.3 at 2x, 5.4 at 4x (Node, fake
  time).
- **The warm ups keep their stand-ins** (critters.js and spider.js
  `WARM_KEEP`): the optimized code holds their object shapes weakly, and
  when they died the first full collection threw away every optimized
  critter function at once ("embedded weak objects cleared"); the rabbit's
  big frame function then ran unoptimized for thousands of frames (megabytes
  of garbage). The rabbit's rare calls (a play beginning and ending, a new
  spot, a sit spot) also run on their own at load (`jester.walker.warmPlays`).

**(Run 23) The save, the dev tools, the full walkthrough** (Run 24: save
version 15 and 47 steps, above; the spider and the little jesters' parts
removed):
- Save version 14 added the spider's `{ tame, rode }` and the little
  jesters collected (`crew`): both dropped by version 15.
- **A cheat for every machine** (`src/dev/cheats.js`): each machine (every
  puzzle, every gate machine, the cradle, the processor, both stones, the
  jar's note) has a click script computed from its own state now (the
  kits' `cheat()`, Act 1's in `world/act1Clicks.js`, the gate machines' a
  search over their settings) and run through **the same click handlers the
  mouse uses** (each scene registers its own `use`: never a state set), one
  click every 0.45 s at 1x, waiting for the timed ones (Light Jars' beat, a
  program's run, the Loops gate's blink, the Run Stone's three camera
  turns). Act 1's click handlers moved into plain JS (`act1Clicks.js`) so
  the scenes, the cheats and the Node tests share them. **?dev only**: in
  every close view a small brass "cheat" button at the bottom right runs
  that machine's script.
- **Play the whole game** (`src/dev/playthrough.js`, the 3D side's world in
  `playEnv.js`, stepped by World.jsx's DevDriver; the dev panel: pause /
  resume (any key pauses), next, 1x 2x 4x, stop): from the first step not
  done, each step is a glide (a map flight arc rising 6 m, 2 to 4 s at 1x,
  turning you to face the machine, never a jump), its close view held 1.5 s,
  its cheat, its completion held 2 s, then up to 6 s following the light (the
  surge, the branch to its next receiver, (Run 24) a gate's surge to its
  lesson's hologram, a Ring Lock's new bands). Step 6 aims at the Pulley,
  the West and the East Mirror, then watches the loop's 9 s hold; the finale
  plays at real speed (the beam, the crown, the cube's petals, the jar
  sinking, the note held 4 s, the final shot); the Run Stone's turns are
  camera turns. The Node test plays it all through the real handlers
  (`test/helpers/playEnv.js`) with no step falling back to its own solve,
  the held loop home and locked after every step.
- (Run 23's 55 step walkthrough, with its little jester steps and the ride,
  went back to 47 in Run 24.)

- **60 fps, evenly paced**, driven by `requestAnimationFrame` and the
  display's own refresh (never `setTimeout`). A 60 Hz screen draws every
  frame; a 120 Hz screen (ProMotion) draws every other frame, so the pacing
  stays even. Never more than 60: a 75 Hz screen draws every other refresh
  (37.5 fps), 144 Hz every third (48 fps) (`performance.maxOverTarget`).
- **The screen's rate** is measured from the frames: each window's typical
  (median) gap is snapped to a real screen rate (48, 50, 60, 72, 75, 90,
  100, 120, 144, 165 Hz), and the guess changes only when several windows in
  a row agree (a slower rate must also be as steady as a real screen's).
  A screen faster than the frames really arriving is never assumed.
- **Auto quality ladder, resolution first**: every step is a draw
  resolution (device pixels per CSS pixel, never above the screen's own)
  plus an effects level plus a frame rate. On a retina screen: 1.5x high →
  1.25x high → 1x high → 0.85x high → 0.85x medium → 0.85x low → (Run 19)
  0.7x low (all at 60 fps: `performance.lowScale`) → 0.7x low at 30 fps,
  the very last step. A plain screen skips the scales above 1x. Bloom works
  at half the drawn size. (Run 19) ?perf also shows the game's own WebGL
  context's renderer string (UNMASKED_RENDERER_WEBGL, if the browser gives
  it), so you can see which GPU really draws.
- **The GPU picks the starting step**: the browser is asked once which GPU
  it got (every 3D canvas asks for the strong one: powerPreference
  'high-performance', so a Mac with a Radeon can switch it on). Intel and
  other built-in graphics start at 1x, unknown GPUs (Safari says "Apple
  GPU"; Brave hides the name) at 1x (Run 21: was 1.25x), strong GPUs at
  1.5x (`performance.gpuStart`), so the first seconds are already smooth.
- **Stepping down** (Run 5): **only many missed beats over time step
  down; a stall or a long task alone never does.** A second is slow when
  more than 15% of its frames missed their beat **and** at least 6 did, or
  when its *typical* frame (the median, which no single long task can move)
  is under about 52 fps, or when it holds 2 or more stalls (a machine that
  can't keep up). A stall over 250 ms is left out of the numbers, and the
  second it falls in and the next never count as slow. Three slow seconds
  in a row → one step down. **Nothing is judged at the start** (loading,
  until 6 s after the black begins to fade: `performance.landSettleSeconds`)
  **or while the full map is open**, and after the tab comes back it waits
  3 s. A slow GPU is never mistaken for a slow screen: a slower refresh is
  only believed when its beat is as steady as a real screen's. It steps
  back up only after a long smooth stretch, on trial, with no flip flopping.
  (Run 18) A step down taken at the Gate (within `gateLod.gateZone`, 45 m)
  steps back up after only `stepUpAwaySeconds` (20 s) of smooth frames once
  you are elsewhere, still on trial.
- **No freeze at the start**: every shader (the whole world, the lantern,
  holograms, the Switchboard, Act 1's mirror cubes) is compiled under the black
  (compileAsync; one hidden copy of each puzzle material, the
  Switchboard's panel, levers, orb, cables and surge too), and a few
  hidden warm-up frames are drawn, before the black fades. Act 1's
  machines and surges are built at load too (shown only once their sectors
  unlock). Quality steps change only uniforms, never shader code, so
  a step down doesn't recompile either: the glow keeps the softness it
  started with, and at "low" it is only switched off (strength 0, its blur
  skipped), never rebuilt.
- **(Run 21) Nothing compiles or uploads after the black lifts, and ?perf
  proves it.** Run 20's test showed "world: building 4 shaders" at the Gate
  and "world: uploading a texture" (2.4 s) after landing. three.js's
  compile (compileAsync) already builds every mounted material's program,
  hidden or not, but it **uploads a texture only at its first draw**, and
  a skinned mesh makes its **bone texture** only then (the big jester's,
  the dwarves'); the big map's hills picture (40,000 heights) was worked
  out at its first open; the binary's digits redrew (a re-upload) when
  their shipped font arrived after landing. Now one warm up pass
  (`engine/warmup.js` warmScene, World.jsx's WarmUp) uploads **every
  texture the materials hold and every skeleton's bone texture**, then
  **draws everything once** with every drawable shown and culling off (so
  every geometry's buffers, every program variant a draw picks and every
  pipeline the driver builds at a first draw are done), all under the
  black; the hills picture and the digits' font load there too. Every
  material is named after its program (the SHADERS lists:
  `world/shaderNames.js`). **The late guard**: ?perf's line "since
  landing: late compiles: N (their names) · late uploads: N" counts every
  program three builds and every new texture past the most there have been
  since landing (so a resize that drops and remakes a render target is
  not one); it should stay 0. Tested in Node with a real three.js renderer
  on a stand-in WebGL context (`test/helpers/fakeGL.js`).
- **(Run 21) The sand's cost by quality** (uniforms only: nothing
  recompiles). The installations' 12 pool slots and their loop are gone.
  Per pixel, worst case (a pixel near you in the Fire ring):

  | | value noise calls | texture fetches | caustic iterations | slot loop steps (contact feet + crystal spots + lanterns + beam pieces + pools) |
  | --- | --- | --- | --- | --- |
  | Run 20, high | 20 | 4 | 8 | 16 + 8 + 4 + 18 + 12 = 58 |
  | Run 20, medium | 20 | 4 | 6 | 58 |
  | Run 20, low | 13 | 4 | 3 | 58 |
  | Run 21, high | 20 | 4 | 8 | 16 + 8 + 4 + 18 = 46 |
  | Run 21, medium | 4 | 4 | 6 | 8 + 4 + 4 + 18 = 34 |
  | Run 21, low | 4 | 4 | 3 | 4 + 2 + 4 + 18 = 28 |

  (a value noise call is 4 hashes; the ripples are 9 of them, the fire's
  ember cracks 7, the grain and the patches 4; at medium and low the
  ripples, the earth's pebbles and the ember cracks drop out by a uniform
  branch, `qualityLevels.*.sandDetail`; the contact shadows take only the
  nearest `footSlots` footprints and `spotSlots` crystal spots: 16 and 8,
  8 and 4, 4 and 2). The hills stay in the vertex shader only.
- **(Run 21) The Gate**: its column's clouds at high cost what medium's do
  (`world.gate.octaves`: 11 value noise calls a pixel, were 16; the
  dropped octaves are the finest), the binary rain at 0.65, 0.4 and 0.25 of
  its 70 columns (were 1, 0.5, 0.3), and the processor's and the
  Workbench's fine parts are their own draw, only within 15 m (far off the
  GPU is never handed them: 36,000 and 46,000 fewer vertices). The counts:
  `node tools/gate-counts.mjs`.
- Every moving thing runs on real elapsed time; the animation clock is
  wrapped back by whole loops so nothing loses precision in a long session.
- Fog hides distance; only nearby sectors are fully loaded, and far things
  (the Gate's column, binary and orb when you're far out) are not drawn.
- Beams are math plus glowing lines (no physics engine).
- **No garbage per frame** (Run 7): no new vectors, colors, arrays, objects
  or closures in any frame's work. The Switchboard's and the beam's frame
  updates are plain JS and a Node test runs each 10,000 times and fails if
  the heap grows past a small limit. The frame loop, the use check and the
  long-frame notes reuse what they have.
- **Nothing compiles mid-game** (Run 7): the glow (bloom) is never rebuilt
  by a quality step (its strength is set on the effect; changing its props
  rebuilt it and compiled 4 shaders, about 1 s), and every new material
  (the orb, the laser) is in the warm-up under the black.
- **Run 9**: every texture and the HDR are loaded, decoded and uploaded to
  the GPU under the black, before the warm-up compiles every shader. No
  three.js lights at all: a **fixed number of light slots** (uniforms) and
  the beam's light; lanterns flicker by value, never by adding or removing
  lights. The quality ladder also steps the grass, rocks, crystals and
  particles (instance counts) and the texture detail (a mip bias: a
  uniform), never shader code.
- A hidden `?perf` meter: target and real fps, frame pacing, missed beats,
  stalls, the quality step and draw scale (and whether the ladder is held),
  the typical frame rate it judges by, **the last step down with its reason
  and time**, the GPU the browser reports, the screen's pixel ratio and the
  real drawn size in pixels, long tasks while loading and since landing,
  and **the top causes of long frames** (`src/engine/busy.js`: what ran in
  them, such as a canvas building a shader, the Switchboard's or the
  laser's frame work, saving the progress, the sound starting, a quality
  step; plus what Chromium itself names), and what the dev laser does. A hidden
  `?states` shows a sample mix of sector states.
- **One link** (`src/engine/env.js`): when the game runs on this computer
  (`npm run local`: localhost or 127.0.0.1), the dev tools and the full
  meter are **on by default**: clicking the full map (Run 17: the big
  map; a click on the corner map now opens it) drops you on **the exact spot of the sand under the click**, **always
  facing north**; if that spot is inside the Gate column, a machine (or the
  Gate's furniture) or past the wall, you are pushed to the nearest free
  spot (`src/sectors/jump.js`, Node tested: map point → world point and
  back); a small panel: reset progress, solve the
  sector you stand in (Run 10: on an Act 2 or 3 machine it sets its real
  answer, and the branch reaches on), unlock everything, **skip to the
  laser** (Act 1 solved up to the laser firing), **skip to Act 2** (Act 1
  solved and the loop locked: the prism rises and the branch fires toward
  Honeycomb), **skip to Act 3 end** (Run 11: everything through Mirror
  Rails solved, so the branch reaches The Multiplier and all of Ring 2 is
  left to play), **skip to Act 4** (Run 12: everything through Ring Lock
  O solved, 3 gems, the branch at Doors; "solve this sector" works on
  every Act 4 machine too), **skip to Act 4 end** (Run 13: everything
  through Full Adder solved, 3 gems, the branch at The Cipher; "solve
  this sector" works on The Cipher, Ring Lock V, The Clock, Light Jars
  and Addresses too), **skip to Act 5** (Run 14: everything through
  Addresses solved, 4 gems, the branch at Instructions; "solve this
  sector" works on Instructions, Loops, Choices, The Broken Program and
  Ring Lock E too), **skip to the Gate** (Run 15: everything through Ring
  Lock E solved, 7 gems, the branch in the Gate's receiver; "solve this
  sector" solves the processor in the Gate's area, and at the Pulley sets
  every gem the cradle lacks), **replay the finale** (the cradle full, the
  processor solved, the cube shut and spinning again: the word goes up
  again, the jar sinks again and the note's close view plays the final
  shot again), **unlock power ups** (Run 16: Run and Fly, both stones
  done; "solve this sector" within 6 m of the Run Stone or the Wing Stone
  does that stone), fire the laser (on or off, whatever the progress says), aim
  the mirrors (the machines set to the solver's answers: the beam loops
  back into the Switchboard and locks after 9 s; again: back to where the
  first puzzles left them);
  **next step** (Run 17, at the top of the panel, with its label beside
  it: "step 7 of 40: Honeycomb", "all done" after the last): **the whole
  game one click at a time** (`src/dev/walkthrough.js`, plain JS, Node
  tested; `src/dev/nextStep.js`, its 3D side). Its 40 steps are
  TEST_GUIDE.md section 3's play order (1 to 38: the Switchboard through
  the final shot), then 39 the Run Stone and 40 the Wing Stone. (Run 20:
  48 steps: each of the 8 sector gates just before its lesson, section 6b;
  Runs 21, 22 and 24: 47, seven gates; Run 23's 55 went back to 47 in Run 24.) Each click
  works out the first step not done yet from the real saved progress (so
  it works after a reset, a skip or mid game, and never does a step
  twice); if the branch is still growing toward a receiver it grows there
  at once first (the next sector opens); then it stands you about 3 m out
  on the step's machine's front side, on free sand (`dev.walk`, pushed
  free by jump.js's rules), **facing the machine** (the one exception to
  north facing jumps), eyes at the usual height, looking a little down;
  and solves the step with its real answer through the same code as
  "solve this sector" and the skips (step 6: A's weights 6 and dial 5, B
  9, C 14 and the loop locked at once, with its gem, the prism up and the
  branch at Honeycomb; step 35: all 7 gems set; 36: the processor solved;
  37: the cube's opening and the jar's sink fast forwarded, the jar
  landed and its note's close view open; 38: the final shot plays; 39 and
  40: the stones done). The puzzles, the save (version 10), the branch
  and the held loop are untouched;
  `?states` previews still work. F hides or
  shows the meter. **`?play`** turns all of it off there (test as a
  player). On any other host (the public site) none of the dev tools exist
  and the meter is hidden unless the address has `?perf`.
- **Shader check**: `npm test` builds every GLSL program the way three.js
  does for WebGL 2 and compiles and links it with Khronos's glslangValidator,
  so a broken shader fails the tests.
- The render loop stops when the tab is hidden.
- A small window shows a "make the window bigger" note.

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

## Milestone checklist

- [x] **M1**: walk the Gate area (the Gate column; the painted opening and the glide were removed in Run 8).
- [x] **M2**: the full disc, the 33 sectors with their seams and state looks, the legend map and the full map.
- [x] **M3**: the sector system (unlocking, states, saving), holograms, using things, `?dev`, the lantern lighthouse and Level 1 playable. (Run 3: built and Node-tested; Run 4: the floor fixed, the one link; Run 5: a real hood, sand pads; Run 6: the Switchboard.)
- [x] **Run 7**: the speed fixed (no garbage per frame, no mid-game compiles, a cheap glowing orb), first person only, the Switchboard as one play (the byte I, one lamp, the emitter, no sign), the beam spine unlock graph (Switchboard → A → B and C), the surge straight through the Gate to A, placeholder holograms for A, B and C.
- [x] **M4** (Runs 7 and 8): the beam engine, and **Act 1 playable start to finish** (Run 8): the Pulley, B and C with their 4 lever dials and arrows, the Switchboard's second byte firing the laser, live aiming with receivers, the 9 s red loop with its gem, Codex entry and the surge to Honeycomb; mirror metal cubes. Also Run 8: no man, no painting, a first person start; north facing dev jumps; the beam map (section 6).
- [x] **Run 9**: the Run 8 fixes (a visible laser with red light and sparks, the 11 plaque, the lens side, lanterns at every machine, exact map jumps) and the graphics upgrade (CC0 materials and an HDR, richer machines, the act themes and crystals, life in every sector, a clearer Gate with light drips, furniture round the Gate; section 2b).
- [x] **Run 10**: Act 2's beam (the prism splits the branch off the locked loop; the beam itself opens each next sector) and lessons 5 to 10: Honeycomb, The Liar (the 4 by 4 parity grid), First Words, Ring Lock L (its byte as 8 bands on the Gate, 1 gem), The Abacus, Mirror Rails; The Multiplier's placeholder receiver; save version 4; "skip to Act 2".
- [x] **Run 11**: lessons 11 to 16, all of Ring 2: The Multiplier, The Dark Ring, Take Away (off the held loop's first leg), Overflow (its own weights, no gems), The Vault, Ring Lock O (its byte as its own 8 bands above L's, 1 gem: 3 by then); the branch round Ring 2 to Doors' placeholder receiver; the bands plan for all four rings; save version 5; "skip to Act 3 end".
- [x] **M5**: the rest of the Signal lessons along the beam path (Run 10: lessons 5 to 8, and the first two of Arithmetic, 9 and 10).
- [x] **M6**: Arithmetic (O) (Runs 10 and 11: lessons 9 to 16).
- [x] **Run 12**: lessons 17 to 22, Act 4 Logic and Light: Doors (NOT, AND, OR; glass doors that swing open), Poppy Field (XOR lights out), Truth Stones (the hidden gates; a stone door that rolls aside), One Crystal (every gate from NAND), Half Adder, Full Adder (four stations across Ring 1); the branch through Ring 3 and out to The Cipher's placeholder receiver (19 legs, `branch.maxLegs` 24); save version 6; "skip to Act 4".
- [x] **Run 13**: lessons 23 to 27: The Cipher (XOR with Ring 1's key), Ring Lock V (its bands, the 4th gem), The Clock (a shutter wheel in the branch, synced to the Gate's beat), Light Jars (a byte of memory), Addresses (memory read by address); the branch from The Cipher by a fixed relay mirror to Ring Lock V and across the loop into Ring 4, to Instructions' placeholder receiver (25 legs, `branch.maxLegs` 28); Ring Lock V and The Clock off the loop's first leg; Act 5's organ and engine hall look; the Run 12 fixes (bigger hit boxes, the Half Adder's start); save version 7; "skip to Act 4 end".
- [x] **M7**: Logic and Light (V) (Run 12: lessons 17 to 22; Run 13: The Cipher and Ring Lock V).
- [x] **Run 14**: lessons 28 to 32: Instructions (hex opcodes move a pixel bot), Loops (a program that counts), Choices (jump if zero through the hornet maze; an iron shutter in the branch; 1 gem), The Broken Program (fix the one bad line; 1 gem), Ring Lock E (its bands, the 7th gem); the program engine; the branch from Addresses by a second fixed relay round to Loops, out to The Broken Program (10° round Ring 1, its pad with it) and through Ring Lock E (4 m south west) into a brass ring round the Gate column (31 legs, `branch.maxLegs` 36); the Run 13 fix (a Light Jars write lands from the Gate's clock wherever you are); save version 8; "skip to Act 5".
- [x] **M8**: The Machine (E) (Run 13: lessons 25 to 27; Run 14: lessons 28 to 32).
- [x] **Run 15**: the Gate finale (sector 33): the gem cradle and the crown mirror at the Pulley (A's cube stays at notch 6: the held loop never breaks), the Gate's processor (FLASH, the memory wall of letters, the flash register; LOAD 4, FLASH, jump if zero to 5, ADD 4, JUMP 1), the finale beam (the word a beat a bit, a red spot on the top beam, up off the crown mirror into the cube), the cube opening like petals, the jar and its note ("you won ♥" in Caveat), the final shot; the Run 14 fix (right click or Shift click turns a wheel back); save version 9; "skip to the Gate", "replay the finale".
- [x] **M9**: the Gate finale, the cube and the jar (Run 15).
- [x] **Run 16**: the Codex (C, the map's button: pages by act, "???" for the unsolved, drawings) and its one page cheat sheet (print ready, its page budget tested), `codex.js` (33 entries); the power ups (the Run Stone: TURN, 3 turns; the Wing Stone: 0111; Run, Fly, the map flight); the Workbench (the byte register, the gate bench, the 4 bit adder, the program roll with FLASH); the polish (the prism farther, rounded bevelled carving, the column's look past 106 m, 9 cm plaques and 4.8 cm wheel digits, the landing cue); no hints at launch; save version 10; "unlock power ups"; `TEST_GUIDE.md`.
- [x] **M10**: the Codex, the Workbench, saves and polish (Run 16).
- [x] **Run 17**: the testing tools: the dev panel's "next step" button (`src/dev/walkthrough.js`: 40 steps from the real progress, standing you in front of each machine, facing it) and the big map (one canvas: every footprint, the live beams, zoom to 8×, pan, the dev crosshair and exact jumps; a click on the corner map opens it).
- [x] **Run 18**: the Gate fixes (the bands inside the column, the receiver ring, the beam's red capped, the ruins never red, glassy pale gold crystals) and its speed pass (the column's clouds by distance and quality, the Workbench and processor within 40 m and their fine parts within 15 m, the binary rain culled, the ladder back up 20 s after leaving the Gate); the world upgrade (hills, sand drifts, contact shadows, the four elements one per ring, jester accents, the white rabbit, the clockwork jester; section 2c).
- [x] **Run 19**: the second browser test's fixes: the column's bands as one ray of light and the processor's flashes as soft pulses; the receiver ring's mount; odometer windows on every program drum; the held loop locked to its aim for good; step 37's note opened at once; the finale's cues; the jester a real walking character (the masks gone); the rabbit's new company and its hints; one more ladder step (section 2d).
- [x] **Run 20**: the pointer (the use reach 4.5 m, the hover ring growing as you come near), the sector gates (Honeycomb, First Words, The Abacus, The Vault, Doors, One Crystal, Light Jars and Loops fenced with laser fences, each with a gate machine that teaches electricity and a dwarf jester; their Codex entries, hints and walkthrough steps: 48; save version 11), the light installations (55, twelve kinds, their pools on the sand) (sections 2b, 4, 6b).
- [x] **Run 21**: the speed fixes (the warm up uploads every texture and bone texture and draws everything once under the black; ?perf's late compile and upload guard; the sand's pool loop gone, its contact slots and detail by quality; the Gate's clouds at high to medium's cost, fewer binary columns, the Gate machines' fine parts their own near draw; an unknown GPU at 1x high), the sector gates changed (7 gates: The Vault's gone; each fence round its whole sector, rising when it opens; the jesters sit on the sand; save version 12; 47 walkthrough steps), the light installations rebuilt (35, eleven kinds in the acts' own machine language; soft halos and shafts, a slow breath, no sand pools) (sections 2b, 6b, 13).
- [x] **Run 22**: the loading animation (8 bit lamps counting in binary, a Gate pulse, drifting digits; HTML and CSS only, from the page's first byte) and the loads started together; the start moved to the far south edge (its own view kept clear; the Gate spot's rules unchanged); the sector gates as walls of light on the seams (one wall where two share a seam, no gaps, thin soft rays that are never a slab, flush brass studs; drained away for good when opened; every step reachable on foot at every gate state); the dwarf parade (a collected jester follows you); the spider robot (one enemy, slowed by each jester, powered down by all 7) and your 3 lives (sections 6b, 6c, 11, 12).
- [x] **Run 23**: the spider's sensors by the little jesters (whole disc, 140 to 22 m, never; rescans, guesses, wobble), its laser lock (3 s on you, a red glow and a rising tone, a 1 s drain), no freeze in close views, tame and rideable at 7 (15 m/s, Shift 22, feet planted), on both maps, "spider to me"; the little jesters' hangouts (a seeded, tested plan; collectable any time; gates only drain their walls) and the big jester leading you to them and walking in the parade at 7; every machine's cheat through its real click handlers (a brass cheat button in every close view) and "play the whole game" (glides, close views, cheats, the light followed; 1x 2x 4x); 55 steps; save version 14.
- [x] **Run 24**: simplified (the Run 22 and 23 parts above that it removed: the walls of light, the dwarf parade and the little jesters' hangouts, the hunting spider, its laser and lock, taming and riding, your 3 lives). The spider a harmless spy (25 to 50 m, peeking from cover, its lenses tracking you, still in the middle of your view, scuttling off as you near 18 m); the big jester his Run 19 self; the rabbit playing within 3 to 15 m (sniff, chase, dig, loop, roll, groom, binky); no walls: each gate machine wakes its lesson's veiled hologram with a surge of light; 47 steps; save version 15 (sections 2d, 6b, 6c, 13).
- [x] **Run 25**: the walls of light from the start round all 7 gated sectors (a thin sheet 1.8 m tall; no way through on foot, flying, by a jump, a flight or next step; the critters keep out; drained by their gate machines; the pinch points closed; the veil removed); the look (the hint card in smoked glass and brass; the light installations removed, the crystals' breathing light in their slots and 2 or 3 more clusters a sector; the cube's iridescent edges; fog banks and the lasers' red shafts in them; the map marker; the note's heart; play the whole game past the note); the sun and the moon over Ring 2 on the game's clock (section 2e). Save version 16.
- [x] **Run 26**: the last fix run: the speed regression fixed (no late compiles: the props planned once; the warm up checked against the real World in Node at every state; ?perf's late guard by program id, naming every program); the spider findable (15 to 30 m, by the walls of light and beyond the big jester, waiting at the Gate area's edge, its lenses' soft cold glow, a rim light on its plates); the lasers' shafts as real scattered light (from 5 to 120 m); the big jester leading you to the next step's machine round every shut wall; the final check (the whole game, next step, every cheat, every wall, the saves, leftovers removed) (sections 2b, 2d, 6c, 13).
- [x] **The game is feature complete** (Run 26). Everything left is testing and fixing.
- [ ] **Next**: testing from `TEST_GUIDE.md` on the 2018 MacBook Pro in Brave (its new "Run 26" checklist first), and fixes from what it finds.

## 15. Standing rules for every run

- No headless browsers. Check with `npm run build` and `npm test` (which also compiles every shader). Never leave a server running.
- Never touch the keychain or git config; no GitHub, remotes, pushes or Vercel.
- Work only inside this folder. `artifacts/` is a reference shelf: the game never imports from it.
- All npm commands use `--cache /Users/pat/projects/binarydroolgame/.cache/npm`. No npx.
- Desktop web only. 60 fps cap (evenly paced: every other frame on 120 Hz),
  auto quality ladder (30 fps only as the last step), render loop stops when
  the tab is hidden, nothing draws below 900 × 600.
- Every look and feel number lives in `src/game.config.js` with a comment.
- First person only.
- A puzzle gets a carved picture sign (no words) only if it needs one.
  Every puzzle stands on a flat sand pad, every piece on the sand's real
  height (tested).
- No garbage per frame; nothing compiles after the start (tested where it
  can be in Node: the frame updates' heap, every shader compiled).
- `npm test` (plain Node) must pass; every puzzle gets a solver test there.
  Puzzle rules live in plain JavaScript (`src/levels/`, no three.js) so Node
  can solve them; the 3D side only shows them.
- Every run adds its section at the top of `SUMMARY.md`, with the model used.
- `CLAUDE.md` holds the working rules for every run.

## Open questions

- **The game's name.** (Working name: binarydroolgame.)
- **Sector names**: the 32 levels have names, but do the sectors on the map
  use the level names, or their own place names? (For now: the level names.)
- **Ring names on the map**: Signal, Arithmetic, Logic and Light, The Machine,
  or something more in-world?
- **Which art** goes in the Shattered Painting bonus puzzle.
- ~~**Handwriting font** for the final note~~ **Answered in Run 15**: Caveat (SIL OFL 1.1, `@fontsource/caveat`).
- **Hex save code**: wanted at launch, or later?
- ~~**Power ups**~~ **Built in Run 16** (section 8).
- ~~**Hints**~~ **Answered in Run 19**: the white rabbit gives them, free,
  never the answer (section 2d). **Master layers**: after launch.
- ~~**How Act 2's beam leaves the locked loop**~~ **Answered in Run 10**:
  a brass and glass prism rises beside the Switchboard in the loop's last
  leg and splits the branch off the held loop; it runs high (2.9 m) to
  Honeycomb's hex crystal and on from sector to sector, each solve
  turning that sector's mirror (section 6). (Run 8 had answered the rest:
  the loop opens Honeycomb; the second byte is L, 1 beat a slot.)
