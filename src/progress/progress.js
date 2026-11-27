import config from '../game.config.js'
import { DISC, GATE_ID, sectorIdOf } from '../sectors/geometry.js'
import { STATES } from '../sectors/sectors.js'
import * as Doors from '../levels/doors.js'
import * as Poppy from '../levels/poppyField.js'
import * as Truth from '../levels/truthStones.js'
import * as One from '../levels/oneCrystal.js'
import * as Half from '../levels/halfAdder.js'
import * as Full from '../levels/fullAdder.js'
import * as Instr from '../levels/instructions.js'
import * as Loops from '../levels/loops.js'
import * as Choices from '../levels/choices.js'
import * as Broken from '../levels/brokenProgram.js'
import * as Processor from '../levels/processor.js'
import { FENCED, FENCE_SECTORS, PUZZLES, fenceKeyOf, settingsCount } from '../levels/gates/index.js'
const FENCE_ID = (key) => FENCE_SECTORS[key]
// (Run 21) Codex lines a save may hold that the game no longer has: The Vault's gate (The Divider)
const DROPPED_CODEX = ['gate-divider']

// PROGRESS: the unlock graph, each sector's state, gems, finished layers and
// codex entries, and saving them in the browser. Plain JavaScript (no React,
// no three.js), so the Node tests check it. Progress objects are never
// changed in place: every change returns a new one (React sees it change).
//
// THE UNLOCK GRAPH (the beam map, GAME_DESIGN.md section 6): sectors open
// along the beam's path, not ring by ring. Solving a sector makes every
// sector it opens new (one or more). A new game starts with only the
// Switchboard (lesson 1) new.
//  Act 1: Switchboard (Ring 1 slice 1) → A, the Pulley (Ring 4 slice 5,
//  just south of the Gate) → B (Ring 3 slice 8, upper left) and C (Ring 3
//  slice 2, upper right). B and C both solved wake the Switchboard for its
//  second byte, which fires the laser; aimed A → B → C → back into the
//  Switchboard and held 9 s, the loop locks: a gem, and it opens the next
//  sector (LOOP_OPENS: Honeycomb, Ring 1 slice 2). The rest of the chain
//  follows the plan, one act after another, to the Gate.
//  Act 2 (Run 10: the branch, beam/branch.js): the loop → Honeycomb (2) →
//  The Liar (3) → First Words (4) → Ring Lock L (5) → The Abacus (13,
//  Act 3) → Mirror Rails (14) → (Run 11, Ring 2) The Multiplier (15) →
//  The Dark Ring (16) → Take Away (9) → Overflow (10) → The Vault (11) →
//  Ring Lock O (12) → (Run 12, Act 4) Doors (19) → Poppy Field (20) →
//  Truth Stones (21) → One Crystal (22) → Half Adder (23) → Full Adder (6)
//  → (Run 13) The Cipher (7) → Ring Lock V (17) → (Act 5) The Clock (25)
//  → Light Jars (26) → Addresses (27) → (Run 14) Instructions (28) → Loops
//  (30) → Choices (31) → The Broken Program (8) → Ring Lock E (32) → the
//  Gate (33: Run 15's finale).
// Each sector's floor still shows its own bit once solved (the floor reads
// LOVE whatever order they're solved in).
//
// States: locked → new (unlocked, not visited: pulses gold) → open (you
// have been in it) → solved. Each sector also remembers whether you walked
// into its hologram (solid) and which layers are done (learn, prove, master).

export const LEVEL_COUNT = DISC.rings * DISC.slices
export const LAYERS = ['learn', 'prove', 'master']
const A = sectorIdOf(4, 5)
const B = sectorIdOf(3, 8)
const C = sectorIdOf(3, 2)
export const START_ID = sectorIdOf(1, 1) // the Switchboard
export const SPINE = { switchboard: START_ID, A, B, C }

// Every sector id (1..32, then the Gate).
export const ALL_IDS = [...Array.from({ length: LEVEL_COUNT }, (_, i) => i + 1), GATE_ID]

