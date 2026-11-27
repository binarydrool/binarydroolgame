import config from '../game.config.js'
import { createTrace, traceBeam } from '../beam/beam.js'
import { BRANCH_IDS, LAST, MIRRORS, RUN10, RUN11, RUN12, RUN13, RUN14, STOPS, endStop, makeBranch, setOpen } from '../beam/branch.js'
import { AIMED, CODEX_IDS, skipToLaser } from './act1.js'
import { addCodex, addGems, finishLayer, lockLoop, setAct1, setAct2 } from '../progress/progress.js'
import * as Honeycomb from './honeycomb.js'
import * as Liar from './liar.js'
import * as Words from './firstWords.js'
import * as Lock from './ringLock.js'
import * as Abacus from './abacus.js'
import * as Rails from './mirrorRails.js'
import * as Multiplier from './multiplier.js'
import * as Dark from './darkRing.js'
import * as Take from './takeAway.js'
import * as Over from './overflow.js'
import * as Vault from './vault.js'
import * as Doors from './doors.js'
import * as Poppy from './poppyField.js'
import * as Truth from './truthStones.js'
import * as One from './oneCrystal.js'
import * as Half from './halfAdder.js'
import * as Full from './fullAdder.js'
import * as Cipher from './cipher.js'
import * as Clock from './clock.js'
import * as Jars from './lightJars.js'
import * as Addr from './addresses.js'
import * as Instr from './instructions.js'
import * as Loops from './loops.js'
import * as Choices from './choices.js'
import * as Broken from './brokenProgram.js'

// ACT 2 ON AS ONE LIVE BRANCH (Run 10; on through Acts 3, 4 and, Run 13, the start of Act 5), in plain
// JavaScript (no React, no three.js). The Act 1 loop locked: the prism
// rises (branch.prismSeconds), then the branch fires from it and reaches
// out (branch.growSpeed meters a second) to Honeycomb's receiver. Each
// solve turns that sector's mirror (branch.turnSeconds; the Liar's
// shutters slide down instead), and the branch reaches on to the next
// sector's receiver. The moment it lands there, that sector's hologram
// rises (the store's veil is lifted: stepBranch says LANDED).
// The Node tests run its frame step 10,000 times (no garbage).

