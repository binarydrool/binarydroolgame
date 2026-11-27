// RUN 17: the two testing tools. The "next step" button's walkthrough (all
// 40 steps from a fresh game, each standing spot free and in front of its
// machine, the branch open to the next stop, nothing done twice), the big
// map's view math (a map point to a world point and back, exact at every
// zoom with a pan), and the heap check over the big map's frame code.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import v8 from 'node:v8'
import vm from 'node:vm'
import config from '../src/game.config.js'
import { DISC, GATE_ID } from '../src/sectors/geometry.js'
import { groundAt } from '../src/world/ground.js'
import { STOPS } from '../src/beam/branch.js'
import { createBranchMachine, finishBranch, skipToAct4, syncBranch } from '../src/levels/act2.js'
import { skipToLaser } from '../src/levels/act1.js'
import { ALL_IDS, freshProgress } from '../src/progress/progress.js'
import { allObstacles } from '../src/sectors/obstacles.js'
import { STEPS, bodyOf, nextStep, runNextStep, stepLabel, toLocal } from '../src/dev/walkthrough.js'

const obstacles = allObstacles()
const TAU = Math.PI * 2
const angleGap = (a, b) => Math.abs((((a - b) % TAU) + TAU + Math.PI) % TAU - Math.PI)

// the pieces of a machine on the sand: its footprints' points and its circles' nearest edges
function nearestPiece(lay, x, z) {
  const foot = lay.foot ?? [...(lay.panel?.foot ?? []), ...(lay.plinth?.foot ?? []), ...(lay.drum?.foot ?? [])]
  let best = Infinity
  for (const q of foot) best = Math.min(best, Math.hypot(q.x - x, q.z - z))
  for (const b of bodyOf(lay)) best = Math.min(best, Math.hypot(b.x - x, b.z - z) - b.r)
  return best
}

// ── PART 1: THE "NEXT STEP" BUTTON ──────────────────────────────────────
test('the walkthrough: 40 steps in TEST_GUIDE.md section 3\'s order (38), then the Run Stone and the Wing Stone, each labelled', () => {
  assert.equal(STEPS.length, 40)
  assert.deepEqual(STEPS.map((s) => s.n), Array.from({ length: 40 }, (_, i) => i + 1))
  assert.equal(STEPS[0].name, 'The Switchboard')
  assert.equal(STEPS[5].name, 'Aim the laser and hold the loop')
  assert.equal(STEPS[6].name, 'Honeycomb')
  assert.deepEqual(STEPS.slice(6, 34).map((s) => s.key), STOPS.slice(0, -1), 'steps 7 to 34 in the branch\'s order')
  assert.equal(STEPS[33].name, 'Ring Lock E')
  assert.deepEqual(STEPS.slice(34).map((s) => s.name), ['The gem cradle', 'The processor', 'The word goes up', 'The final shot', 'The Run Stone', 'The Wing Stone'])
  assert.equal(stepLabel(STEPS[6]), 'step 7 of 40: Honeycomb')
  assert.equal(stepLabel(null), 'all done')
})

