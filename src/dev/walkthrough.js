import config from '../game.config.js'
import { makeSectors } from '../sectors/sectors.js'
import { GATE_ID } from '../sectors/geometry.js'
import { freeSpot } from '../sectors/jump.js'
import { SPINE_IDS } from '../beam/spine.js'
import { BRANCH_IDS, MIRRORS, branchLayouts } from '../beam/branch.js'
import { pulleyLayout, switchboardLayout, turntableLayout } from '../levels/layout.js'
import { frameToward } from '../levels/act2Layout.js'
import { cradleLayout, jarSpot, processorLayout } from '../levels/gateLayout.js'
import { runStoneLayout, wingStoneLayout } from '../levels/powerLayout.js'
import { AFTER_PUZZLES, AIMED, CODEX_IDS } from '../levels/act1.js'
import { solveLevel } from '../levels/act2.js'
import { addCodex, collectDwarf, rideSpider, fillCradle, finishLayer, fireLaser, lockLoop, makeSolid, openFence, setAct1, setGate, solveProcessor, unlockFly, unlockRun, winGate } from '../progress/progress.js'
import { FENCED, fenceAt, fenceBlockers, fenceOpen } from '../levels/gates/fences.js'
import { hangoutOf } from '../world/hangouts.js'
import { START } from '../sectors/start.js'

// THE WALKTHROUGH (Run 17, ?dev's "next step" button), in plain JavaScript
// (no React, no three.js): the whole game as 40 steps, in TEST_GUIDE.md
// section 3's order (steps 1 to 38: the Switchboard through the final
// shot), then 39 the Run Stone and 40 the Wing Stone (its section 4).
// (Run 20) 48 steps (Run 21: 47, 7 gates): each of the sector gates is a step of its own, just
// before its sector's lesson (it stands you outside the arch, facing the
// gate machine, and solves it: the fence powers down). Each step keeps
// `base`, its number among the first 40 (the hints' order), or `fence`,
// its gate's key.
// Each step says:
//  done(p)   whether the saved progress already has it (so a click always
//            does the first step not done yet: after a reset, a skip, or
//            mid game, and never twice)
//  solve(p)  the progress with it done, through the same code as "solve
//            this sector" and the skips (its real answer)
//  machine() where its machine stands: { turn, toWorld, center, blockers,
//            lanterns } (local +z is its front: the way you face it from)
//  view      what the 3D side does after the solve, besides moving you:
//            'snap' (step 6: the prism and the branch at once), 'note'
//            (step 37: the jar's note's close view opens), 'shot' (step
//            38: the final shot plays), or '' (nothing more)
// The 3D side (src/dev/nextStep.js) moves you there, solves it, and grows
// a still-growing branch at once first. The Node test runs all 40.

const sectors = makeSectors()
const at = (id) => sectors.find((s) => s.id === id).center

// The machines' layouts (worked out once each, when first asked for).
const once = (fn) => {
  let v = null
  return () => v ?? (v = fn())
}
const SWITCHBOARD = once(() => {
  const lay = switchboardLayout(at(SPINE_IDS.switchboard))
  return { ...lay, center: lay.panel } // (its middle is its panel's)
})
const PULLEY = once(() => pulleyLayout(at(SPINE_IDS.A)))
const WEST = once(() => turntableLayout(at(SPINE_IDS.B)))
const EAST = once(() => turntableLayout(at(SPINE_IDS.C)))
const stopOf = (k) => () => branchLayouts().stops[k]
// the jar: its own little frame, facing the landing spot (as its close view does: world/Finale.jsx)
const JAR = once(() => {
  const j = jarSpot()
  const f = frameToward(j, { x: 0, z: config.player.startDistance })
  return { turn: f.turn, toWorld: f.toWorld, center: j, blockers: [{ x: j.x, z: j.z, r: config.finale.jar.block }], lanterns: [] }
})

// The names (TEST_GUIDE.md section 3's headings; 7 to 34 in the branch's order: beam/branch.js STOPS).
const BRANCH_NAMES = {
  H: 'Honeycomb', L: 'The Liar', W: 'First Words', R: 'Ring Lock L', A: 'The Abacus', M: 'Mirror Rails',
  X: 'The Multiplier', D: 'The Dark Ring', T: 'Take Away', O: 'Overflow', V: 'The Vault', K: 'Ring Lock O',
  G: 'Doors', P: 'Poppy Field', S: 'Truth Stones', N: 'One Crystal', C: 'Half Adder', F: 'Full Adder',
  Q: 'The Cipher', U: 'Ring Lock V', B: 'The Clock', J: 'Light Jars', Y: 'Addresses',
  I: 'Instructions', Lp: 'Loops', Ch: 'Choices', Bp: 'The Broken Program', E: 'Ring Lock E',
}

