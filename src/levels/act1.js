import config from '../game.config.js'
import { LOOP_LOCKED, createLoop, createTrace, endsIn, stepLoop, traceBeam } from '../beam/beam.js'
import { ARROW_TURNS, RIGHT_TURNS, SPINE_IDS, applySettings, makeSpine } from '../beam/spine.js'
import { addCodex, fireLaser, setAct1, solveSector } from '../progress/progress.js'
import { CODEX_ENTRY as SB_CODEX, CODEX_ENTRY2 } from './switchboard.js'
import { CODEX_ENTRY as PULLEY_CODEX, GOAL } from './pulley.js'

// ACT 1 AS ONE MACHINE, in plain JavaScript (no React, no three.js): the
// live beam through the Switchboard, A, B and C. The puzzles set its
// settings (A's weights and the three dials), the laser fires once the
// second byte is matched, and every frame it traces the beam (only when
// something changed), lights the receivers it reaches, holds the loop and
// turns the machine red. Held 9 s back into the Switchboard it locks.
// The Node tests solve it and run its frame step 10,000 times (no garbage).

export const CODEX = {
  'lantern-byte': 'You just read a byte: 8 bits, each one on or off.',
  [PULLEY_CODEX]: 'You just weighed a number in binary: each weight is twice the next (8, 4, 2, 1), and 11 is 8 + 2 + 1, or 1011.',
  'mirror-west': 'Four bits count from 0 to 15: sixteen steps, one whole turn.',
  'mirror-east': 'Any number from 0 to 15 fits in four bits: you just wrote one as a turn.',
  [CODEX_ENTRY2]: 'A faster byte, and the machine answered with light: a signal is just bits in time.',
  'loop-memory': "Light that feeds itself holds its state: that's how a computer remembers a bit.",
}
export const CODEX_IDS = { switchboard: SB_CODEX, A: PULLEY_CODEX, B: 'mirror-west', C: 'mirror-east', second: CODEX_ENTRY2, loop: 'loop-memory' }

// The settings right after the first puzzles (the Pulley at 11, B and C
// along their arrows, A's dial at 0), and the aimed ones (the solver's:
// beam/spine.js); aiming changes every one of them.
export const AFTER_PUZZLES = { weights: GOAL, turnA: 0, turnB: ARROW_TURNS.B, turnC: ARROW_TURNS.C }
export const AIMED = { weights: 6, turnA: RIGHT_TURNS.A, turnB: RIGHT_TURNS.B, turnC: RIGHT_TURNS.C }

// Receivers lit (a bit mask): what the beam reaches right now.
export const HIT_B = 1
export const HIT_C = 2
export const HIT_HOME = 4 // back into the Switchboard's center light
export const HIT_A = 8 // it bounces off A's mirror

// The machine: the spine, a trace and the loop, made once; every number a
// frame changes lives in its own fields (so nothing is boxed or made).
export function createMachine(spine = makeSpine()) {
  const m = {
    spine,
    trace: createTrace(config.beam.maxBounces),
    loop: createLoop(config.beam.holdSeconds),
    s: { weights: 0, turnA: 0, turnB: 0, turnC: 0 }, // the settings (whole numbers 0..15)
    version: 1, // changes whenever the settings or the laser change...
    traced: 0, // ...and the beam is traced again only then
    on: false, // the laser fires
    locked: false, // the loop has locked (saved): it stays red and the settings no longer move
    hits: 0, // the receivers lit now (HIT_*)
    rang: 0, // the receivers that just lit this frame (for their soft ring)
    red: 0.5, // how red the machine is (0..1)
    dt: 0.5, // this frame's step (seconds): set it, then stepMachine(m)
    end: '', // where the beam ends (for the frame meter)
    reaimed: 0, // (Run 19) times a locked loop was found not coming home and set back to its aimed settings (for the frame meter: should stay 0)
    devFire: false, // the dev panel fires the laser whatever the progress says
  }
  m.red = 0
  m.dt = 0
  return m
}

