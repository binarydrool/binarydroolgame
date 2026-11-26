import { byteOf } from '../sectors/sectors.js'

// LEVEL 1, THE LANTERN: the puzzle's rules. Plain JavaScript (no React, no
// three.js): the Node tests solve it; LanternScene.jsx only shows it.
//
// The lantern pulses on the Gate's heartbeat, one slot per beat, always the
// same even rhythm: YELLOW = 1, BLUE = 0 (every slot shows a color, so a 0 is
// never just dark). Each showing starts with a short dark pause (about 2
// beats), then the slots left to right, then the pause again. Every pulse
// is steady (no flicker inside a slot) with a short dark gap at its end, so
// two slots of the same color still read as two. While a slot shows, the
// stone that belongs to it shimmers faintly (its place, never its answer).
// In front of it lie 8 flat stones (left to right = first slot to last).
// Look at one and press E (or click) to light it or darken it: a yellow slot
// wants a lit stone, a blue slot a dark one. When the stones match the
// pattern, the layer is done (checked whenever a stone changes; a wrong
// answer just doesn't work, no game over). A carved picture sign on the post
// shows this without words (LanternScene.jsx).
//
//  Learn:  4 stones (the middle four), a 4 slot pattern, slower.
//  Prove:  all 8 stones, 8 slots at the normal beat: 01001100, the ring's own
//          byte (L, never named). Solving it solves the sector.
//  Master: optional. A new random 8 bit pattern, faster, shown only ONCE.
//          Right = 1 gem. The button stone by the lantern replays, but every
//          replay makes a new pattern.
//  Done:   the lantern keeps pulsing the ring's byte (it is the lighthouse).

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

// How long things last, in beats of the Gate (config.lantern passes its own):
// a slot in each layer, the dark pause before each showing, and the share of
// each slot that is lit (the rest is the short dark gap that ends it).
export const TIMING = {
  slot: { learn: 2, prove: 1, master: 0.5 },
  pause: { learn: 3, prove: 2, master: 2 },
  pulse: 0.78,
}

// What the lantern plays: the pause, then one slot per bit. Slower in Learn,
// one beat a slot in Prove (and when done), faster in Master, where it plays
// only once per showing. `length` is one showing, in beats.
export function sequenceOf(state, timing = TIMING) {
  const layer = state.layer === 'done' ? 'prove' : state.layer
  const beatsPerSlot = timing.slot[layer]
  const pauseBeats = timing.pause[layer]
  const bits = state.pattern
  return { bits, beatsPerSlot, pauseBeats, pulse: timing.pulse, loop: state.layer !== 'master', length: pauseBeats + bits.length * beatsPerSlot }
}

// The lantern's light `beat` beats after a showing began. Returns
// { light: 'one' (yellow) | 'zero' (blue) | 'dark', slot } where slot is the
// pattern position shown right now (−1 in the pause, or after Master's one
// showing). Inside a slot the light never changes until its gap.
export function signalAt(seq, beat) {
  if (beat < 0 || (!seq.loop && beat >= seq.length)) return { light: 'dark', slot: -1 }
  const t = seq.loop ? ((beat % seq.length) + seq.length) % seq.length : beat
  if (t < seq.pauseBeats) return { light: 'dark', slot: -1 }
  const f = (t - seq.pauseBeats) / seq.beatsPerSlot
  const slot = Math.min(seq.bits.length - 1, Math.floor(f))
  const lit = f - slot < seq.pulse
  return { light: lit ? (seq.bits[slot] === '1' ? 'one' : 'zero') : 'dark', slot }
}

// Which stone shimmers `beat` beats into a showing: the one that belongs to
// the slot being shown (left to right), or −1 (the pause). It never tells
// the answer: every stone shimmers the same way.
export function shimmerAt(seq, beat, layer) {
  const { slot } = signalAt(seq, beat)
  return slot < 0 ? -1 : activeStones(layer)[slot]
}

// Plays a whole showing back into bits, the way a careful player reads it:
// yellow = 1, blue = 0 (the tests use this to check it can always be read).
export function readPattern(seq, samplesPerBeat = 8) {
  let out = ''
  let last = -1
  for (let b = 0; b < seq.length; b += 1 / samplesPerBeat) {
    const s = signalAt(seq, b)
    if (s.slot < 0 || s.slot === last || s.light === 'dark') continue
    out += s.light === 'one' ? '1' : '0'
    last = s.slot
  }
  return out
}