// What solving each sector opens (sector ids). B and C open nothing (both
// solved wake the Switchboard); the Act 1 loop opens LOOP_OPENS.
export const UNLOCK_GRAPH = {
  [START_ID]: [A],
  [A]: [B, C],
  [B]: [],
  [C]: [],
  // Act 2, Signal: Honeycomb → The Liar → First Words → Ring Lock L
  2: [3],
  3: [4],
  4: [5],
  5: [13],
  // Act 3, Arithmetic (Ring 2, from the south round to the south east)
  13: [14],
  14: [15],
  15: [16],
  16: [9],
  9: [10],
  10: [11],
  11: [12],
  12: [19],
  // Act 4, Logic and Light
  19: [20],
  20: [21],
  21: [22],
  22: [23],
  23: [6],
  6: [7],
  7: [17],
  17: [25],
  // Act 5, the Machine
  25: [26],
  26: [27],
  27: [28],
  28: [30],
  30: [31],
  31: [8],
  8: [32],
  32: [GATE_ID],
}
// What the Act 1 loop opens when it locks (Honeycomb, Ring 1 slice 2)
export const LOOP_OPENS = [sectorIdOf(1, 2)]

export function opensOf(id) {
  return UNLOCK_GRAPH[id] ?? []
}

export function freshProgress() {
  const sectors = {}
  for (const id of ALL_IDS) sectors[id] = { state: 'locked', solid: false, layers: {} }
  sectors[START_ID].state = 'new'
  return { v: config.save.version, sectors, gems: 0, codex: [], act1: freshAct1(), act2: freshAct2(), gate: freshGate(), power: freshPower(), bench: freshBench(), fences: freshFences(), crew: freshCrew(), lives: config.lives.count, spider: { tame: false, rode: false } }
}

// (Run 22, save version 13) THE PARADE: each gate's dwarf collected
// (he follows you); YOUR LIVES (3 brass bulbs). (Run 23, save version 14)
// THE SPIDER tame for good once all 7 are collected (Run 22: gone).
export function freshCrew() {
  const out = {}
  for (const k of FENCED) out[k] = false
  return out
}
export const crewCount = (p) => FENCED.filter((k) => p.crew?.[k]).length
// he is collected (Run 23: wherever he hangs out, any time; the 7th: the spider tame for good)
export function collectDwarf(p, key) {
  if (!FENCED.includes(key) || p.crew[key]) return p
  const out = copy(p)
  out.crew[key] = true
  if (crewCount(out) === FENCED.length) out.spider = { tame: true, rode: !!p.spider?.rode }
  return out
}
// (Run 23) you rode the tame spider once (the walkthrough's last step: the ride itself is never saved)
export function rideSpider(p) {
  if (!p.spider?.tame || p.spider.rode) return p
  const out = copy(p)
  out.spider = { tame: true, rode: true }
  return out
}
// the spider caught you: one bulb goes dark (0: all lost)
export function loseLife(p) {
  if (p.lives <= 0) return p
  return { ...copy(p), lives: p.lives - 1 }
}
// all lost: set back at the start, the bulbs refilled (your progress kept)
export function refillLives(p) {
  if (p.lives === config.lives.count) return p
  return { ...copy(p), lives: config.lives.count }
}

// THE SECTOR GATES (Run 20, save version 11): each fenced sector's gate
// (levels/gates/: keyed by its branch stop) { open, set }: open once its
// gate machine is solved (it stays open); set: the machine as left (its
// controls as one number). Solving a fenced sector opens its gate too (it
// had to be open to get in: so the dev panel's skips and a version 10
// save's solved sectors come with their gates open).
export function freshFences() {
  const out = {}
  for (const k of FENCED) out[k] = { open: false, set: PUZZLES[k].START }
  return out
}
const copyFences = (f) => Object.fromEntries(FENCED.map((k) => [k, { ...f[k] }]))
// a gate machine's setting changed
export function setFence(p, key, set) {
  if (!FENCED.includes(key) || !inRange(set, settingsCount(key) - 1) || p.fences[key].open) return p
  const out = copy(p)
  out.fences[key].set = set
  return out
}
// a gate machine solved: its fence opens for good, its answer kept, its codex line
export function openFence(p, key) {
  if (!FENCED.includes(key)) return p
  if (p.fences[key].open) return addCodex(p, PUZZLES[key].CODEX_ID)
  const out = copy(p)
  out.fences[key] = { open: true, set: PUZZLES[key].ANSWER }
  return addCodex(out, PUZZLES[key].CODEX_ID)
}

