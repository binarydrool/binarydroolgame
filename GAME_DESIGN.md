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

- You start at the **edge (Ring 1)** with a **blinking lantern** and work
  **inward** toward the Gate.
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

- A small round **UN style map in the corner** showing the 33 sectors, your
  dot and a facing arrow.
  - New sectors pulse gold, solved ones stay lit, locked ones are dark.
- **M** opens the full map with sector names, gems and clues found. It shows
  the beam path when the beam is on.

## 11. Controls

| Input | Action |
| --- | --- |
| Click | Lock the mouse and look |
| Esc | Free the mouse |
| W A S D or arrow keys | Walk |
| Shift | Walk faster |
| E or click | Use things |
| M | Map |

## 12. Opening

The game opens on the **same painted portal frame as binarydrool.com**. Click
the man: the camera glides into his eyes as the painting melts into the live
3D world, in one smooth move.

## 13. Performance

- 30 fps cap and auto quality.
- Fog hides distance; only nearby sectors are fully loaded.
- Beams are math plus glowing lines (no physics engine).
- A hidden `?perf` meter.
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

## 15. Standing rules for every run

- No headless browsers. Check with `npm run build` only. Never leave a server running.
- Never touch the keychain or git config; no GitHub, remotes, pushes or Vercel.
- Work only inside this folder. `artifacts/` is a reference shelf: the game never imports from it.
- All npm commands use `--cache /Users/pat/projects/binarydroolgame/.cache/npm`. No npx.
- Desktop web only. 30 fps cap, auto quality, render loop stops when the tab is hidden.
- Every run adds its section at the top of `SUMMARY.md`.

## Open questions

- **The game's name.** (Working name: binarydroolgame.)
- **Sector names**: the 32 levels have names, but do the sectors on the map
  use the level names, or their own place names?
- **Ring names on the map**: Signal, Arithmetic, Logic and Light, The Machine,
  or something more in-world?
- **Which art** goes in the Shattered Painting bonus puzzle.
- **Handwriting font** for the final note (needs a free license).
- **Hex save code**: wanted at launch, or later?