const KEYS = ['weights', 'turnA', 'turnB', 'turnC']
// The settings change (the puzzles, a load, the dev panel). Ignored once
// the loop has locked, unless `force`.
export function setSettings(m, s, force = false) {
  if (m.locked && !force) return false
  let changed = false
  for (let i = 0; i < KEYS.length; i++) {
    const k = KEYS[i]
    if (Number.isInteger(s[k]) && m.s[k] !== s[k]) {
      m.s[k] = s[k]
      changed = true
    }
  }
  if (changed) m.version++
  return changed
}
export function setLaser(m, on) {
  if (m.on === on) return
  m.on = on
  m.version++
}

// One frame. Returns LOOP_LOCKED the frame the loop locks, else 0.
export function stepMachine(m) {
  const tr = m.trace
  if (!m.on) {
    m.hits = 0
    m.rang = 0
    if (m.loop.held > 0) stepLoop(m.loop, m.dt, false)
    m.red = m.locked ? 1 : Math.max(0, m.red - m.dt / Math.max(0.05, config.loop.redFade))
    return 0
  }
  if (m.traced !== m.version) {
    m.traced = m.version
    applySettings(m.spine, m.s)
    traceBeam(m.spine.world, m.spine.laser, tr)
    let hits = 0
    for (let i = 0; i < tr.nBounced; i++) {
      if (tr.bounced[i] === m.spine.cubes.A) hits |= HIT_A
      if (tr.bounced[i] === m.spine.cubes.B) hits |= HIT_B
      if (tr.bounced[i] === m.spine.cubes.C) hits |= HIT_C
    }
    if (tr.end === m.spine.cubes.B) hits |= HIT_B
    if (tr.end === m.spine.cubes.C) hits |= HIT_C
    if (endsIn(tr, 'switchboard')) hits |= HIT_HOME
    m.rang = hits & ~m.hits
    m.hits = hits
    m.end = tr.end ? tr.end.id : 'the disc edge'
    // (Run 19) a locked loop always comes home: if anything set it off its
    // aimed settings, they go back (traced again next frame)
    if (m.locked && (hits & HIT_HOME) === 0 && setSettings(m, AIMED, true)) m.reaimed++
  } else m.rang = 0
  const home = (m.hits & HIT_HOME) !== 0
  const r = stepLoop(m.loop, m.dt, home)
  if (m.locked) m.red = 1
  else if (home) m.red = Math.max(m.red, Math.min(1, m.loop.held / m.loop.hold))
  else m.red = Math.max(0, m.red - m.dt / Math.max(0.05, config.loop.redFade))
  if (r === LOOP_LOCKED && !m.locked) {
    m.locked = true
    m.red = 1
    return LOOP_LOCKED
  }
  return 0
}

// Brings the machine to a saved progress (at load, or after the dev panel
// changed it): its settings, the laser, the loop.
export function syncMachine(m, p) {
  const a = p.act1
  m.locked = a.loop
  setSettings(m, a.loop ? AIMED : a, true) // (Run 19: a locked loop is always aimed, whatever the save says)
  setLaser(m, a.laser || m.devFire === true)
  if (a.loop) m.red = 1
}

// the dev panel: Act 1 solved up to the laser firing (the Switchboard, A, B and C
// solved with their codex entries, the second byte matched, the settings
// as the first puzzles left them).
export function skipToLaser(p) {
  let q = p
  for (const id of [SPINE_IDS.switchboard, SPINE_IDS.A, SPINE_IDS.B, SPINE_IDS.C]) q = solveSector(q, id)
  for (const k of ['switchboard', 'A', 'B', 'C', 'second']) q = addCodex(q, CODEX_IDS[k])
  return fireLaser(setAct1(q, AFTER_PUZZLES))
}

// The one machine of this visit (the 3D scenes, the laser and the dev panel share it).
export const machine = createMachine()
