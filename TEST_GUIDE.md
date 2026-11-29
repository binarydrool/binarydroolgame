# Test guide: playing the whole game, start to finish

For a full play test on a 2018 MacBook Pro in Brave, and (Run 29) on a
phone and a tablet (section 1b). Every answer below is
proven by the Node tests; how things look and feel is what this guide asks
you to check. Compass directions: **north is straight ahead from the Gate
spot** (the full map is north up). Distances are walking meters; at a walk
(3.2 m/s) 150 m takes about 45 s, at a jog (Shift, 4.8 m/s) about 30 s,
and with Run (after the Run Stone, 9 m/s) about 17 s.

---

## 1. Starting it

1. In Terminal, in the project folder: `npm run local`. It builds the
   game and serves it at **http://localhost:4173**. Leave that Terminal
   open while you play; Ctrl+C stops it.
2. Open **http://localhost:4173** in Brave. It is the player's game:
   **every dev tool is off**, on every host, localhost too, at every load
   (nothing about them is saved). Address switches (`?play`, `?perf`,
   `?dev`, `?states`) do nothing any more.
3. **The secret switch** turns every dev tool on (section 7): hold
   **Shift and press ? three times within 2 s** (on other layouts, / with
   Shift). A tiny brass note says **dev on** for 1.5 s. Do it again: **dev
   off**. It works with the mouse locked or free, never while typing in a
   field. A reload turns it off again.
4. In Brave, make sure hardware acceleration is on
   (brave://settings/system, "Use graphics acceleration when available").
   The window must be at least 900 × 600.
5. **A fresh start**: the save lives in the browser (localStorage). Either
   turn the dev switch on and press **reset progress** in the dev panel,
   or clear the site's data (the lock icon in the address bar → Site
   settings → Clear data; that also forgets the mute). A very old save
   (version 9 or before) starts a fresh game by itself.