// THE POWER UPS (Run 16, save version 10), optional: run: Shift runs (the
// Run Stone done); fly: Space flies and the M map flies you to unlocked
// sectors (the Wing Stone done); wing: the Wing Stone's 4 small stones (a
// 4 bit number, lit = 1). The stones' codex lines come with them.
export function freshPower() {
  return { run: false, fly: false, wing: 0 }
}
export const RUN_CODEX = 'run-stone'
export const FLY_CODEX = 'wing-stone'
export function setPower(p, change) {
  const out = copy(p)
  for (const k of ['run', 'fly']) if (typeof change[k] === 'boolean') out.power[k] = change[k]
  if (inRange(change.wing, 15)) out.power.wing = change.wing
  return out
}
// The Run Stone done: Run unlocks (its codex line).
export const unlockRun = (p) => addCodex(setPower(p, { run: true }), RUN_CODEX)
// The Wing Stone done: Fly unlocks (its stones keep 0111; its codex line).
export const unlockFly = (p) => addCodex(setPower(p, { fly: true, wing: 0b0111 }), FLY_CODEX)
// ?dev: both power ups.
export const unlockPowers = (p) => unlockFly(unlockRun(p))

// THE WORKBENCH (Run 16, save version 10): its tools as you left them.
// reg: the byte register's 8 levers (a byte); gates: the gate bench's A
// and B levers (bit 1 A, bit 0 B); gate: its crystal (0..6: AND, OR, XOR,
// NAND, NOR, XNOR, NOT on A); add: the 4 bit adder's two rows (a | b << 4);
// roll: the program roll's 8 lines (a byte each: opcode, number).
export const BENCH_LINES = 8
export function freshBench() {
  return { reg: 0, gates: 0, gate: 0, add: 0, roll: new Array(BENCH_LINES).fill(0x10) }
}
const okRoll = (r) => Array.isArray(r) && r.length === BENCH_LINES && r.every((b) => inRange(b, 255) && b >> 4 >= 1 && b >> 4 <= 5)
export function setBench(p, change) {
  const out = copy(p)
  if (inRange(change.reg, 255)) out.bench.reg = change.reg
  if (inRange(change.gates, 3)) out.bench.gates = change.gates
  if (inRange(change.gate, 6)) out.bench.gate = change.gate
  if (inRange(change.add, 255)) out.bench.add = change.add
  if (okRoll(change.roll)) out.bench.roll = [...change.roll]
  return out
}

// THE GATE (Run 15, save version 9): cradle: gems set in the cradle at the
// Pulley (0..7: the crown mirror rides a notch a gem; set gems are spent);
// processor: the processor's open wheels (a hex digit a wheel: its face);
// ran: the processor solved (its beam carries the word); won: the cube
// took the word (it stays open, the jar stays on the sand; sector 33
// solved); shot: the final shot has played once.
export function freshGate() {
  return { cradle: 0, processor: Processor.START, ran: false, won: false, shot: false }
}
const GATE_FLAGS = ['ran', 'won', 'shot']
export function setGate(p, change) {
  const out = copy(p)
  if (inRange(change.cradle, 7)) out.gate.cradle = change.cradle
  if (inRange(change.processor, Processor.level.max)) out.gate.processor = change.processor
  for (const k of GATE_FLAGS) if (typeof change[k] === 'boolean') out.gate[k] = change[k]
  return out
}
// One gem set in the cradle (if you have one): the gem count drops by one.
export function setCradleGem(p) {
  if (p.gems <= 0 || p.gate.cradle >= 7) return p
  const out = setGate(p, { cradle: p.gate.cradle + 1 })
  out.gems = p.gems - 1
  return out
}
// The processor solved: its answer kept, its codex; the beam carries the word.
export function solveProcessor(p) {
  return addCodex(setGate(p, { processor: Processor.GOAL, ran: true }), Processor.CODEX_ID)
}
// ?dev: every gem the cradle still lacks set (the gems you have spent; never below none).
export function fillCradle(p) {
  const out = setGate(p, { cradle: 7 })
  out.gems = Math.max(0, p.gems - (7 - p.gate.cradle))
  return out
}
// ?dev: the finale again: the cradle full, the processor solved, the cube shut (sector 33 open), the shot to play.
export function replayFinale(p) {
  const out = setGate(p, { cradle: 7, processor: Processor.GOAL, ran: true, won: false, shot: false })
  out.sectors[GATE_ID] = { ...p.sectors[GATE_ID], state: 'open', solid: true, layers: {} }
  return out
}
// The cube took the word: won, sector 33 solved (it stays so).
export function winGate(p) {
  return solveSector(setGate(p, { won: true }), GATE_ID)
}

