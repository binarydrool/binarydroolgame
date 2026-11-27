// RUN 9: the laser reaches the Pulley after it fires, exact map jumps,
// the lanterns and the plaque (on the sand, out of the beam's legs); the
// crystals, the Gate's furniture and the scatter (on the sand, out of the
// beam's legs and the landing spot's view north); the act themes; the
// environment's prefilter; the turntables' new pieces clear of their arrows.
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
import { groundAt, padCenter } from '../src/world/ground.js'
import { LIGHT_UNIFORMS, writeBeam } from '../src/world/lights.js'

const sectors = makeSectors()
const at = (id) => sectors.find((s) => s.id === id)

import { beamLegs, legDistance } from '../src/beam/legs.js'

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
  // "fire the laser" (the dev panel) on a fresh game: A's cube at notch 0, under the beam: it reaches the backstop too
  const fresh = createMachine()
  fresh.dt = 1 / 60
  fresh.devFire = true
  syncMachine(fresh, freshProgress())
  stepMachine(fresh)
  assert.equal(fresh.on, true)
  assert.equal(fresh.end, 'A backstop')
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

import { crystalPlan, inLandingView, actColor } from '../src/world/crystals.js'
import { furniturePlan } from '../src/world/furniture.js'
import { actOf, PLAN } from '../src/sectors/sectors.js'
import { prefilterEnv } from '../src/world/envPrefilter.js'
import { faceAngle, ARROW_TURNS, makeSpine } from '../src/beam/spine.js'
import { turntableBack, turntableSteam } from '../src/world/act1Parts.js'

test('the acts: five themes and a Gate, each with its own crystal color, every lesson in an act', () => {
  const T = config.themes
  const colors = new Set(['act1', 'act2', 'act3', 'act4', 'act5', 'gate'].map((k) => T[k].crystal))
  assert.equal(colors.size, 6)
  assert.match(T.act1.theme, /power station/)
  assert.match(T.act5.theme, /organ/)
  const acts = PLAN.map(([, lesson]) => actOf(lesson))
  assert.deepEqual([1, 2, 3, 4, 5].map((a) => acts.filter((x) => x === a).length), [4, 4, 8, 8, 8])
  assert.equal(actOf(33), 0)
})

test('the crystals: clusters round every pad in its act\'s color, on the sand, out of the beam and the landing view', () => {
  const legs = beamLegs()
  const C = config.crystals
  const { crystals, clusters } = crystalPlan(sectors, legs)
  assert.ok(crystals.length > 300, `${crystals.length} crystals`)
  for (const c of crystals) {
    assert.ok(Math.abs(c.y + C.sink - groundAt(c.x, c.z)) < 0.02, 'its foot on the sand (2 cm), sunk a little')
    assert.ok(legDistance(legs, c.x, c.z) >= C.beamClear + c.r - 1e-9, 'never in the beam\'s legs')
    assert.ok(!inLandingView(c.x, c.z), 'never in the landing spot\'s view north')
    assert.ok(c.h <= C.height[1] + 1e-9 && c.r <= C.radius[1] + 1e-9)
  }
  // every sector (ring 1..4) has clusters, in its own act's color
  for (const s of sectors.filter((x) => x.ring > 0)) {
    const pc = padCenter(s.ring, s.slice) // (Run 14: The Broken Program's pad stands off its sector's middle, its crystals with it)
    const near = clusters.filter((c) => Math.hypot(c.x - pc.x, c.z - pc.z) <= C.ring[1] + 0.01)
    assert.ok(near.length >= 1, `sector ${s.id} has crystals`)
    for (const c of near) if (c.act) assert.deepEqual(c.color, actColor(actOf(s.level)))
  }
  assert.ok(clusters.filter((c) => c.act === 0).length >= 3, 'the Gate has its own pale clusters')
})

