# Test guide: playing the whole game, start to finish

Written in Run 16 for a full play test on a 2018 MacBook Pro in Brave.
Every answer below is proven by the Node tests; how things look and feel
is what this guide asks you to check. Compass directions: **north is
straight ahead of where you land** (the full map is north up). Distances
are walking meters; at a walk (3.2 m/s) 150 m takes about 45 s, at a jog
(Shift) about 30 s, and with Run (after the Run Stone) about 17 s.

---

## 1. Starting it

1. In Terminal, in the project folder: `npm run local`. It builds the
   game (about a second) and serves it at **http://localhost:4173**.
   Leave that Terminal open while you play; Ctrl+C stops it.
2. Open **http://localhost:4173/?play** in Brave for a clean player run
   (no dev panel, no map jumps, the frame meter hidden; F still shows it).
   Plain **http://localhost:4173** has the dev tools (section 7).
3. In Brave, make sure hardware acceleration is on
   (brave://settings/system, "Use graphics acceleration when available").
   The window must be at least 900 × 600.
4. **A fresh start**: the save lives in the browser (localStorage, one
   key). `?play` has no reset button, so to start over either open the
   plain address once and press **reset progress** in the dev panel, or
   clear the site's data (the lock icon in the address bar → Site
   settings → Clear data). An old save (from Run 15 or before) starts a
   fresh game by itself.
5. (Run 22) While the world builds the page shows **a small brass ring of
   8 bit lamps counting up in binary** on the black, a soft pale gold
   pulse breathing in its middle and a few 0s and 1s drifting round it
   (no words). Then it fades out with the black and **you stand near the
   disc's far south wall** (207 m south of the Gate, a little west of due
   south, on open sand), facing north toward the Gate: its column of
   light far ahead. Click once to look around. The first walk is long:
   the Switchboard is across the whole disc, about 400 m north (Shift
   jogs). **The Gate spot** (10 m south of the Gate's middle, where
   Runs 8 to 21 began) keeps its name below: the jar lands beside it, the
   Workbench stands on its left.

## 2. The controls

| Input | What it does |
| --- | --- |
| Click | lock the mouse and look around (the first click) |
| Mouse | look |
| W A S D or the arrows | walk (a step also backs out of a close view) |
| Shift | a light jog; with **Run** (the Run Stone) it runs |
| Space | with **Fly** (the Wing Stone): jump; hold to rise (to 14 m) and glide; let go to settle back down |
| E or a click | use what the center dot is on (within 4.5 m; Run 20: a soft ring round the dot shows it, bigger the nearer you are): a machine's close view, the cradle, the jar |
| Click (in a close view) | work the part under the mouse; the note at the bottom says what |
| Right click (or Shift click) | in a program machine's, the processor's or the Workbench's close view: turn a wheel (or the Workbench's crystal) back a face |
| Esc, E or a step | back out of a close view |
| M, or a click on the corner map | the full map (Esc or M closes it). Run 17: the **mouse wheel zooms** (the whole disc down to 8×, round the point under the mouse) and **a drag pans**; with Fly, click an opened sector to fly there; its "the Codex (C)" button opens the Codex |
| C | the Codex (C or Esc closes it; the arrow keys turn its pages) |
| F | show or hide the frame rate meter |

---

## 3. Every sector, in play order

Gems are counted after each solve. "Lever up = 1, left = high bit"
everywhere unless it says otherwise. Every machine: walk into its
hologram (it turns solid), look at it, press E, click its parts, Esc to
back out. Each one completes by itself the moment it is right (a chime);
wrong just doesn't work.

### Act 1: a sunken power station (red crystals)

