import { DISC, GATE_ID, pointAt, ringBounds, sliceBounds } from './geometry.js'

// THE 33 SECTORS: every ring is one byte, every sector one bit. The rings
// spell LOVE in ASCII, from the outer edge in (Ring 1 = L ... Ring 4 = E).
// In every ring, slice 1 holds the byte's first (highest) bit and sits
// straight ahead of where you land (north); the bits follow clockwise as
// seen from the dome. The Gate in the middle is sector 33.
// Plain JavaScript (the Node tests read it too).

export const WORD = 'LOVE'
export const STATES = ['locked', 'new', 'open', 'solved']

// Sector names (an open question: for now the level names from
// GAME_DESIGN.md). Run 7: the 32 lessons are being re-placed along the beam
// path, so the beam spine's sectors carry their new names (Ring 4 slice 5:
// The Pulley; Ring 3 slices 8 and 2: the two mirror dials) and the old
// slots wait for their new lessons.
export const LEVEL_NAMES = [
  // Ring 1: Signal (L)
  'The Switchboard', 'The Scale', 'The Pulse', 'Carved Numbers', 'Honeycomb', 'The Liar', 'First Words', 'Ring Lock',
  // Ring 2: Arithmetic (O)
  'The Abacus', 'Mirror Rails', 'The Multiplier', 'The Dark Ring', 'Take Away', 'Overflow', 'The Vault', 'Ring Lock',
  // Ring 3: Logic and Light (V)
  'Doors', 'The East Mirror', 'Truth Stones', 'One Crystal', 'Half Adder', 'Full Adder', 'The Cipher', 'The West Mirror',
  // Ring 4: The Machine (E)
  'The Clock', 'Light Jars', 'Addresses', 'Instructions', 'The Pulley', 'Choices', 'The Broken Program', 'Ring Lock',
]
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
        level: id,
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