// The twenty eight levels (Run 10's six, Run 11's six: all of Ring 2, Run
// 12's six: Act 4, Run 13's five, Run 14's five): their sector, their Codex entry.
export const LEVELS = {
  H: { sector: BRANCH_IDS.H, codex: Honeycomb.CODEX_ID, text: Honeycomb.CODEX },
  L: { sector: BRANCH_IDS.L, codex: Liar.CODEX_ID, text: Liar.CODEX },
  W: { sector: BRANCH_IDS.W, codex: Words.CODEX_ID, text: Words.CODEX },
  R: { sector: BRANCH_IDS.R, codex: Lock.CODEX_ID, text: Lock.CODEX },
  A: { sector: BRANCH_IDS.A, codex: Abacus.CODEX_ID, text: Abacus.CODEX },
  M: { sector: BRANCH_IDS.M, codex: Rails.CODEX_ID, text: Rails.CODEX },
  X: { sector: BRANCH_IDS.X, codex: Multiplier.CODEX_ID, text: Multiplier.CODEX },
  D: { sector: BRANCH_IDS.D, codex: Dark.CODEX_ID, text: Dark.CODEX },
  T: { sector: BRANCH_IDS.T, codex: Take.CODEX_ID, text: Take.CODEX },
  O: { sector: BRANCH_IDS.O, codex: Over.CODEX_ID, text: Over.CODEX },
  V: { sector: BRANCH_IDS.V, codex: Vault.CODEX_ID, text: Vault.CODEX },
  K: { sector: BRANCH_IDS.K, codex: Lock.CODEX_ID_O, text: Lock.CODEX_O },
  // Run 12, Act 4: Logic and Light
  G: { sector: BRANCH_IDS.G, codex: Doors.CODEX_ID, text: Doors.CODEX },
  P: { sector: BRANCH_IDS.P, codex: Poppy.CODEX_ID, text: Poppy.CODEX },
  S: { sector: BRANCH_IDS.S, codex: Truth.CODEX_ID, text: Truth.CODEX },
  N: { sector: BRANCH_IDS.N, codex: One.CODEX_ID, text: One.CODEX },
  C: { sector: BRANCH_IDS.C, codex: Half.CODEX_ID, text: Half.CODEX },
  F: { sector: BRANCH_IDS.F, codex: Full.CODEX_ID, text: Full.CODEX },
  // Run 13: the end of Act 4 (The Cipher, Ring Lock V) and the start of Act 5 (The Clock, Light Jars, Addresses)
  Q: { sector: BRANCH_IDS.Q, codex: Cipher.CODEX_ID, text: Cipher.CODEX },
  U: { sector: BRANCH_IDS.U, codex: Lock.CODEX_ID_V, text: Lock.CODEX_V },
  B: { sector: BRANCH_IDS.B, codex: Clock.CODEX_ID, text: Clock.CODEX },
  J: { sector: BRANCH_IDS.J, codex: Jars.CODEX_ID, text: Jars.CODEX },
  Y: { sector: BRANCH_IDS.Y, codex: Addr.CODEX_ID, text: Addr.CODEX },
  // Run 14: the rest of Act 5 (Instructions, Loops, Choices, The Broken Program, Ring Lock E)
  I: { sector: BRANCH_IDS.I, codex: Instr.CODEX_ID, text: Instr.CODEX },
  Lp: { sector: BRANCH_IDS.Lp, codex: Loops.CODEX_ID, text: Loops.CODEX },
  Ch: { sector: BRANCH_IDS.Ch, codex: Choices.CODEX_ID, text: Choices.CODEX },
  Bp: { sector: BRANCH_IDS.Bp, codex: Broken.CODEX_ID, text: Broken.CODEX },
  E: { sector: BRANCH_IDS.E, codex: Lock.CODEX_ID_E, text: Lock.CODEX_E },
}
// The Ring Locks pay a gem each (L and, Run 11, O; Run 13, V; Run 14, E),
// and (Run 14) Choices and The Broken Program one each: the main path pays all 7.
export const GEM_LEVELS = ['R', 'K', 'U', 'Ch', 'Bp', 'E']
export const CODEX2 = Object.fromEntries(Object.values(LEVELS).map((l) => [l.codex, l.text]))
export const keyOfSector = (id) => MIRRORS.find((k) => LEVELS[k].sector === id) ?? null

// Each level's answer, as its save holds it (the dev panel's "solve this sector").
const ANSWER_OF = {
  H: { honeycomb: Honeycomb.GOAL }, L: {}, W: { words: Words.WORD }, R: { lock: Lock.GOAL }, A: { abacus: Abacus.SUM }, M: { rails: Rails.GOAL },
  X: { multiplier: Multiplier.GOAL }, D: { darkRing: Dark.GOAL }, T: { takeAway: Take.GOAL }, O: { overflow: Over.GOAL }, V: { vault: Vault.GOAL }, K: { lockO: Lock.GOAL_O },
  G: { doors: Doors.GOAL }, P: { poppy: Poppy.GOAL }, S: { truthCradles: Truth.GOAL }, N: { oneCrystal: One.GOAL }, C: { halfAdder: Half.GOAL }, F: { fullAdder: Full.GOAL },
  Q: { cipher: Cipher.KEY }, U: { lockV: Lock.GOAL_V }, B: { clock: Clock.GOAL }, J: { jars: Jars.GOAL }, Y: { address: Addr.GOAL },
  I: { instructions: Instr.GOAL }, Lp: { loops: Loops.GOAL }, Ch: { choices: Choices.GOAL }, Bp: { broken: Broken.GOAL }, E: { lockE: Lock.GOAL_E },
}
export const ANSWERS = Object.assign({}, ...Object.values(ANSWER_OF))