// ACT 1's own state: the laser fired (the second byte), the loop locked,
// and where the machines are set: A's weights (its notch, 0..15) and the
// three dials' turns (0..15). Saved so a visit comes back to them.
export function freshAct1() {
  return { laser: false, loop: false, weights: 0, turnA: 0, turnB: 0, turnC: 0 }
}
export const SETTINGS = ['weights', 'turnA', 'turnB', 'turnC']

// ACT 2 AND 3's machines (Run 10, save version 4): where each was left, so
// a visit comes back to it. honeycomb: its 8 levers (a byte); words: what
// the typewriter reads (up to 5 letters A to Z); lock: the letter wheel
// (0 = A .. 25 = Z); abacus: row 3's beads (a byte); rails: the register
// (a byte, 01011000 at the start). The Liar keeps nothing (a wrong flip
// always clacks back; solved, its grid is true).
// Run 11 (save version 5), Ring 2: multiplier: the rows dropped in (bit k
// = row k, 0..15); darkRing: its byte; takeAway: row 2's beads (a byte);
// overflow: the weights hung (bit k = weight k, 0..31); vault: its 12
// levers (three 4 bit x's, 0..4095); lockO: Ring Lock O's letter wheel.
// Run 12 (save version 6), Act 4: doors: its 3 crystals (0..7); poppy: the
// lit poppies (bit i, 0..4095); truthLevers: its 6 levers (0..63);
// truthCradles: its 3 cradles' crystals (base 6, 0..215); oneCrystal: the
// 12 feed mirrors' sources (0..9215); halfAdder: its 2 sockets (0..15);
// fullAdder: its 4 carry sockets and 3 carry mirrors (0..2047).
// Run 13 (save version 7): cipher: The Cipher's 8 key levers (a byte);
// lockV: Ring Lock V's letter wheel (0..25); clock: The Clock's 4 levers
// (0..15); jars: what Light Jars' 8 jars hold (a byte); address:
// Addresses' 3 levers (0..7).
// Run 14 (save version 8): instructions, loops, choices: each roll's open
// wheels (a hex digit a wheel: its face); broken: The Broken Program's
// open line and its byte (0 none open, else (line + 1) × 256 + byte);
// lockE: Ring Lock E's letter wheel (0..25).
export const RAILS_START = 0b01011000
export const ACT4_START = { doors: Doors.START, poppy: Poppy.START, truthLevers: 0, truthCradles: Truth.START_CRADLES, oneCrystal: One.START, halfAdder: Half.START, fullAdder: Full.START }
export function freshAct2() {
  return { honeycomb: 0, words: '', lock: 0, abacus: 0, rails: RAILS_START, multiplier: 0, darkRing: 0, takeAway: 0, overflow: 0, vault: 0, lockO: 0, ...ACT4_START, cipher: 0, lockV: 0, clock: 0, jars: 0, address: 0, instructions: Instr.START, loops: Loops.START, choices: Choices.START, broken: Broken.START, lockE: 0 }
}
const ACT2_BYTES = ['honeycomb', 'abacus', 'rails', 'darkRing', 'takeAway', 'cipher', 'jars']
// Run 11's other numbers (and Run 12's, Run 13's, Run 14's): each key's largest value
const ACT2_RANGES = { multiplier: 15, overflow: 31, vault: 4095, lockO: 25, doors: 7, poppy: Poppy.ALL, truthLevers: 63, truthCradles: Truth.CRADLES - 1, oneCrystal: One.WIRINGS - 1, halfAdder: 15, fullAdder: Full.SETTINGS - 1, lockV: 25, clock: 15, address: 7, instructions: Instr.level.max, loops: Loops.level.max, choices: Choices.level.max, broken: Broken.MAX, lockE: 25 }
const inRange = (v, max) => Number.isInteger(v) && v >= 0 && v <= max
const okWords = (w) => typeof w === 'string' && w.length <= 5 && /^[A-Z]*$/.test(w)