test('the walkthrough from a fresh game: every step solved through the real paths, each spot free, on the sand and facing its machine within reach, the branch open to the next stop; the end won with every sector solved, 7 gems in the cradle and both power ups; a second run does nothing', () => {
  const W = config.dev.walk
  const wall = DISC.edge - config.world.wallInset
  const bm = createBranchMachine()
  let p = freshProgress()
  for (let i = 0; i < STEPS.length; i++) {
    const r = runNextStep(p, obstacles)
    assert.ok(r.step, `step ${i + 1} is there`)
    assert.equal(r.step.n, i + 1, 'in order, none skipped')
    // done now, and every one before it still done (none undone, none repeated)
    for (let j = 0; j <= i; j++) assert.ok(STEPS[j].done(r.p), `after step ${i + 1}, step ${j + 1} is done`)
    for (let j = i + 1; j < STEPS.length; j++) assert.ok(!STEPS[j].done(r.p), `after step ${i + 1}, step ${j + 1} is not done yet`)
    // the standing spot: free (the column, every machine, the furniture), inside the wall, on the sand
    const s = r.stand
    assert.ok(Math.hypot(s.x, s.z) <= wall - config.dev.jumpClearance + 1e-9, `step ${i + 1}: inside the wall`)
    for (const o of obstacles) assert.ok(Math.hypot(s.x - o.x, s.z - o.z) >= o.r + config.dev.jumpClearance - 1e-6, `step ${i + 1} (${r.step.name}): free of every obstacle`)
    assert.ok(Number.isFinite(groundAt(s.x, s.z)) && Math.abs(groundAt(s.x, s.z)) < 5, 'on the sand')
    // in front of its machine (its front side), facing its middle, within use reach
    const lay = r.step.machine()
    const l = toLocal(lay, s.x, s.z)
    assert.ok(l.lz > 0.5, `step ${i + 1} (${r.step.name}): on its front side`)
    const fromMid = Math.hypot(s.x - lay.center.x, s.z - lay.center.z)
    assert.ok(fromMid >= W.standOut - 1e-6 && fromMid < 6, `step ${i + 1}: ${fromMid.toFixed(2)} m out`)
    const face = Math.atan2(-(lay.center.x - s.x), -(lay.center.z - s.z))
    assert.ok(angleGap(s.yaw, face) < 1e-6, 'facing its middle')
    const near = nearestPiece(lay, s.x, s.z)
    assert.ok(near > 0.3 && near <= config.interact.reach - 0.35, `step ${i + 1} (${r.step.name}): its nearest piece ${near.toFixed(2)} m ahead`)
    assert.ok(s.pitch < 0 && s.pitch > -30, 'looking a little down at it')
    // the branch: after the loop locks, it reaches the next stop's receiver (finished growing at once)
    syncBranch(bm, r.p)
    finishBranch(bm)
    if (i + 1 < 6) assert.equal(bm.lit, false, 'no branch before the loop locks')
    else if (i + 1 <= 34) {
      const nextKey = STOPS[i + 1 - 6]
      assert.equal(STOPS[bm.endStop], nextKey, `after step ${i + 1} the branch ends in ${nextKey}'s receiver`)
      assert.equal(bm.prism, 1)
      assert.equal(bm.shown, bm.total, 'grown all the way')
    }
    p = r.p
  }
  assert.equal(nextStep(p), null, 'all done')
  assert.equal(p.gate.won, true, 'won')
  assert.equal(p.gate.shot, true)
  for (const id of ALL_IDS) assert.equal(p.sectors[id].state, 'solved', `sector ${id} solved`)
  assert.equal(ALL_IDS.length, 33)
  assert.equal(p.gate.cradle, 7, 'all 7 gems set in the cradle')
  assert.equal(p.gems, 0, 'every gem spent on it')
  assert.equal(p.gate.ran, true)
  assert.deepEqual([p.power.run, p.power.fly], [true, true], 'both power ups')
  assert.equal(p.act1.loop, true)
  assert.equal(p.v, config.save.version, 'the save format unchanged')
  // a second run over the finished game does nothing
  const again = runNextStep(p, obstacles)
  assert.equal(again.step, null)
  assert.equal(again.p, p, 'the very same progress')
})

test('the walkthrough picks up from the real progress: after a skip it does the first step not done, and the stones done early are skipped', () => {
  assert.equal(nextStep(skipToLaser(freshProgress())).n, 6, 'skip to the laser: aim it')
  assert.equal(nextStep(skipToAct4(freshProgress())).name, 'Doors')
  let p = skipToAct4(freshProgress())
  for (let i = 0; i < 20; i++) p = runNextStep(p, obstacles).p // Doors (19) .. the final shot (38)
  assert.equal(nextStep(p).name, 'The Run Stone')
  assert.equal(p.sectors[GATE_ID].state, 'solved')
})
