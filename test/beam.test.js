// The beam engine (src/beam/beam.js) and the Act 1 beam spine
// (src/beam/spine.js): reflection at every one of the 16 turns, height
// misses, blockers stop it, the Gate lets it pass, it leaves the disc, the
// solver finds the one setting of A, B and C that sends the Switchboard's
// laser A → B → C and back into the Switchboard, the legs stay clear of
// the Gate column and every blocker, and the 9 second hold locks and resets.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import config from '../src/game.config.js'
import { DISC } from '../src/sectors/geometry.js'
import { makeSectors } from '../src/sectors/sectors.js'
import { SPINE } from '../src/progress/progress.js'
import { LOOP_BROKEN, LOOP_LOCKED, LOOP_NONE, createLoop, createTrace, cubeAngle, cubeBottom, endsIn, stepLoop, traceBeam, windowSpans } from '../src/beam/beam.js'
import { ARROW_TURNS, LEGS, RIGHT_TURNS, SPINE_IDS, applySettings, makeSpine, solveSpine } from '../src/beam/spine.js'

const K = config.beam.cube
const close = (a, b, eps, what) => assert.ok(Math.abs(a - b) < eps, `${what}: ${a} vs ${b}`)
const emptyWorld = () => ({ edge: DISC.edge, passes: [], blockers: [], targets: [], cubes: [] })
// a cube at (x, z) whose mirror window spans y = 1 at height `h`
const cubeAt = (x, z, angle0 = 0, turn = 0) => {
  const c = { id: 'test cube', x, z, y: 0, size: K.size, mirror: K.mirror, step: K.step, base: 0, angle0, turn, height: 0, turnSteps: K.turnSteps }
  // the beam (y = 1) through the middle of the window at some height
  for (let h = 0; h < 16; h++) {
    c.height = h
    if (windowSpans(c, 1)) return c
  }
  // (or lift it so the window's middle is at 1)
  c.height = 0
  c.base = 1 - (c.size - c.mirror) / 2 - c.mirror / 2
  return c
}
// the distance from point (px, pz) to the segment a → b
function segDist(px, pz, s) {
  const dx = s.bx - s.ax
  const dz = s.bz - s.az
  const l2 = dx * dx + dz * dz
  const u = Math.max(0, Math.min(1, ((px - s.ax) * dx + (pz - s.az) * dz) / l2))
  return Math.hypot(s.ax + dx * u - px, s.az + dz * u - pz)
}

test('reflection at every one of the 16 turns: the mirror bounces it, the other faces absorb it', () => {
  // a beam going north (−z) at y = 1 into a cube at the middle; its turn 0
  // is 5° off facing the beam, so no turn ever meets it exactly on a corner
  const off = (5 * Math.PI) / 180
  let reflected = 0
  const outs = []
  for (let turn = 0; turn < 16; turn++) {
    const world = emptyWorld()
    const c = cubeAt(0, 0, off, turn)
    world.cubes.push(c)
    const tr = traceBeam(world, { x: 0, z: 50, y: 1, dx: 0, dz: -1 }, createTrace(4))
    const a = cubeAngle(c)
    const nx = Math.sin(a)
    const nz = Math.cos(a)
    // the face it meets: the one whose normal is within 45° of the way back to the laser (0, +1)
    const facing = nz // cos of the angle between the mirror's normal and (0, 1)
    if (facing > Math.cos(Math.PI / 4)) {
      reflected++
      assert.equal(tr.nBounced, 1, `turn ${turn}: it bounces`)
      assert.equal(tr.bounced[0], c)
      // r = d − 2 (d·n) n, with d = (0, −1)
      const dot = -nz
      const rx = 0 - 2 * dot * nx
      const rz = -1 - 2 * dot * nz
      const s = tr.segs[1]
      const l = Math.hypot(s.bx - s.ax, s.bz - s.az)
      close((s.bx - s.ax) / l, rx, 1e-9, `turn ${turn} out x`)
      close((s.bz - s.az) / l, rz, 1e-9, `turn ${turn} out z`)
      // the angle in equals the angle out
      close(Math.abs(dot), Math.abs(rx * nx + rz * nz), 1e-9, `turn ${turn}: angle in = angle out`)
      // it bounced off the front face (half a cube in front of the middle)
      close(Math.hypot(s.ax, s.az), K.size / 2 / facing, 1e-6, 'off the face (half a cube in front of the middle)')
      assert.equal(tr.endKind, 'edge', 'then on until it leaves the disc')
      outs.push([turn, Math.atan2(rx, -rz)])
    } else {
      assert.equal(tr.nBounced, 0, `turn ${turn}: a stone face`)
      assert.equal(tr.endKind, 'cube', `turn ${turn}: absorbed`)
      assert.equal(tr.end, c)
    }
  }
  assert.equal(reflected, 4, 'the mirror faces the beam on 4 of the 16 turns (±45°)')
  // each turn step turns the bounced beam by 45° (twice the mirror's 22.5°)
  for (let i = 1; i < outs.length; i++) {
    if (outs[i][0] !== outs[i - 1][0] + 1) continue
    let d = outs[i][1] - outs[i - 1][1]
    d = Math.atan2(Math.sin(d), Math.cos(d))
    close(Math.abs(d), Math.PI / 4, 1e-9, '45° a step')
  }
})

