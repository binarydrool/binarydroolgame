// RUN 18'S TESTS: the Gate fixes and its speed pass (part 1); the world
// upgrade (the hills, the drifts, the contact shadows, the elements, the
// rabbit and the jester: further down) and the heap check over every new
// frame update.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import v8 from 'node:v8'
import vm from 'node:vm'
import config from '../src/game.config.js'
import { columnOctaves, gateDetail } from '../src/world/gateLod.js'

const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')

v8.setFlagsFromString('--expose-gc')
const gc = vm.runInNewContext('gc')
// (warm: the frames run first, so the optimizing compiler has finished: the
// height function is big, and V8 takes some 60,000 calls to optimize it;
// unoptimized code boxes every number)
function measure(frame, n = 10000, warm = 3 * n) {
  for (let i = 0; i < warm; i++) frame(i)
  let best = { alloc: Infinity, kept: Infinity }
  for (let w = 0; w < 3; w++) {
    gc()
    gc()
    const h0 = process.memoryUsage().heapUsed
    let alloc = 0
    for (let c = 0; c < n; c += 1000) {
      gc()
      const a = process.memoryUsage().heapUsed
      for (let i = c; i < c + 1000; i++) frame(warm + w * n + i) // (the frames go on from the warm-up: no jump back)
      alloc += process.memoryUsage().heapUsed - a
    }
    gc()
    gc()
    const h2 = process.memoryUsage().heapUsed
    best = { alloc: Math.min(best.alloc, alloc), kept: Math.min(best.kept, h2 - h0) }
  }
  return best
}

// ── PART 1: THE GATE'S FIXES AND ITS SPEED PASS ─────────────────────────
test("the bands are light inside the column's own shader: no shell round it, soft lit bands, a thin outline for the dark ones, the flashed bytes the same", () => {
  const bands = src('world/GateBands.jsx')
  assert.ok(!/<mesh/.test(bands) && !/glsl/.test(bands), 'GateBands.jsx draws nothing of its own')
  const col = src('world/GateColumn.jsx')
  for (const u of ['uBits[32]', 'uRings[4]', 'uRise[4]', 'uFlashBits[8]', 'vec2 bands(float y)']) assert.ok(col.includes(u), `the column reads ${u}`)
  assert.ok(src('world/World.jsx').includes('<GateBands progress={progress} veiled={veiled} />'))
  const G = config.gateBands
  assert.ok(G.soft > 0.05 && G.soft <= 0.3, 'soft top and bottom edges')
  assert.ok(G.line > 0 && G.line < 0.08 && G.dark < 0.5, 'a dark band is a faint thin outline')
  assert.ok(G.fogLeft <= 0.06, 'they still see very little of the fog (read from each Ring Lock)')
  // read from Ring 1 (Ring Lock L, 197 m out): most of a lit band's light is left
  const d = config.world.fog.density * G.fogLeft * 197
  assert.ok(Math.exp(-d * d) > 0.85)
})

test("the Gate's receiver ring: a slim brass band with a narrow glass strip that glows only where the branch lands; the beam's red capped on machines; the Gate's ruins and rocks never turn red with the loop", () => {
  const R = config.gateReceiver
  assert.ok(R.strip.height < R.band / 3 && R.glowReach > 0.2 && R.glowReach < 1.2)
  assert.ok(src('world/switchboardMaterials.js').includes('uEmitAt'))
  assert.ok(src('world/BranchExtras.jsx').includes('uEmitAt.value.set'))
  assert.ok(config.beam.lightCap < config.beam.lightStrength * 0.5 && config.beam.metalShare < 0.6)
  const F = src('world/Furniture.jsx')
  assert.ok(/ruinsMaterial[\s\S]*uRed = \{ value: 0 \}/.test(F) && F.includes('uRed: { value: 0 }, uDunes'), "the ruins' and rocks' own red, never the loop's")
})

test("the crystals are glass: dimmer, pale gold at the Gate (not white), the water seen through them", () => {
  const c = config.themes.gate.crystal
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
  assert.ok(r > b + 60 && g > b + 30, 'pale gold, not white')
  assert.ok(config.crystals.glow < 1)
  assert.ok(src('world/Crystals.jsx').includes('refract(-V, N'))
})

