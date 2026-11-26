import { byteOf } from '../sectors/sectors.js'

// LEVEL 1, THE LANTERN: the puzzle's rules. Plain JavaScript (no React, no
// three.js): the Node tests solve it; LanternScene.jsx only shows it.
//
// The lantern blinks on the Gate's heartbeat. Each slot is one blink:
// light = 1, dark = 0. Before each pattern a short pale blue double flash
// marks the start, then the slots, then it repeats. In front of it lie 8
// flat stones (left to right = first slot to last). Look at one and press E
// (or click) to light it or darken it. When the lit stones match the
// pattern, the layer is done. Matching is checked whenever a stone changes;
// a wrong answer just doesn't work (no game over).
//
//  Learn:  4 stones (the middle four), a 4 slot pattern, slow.
//  Prove:  all 8 stones, 8 slots at the normal beat: 01001100, the ring's own
//          byte (L, never named). Solving it solves the sector.
//  Master: optional. A new random 8 bit pattern, shown only ONCE at double
//          speed. Right = 1 gem. The button stone by the lantern replays,
//          but every replay makes a new pattern.
//  Done:   the lantern keeps blinking the ring's byte (it is the lighthouse).

export const STONES = 8
export const LEARN_PATTERN = '1011'
export const LEARN_STONES = [2, 3, 4, 5] // the middle four (0 = leftmost)
export const ALL_STONES = [0, 1, 2, 3, 4, 5, 6, 7]
export const PROVE_PATTERN = byteOf('L') // 01001100
export const CODEX_ENTRY = 'lantern-byte'
export const CODEX_TEXT = 'You just read a byte: 8 bits, each one on or off.'

const bitsOf = (stones) => stones.map((on) => (on ? '1' : '0')).join('')

export function activeStones(layer) {
  return layer === 'learn' ? LEARN_STONES : ALL_STONES
}

// Do the active stones (left to right) spell the pattern?
export function matches(stones, pattern, active) {
  if (active.length !== pattern.length) return false
  return active.every((s, i) => stones[s] === (pattern[i] === '1'))
}

// A random 8 bit pattern, never the same as the last one and never what the
// stones already show (so it can't be solved without reading it).
export function newMasterPattern(rng = Math.random, previous = null, stones = null) {
  const now = stones ? bitsOf(stones) : null
  for (let k = 0; k < 64; k++) {
    let p = ''
    for (let i = 0; i < STONES; i++) p += rng() < 0.5 ? '0' : '1'
    if (p !== previous && p !== now) return p
  }
  // a stuck random source: step away from both deterministically
  let n = (parseInt(previous ?? '0', 2) + 1) % 256
  while (n.toString(2).padStart(8, '0') === now || n.toString(2).padStart(8, '0') === previous) n = (n + 1) % 256
  return n.toString(2).padStart(8, '0')
}

// Where a fresh visit starts, from the layers already done (the save).
export function createLantern(done = {}, rng = Math.random) {
  const layer = !done.learn ? 'learn' : !done.prove ? 'prove' : !done.master ? 'master' : 'done'
  const stones = Array(STONES).fill(false)
  const pattern = layer === 'learn' ? LEARN_PATTERN : layer === 'master' ? newMasterPattern(rng, null, stones) : PROVE_PATTERN
  return { layer, stones, pattern, shows: layer === 'master' ? 1 : 0 }
}

// Press stone i. Returns { state, events }: events is a list of what
// happened ('toggle', then on a match 'match' and the layer: 'learn',
// 'prove' or 'master').
export function press(state, i, rng = Math.random) {
  const active = activeStones(state.layer)
  if (!Number.isInteger(i) || i < 0 || i >= STONES) return { state, events: [] }
  if (state.layer !== 'done' && !active.includes(i)) return { state, events: [] }
  const stones = state.stones.slice()
  stones[i] = !stones[i]
  const next = { ...state, stones }
  const events = ['toggle']
  if (state.layer === 'done' || !matches(stones, state.pattern, active)) return { state: next, events }
  events.push('match', state.layer)
  const cleared = Array(STONES).fill(false)
  if (state.layer === 'learn') return { state: { layer: 'prove', stones: cleared, pattern: PROVE_PATTERN, shows: 0 }, events }
  if (state.layer === 'prove') {
    return { state: { layer: 'master', stones: cleared, pattern: newMasterPattern(rng, null, cleared), shows: 1 }, events }
  }
  return { state: { layer: 'done', stones, pattern: PROVE_PATTERN, shows: 0 }, events }
}

// The button stone: show a NEW Master pattern once more.
export function replayMaster(state, rng = Math.random) {
  if (state.layer !== 'master') return state
  return { ...state, pattern: newMasterPattern(rng, state.pattern, state.stones), shows: state.shows + 1 }
}

// What the lantern plays: 'S' (the start flash) then the slots. Slow in
// Learn, one beat a slot in Prove (and when done), double speed in Master,
// where it plays only once per showing.
export function sequenceOf(state, beats = { learn: 2, prove: 1, master: 0.5 }) {
  const slots = ['S', ...state.pattern.split('')]
  if (state.layer === 'learn') return { slots, beatsPerSlot: beats.learn, loop: true }
  if (state.layer === 'master') return { slots, beatsPerSlot: beats.master, loop: false }
  return { slots, beatsPerSlot: beats.prove, loop: true }
}

// The lantern's light at a time measured in slots (0 = the start of a
// showing). Returns { light: 'start' | 'on' | 'off', slot } where slot is
// the pattern position (−1 for the start flash or rest). The start slot is
// two short pale blue flashes.
export function signalAt(seq, slotTime) {
  const n = seq.slots.length
  if (slotTime < 0 || (!seq.loop && slotTime >= n)) return { light: 'off', slot: -1 }
  const whole = Math.floor(slotTime)
  const k = seq.loop ? ((whole % n) + n) % n : whole
  const phase = slotTime - whole
  const s = seq.slots[k]
  if (s === 'S') {
    const flash = (phase > 0.08 && phase < 0.3) || (phase > 0.5 && phase < 0.72)
    return { light: flash ? 'start' : 'off', slot: -1 }
  }
  // a short dark gap at the end of each slot so two lit slots in a row read as two
  return { light: s === '1' && phase < 0.82 ? 'on' : 'off', slot: k - 1 }
}

// Plays a whole pattern back into bits, the way a careful player reads it
// (the tests use this to check the lantern can always be read).
export function readPattern(seq, samplesPerSlot = 4) {
  const n = seq.slots.length
  let out = ''
  for (let k = 1; k < n; k++) {
    let lit = 0
    for (let j = 0; j < samplesPerSlot; j++) if (signalAt(seq, k + (j + 0.5) / samplesPerSlot).light === 'on') lit++
    out += lit > samplesPerSlot / 2 ? '1' : '0'
  }
  return out
}
