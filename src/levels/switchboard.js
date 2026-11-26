import { byteOf } from '../sectors/sectors.js'

// LEVEL 1, THE SWITCHBOARD: the puzzle's rules. Plain JavaScript (no React,
// no three.js): the Node tests solve it; SwitchboardScene.jsx only shows it.
//
// The lantern (a glass orb on top of the panel) shows a byte in light, on the
// Gate's heartbeat: YELLOW = 1, BLUE = 0, one slot per bit, left to right.
// Every slot is the same length and ends in a short dark gap (so two of a
// color in a row read as two). ONE GREEN blink, as long as a slot, marks the
// start; then the 8 bits; then green again. Nothing in the timing is ever
// random: it is a fixed program.
// The player copies the byte onto 8 brass levers: up = 1, down = 0, read
// left to right. All 8 levers work in every layer. The moment the levers
// match, the layer is done (no enter button; a wrong answer just doesn't
// work, no game over).
//
//  Learn:  10101010, slow (2 beats a slot).
//  Prove:  01001001, 1 beat a slot. It is a capital I (never named), so the
//          floor's hidden first word is "I": I LOVE. Solving it solves the
//          sector (its bit, L's first, is 0: it glows cool blue).
//  Master: optional. A random byte, fast (half a beat a slot), shown ONCE
//          after its green blink, each time the replay button is pressed
//          (every press makes a new byte: never the last one, never what
//          the levers already show). Right = 1 gem.
//  Done:   the orb rests; the levers are free to play with.
// After Learn and after Prove every lever goes back down.

export const SWITCHES = 8
export const ALL_SWITCHES = [0, 1, 2, 3, 4, 5, 6, 7]
export const LEARN_BYTE = '10101010'
export const PROVE_BYTE = byteOf('I') // 01001001
export const CODEX_ENTRY = 'lantern-byte'
export const CODEX_TEXT = 'You just read a byte: 8 bits, each one on or off.'

const bitsOf = (switches) => switches.map((up) => (up ? '1' : '0')).join('')
const allDown = () => Array(SWITCHES).fill(false)

// Every lever works in every layer.
export function activeSwitches() {
  return ALL_SWITCHES
}

// Do the levers (left to right, up = 1) spell the byte?
export function matches(switches, byte) {
  return typeof byte === 'string' && byte.length === SWITCHES && bitsOf(switches) === byte
}

// A random byte for Master, never the last one and never what the levers
// already show (so it can't be solved without reading it).
export function newMasterByte(rng = Math.random, previous = null, switches = null) {
  const now = switches ? bitsOf(switches) : null
  for (let k = 0; k < 64; k++) {
    let b = ''
    for (let i = 0; i < SWITCHES; i++) b += rng() < 0.5 ? '0' : '1'
    if (b !== previous && b !== now) return b
  }
  // a stuck random source: step away from both, deterministically
  let n = (parseInt(previous ?? '0', 2) + 1) % 256
  const str = (v) => v.toString(2).padStart(8, '0')
  while (str(n) === now || str(n) === previous) n = (n + 1) % 256
  return str(n)
}

// Where a fresh visit starts, from the layers already done (the save).
// Master waits for its button (shows = 0: not shown yet).
export function createSwitchboard(done = {}, rng = Math.random) {
  const layer = !done.learn ? 'learn' : !done.prove ? 'prove' : !done.master ? 'master' : 'done'
  const switches = allDown()
  const byte = layer === 'learn' ? LEARN_BYTE : layer === 'master' ? newMasterByte(rng, null, switches) : PROVE_BYTE
  return { layer, switches, byte, shows: 0 }
}

// Flip lever i. Returns { state, events }: 'flip', then on a match 'match'
// and the layer ('learn', 'prove' or 'master'). In Master a byte only counts
// once it has been shown.
export function flip(state, i, rng = Math.random) {
  if (!Number.isInteger(i) || i < 0 || i >= SWITCHES) return { state, events: [] }
  const switches = state.switches.slice()
  switches[i] = !switches[i]
  const next = { ...state, switches }
  const events = ['flip']
  if (state.layer === 'done' || (state.layer === 'master' && state.shows < 1) || !matches(switches, state.byte)) return { state: next, events }
  events.push('match', state.layer)
  if (state.layer === 'learn') return { state: { layer: 'prove', switches: allDown(), byte: PROVE_BYTE, shows: 0 }, events }
  if (state.layer === 'prove') {
    const down = allDown()
    return { state: { layer: 'master', switches: down, byte: newMasterByte(rng, null, down), shows: 0 }, events }
  }
  return { state: { layer: 'done', switches, byte: PROVE_BYTE, shows: 0 }, events }
}

// Master's replay button: a NEW byte, shown once more.
export function replayMaster(state, rng = Math.random) {
  if (state.layer !== 'master') return state
  return { ...state, byte: newMasterByte(rng, state.byte, state.switches), shows: state.shows + 1 }
}

// How long a slot lasts in each layer, in beats of the Gate (config passes
// its own), and the share of each slot that is lit (the rest is its gap).
export const TIMING = {
  slot: { learn: 2, prove: 1, master: 0.5 },
  pulse: 0.78,
}

// What the orb plays: the green start blink, then one slot per bit, all the
// same length. Learn and Prove loop; Master plays once per button press;
// when all is done the orb rests. `length` is one showing, in beats.
export function sequenceOf(state, timing = TIMING) {
  const layer = state.layer === 'done' ? 'prove' : state.layer
  const beatsPerSlot = timing.slot[layer]
  const bits = state.byte
  return {
    bits,
    beatsPerSlot,
    pulse: timing.pulse,
    loop: state.layer === 'learn' || state.layer === 'prove',
    rest: state.layer === 'done',
    length: (bits.length + 1) * beatsPerSlot,
  }
}

// The orb's light `beat` beats after a showing began: { light, slot }.
//  light: 'start' (green), 'one' (yellow), 'zero' (blue), 'dark' (a gap),
//         or 'rest' (no showing: before it, after Master's one showing, or done)
//  slot:  −1 for the green start, 0..7 for the bits, null at rest
// Inside a slot the light never changes until its gap.
export function signalAt(seq, beat) {
  if (seq.rest || beat < 0 || (!seq.loop && beat >= seq.length)) return { light: 'rest', slot: null }
  const t = seq.loop ? ((beat % seq.length) + seq.length) % seq.length : beat
  const f = t / seq.beatsPerSlot
  const k = Math.min(seq.bits.length, Math.floor(f)) // 0 = the green start, 1..8 = the bits
  const lit = f - k < seq.pulse
  const slot = k - 1
  if (!lit) return { light: 'dark', slot }
  return { light: slot < 0 ? 'start' : seq.bits[slot] === '1' ? 'one' : 'zero', slot }
}

// Reads a byte off the orb the way a careful player does: wait for the
// green blink, then the next 8 colored pulses, yellow = 1, blue = 0. Starts
// at any moment (`from`, in beats) and watches up to two showings. Returns
// null if no whole byte was seen.
export function readByte(seq, from = 0, samplesPerBeat = 16) {
  let out = null
  let wasLit = false
  const end = from + seq.length * 2 + 1
  for (let b = from; b < end; b += 1 / samplesPerBeat) {
    const { light } = signalAt(seq, b)
    const lit = light === 'start' || light === 'one' || light === 'zero'
    if (lit && !wasLit) {
      if (light === 'start') out = ''
      else if (out !== null) out += light === 'one' ? '1' : '0'
      if (out !== null && out.length === SWITCHES) return out
    }
    wasLit = lit
  }
  return null
}