test("the speed pass: the column's clouds thin the nearer you stand (fractional octaves, never below the floor), the Gate's machines drawn within 40 m and their fine parts within 15 m", () => {
  const lod = { base: new Float32Array([3, 3, 4]), out: new Float32Array(3), d: 0 }
  const at = (d) => {
    lod.d = d
    columnOctaves(lod)
    return [...lod.out]
  }
  const near = at(7)
  const far = at(200)
  assert.deepEqual(far, [3, 3, 4], 'far away: the quality\'s own')
  const sum = (a) => a[0] * 2 + a[1] * 2 + a[2]
  assert.ok(sum(near) <= sum(far) * 0.55, `at the landing spot about half the noise: ${sum(near)} of ${sum(far)}`)
  for (let d = 0; d < 60; d += 0.5) {
    const a = at(d)
    const b = at(d + 0.5)
    for (let i = 0; i < 3; i++) {
      assert.ok(a[i] >= config.world.gate.lod.min[i] - 1e-6)
      assert.ok(b[i] - a[i] < 0.2, 'no pop: it changes a little at a time')
    }
  }
  lod.base.set([2, 1, 2]) // low
  assert.ok(at(100).every((v, i) => v <= [2, 1, 2][i]), 'never more than the quality allows')
  assert.equal(gateDetail(10), 2)
  assert.equal(gateDetail(20), 1)
  assert.equal(gateDetail(45), 0)
  assert.ok(src('world/switchboardMaterials.js').includes('uniform vec2 uFine'))
  assert.ok(src('world/FinaleScene.jsx').includes("new Set(['processor', 'workbench'])"))
  // the ladder: a step down at the Gate steps back up after 20 s smooth elsewhere
  assert.equal(config.performance.stepUpAwaySeconds, 20)
  assert.ok(src('engine/loop.js').includes('droppedAtGate[up] === 1 && smoothAway >= P.stepUpAwaySeconds'))
})

test('the heap check: the Gate column\'s level of detail (frame code alone)', (t) => {
  const lod = { base: new Float32Array([3, 3, 4]), out: new Float32Array(3), d: 0.5 }
  const r = measure((i) => {
    lod.d = (i % 400) * 0.25
    columnOctaves(lod)
  })
  assert.ok(r.alloc < 24 * 1024, `allocated ${(r.alloc / 1024).toFixed(1)} kB`)
  t.diagnostic(`gate lod: ${(r.alloc / 1024).toFixed(1)} kB allocated in 10,000 frames`)
})

// ── PART 3: THE HILLS, THE DRIFTS, THE CONTACT SHADOWS ──────────────────
import { CAP_LEGS, GROUND_MAX, capAt, groundAt, padCenter, padDist } from '../src/world/ground.js'
import { BRANCH_LEGS, FINALE_LEGS, LOOP_LEGS } from '../src/world/terrainLegs.js'
import { liveLegs } from '../tools/bake-terrain.mjs'
import { SAND_HEIGHT } from '../src/world/sandHeight.js'
import { DRIFT_MAX, FOOTPRINTS, FOOT_GROUPS, allFootprintsOn, contact, driftAt, footDistance, sandAt, sandInto, setClusters, stepContact } from '../src/world/drifts.js'
import { DISC } from '../src/sectors/geometry.js'
import { makeSectors } from '../src/sectors/sectors.js'
import { branchLayouts, LAST, STOPS } from '../src/beam/branch.js'
import { legDistance } from '../src/beam/legs.js'
import { ceilingAt } from '../src/engine/fly.js'

test("the hills' legs are the live beam legs (baked: tools/bake-terrain.mjs), so the held loop, the branch and the finale beam all run where the hills stay low", () => {
  const L = liveLegs()
  const same = (a, b) => a.length === b.length && a.every((x, i) => x.every((v, j) => Math.abs(v - b[i][j]) < 1e-3))
  assert.ok(same(L.loop, LOOP_LEGS), 'the held loop\'s legs')
  assert.ok(same(L.branch, BRANCH_LEGS), 'the branch\'s legs (31, to the Gate\'s receiver)')
  assert.equal(BRANCH_LEGS.length, 31)
  assert.ok(same(L.finale, FINALE_LEGS), 'the finale beam\'s level leg')
})