test('height: over and under the cube it passes, on its stone it stops, only the mirror window bounces', () => {
  const kinds = []
  for (let h = 0; h < 16; h++) {
    const world = emptyWorld()
    const c = cubeAt(0, 0)
    c.base = 0.05
    c.height = h
    world.cubes.push(c)
    const y = 1.0
    const tr = traceBeam(world, { x: 0, z: 30, y, dx: 0, dz: -1 }, createTrace(4))
    const bottom = cubeBottom(c)
    if (y < bottom || y >= bottom + c.size) {
      assert.equal(tr.endKind, 'edge', `height ${h}: it passes ${y < bottom ? 'under' : 'over'}`)
      assert.equal(tr.nBounced, 0)
      kinds.push('miss')
    } else if (windowSpans(c, y)) {
      assert.equal(tr.nBounced, 1, `height ${h}: the window`)
      kinds.push('mirror')
    } else {
      assert.equal(tr.endKind, 'cube', `height ${h}: the stone above or below the window`)
      kinds.push('stone')
    }
  }
  assert.equal(kinds.filter((k) => k === 'mirror').length, 1, `exactly one pulley step puts the mirror in the beam (${kinds})`)
  assert.ok(kinds.includes('miss') && kinds.includes('stone'))
})

test('blockers stop it (if tall enough there), targets report it, the Gate lets it pass, the edge ends it', () => {
  const laser = { x: 0, z: 100, y: 1.5, dx: 0, dz: -1 }
  // nothing: it leaves the disc
  let tr = traceBeam(emptyWorld(), laser, createTrace(4))
  assert.equal(tr.endKind, 'edge')
  close(Math.hypot(tr.segs[0].bx, tr.segs[0].bz), DISC.edge, 1e-6, 'it ends at the disc edge')
  // a pillar in the way
  const w = emptyWorld()
  w.blockers.push({ id: 'pillar', kind: 'circle', x: 0, z: 40, r: 0.5, y0: 0, y1: 4 })
  tr = traceBeam(w, laser, createTrace(4))
  assert.equal(tr.endKind, 'blocker')
  assert.equal(tr.end.id, 'pillar')
  close(tr.segs[0].bz, 40.5, 1e-9, 'stopped at its surface')
  // a low rock: the beam goes over it
  w.blockers[0].y1 = 1.2
  tr = traceBeam(w, laser, createTrace(4))
  assert.equal(tr.endKind, 'edge', 'over a rock lower than the beam')
  // a turned box blocker
  w.blockers[0] = { id: 'slab', kind: 'box', x: 0.3, z: 20, hx: 1, hz: 0.1, angle: 0.4, y0: 0, y1: 3 }
  tr = traceBeam(w, laser, createTrace(4))
  assert.equal(tr.end.id, 'slab')
  // a target reports
  const t = emptyWorld()
  t.targets.push({ id: 'receiver', kind: 'box', x: 0, z: -10, hx: 0.4, hz: 0.1, angle: 0, y0: 0, y1: 2 })
  tr = traceBeam(t, laser, createTrace(4))
  assert.ok(endsIn(tr, 'receiver'))
  // the Gate (a pass) lets it through and is noted; the same circle as a blocker would stop it
  const g = emptyWorld()
  const gate = { id: 'gate', kind: 'circle', x: 0, z: 0, r: config.world.gate.radius, y0: -1, y1: 100 }
  g.passes.push(gate)
  tr = traceBeam(g, laser, createTrace(4))
  assert.equal(tr.endKind, 'edge', 'through the Gate')
  assert.equal(tr.nPassed, 1)
  assert.equal(tr.passed[0], gate)
  g.passes.length = 0
  g.blockers.push(gate)
  assert.equal(traceBeam(g, laser, createTrace(4)).end, gate)
})

test('the spine: the Switchboard fires through the Gate into Sector A', () => {
  const sp = makeSpine()
  const tr = traceBeam(sp.world, sp.laser, createTrace(config.beam.maxBounces))
  close(sp.laser.y - sp.layout.panel.y, config.switchboard.emitter.height, 1e-9, 'at the emitter height')
  assert.equal(tr.n, 1, 'one straight piece')
  assert.equal(tr.nPassed, 1, 'through the Gate')
  assert.equal(tr.end, sp.receiverA, "into A's backstop (the cube hangs low, under the beam)")
  close(segDist(0, 0, tr.segs[0]), 0, 1e-6, "straight through the Gate's middle")
  const sectors = makeSectors()
  for (const key of LEGS) assert.equal(sp.cubes[key].sector, SPINE[key], `${key}'s cube stands in its sector`)
  assert.equal(SPINE_IDS.A, SPINE.A)
  const A = sectors.find((s) => s.id === SPINE.A)
  close(Math.hypot(sp.cubes.A.x - A.center.x, sp.cubes.A.z - A.center.z), 0, 1e-9, "A's cube at its sector's middle")
})

