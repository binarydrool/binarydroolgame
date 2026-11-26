import config from '../game.config.js'
import { createTrace, traceBeam } from '../beam/beam.js'
import { BRANCH_IDS, MIRRORS, STOPS, endStop, makeBranch, setOpen } from '../beam/branch.js'
import { AIMED, CODEX_IDS, skipToLaser } from './act1.js'
import { addCodex, addGems, finishLayer, lockLoop, setAct1, setAct2 } from '../progress/progress.js'
import * as Honeycomb from './honeycomb.js'
import * as Liar from './liar.js'
import * as Words from './firstWords.js'
import * as Lock from './ringLock.js'
import * as Abacus from './abacus.js'
import * as Rails from './mirrorRails.js'

// ACT 2 AND THE START OF ACT 3 AS ONE LIVE BRANCH (Run 10), in plain
// JavaScript (no React, no three.js). The Act 1 loop locked: the prism
// rises (branch.prismSeconds), then the branch fires from it and reaches
// out (branch.growSpeed meters a second) to Honeycomb's receiver. Each
// solve turns that sector's mirror (branch.turnSeconds; the Liar's
// shutters slide down instead), and the branch reaches on to the next
// sector's receiver. The moment it lands there, that sector's hologram
// rises (the store's veil is lifted: stepBranch says LANDED).
// The Node tests run its frame step 10,000 times (no garbage).

// The six levels: their sector, their Codex entry, what their save keeps.
export const LEVELS = {
  H: { sector: BRANCH_IDS.H, codex: Honeycomb.CODEX_ID, text: Honeycomb.CODEX },
  L: { sector: BRANCH_IDS.L, codex: Liar.CODEX_ID, text: Liar.CODEX },
  W: { sector: BRANCH_IDS.W, codex: Words.CODEX_ID, text: Words.CODEX },
  R: { sector: BRANCH_IDS.R, codex: Lock.CODEX_ID, text: Lock.CODEX },
  A: { sector: BRANCH_IDS.A, codex: Abacus.CODEX_ID, text: Abacus.CODEX },
  M: { sector: BRANCH_IDS.M, codex: Rails.CODEX_ID, text: Rails.CODEX },
}
export const CODEX2 = Object.fromEntries(Object.values(LEVELS).map((l) => [l.codex, l.text]))
export const keyOfSector = (id) => MIRRORS.find((k) => LEVELS[k].sector === id) ?? null

// Each level's answer, as its save holds it (the dev panel's "solve this sector").
export const ANSWERS = { honeycomb: Honeycomb.GOAL, words: Words.WORD, lock: Lock.GOAL, abacus: Abacus.SUM, rails: Rails.GOAL }
const ANSWER_OF = { H: { honeycomb: Honeycomb.GOAL }, L: {}, W: { words: Words.WORD }, R: { lock: Lock.GOAL }, A: { abacus: Abacus.SUM }, M: { rails: Rails.GOAL } }

// A level is solved: its codex, its saved answer, the sector solved (the
// ones it opens become new); Ring Lock L pays a gem.
export function solveLevel(p, key) {
  const L = LEVELS[key]
  let q = finishLayer(setAct2(p, ANSWER_OF[key]), L.sector, 'prove')
  q = addCodex(q, L.codex)
  if (key === 'R' && p.sectors[L.sector].state !== 'solved') q = addGems(q, 1)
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

// THE LIVE BRANCH. Every number a frame changes lives in its own fields.
export const BRANCH_LANDED = 1
export function createBranchMachine(branch = makeBranch()) {
  const n = STOPS.length
  const m = {
    branch,
    trace: createTrace(config.beam.maxBounces),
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
  }
  m.prism = 0
  m.shown = 0
  m.total = 0
  m.dt = 0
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
    if (k === 'X') continue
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

// The sector a stop sits in (STOPS index → sector id).
export const sectorOfStop = (i) => BRANCH_IDS[STOPS[i]]

// The one branch of this visit (the 3D scenes, the laser and the dev panel share it).
export const branchMachine = createBranchMachine()