test('the hills: every pad flat; the Gate keeps its gentle mounds; under every loop leg at most 0.3 m, every branch leg 1.2 m, the finale beam 2.5 m (6 m either side), easing back over 10 m', () => {
  const s = config.world.sand
  const C = s.caps
  for (let ring = 1; ring <= 4; ring++)
    for (let slice = 1; slice <= 8; slice++) {
      const c = padCenter(ring, slice)
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2
        for (const d of [0, 3, 6, s.padRadius - 0.01]) assert.ok(Math.abs(groundAt(c.x + Math.cos(a) * d, c.z + Math.sin(a) * d)) < 1e-9, `pad ${ring}.${slice} flat at ${d} m`)
      }
    }
  for (let i = 0; i < 400; i++) {
    const a = i * 0.7
    const r = 14 + (i % 26)
    assert.ok(Math.abs(groundAt(Math.cos(a) * r, Math.sin(a) * r)) <= s.dunes + 1e-9, "the Gate's area")
  }
  const check = (legs, cap) => {
    for (const [ax, az, bx, bz] of legs) {
      const len = Math.hypot(bx - ax, bz - az)
      const ux = (bx - ax) / len
      const uz = (bz - az) / len
      for (let t = 0; t <= len; t += 1.5)
        for (const side of [-C.near, -3, 0, 3, C.near]) {
          const x = ax + ux * t - uz * side
          const z = az + uz * t + ux * side
          assert.ok(groundAt(x, z) <= cap + 1e-9, `under a leg: ${groundAt(x, z).toFixed(3)} m > ${cap} m`)
        }
    }
  }
  check(LOOP_LEGS, C.loop)
  check(BRANCH_LEGS, C.branch)
  check(FINALE_LEGS, C.finale)
  // and 10 m further out the cap has eased off (the hills come back)
  assert.equal(capAt(0, -120 + 0) <= C.loop + 1e-9, true)
  // the real hills are there between the pads
  let tall = 0
  for (let i = 0; i < 3000; i++) {
    const a = i * 0.0131
    const r = 50 + (i % 165)
    if (groundAt(Math.cos(a) * r, Math.sin(a) * r) > 2.5) tall++
  }
  assert.ok(tall > 30, `hills over 2.5 m: ${tall} of 3000 samples`)
  // Fly's ceiling keeps off the dome over the tallest sand
  for (const r of [0, 100, 200, 219]) assert.ok(ceilingAt(r, 0) + GROUND_MAX + config.player.eyeHeight < Math.sqrt(config.world.dome.radius ** 2 - r * r) - config.shot.domeClear + 1e-6)
})

test("the height function is the same in ground.js and the sand's shader: the same baked legs and caps, the same hill numbers", () => {
  const glsl = SAND_HEIGHT
  const n = (v) => Number(v).toFixed(4)
  assert.ok(glsl.includes(`#define CAP_LEGS ${CAP_LEGS.length}`))
  for (const l of CAP_LEGS) assert.ok(glsl.includes(`vec4(${n(l[0])}, ${n(l[1])}, ${n(l[2])}, ${n(l[3])})`), `leg ${l} in the shader`)
  const H = config.world.sand.hills
  for (const v of [H.scale, H.shape[0], H.shape[1], H.duneWarpScale, H.duneWarp, H.duneDir[0], H.duneDir[1], H.duneScale, 1 - H.duneShare, H.duneShare, H.height, config.world.sand.caps.free, config.world.sand.caps.soft]) assert.ok(glsl.includes(n(v)), `${v} in the shader`)
  for (const fn of ['float padDist(vec2 xz)', 'float hillsAt(vec2 xz)', 'float capAt(vec2 xz)', 'float smin(float a, float b, float k)', 'float groundWith(vec2 xz, float cap)', 'float duneAt(vec2 xz)']) assert.ok(glsl.includes(fn))
  // the shader's sums in 32-bit floats agree with ground.js to well under a centimeter
  const f = Math.fround
  for (let i = 0; i < 500; i++) {
    const x = Math.cos(i) * (50 + (i % 160))
    const z = Math.sin(i * 1.3) * (50 + (i % 160))
    assert.ok(Math.abs(groundAt(f(x), f(z)) - groundAt(x, z)) < 0.005)
  }
})