const solved = (p, id) => p.sectors[id]?.state === 'solved'
// (Run 23) the little jesters (by their props; each at his own hangout)
export const DWARF_NAMES = { H: 'The drummer (a little jester)', W: 'The lute player (a little jester)', A: 'The bell ringer (a little jester)', G: 'The key keeper (a little jester)', N: 'The juggler (a little jester)', J: 'The napper (a little jester)', Lp: 'The reader (a little jester)' }
// his hangout as a little frame (he faces the Gate's middle: you stand in front of him)
function dwarfFrame(k) {
  const h = hangoutOf(k)
  const f = frameToward(h, { x: 0, z: 0 })
  return { turn: f.turn, toWorld: f.toWorld, center: { x: h.x, z: h.z }, blockers: [{ x: h.x, z: h.z, r: config.dwarves.hangouts.keep }], lanterns: [] }
}
// (Run 23) where the tame spider waits for its ride: just north of the start, facing it
export function rideSpot() {
  return { x: START.x, z: START.z - config.spider.rideSpot.north }
}
function rideFrame() {
  const c = rideSpot()
  const f = frameToward(c, START)
  return { turn: f.turn, toWorld: f.toWorld, center: c, blockers: [{ x: c.x, z: c.z, r: config.spider.radius }], lanterns: [] }
}
// (Run 20) "Honeycomb's gate", "First Words' gate"
export const gateName = (k) => `${BRANCH_NAMES[k]}${BRANCH_NAMES[k].endsWith('s') ? "'" : "'s"} gate`
// Act 1's one play puzzles: the sector solved with its codex line (the dev panel's "solve this sector"), its machine set as the puzzle leaves it
const act1Solve = (id, codex, settings) => (p) => addCodex(finishLayer(setAct1(p, settings), id, 'prove'), codex)

export const STEPS = [
  { name: 'The Switchboard', machine: SWITCHBOARD, done: (p) => solved(p, SPINE_IDS.switchboard), solve: act1Solve(SPINE_IDS.switchboard, CODEX_IDS.switchboard, {}) },
  { name: 'The Pulley', machine: PULLEY, done: (p) => solved(p, SPINE_IDS.A), solve: act1Solve(SPINE_IDS.A, CODEX_IDS.A, { weights: AFTER_PUZZLES.weights }) },
  { name: 'The West Mirror', machine: WEST, done: (p) => solved(p, SPINE_IDS.B), solve: act1Solve(SPINE_IDS.B, CODEX_IDS.B, { turnB: AFTER_PUZZLES.turnB }) },
  { name: 'The East Mirror', machine: EAST, done: (p) => solved(p, SPINE_IDS.C), solve: act1Solve(SPINE_IDS.C, CODEX_IDS.C, { turnC: AFTER_PUZZLES.turnC }) },
  // the second byte fires the laser (SwitchboardScene's solve)
  { name: "The Switchboard's second byte", machine: SWITCHBOARD, done: (p) => p.act1.laser, solve: (p) => addCodex(fireLaser(p), CODEX_IDS.second) },
  // A's weights 6 and dial 5, B 9, C 14; the loop locked at once with its gem (skipToAct2's last part)
  { name: 'Aim the laser and hold the loop', machine: SWITCHBOARD, done: (p) => p.act1.loop, solve: (p) => addCodex(lockLoop(setAct1(p, AIMED)), CODEX_IDS.loop), view: 'snap' },
  ...MIRRORS.flatMap((k) => [
    // (Run 20) a fenced sector's gate first: its machine where the branch comes in, solved through the progress (its wall drains away, its codex line)
    // (Run 23) then its little jester, at his own hangout (world/hangouts.js): collected, he follows you (the 7th: the spider tame)
    ...(FENCED.includes(k)
      ? [
          { name: gateName(k), fence: k, machine: once(() => fenceAt(k).machine), done: (p) => fenceOpen(p, k), solve: (p) => openFence(p, k) },
          { name: DWARF_NAMES[k], dwarf: k, machine: once(() => dwarfFrame(k)), done: (p) => !!p.crew?.[k], solve: (p) => collectDwarf(p, k) },
        ]
      : []),
    { name: BRANCH_NAMES[k], key: k, machine: stopOf(k), done: (p) => solved(p, BRANCH_IDS[k]), solve: (p) => solveLevel(p, k) },
  ]),
  { name: 'The gem cradle', machine: once(cradleLayout), done: (p) => p.gate.cradle >= 7, solve: fillCradle },
  // (walked into: its hologram turns solid, as when you walk in)
  { name: 'The processor', machine: once(processorLayout), done: (p) => p.gate.ran, solve: (p) => solveProcessor(makeSolid(p, GATE_ID)) },
  { name: 'The word goes up', machine: JAR, done: (p) => p.gate.won, solve: winGate, view: 'note' },
  { name: 'The final shot', does: 'close the note', machine: JAR, done: (p) => p.gate.shot, solve: (p) => setGate(p, { shot: true }), view: 'shot' },
  { name: 'The Run Stone', machine: once(() => runStoneLayout()), done: (p) => p.power.run, solve: unlockRun },
  { name: 'The Wing Stone', machine: once(() => wingStoneLayout()), done: (p) => p.power.fly, solve: unlockFly },
  // (Run 23) the spider tame (all 7 collected): climb on and ride it (it waits on the open sand just north of the start)
  { name: 'Ride the spider', ride: true, machine: once(rideFrame), done: (p) => !!p.spider?.rode, solve: rideSpider, view: 'ride' },
]
  .map((s) => ({ key: null, fence: null, dwarf: null, ride: false, view: '', ...s }))
  .map((s, i, all) => ({ ...s, n: i + 1, base: s.fence || s.dwarf || s.ride ? 0 : all.slice(0, i + 1).filter((q) => !q.fence && !q.dwarf && !q.ride).length }))