**1. The Switchboard (sector 1, Ring 1 slice 1).** 198 m due north,
straight across the Gate (step a few meters left or right of the column
to see its lantern's tall beam). *See:* a dark stone and brass panel, 8
brass levers, a glass orb on top flashing colors (one green = start, then
8 slots: yellow = 1, blue = 0). *Answer:* the byte **01001001**: levers
**2, 5 and 8 up** (counting 1 to 8 from the left). *Solved:* a chime, the
lamp turns green, a surge of light runs along the sand south through the
Gate to the Pulley. Gems 0.

**2. The Pulley, A (sector 29, Ring 4 slice 5).** 63 m south of the Gate
(behind where you landed): walk back 260 m due south, following the
surge. *See:* a tall brass frame with a mirror cube on a chain, 16 notch
marks, 4 hooks with weights of 8, 4, 2 and 1 discs, a plaque carved
**11**. *Answer:* hang **8, 2 and 1** (click each weight). The cube rides
to notch 11. *Solved:* chime, surges to B and C. Gems 0.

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
rises beside the Switchboard (Run 16: 7.5 m from its face, was 5 m) and
splits a second beam, **the branch**, toward Honeycomb. Gems 1.

### Act 2, Signal: a hive and telegraph works (amber)

From here the branch opens each sector: it lands on the next sector's
receiver (often behind you or high over your head). **Run 16:** that
receiver's rim pulses gold until you look at it, and a faint gold glow
runs along the sand under the branch's last leg for 6 s.

**Before 7: Honeycomb's gate: The Closed Loop** (Run 20, the dev panel's step 7 of 55). This sector is **walled in light** (Run 22): when it opens, a wall of soft vertical rays in its act's lamp color rises out of the sand exactly on the sector's seams (its two slice lines and its ring edges; none along the disc's wall), over small flush brass studs, and you can't walk, fly or jump in. Where the branch comes in (a few meters along the seam from the beam) its **gate machine** stands just outside the wall, facing out west north west. (Run 23) Its little jester (a little drummer in amber and black, a three point cap) no longer stands here: he hangs out on his own spot of open sand (the hangouts, below). *See:* a battery of 6 cells on the left, 3 knife switches in the loop round a glass lamp, and a 4th knife switch standing upright on the right, straight across the lamp. *Answer:* close the **3 switches in the loop** (the 2 along the top and the 1 along the bottom); leave the **upright switch beside the lamp open**. Closing that one too shorts the lamp: it goes dark and its wire glows hot orange. *Solved:* a chime; the light drains down into the sand in a ripple running both ways from the gate machine along the whole wall (about 4 s), the studs sink, and only the glowing seam on the sand is left (gone for good: walk in anywhere); (Run 23: solving it only drains the wall; its little jester is collected at his hangout, any time.) *Teaches:* a closed circuit, and a short circuit.

**7. Honeycomb (sector 2, Ring 1 slice 2).** 151 m ESE of the Switchboard.
*See:* a honeycomb wall of 16 hex cells (0 to F, each with 4 lamps),
brass hornets, a console of 8 levers in two groups of 4, a plaque carved
**4C**. *Answer:* levers **0100 1100** (levers 2, 5, 6 up). Gems 1.

**8. The Liar (sector 3, Ring 1 slice 3).** 151 m SSE (198 m due east of
the Gate). *See:* a 4 by 4 grid of stones, parity stones at the row ends
and column feet, 3 example grids. *Answer:* click the stone in **row 2,
column 3** (counting from the top left, 1). The grid slides down. Gems 1.

**Before 9: First Words' gate: Two Lamps** (Run 20, the dev panel's step 11 of 55). This sector is **walled in light** (Run 22): when it opens, a wall of soft vertical rays in its act's lamp color rises out of the sand exactly on the sector's seams (its two slice lines and its ring edges; none along the disc's wall), over small flush brass studs, and you can't walk, fly or jump in. Where the branch comes in (a few meters along the seam from the beam) its **gate machine** stands just outside the wall, facing out north north east. (Run 23) Its little jester (a lute player in gold and teal, a two point cap) no longer stands here: he hangs out on his own spot of open sand (the hangouts, below). *See:* a battery, two glass lamps, three plug links (one lying flat between the lamps, one upright under the left lamp, one upright over the right lamp), a carved picture of two bright lamps; it starts with only the flat plug in: both lamps glow dim (in series). *Answer:* pull the **flat plug out** and push **both upright plugs in**: the lamps side by side (in parallel), both bright. All three in shorts the battery. *Solved:* a chime; the light drains down into the sand in a ripple running both ways from the gate machine along the whole wall (about 4 s), the studs sink, and only the glowing seam on the sand is left (gone for good: walk in anywhere); (Run 23: solving it only drains the wall; its little jester is collected at his hangout, any time.) *Teaches:* series and parallel.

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

**Before 11: The Abacus' gate: The Coil Bank** (Run 20, the dev panel's step 15 of 55). This sector is **walled in light** (Run 22): when it opens, a wall of soft vertical rays in its act's lamp color rises out of the sand exactly on the sector's seams (its two slice lines and its ring edges; none along the disc's wall), over small flush brass studs, and you can't walk, fly or jump in. Where the branch comes in (a few meters along the seam from the beam) its **gate machine** stands just outside the wall, facing out south. (Run 23) Its little jester (a bell ringer in green and gold, a floppy single point cap) no longer stands here: he hangs out on his own spot of open sand (the hangouts, below). *See:* 12 brass studs (a 12 V battery), 4 copper coils wound with 8, 4, 2 and 1 turns (8, 4, 2 and 1 ohms) left to right, each with a lever (up: in the loop; down: a brass bar bypasses it), an ammeter carved **2** at its target mark. It starts with every coil in (0.8 A). *Answer:* only the **4 and the 2 coils up** (levers 2 and 3 from the left up, 1 and 4 down): 6 ohms, **12 ÷ 6 = 2 A**. Every coil down shorts it (the needle pegs, the bars glow hot). *Solved:* a chime; the light drains down into the sand in a ripple running both ways from the gate machine along the whole wall (about 4 s), the studs sink, and only the glowing seam on the sand is left (gone for good: walk in anywhere); (Run 23: solving it only drains the wall; its little jester is collected at his hangout, any time.) *Teaches:* Ohm's law, V = I × R (and binary weights again).

**11. The Abacus (sector 13, Ring 2 slice 5).** 45 m due north of Ring
Lock L. *See:* three rows of 8 bead rods; rows 1 and 2 fixed (01011011,
00110110). *Answer:* row 3 = **10010001** (click rods to raise beads:
rods 1, 4 and 8). Gems 2.

**12. Mirror Rails (sector 14, Ring 2 slice 6).** 117 m WNW. *See:* 8
lamps reading 01011000, three big levers (left shift, right shift,
reset), a plaque carved **11**. *Answer:* pull the **lever carved with the right arrow (>) 3
times** (00001011). Gems 2.

**13. The Multiplier (sector 15, Ring 2 slice 7).** 117 m NNW. *See:* a
register carved 00001011, 4 shifted rows, a plaque **×0101**. *Answer:*
drop in **rows 0 and 2** (the top row and the third, their levers on
the right post): the sum reads **00110111**. Gems 2.

**14. The Dark Ring (sector 16, Ring 2 slice 8).** 117 m NNE. *See:* a
ring of 16 marks (−8 to −1 dark), 8 levers, an invert lever (left), a +1
lever (right), a plaque **−6**. *Answer:* the byte **11111010**: set
00000110, pull invert, pull +1 (or set the 8 levers straight). Gems 2.

**15. Take Away (sector 9, Ring 2 slice 1).** 113 m ENE (it stands 4.5 m
west of its sector's middle, off the held loop). *See:* an adding engine
with a plaque **01011001 − 00011101** (Run 16: 9 cm digits). *Answer:*
row 2 = **11100011** (−29); the sum reads 00111100 and a brass ball falls
into the tray. Gems 2.

**16. Overflow (sector 10, Ring 2 slice 2).** 121 m ESE. *See:* an
odometer of 8 wheels reading 11111010 (250), 5 weights (16, 8, 4, 2, 1),
a plaque **3**. *Answer:* hang **8 and 1**; it rolls past 255 to
00000011. Gems 2.

*(Run 21: The Vault's gate, The Divider, is gone: 7 gates now. The Vault is open to all once its sector opens.)*

**17. The Vault (sector 11, Ring 2 slice 3).** 117 m SSE (153 m due east
of the Gate). *See:* a great round door, three lecterns with equations
(Run 16: 9 cm digits). *Answer:* x levers **0111** (x+0101=1100),
**1011** (x−0101=0110), **0110** (x×0010=1100). The door swings open.
Gems 2. *The Wing Stone stands at this pad's left edge (section 4).*

**18. Ring Lock O (sector 12, Ring 2 slice 4).** 120 m SSW. Its bands,
**01001111**, appear on the column 46 to 70 m up. *Answer:* **O** (14 on
from A, or 12 back). **Gem 3.**

### Act 4, Logic and Light: a glass and optics observatory (violet)

**Before 19: Doors' gate: The One Way Glass** (Run 20, the dev panel's step 25 of 55). This sector is **walled in light** (Run 22): when it opens, a wall of soft vertical rays in its act's lamp color rises out of the sand exactly on the sector's seams (its two slice lines and its ring edges; none along the disc's wall), over small flush brass studs, and you can't walk, fly or jump in. Where the branch comes in (a few meters along the seam from the beam) its **gate machine** stands just outside the wall, facing out south south west. (Run 23) Its little jester (a key keeper in violet and silver jingling a big brass key ring, a three point cap) no longer stands here: he hangs out on his own spot of open sand (the hangouts, below). *See:* a battery, three glass diodes each with an arrow of light inside (click one to flip it end for end), two lamps, a carved picture: the left lamp dark, the right lamp lit. It starts with every arrow as built: both lamps lit. *Answer:* flip **only the upper left diode** (the one feeding the left lamp from the battery's plus side): the left lamp goes dark, the right stays lit (fed by the top right diode; the middle one only lets current from the left lamp's side to the right). *Solved:* a chime; the light drains down into the sand in a ripple running both ways from the gate machine along the whole wall (about 4 s), the studs sink, and only the glowing seam on the sand is left (gone for good: walk in anywhere); (Run 23: solving it only drains the wall; its little jester is collected at his hangout, any time.) *Teaches:* a diode (one way only).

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

**Before 22: One Crystal's gate: The Lifting Coil** (Run 20, the dev panel's step 30 of 55). This sector is **walled in light** (Run 22): when it opens, a wall of soft vertical rays in its act's lamp color rises out of the sand exactly on the sector's seams (its two slice lines and its ring edges; none along the disc's wall), over small flush brass studs, and you can't walk, fly or jump in. Where the branch comes in (a few meters along the seam from the beam) its **gate machine** stands just outside the wall, facing out east south east. (Run 23) Its little jester (a juggler in blue and orange, a two point cap) no longer stands here: he hangs out on his own spot of open sand (the hangouts, below). *See:* 2 cells with a cell lever between them, 4 levers worth 8, 4, 2 and 1 turns of a copper coil, an iron latch carved **22** (with a small red **23** beside it: its limit), a pull meter. It starts with no turns and 1 cell. *Answer:* levers **8, 2 and 1 up** (the 1st, 3rd and 4th from the left; 11 turns) and the **cell lever up** (2 cells): 11 × 2 = **22**: the latch lifts. More than 23 jams it (it rattles and stays down). *Solved:* a chime; the light drains down into the sand in a ripple running both ways from the gate machine along the whole wall (about 4 s), the studs sink, and only the glowing seam on the sand is left (gone for good: walk in anywhere); (Run 23: solving it only drains the wall; its little jester is collected at his hangout, any time.) *Teaches:* an electromagnet: pull = turns × current.

**22. One Crystal (sector 22, Ring 3 slice 6).** 82 m WNW. *See:* three
boards (targets NOT, AND, OR), every crystal a NAND, feed mirrors.
*Answer:* NOT: both feeds **A**. AND: crystal 1 **A and B**, crystal 2
**both crystal 1**. OR: crystal 1 **both A**, crystal 2 **both B**,
crystal 3 **crystal 1 and crystal 2**. Gems 3.

**23. Half Adder (sector 23, Ring 3 slice 7).** 82 m NNW (108 m due west
of the Gate). *See:* two sockets (CARRY left, SUM right), a carved table
of 4 sums (Run 16: 9 cm digits). *Answer:* **SUM XOR** (2 clicks),
**CARRY AND** (3 clicks). Gems 3.

**24. Full Adder (sector 6, Ring 1 slice 6).** 143 m SSW. *See:* four
stations, three carry mirrors (turned away), three lecterns of sums
(Run 16: 9 cm digits). *Answer:* **every carry socket OR** (click each
until its crystal is etched 0111) and **all three mirrors linked** (one
click each). Gems 3.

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

**Before 28: Light Jars' gate: The Little Lever** (Run 20, the dev panel's step 38 of 55). This sector is **walled in light** (Run 22): when it opens, a wall of soft vertical rays in its act's lamp color rises out of the sand exactly on the sector's seams (its two slice lines and its ring edges; none along the disc's wall), over small flush brass studs, and you can't walk, fly or jump in. Where the branch comes in (a few meters along the seam from the beam) its **gate machine** stands just outside the wall, facing out west north west. (Run 23) Its little jester (a napper in navy and cream leaning on the arch (he wakes as you come near), a floppy cap) no longer stands here: he hangs out on his own spot of open sand (the hangouts, below). *See:* a small cell with a tiny lever and a small lamp feeding the transistor's base (a brass can) through a fuse, a big battery of 4 cells with a knife switch and the big lamp, whose plug hangs loose by two sockets (the nearer: the collector, the farther: the base), a carved picture of both lamps lit. *Answer:* the **tiny lever up**, the **big lamp's plug in the nearer socket** (click the plug: it goes out, then the nearer socket, then the farther), the **knife switch closed**: both lamps light. The big current into the farther socket (the base) burns the fuse: it flares and the plug clacks back out after a moment. *Solved:* a chime; the light drains down into the sand in a ripple running both ways from the gate machine along the whole wall (about 4 s), the studs sink, and only the glowing seam on the sand is left (gone for good: walk in anywhere); (Run 23: solving it only drains the wall; its little jester is collected at his hangout, any time.) *Teaches:* a transistor as a switch.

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
a demo plinth. Run 16: **the drums turn sideways** (upright axles) with
4.8 cm digits; a right click turns one back. *Answer:* **LOAD 9, ADD F,
ADD C, JUMP 5, (ADD 8), ADD 1**. Clicks: line 0 nine, line 1 one right
click, line 2 four right clicks, line 3 five, line 5 one. Gems 4.

**Before 31: Loops' gate: The Charging Jar** (Run 20, the dev panel's step 43 of 55). This sector is **walled in light** (Run 22): when it opens, a wall of soft vertical rays in its act's lamp color rises out of the sand exactly on the sector's seams (its two slice lines and its ring edges; none along the disc's wall), over small flush brass studs, and you can't walk, fly or jump in. Where the branch comes in (a few meters along the seam from the beam) its **gate machine** stands just outside the wall, facing out east south east. (Run 23) Its little jester (a reader in red and cream with a tiny book, a crown of bells) no longer stands here: he hangs out on his own spot of open sand (the hangouts, below). *See:* a battery, a resistor drum and a capacitor drum (1 to 8 each), a glass jar of light that slowly fills and flashes, and a small beat lamp in a brass ring fed from the Gate, carved **9**: it flashes every 9 beats. It starts at 1 and 1: the jar flashes every beat. *Answer:* both drums to **3**: the jar flashes every 3 × 3 = **9 beats**, in time with the beat lamp; it completes at the next flash. *Solved:* a chime; the light drains down into the sand in a ripple running both ways from the gate machine along the whole wall (about 4 s), the studs sink, and only the glowing seam on the sand is left (gone for good: walk in anywhere); (Run 23: solving it only drains the wall; its little jester is collected at his hangout, any time.) *Teaches:* a capacitor's charge time, R × C.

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
**01000101**, appear 94 to 106 m up (Run 16: the column's look now holds
to 108 m, so they sit on it). *Answer:* **E** (4 on, or 22 back). **Gem
7.** The branch runs into a brass ring round the Gate column.

### (Run 23) The little jesters' hangouts

The 7 little jesters no longer wait at their gates: each **hangs out on his
own spot of open sand**, playing his own idle (the drummer drums, the lute
player plays, the bell ringer rings, the key keeper jingles, the juggler
juggles, the napper naps and wakes as you come near, the reader reads),
tapping a foot, looking at you and waving as you come near. **Collect him
any time**, his gate open or not: the center dot on him within 4.5 m, E or
a click: he hops up, waves and joins your parade. Where they are (from the
Gate's middle; a seeded plan, at least 60 m apart, 80 m and more from the
start, never in a gated sector, off every pad, beam and installation):

| Little jester | Where | (world x, z) | In the sector of |
| --- | --- | --- | --- |
| the drummer (amber and black) | northeast, 141 m out | (108.0, −90.1) | Overflow |
| the lute player (gold and teal) | east, 199 m out | (194.2, 42.5) | The Liar |
| the bell ringer (green and gold) | southeast, 150 m out | (78.8, 127.9) | Ring Lock O |
| the key keeper (violet and silver) | south, 114 m out | (−34.6, 108.4) | Truth Stones |
| the juggler (blue and orange) | west, 159 m out | (−149.7, 53.2) | The Multiplier |
| the napper (navy and cream) | northwest, 194 m out | (−173.4, −87.1) | The Broken Program |
| the reader (red and cream) | north, 201 m out | (−30.2, −199.1) | The Switchboard |

**The big jester knows where they hide**: chase him (close on him for
1.5 s while within 30 m) and, while any is left, he leads you to the
nearest one, skipping 9 to 16 m ahead of you, glancing back, waiting if
you fall 25 m behind; near him he steps aside, points at him and juggles,
and skips off before you get within 8 m. With all 7 collected he walks in
your parade beside the rabbit.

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
jar sinks (26 s) to the sand beside the landing spot (7 m SSW of the
Gate's middle). **Click the jar**: the note reads **"you won ♥"**.

**38. The final shot.** Back out of the note (Esc, E or a step): the
camera rises to the top of the dome and looks straight down: the floor
reads LOVE. It holds 8 s and comes back (walking or Esc skips it).

---

## 4. The power ups (optional)

**The Run Stone** (needs First Words open): a carved slab at the front
right edge of First Words' pad (about 4 m from its middle),
with a brass strip punched with 4 bytes (**T U R N**, 8 holes across,
high bit on top) and 3 carved dots, and a round brass plate on the sand
in front. *Answer:* stand on the plate (its rim lights) and **turn round
3 full times the same way within 20 s** (the mouse, swept steadily; each
whole turn lights one of the plate's 3 lamps). Turning back, stepping off
or taking too long starts the count again. *Done:* the strip's holes
glow, a chime; **Shift now runs** (9 m/s). Its Codex entry appears.

**The Wing Stone** (needs The Vault open; Run 21: The Vault has no gate now, the stone is free): a carved slab at the left
edge of The Vault's pad, carved **x+0011=1010**, then **x=** and a row of
4 small stones. *Answer:* light stones **2, 3 and 4** (0111). *Done:*
wings of light unfold from the slab, a chime; **Fly** unlocks: Space
jumps; hold to rise to 14 m and glide; let go to settle. On the M map,
**click any sector you have opened to fly there** (a smooth arc; locked
ones do nothing). Its Codex entry appears.

## 5. The Workbench

At the Gate, on the landing spot's left as you face north (about 9 m
west south west of it, 10 m SW of the Gate's middle), present from the
start. A long
brass and stone table: three upright stone panels on it and a program
roll on its own legs behind its right end, with a little pixel board on
a stand. Look at it, press E. Each tool is a **covered brass plate**
until its lesson is solved:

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

Press **C** (or the M map's "the Codex (C)" button). A brass bound book:
tabs for Act 1 to 5 and the Gate; each solved lesson shows its name, its
real name (e.g. "a half adder"), its Codex line and a small drawing (a
truth table, the 8 4 2 1 weights, the opcodes, a ring's byte as lamps);
an unsolved one shows **???** in its place. The foot shows the page, the
entries earned and the gems. **"make a cheat sheet"** opens a one page
sheet (three columns) with every entry earned and the reference tables
earned (place values, hex 0 to F, ASCII capitals, the gate tables, two's
complement, the opcodes, the rings in binary once their bands have
shown). **"print or save as PDF"** opens Brave's print dialog: choose
"Save as PDF"; it should fit one A4 or US Letter page. "back to the
Codex" or Esc returns.

---

## 7. Quick testing with the dev panel

Only on the plain address (not `?play`), top left.

### The "next step" button (Run 17)

At the top of the panel, with a label beside it saying what the next
click does, e.g. **"step 9 of 55: Honeycomb"** (Run 20: 48 steps; Run 21: 47, 7 gates; Run 23: 55, the 7 little jesters and the ride; after the last one:
**"all done"**, and the button greys out). **Each click does one step of
the whole game**, in section 3's order:

| Steps | What a click does |
| --- | --- |
| 1 to 6 | 1 the Switchboard, 2 the Pulley, 3 the West Mirror, 4 the East Mirror, 5 the Switchboard's second byte, 6 aim the laser and hold the loop |
| 7 to 48 | (Run 20) the 28 branch machines from Honeycomb to Ring Lock E, each fenced sector's **gate** just before its lesson, and (Run 23) **each gate's little jester just after its gate** (he hangs out on his own spot of open sand: the click stands you in front of him and collects him; the 7th tames the spider): 7 Honeycomb's gate, 8 The drummer (a little jester), 9 Honeycomb, 10 The Liar, 11 First Words' gate, 12 The lute player (a little jester), 13 First Words, 14 Ring Lock L, 15 The Abacus' gate, 16 The bell ringer (a little jester), 17 The Abacus, 18 Mirror Rails, 19 The Multiplier, 20 The Dark Ring, 21 Take Away, 22 Overflow, 23 The Vault, 24 Ring Lock O, 25 Doors' gate, 26 The key keeper (a little jester), 27 Doors, 28 Poppy Field, 29 Truth Stones, 30 One Crystal's gate, 31 The juggler (a little jester), 32 One Crystal, 33 Half Adder, 34 Full Adder, 35 The Cipher, 36 Ring Lock V, 37 The Clock, 38 Light Jars' gate, 39 The napper (a little jester), 40 Light Jars, 41 Addresses, 42 Instructions, 43 Loops' gate, 44 The reader (a little jester), 45 Loops, 46 Choices, 47 The Broken Program, 48 Ring Lock E |
| 49 to 52 | 49 the gem cradle, 50 the processor, 51 the word goes up, 52 the final shot |
| 53 | the Run Stone (section 4): Run unlocks |
| 54 | the Wing Stone (section 4): Fly unlocks |
| 55 | (Run 23) ride the spider: the tame spider is set down just north of the start, the click stands you in front of it (climb on yourself: the dot on it, E) |

What one click does:

1. If the branch is still growing toward its next receiver, it **grows
   there at once** (the receiver chimes and pulses, the next sector
   opens).
2. It works out **the first step not done yet from your real saved
   progress**: it works after "reset progress", after any skip, or in
   the middle of a game you played by hand, and it never repeats a step.
3. It **moves you to about 3 m in front of that step's machine, on its
   front side, facing it** (the only jump that doesn't face north),
   looking a little down at it, on free sand (never in the column, a
   machine or past the wall).
4. It **solves the step with its real answer** (the same as "solve this
   sector" and the skips), so you see the machine change in front of you:
   - step 6: A's weights 6 and dial 5, B 9, C 14, and the loop locks at
     once with its gem: the prism stands and the branch reaches Honeycomb;
   - (Run 20) a gate step (Run 23: 7, 11, 15, 25, 30, 38, 43): it stands you
     outside the wall facing the gate machine and solves it: the wall's
     light drains into the sand; (Run 23) the next click is its little
     jester (8, 12, 16, 26, 31, 39, 44) at his hangout: he hops up and
     follows you; the click after does the lesson as before;
   - steps 9 to 48 (the lessons): the machine's answer; its mirror turns (or its door
     opens) and the branch grows on toward the next sector (the next
     click finishes it at once if it hasn't landed yet);
   - step 49: all 7 gems set in the cradle (the crown rides up);
   - step 50: the processor solved (the word starts up the beam);
   - step 51: the cube opens and the jar sinks **at once** (fast
     forwarded): the jar is on the sand and **its note's close view
     opens** ("you won ♥"), wherever you stand when you click (Run 19:
     it no longer waits for the scene);
   - step 52 (its label: **"The final shot: close the note"**): **the
     final shot plays** (Esc or a step skips it);
   - steps 53 and 54: each stone done: Run, then Fly unlocks (the
     stone shows itself done);
   - step 55: the spider waits for you just north of the start.

So a full walk from a fresh game is: **reset progress**, then 55 clicks.
To check one part, use a skip first (e.g. "skip to Act 4"): the skips
collect no little jester, so the button first does the drummer, the lute
player and the bell ringer, then carries on from Doors' gate (step 25). The save format, the puzzles,
the branch and the held loop are all unchanged by it.

### Play the whole game (Run 23)

Below "next step", **play the whole game** plays the game as a slide show,
from the first step not done (as "next step" works it out), with every
machine solved by **its own cheat** (see below). For each step:

1. **A glide there**: a smooth flight arc round the column, rising about
   6 m, 2 to 4 s at 1x, turning you to face the machine as you go,
   landing on its front spot (never a jump).
2. **Its close view opens** and holds 1.5 s on the unsolved machine.
3. **Its cheat runs**: one click every 0.45 s at 1x, through the same
   click handlers the mouse uses, so every part moves as if clicked.
4. It **holds 2 s on the completion** (the chime, the solved state).
5. It **backs out and follows the light** for up to 6 s: the surge (Act 1),
   the branch growing to its next receiver, a wall draining into the sand
   (a gate), the new bands up the column (a Ring Lock).

Special steps: step 6 glides to the Pulley, the West Mirror and the East
Mirror in turn (each its aim), then back to the Switchboard to **watch the
loop's 9 s red hold**; the **finale plays at real speed** (the beam, the
word a beat a bit, the crown riding up, the cube's petals, the jar sinking
about 26 s, its note held 4 s, the final shot); the **Run Stone** steps you
onto its plate and turns the camera three times; a **little jester's
step** glides to him and clicks him (he hops up and follows); the **last
step rides the spider**: it is set down just north of the start, the
walkthrough climbs on, rides a short loop of about 15 s (Shift for the
second half) and gets off. **The spider is switched off for the whole
walkthrough until its last step.**

Its controls: **pause / resume** (any key, or Esc, pauses it too),
**next** (the rest of this step skipped: solved by its own solve if it
isn't done yet), **1x 2x 4x**, **stop**. Its label shows the step it is on.
A full play from a fresh game takes about **14 min at 1x, 8.5 at 2x,
5.5 at 4x** (measured in Node on fake time: the finale and the note
always play at real speed).

### The cheat button (Run 23)

In **every close view** (every puzzle, every gate machine, the cradle, the
processor, both stones, the jar's note) a small brass **cheat** button sits
at the bottom right. Click it: that machine's click script enters its real
answer **from where it is now** (you may have clicked things first),
through the same click handlers as your mouse, one click every 0.45 s, so
you see every part move. Timed ones wait for their moment: the
Switchboard's orb byte (the cheat knows it), Light Jars' write on the right
beat, a program running out, the Loops gate's jar blinking with its beat
lamp, the Run Stone's three turns (it steps you out of the close view onto
the plate and turns your camera). Step 6's aim: the cheat at the Pulley,
the West Mirror and the East Mirror each sets its aimed settings once the
laser fires.

### The big map (Run 17)

Press **M** or **click the corner map**. On the plain address:

- **The mouse wheel zooms** from the whole disc to 8×, round the point
  under the mouse; **drag to pan** (a press that moves more than 5 px is a
  pan, never a click).
- **A thin crosshair** follows the mouse, with the **world x and z**
  under it (to 0.1 m: x east, z south; the Gate is 0, 0; you land at
  0, 10).
- **A click jumps you to exactly that spot**, facing north (pushed to the
  nearest free spot only if it is inside the column, a machine or past
  the wall). With Fly unlocked, **Shift click** flies you there instead.
- It shows every machine's real footprint (brass, with a short tick on the
  side you face it from), the Gate's pieces, the relays, the stones and
  the prism (sea-glass), the held loop (red) and the branch (orange) as
  they are live, the sector names and states, and your dot and arrow.

In `?play` the corner map still opens it and the zoom and pan work;
with Fly a click on an opened sector flies you there, without Fly a
click does nothing.

### The other buttons

| Button | What it leaves |
| --- | --- |
| reset progress | a fresh game (only the Switchboard new; Run 22: you are set back at the start near the far south wall, no little jester collected (Run 23: each back at his hangout), 3 lives, the spider about and far away) |
| solve this sector | the sector you stand in solved with its real answer (Act 2 on: its mirror turns and the branch reaches on); at the Gate it solves the processor; at the Pulley, once the cradle shows, it sets every gem; **within 6 m of the Run Stone or the Wing Stone it does that stone** (Run or Fly unlocks) |
| unlock everything | every locked sector opened (none solved) |
| skip to the laser | Act 1 solved up to the laser firing (A at 11, B and C on their arrows): aim it yourself |
| skip to Act 2 | Act 1 solved and the loop locked (1 gem): the prism rises and the branch fires at Honeycomb |
| skip to Act 3 end | everything through Mirror Rails solved (2 gems): the branch at The Multiplier |
| skip to Act 4 | everything through Ring Lock O (3 gems): the branch at Doors |
| skip to Act 4 end | everything through Full Adder (3 gems): the branch at The Cipher |
| skip to Act 5 | everything through Addresses (4 gems): the branch at Instructions |
| skip to the Gate | everything through Ring Lock E (7 gems): the branch in the Gate's receiver, the processor's hologram up, the cradle at the Pulley |
| **unlock power ups** (Run 16) | Run and Fly unlocked (both stones done, their Codex entries) |
| **next step** (Run 17) | see above: the next of the 55 steps (Run 23; 47 in Run 21, 48 in Run 20, 40 before) done, you in front of its machine |
| **play the whole game** (Run 23) | see above: the whole game as a slide show from the first step not done; pause / resume, next, 1x 2x 4x, stop |
| replay the finale | the cradle full, the processor solved, the cube shut: the word goes up again, the jar sinks, the note plays the final shot again |
| **spider off / spider on** (Run 22) | the spider robot switched off (gone from view, it does nothing) or on again (on by default everywhere) |
| **spider to me** (Run 23) | the spider comes in 40 m from you, out of your view, hunting (switched on if it was off) |
| fire the laser | the laser on or off whatever the progress says |
| aim the mirrors | A, B and C set to the loop's answers (or back to the first puzzles') |

The skips don't unlock the power ups or touch the Workbench (it follows
the lessons solved).

---

## 7b. The rabbit's hints (Run 19)

Click the white rabbit (the center dot on it, within 6 m; E or a click):
it sits up, its ears go up, and a small paper card shows at the bottom
middle of the screen for 8 s, or until you move or click again. Hints
are **free** (no gems) and **never the answer** (no byte, setting or
letter: the Node test checks every one against the real answers).

**Which hint:** if you stand in a sector whose puzzle (or step) is not
done and is there to do now, **its own hint**: the first click a nudge
(titled "psst…"), the next click the stronger hint ("a bigger hint"),
then the stronger one again. Otherwise **the way to the next step** not
done (titled "this way"): "Head *compass direction*. Look for *what
to look for*." (the last column below). With everything done: "You did everything! Wander, fly and enjoy the light."

**(Run 22) The lonely little jester:** (Run 23) a click on the rabbit
within 30 m of a little jester **at his hangout** who is not collected yet
(his gate open or not; once a visit, jester by jester) says: "The little
jester looks lonely. Click him!" (titled "psst…"), unless the place you
stand in has a puzzle there to do (its own hint wins). Then the usual hints.

**(Run 23) After each life the spider takes**, the rabbit pops up by
itself (once each) with a card titled "psst…": "The spider's eyes get
muddled by company. The big jester knows where the little ones hide." It
stays its 8 s even while you run.

Every hint, by step (Run 20: the step numbers are the dev panel's "next
step" walkthrough's (Run 23) 55, section 7: section 3's play order with the 7
sector gates in it, each gate's little jester just after it, then the two
stones and the ride on the spider). All of them live in
`src/progress/hints.js`. **(Run 20) At a fenced sector** (its gate still
shut) the hints are about its gate machine (steps 7, 11, 15, 25, 30, 38
and 43): never its numbers, settings or which way a part goes. (Run 23) A
little jester's step (8, 12, 16, 26, 31, 39, 44) has its own hints at his
hangout, and the ride (55) at the tame spider. (Run 21)
Standing by a gate machine (just outside its fence) gives its hints too.

| Step | What | Nudge (first click) | Stronger hint (next clicks) | Look for (a way to go) |
| --- | --- | --- | --- | --- |
| 1 | The Switchboard | Watch the orb on top. A green flash means a byte is about to start. | After the green, each color is a bit: yellow means on, blue means off. Copy them onto the levers. | a stone panel with brass levers and a glowing orb on top |
| 2 | The Pulley | Read the carved plaque. The mirror cube should ride up to that notch. | Each weight is worth double the next. Hang only the weights that add up to the plaque. | a tall brass frame with a mirror cube on a chain |
| 3 | The West Mirror | Turn the cube until its mirror points the way the sand arrow points. | The levers count turns in binary, the left lever biggest. Count the turning steps to the arrow. | a stone drum with a mirror cube and an arrow in the sand |
| 4 | The East Mirror | Same trick as the west mirror: line its mirror up with its arrow. | Count how many steps round the arrow sits, then write that count on the levers, left biggest. | another mirror cube on a drum, with its own carved arrow |
| 5 | The Switchboard's second byte | The Switchboard woke up! Its orb has a new, faster byte to copy. | Same colors as before, just quicker. Wait for green, then catch each bit in order. | the Switchboard, its orb now flashing a faster byte |
| 6 | Aim the laser and hold the loop | Bounce the laser home: the Pulley cube, the west mirror, the east mirror, then the Switchboard. | The Pulley's cube must hang at the laser's height. Then turn each mirror toward the next, and wait. | the Pulley, where the laser ends |
| 7 | Honeycomb's gate | The lamp wants a whole loop of copper. Follow the wire round from the battery and back. | Every switch along the loop must close. But a switch across the lamp only gives the current a shortcut. | a wall of amber light round the honeycomb, a gate machine by it |
| 8 | The drummer (a little jester) | Somebody is drumming out here. Follow the beat and say hello! | Walk right up to the little drummer and click him. He wants to come along. | a little jester drumming away on the open sand |
| 9 | Honeycomb | The plaque shows a number in hex. Every cell shows a hex digit and its bits. | Find the plaque's digits on the comb. Copy each cell's little lamps onto its group of levers. | a honeycomb wall crawling with brass hornets |
| 10 | The Liar | A stone in the grid is lying! The edge stones say whether each line should be even. | Find the row that breaks its edge stone, then the column. The liar sits where they cross. | a square grid of stones with extra stones round its edges |
| 11 | First Words' gate | The carving shows both lamps shining brightly. Dim lamps are sharing the battery between them. | Give each lamp its own path to the battery, side by side, instead of end to end. | a wall of amber light round the telegraph, a gate machine by it |
| 12 | The lute player (a little jester) | Hear the lute? A little musician is waiting for company. | Walk up to the lute player and click him. He will follow you. | a little jester strumming a lute on the open sand |
| 13 | First Words | The tape holds letters as holes. Each column of holes is a byte. | A hole means on. Read each column down from its biggest bit at the top, and type its letter. | a telegraph mast, a paper tape and a brass typewriter |
| 14 | Ring Lock L | Look up at the Gate column. New bands of light just appeared on it! | Read the bands top to bottom as a byte, bright means on. Turn the wheel to that letter. | a great brass ring with a letter wheel |
| 15 | The Abacus' gate | The needle shows the current. Each coil you switch in makes the current harder to push. | Current is the push divided by the resistance. Count the battery studs, then pick coils to match the mark. | a wall of green light round the counting frame, a gate machine by it |
| 16 | The bell ringer (a little jester) | A tiny bell is ringing somewhere. Its ringer is lonely. | Find the bell ringer, look at him and click him to take him along. | a little jester ringing a hand bell on the open sand |
| 17 | The Abacus | The top rows are fixed numbers. The bottom row should hold their sum. | Add like in grade school: start at the small end and carry when a column overflows. | a counting frame with rows of beads |
| 18 | Mirror Rails | The arrow levers slide every bit over at once. The plaque shows the goal. | Sliding the bits toward the small end halves the number. Slide until the lamps read the plaque. | a row of lamps and big levers carved with arrows |
| 19 | The Multiplier | Multiplying in binary is just shifting and adding. Each row is the register, shifted. | Drop in the rows that match the plaque's lit bits. Added up, they make the product. | a register, shifted rows and a plaque with a times sign |
| 20 | The Dark Ring | The dark marks are negative numbers. The plaque wants its minus number as a byte. | Set the plain number, pull the invert lever to flip every bit, then pull the plus lever. | a ring of marks, half of them dark, beside a bank of levers |
| 21 | Take Away | This engine can only add. To take away, add a negative number instead. | Make the number you take away negative: flip all its bits, add the smallest bit, set the row. | an adding engine with a subtraction carved on its plaque |
| 22 | Overflow | The odometer is almost full. Push it past the top and it rolls over! | Work out how far it is to the top, plus the extra to reach the plaque. Hang that much. | an odometer of wheels that is nearly full, with weights to hang |
| 23 | The Vault | Each lectern hides a mystery number. Solve its little equation to find it. | Work backward: undo the adding, the taking away or the doubling, then set each answer. | a great round vault door with lecterns of equations |
| 24 | Ring Lock O | Check the Gate column. A new byte of light glows above the older bands. | Read the new bands top to bottom, bright means on, and find that letter on the wheel. | another great brass ring with a letter wheel |
| 25 | Doors' gate | Each glass arrow lets current pass only the way it points. Match the carved picture. | Trace each path from the battery. Point the arrows so current reaches the lit lamp, not the dark lamp. | a wall of violet light round the glass doors, a gate machine by it |
| 26 | The key keeper (a little jester) | Somebody is jingling keys. Go and see who it is! | Walk up to the key keeper and click him. He joins your parade. | a little jester jingling a big ring of keys on the open sand |
| 27 | Doors | The target row lights only for some inputs. Each crystal changes what passes through. | Click a crystal to change its gate. Watch the inputs cycle until the lights match the row. | tall glass doors and a console of crystals |
| 28 | Poppy Field | Pressing a poppy flips it and its neighbors. Can you light the whole field? | Order never matters, and pressing twice undoes it. Fix the field row by row from the far side. | rows of glass poppies, a few of them glowing |
| 29 | Truth Stones | Each sealed stone hides a logic gate. Try its levers and watch when it lights. | Note which lever pairs light each stone, then click its cradle until its crystal matches. | a round stone door with sealed stones and crystal cradles |
| 30 | One Crystal's gate | The latch lifts at its carved pull, never more. Pull too hard and it jams. | The pull is the coil turns times the cells. Find the turns that make exactly the carved pull. | a wall of violet light round the great crystal, a gate machine by it |
| 31 | The juggler (a little jester) | Little balls fly up and down out there. Go and watch! | Walk up to the juggler and click him. He will follow you. | a little jester juggling on the open sand |
| 32 | One Crystal | Every crystal here is the same gate. Clever wiring makes it act like others. | A crystal fed the same input twice flips it. Chain crystals to build each board. | boards of crystals fed by little mirrors |
| 33 | Half Adder | Adding a pair of bits makes a sum bit and a carry bit. Each socket needs a gate. | In the table, the sum lights when the bits differ, the carry when both are on. | two crystal sockets and a carved table of sums |
| 34 | Full Adder | A carry must pass from station to station. Every socket and mirror plays a part. | A carry comes out if either path makes a carry. Set every carry socket alike, then link the mirrors. | stations with carry mirrors and lecterns of sums |
| 35 | The Cipher | The key flips the coded bytes into a word. You have seen this key before! | The key is the byte you read on the Gate for the outer ring. Set it on the levers. | coded bytes, key levers and little type wheels |
| 36 | Ring Lock V | Another byte of light just rose on the Gate column. Go have a look! | Read the newest bands top to bottom, bright means on, and turn the wheel to that letter. | a brass letter ring standing just off the beam |
| 37 | The Clock | The lamp pulses with the Gate. The tick should land right on its beat. | The levers set the tick in eighths of a second. Count how many eighths fill a beat. | a beat lamp, a bell and a great shutter wheel |
| 38 | Light Jars' gate | The tiny lever opens the way for the big current. That big current must never pass through it. | Plug the big lamp into the path the tiny current controls, never into the tiny lever's own wire. | a wall of pale blue light round the jars, a gate machine by it |
| 39 | The napper (a little jester) | Somebody is snoozing out here. Wake him gently. | Walk right up to the napper, and click him when he looks up. | a little jester napping on his feet on the open sand |
| 40 | Light Jars | The rail flashes bytes in turn. The write lever stores the byte that comes next. | Find the plaque's byte on the rail, then pull write just before it comes round. | a row of glass jars under a flashing rail |
| 41 | Addresses | Each row of the wall has an address. Find the row holding Light Jars' byte. | Number the rows from the top, starting with the smallest number. Set that row's number on the dial. | a memory wall of rows with a little lever dial |
| 42 | Instructions | The roll is a program. Each line's wheels say what it does and to what. | Follow the target's path cell by cell. Each line should move the little bot to the next cell. | a punched brass roll, a pixel board and a carved target |
| 43 | Loops' gate | The jar fills and flashes. Its blink should keep time with the Gate's little lamp. | The blink waits resistance times capacitance beats. Count the little lamp's beats between its flashes. | a pale blue wall of light round the program roll, a gate machine by it |
| 44 | The reader (a little jester) | A little reader sits out here with his tiny book. | Walk up to the reader and click him. He brings his book along. | a little jester reading a tiny book on the open sand |
| 45 | Loops | This program should run forever, round and round the carved cycle. | Make the bot step along the carved path, then jump back up so it repeats. | a program roll beside a ring of tiny mirrors |
| 46 | Choices | The bot must reach its nest without landing on a hornet. Some lines can choose. | Arrow wheels pick a direction. A conditional jump can stop the run once the bot is home. | a program roll with arrow wheels and hornets on its board |
| 47 | The Broken Program | The board draws a letter with a mistake. Only a single line is wrong. | Watch which step draws the stray cell. Open that line's number and nudge its opcode. | a long program roll drawing a broken letter |
| 48 | Ring Lock E | Look high up the Gate column: the very top bands are new. | Read the highest bands top to bottom, bright means on, and turn the wheel to that letter. | the last brass letter ring, near the Gate |
| 49 | The gem cradle | Your gems belong in the cradle by the Pulley. Each gem lifts a mirror higher. | Click the cradle for each gem you carry. When it is full, the crown mirror tips over the top. | a stone pedestal with a ring of sockets beside the Pulley |
| 50 | The processor | The processor flashes letters up the column. Make it spell the word the bands spell. | Load a letter's address, flash it, add your way to the next letter, and loop until done. | a brass console with a wall of letters at the Gate's foot |
| 51 | The word goes up | Look way up at the black cube on the dome. Something wonderful is coming. | Wait for the cube to open, then find the glowing jar just south of the Gate column. | the black cube high above the Gate |
| 52 | The final shot | There is a jar on the sand! Click it and read what is inside. | Read the note, then step back out of it, and enjoy the view. | the glowing jar on the sand just south of the Gate column |
| 53 | The Run Stone | The slab's brass strip spells a word in punched holes. Do what it says! | Stand on the round plate and keep turning the same way, quickly, without stopping. | a carved slab with a round brass plate in front of it |
| 54 | The Wing Stone | Solve the slab's little sum to find the mystery number. | Take the added part away from the result, then light the small stones to spell it. | a carved slab with a little sum and a row of small stones |
| 55 | Ride the spider | The spider is tame now! Walk up to it and climb on. | Look at the spider up close and click it. Steer with your keys, Shift for speed. | the spider, calm now, its lenses a soft white |

## 8. The checklist (what to look for)

Tick each line, or note what is wrong (section 9). Grouped by place.

### Everywhere

- [ ] The game holds 60 fps evenly on the MacBook Pro (F shows the meter; it may step its quality down once or twice; note if it reaches "30 fps").
- [ ] Brass, stone and the HDR's reflections are neither too dark nor too bright (Run 9).
- [ ] Steam reads as vapour, not glow (Run 9).
- [ ] Carved letters and digits everywhere look smooth and rounded with a slight bevel, never boxy (Run 16; Run 10's worry).
- [ ] The branch at 2.9 m: you can find it coming in over your head from behind at each machine (Run 10).
- [ ] When the branch lands on a new receiver, its rim pulses gold until you look at it, and a faint gold glow runs along the sand under the last leg for about 6 s (Run 16).
- [ ] A far branch leg's red glow on the sand never visibly pops in as you walk (Run 11).
- [ ] Speed near the biggest machines (the processor, the Workbench, The Broken Program, The Cipher: 60k to 90k vertices) on the Intel UHD 630 (Runs 10 to 16).
- [ ] Ambient life (wisps, bubbles, motes) wakes as you come near a sector, not suddenly (Run 9).
- [ ] Puzzles complete the moment they are right, even while you are just trying things (Run 8: by design).

### The Gate and the landing spot

- [ ] The column's look holds all the way up past the top bands (to about 108 m), and the O, V and E bands sit on it, not floating (Run 16; Run 11's worry).
- [ ] The rocks, grass and ruins round the Gate leave the view north, the processor, the jar and the Workbench clear (Runs 15, 16).
- [ ] At the landing spot the laser passes about 22 cm over your eyes on its way to A (Run 9).
- [ ] The processor 9.6 m out from the column, its low glass rods running to the collar at the column's foot, looks built round the column (Run 15).
- [ ] The Workbench: on your left as you land, readable in its close view; every tool shows as a covered brass plate until its lesson, then appears; the roll's cover is a lid standing 16 cm proud of it (Run 16).
- [ ] The frame rate at the landing spot with the Workbench in view (88k vertices, one more draw) (Run 16).
- [ ] The Workbench's readouts: hex, letter (blank when no capital) and signed match the levers; the gate bench's 4 squares match the crystal; the adder's lamps add right; the roll runs on the little board and FLASH lights the lamps (Run 16).

### Act 1

- [ ] The Switchboard's orb colors read clearly; its close view frames the levers (Run 8).
- [ ] The prism (now 7.5 m from the panel) no longer crowds the Switchboard's view (Run 10's worry; Run 16 moved it).
- [ ] The Pulley's plaque 11 (it hangs beside the frame), the cube riding, the chain, the gauge (Runs 8, 9).
- [ ] B's and C's sand arrows are easy to read (Run 9).
- [ ] The loop's 9 s red hold and lock feel right; the locked loop stays locked (Run 8).

### Act 2

- [ ] Honeycomb's hex cells' lamps are big enough (Run 10).
- [ ] The hex crystal: the branch goes a little into the glass before it turns (Run 10).
- [ ] First Words' typewriter keys are easy to click (Runs 10, 12).
- [ ] The Gate's L bands read from Ring Lock L, 197 m away (Run 10).
- [ ] The Liar's shutters slide (its mirror never turns: by design) (Run 10).

### Act 3

- [ ] The Vault's close view (5.4 m back): the lectern levers are easy enough to click; its equations (9 cm) read (Runs 11, 16).
- [ ] Take Away's plaque (two lines, now 9 cm digits) reads (Runs 11, 16).
- [ ] The Dark Ring's flipping shutters look right (a flourish) (Run 11).
- [ ] Overflow's wheels rolling 9 a second feel right (Run 11).
- [ ] The Multiplier lights its carry lamps only when a row drops in (Run 11).
- [ ] Sector 9's ambient life centers on the loop's line, not on Take Away (Run 11).

### Act 4

- [ ] One Crystal's feed mirrors and the Full Adder's carry crystals are easy to click (Run 12).
- [ ] One Crystal's rods crossing over other crystals reads OK (Run 12).
- [ ] Doors' two lamp rows (0.56 m up) are readable from its close view (Run 12).
- [ ] The glass cases (brass edges, no panes) look right (Run 12).
- [ ] Truth Stones gives no "this cradle is right" lamp (by design): fair? (Run 12)
- [ ] The Half Adder's and Full Adder's sum plaques (now 9 cm) read (Run 16).
- [ ] The Cipher's relay mirror on the open sand looks deliberate (Run 13).

### Act 5

- [ ] The Clock's beat looks in step with the Gate column's pulse (Run 13).
- [ ] Light Jars' bead runs round the outside of each jar (Run 13).
- [ ] A Light Jars write lands on the right byte even if you walk off straight after the pull (Run 13, fixed in Run 14: check).
- [ ] Addresses' 8 glass rods over the sand from Light Jars show (within 70 m) (Run 13).
- [ ] The program wheels: upright drums turning sideways with 4.8 cm digits read well in every program machine's close view (Run 16; Run 14's worry: 3 cm digits).
- [ ] The target boards' step digits (now 9 cm in 12 cm cells) read (Run 16).
- [ ] The bot standing out of the board's face like a magnet piece looks OK (Run 14).
- [ ] A sting reddens the machine for 2 beats and buzzes (in the close view) (Run 14).
- [ ] A right program completes and chimes even if you walk away (Run 14: by design).
- [ ] Choices' frame (4.75 m) and its lifted shutter (Run 14).
- [ ] Ring Lock E's mirror, struck at a grazing 4.5°, doesn't look edge-on and wrong (Run 14).
- [ ] The Broken Program's moved pad looks natural (Run 14).

### The finale

- [ ] The cradle's 7 clicks, the crown riding up and over the top beam; the crown's chain's lower end doesn't look ragged (Run 15).
- [ ] The finale beam at 4.52 m, only 0.4 m over the Pulley's work lamp rod (Run 15).
- [ ] The red spot on the top beam before the crown is up (Run 15).
- [ ] The cube's petals at the edge of the final shot's view (Run 15).
- [ ] LOVE reads clearly from the top of the dome in the final shot (Run 15).
- [ ] The jar's note "you won ♥" reads (Run 15).

### The testing tools (Run 17)

- [ ] "next step" from a fresh game: 55 clicks (Run 23: the 7 little jesters and the ride too; Run 21: 47, the 7 gates; 48 in Run 20) play the whole game; each one lands you facing the right machine, close enough to use it; the label always names the next step (Run 17).
- [ ] After a skip or a hand solve, "next step" carries on from the first step not done, never repeating one (Run 17).
- [ ] Step 44 opens the jar's note at once; step 45 plays the final shot (Run 17; Run 21's numbers).
- [ ] A click on the corner map opens the big map; the wheel zooms smoothly round the mouse to 8×; a drag pans; a short drag never jumps you (Run 17).
- [ ] The crosshair's x and z, and a click landing you exactly there (facing north); the footprints match the machines where you land (Run 17).
- [ ] The sector names stay readable at every zoom; the live loop and branch lines match the beams in the world (Run 17).

### Run 18: the Gate fixes, its speed, the world upgrade

- [ ] **The bands inside the column**: each ring's bands are soft warm glows in the column's own clouds, soft at their top and bottom, never tape or wire wrapped round it; no rim past the column's sides; dark bands only a faint thin outline (you can still count 8); no hard black gaps (Run 18).
- [ ] The bands still read from each Ring Lock (L from Ring 1, O, V, E nearer), and from across the disc (Run 18).
- [ ] The processor's flashed bytes low on the column are soft glowing bands, not thin white wire rings (Run 18).
- [ ] The Gate's receiver ring: a slim brass band with a narrow glass strip, glowing warm red softly only where the branch lands (Run 18).
- [ ] The half buried brass pipes near the Gate stay brass (green patina) with the loop held, never glossy red; brass under the beam keeps its color with a warm hot spot (Run 18).
- [ ] The crystals look like glass (the water through them, facets, a soft inner glow, light along the edges), dimmer; the Gate's pale gold, not white (Run 18).
- [ ] **The Gate's frame rate**: with ?perf at the landing spot facing north, south and toward the Workbench: the fps, the step it settles on, and "the last step down". Walk out past 45 m after a step down there: it should step back up within about 20 s of smooth frames (Run 18).
- [ ] Standing right by the column, its clouds look a little smoother (fewer fine wisps) than from 30 m: no pop as you walk in or out (Run 18).
- [ ] The Workbench and the processor vanish past 40 m, their lamps and carved digits past 15 m: not noticed while playing? (Run 18)
- [ ] **The elements by ring**: walk from the Gate out to the edge: Ring 4 fire (ash dark sand, ember cracks breathing, hot vents with shimmer and sparks, charred rocks), Ring 3 air (pale silvery sand, bubble columns from vents, jellyfish), Ring 2 earth (darker sand, pebbles near you, boulders, fossils, roots, falling silt), Ring 1 water (blue green sand, ribbed ripples, kelp swaying, shells, coral, current motes). Soft blends at the ring borders (Run 18).
- [ ] No prop on a pad, in a beam, on a surge's path, or in the landing spot's view north; none pops in or out as you walk (they shrink away at 70 m) (Run 18).
- [ ] LOVE and the solved bits still read from the dome in the final shot (the elements step back then) (Run 18).
- [ ] **The hills under the beams**: dunes and rolling hills up to about 4 m between the pads; every pad flat; the Gate's area still gentle; under the red loop and the branch the sand stays low (no hill near a beam); walking up and down feels smooth (Run 18).
- [ ] The relay masts, Addresses' rods and posts, the surges, the crystals, the lanterns and the grass all sit on the hills' real sand (nothing floats or sinks) (Run 18).
- [ ] **The drifts and shadows**: sand banked softly against every machine's, lantern's and stone's base and the column's foot; the sand darker under and round each machine, a little more on the side away from the light; machines darker where they meet the sand; small dark spots under the lanterns and round the crystal clusters (Run 18).
- [ ] **The accents**: the harlequin band (red and black diamonds, or the act's lamp color, with brass lines) round every machine's stone base; small brass bells swinging on every lantern's top (Run 18; Run 19 took the masks off the Ring Locks).
- [ ] (Run 19 changed the rabbit and the jester: see the Run 19 group.) **The rabbit**: it follows a few meters behind and to one side, hopping; it sits when you stop, twitches its ears, looks round; it never gets under the center dot or in a close view; after a map jump or a flight it pops back in behind you; it never walks through a machine or the column (Run 18).
- [ ] **The jester**: about 1.4 m, brass and worn velvet, a porcelain face, bells on his cap, his key turning; he creeps to a machine, crouches at its side or back and tinkers (sparks, a tiny tick near); come within 6 m and he scurries off; never in a beam, on a usable part or in the view north; gone far from every machine (Run 18).

### Run 19: the column's light, the drums, the finale step, the jester, the rabbit's hints

- [ ] **The column as a ray of light**: from Ring Lock L (197 m), O, V and E, and from across the disc, the column reads as one tall ray of light, not a stack of rings; a lit bit is a brighter, warmer stretch of it; a dark bit is just the ray's own light (never darker than it); bits fade into each other; between bits only a very faint thin seam, still enough to count 8 (Run 19).
- [ ] Near the Gate (the landing spot, the processor) the clouds are the column's own light; a lit bit glows warm in them; the seams are faint lines, never dark rings (Run 19).
- [ ] **The processor's flashes**: each byte rises up the column as 8 soft pulses of light in a short train (lit bits bright, dark bits faint), each a glow about 1.5 m tall that brightens in, travels up and fades out; no hard edged circles (Run 19).
- [ ] **The receiver ring's mount**: four fluted brass struts from the collar at the column's foot up to the ring (riveted clamps where they meet it, a small gear pair and a turnbuckle on each, a thin cable up one); none in the red loop's way or where the branch lands (Run 19).
- [ ] **The drums**: on every program machine, the processor and the Workbench, each drum sits behind a brass faceplate with one window: only the digit facing you shows (an odometer), with a faint glint on its glass; turning it shows the next digit in the window; clicks still work as before (Run 19).
- [ ] The drums' digits are narrower (odometer digits): still easy to read at 2.5 m? (Run 19)
- [ ] **The held loop**: through the whole game (and after the finale), ?perf's laser line says "ends at switchboard · LOCKED"; if it ever says "re-aimed", tell me what you did just before (Run 19).
- [ ] **Step 51** ("next step"; Run 21: 44; 45 in Run 20, 37 before): the cube opens at once and the jar is down with its note open, wherever you stand. The label then reads "step 52 of 55: The final shot: close the note" (Run 19; Run 23's numbers).
- [ ] **The finale for a player**: once the processor is solved, a soft gold chime, and the corner map's Gate pulses gold until the cube opens; once the jar lands, its glow pulses and the corner map shows a small jar mark beside the Gate until you read the note (Run 19).
- [ ] **The jester, a real character**: about 1.5 m, a clockwork body with ball joints, worn red and black velvet, a porcelain face, a cap with three bouncing bells, his key turning. He walks with a real gait (legs bend, arms swing, cap bounces), skips lightly now and then, turns smoothly (Run 19).
- [ ] He is easy to find: usually 12 to 35 m from you, often crossing ahead of you; now and then he fiddles at a machine's side or back (sparks, a tiny tick near), juggles three brass balls on open sand, or peeks out from behind a machine at you, then skips off. Walk at him: he skips away before you get within 8 m. Never in a beam, on a machine's front, through a machine or the column, or in the landing spot's view north; gone in the final shot (Run 19).
- [ ] No masks on the Ring Locks any more; the harlequin bands and the lantern bells are still there (Run 19).
- [ ] **The rabbit**: soft white with a faint rim of light, readable in the dark water; pink inner ears, dark eyes. While you walk he hops alongside, 2 to 4 m away, a little ahead or to one side. Stop: he hops to about 3 m in front of you, a little to one side (never under the center dot while you aim at a machine), and sits facing you, ears twitching, now and then looking round or grooming; he stays until you have moved about 1.5 m. After a jump or a flight he pops in nearby, out of view. Never in a close view or the final shot (Run 19).
- [ ] **His hints**: click him (within 6 m): he sits up, ears up, and a paper card shows at the bottom middle (Caveat title, serif text) for 8 s or until you move or click again. Check the hints in section 7b read well and never give an answer away (Run 19).
- [ ] **Speed**: ?perf shows "webgl renderer: …" (the game's own context: Intel or Radeon?). The ladder now has a 0.7x low step at 60 fps before 30 fps: does it settle there instead of 30 fps? (Run 19)

### Run 20: the pointer, the sector gates, the light installations

(Run 21 changed the gates and rebuilt the installations: where a Run 20 line below says 8 gates, a ring fence, a stool, The Vault's jester, the 12 old kinds or the pools on the sand, the "Run 21" group after this one wins.)

- [ ] **The use reach**: E works from about 4.5 m now (from your eyes), on every machine, the cradle, the jar; the rabbit from 6 m. Every close view still glides in to the right pose from there. Aiming past a near machine never picks the one behind it.
- [ ] **The hover ring**: with the center dot on something usable, a soft glowing ring forms round it, breathing gently, a slow shimmer running round its rim. Small at 4.5 m, growing smoothly as you walk in, about 3 times as wide at 1 m (and no wider). Off anything usable: the plain tiny dot.
- [ ] **Each fence's look** (8, in its act's lamp color: amber at Honeycomb and First Words, emerald at The Abacus and The Vault, violet at Doors and One Crystal, ice blue at Light Jars and Loops): fluted brass posts on small carved stone feet, glass insulators glowing on top with a little brass finial, 4 thin strands of soft light between them, shimmering gently, a faint crackle (and a tiny tick) right next to them; the brass arch with its scrolled crest on the side you come in; the branch passing high over it.
- [ ] **You can't get in** while it is shut: walking, jogging, running, flying (any height), a map jump (you land outside its arch), a map flight (the same), "next step" (it stands you at the gate machine).
- [ ] **Each little jester** (about 0.9 m): Honeycomb's drummer (amber and black, three points), First Words' lute player (gold and teal, two points), The Abacus' bell ringer (green and gold, a floppy point), The Vault's lantern bearer (plum and green, a crown of bells), Doors' key keeper (violet and silver, three points, a big key ring), One Crystal's juggler (blue and orange, two points), Light Jars' napper (navy and cream, a floppy cap: leaning on the arch, he wakes as you come near), Loops' reader (red and cream, a crown of bells, a tiny book). Each taps a foot, looks at you as you come near, waves once. Solved: he bows, steps aside and sits on his little stool for good (and is found sitting there next time).
- [ ] **Each gate machine** (section 3, "Before" each fenced lesson): readable, every part easy to click (big hit boxes), current running as light along its copper wires, a shorted wire glowing hot orange; it completes by itself with a chime.
- [ ] **The fence powering down**: the strands fade out post by post from the arch round both sides, the insulators dim, the doors swing open inward; it stays open (and is open after a reload).
- [ ] **The rabbit's gate hints** at a fenced sector (section 7b, steps 7, 10, 13, 20, 23, 27, 34, 38): about the gate machine, a nudge then stronger, never its numbers or settings.
- [ ] **The Codex**: a new entry after each fenced lesson, "a sector gate" (???) until solved, then its name and a small ink circuit drawing; the cheat sheet gets a "Circuits: Ohm's law" table once any gate is solved, and still fits one page.
- [ ] **The maps**: each fence a thin ring in its act's color round its sector, its arch marked; dashed once open (the corner map and the big map).
- [ ] **A Run 19 save** (version 10) loads with your progress: every gate of a sector you had already solved is open; the next one you reach is shut.
- [ ] **The light installations in each act and element** (1 or 2 by every sector's pad, 3 round the Gate; the big map shows them as small warm dots): the street lamp, the globe tree, the half buried chandelier, the swinging birdcage, the diving helmet, the ship's lantern on its broken mast, the glass mushrooms, the turning lighthouse lens, the bobbing buoys, the jester's lantern, the music box with its dancer, the tipped telescope. Their light tinted by the act; kelp round them in Ring 1 (Water), rocks in Ring 2 (Earth), a jellyfish float over them in Ring 3 (Air), an ember brazier beside them in Ring 4 (Fire). None in a beam, on a pad, in a fence, or in the view north from the landing spot; you walk round them.
- [ ] **The pools on the sand**: a soft warm pool under each near one; walking about, none pops on or off (they fade).
- [ ] **The glow from far**: across the dark water they read as small warm points; the world a little less dark overall, still dark.
- [ ] **The frame rate near them** (and near a fence with its machine and jester): 60 fps held; note the ?perf meter's long frame causes ("world: light installations", "world: sector gates").
- [ ] **LOVE from the dome** (the final shot): the installations step back to soft warm dots; the word still reads clearly.

### Run 21: speed, the wedge gates, the installations rebuilt

**Speed** (Brave, the 2018 MacBook Pro; `?perf` on):
- [ ] **Late compiles and uploads read 0**: the meter's line "since landing: late compiles: 0 · late uploads: 0" stays at 0 for a whole session: open sand, the Gate, every fence and its jester, the installations, a map jump, the big map opened, the Codex, the finale. If either is ever above 0, the line names the program (send me that line).
- [ ] **No long "world: building N shaders" or "world: uploading a texture"** in "long frames came from" after landing (Run 20 showed both: 550 ms at the Gate, 2.4 s after landing).
- [ ] **An unknown GPU starts at 1x high** (Brave hides the GPU): the meter's "quality high at 1x (step 3 of 8)" right after landing.
- [ ] **The frame rate in open sand at step 1** (Run 20: 9 fps at 0.7x low): write down the fps and the quality step it settles at after a minute; turn round slowly; note "long frames came from".
- [ ] **The frame rate at the Gate** (Run 20: 14 fps at 1.25x high): the same, standing at the landing spot facing north, then south, then toward the Workbench.
- [ ] **The sand at medium and low**: no ripples, pebbles or ember cracks (the sand texture's own bumps stay); at high they are back. No pools of light from the installations on the sand anywhere (gone).
- [ ] **The Gate column** at high: its clouds look about as before (a little less of the finest detail); the binary rain a little thinner.

**The 7 sector gates and their wedge fences** (Run 22: the posts, strands, arch and doors are gone: see the Run 22 group's walls of light):
- [ ] **7 gates**: Honeycomb, First Words, The Abacus, Doors, One Crystal, Light Jars, Loops. The Vault has no fence, machine or jester now (the Wing Stone is free).
- [ ] **Each fence runs round its whole sector**: along both slice lines and its ring edges (its inner and outer arcs), just inside the sector's seam; a Ring 1 sector (Honeycomb, First Words) has no fence along the disc's wall. One Crystal's and Loops' fences run side by side along their shared edge.
- [ ] **It rises** out of the sand when its sector opens; standing inside the sector then, you are set outside its arch, facing it.
- [ ] **Its height**: posts about 1.6 m, strands up to 1.5 m following the sand; the held loop's red beam (Light Jars' outer edge, beside Loops' slice line) and the branch (everywhere) pass over the strands, never through a post or the arch; Addresses' glass rods pass under Light Jars' lowest strand.
- [ ] **From afar** a shut fence's strands read as soft lines of light in its act's color; near, each post has its brass rings and finial (far off they are plain posts).
- [ ] **Its arch** on the sector's edge where the branch comes in (Honeycomb's faces west north west, First Words' north north east, The Abacus' south, Doors' south south west, One Crystal's east south east, Light Jars' west north west, Loops' east south east), the gate machine outside on its right as you face it, the little jester on its left.
- [ ] **You can't get in** while it is shut: walking, jogging, running and flying along and at it; the rabbit and the big jester never inside; a map jump or flight into the sector lands you outside its arch; "next step" stands you at its gate machine.
- [ ] **Solved**: the strands fade out from the arch round both ways, the doors swing open into the sector; you walk in through the arch.
- [ ] (Run 21; Run 23: no longer: they hang out on their own spots) **The little jesters sit on the sand**: solved, he bows, steps aside and sits down on the sand by the arch, legs out, leaning back on his hands (no stool anywhere); after a reload he is found sitting there.
- [ ] **The maps**: each fence a thin line round its sector in its act's color, its arch marked, dashed once open; a fence not risen yet is not drawn.
- [ ] **Saves**: a Run 20 save (version 11) loads with The Vault's gate gone and everything else as it was; a Run 19 save (version 10) as in Run 20.

**The light installations, rebuilt** (one by every sector's pad, 3 round the Gate):
- [ ] **Each reads as part of its act's machinery**, never a random object: Act 1 the insulator post (three ribbed glass insulators) and the cable drum with its glowing core; Act 2 the telegraph pole with glowing insulators and the honeycomb lantern; Act 3 the gear lamp (its gear turning slowly) and the counting frame of glowing beads; Act 4 the observatory lamp on its tripod and the armillary (rings turning round a crystal heart); Act 5 the organ pipe lamps and the steam lantern on its flywheel stand; the Gate's pale gold crystal braziers. Their ring's element dressing as before.
- [ ] **Their light is light, never a block**: each lamp a soft halo that fades to nothing at its edge (no disc, no rim); the observatory lamp's beam and the insulator post's spill a soft haze that fades along its length and toward its edges, with a few slow motes drifting in it, never a solid cone (the Run 20 telescope's white cone is gone).
- [ ] **No flashing**: each breathes slowly (one breath every 4 to 8 s, a small change), never flickers; their light on nearby machines breathes with it.
- [ ] **From afar** they read as warm points in the dark; in the final shot they step back so LOVE reads.

### Run 22: loading, the south start, the walls of light, the dwarf parade, the spider

**The loading animation** (reload the page with the Network tab's throttling, or on a slow connection):
- [ ] From the very first moment the page is black with **a small brass ring of 8 bit lamps** in the middle, **counting up in binary** (the top lamp is the highest bit, the bits go clockwise, so the lamp just left of the top blinks fastest), **a soft pale gold pulse** breathing in the ring's middle, and **a few 0s and 1s** drifting slowly round it in the digits' font. No words.
- [ ] It shows while the code downloads too (before the world starts building), and **fades out with the black** as you land; nothing of it is left after (no flicker, no frame drop at the fade).
- [ ] **The load feels quicker** than Run 21 (the textures, the HDR and the fonts now download side by side; the fences' geometry is far cheaper to build).

**The south start:**
- [ ] A fresh game (or "reset progress") puts you **near the disc's far south wall**, on open sand, **facing north toward the Gate**: the column of light far ahead, nothing standing in your view (no prop, no installation within 70 m in front of you), no pad, beam or installation within 20 m.
- [ ] The rabbit is beside you; the first hint says to head north to the Switchboard.
- [ ] **The Gate spot is unchanged**: at 10 m south of the Gate's middle (the old landing spot) the view north is as before, the Workbench on your left, the processor on your right; the jar later lands beside it.

**The walls of light** (every sector gate; a quick way: "unlock everything"):
- [ ] **A shut sector is closed by a curtain of light standing exactly on its seams** (its slice lines and ring edges; none along the disc's wall): thin soft vertical rays in its act's lamp color, brightest at the sand, fading softly to nothing at their tops (about 1.5 m) and edges, a slow shimmer running along the wall, small flush brass studs in the sand along it glowing softly. No posts, no wire, no arch, no doors.
- [ ] **Never a slab**: walk right up to it and along it, crouch your view down: the rays near you thin away (gone within about a meter of you), you see the dark between them, never a solid sheet of color. From far off a wall reads as **a soft band of light** in the fog.
- [ ] **One wall where two meet**: One Crystal's and Loops' shared ring edge is one wall (not two side by side). Try to slip through where seams meet (Doors' and Light Jars' corners touch at one point; every corner of every wall): you can't.
- [ ] **The beams pass over**: the held loop (Light Jars' outer edge) and the branch cross the walls well above the rays.
- [ ] **The gate machine and its little jester** stand just outside the wall where the branch comes in.
- [ ] **Solved**: the light drains down into the sand in a ripple running both ways from the gate machine along the whole wall (about 4 s), the studs sink into the sand, only the glowing seam on the sand is left; walk in anywhere. Reload: no wall at all. The maps no longer draw it.
- [ ] **Their cost** (?perf): the fps standing beside a shut wall facing it, and at a gate machine (Run 21's fences there: 3 draws, 93k vertices; now 2 draws, 29k vertices, a cheap light).

**The dwarf parade:**
- [ ] After solving a gate, the little jester bows and sits on the sand; the ring forms round the dot on him within 4.5 m; E or a click: **he hops up, waves and follows you**.
- [ ] **The parade trails behind you** and to the sides, each in his own place (collect a few), never under the center dot, never in a close view, never through a machine or a wall; when you stop they sit down on the sand; when you walk on they get up and follow; they keep up with your jog and run.
- [ ] After a map jump or a flight they pop in behind you (out of view). Hidden in the final shot. After a reload the collected ones are with you from the start.
- [ ] **The rabbit's new hint**: near an uncollected jester by his open gate, a click on the rabbit says "The little jester looks lonely. Click him!" (once a visit).

**The spider robot:**
- [ ] **Its look**: dark gunmetal plates with fine panel lines and worn bright edges, 8 jointed legs with hip and knee drums and a piston on each upper leg, a cluster of camera lenses with a cold blue glint in each, a thin red laser from a small emitter on top pointing where it heads, a small scanning red dot on the sand. About 1.2 m tall, 2.4 m across. Modern, clearly not part of the steampunk machines.
- [ ] **Its gait**: legs in two alternating sets, standing feet planted (no sliding), swinging feet lifted and set down ahead, the body bobbing a little; turning in place it steps round; a soft servo whir near you.
- [ ] **It starts far away** (north side): the first minutes are calm. It roams; seeing you (not through machines) it hunts you; it never comes into the Gate's area (stand there: it waits at the edge); it never walks through a machine, a shut wall or an installation.
- [ ] (Run 23: replaced by its sensors, below) **Its strength**: with no jester collected, walking it catches you, holding Shift (jog) outruns it, Run outruns it easily. With each jester collected it is slower and sees less far (?perf's "spider:" line shows its speed and sight). With all 7 it powers down: its lenses go dark, its legs fold, it sinks into the sand, gone for good (also after a reload).
- [ ] (Run 23: now only the big map and the Codex) **It freezes** (laser and all) while you are in any close view (a machine, a gate machine), the map, the Codex or the rabbit's card, and goes on when you come out.
- [ ] Dev panel: "spider off" hides it, "spider on" brings it back.

**Your 3 lives:**
- [ ] Three small brass bulbs beside the corner map, lit warm (no words).
- [ ] The spider reaching you: a short red flash at the screen's edges, a zap, one bulb goes dark, and the spider disappears and comes back far away (out of your view).
- [ ] All 3 lost: the screen dims, you are back at the start facing north, all bulbs lit again, your progress kept, the spider far away. Lives are kept over a reload.

### Run 23: the spider's sensors, the hangouts, the full walkthrough

**The spider:**
- [ ] **On the maps**: a small red marker with its heading on the corner map and on the big map whenever it is on (grey once tame, gone when switched off). It matches where it really is.
- [ ] **With no jester collected it finds you from anywhere**: wherever you are (behind a machine too) it heads straight for you, at 4.1 m/s, round the walls of light (it should not stall behind a long wall: dev panel's "spider to me" helps start it 40 m off). Walking it catches up; Shift outruns it.
- [ ] **The lock**: within about 18 m with a clear line it stops about 8 m away and aims; its red dot climbs up onto you. Only while the dot is on you a **red glow builds at the screen's edges** with a **rising tone**; after 3 s of it: the zap, a bulb goes dark, it reappears far away and leaves you alone 5 s. Step behind a machine, run out of range or into the Gate's area: the glow drains in about a second.
- [ ] **It hunts you in a close view**: open any puzzle with the spider near: it keeps coming and aims; the red glow and the tone show over the close view, so you can back out and run. The big map and the Codex still pause it.
- [ ] **Weaker sensors by jesters** (?perf's spider line: its mode, "finds you within …", the lock time): with 1 it finds you only within 140 m (with a clear line), then 100, 70, 50, 35, 22 m; it heads for its guess of your spot (a little off), searches round there, and its dot wobbles more (with 4 or more the lock rarely builds while you stand 8 m off). Its speed never changes.
- [ ] **Tame at 7**: its lenses calm white, it roams aimlessly, its laser only scans the sand, it ignores you; the bulbs hide.
- [ ] **Riding**: the dot on it within 4.5 m, E or a click: you are up on its back (eyes 2.3 m up); W A S D: it turns and walks the way you look, fast (15 m/s, Shift 22); the mouse looks round; its legs keep planting (no sliding); it keeps out of the column and machines (it may enter the Gate's area). E gets you off beside it. No Fly, no close views, no map flights while riding; a map jump gets you off first. The rabbit, the parade and the big jester pop in behind you once it stops. A reload puts you on foot.
- [ ] After each life lost the rabbit pops up with "psst…": "The spider's eyes get muddled by company. The big jester knows where the little ones hide."

**The little jesters and the big jester:**
- [ ] **The hangouts** (section 3's table): each little jester on his own spot of open sand, far from the gates, playing his idle (drum, lute, bell, keys, juggling, a nap that ends as you come near, a book), tapping a foot, waving as you come near. Collectable any time (his gate open or not).
- [ ] Solving a gate only drains its wall (no jester bows or sits there any more).
- [ ] **The big jester leads**: chase him while any little one is left: he skips toward the nearest one, 9 to 16 m ahead, glancing back, waiting if you stop; by him he steps aside, points at him and juggles; you never get within 8 m of him.
- [ ] **At 7 he joins the parade** beside the rabbit: no fleeing, keeping up, never under the center dot, never in a close view.
- [ ] The rabbit's "The little jester looks lonely. Click him!" near an uncollected one at his hangout.

**The dev tools:**
- [ ] **The cheat button**: in every close view (each puzzle, each gate machine, the cradle, the processor, both stones, the jar's note) a small brass "cheat" button bottom right; it enters the answer one click every 0.45 s from where the machine is now, every part moving as if clicked (try it after clicking a few things wrong first).
- [ ] **Play the whole game** (dev panel): from a fresh game it glides to each step (a rising arc, never a jump), opens the close view, holds, cheats, holds on the solve, backs out and follows the light (the surge, the branch, a wall draining, a Ring Lock's bands); the loop's 9 s hold, the finale at real speed and the ride at the end; pause / resume (any key pauses), next, 1x 2x 4x, stop. The spider stays off until the ride. About 14 min at 1x.
- [ ] "Next step": 55 steps (the 7 little jesters after their gates, the ride last).

### The power ups, the Codex, the sheet

- [ ] The Run Stone's strip reads as TURN to someone who knows ASCII; its plate lamps light one a turn; 3 turns unlock Run; Shift then runs (Run 16).
- [ ] The Wing Stone's wings unfold; Space jumps, holding rises to 14 m, you glide and settle; you can't fly through the column or a machine (Run 16).
- [ ] With Fly, an M map click on an opened sector flies you there in a smooth arc and lands you by its machine; a locked one does nothing (Run 16).
- [ ] Flying near a machine: its walk-round circle reaches up at every height (so you never pass through it), which may feel like an invisible wall in the air (Run 16).
- [ ] The Run Stone's turn is read from where you look (the mouse), so turn with the mouse while standing on the plate (Run 16).
- [ ] The Codex: the book's look (old paper, brass corners, Caveat title, serif text), the "???" entries, the drawings, the page count and gems; C and Esc close it; walking stops while it is open (Run 16).
- [ ] The cheat sheet: fits one page in Brave's print preview on both A4 and Letter; "Save as PDF" gives one page (Run 16).

## 9. Reporting a problem to me

For each problem, note:

1. **Where**: the sector (its name or number from the map), or "the Gate",
   and roughly where in it (which side of the machine).
2. **What you did** just before (the clicks, or "walked in from the
   north").
3. **What you saw**, and what you expected.
4. **A screenshot**: Cmd+Shift+4 (it lands on the Desktop as "Screenshot
   …"); tell me its file name. With the frame meter on (F), the
   screenshot also shows the frame rate.
5. If it was slow: press F (and try `?perf` added to the address, e.g.
   http://localhost:4173/?play&perf) and copy the meter's lines.
6. Whether it was `?play` or the dev address, and whether you used a skip
   button first.