const copy = (p) => ({ ...p, sectors: { ...p.sectors }, codex: [...p.codex], act1: { ...p.act1 }, act2: { ...p.act2 }, gate: { ...p.gate }, power: { ...p.power }, bench: { ...p.bench, roll: [...p.bench.roll] }, fences: copyFences(p.fences), crew: { ...p.crew }, spider: { ...p.spider } })
const withSector = (p, id, change) => {
  const out = copy(p)
  out.sectors[id] = { ...p.sectors[id], ...change, layers: { ...p.sectors[id].layers, ...(change.layers ?? {}) } }
  return out
}
const has = (p, id) => !!p.sectors[id]

// You stepped into a sector: a new one becomes open.
export function visit(p, id) {
  if (!has(p, id) || p.sectors[id].state !== 'new') return p
  return withSector(p, id, { state: 'open' })
}

// You walked into its hologram: it turns solid (and you have visited it).
export function makeSolid(p, id) {
  if (!has(p, id) || p.sectors[id].solid || p.sectors[id].state === 'locked') return p
  return withSector(visit(p, id), id, { solid: true })
}

// Marks the sector solved and makes every sector it opens new. (Run 20) A
// fenced sector's gate opens with it (you had to come through it).
export function solveSector(p, id) {
  if (!has(p, id)) return p
  let out = withSector(p, id, { state: 'solved', solid: true, layers: { prove: true } })
  for (const next of opensOf(id)) if (out.sectors[next].state === 'locked') out = withSector(out, next, { state: 'new' })
  const fk = fenceKeyOf(id)
  if (fk && !out.fences[fk].open) out = openFence(out, fk)
  return out
}

// A layer is done. Prove solves the sector (a one play puzzle, like the
// Switchboard, finishes 'prove' straight away).
export function finishLayer(p, id, layer) {
  if (!has(p, id) || !LAYERS.includes(layer)) return p
  if (layer === 'prove') return solveSector(p, id)
  return withSector(p, id, { layers: { [layer]: true } })
}