// A level is solved: its codex, its saved answer, the sector solved (the
// ones it opens become new); the Ring Locks (L, O, V, E), Choices and The Broken Program pay a gem.
export function solveLevel(p, key) {
  const L = LEVELS[key]
  let q = finishLayer(setAct2(p, ANSWER_OF[key]), L.sector, 'prove')
  q = addCodex(q, L.codex)
  if (GEM_LEVELS.includes(key) && p.sectors[L.sector].state !== 'solved') q = addGems(q, 1)
  return q
}

// ?dev: Act 1 solved and the loop locked (the machines aimed, the gem, the
// codex), so the prism rises and the branch fires toward Honeycomb.
export function skipToAct2(p) {
  let q = skipToLaser(p)
  q = setAct1(q, AIMED)
  q = lockLoop(q)
  return addCodex(q, CODEX_IDS.loop)
}
// ?dev (Run 11): "skip to Act 3 end": everything through Mirror Rails
// solved (Act 1, the loop, lessons 5 to 10), so the branch reaches The
// Multiplier (Ring 2's first) and the rest of Ring 2 is left to play.
export function skipToRing2(p) {
  let q = skipToAct2(p)
  for (const k of RUN10) q = solveLevel(q, k)
  return q
}

// ?dev (Run 12): "skip to Act 4": everything through Ring Lock O solved
// (Act 1, the loop, lessons 5 to 16: 3 gems), so the branch reaches Doors
// and all of Act 4 is left to play.
export function skipToAct4(p) {
  let q = skipToRing2(p)
  for (const k of RUN11) q = solveLevel(q, k)
  return q
}

// ?dev (Run 13): "skip to Act 4 end": everything through Full Adder solved
// (lessons 5 to 22: 3 gems), so the branch reaches The Cipher, and Ring
// Lock V and Act 5's first three are left to play.
export function skipToAct4End(p) {
  let q = skipToAct4(p)
  for (const k of RUN12) q = solveLevel(q, k)
  return q
}

// ?dev (Run 14): "skip to Act 5": everything through Addresses solved
// (lessons 5 to 27: 4 gems), so the branch reaches Instructions, and the
// rest of Act 5 (lessons 28 to 32) is left to play.
export function skipToAct5(p) {
  let q = skipToAct4End(p)
  for (const k of RUN13) q = solveLevel(q, k)
  return q
}

// ?dev (Run 15): "skip to the Gate": everything through Ring Lock E solved
// (lessons 1 to 32: 7 gems), so the branch lands in the Gate's receiver,
// sector 33 is new, the processor's hologram rises and the cradle shows.
export function skipToGate(p) {
  let q = skipToAct5(p)
  for (const k of RUN14) q = solveLevel(q, k)
  return q
}

// THE LIVE BRANCH. Every number a frame changes lives in its own fields.
export const BRANCH_LANDED = 1
export function createBranchMachine(branch = makeBranch()) {
  const n = STOPS.length
  const m = {
    branch,
    trace: createTrace(config.branch.maxLegs),
    lit: false, // the loop is locked: the prism stands and the branch fires
    prism: 0.5, // how far the prism has risen (0..1)
    want: new Uint8Array(n), // each stop solved (it should open)
    open: new Uint8Array(n), // each stop open in the beam engine
    turn: new Float64Array(n), // each stop's mirror turned (or shutters slid) 0..1, shown
    shown: 0.5, // meters of the branch drawn so far (it grows toward total)
    total: 0.5, // its whole length now (meters)
    version: 1, // changes whenever a stop opens or closes...
    traced: 0, // ...and it is traced again only then
    endStop: -1, // which stop's receiver it ends in (STOPS index; −1 none)
    landed: -1, // the stop it last landed on (its hologram has risen)
    dt: 0.5, // this frame's step (seconds): set it, then stepBranch(m)
    camX: 0.5, // where you are (meters): only the branch's legs near you light the world (lights.js writeBeam)
    camZ: 0.5,
  }
  m.prism = 0
  m.shown = 0
  m.total = 0
  m.dt = 0
  m.camX = 0
  m.camZ = 0
  return m
}
// Is the branch drawn now? (the prism has risen and it fires)
export const branchOn = (m) => m.lit && m.prism >= 1