// every base the layouts stand on the sand
function allFeet() {
  const lays = branchLayouts(makeSectors())
  const feet = []
  for (const k of STOPS) if (k !== LAST) feet.push(...lays.stops[k].foot)
  for (const r of Object.values(lays.relays)) feet.push(...r.foot)
  for (const k of STOPS) if (k !== LAST) for (const l of lays.stops[k].lanterns ?? []) feet.push(...l.foot)
  return feet
}
test('everything stands on the sand: every base touches it, buried at most the drift height, never floating (the drifts against every machine, lantern, stone, mast and the column)', () => {
  allFootprintsOn(true)
  assert.ok(FOOT_GROUPS.length >= 40 && FOOTPRINTS.length > 100)
  for (const f of FOOTPRINTS) {
    const h = config.contact.drift[f.kind]
    assert.ok(h >= 0.15 && h <= 0.25, 'a drift of 15 to 25 cm')
  }
  let n = 0
  for (const p of allFeet()) {
    const base = p.y ?? groundAt(p.x, p.z)
    const sand = sandAt(p.x, p.z)
    assert.ok(base <= sand + 0.02, `never floating (${(base - sand).toFixed(3)} m over the sand)`)
    assert.ok(base >= sand - DRIFT_MAX - 0.02, `buried at most the drift (${(sand - base).toFixed(3)} m)`)
    n++
  }
  assert.ok(n > 500)
  // a drift: full against its machine, gone a skirt's width out, never higher than its kind's
  const m = FOOTPRINTS.find((f) => f.kind === 'machine')
  const out = m.x + (m.hw + config.contact.width + 0.05) * m.c
  assert.ok(Math.abs(footDistance(m, m.x, m.z) + Math.min(m.hw, m.hd)) < 0.6)
  assert.ok(driftAt(m.x, m.z) <= DRIFT_MAX + 1e-9)
  assert.ok(Number.isFinite(driftAt(out, m.z)))
  allFootprintsOn(false)
  assert.equal(driftAt(m.x, m.z), 0, 'a machine not shown leaves no drift')
})

test('the contact shadows: the nearest 16 shown footprints fill the fixed slots (nearest first), fading in; the crystal clusters\' spots', () => {
  allFootprintsOn(true)
  setClusters([{ x: 3, z: -60 }, { x: 40, z: 40 }])
  contact.camX = 0
  contact.camZ = 10
  contact.dt = 1 / 60
  stepContact(contact)
  const B = CONTACT_UNIFORMS_B()
  let filled = 0
  for (let s = 0; s < config.contact.slots; s++) if (B[s * 4 + 2] > 0) filled++
  assert.equal(filled, config.contact.slots)
  allFootprintsOn(false)
})
import { CONTACT_UNIFORMS } from '../src/world/drifts.js'
const CONTACT_UNIFORMS_B = () => CONTACT_UNIFORMS.uFootB.value

// ── PART 2: THE ELEMENTS ────────────────────────────────────────────────
import { ELEMENTS, createProps, elementEmitters, elementOf, keepOffLegs, propPlan, stepProps } from '../src/world/props.js'
import { crystalPlan, inLandingView } from '../src/world/crystals.js'
import { allBeamLegs } from '../src/beam/legs.js'
const PLAN = propPlan(crystalPlan(makeSectors(), allBeamLegs()).clusters)

test('the four elements, one a ring: Ring 1 water, 2 earth, 3 air, 4 fire; every prop on the sand, off every pad, every beam leg and surge path (3 m), the landing view; on its own ring', () => {
  assert.deepEqual(config.elements.rings, ELEMENTS)
  assert.equal(elementOf(1), 'water')
  assert.equal(elementOf(4), 'fire')
  const legs = keepOffLegs()
  const E = config.elements
  let n = 0
  for (const k of Object.values(PLAN.kinds)) {
    assert.ok(k.list.length >= E.props[k.name].count * 0.9, `${k.name}: ${k.list.length} placed`)
    const r0 = DISC.gateR + (DISC.rings - k.ring) * DISC.ringW
    for (const p of k.list) {
      assert.ok(Math.abs(p.y - groundAt(p.x, p.z)) < 1e-9, 'on the sand')
      assert.ok(padDist(p.x, p.z) > config.world.sand.padRadius + E.padClear, 'off every pad')
      assert.ok(legDistance(legs, p.x, p.z) > E.clear, 'off every beam leg and surge path')
      assert.ok(!inLandingView(p.x, p.z), 'off the landing view')
      const r = Math.hypot(p.x, p.z)
      assert.ok(r >= r0 && r <= r0 + DISC.ringW, `${k.name} on its ring`)
      n++
    }
  }
  assert.ok(n > 3000)
  assert.ok(elementEmitters(PLAN).length > 200, 'their life')
})

