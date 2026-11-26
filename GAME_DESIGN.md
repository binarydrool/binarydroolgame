# Game Design (source of truth)

This file is the source of truth for every run. If code and this file
disagree, this file wins (or gets updated on purpose).

---

## 1. What it is

- A **third person 3D puzzle game** (you see your man from behind; **V**
  switches to first person and back) that teaches how computers really
  work, from one bit up to a running program.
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
- **Nobody tells the player the word.** When a ring is done, its 8 bits
  appear on the Gate column and the player reads the letter themselves.
- **Final shot**: the camera rises to the dome and looks down; the floor reads
  LOVE in binary.

## 4. Flow

- You **land at the Gate**: the opening glides you in there, facing north.
- **The lantern is a lighthouse.** It stands on a post in Ring 1 slice 1
  (sector 1), straight ahead across the Gate. Its tall soft beam blinks on
  the Gate's heartbeat and sees the fog as if it were much thinner (about half
  of it shows from the Gate, 195 m away), so your first walk is **out to the
  edge**. Right at the landing spot the Gate column hides it; a few steps to
  either side and it shows. Not too bright.
- **The Gate's horizon glow**: a faint gold pillar of light over the horizon
  in the Gate's direction, seen from anywhere on the disc (once you are more
  than about 30 to 60 m out), so you can always find the center. It is part
  of the water color itself, so fogged things along that line glow the same.
- Then you work **inward**, ring by ring, back toward the Gate.
- **The unlock chain** is one data table with a fixed, designed order
  (`src/progress/progress.js`): levels 1 to 32 in number order (level n sits
  in ring ceil(n / 8), slice ((n − 1) mod 8) + 1), then the Gate. A new game
  starts with only the Lantern (level 1) new. Solving a sector's **Prove**
  layer marks it solved and makes the next one in the chain new.
- **Holograms**: a new or open sector shows a glowing, flickering shape of
  its scene rising from the sand at its middle, seen through most of the fog
  (new ones glow gold, open ones sea-glass blue). Every level has a simple
  placeholder shape that hints at its puzzle (stones, a scale, a honeycomb,
  jars, a ring lock ...; `src/levels/shapes.js`). **Walk into it and it turns
  solid**: that is the puzzle. A level without a puzzle yet stays a plain,
  quiet stone shape. One shared cheap hologram shader for all of them; they
  hang on the nearby sectors hook (only near sectors, plus every new one, are
  mounted), so far ones cost nothing.
- **Using things**: a tiny soft dot marks the center of the view. Things you
  can use glow softly when the dot is on them and they are within reach of
  the man (3.2 m), and the dot brightens. E or a click uses them. Aiming is
  from the camera; near something you can use, the camera eases in closer
  over his shoulder so aiming is easy.
- **Solved sectors stay lit.**

## 5. How it teaches and stays hard

- **No tutorials.** Each level shows something working and the player figures
  out the rule.
- After solving, the **Codex** unlocks the real name ("You just built a half
  adder"). The Codex can be exported as a **one page cheat sheet**.
- Each sector has **three layers**:
  - **Learn**: easy.
  - **Prove**: harder, required to open the sector.
  - **Master**: optional, very hard, pays a gem.
- **Limited parts and moves** in later puzzles, so clever answers win.
- **The map talks to itself**: answers and keys from one ring are needed in
  others (the Ring 1 key decodes the Ring 3 cipher).
- **Real equations carved in stone**: 1011 + 0110 = ?, x + 0011 = 1010,
  multiply by shift and add, negative numbers.
- **Hints cost gems**, and gems lift the pulley, so every hint is a real
  choice.
- **No game over.** Wrong answers just don't work.
- **Every puzzle has one carved picture sign** (no words): a stone plaque
  at its site, at about eye height, facing where you play. Looking at it
  shows the usable glow; E or a click eases the camera in close to read it
  (E, a click, Esc or a step eases back). It shows the rule as pictures
  only, carved and lit like stone. It never gives the answer.
- **Every puzzle stands on a sand pad**: each sector's middle is a flat,
  soft pad of sand (the mounds ease down to flat around it,
  `world.sand.padRadius` and `padEase`), and every stone, post and piece
  sits on the sand's real height at its own spot (`src/levels/layout.js`,
  tested in Node to within 2 cm), so nothing sinks or floats.
- **Pacing**: early levels take minutes, late ones 30 to 45 minutes. A full run
  is 10 to 15 hours.
