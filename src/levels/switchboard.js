import config from '../game.config.js'
import { byteOf } from '../sectors/sectors.js'

// LEVEL 1, THE SWITCHBOARD: the puzzle's rules and its per-frame look, in
// plain JavaScript (no React, no three.js): the Node tests solve it and run
// its frame update; SwitchboardScene.jsx only shows it.
//
// The lantern (a glass orb of living light on top of the panel) shows ONE
// byte, on the Gate's heartbeat: YELLOW = 1, BLUE = 0, one slot per bit,
// left to right. Every slot is the same length (1.5 beats) and ends in a
// short dark gap (so two of a color in a row read as two). ONE GREEN blink,
// as long as a slot, marks the start; then the 8 bits; then it repeats.
// Nothing in the timing is ever random: it is a fixed program.
// The byte is 01001001, a capital I (never named), so the floor's hidden
// first word is "I": I LOVE.
// The player copies it onto 8 brass levers: up = 1, down = 0, left to
// right. The moment they match, the sector is solved (one play: no enter
// button, a wrong answer just doesn't work, no game over). Then the lamp
// turns green, the orb locks steady green and the levers stay as they are.

export const SWITCHES = 8
export const BYTE = byteOf('I') // 01001001
export const CODEX_ENTRY = 'lantern-byte'
export const CODEX_TEXT = 'You just read a byte: 8 bits, each one on or off.'
// THE SECOND BYTE (Run 8): once B and C are solved the Switchboard wakes
// again: its levers drop, its lamp goes dark and the orb shows a second,
// faster byte (switchboard.secondSlotBeats a slot, with the same green
// start): 01001100, a capital L (never named; Ring 1's own letter).
// Matching it fires the laser from the small center light.
export const BYTE2 = byteOf('L') // 01001100
export const CODEX_ENTRY2 = 'second-byte'
export const CODEX_TEXT2 = 'A faster byte, and the machine answered with light: a signal is just bits in time.'

const bitsOf = (switches) => switches.map((up) => (up ? '1' : '0')).join('')

// Do the levers (left to right, up = 1) spell the byte?
export function matches(switches, byte = BYTE) {
  return typeof byte === 'string' && byte.length === SWITCHES && bitsOf(switches) === byte
}

// A fresh visit: all levers down, or (already solved) showing the byte.
export function createSwitchboard(solved = false, byte = BYTE) {
  return { switches: Array.from({ length: SWITCHES }, (_, i) => solved && byte[i] === '1'), solved }
}

// Flip lever i. Returns { state, events }: 'flip', and 'match' the moment
// the levers spell the byte (the first, or the second). Once solved the levers stay put.
export function flip(state, i, byte = BYTE) {
  if (state.solved || !Number.isInteger(i) || i < 0 || i >= SWITCHES) return { state, events: [] }
  const switches = state.switches.slice()
  switches[i] = !switches[i]
  if (!matches(switches, byte)) return { state: { switches, solved: false }, events: ['flip'] }
  return { state: { switches, solved: true }, events: ['flip', 'match'] }
}

// The timing in beats of the Gate (config passes its own): the first byte, and the faster second one.
export const TIMING = { slot: config.switchboard.slotBeats, pulse: config.switchboard.pulseShare }
export const TIMING2 = { slot: config.switchboard.secondSlotBeats, pulse: config.switchboard.pulseShare }

// What the orb plays: the green start blink, then one slot per bit, all the
// same length, looping. `length` is one showing, in beats.
export function sequenceOf(timing = TIMING, bits = BYTE) {
  return { bits, beatsPerSlot: timing.slot, pulse: timing.pulse, length: (bits.length + 1) * timing.slot }
}

// The orb's light `beat` beats after the showing began: 'start' (green),
// 'one' (yellow), 'zero' (blue) or 'dark' (a gap). Inside a slot the light
// never changes until its gap. (A plain string: no new object per frame.)
export function signalAt(seq, beat) {
  POS.beat = beat
  return lightAtPos(seq)
}
// (the frame update's own way in: the beat sits in an object's field, so
// no number is handed over as an argument and boxed)
const POS = { beat: 0.5 }
function lightAtPos(seq) {
  const L = seq.length
  const t = ((POS.beat % L) + L) % L
  const f = t / seq.beatsPerSlot
  const k = Math.min(seq.bits.length, Math.floor(f)) // 0 = the green start, 1..8 = the bits
  if (f - k >= seq.pulse) return 'dark'
  return k === 0 ? 'start' : seq.bits.charCodeAt(k - 1) === 49 ? 'one' : 'zero' // ('1')
}
// ...and which slot that is: −1 = the green start, 0..7 = the bits.
export function slotAt(seq, beat) {
  const t = ((beat % seq.length) + seq.length) % seq.length
  return Math.min(seq.bits.length, Math.floor(t / seq.beatsPerSlot)) - 1
}