test('the solver finds the one setting of A, B and C: Switchboard → A → B → C → back into the Switchboard', () => {
  const sp = makeSpine()
  const found = solveSpine(sp)
  for (const key of LEGS) {
    assert.equal(found[key].length, 1, `${key}: exactly one right turn and height for its leg (${JSON.stringify(found[key])})`)
    assert.equal(found[key][0].turn, RIGHT_TURNS[key], `${key}'s right turn`)
    assert.equal(found[key][0].height, sp.rightHeights[key], `${key}'s right height`)
    // and of the 16 turns at that height, only one works (the others go elsewhere or are absorbed)
    const c = sp.cubes[key]
    const i = LEGS.indexOf(key)
    let n = 0
    const tr = createTrace(config.beam.maxBounces)
    for (let turn = 0; turn < 16; turn++) {
      c.turn = turn
      traceBeam(sp.world, sp.laser, tr)
      if (tr.nBounced <= i || tr.bounced[i] !== c) continue
      // what it reached right after this cube (only the trace's own entries count)
      const after = tr.nBounced > i + 1 ? tr.bounced[i + 1] : tr.end
      if (key === 'C' ? endsIn(tr, 'switchboard') && tr.nBounced === 3 : after === sp.cubes[LEGS[i + 1]]) n++
    }
    c.turn = RIGHT_TURNS[key]
    assert.equal(n, 1, `${key}: one right turn of 16`)
  }
  const tr = traceBeam(sp.world, sp.laser, createTrace(config.beam.maxBounces))
  assert.deepEqual(
    tr.bounced.slice(0, tr.nBounced).map((c) => c.id),
    ['A', 'B', 'C'],
  )
  assert.ok(endsIn(tr, 'switchboard'), 'back into the Switchboard')
  assert.equal(tr.n, 4, 'four straight legs')
  // the legs after the first stay clear of the Gate column and every blocker
  const R = config.world.gate.radius
  for (let i = 1; i < tr.n; i++) {
    const s = tr.segs[i]
    assert.ok(segDist(0, 0, s) > R + 10, `leg ${i + 1} is clear of the Gate column (${segDist(0, 0, s).toFixed(1)} m)`)
    for (const b of sp.world.blockers) {
      const r = b.kind === 'circle' ? b.r : Math.hypot(b.hx, b.hz)
      if (tr.y < b.y0 || tr.y >= b.y1) continue
      assert.ok(segDist(b.x, b.z, s) > r + 0.3, `leg ${i + 1} is clear of ${b.id}`)
    }
  }
  assert.ok(tr.nPassed === 1, 'only the first leg goes through the Gate')
  // as the first puzzles leave them (A at notch 11, B and C along their arrows): the beam passes under A's cube into its backstop
  applySettings(sp, { weights: 11, turnA: 0, turnB: ARROW_TURNS.B, turnC: ARROW_TURNS.C })
  assert.equal(traceBeam(sp.world, sp.laser, tr).end, sp.receiverA)
})

test('the loop: held 9 s back in the Switchboard it locks; breaking the beam resets it', () => {
  const hold = config.beam.holdSeconds
  assert.equal(hold, 9)
  const dt = 1 / 60
  const loop = createLoop(hold)
  let events = []
  for (let i = 0; i < 60 * 8.9; i++) events.push(stepLoop(loop, dt, true))
  assert.ok(!loop.locked && events.every((e) => e === LOOP_NONE), 'not yet at 8.9 s')
  // broken just before: back to nothing
  assert.equal(stepLoop(loop, dt, false), LOOP_BROKEN)
  assert.equal(loop.held, 0)
  events = []
  for (let i = 0; i < 60 * 9 + 2; i++) events.push(stepLoop(loop, dt, true))
  assert.equal(events.filter((e) => e === LOOP_LOCKED).length, 1, 'it locks once')
  const at = events.indexOf(LOOP_LOCKED) * dt
  close(at, hold, 2 * dt, 'after 9 s held')
  assert.ok(loop.locked)
  for (let i = 0; i < 120; i++) assert.equal(stepLoop(loop, dt, true), LOOP_NONE, 'it stays locked')
  assert.equal(stepLoop(loop, dt, false), LOOP_BROKEN, 'breaking it resets it')
  assert.ok(!loop.locked && loop.held === 0)
  assert.equal(stepLoop(loop, dt, false), LOOP_NONE, 'nothing to break twice')
  // with the real spine: aimed, it closes; it locks after 9 s of frames
  const sp = makeSpine()
  solveSpine(sp)
  const tr = traceBeam(sp.world, sp.laser, createTrace(config.beam.maxBounces))
  const real = createLoop(hold)
  let locked = false
  for (let i = 0; i < 60 * 10; i++) if (stepLoop(real, dt, endsIn(tr, 'switchboard')) === LOOP_LOCKED) locked = true
  assert.ok(locked)
})