// Act 1: change the machines' settings (any of SETTINGS, each 0..15).
// (Run 19) Never once the loop has locked: a locked loop's settings are
// the aimed ones for good (nothing may move A, B or C off them again:
// the dev panel's "skip to the laser" or "mirrors back to start" used to).
export function setAct1(p, change) {
  if (p.act1.loop) return p
  const out = copy(p)
  for (const k of SETTINGS) if (Number.isInteger(change[k]) && change[k] >= 0 && change[k] <= 15) out.act1[k] = change[k]
  return out
}
// Act 2 and 3: a machine's setting changed (any of freshAct2's keys, checked).
export function setAct2(p, change) {
  const out = copy(p)
  for (const k of ACT2_BYTES) if (Number.isInteger(change[k]) && change[k] >= 0 && change[k] <= 255) out.act2[k] = change[k]
  if (okWords(change.words)) out.act2.words = change.words
  if (Number.isInteger(change.lock) && change.lock >= 0 && change.lock < 26) out.act2.lock = change.lock
  for (const k in ACT2_RANGES) if (inRange(change[k], ACT2_RANGES[k])) out.act2[k] = change[k]
  return out
}
// Act 1: the second byte fired the laser.
export function fireLaser(p) {
  if (p.act1.laser) return p
  const out = copy(p)
  out.act1.laser = true
  return out
}
// Act 1: the loop held 9 s and locked: a gem, and the next sector opens.
export function lockLoop(p) {
  if (p.act1.loop) return p
  let out = copy(p)
  out.act1.loop = true
  out.act1.laser = true
  out.gems = p.gems + 1
  for (const next of LOOP_OPENS) if (out.sectors[next].state === 'locked') out = withSector(out, next, { state: 'new' })
  return out
}
// Where Act 1 stands: 'switchboard' (the first byte), 'pulley' (A),
// 'mirrors' (B and C), 'wake' (the second byte), 'aim' (the laser fires:
// aim it and hold the loop) or 'locked' (the loop holds).
export function act1Stage(p) {
  const solved = (id) => p.sectors[id]?.state === 'solved'
  if (p.act1.loop) return 'locked'
  if (p.act1.laser) return 'aim'
  if (!solved(START_ID)) return 'switchboard'
  if (!solved(A)) return 'pulley'
  if (!solved(B) || !solved(C)) return 'mirrors'
  return 'wake'
}

export function addGems(p, n = 1) {
  return { ...copy(p), gems: Math.max(0, p.gems + n) }
}

export function addCodex(p, entry) {
  if (p.codex.includes(entry)) return p
  const out = copy(p)
  out.codex.push(entry)
  return out
}

// ?dev: every locked sector opens (nothing is marked solved).
export function unlockAll(p) {
  let out = p
  for (const id of ALL_IDS) if (out.sectors[id].state === 'locked') out = withSector(out, id, { state: 'open' })
  return out
}

// The sector list (sectors.js) with the states from the progress. The Gate
// area always reads 'open' on the floor and the maps (you stand in it).
export function applyProgress(list, p) {
  return list.map((s) => ({ ...s, state: s.ring === 0 ? 'open' : (p.sectors[s.id]?.state ?? 'locked') }))
}

// ── SAVING: one versioned key in localStorage ───────────────────────────
// Read and written inside try/catch. A broken, old or odd save falls back
// to a fresh game (never a crash).

export function serialize(p) {
  return JSON.stringify(p)
}

