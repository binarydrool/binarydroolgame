// RUN 9: the laser reaches the Pulley after it fires, exact map jumps,
// the lanterns and the plaque (on the sand, out of the beam's legs).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import config from '../src/game.config.js'
import { makeSectors } from '../src/sectors/sectors.js'
import { DISC, worldToMap } from '../src/sectors/geometry.js'
import { freeSpot, jumpObstacles, mapToWorld, worldToMapPoint } from '../src/sectors/jump.js'
import { SPINE_IDS } from '../src/beam/spine.js'
import { AIMED, createMachine, setSettings, skipToLaser, stepMachine, syncMachine } from '../src/levels/act1.js'
import { pulleyLayout, switchboardLayout, turntableLayout } from '../src/levels/layout.js'
import { freshProgress } from '../src/progress/progress.js'
import { groundAt } from '../src/world/ground.js'
import { LIGHT_UNIFORMS, writeBeam } from '../src/world/lights.js'

const sectors = makeSectors()
const at = (id) => sectors.find((s) => s.id === id)

// the beam's legs (x, z pieces) with everything aimed, and as the first puzzles leave it
export function beamLegs() {
  const m = createMachine()
  m.dt = 1 / 60
  syncMachine(m, skipToLaser(freshProgress()))
  stepMachine(m)
  const legs = []
  const add = () => {
    for (let i = 0; i < m.trace.n; i++) legs.push({ ...m.trace.segs[i], y: m.trace.y })
  }
  add()
  setSettings(m, AIMED)
  stepMachine(m)
  add()
  return legs
}
// meters from (x, z) to the nearest leg
export function legDistance(legs, x, z) {
  let best = Infinity
  for (const s of legs) {
    const vx = s.bx - s.ax
    const vz = s.bz - s.az
    const t = Math.max(0, Math.min(1, ((x - s.ax) * vx + (z - s.az) * vz) / (vx * vx + vz * vz || 1)))
    best = Math.min(best, Math.hypot(x - (s.ax + vx * t), z - (s.az + vz * t)))
  }
  return best
}

test('the laser: after "skip to the laser" it fires through the Gate and ends on the Pulley\'s backstop', () => {
  const p = skipToLaser(freshProgress())
  assert.equal(p.act1.laser, true)
  const m = createMachine()
  m.dt = 1 / 60
  syncMachine(m, p)
  stepMachine(m)
  assert.equal(m.on, true)
  const tr = m.trace
  assert.equal(tr.endKind, 'target')
  assert.equal(m.end, 'A backstop')
  assert.equal(tr.nBounced, 0, "it passes under A's cube (at 11), bouncing off nothing")
  assert.ok(tr.passed.slice(0, tr.nPassed).some((s) => s.id === 'gate'), 'through the Gate')
  // straight from the Switchboard's emitter to the Pulley, at the emitter's height (notch 6)
  const sb = switchboardLayout(at(SPINE_IDS.switchboard).center)
  const pa = pulleyLayout(at(SPINE_IDS.A).center)
  const seg = tr.segs[0]
  assert.ok(Math.hypot(seg.ax - sb.emitter.x, seg.az - sb.emitter.z) < 1e-6, 'it leaves the emitter')
  const face = pa.toWorld(0, pa.backFace)
  assert.ok(Math.hypot(seg.bx - face.x, seg.bz - face.z) < 0.01, `it ends on the backstop's plate (${seg.bx.toFixed(3)}, ${seg.bz.toFixed(3)})`)
  assert.ok(Math.abs(tr.y - (sb.panel.y + config.switchboard.emitter.height)) < 1e-9)
  // the cube at notch 11 is above the beam; notch 6 would catch it
  const c = m.spine.cubes.A
  assert.ok(c.y + c.base + 11 * c.step > tr.y, "A's cube at 11 is above the beam")
  assert.equal(m.spine.rightHeights.A, 6)
  // its light uniforms: one piece, the spot at the backstop
  writeBeam(tr, true)
  const u = LIGHT_UNIFORMS
  assert.equal(u.uBeamInfo.value[0], 1)
  assert.ok(u.uBeamEnd.value[3] > 0 && Math.abs(u.uBeamEnd.value[0] - seg.bx) < 1e-5 && Math.abs(u.uBeamEnd.value[2] - seg.bz) < 1e-5)
  // it passes beside the left (notch) post: its red light reaches the post at the beam's height
  const post = pa.posts[0]
  assert.ok(legDistance([seg], post.x, post.z) < config.beam.lightReach, 'the post is within the beam\'s light')
  writeBeam(tr, false)
  assert.equal(u.uBeamInfo.value[0], 0)
})

