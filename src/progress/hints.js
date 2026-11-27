import { STEPS, nextStep } from '../dev/walkthrough.js'
import { GATE_ID, sectorIdAt } from '../sectors/geometry.js'
import { SPINE_IDS } from '../beam/spine.js'
import { BRANCH_IDS } from '../beam/branch.js'
import { FENCE_SECTORS } from '../levels/gates/index.js'
import { FENCED } from '../levels/gates/fences.js'
import { hangoutOf } from '../world/hangouts.js'
import config from '../game.config.js'

// THE RABBIT'S HINTS (Run 19), in plain JavaScript. Click the white rabbit
// (world/Critters.jsx) and its little card shows one of these. They are
// FREE (no gems: the 7 gems still all come from the main path) and NEVER
// the answer (never the byte, the setting or the letter itself: the Node
// test checks every one against the real answers).
//
// One entry per step of the game, in the walkthrough's order (dev/
// walkthrough.js STEPS: each of the 33 sectors, the second byte, the
// loop's aiming, the cradle, the jar and its note, both stones):
//  look    what to look for (a "this way" hint names it, with a compass direction)
//  nudge   the first click's hint, standing at it
//  strong  the next click's (and every click after it), a stronger hint
// Which one (hintFor): the step in the sector you stand in, if its puzzle
// is not done and it is there to do now; otherwise the next step not done,
// as a short nudge pointing where to go. Plain short sentences, warm and a
// little playful, under 20 words each.
const BASE = [
  // 1 to 6: Act 1
  { look: 'a stone panel with brass levers and a glowing orb on top', nudge: 'Watch the orb on top. A green flash means a byte is about to start.', strong: 'After the green, each color is a bit: yellow means on, blue means off. Copy them onto the levers.' },
  { look: 'a tall brass frame with a mirror cube on a chain', nudge: 'Read the carved plaque. The mirror cube should ride up to that notch.', strong: 'Each weight is worth double the next. Hang only the weights that add up to the plaque.' },
  { look: 'a stone drum with a mirror cube and an arrow in the sand', nudge: 'Turn the cube until its mirror points the way the sand arrow points.', strong: 'The levers count turns in binary, the left lever biggest. Count the turning steps to the arrow.' },
  { look: 'another mirror cube on a drum, with its own carved arrow', nudge: 'Same trick as the west mirror: line its mirror up with its arrow.', strong: 'Count how many steps round the arrow sits, then write that count on the levers, left biggest.' },
  { look: 'the Switchboard, its orb now flashing a faster byte', nudge: 'The Switchboard woke up! Its orb has a new, faster byte to copy.', strong: 'Same colors as before, just quicker. Wait for green, then catch each bit in order.' },
  { look: 'the Pulley, where the laser ends', nudge: 'Bounce the laser home: the Pulley cube, the west mirror, the east mirror, then the Switchboard.', strong: "The Pulley's cube must hang at the laser's height. Then turn each mirror toward the next, and wait." },
  // 7 to 10: Act 2, Signal
  { look: 'a honeycomb wall crawling with brass hornets', nudge: 'The plaque shows a number in hex. Every cell shows a hex digit and its bits.', strong: "Find the plaque's digits on the comb. Copy each cell's little lamps onto its group of levers." },
  { look: 'a square grid of stones with extra stones round its edges', nudge: 'A stone in the grid is lying! The edge stones say whether each line should be even.', strong: 'Find the row that breaks its edge stone, then the column. The liar sits where they cross.' },
  { look: 'a telegraph mast, a paper tape and a brass typewriter', nudge: 'The tape holds letters as holes. Each column of holes is a byte.', strong: 'A hole means on. Read each column down from its biggest bit at the top, and type its letter.' },
  { look: 'a great brass ring with a letter wheel', nudge: 'Look up at the Gate column. New bands of light just appeared on it!', strong: 'Read the bands top to bottom as a byte, bright means on. Turn the wheel to that letter.' },
  // 11 to 18: Act 3, Arithmetic
  { look: 'a counting frame with rows of beads', nudge: 'The top rows are fixed numbers. The bottom row should hold their sum.', strong: 'Add like in grade school: start at the small end and carry when a column overflows.' },
  { look: 'a row of lamps and big levers carved with arrows', nudge: 'The arrow levers slide every bit over at once. The plaque shows the goal.', strong: 'Sliding the bits toward the small end halves the number. Slide until the lamps read the plaque.' },
  { look: 'a register, shifted rows and a plaque with a times sign', nudge: 'Multiplying in binary is just shifting and adding. Each row is the register, shifted.', strong: "Drop in the rows that match the plaque's lit bits. Added up, they make the product." },
  { look: 'a ring of marks, half of them dark, beside a bank of levers', nudge: 'The dark marks are negative numbers. The plaque wants its minus number as a byte.', strong: 'Set the plain number, pull the invert lever to flip every bit, then pull the plus lever.' },
  { look: 'an adding engine with a subtraction carved on its plaque', nudge: 'This engine can only add. To take away, add a negative number instead.', strong: 'Make the number you take away negative: flip all its bits, add the smallest bit, set the row.' },
  { look: 'an odometer of wheels that is nearly full, with weights to hang', nudge: 'The odometer is almost full. Push it past the top and it rolls over!', strong: "Work out how far it is to the top, plus the extra to reach the plaque. Hang that much." },
  { look: 'a great round vault door with lecterns of equations', nudge: 'Each lectern hides a mystery number. Solve its little equation to find it.', strong: 'Work backward: undo the adding, the taking away or the doubling, then set each answer.' },
  { look: 'another great brass ring with a letter wheel', nudge: 'Check the Gate column. A new byte of light glows above the older bands.', strong: 'Read the new bands top to bottom, bright means on, and find that letter on the wheel.' },
  // 19 to 26: Act 4, Logic and Light
  { look: 'tall glass doors and a console of crystals', nudge: 'The target row lights only for some inputs. Each crystal changes what passes through.', strong: 'Click a crystal to change its gate. Watch the inputs cycle until the lights match the row.' },
  { look: 'rows of glass poppies, a few of them glowing', nudge: 'Pressing a poppy flips it and its neighbors. Can you light the whole field?', strong: 'Order never matters, and pressing twice undoes it. Fix the field row by row from the far side.' },
  { look: 'a round stone door with sealed stones and crystal cradles', nudge: 'Each sealed stone hides a logic gate. Try its levers and watch when it lights.', strong: 'Note which lever pairs light each stone, then click its cradle until its crystal matches.' },
  { look: 'boards of crystals fed by little mirrors', nudge: 'Every crystal here is the same gate. Clever wiring makes it act like others.', strong: 'A crystal fed the same input twice flips it. Chain crystals to build each board.' },
  { look: 'two crystal sockets and a carved table of sums', nudge: 'Adding a pair of bits makes a sum bit and a carry bit. Each socket needs a gate.', strong: 'In the table, the sum lights when the bits differ, the carry when both are on.' },
  { look: 'stations with carry mirrors and lecterns of sums', nudge: 'A carry must pass from station to station. Every socket and mirror plays a part.', strong: 'A carry comes out if either path makes a carry. Set every carry socket alike, then link the mirrors.' },
  { look: 'coded bytes, key levers and little type wheels', nudge: 'The key flips the coded bytes into a word. You have seen this key before!', strong: 'The key is the byte you read on the Gate for the outer ring. Set it on the levers.' },
  { look: 'a brass letter ring standing just off the beam', nudge: 'Another byte of light just rose on the Gate column. Go have a look!', strong: 'Read the newest bands top to bottom, bright means on, and turn the wheel to that letter.' },
  // 27 to 34: Act 5, The Machine
  { look: 'a beat lamp, a bell and a great shutter wheel', nudge: 'The lamp pulses with the Gate. The tick should land right on its beat.', strong: 'The levers set the tick in eighths of a second. Count how many eighths fill a beat.' },
  { look: 'a row of glass jars under a flashing rail', nudge: 'The rail flashes bytes in turn. The write lever stores the byte that comes next.', strong: "Find the plaque's byte on the rail, then pull write just before it comes round." },
  { look: 'a memory wall of rows with a little lever dial', nudge: "Each row of the wall has an address. Find the row holding Light Jars' byte.", strong: "Number the rows from the top, starting with the smallest number. Set that row's number on the dial." },
  { look: 'a punched brass roll, a pixel board and a carved target', nudge: "The roll is a program. Each line's wheels say what it does and to what.", strong: "Follow the target's path cell by cell. Each line should move the little bot to the next cell." },
  { look: 'a program roll beside a ring of tiny mirrors', nudge: 'This program should run forever, round and round the carved cycle.', strong: 'Make the bot step along the carved path, then jump back up so it repeats.' },
  { look: 'a program roll with arrow wheels and hornets on its board', nudge: 'The bot must reach its nest without landing on a hornet. Some lines can choose.', strong: "Arrow wheels pick a direction. A conditional jump can stop the run once the bot is home." },
  { look: 'a long program roll drawing a broken letter', nudge: 'The board draws a letter with a mistake. Only a single line is wrong.', strong: "Watch which step draws the stray cell. Open that line's number and nudge its opcode." },
  { look: 'the last brass letter ring, near the Gate', nudge: 'Look high up the Gate column: the very top bands are new.', strong: 'Read the highest bands top to bottom, bright means on, and turn the wheel to that letter.' },
  // 35 to 38: the Gate
  { look: 'a stone pedestal with a ring of sockets beside the Pulley', nudge: 'Your gems belong in the cradle by the Pulley. Each gem lifts a mirror higher.', strong: 'Click the cradle for each gem you carry. When it is full, the crown mirror tips over the top.' },
  { look: "a brass console with a wall of letters at the Gate's foot", nudge: 'The processor flashes letters up the column. Make it spell the word the bands spell.', strong: "Load a letter's address, flash it, add your way to the next letter, and loop until done." },
  { look: 'the black cube high above the Gate', nudge: 'Look way up at the black cube on the dome. Something wonderful is coming.', strong: 'Wait for the cube to open, then find the glowing jar just south of the Gate column.' },
  { look: 'the glowing jar on the sand just south of the Gate column', nudge: 'There is a jar on the sand! Click it and read what is inside.', strong: 'Read the note, then step back out of it, and enjoy the view.' },
  // 39 and 40: the power ups
  { look: 'a carved slab with a round brass plate in front of it', nudge: "The slab's brass strip spells a word in punched holes. Do what it says!", strong: 'Stand on the round plate and keep turning the same way, quickly, without stopping.' },
  { look: 'a carved slab with a little sum and a row of small stones', nudge: "Solve the slab's little sum to find the mystery number.", strong: 'Take the added part away from the result, then light the small stones to spell it.' },
]
// (Run 20) THE SECTOR GATES' HINTS (one a gate, two levels: about its gate machine, never its numbers, settings or orientations)
export const GATE_HINTS = {
  H: { look: 'a wall of amber light round the honeycomb, a gate machine by it', nudge: 'The lamp wants a whole loop of copper. Follow the wire round from the battery and back.', strong: 'Every switch along the loop must close. But a switch across the lamp only gives the current a shortcut.' },
  W: { look: 'a wall of amber light round the telegraph, a gate machine by it', nudge: 'The carving shows both lamps shining brightly. Dim lamps are sharing the battery between them.', strong: 'Give each lamp its own path to the battery, side by side, instead of end to end.' },
  A: { look: 'a wall of green light round the counting frame, a gate machine by it', nudge: 'The needle shows the current. Each coil you switch in makes the current harder to push.', strong: 'Current is the push divided by the resistance. Count the battery studs, then pick coils to match the mark.' },
  G: { look: 'a wall of violet light round the glass doors, a gate machine by it', nudge: 'Each glass arrow lets current pass only the way it points. Match the carved picture.', strong: 'Trace each path from the battery. Point the arrows so current reaches the lit lamp, not the dark lamp.' },
  N: { look: 'a wall of violet light round the great crystal, a gate machine by it', nudge: 'The latch lifts at its carved pull, never more. Pull too hard and it jams.', strong: 'The pull is the coil turns times the cells. Find the turns that make exactly the carved pull.' },
  J: { look: 'a wall of pale blue light round the jars, a gate machine by it', nudge: 'The tiny lever opens the way for the big current. That big current must never pass through it.', strong: "Plug the big lamp into the path the tiny current controls, never into the tiny lever's own wire." },
  Lp: { look: 'a pale blue wall of light round the program roll, a gate machine by it', nudge: "The jar fills and flashes. Its blink should keep time with the Gate's little lamp.", strong: "The blink waits resistance times capacitance beats. Count the little lamp's beats between its flashes." },
}
// (Run 23) THE LITTLE JESTERS' HINTS (one each, at his hangout: he only wants to be clicked)
export const DWARF_HINTS = {
  H: { look: 'a little jester drumming away on the open sand', nudge: 'Somebody is drumming out here. Follow the beat and say hello!', strong: 'Walk right up to the little drummer and click him. He wants to come along.' },
  W: { look: 'a little jester strumming a lute on the open sand', nudge: 'Hear the lute? A little musician is waiting for company.', strong: 'Walk up to the lute player and click him. He will follow you.' },
  A: { look: 'a little jester ringing a hand bell on the open sand', nudge: 'A tiny bell is ringing somewhere. Its ringer is lonely.', strong: 'Find the bell ringer, look at him and click him to take him along.' },
  G: { look: 'a little jester jingling a big ring of keys on the open sand', nudge: 'Somebody is jingling keys. Go and see who it is!', strong: 'Walk up to the key keeper and click him. He joins your parade.' },
  N: { look: 'a little jester juggling on the open sand', nudge: 'Little balls fly up and down out there. Go and watch!', strong: 'Walk up to the juggler and click him. He will follow you.' },
  J: { look: 'a little jester napping on his feet on the open sand', nudge: 'Somebody is snoozing out here. Wake him gently.', strong: 'Walk right up to the napper, and click him when he looks up.' },
  Lp: { look: 'a little jester reading a tiny book on the open sand', nudge: 'A little reader sits out here with his tiny book.', strong: 'Walk up to the reader and click him. He brings his book along.' },
}
// (Run 23) the last step: the tame spider
export const RIDE_HINT = { look: 'the spider, calm now, its lenses a soft white', nudge: 'The spider is tame now! Walk up to it and climb on.', strong: 'Look at the spider up close and click it. Steer with your keys, Shift for speed.' }
// every step's hint, in the walkthrough's order (Run 23: 55: its first 40, the 7 gates, the 7 little jesters, the ride)
export const HINTS = STEPS.map((s) => (s.fence ? GATE_HINTS[s.fence] : s.dwarf ? DWARF_HINTS[s.dwarf] : s.ride ? RIDE_HINT : BASE[s.base - 1]))
// (Run 22) a gate just opened, its little jester not collected yet: the rabbit's one new hint (near him)
export const DWARF_HINT = 'The little jester looks lonely. Click him!'
// (Run 23) shown once after each life the spider's lock takes (the rabbit pops up with it)
export const LIFE_HINT = "The spider's eyes get muddled by company. The big jester knows where the little ones hide."
// all done: one last card
export const ALL_DONE = 'You did everything! Wander, fly and enjoy the light.'
// the card's titles (Caveat): a nudge, a stronger hint, a way to go
export const TITLES = { nudge: 'psst…', strong: 'a bigger hint', go: 'this way', done: 'hooray' }