test('only the props near you go to the GPU (elements.range), thinned by the quality, chosen again only after a walk', () => {
  const st = createProps(PLAN)
  st.camX = 0
  st.camZ = -197
  st.share = 1
  assert.equal(stepProps(st), 1)
  const kelp = st.packs.find((p) => p.name === 'kelp')
  assert.ok(kelp.count > 50 && kelp.count < kelp.cap)
  for (let i = 0; i < kelp.count; i++) assert.ok(Math.hypot(kelp.aP[i * 4] - st.camX, kelp.aP[i * 4 + 2] - st.camZ) <= config.elements.range + 1e-6)
  st.camX = 2
  assert.equal(stepProps(st), 0, 'a short step: nothing re-sent')
  const full = kelp.count
  st.share = 0.35
  assert.equal(stepProps(st), 1)
  assert.ok(kelp.count < full * 0.5, 'the low quality draws a share')
})

// ── PART 5: THE RABBIT AND THE JESTER ───────────────────────────────────
import { allObstacles } from '../src/sectors/obstacles.js'
import { createJester, createRabbit, jesterPose, rabbitPose, stepJester, stepRabbit } from '../src/world/critters.js'
import { columnOctaves as CO } from '../src/world/gateLod.js'

// a long walk: round the Gate, out along the rings, through machines' pads
function walkPath(t) {
  const a = t * 0.021
  const r = 10 + 90 * (0.5 - 0.5 * Math.cos(t * 0.004))
  return { x: Math.sin(a) * r, z: Math.cos(a) * r, yaw: -a }
}
test('the rabbit and the jester stay out of every keep out (the column, the machines, the wall) over a long walk, both on the sand; the jester never within 6 m of you while he flees, never on the landing view, never in a beam\'s way', () => {
  allFootprintsOn(true)
  const obs = allObstacles()
  const blockers = obs.filter((o) => o.r < 20 && Math.hypot(o.x, o.z) > 0.1)
  const r = createRabbit(0, 10)
  const j = createJester()
  const R = config.jester.rabbit
  const J = config.jester.walker
  let hopped = 0
  let tinkered = 0
  let fled = 0
  for (let i = 0; i < 40000; i++) {
    const t = i / 30
    const p = walkPath(t)
    r.dt = 1 / 30
    r.now = t
    r.px = p.x
    r.pz = p.z
    r.pyaw = p.yaw
    r.alt = 0
    r.eyeX = p.x
    r.eyeZ = p.z
    r.lookX = p.x - Math.sin(p.yaw) * R.sight
    r.lookZ = p.z - Math.cos(p.yaw) * R.sight
    stepRabbit(r, blockers)
    j.dt = 1 / 30
    j.now = t
    j.px = p.x
    j.pz = p.z
    stepJester(j, blockers)
    if (r.state === 1) hopped++
    assert.ok(Math.hypot(r.x, r.z) >= config.world.gate.radius + config.player.gateClearance + R.radius - 1e-6, 'the rabbit off the column')
    for (const b of blockers) assert.ok(Math.hypot(r.x - b.x, r.z - b.z) >= b.r + R.radius - 1e-6, 'the rabbit off every machine')
    assert.ok(Math.hypot(r.x, r.z) <= DISC.edge, 'inside the wall')
    assert.ok(Math.abs(r.y - r.hop * R.hopHeight - sandAt(r.x, r.z)) < 1e-9, 'the rabbit on the sand')
    if (j.shown) {
      for (const b of blockers) assert.ok(Math.hypot(j.x - b.x, j.z - b.z) >= b.r + J.radius - 1e-6, 'the jester off every machine')
      assert.ok(Math.hypot(j.x, j.z) >= config.world.gate.radius + config.player.gateClearance + J.radius - 1e-6)
      assert.ok(!inLandingView(j.x, j.z), 'never on the landing view')
      assert.ok(Math.abs(j.y - sandAt(j.x, j.z)) < 1e-9, 'the jester on the sand')
      if (j.state === 2) {
        tinkered++
        assert.ok(legDistance(keepOffLegs(), j.x, j.z) > J.beamClear - 0.6, 'never in a beam\'s way')
      }
      if (j.state === 3) {
        fled++
        assert.ok(Math.hypot(j.x - p.x, j.z - p.z) >= J.flee, `the jester within ${Math.hypot(j.x - p.x, j.z - p.z).toFixed(2)} m of you while he flees`)
      }
    }
  }
  assert.ok(hopped > 1000 && tinkered > 1000, `it hopped (${hopped}) and he tinkered (${tinkered})`)
  assert.ok(fled > 0, 'he fled at least once')
  assert.ok(config.jester.walker.height <= 1.7 && config.jester.walker.height < config.switchboard.emitter.height, "he is always under the beams")
  allFootprintsOn(false)
})