// Brings the branch to a saved progress (at load with snap: everything at
// once; later without: solved stops turn, closed ones snap shut).
export function syncBranch(m, p, snap = false) {
  m.lit = p.act1.loop === true
  for (let i = 0; i < STOPS.length; i++) {
    const k = STOPS[i]
    if (k === LAST) continue
    const id = LEVELS[k].sector
    const w = p.sectors[id]?.state === 'solved' ? 1 : 0
    m.want[i] = w
    if (snap || (!w && m.open[i])) {
      m.turn[i] = w
      if (m.open[i] !== w) {
        m.open[i] = w
        m.version++
      }
    }
  }
  if (!m.lit) {
    m.prism = 0
    m.shown = 0
    m.landed = -1
  } else if (snap) {
    m.prism = 1
    retrace(m)
    m.shown = m.total
    m.landed = m.endStop
  }
}

function retrace(m) {
  m.traced = m.version
  const b = m.branch
  for (let i = 0; i < STOPS.length; i++) setOpen(b, i, m.open[i] === 1)
  const tr = traceBeam(b.world, b.laser, m.trace)
  let total = 0
  for (let i = 0; i < tr.n; i++) {
    const s = tr.segs[i]
    const dx = s.bx - s.ax
    const dz = s.bz - s.az
    total += Math.sqrt(dx * dx + dz * dz)
  }
  m.total = total
  if (m.shown > total) m.shown = total
  m.endStop = endStop(b, tr)
}

// One frame. Returns BRANCH_LANDED the frame the branch reaches a new
// receiver (m.endStop says which), else 0.
export function stepBranch(m) {
  const B = config.branch
  // a solved stop's mirror turns (or the Liar's shutters slide), then it opens
  for (let i = 0; i < STOPS.length; i++) {
    if (m.want[i] === 1 && m.turn[i] < 1) {
      m.turn[i] = Math.min(1, m.turn[i] + m.dt / Math.max(0.1, B.turnSeconds))
      if (m.turn[i] >= 1 && m.open[i] === 0) {
        m.open[i] = 1
        m.version++
      }
    }
  }
  if (!m.lit) {
    m.prism = 0
    m.shown = 0
    return 0
  }
  if (m.prism < 1) {
    m.prism = Math.min(1, m.prism + m.dt / Math.max(0.1, B.prismSeconds))
    if (m.prism < 1) return 0
  }
  if (m.traced !== m.version) retrace(m)
  if (m.shown < m.total) m.shown = Math.min(m.total, m.shown + m.dt * B.growSpeed)
  if (m.shown >= m.total - 1e-6 && m.endStop >= 0 && m.endStop !== m.landed) {
    m.landed = m.endStop
    return BRANCH_LANDED
  }
  return 0
}

// (Run 17, ?dev's "next step" button) The branch as it is about to be, at
// once: every solved stop's mirror turned (or its door open), the prism
// up, the beam grown all the way to its end. Its next frame (stepBranch)
// then lands on that receiver as usual: the sector's veil lifts, the
// landing cue and the chime. A click's work, never a frame's.
export function finishBranch(m) {
  for (let i = 0; i < STOPS.length; i++) {
    if (m.want[i] !== 1) continue
    m.turn[i] = 1
    if (m.open[i] !== 1) {
      m.open[i] = 1
      m.version++
    }
  }
  if (!m.lit) return
  m.prism = 1
  retrace(m)
  m.shown = m.total
}

// The sector a stop sits in (STOPS index → sector id).
export const sectorOfStop = (i) => BRANCH_IDS[STOPS[i]]

// The one branch of this visit (the 3D scenes, the laser and the dev panel share it).
export const branchMachine = createBranchMachine()