6. While the world builds, the page shows **a small brass ring of 8 bit
   lamps counting up in binary** on the black, a soft pale gold pulse in
   its middle and a few 0s and 1s drifting round it (no words). It fades
   out with the black and **you stand near the disc's far south wall**
   (207 m south of the Gate, a little west of due south, on open sand),
   facing north toward the Gate's column of light. Click once to look
   around. The music fades in as the black lifts if the browser allows it,
   else at your first click or key. The first walk is long: the
   Switchboard is about 400 m north, across the whole disc.
   **The Gate spot** (10 m south of the Gate's middle) keeps its name
   below: the jar lands beside it, the Workbench stands on its left.
7. **Nothing can hurt you.** The white rabbit plays near you (click it for
   a hint), the clockwork jester roams 12 to 35 m off (chase him and he
   leads you to your next machine), and a dark spider robot spies on you
   from 15 to 30 m, its lenses glowing soft red; while it watches you a
   harmless soft red beam reaches from its main lens toward your chest,
   ending a little short of you. (Run 30) Chase the spider and it leads
   you into a dead end, watches you come, then darts out past you.
8. **Seven sectors are walled from the start**: a thin sheet of light
   about eye height on every seam of Honeycomb, First Words, The Abacus,
   Doors, One Crystal, Light Jars and Loops, in the act's lamp color. You
   can't walk, fly, jump or be flown through it until its **gate
   machine**, just outside where the branch comes in, is solved; then the
   wall drains into the sand for good. Where two walled sectors touch
   (Doors and Light Jars, The Abacus and One Crystal at a corner; One
   Crystal and Loops along an edge) there is no way between them: go round.
9. **A small sun and moon** float 18 m up over Ring 2: at a fresh game the
   sun is ahead of you (south of the Gate, between you and it), the full
   moon across the Gate to the north.

## 1b. On a phone or a tablet (Run 29)

1. The phone and the Mac on the **same Wi-Fi**. In Terminal, in the project
   folder: **`npm run phone`**. It builds the game, serves it on the home
   network and prints a line like **"open: http://192.168.1.20:4173/"**.
   Leave that Terminal open; Ctrl+C stops it.
2. On the phone or tablet, open that address in Safari or Chrome. (If it
   doesn't load, the Mac's firewall may be asking to allow incoming
   connections for node: allow it.)
3. **What to try** (section 2b has every touch control; the checklist's
   Run 29 group, section 8, has what to look for):
   - Hold it in landscape, then portrait: the game fills the screen, the
     page never scrolls, bounces or zooms (pinch the world, double tap it),
     and the notch and the home bar never cover an icon.
   - Walk with the left thumb's ring, look with the other thumb, tap a
     machine to use it, work its parts with taps (and a long press on a
     program machine's wheel), back out with the back arrow.
   - Two fingers tap: the map; pinch and pan it; tap an opened sector with
     Fly. The Codex icon: swipe its pages.
   - The rabbit (tap it for a hint) and the jar's note by tapping.
   - The music: lock the phone and unlock it, switch apps and back: it
     pauses and plays on from where it was.
   - It should feel smooth (it starts at 1x, medium quality).

## 2. The controls

| Input | What it does |
| --- | --- |
| Click | lock the mouse and look around (the first click; if the music didn't start at landing, it does now) |
| Mouse | look |
| W A S D or the arrows | walk (a step also backs out of a close view) |
| Shift | a light jog; with **Run** (the Run Stone) it runs |
| Space | with **Fly** (the Wing Stone): jump; hold to rise (to 14 m) and glide; let go to settle back down |
| E or a click | use what the center dot is on (within 4.5 m; a soft ring round the dot shows it, bigger the nearer you are): a machine's close view, the cradle, the jar; the rabbit within 6 m |
| Click (in a close view) | work the part under the mouse; the note at the bottom says what |
| Right click (or Shift click) | in a program machine's, the processor's or the Workbench's close view: turn a wheel (or the Workbench's crystal) back a face |
| Esc, E or a step | back out of a close view |
| M, or a click on the corner map | the full map, titled Underboria (M, Esc or a click outside it closes it). The **mouse wheel zooms** (the whole disc down to 8×, round the point under the mouse) and **a drag pans**; with Fly, click an opened sector to fly there; its "the Codex (C)" button opens the Codex |
| C | the Codex (C or Esc closes it; the arrow keys turn its pages) |
| The brass button, bottom left | mute or unmute all sound (remembered) |
| Shift and ? three times | the secret dev switch (section 7; a keyboard only) |
| F | with the dev switch on only: hide or show the frame meter |

### 2b. The touch controls (phones and tablets only)

| Touch | What it does |
| --- | --- |
| Left thumb, left half of the screen | a small brass ring with a glass knob appears under it: drag the knob to walk that way (slower near the middle; near the ring's edge a jog; with Run, a run); lift and it fades |
| Drag anywhere else | look around |
| A quick tap | use what is under it (a machine, the cradle, the jar, the rabbit), within 4.5 m; in a close view, work the part under it (a near miss still counts) |
| A long press (about half a second) | in a close view: turn a wheel back (the right click) |
| Two fingers tap | the map |
| Icons top right | the Codex, the map, mute |
| The back arrow, top left | only in a close view, the map or the Codex: back |
| The arrow up, bottom right | with Fly: hold to rise (a press jumps) |
| On the map / in the Codex | pinch to zoom, drag to pan, tap an opened sector to fly there / swipe to turn pages |

---

## 3. Every sector, in play order

Gems are counted after each solve. "Lever up = 1, left = high bit"
everywhere unless it says otherwise. Every machine: walk into its
hologram (it turns solid), look at it, press E, click its parts, Esc to
back out. Each one completes by itself the moment it is right (a chime);
wrong just doesn't work.

**The gates.** Seven lessons stand inside a wall of light (section 1).
Each one's **gate machine** stands just outside its sector's seam, a few
meters along it from where the branch comes in, facing out. Solve it: a
chime, then the whole wall drains into the sand in a ripple running both
ways from the gate machine (about 4 s), its brass studs sink, and the wall
is gone for good. The gates are listed below as "Before" their lesson, in
the order the dev panel's "next step" does them (section 7). (Run 31) A
gate machine works **at its turn**, once the lesson before it is solved
(the branch has reached its sector); before that, E, a click or a tap on
it shows the **"not yet"** card: what comes first and which way.

### Act 1: a sunken power station (red crystals)

**1. The Switchboard (sector 1, Ring 1 slice 1).** 198 m due north of the
Gate (step a few meters left or right of the column to see its lantern's
tall beam). *See:* a dark stone and brass panel, 8 brass levers, a glass
orb on top flashing colors (one green = start, then 8 slots: yellow = 1,
blue = 0). *Answer:* the byte **01001001**: levers **2, 5 and 8 up**
(counting 1 to 8 from the left). *Solved:* a chime, the lamp turns green,
a surge of light runs along the sand south through the Gate to the
Pulley. Gems 0.

**2. The Pulley, A (sector 29, Ring 4 slice 5).** 63 m south of the Gate:
walk back 260 m due south, following the surge. *See:* a tall brass frame
with a mirror cube on a chain, 16 notch marks, 4 hooks with weights of 8,
4, 2 and 1 discs, a plaque carved **11**. *Answer:* hang **8, 2 and 1**
(click each weight). The cube rides to notch 11. *Solved:* chime, surges
to B and C. Gems 0.

**3. The West Mirror, B (sector 24, Ring 3 slice 8).** 158 m NNW of the
Pulley (108 m NW of the Gate). *See:* a stone drum with a mirror cube, an
arrow carved in the sand, a 4 lever dial (worth 8, 4, 2, 1, left to
right). *Answer:* dial **3 = 0011** (the two right levers up). Gems 0.

**4. The East Mirror, C (sector 18, Ring 3 slice 2).** 152 m due east of
B (108 m NE of the Gate). *Answer:* dial **10 = 1010** (levers 1 and 3
up). *Solved (the second of B and C):* a surge runs to the Switchboard.

**5. The Switchboard again (its second byte).** 143 m NNW of C. Its
levers drop; the orb shows a faster byte. *Answer:* **01001100**: levers
**2, 5 and 6 up**. *Solved:* the laser fires from the panel's center
light, straight south through the Gate into the Pulley's backstop.

**6. Aim the laser and hold the loop.** At the Pulley: weights **4 and 2**
hung (6; lift the 8 and the 1), A's own dial **5 = 0101**. At B: dial
**9 = 1001**. At C: dial **14 = 1110**. The beam then runs A → B → C →
home into the Switchboard. Leave it **9 s**: everything turns red and
locks with a deep tone. *Solved:* **gem 1**, a prism of brass and glass
rises 7.5 m from the Switchboard's face and splits a second beam, **the
branch**, toward Honeycomb. Gems 1.

### Act 2, Signal: a hive and telegraph works (amber)

From here the branch opens each sector: it lands on the next sector's
receiver (often behind you or high over your head). That receiver's rim
pulses gold until you look at it, and a faint gold glow runs along the
sand under the branch's last leg for 6 s.

**Before 7: Honeycomb's gate, The Closed Loop** (faces west north west).
*See:* a battery of 6 cells on the left, 3 knife switches in the loop
round a glass lamp, and a 4th knife switch standing upright on the right,
straight across the lamp. *Answer:* close the **3 switches in the loop**
(the 2 along the top and the 1 along the bottom); leave the **upright
switch beside the lamp open**. Closing that one too shorts the lamp: it
goes dark and its wire glows hot orange. *Teaches:* a closed circuit, and
a short circuit.

**7. Honeycomb (sector 2, Ring 1 slice 2).** 151 m ESE of the Switchboard.
*See:* a honeycomb wall of 16 hex cells (0 to F, each with 4 lamps),
brass hornets, a console of 8 levers in two groups of 4, a plaque carved
**4C**. *Answer:* levers **0100 1100** (levers 2, 5, 6 up). Gems 1.

**8. The Liar (sector 3, Ring 1 slice 3).** 151 m SSE (198 m due east of
the Gate). *See:* a 4 by 4 grid of stones, parity stones at the row ends
and column feet, 3 example grids. *Answer:* click the stone in **row 2,
column 3** (counting from the top left, 1). The grid slides down. Gems 1.

**Before 9: First Words' gate, Two Lamps** (faces north north east).
*See:* a battery, two glass lamps, three plug links (one lying flat
between the lamps, one upright under the left lamp, one upright over the
right lamp), a carved picture of two bright lamps; it starts with only
the flat plug in: both lamps glow dim (in series). *Answer:* pull the
**flat plug out** and push **both upright plugs in**: the lamps side by
side (in parallel), both bright. All three in shorts the battery.
*Teaches:* series and parallel.

**9. First Words (sector 4, Ring 1 slice 4).** 151 m SSW. *See:* a
telegraph mast, a paper tape of 5 bytes (8 holes across, high bit on
top), a brass typewriter A to Z. *Answer:* type **D R O O L**. Gems 1.
*The Run Stone stands at this pad's front right edge (section 4).*

**10. Ring Lock L (sector 5, Ring 1 slice 5).** 151 m WSW (198 m due
south of the Gate). When this sector opens, **8 bands of light appear on
the Gate column, 13 to 43 m up: 01001100**. *Answer:* turn the letter
wheel to **L** (11 clicks on from A, or 15 back with the left handle).
*Solved:* **gem 2**. Gems 2.

### Act 3, Arithmetic: a clockwork counting house (emerald)

**Before 11: The Abacus' gate, The Coil Bank** (faces south). *See:* 12
brass studs (a 12 V battery), 4 copper coils wound with 8, 4, 2 and 1
turns (8, 4, 2 and 1 ohms) left to right, each with a lever (up: in the
loop; down: a brass bar bypasses it), an ammeter carved **2** at its
target mark. It starts with every coil in (0.8 A). *Answer:* only the **4
and the 2 coils up** (levers 2 and 3 from the left up, 1 and 4 down): 6
ohms, **12 ÷ 6 = 2 A**. Every coil down shorts it (the needle pegs, the
bars glow hot). *Teaches:* Ohm's law, V = I × R.

**11. The Abacus (sector 13, Ring 2 slice 5).** 45 m due north of Ring
Lock L. *See:* three rows of 8 bead rods; rows 1 and 2 fixed (01011011,
00110110). *Answer:* row 3 = **10010001** (click rods to raise beads:
rods 1, 4 and 8). Gems 2.

**12. Mirror Rails (sector 14, Ring 2 slice 6).** 117 m WNW. *See:* 8
lamps reading 01011000, three big levers (left shift, right shift,
reset), a plaque carved **11**. *Answer:* pull the **lever carved with
the right arrow (>) 3 times** (00001011). Gems 2.

**13. The Multiplier (sector 15, Ring 2 slice 7).** 117 m NNW. *See:* a
register carved 00001011, 4 shifted rows, a plaque **×0101**. *Answer:*
drop in **rows 0 and 2** (the top row and the third, their levers on the
right post): the sum reads **00110111**. Gems 2.

**14. The Dark Ring (sector 16, Ring 2 slice 8).** 117 m NNE. *See:* a
ring of 16 marks (−8 to −1 dark), 8 levers, an invert lever (left), a +1
lever (right), a plaque **−6**. *Answer:* the byte **11111010**: set
00000110, pull invert, pull +1 (or set the 8 levers straight). Gems 2.

**15. Take Away (sector 9, Ring 2 slice 1).** 113 m ENE (it stands 4.5 m
west of its sector's middle, off the held loop). *See:* an adding engine
with a plaque **01011001 − 00011101**. *Answer:* row 2 = **11100011**
(−29); the sum reads 00111100 and a brass ball falls into the tray.
Gems 2.

**16. Overflow (sector 10, Ring 2 slice 2).** 121 m ESE. *See:* an
odometer of 8 wheels reading 11111010 (250), 5 weights (16, 8, 4, 2, 1),
a plaque **3**. *Answer:* hang **8 and 1**; it rolls past 255 to
00000011. Gems 2.

**17. The Vault (sector 11, Ring 2 slice 3).** 117 m SSE (153 m due east
of the Gate). No gate. *See:* a great round door, three lecterns with
equations. *Answer:* x levers **0111** (x+0101=1100), **1011**
(x−0101=0110), **0110** (x×0010=1100). The door swings open. Gems 2.
*The Wing Stone stands at this pad's left edge (section 4).*

**18. Ring Lock O (sector 12, Ring 2 slice 4).** 120 m SSW. Its bands,
**01001111**, appear on the column 46 to 70 m up. *Answer:* **O** (14 on
from A, or 12 back). **Gem 3.**

### Act 4, Logic and Light: a glass and optics observatory (violet)

**Before 19: Doors' gate, The One Way Glass** (faces south south west).
*See:* a battery, three glass diodes each with an arrow of light inside
(click one to flip it end for end), two lamps, a carved picture: the left
lamp dark, the right lamp lit. It starts with both lamps lit. *Answer:*
flip **only the upper left diode** (the one feeding the left lamp from
the battery's plus side): the left lamp goes dark, the right stays lit.
*Teaches:* a diode (one way only).

**19. Doors (sector 19, Ring 3 slice 3).** 108 m due north of Ring Lock O
(108 m east of the Gate). *See:* tall glass doors; a console with input
rods A and B cycling 00, 01, 10, 11; three crystals (on A, on B, the
join); the target row **0010**. *Answer:* **A clear, B NOT, join AND**
(click B's crystal once, the join once). Gems 3.

**20. Poppy Field (sector 20, Ring 3 slice 4).** 82 m SSW. *See:* 3 rows
of 4 glass poppies (pressing one flips it and its neighbors), two lit.
*Answer:* press **row 1 col 1, row 1 col 4, row 2 col 3, row 3 col 2, row
3 col 4** (row 1 the far row), any order: all 12 lit. Gems 3.

**21. Truth Stones (sector 21, Ring 3 slice 5).** 82 m WSW (108 m due
south of the Gate, 45 m past the Pulley). *See:* a round stone door with
3 sealed stones, each with A and B levers and a cradle of crystals
(start OR). *Answer:* left **XOR** (1 click), middle **NOR** (3 clicks),
right **AND** (5 clicks). The door rolls aside. Gems 3.

**Before 22: One Crystal's gate, The Lifting Coil** (faces east south
east). *See:* 2 cells with a cell lever between them, 4 levers worth 8,
4, 2 and 1 turns of a copper coil, an iron latch carved **22** (with a
small red **23** beside it: its limit), a pull meter. It starts with no
turns and 1 cell. *Answer:* levers **8, 2 and 1 up** (the 1st, 3rd and
4th from the left; 11 turns) and the **cell lever up** (2 cells): 11 × 2
= **22**: the latch lifts. More than 23 jams it (it rattles and stays
down). *Teaches:* an electromagnet: pull = turns × current.

**22. One Crystal (sector 22, Ring 3 slice 6).** 82 m WNW. *See:* three
boards (targets NOT, AND, OR), every crystal a NAND, feed mirrors.
*Answer:* NOT: both feeds **A**. AND: crystal 1 **A and B**, crystal 2
**both crystal 1**. OR: crystal 1 **both A**, crystal 2 **both B**,
crystal 3 **crystal 1 and crystal 2**. Gems 3.

**23. Half Adder (sector 23, Ring 3 slice 7).** 82 m NNW (108 m due west
of the Gate). *See:* two sockets (CARRY left, SUM right), a carved table
of 4 sums. *Answer:* **SUM XOR** (2 clicks), **CARRY AND** (3 clicks).
Gems 3.

**24. Full Adder (sector 6, Ring 1 slice 6).** 143 m SSW. *See:* four
stations, three carry mirrors (turned away), three lecterns of sums.
*Answer:* **every carry socket OR** (click each until its crystal is
etched 0111) and **all three mirrors linked** (one click each). Gems 3.

**25. The Cipher (sector 7, Ring 1 slice 7).** 151 m NNW (198 m due west
of the Gate). *See:* 4 coded bytes, 8 key levers, a Ring 1 emblem, type
wheels. *Answer:* key **01001100** (Ring 1's byte: levers 2, 5, 6 up):
the wheels read **O P E N**. Its branch goes by a fixed relay mirror out
on the sand. Gems 3.

**26. Ring Lock V (sector 17, Ring 3 slice 1).** 220 m ENE (105 m north
of the Gate, a little west of the loop's line). Its bands, **01010110**,
appear 73 to 91 m up. *Answer:* **V** (21 on, or 5 back). **Gem 4.**

### Act 5, The Machine: an organ and engine hall (ice blue)

**27. The Clock (sector 25, Ring 4 slice 1).** 46 m SSE (61 m north of
the Gate). *See:* a beat lamp pulsing with the Gate (0.75 s), an
escapement and bell, 4 levers (worth 8, 4, 2, 1; the tick is the count ×
1/8 s), a great shutter wheel in the branch. *Answer:* **0110** (levers 2
and 3 up). The wheel lifts and turns in time. Gems 4.

**Before 28: Light Jars' gate, The Little Lever** (faces west north
west). *See:* a small cell with a tiny lever and a small lamp feeding the
transistor's base (a brass can) through a fuse, a big battery of 4 cells
with a knife switch and the big lamp, whose plug hangs loose by two
sockets (the nearer: the collector, the farther: the base), a carved
picture of both lamps lit. *Answer:* the **tiny lever up**, the **big
lamp's plug in the nearer socket** (click the plug: it goes out, then the
nearer socket, then the farther), the **knife switch closed**: both lamps
light. The big current into the farther socket (the base) burns the fuse:
it flares and the plug clacks back out after a moment. *Teaches:* a
transistor as a switch.

**28. Light Jars (sector 26, Ring 4 slice 2).** 42 m ESE. *See:* 8 jars,
a data rail flashing 4 bytes a beat each (01000100, 01010101, 01000101,
01000111, then 4 dark beats), a plaque **45**, a write lever (left) and a
clear lever. *Answer:* pull **write while the rail shows the 2nd byte
(01010101)**: the next beat's byte, **01000101**, is stored. Gems 4.

**29. Addresses (sector 27, Ring 4 slice 3).** 48 m SSE (63 m east of the
Gate). *See:* a memory wall of 8 rows, a 3 lever dial (4, 2, 1), glass
rods from Light Jars. *Answer:* address **110** (left two up). Gems 4.

**30. Instructions (sector 28, Ring 4 slice 4).** 48 m SSW. *See:* a roll
of 6 lines (opcodes punched LOAD, ADD, ADD, JUMP, ADD 8, ADD), a pixel
board, a target board carving the path 1 on 9, 2 on 8, 3 on 4, 4 on 5,
a demo plinth. The drums turn on upright axles, each behind a brass
faceplate with one window; a right click turns one back. *Answer:* **LOAD
9, ADD F, ADD C, JUMP 5, (ADD 8), ADD 1**. Clicks: line 0 nine, line 1
one right click, line 2 four right clicks, line 3 five, line 5 one.
Gems 4.

**Before 31: Loops' gate, The Charging Jar** (faces east south east).
*See:* a battery, a resistor drum and a capacitor drum (1 to 8 each), a
glass jar of light that slowly fills and flashes, and a small beat lamp
in a brass ring fed from the Gate, carved **9**: it flashes every 9
beats. It starts at 1 and 1: the jar flashes every beat. *Answer:* both
drums to **3**: the jar flashes every 3 × 3 = **9 beats**, in time with
the beat lamp; it completes at the next flash. *Teaches:* a capacitor's
charge time, R × C.

**31. Loops (sector 30, Ring 4 slice 6).** 88 m due west (63 m SW of the
Gate). *Answer:* **LOAD 0, ADD 5, ADD F, JUMP 1** (line 1 five clicks,
line 2 one right click, line 3 one click). A bead of light then runs
round its ring of mirrors. Gems 4.

**32. Choices (sector 31, Ring 4 slice 7).** 48 m NNW (63 m west of the
Gate). *See:* a 5 line roll (line 0 LOAD F), step wheels with 4 faces
(1 right, 4 down, C up, F left), hornets on the board, the nest on cell
0. *Answer:* **ADD C** (2 clicks), **ADD F** (1 right click), **jump if
zero to 5** (5 clicks), **JUMP 1** (1 click). The iron shutter lifts.
**Gem 5.**

**33. The Broken Program (sector 8, Ring 1 slice 8).** 151 m NW (it
stands 10° round Ring 1 toward slice 7, its pad with it). *See:* a 10
line roll drawing a broken E, the target board carving an E. *Answer:*
click **line 2's number** (it opens), click its **opcode wheel once**
(3 → 4). **Gem 6.**

**34. Ring Lock E (sector 32, Ring 4 slice 8).** 135 m ESE (63 m NW of
the Gate, 4 m south west of its sector's middle). Its bands,
**01000101**, appear 94 to 106 m up. *Answer:* **E** (4 on, or 22 back).
**Gem 7.** The branch runs into a brass ring round the Gate column.

### The Gate (sector 33): the finale

**35. The gem cradle.** At the Pulley (115 m SSE of Ring Lock E), on a
stone pedestal 2.6 m to the frame's left as you face it from the Gate.
Press E, then **click the cradle 7 times** (one gem each: the count
drops, a socket glows, the crown mirror rides a notch behind the frame;
the 7th takes it over the top beam). Gems 0 (all set).

**36. The processor.** At the Gate's foot on the south east side (58 m
north of the Pulley; 10 m ESE of the Gate's middle). Walk into its
hologram. *See:* a 5 line roll (LOAD, FLASH, jump if zero, ADD, JUMP),
a memory wall of 16 letters (0 E, 1 I, 2 D, 3 R, 4 L, 5 A, 6 W, 7 N, 8 O,
9 S, A T, B H, C V, D G, E K, F U), a flash register. *Answer:* **LOAD 4**
(4 clicks), **jump if zero to 5** (5 clicks or 1 right click), **ADD 4**
(4 clicks), **JUMP 1** (1 click). It completes the beat its run ends.

**37. The word goes up.** A warm beam leaves the column toward the
Pulley at 4.52 m, a beat a bit; off the crown mirror it climbs to the
black cube at the top of the dome. The cube stops, opens like petals; a
jar sinks (26 s) to the sand beside the Gate spot (7 m SSW of the Gate's
middle). **Click the jar**: the note reads only **"♥"**.

**38. The final shot.** Back out of the note (Esc, E or a step): the
camera rises to the top of the dome and looks straight down: the floor
reads LOVE. It holds 8 s and comes back (walking or Esc skips it).

---

## 4. The power ups (optional)

**The Run Stone** (needs First Words open): a carved slab at the front
right edge of First Words' pad (about 4 m from its middle), with a brass
strip punched with 4 bytes (**T U R N**, 8 holes across, high bit on top)
and 3 carved dots, and a round brass plate on the sand in front.
*Answer:* stand on the plate (its rim lights) and **turn round 3 full
times the same way within 20 s** (the mouse, swept steadily; each whole
turn lights one of the plate's 3 lamps). Turning back, stepping off or
taking too long starts the count again. *Done:* the strip's holes glow, a
chime; **Shift now runs** (9 m/s). Its Codex entry appears.

**The Wing Stone** (needs The Vault open; no gate): a carved slab at the
left edge of The Vault's pad, carved **x+0011=1010**, then **x=** and a
row of 4 small stones. *Answer:* light stones **2, 3 and 4** (0111).
*Done:* wings of light unfold from the slab, a chime; **Fly** unlocks:
Space jumps; hold to rise to 14 m and glide; let go to settle. On the M
map, **click any sector you have opened to fly there** (a smooth arc;
locked ones do nothing; it never flies through a wall of light). Its
Codex entry appears.

## 5. The Workbench

At the Gate, on the Gate spot's left as you face north (about 9 m west
south west of it, 10 m SW of the Gate's middle), present from the start.
A long brass and stone table: three upright stone panels on it and a
program roll on its own legs behind its right end, with a little pixel
board on a stand. Look at it, press E. Each tool is a **covered brass
plate** until its lesson is solved:

- **The byte register** (the Switchboard): 8 levers; above them 8 lamps
  (binary), then three windows: **hex** (two digits), **its capital
  letter** (First Words; blank if the byte is no capital, e.g. 01000001
  shows A) and **signed** (The Dark Ring; 11111010 shows −6).
- **The gate bench** (Doors: AND, OR, NOT on A; One Crystal: NAND;
  Truth Stones: XOR, NOR, XNOR): A and B levers with lamps, a crystal you
  click to change its kind (right click: back), its truth table as 4 lit
  squares (A B = 00, 01, 10, 11; two small dots under each say which),
  and the output lamp after =.
- **The 4 bit adder** (The Abacus): two rows of 4 levers, + between
  them, = and 5 lamps for the sum (the carry on the left).
- **The program roll** (Instructions: LOAD, ADD, JUMP; Choices: jump if
  zero; the Gate solved: FLASH): 8 lines, each an opcode wheel (1 to 5)
  and a number wheel (0 to F). It runs a line a beat on the pixel board;
  FLASH lights the 8 lamps on the table in front of the roll with the
  byte at memory address A (the Gate's memory wall: try LOAD 4, FLASH,
  ADD 4, FLASH, ADD 4, FLASH, LOAD 0, FLASH: L, O, V, E).

Everything you set is saved.

## 6. The Codex and the cheat sheet

Press **C** (or the M map's "the Codex (C)" button). (Run 29) Dark smoked
glass in a riveted brass frame (the hint card's look), its title in brass
small caps; brass tabs for Act 1 to 5 and the Gate (the current one lit).
**Every entry** shows its number in play order (1 to 44), its name and its
place as the map has it ("Ring 1 · slice 1"); the extras say where to look
("a carved stone near First Words", "a gate machine by the amber wall"
...). A solved one adds its real name (e.g. "a half adder"), its Codex
line and a small drawing in warm gold lines (a truth table, the 8 4 2 1
weights, the opcodes, a ring's byte as lamps, a gate's circuit); an
unsolved one says **"not yet solved"**, dimmed. The foot: the page arrows,
"solved N of 44", "gems N of 7", "make a cheat sheet", "close"; the help
line "C or Esc closes · arrows turn pages". **"make a cheat sheet"** opens a one page sheet
(three columns) with every entry earned and the reference tables earned
(place values, hex 0 to F, ASCII capitals, the gate tables, two's
complement, the opcodes, "Circuits: Ohm's law" once any gate is solved,
the rings in binary once their bands have shown). **"print or save as
PDF"** opens Brave's print dialog: choose "Save as PDF"; it should fit one
A4 or US Letter page. "back to the Codex" or Esc returns.

---

## 7. The testing tools (the dev switch)

Turn them on with the secret switch (section 1: hold Shift, press ? three
times within 2 s; "dev on"). The dev code downloads only the first time
you turn it on. Everything below is gone again with "dev off" or a
reload. The dev panel sits top left; **the frame meter** shows when the
switch turns on (F hides or shows it).

### The frame meter

Its lines to read: the target and real fps, pacing and missed beats,
**"quality … at …x (step … of …)"**, **"webgl renderer: …"**, **"spider:"**
(its mode and how far it is), **"laser:"** (with the loop held it must say
"ends at switchboard · LOCKED"; "re-aimed" means something went wrong:
tell me what you did just before), **"long frames came from"**, and
**"since landing: late compiles: 0 · late uploads: 0"** (both must stay 0;
if not, the names in brackets say which program: send me that line).

### The "next step" button

At the top of the panel, with a label saying what the next click does,
e.g. **"step 8 of 47: Honeycomb"** (after the last one: **"all done"**,
and the button greys out). **Each click does one step of the whole
game**, in section 3's order:

| Steps | What a click does |
| --- | --- |
| 1 to 6 | 1 the Switchboard, 2 the Pulley, 3 the West Mirror, 4 the East Mirror, 5 the Switchboard's second byte, 6 aim the laser and hold the loop |
| 7 to 41 | the 28 branch machines from Honeycomb to Ring Lock E, each gated sector's **gate** just before its lesson: 7 Honeycomb's gate, 8 Honeycomb, 9 The Liar, 10 First Words' gate, 11 First Words, 12 Ring Lock L, 13 The Abacus' gate, 14 The Abacus, 15 Mirror Rails, 16 The Multiplier, 17 The Dark Ring, 18 Take Away, 19 Overflow, 20 The Vault, 21 Ring Lock O, 22 Doors' gate, 23 Doors, 24 Poppy Field, 25 Truth Stones, 26 One Crystal's gate, 27 One Crystal, 28 Half Adder, 29 Full Adder, 30 The Cipher, 31 Ring Lock V, 32 The Clock, 33 Light Jars' gate, 34 Light Jars, 35 Addresses, 36 Instructions, 37 Loops' gate, 38 Loops, 39 Choices, 40 The Broken Program, 41 Ring Lock E |
| 42 to 45 | 42 the gem cradle, 43 the processor, 44 the word goes up, 45 the final shot |
| 46 | the Run Stone (section 4): Run unlocks |
| 47 | the Wing Stone (section 4): Fly unlocks |

What one click does:

1. If the branch is still growing toward its next receiver, it **grows
   there at once** (the receiver chimes and pulses, the next sector
   opens).
2. It works out **the first step not done yet from your real saved
   progress**: after "reset progress", after any skip, or in the middle
   of a game you played by hand; it never repeats a step.
3. It **moves you to about 3 m in front of that step's machine, on its
   front side, facing it**, looking a little down at it, on free sand
   (never in the column, a machine, past the disc's wall or inside a shut
   wall of light).
4. It **solves the step with its real answer**, so you see the machine
   change in front of you:
   - step 6: A's weights 6 and dial 5, B 9, C 14, and the loop locks at
     once with its gem: the prism stands and the branch reaches Honeycomb;
   - a gate step (7, 10, 13, 22, 26, 33, 37): you stand in front of the
     gate machine, outside its wall; it is solved and its wall drains;
   - the lessons: the machine's answer; its mirror turns (or its door
     opens) and the branch grows on (the next click finishes it at once
     if it hasn't landed yet);
   - step 42: all 7 gems set in the cradle (the crown rides up);
   - step 43: the processor solved (the word starts up the beam);
   - step 44: the cube opens and the jar sinks **at once**: the jar is on
     the sand and **its note's close view opens** ("♥"), wherever you
     stand;
   - step 45 (its label: **"The final shot: close the note"**): **the
     final shot plays** (Esc or a step skips it);
   - steps 46 and 47: each stone done: Run, then Fly unlocks.

So a full walk from a fresh game is: **reset progress**, then 47 clicks.
To check one part, use a skip first (e.g. "skip to Act 4"): the button
carries on from Doors' gate (step 22).

### Play the whole game

Below "next step", **play the whole game** plays the game as a slide
show, from the first step not done, every machine solved by **its own
cheat** (below). For each step:

1. **A glide there**: a smooth flight arc round the column, rising about
   6 m, 2 to 4 s at 1x, turning you to face the machine, landing on its
   front spot (never a jump, never through a wall).
2. **Its close view opens** and holds 1.5 s on the unsolved machine.
3. **Its cheat runs**: one click every 0.45 s at 1x, through the same
   click handlers the mouse uses, so every part moves as if clicked.
4. It **holds 2 s on the completion** (the chime, the solved state).
5. It **backs out and follows the light** for up to 6 s: the surge (Act
   1), the branch growing to its next receiver, a gate's wall draining,
   the new bands up the column (a Ring Lock).

Step 6 glides to the Pulley, the West Mirror and the East Mirror in turn,
then back to the Switchboard to **watch the loop's 9 s red hold**; the
**finale plays at real speed** (the beam, the word a beat a bit, the
crown riding up, the cube's petals, the jar sinking about 26 s, its note
opened, held 4 s and closed by itself, then the final shot); the **Run
Stone** steps you onto its plate and turns the camera three times.

Its controls: **pause / resume** (Esc pauses it too; no other key),
**next** (the rest of this step skipped), **1x 2x 4x**, **stop**. Its
label shows the step it is on. A full play from a fresh game takes about
12 to 13 minutes at 1x (the finale and the note always play at real
speed).

### The cheat button

In **every close view** (every puzzle, every gate machine, the cradle,
the processor, both stones, the jar's note) a small brass **cheat** button
sits at the bottom right. Click it: that machine's click script enters its
real answer **from where it is now** (you may have clicked things first),
one click every 0.45 s, so you see every part move. Timed ones wait for
their moment: the Switchboard's orb byte, Light Jars' write on the right
beat, a program running out, the Loops gate's jar blinking with its beat
lamp, the Run Stone's three turns (it steps you onto the plate and turns
your camera).

### The big map

With the dev switch on, the big map (M, or a click on the corner map)
also has:

- **A thin crosshair** following the mouse, with the **world x and z**
  under it (to 0.1 m: x east, z south; the Gate is 0, 0; the Gate spot
  0, 10).
- **A click jumps you to exactly that spot**, facing north (pushed to the
  nearest free spot only if it is inside the column or a machine or past
  the disc's wall; inside a shut wall: out in front of its gate spot).
  With Fly unlocked, **Shift click** flies you there instead.

Without the switch the zoom and pan work, with Fly a click on an opened
sector flies you there, and without Fly a click on the disc does nothing.
Either way it shows every machine's real footprint (brass, with a short
tick on the side you face it from), the Gate's pieces, the relays, the
stones and the prism (sea-glass), each shut wall in its act's color, the
held loop (red) and the branch (orange) as they are live, the sector names
and states, and you (a pulsing gold dot with your heading arrow).

### The other buttons

| Button | What it leaves |
| --- | --- |
| reset progress | a fresh game (only the Switchboard new, every wall standing, the sun and moon back at their start); you are set back at the start near the far south wall |
| solve this sector | the sector you stand in solved with its real answer (Act 2 on: its mirror turns and the branch reaches on; within 6 m of a shut wall's gate machine it opens that gate); at the Gate it solves the processor; at the Pulley, once the cradle shows, it sets every gem; **within 6 m of the Run Stone or the Wing Stone it does that stone** |
| unlock everything | every locked sector opened (none solved; the walls still stand) |
| skip to the laser | Act 1 solved up to the laser firing (A at 11, B and C on their arrows): aim it yourself |
| skip to Act 2 | Act 1 solved and the loop locked (1 gem): the prism rises and the branch fires at Honeycomb |
| skip to Act 3 end | everything through Mirror Rails solved (2 gems): the branch at The Multiplier |
| skip to Act 4 | everything through Ring Lock O (3 gems): the branch at Doors |
| skip to Act 4 end | everything through Full Adder (3 gems): the branch at The Cipher |
| skip to Act 5 | everything through Addresses (4 gems): the branch at Instructions |
| skip to the Gate | everything through Ring Lock E (7 gems): the branch in the Gate's receiver, the processor's hologram up, the cradle at the Pulley |
| unlock power ups | Run and Fly unlocked (both stones done, their Codex entries) |
| next step | see above |
| play the whole game | see above |
| replay the finale | the cradle full, the processor solved, the cube shut: the word goes up again, the jar sinks, the note plays the final shot again |
| spider off / spider on | the spider robot (and its beam) gone from view, or back (on by default) |
| fire the laser | the laser on or off whatever the progress says |
| aim the mirrors | A, B and C set to the loop's answers (or back to the first puzzles') |

The skips don't unlock the power ups or touch the Workbench (it follows
the lessons solved).

---

## 7b. The rabbit's hints

Click the white rabbit (the center dot on it, within 6 m; E or a click):
it sits up, its ears go up, and a small card of dark smoked glass in a
riveted brass frame shows at the bottom middle of the screen for 8 s, or
until you move or click again. Hints are **free** (no gems) and **never
the answer** (no byte, setting or letter: the Node test checks every one
against the real answers).

**Which hint:** if you stand in a sector whose puzzle (or step) is not
done and is there to do now, **its own hint**: the first click a nudge
(titled "psst…"), the next click the stronger hint ("a bigger hint"),
then the stronger one again. Otherwise **the way to the next step** not
done (titled "this way"): "Head *compass direction*. Look for *what to
look for*." (the last column below). With everything done: "You did
everything! Wander, fly and enjoy the light."

The step numbers are the dev panel's "next step" walkthrough's 47
(section 7). All of them live in `src/progress/hints.js`. **A gate
machine** (its wall still standing: steps 7, 10, 13, 22, 26, 33 and 37)
gives hints about itself when you stand by it, outside its wall: never its
numbers, settings or which way a part goes; the "this way" card for a gate
step points at the gate machine.

| Step | What | Nudge (first click) | Stronger hint (next clicks) | Look for (a way to go) |
| --- | --- | --- | --- | --- |
| 1 | The Switchboard | Watch the orb on top. A green flash means a byte is about to start. | After the green, each color is a bit: yellow means on, blue means off. Copy them onto the levers. | a stone panel with brass levers and a glowing orb on top |
| 2 | The Pulley | Read the carved plaque. The mirror cube should ride up to that notch. | Each weight is worth double the next. Hang only the weights that add up to the plaque. | a tall brass frame with a mirror cube on a chain |
| 3 | The West Mirror | Turn the cube until its mirror points the way the sand arrow points. | The levers count turns in binary, the left lever biggest. Count the turning steps to the arrow. | a stone drum with a mirror cube and an arrow in the sand |
| 4 | The East Mirror | Same trick as the west mirror: line its mirror up with its arrow. | Count how many steps round the arrow sits, then write that count on the levers, left biggest. | another mirror cube on a drum, with its own carved arrow |
| 5 | The Switchboard's second byte | The Switchboard woke up! Its orb has a new, faster byte to copy. | Same colors as before, just quicker. Wait for green, then catch each bit in order. | the Switchboard, its orb now flashing a faster byte |
| 6 | Aim the laser and hold the loop | Bounce the laser home: the Pulley cube, the west mirror, the east mirror, then the Switchboard. | The Pulley's cube must hang at the laser's height. Then turn each mirror toward the next, and wait. | the Pulley, where the laser ends |
| 7 | Honeycomb's gate | The lamp wants a whole loop of copper. Follow the wire round from the battery and back. | Every switch along the loop must close. But a switch across the lamp only gives the current a shortcut. | a brass gate machine by the amber wall round the honeycomb |
| 8 | Honeycomb | The plaque shows a number in hex. Every cell shows a hex digit and its bits. | Find the plaque's digits on the comb. Copy each cell's little lamps onto its group of levers. | a honeycomb wall crawling with brass hornets |
| 9 | The Liar | A stone in the grid is lying! The edge stones say whether each line should be even. | Find the row that breaks its edge stone, then the column. The liar sits where they cross. | a square grid of stones with extra stones round its edges |
| 10 | First Words' gate | The carving shows both lamps shining brightly. Dim lamps are sharing the battery between them. | Give each lamp its own path to the battery, side by side, instead of end to end. | a brass gate machine by the amber wall round the telegraph |
| 11 | First Words | The tape holds letters as holes. Each column of holes is a byte. | A hole means on. Read each column down from its biggest bit at the top, and type its letter. | a telegraph mast, a paper tape and a brass typewriter |
| 12 | Ring Lock L | Look up at the Gate column. New bands of light just appeared on it! | Read the bands top to bottom as a byte, bright means on. Turn the wheel to that letter. | a great brass ring with a letter wheel |
| 13 | The Abacus' gate | The needle shows the current. Each coil you switch in makes the current harder to push. | Current is the push divided by the resistance. Count the battery studs, then pick coils to match the mark. | a brass gate machine by the green wall round the counting frame |
| 14 | The Abacus | The top rows are fixed numbers. The bottom row should hold their sum. | Add like in grade school: start at the small end and carry when a column overflows. | a counting frame with rows of beads |
| 15 | Mirror Rails | The arrow levers slide every bit over at once. The plaque shows the goal. | Sliding the bits toward the small end halves the number. Slide until the lamps read the plaque. | a row of lamps and big levers carved with arrows |
| 16 | The Multiplier | Multiplying in binary is just shifting and adding. Each row is the register, shifted. | Drop in the rows that match the plaque's lit bits. Added up, they make the product. | a register, shifted rows and a plaque with a times sign |
| 17 | The Dark Ring | The dark marks are negative numbers. The plaque wants its minus number as a byte. | Set the plain number, pull the invert lever to flip every bit, then pull the plus lever. | a ring of marks, half of them dark, beside a bank of levers |
| 18 | Take Away | This engine can only add. To take away, add a negative number instead. | Make the number you take away negative: flip all its bits, add the smallest bit, set the row. | an adding engine with a subtraction carved on its plaque |
| 19 | Overflow | The odometer is almost full. Push it past the top and it rolls over! | Work out how far it is to the top, plus the extra to reach the plaque. Hang that much. | an odometer of wheels that is nearly full, with weights to hang |
| 20 | The Vault | Each lectern hides a mystery number. Solve its little equation to find it. | Work backward: undo the adding, the taking away or the doubling, then set each answer. | a great round vault door with lecterns of equations |
| 21 | Ring Lock O | Check the Gate column. A new byte of light glows above the older bands. | Read the new bands top to bottom, bright means on, and find that letter on the wheel. | another great brass ring with a letter wheel |
| 22 | Doors' gate | Each glass arrow lets current pass only the way it points. Match the carved picture. | Trace each path from the battery. Point the arrows so current reaches the lit lamp, not the dark lamp. | a brass gate machine by the violet wall round the glass doors |
| 23 | Doors | The target row lights only for some inputs. Each crystal changes what passes through. | Click a crystal to change its gate. Watch the inputs cycle until the lights match the row. | tall glass doors and a console of crystals |
| 24 | Poppy Field | Pressing a poppy flips it and its neighbors. Can you light the whole field? | Order never matters, and pressing twice undoes it. Fix the field row by row from the far side. | rows of glass poppies, a few of them glowing |
| 25 | Truth Stones | Each sealed stone hides a logic gate. Try its levers and watch when it lights. | Note which lever pairs light each stone, then click its cradle until its crystal matches. | a round stone door with sealed stones and crystal cradles |
| 26 | One Crystal's gate | The latch lifts at its carved pull, never more. Pull too hard and it jams. | The pull is the coil turns times the cells. Find the turns that make exactly the carved pull. | a brass gate machine by the violet wall round the great crystal |
| 27 | One Crystal | Every crystal here is the same gate. Clever wiring makes it act like others. | A crystal fed the same input twice flips it. Chain crystals to build each board. | boards of crystals fed by little mirrors |
| 28 | Half Adder | Adding a pair of bits makes a sum bit and a carry bit. Each socket needs a gate. | In the table, the sum lights when the bits differ, the carry when both are on. | two crystal sockets and a carved table of sums |
| 29 | Full Adder | A carry must pass from station to station. Every socket and mirror plays a part. | A carry comes out if either path makes a carry. Set every carry socket alike, then link the mirrors. | stations with carry mirrors and lecterns of sums |
| 30 | The Cipher | The key flips the coded bytes into a word. You have seen this key before! | The key is the byte you read on the Gate for the outer ring. Set it on the levers. | coded bytes, key levers and little type wheels |
| 31 | Ring Lock V | Another byte of light just rose on the Gate column. Go have a look! | Read the newest bands top to bottom, bright means on, and turn the wheel to that letter. | a brass letter ring standing just off the beam |
| 32 | The Clock | The lamp pulses with the Gate. The tick should land right on its beat. | The levers set the tick in eighths of a second. Count how many eighths fill a beat. | a beat lamp, a bell and a great shutter wheel |
| 33 | Light Jars' gate | The tiny lever opens the way for the big current. That big current must never pass through it. | Plug the big lamp into the path the tiny current controls, never into the tiny lever's own wire. | a brass gate machine by the pale blue wall round the jars |
| 34 | Light Jars | The rail flashes bytes in turn. The write lever stores the byte that comes next. | Find the plaque's byte on the rail, then pull write just before it comes round. | a row of glass jars under a flashing rail |
| 35 | Addresses | Each row of the wall has an address. Find the row holding Light Jars' byte. | Number the rows from the top, starting with the smallest number. Set that row's number on the dial. | a memory wall of rows with a little lever dial |
| 36 | Instructions | The roll is a program. Each line's wheels say what it does and to what. | Follow the target's path cell by cell. Each line should move the little bot to the next cell. | a punched brass roll, a pixel board and a carved target |
| 37 | Loops' gate | The jar fills and flashes. Its blink should keep time with the Gate's little lamp. | The blink waits resistance times capacitance beats. Count the little lamp's beats between its flashes. | a brass gate machine by the pale blue wall round the program roll |
| 38 | Loops | This program should run forever, round and round the carved cycle. | Make the bot step along the carved path, then jump back up so it repeats. | a program roll beside a ring of tiny mirrors |
| 39 | Choices | The bot must reach its nest without landing on a hornet. Some lines can choose. | Arrow wheels pick a direction. A conditional jump can stop the run once the bot is home. | a program roll with arrow wheels and hornets on its board |
| 40 | The Broken Program | The board draws a letter with a mistake. Only a single line is wrong. | Watch which step draws the stray cell. Open that line's number and nudge its opcode. | a long program roll drawing a broken letter |
| 41 | Ring Lock E | Look high up the Gate column: the very top bands are new. | Read the highest bands top to bottom, bright means on, and turn the wheel to that letter. | the last brass letter ring, near the Gate |
| 42 | The gem cradle | Your gems belong in the cradle by the Pulley. Each gem lifts a mirror higher. | Click the cradle for each gem you carry. When it is full, the crown mirror tips over the top. | a stone pedestal with a ring of sockets beside the Pulley |
| 43 | The processor | The processor flashes letters up the column. Make it spell the word the bands spell. | Load a letter's address, flash it, add your way to the next letter, and loop until done. | a brass console with a wall of letters at the Gate's foot |
| 44 | The word goes up | Look way up at the black cube on the dome. Something wonderful is coming. | Wait for the cube to open, then find the glowing jar just south of the Gate column. | the black cube high above the Gate |
| 45 | The final shot | There is a jar on the sand! Click it and read what is inside. | Read the note, then step back out of it, and enjoy the view. | the glowing jar on the sand just south of the Gate column |
| 46 | The Run Stone | The slab's brass strip spells a word in punched holes. Do what it says! | Stand on the round plate and keep turning the same way, quickly, without stopping. | a carved slab with a round brass plate in front of it |
| 47 | The Wing Stone | Solve the slab's little sum to find the mystery number. | Take the added part away from the result, then light the small stones to spell it. | a carved slab with a little sum and a row of small stones |

## 8. The checklist (what to look for)

Tick each line, or note what is wrong (section 9). Run 32's group first,
then Run 31's, Run 30's, Run 29's, Run 28's and Run 27's, then the rest by topic.

### Run 32: on GitHub (check these first)

- [ ] Open **https://github.com/binarydrool/binarydroolgame**. The README shows under the files: "Underboria", what the game is, how to run it (`npm install`, `npm run local`), the stack and the credits.
- [ ] The files are there: `src/`, `public/`, `test/`, `tools/`, `docs/`, `GAME_DESIGN.md`, `SUMMARY.md`, `TEST_GUIDE.md`, `package.json`. No `node_modules`, `dist`, `.cache`, `media` or `artifacts`.
- [ ] Open **`public/audio`**: its **10 pieces**, `underboria-01.m4a` to `underboria-10.m4a`, about 12 MB each.

### Run 31: the gates unlock in order, and say when they're not ready (check these first)

Start a fresh game (section 1, step 5). The first gate machine is Honeycomb's, by the amber wall about 75 m southeast of the Switchboard.
- [ ] **Before its turn**: walk up to a gate machine before you have done what comes before it (Honeycomb's at the very start, or any later gate). Put the dot on it from about 3 m: **it glows and the ring forms round the dot**, as on any machine.
- [ ] **Press E (or click)**: no close view. A **soft dull tick**, and the brass hint card (the rabbit's card: the same look, size and place) titled **"not yet"**, one plain line such as "This gate wakes when the beam reaches the honeycomb. First: the Switchboard. Head northwest." Check that "First:" names what you really have to do next, and that the way points to it. Never a number, a setting or a letter.
- [ ] The card goes away after about **8 s**, as soon as you **walk** a step, or at your **next E or click** (on anything, or on nothing).
- [ ] **At its turn** (the lesson before it solved; the branch has reached its sector): the same machine's **first E or click opens its close view**. Click its parts, solve it: the chime, and its wall **drains into the sand**. Walk in.
- [ ] Do this **for all 7 gates**, in play order (Honeycomb, First Words, The Abacus, Doors, One Crystal, Light Jars, Loops), coming at each machine from the side you arrive on and from its other sides: the dot always finds the gate machine itself (never stuck on the wall of light behind it).
- [ ] **Other machines before their turn**: after the Switchboard's first byte, aim at the Switchboard before both mirrors are set: "not yet", "This machine wakes again later. First: the Pulley. ..." (or whatever comes next). At the Gate, before you walk into the processor's hologram, aim at it from 4 m: "This machine is still asleep. Walk into its light to wake it."
- [ ] **On a phone or a tablet** (section 1b): a tap on a gate machine before its turn shows the same "not yet" card; at its turn a tap opens it, and taps (a long press turns a drum back) solve it.

### Run 30: the spider leads you into a dead end

Play with the walls still standing (a fresh game, or early on). With the dev switch on, the frame meter's "spider:" line names what it is doing (leading, at the dead end, darting).
- [ ] **Chase it**: walk (or jog) straight at the spider from 20 to 30 m. Within about 1.5 s it stops just fleeing and **leads you**: it scuttles off ahead of you, 10 to 18 m in front, looking where it goes and glancing back at you now and then, never through a wall of light. It heads for a dead end ahead of you (a corner of a wall, where two walled sectors touch at a corner, or where a wall meets the disc's far wall), never one behind you.
- [ ] **Fall behind** (stand still, or turn away): it stops and **waits**, facing you, its red beam on you, until you come on.
- [ ] **At the dead end** it gets there before you, turns and **watches you come**, still, its red beam on you.
- [ ] **Walk in after it**: within about 14 m it **darts past you** (fast, along the dead end's wider side), never within about 4 m of you, never through you, a wall or a machine, stops 20 to 25 m outside the dead end's mouth and watches you from there, its beam on you. Then it spies as before; chase it again within 20 s and it just flees.
- [ ] **Corner it on purpose**, in a wall's corner, where two walled sectors touch (The Abacus and One Crystal, or Doors and Light Jars), against the disc's far wall, between a machine and a wall: it is **never stuck** (never standing still more than a second while you press it); it slides along what pins it or darts past you, and only if truly walled in (a wall on one side, a beam on the other, you in the way) it slips quickly under the beam.
- [ ] **It never vanishes in view**: corner it and glance aside and back, again and again: it is always still there, or visibly running off. It only pops in or away far from you (16 m or more) and out of your view.
- [ ] **Every wall drained** (late in the game): chasing it just makes it flee, as before.
- [ ] No hitch when a gate machine is solved and its wall drains (the spider's dead ends are worked out again then, in a few milliseconds).

### Run 29: the beams, the Codex, the music, phones and tablets

**The beams:**
- [ ] **No red dot on the sand** any more. Find the spider (15 to 30 m off) and let it watch you: a **soft red beam** fades in from its main lens toward your chest (about 1.2 m up), ending a little short of you (about 0.8 m), never into your eyes; it fades out when it creeps, scuttles or flees. Walk, jog, run and fly: it follows your chest. A machine, the Gate column or a wall of light between: the beam stops there. Gone in the final shot and with "spider off".
- [ ] **Its lenses** glow a soft red (no more cold blue), readable in the dark from about 40 m.
- [ ] **The lasers in a fog bank**: the held loop, the branch and the finale beam each read clearly as a soft, full beam of light in the water where a bank lies along them (fuller and a little wider than before, about 1 m either side, still soft and round, brightest at the beam, no flicker, never a solid tube); in clear water only the thin core and glow. The finale beam stays warm white gold. The spider's beam has the same look, thinner and fainter.

**The Codex:**
- [ ] Its look (section 6): smoked glass in a riveted brass frame with filigree corners, a warm inner glow, the title in brass small caps, gold serif text, brass tabs with the current one lit, brass buttons with a soft hover, the drawings in warm gold lines. No parchment.
- [ ] Every entry numbered 1 to 44 in play order, with its name and place ("Ring 1 · slice 1") matching the map; unsolved: "not yet solved", dim, nothing that gives the answer; solved: its real name, line and drawing. The gate machines say "a gate machine by the amber (green, violet, pale blue) wall", the same words as the rabbit's hints; the stones and Act 1's extras say where to look. The foot reads "solved N of 44" and "gems N of 7".
- [ ] The cheat sheet's window and buttons match; the printed page is still dark ink on white, one page on A4 and Letter.

**The music:**
- [ ] It pauses whenever you leave: another tab, another app or window (click outside the browser), the window minimized, the screen locked; and plays on **exactly where it stopped** when you come back. Muted, it stays silent when you come back.
- [ ] Reload after a few minutes: it starts again where it was (within about 10 s).
- [ ] Let it play past a piece's end (about 21 minutes; or come back to it later): no gap, no click, no jump at the join.

**Phones and tablets** (section 1b, `npm run phone`):
- [ ] Landscape and portrait both play; no scroll, bounce or zoom; the icons clear of the notch and the home bar; close views pull back so the machine fits when held upright.
- [ ] The move ring under the left thumb (walk; near its edge a jog), looking with the other thumb (smooth), tapping things, a long press turning a wheel back, the back arrow, two fingers for the map, pinch and pan on it, swiping the Codex, the rise arrow with Fly.
- [ ] It feels smooth; the hint card, the notes and the Codex fit the screen; no "make the window bigger" note.
- [ ] On the Mac nothing changed: the mouse, the keys, the dot and its ring, the mute button bottom left.

### Run 28: silent spider, through the orbs, early music, backing out

- [ ] **The spider is silent.** Stand within a few meters of it while it
  walks, creeps and scuttles: no whir, no sound of any kind from it. (Run
  29: its red dot replaced by its beam, its lenses red.)
- [ ] **The sun and the moon never stop you.** With Fly, rise to the top
  and glide straight under and past the sun, then the moon (over Ring 2):
  nothing slows or stops you, nothing pushes you; the ceiling there is the
  same as anywhere. A map flight past one is never stopped either.
- [ ] **The music starts as early as the browser allows.** Reload: if the
  browser allows it, the music fades in softly as the black lifts. If not,
  the very first click, key (W or an arrow too), touch or wheel starts it
  (the first click to look round does). Only one copy ever plays (keep
  clicking and pressing keys: no second, louder layer). Mute it and reload:
  nothing plays, not at landing, not at a click. Switch tabs: it pauses,
  and plays on when you come back.
- [ ] **Backing out of a close view.** At several machines (an Act 1 one,
  an Act 2 to 5 one, a gate machine, the cradle, the processor, a stone,
  the Workbench), click to enter the close view from off to one side, then
  back out with Esc, then with E, then with a step: each time you glide
  straight back out along the view's line (never back to where you
  clicked from) and end about 2.6 m in front of the machine at eye height,
  still facing it, standing on free sand (never inside the machine, the
  column or a wall). The glide in is as before.
- [ ] **The jar's note**: closing it the first time still plays the final
  shot; after it you end in front of the jar, facing it.

### Run 27: the dev switch, the spider, frosted crystals, the map, the music

**The dev switch:**
- [ ] A fresh load on localhost: no dev panel, no frame meter (F does nothing), no cheat button in any close view, no crosshair or exact jump on the big map, no "play the whole game". (A player's Fly map flight still works.)
- [ ] Hold Shift and press ? three times within 2 s: a tiny brass "dev on" note for about 1.5 s, and the panel, the meter (with its "since landing: late compiles: 0 · late uploads: 0" line), the cheat buttons, the crosshair and exact jumps all appear. Again: "dev off", all gone. It works with the mouse locked and free; slower than 2 s, or another key between, does nothing.
- [ ] The first "dev on" only: Brave's Network tab shows a small `DevTools-….js` chunk (about 13 kB) download then, not at page load.
- [ ] A reload with the switch on: it is off again. `?play`, `?perf`, `?dev` and `?states` on the address change nothing.

**The spider and the creatures:**
- [ ] **It never vanishes while you can see it**: watch it for a while and chase it. It only pops away when both where it was and where it lands are well off your screen (20° past its edge) or deep in the fog (past about 46 m); otherwise it runs off on foot. Chased into a corner it may come a little nearer than 10 m for a moment rather than pop.
- [ ] (Run 29: its laser dot is gone; its beam toward you is checked in the Run 29 group.) No glow cast on anything by it, no tone, no damage.
- [ ] The rabbit, the jester and the spider never pass through a shut wall of light and never show up on its far side from you.
- [ ] **The jester's lead** (chase him): his way keeps about 4 m off every shut wall; near the machine he steps aside from its far side, 4 m off any wall.

**The look:**
- [ ] **Every crystal is frosted prism glass**: a satin, frosted surface (the water behind it blurred and milky), a soft sheen (no sharp mirror highlight), an iridescent rainbow inside that shifts as you move, softly bright edges, a soft inner glow, only a faint tint of its act's color. The light it casts on the sand and machines is still its act's color.
- [ ] **The big map** (M): its title reads "Underboria". A click outside the map (the dark round it, the gap between the disc and the side panel, the corners round the round disc) closes it and locks the mouse to look. A drag that starts on the map and ends outside it does not close it.
- [ ] **Brass and smoked glass**: the big map's side panel, the Codex's "make a cheat sheet" button and the cheat sheet's window look like the hint card (a riveted brass frame, filigree corners, brass small caps titles, gold serif text, brass buttons with a soft hover). The printed page is still dark ink on white and fits one A4 or Letter page.

**The music and the mute:**
- [ ] The music never plays on the loading screen; it starts at landing if the browser allows it, else at your first gesture (Run 28), fades in over about 4 s to a soft volume, and goes on from piece to piece, looping (Run 29). Switch to another tab: it pauses; come back: it plays on.
- [ ] **The mute button**: a small round brass button (28 px) with a glass face and an engraved speaker, bottom left, never covering the corner map or a close view's note; a glow on hover. A click mutes everything (music and effects; a thin slash across the speaker); again unmutes. It is remembered after a reload. It can be clicked whenever the mouse is free (in close views, on the map, in the Codex), and clicking it never locks the mouse.

### Speed (with the dev switch on, watching the meter)

- [ ] **No late compiles or uploads**: walk about for 15 minutes (several sectors, the Gate's area, a machine or two solved, a map jump, the map and the Codex opened, the finale): "late compiles: 0 · late uploads: 0" the whole time. If not, send me that line (no name should say "unnamed").
- [ ] **No long frames** while walking: "long frames came from" shows no "building a shader", no "uploading a texture" and no frames of a second or more.
- [ ] **The frame rate** on the 2018 MacBook Pro (Intel UHD 630): it holds **60 fps at 1x high in open sand** and at least **0.85x at the Gate**; it never drops to 30 fps. Note the quality and draw scale after 5 minutes in open sand and 2 minutes at the Gate (facing north, south and toward the Workbench). Walk out past 45 m after a step down at the Gate: it should step back up within about 20 s of smooth frames.
- [ ] Brave hides the GPU: right after landing the meter reads "quality high at 1x"; "webgl renderer:" names the game's own GPU (Intel or Radeon?).
- [ ] Speed near the biggest machines (the processor, the Workbench, The Broken Program, The Cipher).
- [ ] **The loading animation** (reload with the Network tab's throttling): the brass ring of 8 lamps counting in binary (the top lamp the highest bit, going clockwise), the pale gold pulse, the drifting 0s and 1s, from the very first moment, until it fades with the black; nothing left after, no frame drop at the fade.

### Everywhere

- [ ] Brass, stone and the reflections are neither too dark nor too bright; steam reads as vapour, not glow.
- [ ] Carved letters and digits everywhere look smooth and rounded with a slight bevel, never boxy.
- [ ] **The pointer**: E works from about 4.5 m on every machine, the cradle and the jar; aiming past a near machine never picks the one behind it. With the dot on something usable, a soft breathing ring forms round it, small at 4.5 m, growing smoothly to about 3 times as wide at 1 m; off anything usable, the plain tiny dot.
- [ ] The branch at 2.9 m: you can find it coming in over your head at each machine. When it lands on a new receiver, the rim pulses gold until you look at it and a faint gold glow runs along the sand under the last leg for about 6 s. A far leg's red glow on the sand never pops in.
- [ ] Ambient life (wisps, bubbles, motes) wakes as you come near a sector, not suddenly.
- [ ] Puzzles complete the moment they are right, even while you are just trying things (by design).
- [ ] **The elements by ring**: from the Gate out to the edge: Ring 4 fire (ash dark sand, ember cracks breathing, hot vents with shimmer and sparks, charred rocks), Ring 3 air (pale silvery sand, bubble columns, jellyfish), Ring 2 earth (darker sand, pebbles, boulders, fossils, roots, falling silt), Ring 1 water (blue green sand, ripples, kelp, shells, coral, current motes); soft blends at the borders. No prop on a pad, in a beam, or in the view north from the start or the Gate spot; none pops in or out (they shrink away at 70 m). At medium and low quality the sand loses its ripples, pebbles and ember cracks.
- [ ] **The hills**: dunes and hills up to about 4 m between the pads; every pad flat; the Gate's area gentle; the sand stays low under the red loop and the branch; walking up and down feels smooth. Nothing floats or sinks (relay masts, Addresses' rods, crystals, lanterns, grass).
- [ ] **Drifts and shadows**: sand banked softly against every machine's, lantern's and stone's base; darker sand round each machine; the harlequin band (red and black diamonds, or the act's lamp color, with brass lines) round every machine's stone base; small brass bells swinging on every lantern.
- [ ] **The crystals** breathe slowly (never flash) and light the sand and machines near them; each sector has 2 or 3 extra clusters spread across it (never on a pad, in a beam, in a view north, on a machine or a wall). The world stays dark.
- [ ] **Fog banks**: slow drifting banks across the disc, thicker low by the sand, thinning above about 6 m, thinner near the Gate; walk through one and the far machines fade sooner, then clear.
- [ ] **The lasers in the fog**: where a bank lies across the held loop (1.92 m up) or the branch (2.9 m up), a red shaft of scattered light shows round the beam: brightest at the beam, a soft halo out to about 1 m (Run 29: fuller), no flicker, a little stronger looking along the beam, visible from about 5 m to 120 m. Right under a beam, no red wash over your eyes. In clear water only the thin core and glow. The finale beam's shaft is warm white gold (one look for every beam). It must look real, never a solid tube.
- [ ] **The map marker**: on the corner map and the big map you are a bright pulsing gold dot with a ring pulsing out and your heading arrow, on top of everything. The big map's zoom is smooth round the mouse to 8×, a drag pans, a short drag never counts as a click; names readable at every zoom; the loop and branch lines match the beams.

### The sun and the moon

- [ ] A fresh game: a small warm yellow sun (about 3 m, a soft glow) 18 m up to the south over Ring 2, between you and the Gate; a pale blue white full moon (about 2.5 m) across the Gate to the north.
- [ ] Both go round counterclockwise (on the map: south → east → north → west): the sun once an hour of play, the moon a little slower, falling behind. Its lit side faces the sun; it wanes from full; together with the sun it is new and dark. (A whole cycle is about 29.6 hours of play.)
- [ ] Their light: soft warm from the sun, pale blue from the moon (by its phase), reaching about two sectors, never bright. Their glow fades softly in the fog.
- [ ] Reload: they are where they were. "Reset progress" puts them back. They dim away during the final shot and come back after.

### The walls of light and the gate machines

- [ ] **From the start** (a fresh game, then the big map: each walled sector outlined in its act's color): walls round all 7 gated sectors on every seam (both slice lines and both ring edges; none along the disc's edge), even before their sectors open.
- [ ] **Their look**: a thin continuous sheet of light about eye height (1.8 m), translucent; a brighter thin line along its top; slow streaks rising through it; a soft ripple along it; a glowing line on the sand at its foot; small brass studs. Never a solid slab; up close its body dims. Under a beam it dips to stay 0.3 m under it. A faint crackle right next to one.
- [ ] **No way through**: walk, jog, run and fly (any height) at a wall straight and at a slant: it stops you. A map jump into a walled sector lands you outside, in front of its gate spot; a map flight never crosses one; "next step" stands you outside. The pinch points (section 1) have no way between.
- [ ] **Each gate machine** (section 3, "Before" each walled lesson): readable, every part easy to click, current running as light along its copper wires, a shorted wire glowing hot orange; it completes by itself with a chime; the wall drains from it both ways (about 4 s), the studs sink; reload: that wall is gone for good.
- [ ] The rabbit by a gate machine gives its own two hints (section 7b); the Codex gets the gate's entry and drawing; the cheat sheet gets "Circuits: Ohm's law" and still fits one page.

### The creatures

- [ ] **The rabbit**: soft white with a faint rim of light, pink inner ears, dark eyes. While you walk it stays 3 to 15 m from you, mostly behind or beside you (never straight ahead in your path); every few seconds a little play, never the same twice in a row: sniffing a crystal cluster or a lantern's foot, chasing a drifting bubble, digging (a puff of sand), a loop round you or a prop, rolling on its back, grooming, a binky. Leave it behind: it bounds back; after a jump or a flight it pops in nearby, out of view. Stop: it plays on near you or sits facing you about 3 m off, never under the center dot while you aim at a machine. Never in a close view or the final shot.
- [ ] **Its hints**: click it within 6 m: it stops, sits up, ears up, and the card shows (a brass small caps title, warm gold serif text) for 8 s or until you move or click. The hints in section 7b read well and never give an answer away.
- [ ] **The jester**: about 1.5 m, a clockwork body with ball joints, worn red and black velvet, a porcelain face, a cap with three bouncing bells, his key turning; a real gait, a light skip now and then, smooth turns. Usually 12 to 35 m from you, often crossing ahead; he fiddles at a machine's side or back (sparks, a tiny tick near), juggles three brass balls, peeks from behind a machine. Walk at him: he skips away before you get within 8 m. Never in a beam, on a machine's front, through a machine or the column, or in the view north from the Gate spot; gone in the final shot.
- [ ] **He leads you**: walk at him for about 1.5 s within 30 m: he skips off ahead toward your next machine (or its gate machine while its wall stands), 9 to 16 m ahead, glancing back, round the walls. Fall more than 25 m behind: he waits, juggling. Near the machine he steps aside (6 to 10 m off your way) and juggles. Once everything is done he only skips away. With every wall shut, follow him across the disc for a while: he never walks into a wall.
- [ ] **The spider's look**: dark gunmetal plates with fine panel lines and worn bright edges, a faint cold rim light, 8 jointed legs with hip and knee drums and pistons, a cluster of lenses glowing a small soft red (Run 29; readable in the dark from about 40 m, fading out deep in the fog). About 1.2 m tall, 2.4 m across; clearly modern, not steampunk. Its gait: legs in two alternating sets, planted feet never sliding, the body bobbing a little; silent (Run 28).
- [ ] **The spider spies**: usually 15 to 30 m from you, often at the edge of your view, peeking from beside a wall of light, a machine, a lantern or a hill, or beyond the jester as you see him (now and then it glances at him), its head turning to track you. In the middle of your view it stands still; walk at it and it scuttles off at about 12 m (never within 10 m, but darting past you: Run 30), and keep closing on it and it leads you into a dead end (the Run 30 group). With you in the Gate's area it waits at the area's edge where you can see it. Never in a beam's way, on a machine's front, inside a wall or in the view north from the Gate spot. After a map jump or a flight it walks or pops in 22 to 30 m away, out of view.

### The Gate and the Gate spot

- [ ] **The column as a ray of light**: from each Ring Lock (L at 197 m) and from across the disc it reads as one tall ray; a lit bit a brighter, warmer stretch; a dark bit just the ray's own light; only a very faint seam between bits, enough to count 8. The O, V and E bands sit on the column (its look holds to about 108 m), never floating. Near the Gate the bands glow warm in the column's own clouds, no dark rings, no rim past its sides; no pop walking in or out.
- [ ] **The processor's flashes**: each byte rises up the column as 8 soft pulses (lit bits bright, dark faint), each about 1.5 m tall, brightening in, travelling up and fading; no hard circles.
- [ ] **The receiver ring**: a slim brass band with a narrow glass strip, glowing warm red softly only where the branch lands, on four fluted brass struts from the collar at the column's foot (clamps, a gear pair and a turnbuckle each), none in a beam's way. The brass pipes near the Gate stay brass with the loop held.
- [ ] The rocks, grass and ruins round the Gate leave the view north, the processor, the jar and the Workbench clear. At the Gate spot the laser passes about 22 cm over your eyes on its way to A.
- [ ] The processor 9.6 m out from the column, its low glass rods running to the collar at the column's foot, looks built round it. The Workbench and the processor vanish past 40 m, their lamps and digits past 15 m: not noticed while playing?
- [ ] The Workbench: on your left at the Gate spot; every tool a covered brass plate until its lesson, then appearing; its readouts (hex, letter, signed; the gate bench's 4 squares; the adder; the roll and FLASH) match the levers.
- [ ] The start (a fresh game): near the far south wall, on open sand, facing the Gate, nothing in your view, the rabbit beside you, the first hint pointing north to the Switchboard.

### Act 1

- [ ] The Switchboard's orb colors read clearly; its close view frames the levers. The prism (7.5 m from the panel) doesn't crowd it.
- [ ] The Pulley's plaque 11 (it hangs beside the frame), the cube riding, the chain, the gauge.
- [ ] B's and C's sand arrows are easy to read.
- [ ] The loop's 9 s red hold and lock feel right; the locked loop stays locked (the meter's "laser:" line says LOCKED all game).

### Act 2

- [ ] Honeycomb's hex cells' lamps are big enough; the branch goes a little into the hex crystal's glass before it turns.
- [ ] First Words' typewriter keys are easy to click.
- [ ] The Gate's L bands read from Ring Lock L, 197 m away.
- [ ] The Liar's shutters slide (its mirror never turns: by design).

### Act 3

- [ ] The Vault's close view: the lectern levers are easy to click; its equations read. Take Away's two line plaque reads.
- [ ] The Dark Ring's flipping shutters look right; Overflow's wheels rolling 9 a second feel right; The Multiplier lights its carry lamps only when a row drops in.
- [ ] Sector 9's ambient life centers on the loop's line, not on Take Away.

### Act 4

- [ ] One Crystal's feed mirrors and the Full Adder's carry crystals are easy to click; One Crystal's rods crossing over other crystals reads OK.
- [ ] Doors' two lamp rows are readable from its close view; the glass cases (brass edges, no panes) look right.
- [ ] Truth Stones gives no "this cradle is right" lamp (by design): fair?
- [ ] The Half Adder's and Full Adder's sum plaques read.
- [ ] The Cipher's relay mirror on the open sand looks deliberate.

### Act 5

- [ ] The Clock's beat is in step with the Gate column's pulse.
- [ ] Light Jars' bead runs round the outside of each jar; a write lands on the right byte even if you walk off straight after the pull.
- [ ] Addresses' 8 glass rods over the sand from Light Jars show (within 70 m).
- [ ] **The drums** (every program machine, the processor, the Workbench): each behind a brass faceplate with one window showing only its front digit (an odometer), a faint glint on the glass; the narrow digits read at 2.5 m; clicks work.
- [ ] The target boards' step digits read; the bot standing out of the board like a magnet piece looks OK.
- [ ] A sting reddens the machine for 2 beats and buzzes (in the close view); a right program completes and chimes even if you walk away (by design).
- [ ] Choices' frame and its lifted shutter; Ring Lock E's mirror, struck at a grazing 4.5°, doesn't look edge-on and wrong; The Broken Program's moved pad looks natural.

### The finale

- [ ] Once the processor is solved: a soft gold chime, and the corner map's Gate pulses gold until the cube opens; once the jar lands its glow pulses and the corner map shows a small jar mark until you read the note.
- [ ] The cradle's 7 clicks, the crown riding up and over the top beam; the crown's chain's lower end doesn't look ragged.
- [ ] The finale beam at 4.52 m, only 0.4 m over the Pulley's work lamp rod; the red spot on the top beam before the crown is up.
- [ ] The cube's edges are iridescent (oil slick colors shifting with your view), not yellow; its petals at the edge of the final shot's view.
- [ ] The jar's note reads only "♥". LOVE reads clearly from the top of the dome (the elements, the sun and the moon step back).

### The power ups, the Codex, the sheet

- [ ] The Run Stone's strip reads as TURN to someone who knows ASCII; its plate lamps light one a turn (turn with the mouse while standing on the plate); 3 turns unlock Run; Shift then runs.
- [ ] The Wing Stone's wings unfold; Space jumps, holding rises to 14 m, you glide and settle; you can't fly through the column, a machine or a wall (a machine's walk-round circle reaches up at every height, which may feel like an invisible wall in the air).
- [ ] With Fly, an M map click on an opened sector flies you there in a smooth arc and lands you by its machine; a locked one does nothing.
- [ ] The Codex: its brass and glass look, the numbered entries with their places, "not yet solved", the drawings, the page arrows, "solved N of 44" and the gems (Run 29 group); C and Esc close it; walking stops while it is open.
- [ ] The cheat sheet fits one page in Brave's print preview on both A4 and Letter; "Save as PDF" gives one page.

### The testing tools (dev switch on)

- [ ] "next step" from a fresh game: 47 clicks play the whole game; each one lands you facing the right machine, close enough to use it, never inside a shut wall; the label always names the next step; each gate step drains its wall.
- [ ] After a skip or a hand solve, "next step" carries on from the first step not done, never repeating one. Step 44 opens the jar's note at once (the label then reads "step 45 of 47: The final shot: close the note"); step 45 plays the final shot.
- [ ] **The cheat button** in every close view enters the answer one click every 0.45 s from where the machine is now (try it after a few wrong clicks).
- [ ] **Play the whole game** from a fresh game: glides (never jumps), close view, hold, cheat, hold, follow the light (a wall draining after each gate); the loop's 9 s hold and the finale at real speed, the note opened and closed by itself; pause / resume (and Esc), next, 1x 2x 4x, stop.
- [ ] The big map's crosshair x and z, and a click landing you exactly there (facing north); the footprints match the machines where you land.
- [ ] **Saves**: an older save (versions 10 to 15) loads with your progress; a shut gate's wall stands round its sector.

## 9. Reporting a problem to me

For each problem, note:

1. **Where**: the sector (its name or number from the map), or "the Gate",
   and roughly where in it (which side of the machine).
2. **What you did** just before (the clicks, or "walked in from the
   north").
3. **What you saw**, and what you expected.
4. **A screenshot**: Cmd+Shift+4 (it lands on the Desktop as "Screenshot
   …"); tell me its file name. With the dev switch on, the screenshot
   also shows the frame meter. On a phone or a tablet: its own screenshot
   (on an iPhone, the side button and volume up together), and say which
   device, which browser and which way you held it.
5. If it was slow: turn the dev switch on (Shift and ? three times) and
   copy the meter's lines.
6. Whether the dev switch was on, and whether you used a skip button
   first.
