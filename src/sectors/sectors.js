import { DISC, GATE_ID, pointAt, ringBounds, sliceBounds } from './geometry.js'

// THE 33 SECTORS: every ring is one byte, every sector one bit. The rings
// spell LOVE in ASCII, from the outer edge in (Ring 1 = L ... Ring 4 = E).
// In every ring, slice 1 holds the byte's first (highest) bit and sits
// straight ahead of where you land (north); the bits follow clockwise as
// seen from the dome. The Gate in the middle is sector 33.
// Plain JavaScript (the Node tests read it too).

export const WORD = 'LOVE'
export const STATES = ['locked', 'new', 'open', 'solved']

// THE BEAM MAP (Run 8, GAME_DESIGN.md section 6): which lesson each sector
// holds. The 32 lessons still build in order (1 to 32: Signal, then
// Arithmetic, Logic and Light, the Machine), but they sit along the beam's
// path, not ring by ring; each Ring Lock stays in its own ring. Sector
// names are the lessons' names for now, except Act 1's machines.
// PLAN[sector id − 1] = [the sector's name, its lesson (1..32)]
export const PLAN = [
  // Ring 1 (L), slices 1..8
  ['The Switchboard', 1], ['Honeycomb', 5], ['The Liar', 6], ['First Words', 7], ['Ring Lock', 8], ['Full Adder', 22], ['The Cipher', 23], ['The Broken Program', 31],
  // Ring 2 (O)
  ['Take Away', 13], ['Overflow', 14], ['The Vault', 15], ['Ring Lock', 16], ['The Abacus', 9], ['Mirror Rails', 10], ['The Multiplier', 11], ['The Dark Ring', 12],
  // Ring 3 (V)
  ['Ring Lock', 24], ['The East Mirror', 4], ['Doors', 17], ['Poppy Field', 18], ['Truth Stones', 19], ['One Crystal', 20], ['Half Adder', 21], ['The West Mirror', 3],
  // Ring 4 (E)
  ['The Clock', 25], ['Light Jars', 26], ['Addresses', 27], ['Instructions', 28], ['The Pulley', 2], ['Loops', 29], ['Choices', 30], ['Ring Lock', 32],
]
export const LEVEL_NAMES = PLAN.map((p) => p[0])

// THE ACTS (Run 9, GAME_DESIGN.md "Art direction"): lessons 1–4 are Act 1
// (a sunken power station, red crystals), 5–8 Act 2 Signal (a hive and
// telegraph works, amber), 9–16 Act 3 Arithmetic (a clockwork counting
// house, emerald), 17–24 Act 4 Logic and Light (a glass and optics
// observatory, violet), 25–32 Act 5 The Machine (an organ and engine hall,
// ice blue). The Gate (33) is its own: pale gold and white.
export function actOf(lesson) {
  if (lesson > 32) return 0
  return lesson <= 4 ? 1 : lesson <= 8 ? 2 : lesson <= 16 ? 3 : lesson <= 24 ? 4 : 5
}
export const GATE_NAME = 'The Gate'

// A letter's 8 bits, highest first ('L' → '01001100').
export function byteOf(letter) {
  return letter.charCodeAt(0).toString(2).padStart(8, '0')
}

// Builds the list: id 1..32 (ring by ring, slice by slice), then the Gate (33).
export function makeSectors() {
  const list = []
  for (let ring = 1; ring <= DISC.rings; ring++) {
    const letter = WORD[ring - 1]
    const byte = byteOf(letter)
    const rb = ringBounds(ring)
    for (let slice = 1; slice <= DISC.slices; slice++) {
      const id = (ring - 1) * DISC.slices + slice
      const sb = sliceBounds(slice)
      const c = pointAt(sb.center, (rb.inner + rb.outer) / 2)
      list.push({
        id,
        ring,
        slice,
        letter,
        bit: Number(byte[slice - 1]),
        level: PLAN[id - 1][1], // the lesson it holds (1..32)
        name: LEVEL_NAMES[id - 1],
        center: { x: c.x, z: c.z },
        bounds: { inner: rb.inner, outer: rb.outer, from: sb.from, to: sb.to },
        state: 'locked',
      })
    }
  }
  list.push({
    id: GATE_ID,
    ring: 0,
    slice: 0,
    letter: null,
    bit: null,
    level: GATE_ID,
    name: GATE_NAME,
    center: { x: 0, z: 0 },
    bounds: { inner: 0, outer: DISC.gateR, from: 0, to: Math.PI * 2 },
    state: 'open',
  })
  return list
}

// Sector states for this visit. Normally everything but the Gate is locked
// (unlocking comes in M3). Hidden test switches in the address:
//   ?states       a sample mix: Ring 1 solved (L: gold 1s, blue 0s), Ring 2's
//                 first three solved, its fourth new, one open, the rest locked
//   ?states=all   every sector solved (the whole floor reads LOVE)
export function statesMode(search = '') {
  const m = /[?&]states(?:=([^&]*))?/.exec(search)
  if (!m) return 'normal'
  return m[1] === 'all' ? 'all' : 'sample'
}

export function applyStates(list, mode) {
  for (const s of list) {
    if (s.ring === 0) s.state = 'open'
    else if (mode === 'all') s.state = 'solved'
    else if (mode === 'sample') {
      if (s.ring === 1) s.state = 'solved'
      else if (s.ring === 2 && s.slice <= 3) s.state = 'solved'
      else if (s.ring === 2 && s.slice === 4) s.state = 'new'
      else if (s.ring === 2 && s.slice === 5) s.state = 'open'
      else s.state = 'locked'
    } else s.state = 'locked'
  }
  return list
}

export function sectorsForVisit(search = typeof location !== 'undefined' ? location.search : '') {
  return applyStates(makeSectors(), statesMode(search))
}

export const isUnlocked = (s) => s.state !== 'locked'