- **Every puzzle has a solver test that runs in Node**, so no level can be
  impossible.

## 6. The 32 levels

### Ring 1: Signal (what a bit is), spells L

| # | Name | What it teaches |
| --- | --- | --- |
| 1 | Lantern | On and off; find the blink pattern that wakes the ring. |
| 2 | The Scale | Weights 1, 2, 4 up to 128; balance to hit carved numbers. |
| 3 | The Pulse | Count up in binary on stepping stones in time with the Gate's heartbeat. |
| 4 | Carved Numbers | Turn decimal numbers into lit stones, faster each round. |
| 5 | Honeycomb | Hex: 4 bits fill one hexagon cell (hornets). |
| 6 | The Liar | One stone in a row lies; find it with parity. |
| 7 | First Words | Letters are numbers (ASCII); decode a piece of the orb's "Binary Drool" message. |
| 8 | Ring Lock | Read the ring's byte off the Gate (L). |

### Ring 2: Arithmetic, spells O

| # | Name | What it teaches |
| --- | --- | --- |
| 9 | The Abacus | Adding with carries. |
| 10 | Mirror Rails | Shifting doubles and halves. |
| 11 | The Multiplier | Multiply with shift and add. |
| 12 | The Dark Ring | Negative numbers (two's complement). |
| 13 | Take Away | Subtract by adding a negative. |
| 14 | The Pulley | 8 bit overflow: past 255 wraps to 0; gems are weights. This is **Mirror 5**, the only mirror that sends the beam up. |
| 15 | The Vault | A wall of equations; solve for x in binary. |
| 16 | Ring Lock | O. |

### Ring 3: Logic and Light, spells V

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

### Ring 4: The Machine, spells E

| # | Name | What it teaches |
| --- | --- | --- |
| 25 | The Clock | Sync to the Gate's pulse. |
| 26 | Light Jars | Memory: a jar holds light after the beam is gone; build one byte. |
| 27 | Addresses | Choose which jar to read. |
| 28 | Instructions | Hex opcodes (LOAD, ADD, JUMP) move a little pixel bot. |
| 29 | Loops | A program that counts. |
| 30 | Choices | Jump if zero walks the bot through the hornet maze. |
| 31 | The Broken Program | Find and fix the bug. |
| 32 | Ring Lock | E. |

### The Gate (sector 33): the finale

Program the Gate's processor to read the 4 ring bytes and flash them as
light through the mirror network, up the pulley mirror, into the cube. The
cube stops spinning and opens; a jar sinks through the water and lands at the
Gate. The note inside says **"you won ♥"** in a handwriting style font.

### Level 1 in detail: the Lantern

- **Scene**: the lantern on its post (the lighthouse) and 8 flat stones in
  a gentle arc in front of it, on the Gate's side, all on the sector's flat
  sand pad. Each stone lights up or goes dark when you look at it and press
  E or click. Lit stones glow warm gold. Left to right = first slot to last.
- **How the lantern talks** (Run 5, made easy): a **steady pulse, one slot
  per beat**, always the same even rhythm, on the Gate's heartbeat (0.75 s
  a beat: 8 beats = one 6 s breath of the Gate). **Yellow = 1, blue = 0**:
  every slot shows a color, so a 0 is never just dark. Each pulse is one
  steady light (no flicker inside a slot) with a short dark gap at its end,
  so two of a color in a row read as two. Each showing starts with **a
  short dark pause** (about 2 beats; 3 in Learn), then the slots left to
  right, then the pause again. There is no start flash.
- **The shimmer**: while the lantern shows a slot, the stone that belongs to
  it gives a faint pale shimmer: it shows the reading order (which stone
  this slot is for), never the answer (every stone shimmers the same way).
- **The sign**: a carved stone plaque on the lantern post at eye height,
  facing the stones. Pictures only: a yellow lantern next to a lit stone, a
  blue lantern next to a dark stone, and an arrow from left to right under a
  row of stones. Drawn in its own shader (no picture file), carved and lit
  like stone, the lanterns' flames and the lit stone as glowing inlays.
- **Learn**: only the middle 4 stones are awake (the outer four rest on the
  sand, dimmer). The pattern is 4 slots, slower (2 beats a slot): `1011`.
- **Prove**: all 8 stones, 8 slots at the normal beat (1 beat a slot). The
  pattern is `01001100`: L, the ring's own byte (never named). When the
  stones match, the sector is solved: it glows cool blue (L's first bit is
  0), the next sector (The Scale) becomes new and its hologram rises, and the
  Codex gets "You just read a byte: 8 bits, each one on or off." (saved; the
  Codex screen comes in M10).