const COMPASS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest']
// The compass direction from (x, z) to `to` (north is −z, east +x).
export function compass(x, z, to) {
  const b = Math.atan2(to.x - x, -(to.z - z))
  return COMPASS[((Math.round(b / (Math.PI / 4)) % 8) + 8) % 8]
}
// The sector a step's own puzzle is in (its sector's state says it is there to do), or null.
const ACT1 = [SPINE_IDS.switchboard, SPINE_IDS.A, SPINE_IDS.B, SPINE_IDS.C]
function puzzleSector(s) {
  if (s.fence) return FENCE_SECTORS[s.fence] // (Run 20) a gate: its fenced sector
  if (s.key) return BRANCH_IDS[s.key]
  return s.n <= 4 ? ACT1[s.n - 1] : null
}
// The sectors a step's hint belongs to (standing in any of them: its own hint).
export function placesOf(s) {
  const c = s.machine().center
  const out = [sectorIdAt(c.x, c.z)]
  if (s.base === 6) out.push(SPINE_IDS.A, SPINE_IDS.B, SPINE_IDS.C) // (the aiming is done at all three)
  if (s.base === 37 || s.base === 38) out.push(GATE_ID)
  if (s.fence) out.push(FENCE_SECTORS[s.fence]) // (Run 20) a gate: anywhere in its fenced sector
  return out
}
// Is step s there to do now? (the next step, or a sector puzzle whose sector is open, or a stone that shows)
function openNow(s, p, next) {
  if (s === next) return true
  if (s.base === 39) return p.sectors[BRANCH_IDS.W].state !== 'locked'
  if (s.base === 40) return p.sectors[BRANCH_IDS.V].state !== 'locked'
  const id = puzzleSector(s)
  return id != null && p.sectors[id].state !== 'locked' && p.sectors[id].state !== 'solved'
}
// THE HINT for a click: where you stand (x, z) and the progress; `seen`
// counts this visit's clicks a step (a Map: never saved). Returns
// { n (the step, 0: all done), level ('nudge' | 'strong' | 'go' | 'done'), title, text }.
export function hintFor(p, x, z, seen) {
  const here = sectorIdAt(x, z)
  const next = nextStep(p)
  const step = STEPS.find((s) => !s.done(p) && openNow(s, p, next) && placesOf(s).includes(here))
  if (step) {
    const k = seen.get(step.n) ?? 0
    seen.set(step.n, k + 1)
    const level = k === 0 ? 'nudge' : 'strong'
    return { n: step.n, level, title: TITLES[level], text: HINTS[step.n - 1][level] }
  }
  // (Run 22) near a little jester not collected yet (Run 23: at his hangout, his gate open or not): once a visit, he is the hint (Run 23: after a puzzle there to do where you stand)
  for (const k of FENCED) {
    if (p.crew?.[k]) continue
    const h = hangoutOf(k)
    if (Math.hypot(h.x - x, h.z - z) > config.dwarves.hintNear || seen.get(`dwarf ${k}`)) continue
    seen.set(`dwarf ${k}`, 1)
    return { n: 0, level: 'dwarf', title: TITLES.nudge, text: DWARF_HINT }
  }
  if (!next) return { n: 0, level: 'done', title: TITLES.done, text: ALL_DONE }
  // a way to go: a compass direction and what to look for (step 6's aiming starts at the Pulley)
  const to = next.base === 6 ? STEPS[1].machine().center : next.machine().center
  const look = HINTS[next.n - 1].look
  return { n: next.n, level: 'go', title: TITLES.go, text: `Head ${compass(x, z, to)}. Look for ${look}.` }
}