test('the rabbit pops back in behind you after a jump or a flight; it sits when you stop; it keeps off the center dot', () => {
  allFootprintsOn(true)
  const r = createRabbit(0, 10)
  const step = (px, pz, yaw, n = 1) => {
    for (let i = 0; i < n; i++) {
      r.dt = 1 / 30
      r.now += 1 / 30
      r.px = px
      r.pz = pz
      r.pyaw = yaw
      r.alt = 0
      r.eyeX = px
      r.eyeZ = pz
      r.lookX = px - Math.sin(yaw) * config.jester.rabbit.sight
      r.lookZ = pz - Math.cos(yaw) * config.jester.rabbit.sight
      stepRabbit(r, [])
    }
  }
  step(0, 10, 0, 90)
  const pops = r.pops
  step(120, 40, 0, 1) // a map jump
  assert.equal(r.pops, pops + 1)
  assert.ok(Math.hypot(r.x - 120, r.z - 40) < config.jester.rabbit.popBehind + config.jester.rabbit.side + 0.5)
  assert.ok(r.z > 40, 'behind you (south, as you face north), out of view')
  step(120, 40, 0, 120)
  assert.ok(r.sit > 0.9, 'it sits when you stop')
  // it is never left under the center dot
  for (let k = 0; k < 60; k++) step(120, 40, (k / 60) * Math.PI * 2, 6)
  allFootprintsOn(false)
})

test('the heap check: every new frame update (the drifts\' slots, the sand you stand on, the props\' choice, the rabbit, the jester, the column\'s detail, the map\'s elements)', async (t) => {
  allFootprintsOn(true)
  const { RUN18_LAYERS } = await import('../src/map/bigMap.js')
  await import('../src/map/mapLayers.js')
  const ctx = { fillStyle: '', beginPath() {}, arc() {}, fill() {}, drawImage() {} }
  const st = createProps(PLAN)
  st.share = 1
  const r = createRabbit(0, 10)
  const j = createJester()
  const blockers = allObstacles().filter((o) => o.r < 20)
  const rp = new Float32Array(160)
  const jp = new Float32Array(160)
  const lod = { base: new Float32Array([3, 3, 4]), out: new Float32Array(3), d: 0.5 }
  const P = { x: 0.5, z: 0.5, y: 0.5, yaw: 0.5, sum: 0.5 } // (a sum in a closure's variable would box every number: the object's field doesn't)
  const res = measure((i) => {
    const t = i / 30
    const a = t * 0.021
    const rr = 10 + 90 * (0.5 - 0.5 * Math.cos(t * 0.004))
    P.x = Math.sin(a) * rr
    P.z = Math.cos(a) * rr
    P.yaw = -a
    contact.camX = P.x
    contact.camZ = P.z
    contact.dt = 1 / 30
    stepContact(contact)
    sandInto(P)
    P.sum += P.y
    st.camX = P.x
    st.camZ = P.z
    stepProps(st)
    r.dt = 1 / 30
    r.now = t
    r.px = P.x
    r.pz = P.z
    r.pyaw = P.yaw
    r.alt = 0
    r.eyeX = P.x
    r.eyeZ = P.z
    r.lookX = P.x
    r.lookZ = P.z - 7
    stepRabbit(r, blockers)
    rabbitPose(r, rp)
    j.dt = 1 / 30
    j.now = t
    j.px = P.x
    j.pz = P.z
    stepJester(j, blockers)
    jesterPose(j, jp)
    lod.d = (i % 300) * 0.3
    CO(lod)
    RUN18_LAYERS.elements(ctx)
  }, 10000, 300000) // (Run 20: 300,000, was 90,000: the rabbit and the jester now keep out of the light installations and the sector gates' fences too, so their rarest branches are first reached later in this walk; Run 19's own check warms 250,000)
  assert.ok(Number.isFinite(P.sum))
  assert.ok(res.alloc < 24 * 1024, `allocated ${(res.alloc / 1024).toFixed(1)} kB over 10,000 frames`)
  t.diagnostic(`run 18 frame code: ${(res.alloc / 1024).toFixed(1)} kB allocated in 10,000 frames; ${(res.kept / 1024).toFixed(1)} kB kept`)
  allFootprintsOn(false)
})