- **Master** (optional): a moment later the lantern shows a new random 8 bit
  pattern **only once**, faster (half a beat a slot, after the same dark
  pause), when you are near enough to see it. Getting it right pays **1
  gem** (shown on the full map). A small button stone by the lantern
  replays it, but **each replay makes a new pattern** (never the last one,
  never what the stones already show).
- **The moment a layer is done** (no enter button: it completes by itself
  when the stones match, checked whenever a stone changes): a clear rising
  chime, **every stone flashes gold together**, the lantern glows steady
  yellow for a moment, and **a notch lights on the post**. The post has
  three small notches above the sign, one for each layer done (Learn lowest,
  then Prove, then Master); unearned ones are faint carved slots.
- **Done**: the lantern keeps pulsing L as the lighthouse; the stones are
  free to play with.
- Wrong answers just don't work. No game over.
- **Reading it up close**: the lantern's light (yellow or blue with the
  slot) falls on the sand, the post, the stones and the man around it. A
  dark stone is plain stone with a faint pale edge; a lit one glows warm
  gold at once and lights the sand by it. Each flip clicks softly.
- All the rules are plain JavaScript (`src/levels/lantern.js`; where the
  pieces stand: `src/levels/layout.js`); Node tests solve every layer and
  check the pulse (yellow 1, blue 0, the start pause, the even rhythm) and
  that the shimmer's order matches the slots'.

## 7. Mirrors and gems

- **Mirrors**: one per ring as a reward (4) plus the **pulley mirror (5)**.
  - Each sits on a fixed base and turns in **16 steps**.
  - Each mirror sector has a **receiver crystal** that rings and glows when hit.
  - Pillars, rocks and wrecks block beams.
- **Gems**: **7 gems lift the pulley**. Gems come from Master challenges. Hints
  cost gems.

## 8. Bonus puzzles (not on the main path)

- **Bells**: high note = 1, low note = 0.
- **Clockwork Turtle**: a binary clock.
- **Tarot**
- **Constellation**
- **Shattered Painting**: a slide puzzle of the artist's own art.
- **Mirror Maker**: teaches light bouncing.

### Power ups (optional side unlocks; built after more Ring 1 levels)

- **Walking stays the base.** From the start, **Shift is a light jog**.
- **Run**: a carved **Run Stone** in Ring 1 shows a short binary (ASCII)
  message. You can't read it until level 7 (First Words) teaches letters.
  The message tells you a simple thing to do on the stone (for example
  "TURN 3", meaning turn around three times standing on it). Doing it
  unlocks **Run**: much faster than the jog; Shift then runs.
- **Fly**: a **Wing Stone** in Ring 2 shows an equation carved in stone
  (for example x + 0011 = 1010). Solve for x and light x in bits on the
  stone (its row of small stones) to unlock **Fly**: jump, hover and glide
  fast across the disc. With Fly, clicking a sector on the map flies you
  there, but only to sectors you have unlocked.