// Reads the byte off the orb the way a careful player does: wait for the
// green blink, then the next 8 colored pulses, yellow = 1, blue = 0. Starts
// at any moment (`from`, in beats) and watches up to two showings. Returns
// null if no whole byte was seen.
export function readByte(seq, from = 0, samplesPerBeat = 16) {
  let out = null
  let wasLit = false
  const end = from + seq.length * 2 + 1
  for (let b = from; b < end; b += 1 / samplesPerBeat) {
    const light = signalAt(seq, b)
    const lit = light !== 'dark'
    if (lit && !wasLit) {
      if (light === 'start') out = ''
      else if (out !== null) out += light === 'one' ? '1' : '0'
      if (out !== null && out.length === SWITCHES) return out
    }
    wasLit = lit
  }
  return null
}

// ── THE FRAME UPDATE (no garbage: every number lives in fx) ─────────────
// The flame's wobble: a fixed sum of waves (−1..1), never random.
export const flame = (t) => 0.55 * Math.sin(t * 11.3) + 0.3 * Math.sin(t * 17.9 + 1.3) + 0.15 * Math.sin(t * 29.1 + 0.4)

// The look of the machine right now: the orb's color ('start', 'one',
// 'zero'; it changes only when a new slot lights) and how lit it is (0..1),
// its flame wobble, and each lever's angle (radians, + = up). The frame's
// time goes in fx.now and fx.dt (set them, then step): numbers kept in an
// object's own fields are changed in place, while numbers handed to a
// function as arguments are boxed (a little garbage every frame).
export function createSwitchboardFx(state) {
  const up = (config.switchboard.levers.angle * Math.PI) / 180
  // (every number field starts as a fraction, so it is stored as a double in place)
  const fx = {
    up,
    now: 0.5, // seconds, on a clock that never wraps
    dt: 0.5, // this frame's step (seconds)
    lockAt: 0.5, // once solved, the orb locks green from this moment (seconds)
    showStart: 0.5, // when the showing began (seconds; −1 = at the first frame's next beat)
    light: 'dark',
    color: 'start',
    level: 0.5,
    wob: 0.5,
    ang: new Float64Array(SWITCHES),
    from: new Float64Array(SWITCHES),
    to: new Float64Array(SWITCHES),
    t0: new Float64Array(SWITCHES),
  }
  fx.now = 0
  fx.dt = 0
  fx.lockAt = -1e9
  fx.showStart = -1
  fx.level = 0
  fx.wob = 1
  for (let i = 0; i < SWITCHES; i++) {
    const a = state.switches[i] ? up : -up
    fx.ang[i] = fx.from[i] = fx.to[i] = a
    fx.t0[i] = -1e9
  }
  return fx
}

// A lever starts its swing (up or down) at `now`.
export function swingLever(fx, i, isUp, now) {
  fx.from[i] = fx.ang[i]
  fx.to[i] = isUp ? fx.up : -fx.up
  fx.t0[i] = now
}

// One frame (set fx.now and fx.dt first). Once the puzzle is solved the
// orb locks steady green from fx.lockAt; until then it shows the byte.
export function stepSwitchboardFx(fx, state, seq) {
  const B = config.switchboard
  const V = B.levers
  const beat = B.beatSeconds
  const now = fx.now
  const dt = fx.dt
  // the light: locked steady green once solved, else the byte on a loop
  if (state.solved && now >= fx.lockAt) fx.light = 'start'
  else {
    if (fx.showStart < 0) fx.showStart = Math.ceil(now / beat) * beat
    if (now < fx.showStart) fx.light = 'dark'
    else {
      POS.beat = (now - fx.showStart) / beat
      fx.light = lightAtPos(seq)
    }
  }
  const lit = fx.light !== 'dark'
  if (lit) fx.color = fx.light // the color changes only when a new one lights (never inside a slot)
  const k = 1 - Math.exp((-3 * dt) / Math.max(0.01, B.edgeSeconds))
  fx.level += ((lit ? 1 : 0) - fx.level) * k
  const ft = now * B.orb.flickerSpeed // (the flame's waves, written out: see flame above)
  fx.wob = 1 + B.orb.flicker * (0.55 * Math.sin(ft * 11.3) + 0.3 * Math.sin(ft * 17.9 + 1.3) + 0.15 * Math.sin(ft * 29.1 + 0.4))
  // the levers: they start slow (heavy), snap over and rebound a little
  const fs = Math.max(0.01, V.flipSeconds)
  const bs = Math.max(0.01, V.bounceSeconds)
  for (let i = 0; i < SWITCHES; i++) {
    const p = (now - fx.t0[i]) / fs
    const a = fx.from[i]
    const b = fx.to[i]
    let ang
    if (p <= 0) ang = a
    else if (p < 1) ang = a + (b - a) * Math.pow(p, 2.2)
    else {
      const t = (p - 1) * fs
      ang = t < bs * 1.5 ? b - (b - a) * V.bounce * Math.sin((t / bs) * Math.PI * 2) * Math.exp((-4 * t) / bs) : b
    }
    fx.ang[i] = ang
  }
  return fx
}

// How strong the orb's color is for its light (blue and green look dimmer than yellow).
export function boostOf(color) {
  const B = config.switchboard
  return color === 'zero' ? B.zeroBoost : color === 'start' ? B.startBoost : 1
}