// The first step the progress hasn't done yet (null: all done).
export function nextStep(p) {
  return STEPS.find((s) => !s.done(p)) ?? null
}
// The panel's label for it (Run 19: with what to do, where it isn't plain: "The final shot: close the note").
export function stepLabel(s) {
  return s ? `step ${s.n} of ${STEPS.length}: ${s.name}${s.does ? `: ${s.does}` : ''}` : 'all done'
}

// A world point in a machine's own frame (the inverse of its toWorld).
export function toLocal(lay, x, z) {
  const c = Math.cos(lay.turn)
  const s = Math.sin(lay.turn)
  const dx = x - lay.center.x
  const dz = z - lay.center.z
  return { lx: dx * c - dz * s, lz: dx * s + dz * c }
}
// Its lanterns' circles are not the machine (they stand beside it).
const isLantern = (lay, b) => (lay.lanterns ?? []).some((l) => Math.hypot(l.x - b.x, l.z - b.z) < 0.01)
// The circles of the machine itself (no lanterns).
export function bodyOf(lay) {
  return lay.blockers.filter((b) => !isLantern(lay, b))
}

// WHERE A STEP STANDS YOU: on its machine's front side (local +z), at
// least dev.walk.standOut from its middle and dev.walk.standGap in front
// of its front-most part in the way, pushed to the nearest free spot by
// jump.js's rules (`obstacles`: obstacles.js allObstacles), facing the
// machine's middle. { x, z, yaw (radians: 0 north, + turned left), pitch (degrees) }.
export function standFor(step, obstacles, p = null) {
  const W = config.dev.walk
  const lay = step.machine()
  let front = 0
  for (const b of lay.blockers) {
    const l = toLocal(lay, b.x, b.z)
    if (l.lz + b.r > 0 && Math.abs(l.lx) < b.r + W.strip) front = Math.max(front, l.lz + b.r)
  }
  const out = Math.max(W.standOut, front + W.standGap)
  // (straight out from its own middle: the cradle's frame is the Pulley's, so its toWorld starts there)
  const at = { x: lay.center.x + Math.sin(lay.turn) * out, z: lay.center.z + Math.cos(lay.turn) * out }
  // (Run 21) never inside a shut fence's wedge (p: the progress once the step is done)
  const q = freeSpot(at.x, at.z, p ? [...obstacles, ...fenceBlockers(p)] : obstacles)
  const yaw = Math.atan2(-(lay.center.x - q.x), -(lay.center.z - q.z))
  return { x: q.x, z: q.z, yaw, pitch: W.pitch }
}

// One click's work on the progress alone (the Node test; the 3D side does
// the same through src/dev/nextStep.js): the first step not done, solved.
// { step (null: all done), p (the progress after it), stand }.
export function runNextStep(p, obstacles) {
  const step = nextStep(p)
  if (!step) return { step: null, p, stand: null }
  const after = step.solve(p)
  return { step, p: after, stand: standFor(step, obstacles, after) }
}