- Both are **optional**: never on the main path, never needed to finish.
  Their rules go in plain JS under `src/levels/` with solver tests (the
  message decodes to an action the stone checks; the equation has exactly
  one x that fits in the stone's bits). In dev mode everything is unlocked.

## 9. Extras

- **The Workbench** at the Gate: a free play table with every tool unlocked so
  far.
- **Ring save points**; replay rings for missed gems.
- **Saves live in the browser** (from M3): sector states, which sectors have
  turned solid, which layers are done, gems and codex entries, saved to
  localStorage under one versioned key (`binarydroolgame.save`, version 1),
  read and written inside try/catch, loaded on start. A broken, old or odd
  save (or storage switched off) falls back to a fresh game. Later maybe a
  hex save code.

## 10. The legend map

- A small round **UN style map in the bottom right corner** showing the 33
  sectors (the Gate in the center, ring circles and slice lines), **north
  up**, your dot and a facing arrow.
  - New sectors pulse gold, solved ones stay lit (gold for 1, cool blue for
    0), locked ones are dark.
  - It updates about 15 times a second, not every frame.
- **M** opens the full map, large and centered: sector names (locked ones
  read "???"), gems and clues found. It shows the beam path when the beam is
  on. While it's open the mouse is free and walking stops. M or Esc closes
  it; one click locks the mouse again.

## 11. Controls

| Input | Action |
| --- | --- |
| Click | Lock the mouse and look (or start the opening glide early) |
| Mouse | Look: in third person the camera circles him |
| Esc | Free the mouse, or close the map |
| W A S D or arrow keys | Walk (he turns to face where he goes) |
| Shift | A light jog (with the Run power up: run) |
| V | First person (his eyes) ↔ third person (behind him) |
| E or click | Use what's under the center dot (within his reach) |
| M | Open or close the full map (with the Fly power up: click an unlocked sector to fly there) |
| F | Show or hide the frame rate meter (on by default when run locally) |
| Run power up | Shift runs (later: after more Ring 1 levels) |
| Fly power up | Jump, hover and glide; map flights (later) |

### You: the man and the camera

- **Your man** stands, walks and jogs in 3D: Quaternius's CC0 "Animated
  Human" (`public/models/man.glb`, built by `tools/build-man.mjs`),
  dressed like the painting: dark hoodie with the hood up, dark cargo
  pants, dark boots, and the thin glowing pentagon in a circle on his back.
  His eyes are about 1.7 m up. The Gate's gold light rims his edges and the
  fog takes him like the world.
- **The hood** (Run 5) is real soft dark fabric: it frames the face, comes
  down behind the head and drapes onto the shoulders and upper back, where
  it sinks into the hoodie (joined, like the painting). It is a closed solid
  (an outer skin, a dark inner skin and a strip joining them at the face
  opening), so it can't be seen through from any side. It is skinned to his
  head, and lower down to the hoodie's own bones. The rim light and the
  Gate's glow touch only its outer edge, softly: never the inside or the
  face opening (no gold ring). Tested in Node: the file loads, the hood
  exists and has no open edges.
- **He faces where he moves** and turns smoothly; idle, walk and jog blend
  by speed, on one stride phase, so his feet don't slide.
- **The camera**: third person, behind and a little above his right
  shoulder, smooth follow; the mouse circles it around him. It never goes
  into the Gate column, the lantern post or the sand (it pulls in when
  something is in the way). Near something you can use it eases in closer.
  **V** switches to first person (his eyes; he dissolves away) and back.
- **Cheap**: one skinned mesh, one material (one draw call); his bones move
  only while he's on screen.

## 12. Opening

The page starts **black**. Under the black, the live painted portal frame
(the **same painting as binarydrool.com**) and the 3D world both load,
build every shader and draw a few frames. No still picture ever shows.
Once both are ready, the **live, moving painting fades in** (0.9 s), and
about **0.6 s later the camera glides to just behind the man** (third
person: him from behind, facing the Gate, the same view as the painting)
as the painting melts softly into the live 3D world. The 3D man stands
exactly where the painted man stands, so he stays in the same spot through
the melt. A click or any key during the fade starts the glide sooner.
Browsers only lock the mouse after a click, so on landing a soft "click to
look around" note (with the controls) shows until the first click.

## 13. Performance and testing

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
  1.25x high → 1x high → 0.85x high → 0.85x medium → 0.85x low (all at 60
  fps) → 0.85x low at 30 fps, the very last step. A plain screen skips the
  scales above 1x. Bloom works at half the drawn size.
- **The GPU picks the starting step**: the browser is asked once which GPU
  it got (every 3D canvas asks for the strong one: powerPreference
  'high-performance', so a Mac with a Radeon can switch it on). Intel and
  other built-in graphics start at 1x, unknown GPUs (Safari says "Apple
  GPU") at 1.25x, strong GPUs at 1.5x (`performance.gpuStart`), so the first
  seconds are already smooth.
- **Stepping down** (Run 5): **only many missed beats over time step
  down; a stall or a long task alone never does.** A second is slow when
  more than 15% of its frames missed their beat **and** at least 6 did, or
  when its *typical* frame (the median, which no single long task can move)
  is under about 52 fps, or when it holds 2 or more stalls (a machine that
  can't keep up). A stall over 250 ms is left out of the numbers, and the
  second it falls in and the next never count as slow. Three slow seconds
  in a row → one step down. **Nothing is judged before landing** (loading
  and the opening, until 6 s after the glide: `performance.landSettleSeconds`)
  **or while the full map is open**, and after the tab comes back it waits
  3 s. A slow GPU is never mistaken for a slow screen: a slower refresh is
  only believed when its beat is as steady as a real screen's. It steps
  back up only after a long smooth stretch, on trial, with no flip flopping.
- **No freeze on landing**: every shader (the whole world, the lantern,
  holograms, the stones) is compiled while the painting is still up
  (compileAsync), and a few hidden warm-up frames are drawn, before the auto
  start may begin. Quality steps change only uniforms, never shader code, so
  a step down doesn't recompile either: the glow keeps the softness it
  started with, and at "low" it is only switched off (strength 0, its blur
  skipped), never rebuilt. The painting keeps the quality it opened with,
  and its 3D canvas is let go only while the tab is hidden (never when the
  map opens: tearing it down can take a moment).
- Every moving thing runs on real elapsed time; the animation clock is
  wrapped back by whole loops so nothing loses precision in a long session.
- Fog hides distance; only nearby sectors are fully loaded, and far things
  (the Gate's column, binary and orb when you're far out) are not drawn.
- Beams are math plus glowing lines (no physics engine).
- A hidden `?perf` meter: target and real fps, frame pacing, missed beats,
  stalls, the quality step and draw scale (and whether the ladder is held),
  the typical frame rate it judges by, **the last step down with its reason
  and time**, the GPU the browser reports, the screen's pixel ratio and the
  real drawn size in pixels, long tasks while loading and since landing,
  and **the top causes of long frames** (`src/engine/busy.js`: what ran in
  them, such as a canvas building a shader, saving the progress, the sound
  starting, a quality step; plus what Chromium itself names). A hidden
  `?states` shows a sample mix of sector states.
- **One link** (`src/engine/env.js`): when the game runs on this computer
  (`npm run local`: localhost or 127.0.0.1), the dev tools and the full
  meter are **on by default**: clicking any sector on the corner map or the
  full map drops you near its middle (9 m toward the Gate, so you don't land
  inside its hologram), facing the Gate; clicking the Gate area drops you
  at the landing spot; a small panel: reset progress, solve the sector you
  stand in, unlock everything; `?states` previews still work. F hides or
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
| M4 | The light, mirror and receiver system. |
| M5 | Ring 1 levels. |
| M6 to M8 | Rings 2 to 4. |
| M9 | The Gate finale, cube and jar. |
| M10 | The Codex, Workbench, saves, polish. |

## Milestone checklist

- [x] **M1**: walk the Gate area (the painted opening, the glide, the Gate column).
- [x] **M2**: the full disc, the 33 sectors with their seams and state looks, the legend map and the full map.
- [x] **M3**: the sector system (unlocking, states, saving), holograms, using things, `?dev`, the lantern lighthouse and Level 1 (Lantern) playable. (Run 3: built and Node-tested; not yet seen in a browser by Claude. Run 4: the floor fixed, third person man, the one link, a clearer Lantern.)
- [ ] **M4**: the light, mirror and receiver system.
- [x] **M3 polish (Run 5)**: a real hood, an easy Lantern (yellow 1, blue 0, start pause, shimmer) with its carved sign, sand pads, no false step downs.
- [ ] **M5**: the Ring 1 levels (Signal, L), then the Run Stone and Wing Stone power ups.
- [ ] **M6**: the Ring 2 levels (Arithmetic, O).
- [ ] **M7**: the Ring 3 levels (Logic and Light, V).
- [ ] **M8**: the Ring 4 levels (The Machine, E).
- [ ] **M9**: the Gate finale, the cube and the jar.
- [ ] **M10**: the Codex, the Workbench, saves and polish.

## 15. Standing rules for every run

- No headless browsers. Check with `npm run build` and `npm test` (which also compiles every shader). Never leave a server running.
- Never touch the keychain or git config; no GitHub, remotes, pushes or Vercel.
- Work only inside this folder. `artifacts/` is a reference shelf: the game never imports from it.
- All npm commands use `--cache /Users/pat/projects/binarydroolgame/.cache/npm`. No npx.
- Desktop web only. 60 fps cap (evenly paced: every other frame on 120 Hz),
  auto quality ladder (30 fps only as the last step), render loop stops when
  the tab is hidden, nothing draws below 900 × 600.
- Every look and feel number lives in `src/game.config.js` with a comment.
- Every puzzle has one carved picture sign (no words) and stands on a flat
  sand pad, every piece on the sand's real height (tested).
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
- **Handwriting font** for the final note (needs a free license).
- **Hex save code**: wanted at launch, or later?
- **Power ups** (Run and Fly, section 8): they come after more Ring 1 levels
  are built (the Run Stone needs level 7, First Words, to be readable).
