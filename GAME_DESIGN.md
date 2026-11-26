# Game Design (source of truth)

This file is the source of truth for every run. If code and this file
disagree, this file wins (or gets updated on purpose).

---

## 1. What it is

- A **first person 3D puzzle game** that teaches how computers really work,
  from one bit up to a running program.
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
- Each sector has a **state**: locked (dark and quiet), new (pulses gold),
  open (unlocked, a pale steady glow), solved (lit for good).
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
- The **lantern blinks far out on Ring 1** (slice 1, straight ahead across
  the Gate), so your first walk is **out to the edge**. Then you work
  **inward**, ring by ring, back toward the Gate.
- The **unlock order is fixed and designed**, never random.
- A newly unlocked sector shows a **glowing hologram** of its scene rising
  from the sand, visible through the fog. Walk into it and it turns solid:
  that is the puzzle.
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

## 9. Extras

- **The Workbench** at the Gate: a free play table with every tool unlocked so
  far.
- **Ring save points**; replay rings for missed gems.
- **Saves live in the browser**; later maybe a hex save code.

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
| Esc | Free the mouse, or close the map |
| W A S D or arrow keys | Walk |
| Shift | Walk faster |
| E or click | Use things |
| M | Open or close the full map |
| F | Frame rate meter (`?perf` for the full one) |

## 12. Opening

The game opens on the **same painted portal frame as binarydrool.com**. The
still painting holds while the 3D world gets ready underneath; once it is
ready, after a short pause (1.5 s), the camera **glides into the man's eyes
on its own** as the painting melts into the live 3D world, in one smooth
move. A click or any key starts it sooner. Browsers only lock the mouse after
a click, so on landing a soft "click to look around" note (with the
controls) shows until the first click.

## 13. Performance

- **60 fps, evenly paced**, driven by `requestAnimationFrame` and the
  display's own refresh (never `setTimeout`). A 60 Hz screen draws every
  frame; a 120 Hz screen (ProMotion) draws every other frame, so the pacing
  stays even. Never more than 60.
- **Auto quality ladder**: high → medium → low, all at 60 fps. If frames stay
  under about 52 fps for 2 s, it steps down one notch. Only at the lowest
  quality and still struggling does it drop to 30 fps (evenly paced). It
  steps back up only after a long smooth stretch, on trial, with no flip
  flopping.
- Every moving thing runs on real elapsed time; the animation clock is
  wrapped back by whole loops so nothing loses precision in a long session.
- Fog hides distance; only nearby sectors are fully loaded, and far things
  (the Gate's column, binary and orb when you're far out) are not drawn.
- Beams are math plus glowing lines (no physics engine).
- A hidden `?perf` meter: target and real fps, frame pacing, quality level.
  A hidden `?states` shows a sample mix of sector states.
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
- [ ] **M3**: the sector system (unlocking), holograms and the Ring 1 lantern.
- [ ] **M4**: the light, mirror and receiver system.
- [ ] **M5**: the Ring 1 levels (Signal, L).
- [ ] **M6**: the Ring 2 levels (Arithmetic, O).
- [ ] **M7**: the Ring 3 levels (Logic and Light, V).
- [ ] **M8**: the Ring 4 levels (The Machine, E).
- [ ] **M9**: the Gate finale, the cube and the jar.
- [ ] **M10**: the Codex, the Workbench, saves and polish.

## 15. Standing rules for every run

- No headless browsers. Check with `npm run build` only. Never leave a server running.
- Never touch the keychain or git config; no GitHub, remotes, pushes or Vercel.
- Work only inside this folder. `artifacts/` is a reference shelf: the game never imports from it.
- All npm commands use `--cache /Users/pat/projects/binarydroolgame/.cache/npm`. No npx.
- Desktop web only. 60 fps cap (evenly paced: every other frame on 120 Hz),
  auto quality ladder (30 fps only as the last step), render loop stops when
  the tab is hidden, nothing draws below 900 × 600.
- Every look and feel number lives in `src/game.config.js` with a comment.
- `npm test` (plain Node) must pass; every puzzle gets a solver test there.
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