test('map jumps: a map point is the exact world point (and back), pushed out of the Gate, machines and the wall', () => {
  // map ↔ world, both ways, anywhere on the disc
  for (let i = 0; i < 200; i++) {
    const a = i * 0.731
    const r = (i / 200) * DISC.edge
    const x = Math.sin(a) * r
    const z = -Math.cos(a) * r
    const m = worldToMapPoint(x, z)
    const m2 = worldToMap(x, z)
    assert.ok(Math.abs(m.x - m2.x) < 1e-9 && Math.abs(m.y - m2.y) < 1e-9)
    const w = mapToWorld(m.x, m.y)
    assert.ok(Math.abs(w.x - x) < 1e-9 && Math.abs(w.z - z) < 1e-9)
  }
  const obs = jumpObstacles(sectors)
  const clear = config.dev.jumpClearance
  const free = (p) => obs.every((o) => Math.hypot(p.x - o.x, p.z - o.z) >= o.r + clear - 1e-6) && Math.hypot(p.x, p.z) <= DISC.edge - config.world.wallInset - clear + 1e-9
  // a free spot stays exactly where it was clicked
  const open = { x: 60, z: -20 }
  assert.deepEqual(freeSpot(open.x, open.z, obs), open)
  // inside the Gate column: pushed just outside it, on the same side
  const g = freeSpot(0.5, -1, obs)
  assert.ok(free(g))
  assert.ok(Math.abs(Math.hypot(g.x, g.z) - (config.world.gate.radius + config.player.gateClearance + clear)) < 0.01)
  assert.ok(g.z < 0, 'on the side that was clicked')
  // the Gate's dead center: pushed out too
  assert.ok(free(freeSpot(0, 0, obs)))
  // inside a machine (the Pulley's frame, the Switchboard, B's drum): pushed out
  for (const id of [SPINE_IDS.A, SPINE_IDS.switchboard, SPINE_IDS.B, SPINE_IDS.C]) {
    const c = at(id).center
    const p = freeSpot(c.x, c.z, obs)
    assert.ok(free(p), `pushed out of sector ${id}'s machine`)
    assert.ok(Math.hypot(p.x - c.x, p.z - c.z) < 4, 'to a spot nearby')
  }
  // past the wall: pulled inside
  const w = freeSpot(0, -(DISC.edge + 30), obs)
  assert.ok(free(w))
  assert.ok(Math.hypot(w.x, w.z) <= DISC.edge - config.world.wallInset - clear + 1e-9)
})

test('the lanterns and the plaque: on the sand, out of the beam\'s legs', () => {
  const legs = beamLegs()
  const beamY = legs[0].y
  const sb = switchboardLayout(at(SPINE_IDS.switchboard).center)
  const pa = pulleyLayout(at(SPINE_IDS.A).center)
  const tb = turntableLayout(at(SPINE_IDS.B).center)
  const tc = turntableLayout(at(SPINE_IDS.C).center)
  const all = [...sb.lanterns, ...pa.lanterns, ...tb.lanterns, ...tc.lanterns]
  assert.equal(all.length, 8)
  for (const l of all) {
    for (const f of l.foot) assert.ok(Math.abs(groundAt(f.x, f.z) - l.y) < 0.02, 'its foot on the sand (2 cm)')
    // a lantern is under a meter tall: well under the beam, and never right in its legs either
    const top = l.y + 0.9 * config.lantern.size
    assert.ok(top < beamY - 0.5 || legDistance(legs, l.x, l.z) > 0.6, 'out of the beam')
    assert.ok(legDistance(legs, l.x, l.z) > 0.6, `a lantern stands clear of the beam's legs (${legDistance(legs, l.x, l.z).toFixed(2)} m)`)
  }
  // the plaque: eye level, beside the frame, never in a leg
  const Q = config.pulley.plaque
  assert.ok(Math.abs(Q.y - 1.6) < 0.05)
  assert.ok(legDistance(legs, pa.plaque.x, pa.plaque.z) > Q.width / 2 + 0.2, 'the plaque is clear of the beam')
})