test("the Gate's furniture and the scatter: on the sand, out of the beam's legs and the landing view", () => {
  const legs = beamLegs()
  const F = config.furniture
  const plan = furniturePlan(legs)
  const P = config.player
  assert.ok(plan.rocks.length >= F.rocks.gate * 0.8 && plan.grass.length > 1000)
  for (const k of plan.rocks) {
    assert.ok(Math.abs(k.y - groundAt(k.x, k.z)) < 1e-9, 'a rock stands on the sand')
    // its foot is sunk below the sand all round it (the sand there is never lower than its sunk foot)
    const sink = Math.max(k.sy * 0.35, 0.05)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      assert.ok(groundAt(k.x + Math.cos(a) * k.sx, k.z + Math.sin(a) * k.sx) > k.y - sink - 0.45 * k.sy, 'no edge floats')
    }
    assert.ok(legDistance(legs, k.x, k.z) > F.beamClear + k.size - 1e-9, 'not in the beam')
    assert.ok(!inLandingView(k.x, k.z))
  }
  for (const g of plan.grass) {
    assert.ok(Math.abs(g.y - groundAt(g.x, g.z)) < 1e-9)
    assert.ok(legDistance(legs, g.x, g.z) > F.beamClear - 1e-9 && !inLandingView(g.x, g.z))
  }
  const R = plan.ruins
  const pieces = [...R.columns.map((p) => [p, 1.0]), ...R.fallen.map((p) => [p, p.len / 2 + 0.5]), ...R.pipes.map((p) => [p, p.rad + 0.2]), ...R.gears.map((p) => [p, p.rad]), [R.valve, R.valve.rad]]
  for (const [p, size] of pieces) {
    assert.ok(Math.abs(p.y - groundAt(p.x, p.z)) < 1e-9, 'on the sand')
    assert.ok(legDistance(legs, p.x, p.z) > F.beamClear + size, `a sunken piece at (${p.x.toFixed(1)}, ${p.z.toFixed(1)}) is out of the beam`)
    assert.ok(!inLandingView(p.x, p.z), 'out of the landing view')
  }
  // the landing spot itself, and the view north from it to the Gate, stay clear
  for (const b of plan.blockers) assert.ok(Math.hypot(b.x, b.z - P.startDistance) > F.landingClear + b.r - 1e-9)
  // the travelling scatter stays under the beam (it can never block it)
  const beamY = legs[0].y
  assert.ok(F.grass.height[1] + F.grass.sway < beamY - 0.5)
  assert.ok(F.rocks.scatterSize[1] < beamY - 0.5)
})

test("the turntables' new pieces (organ pipes, steam valve, gauge) keep clear of their carved arrows and dials", () => {
  const sp = makeSpine()
  for (const key of ['B', 'C']) {
    const c = sp.cubes[key]
    const tl = turntableLayout({ x: c.x, z: c.z }, c.angle0, faceAngle(c, ARROW_TURNS[key]))
    const wrap = (a) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)))
    const back = turntableBack(tl)
    assert.ok(wrap(back - tl.arrow.angle) > 1.5 && wrap(back + 1.0 - tl.arrow.angle) > 0.6, `${key}: the pipes and valve are away from the arrow`)
    assert.ok(wrap(back) > 1.0, `${key}: the pipes are behind, not in front`)
    const st = turntableSteam(tl)
    const ground = groundAt(...Object.values(tl.toWorld(st[0], st[2])))
    assert.ok(Math.abs(ground - tl.center.y) < 0.02, 'its steam valve stands on the flat pad')
  }
})

test("the environment's prefilter: sized down, row 0 looks down, tinted toward the sea, stored as sqrt", () => {
  const w = 16
  const h = 8
  const src = new Float32Array(w * h * 4)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) src.set(y < h / 2 ? [2, 2, 2, 1] : [0.1, 0.05, 0.02, 1], (y * w + x) * 4) // bright sky on top
  const out = prefilterEnv(src, w, h, 8, 4, '#2e8a96', 0.6, 6)
  assert.equal(out.width, 8)
  assert.equal(out.height, 4)
  assert.equal(out.data.length, 8 * 4 * 4)
  const px = (i, j) => [...out.data.slice((j * 8 + i) * 4, (j * 8 + i) * 4 + 3)]
  assert.ok(px(0, 3)[1] > px(0, 0)[1], 'the top row (looking up) is the bright sky')
  const top = px(3, 3)
  assert.ok(top[2] > top[0], 'tinted toward the sea (more blue than red)')
  assert.ok(top.every((v) => v > 0 && v < 255), 'stored in range (sqrt of value / max)')
})