export function parseSave(text) {
  let d
  try {
    d = JSON.parse(text)
  } catch {
    return null
  }
  // (Run 20) a version 10 save is carried over: its gates open for every fenced sector already solved;
  // (Run 21) a version 11 save too: The Vault's gate (its fence and its Codex line) is dropped, the rest kept;
  // (Run 22) a version 12 save too (and 11, 10): no dwarf collected, 3 lives, the spider about;
  // (Run 23) a version 13 save too: its collected little ones kept, its "spider gone" now "spider tame"
  const old = (n) => !!d && typeof d === 'object' && d.v === n && config.save.version === 14
  const v10 = old(10)
  const v11 = old(11)
  const v12 = old(12)
  const v13 = old(13)
  if (!d || typeof d !== 'object' || (d.v !== config.save.version && !v10 && !v11 && !v12 && !v13)) return null
  if (!d.sectors || typeof d.sectors !== 'object') return null
  if (!Number.isInteger(d.gems) || d.gems < 0 || d.gems > 999) return null
  if (!Array.isArray(d.codex) || !d.codex.every((c) => typeof c === 'string')) return null
  let out = freshProgress()
  for (const id of ALL_IDS) {
    const s = d.sectors[id]
    if (!s || typeof s !== 'object' || !STATES.includes(s.state) || typeof s.solid !== 'boolean') return null
    if (!s.layers || typeof s.layers !== 'object') return null
    const layers = {}
    for (const k of LAYERS) if (s.layers[k] === true) layers[k] = true
    out.sectors[id] = { state: s.state, solid: s.solid, layers }
  }
  const a = d.act1
  if (!a || typeof a !== 'object' || typeof a.laser !== 'boolean' || typeof a.loop !== 'boolean') return null
  for (const k of SETTINGS) if (!Number.isInteger(a[k]) || a[k] < 0 || a[k] > 15) return null
  out.act1 = { laser: a.laser, loop: a.loop, weights: a.weights, turnA: a.turnA, turnB: a.turnB, turnC: a.turnC }
  const b = d.act2
  if (!b || typeof b !== 'object') return null
  for (const k of ACT2_BYTES) if (!Number.isInteger(b[k]) || b[k] < 0 || b[k] > 255) return null
  if (!okWords(b.words) || !Number.isInteger(b.lock) || b.lock < 0 || b.lock > 25) return null
  for (const k in ACT2_RANGES) if (!inRange(b[k], ACT2_RANGES[k])) return null
  out.act2 = { words: b.words, lock: b.lock }
  for (const k of ACT2_BYTES) out.act2[k] = b[k]
  for (const k in ACT2_RANGES) out.act2[k] = b[k]
  const g = d.gate
  if (!g || typeof g !== 'object' || !inRange(g.cradle, 7) || !inRange(g.processor, Processor.level.max) || !GATE_FLAGS.every((k) => typeof g[k] === 'boolean')) return null
  out.gate = { cradle: g.cradle, processor: g.processor, ran: g.ran, won: g.won, shot: g.shot }
  const w = d.power // (Run 16)
  if (!w || typeof w !== 'object' || typeof w.run !== 'boolean' || typeof w.fly !== 'boolean' || !inRange(w.wing, 15)) return null
  out.power = { run: w.run, fly: w.fly, wing: w.wing }
  const k = d.bench
  if (!k || typeof k !== 'object' || !inRange(k.reg, 255) || !inRange(k.gates, 3) || !inRange(k.gate, 6) || !inRange(k.add, 255) || !okRoll(k.roll)) return null
  out.bench = { reg: k.reg, gates: k.gates, gate: k.gate, add: k.add, roll: [...k.roll] }
  out.gems = d.gems
  out.codex = [...new Set(d.codex)].filter((c) => !DROPPED_CODEX.includes(c))
  if (v10) {
    for (const key of FENCED) if (out.sectors[FENCE_ID(key)].state === 'solved') out = openFence(out, key)
  } else {
    const f = d.fences // (Run 20)
    if (!f || typeof f !== 'object') return null
    for (const key of FENCED) {
      const g = f[key]
      if (!g || typeof g !== 'object' || typeof g.open !== 'boolean' || !inRange(g.set, settingsCount(key) - 1)) return null
      out.fences[key] = { open: g.open, set: g.open ? PUZZLES[key].ANSWER : g.set }
    }
  }
  if (!v10 && !v11 && !v12) {
    // (Run 22) the parade, your lives, the spider
    const c = d.crew
    if (!c || typeof c !== 'object' || !FENCED.every((k) => typeof c[k] === 'boolean')) return null
    const flag = v13 ? 'gone' : 'tame' // (Run 23: version 13's "gone" is "tame" now)
    if (!inRange(d.lives, config.lives.count) || !d.spider || typeof d.spider[flag] !== 'boolean') return null
    for (const k of FENCED) out.crew[k] = c[k] && (v13 ? out.fences[k].open : true) // (Run 23: collected wherever he hangs out; version 13: only by an open gate)
    out.lives = d.lives > 0 ? d.lives : config.lives.count // (saved with none left: you start again with all 3)
    out.spider = { tame: d.spider[flag] || crewCount(out) === FENCED.length, rode: !v13 && d.spider.rode === true }
  }
  // something must be playable: at least one sector new, open or solved
  if (!ALL_IDS.some((id) => out.sectors[id].state !== 'locked')) return null
  return out
}

export function loadProgress(storage) {
  try {
    const text = storage?.getItem(config.save.key)
    if (!text) return freshProgress()
    return parseSave(text) ?? freshProgress()
  } catch {
    return freshProgress()
  }
}

export function saveProgress(storage, p) {
  try {
    storage?.setItem(config.save.key, serialize(p))
    return true
  } catch {
    return false
  }
}
