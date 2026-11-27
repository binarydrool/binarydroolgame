// RUN 21's TESTS: the speed fixes (the warm up compiles and uploads
// everything mounted, hidden or not; the late guard; the sand's cost by
// quality; the Gate's cut; an unknown GPU's start), the 7 gates and their
// wedge fences, the 47 step walkthrough and the saves, the light
// installations rebuilt, and the heap check over the changed frame code.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fakeGL } from './helpers/fakeGL.js'

globalThis.self ??= globalThis
const THREE = await import('three')
const { warmScene, late, landGuard, stepGuard, texturesOf } = await import('../src/engine/warmup.js')
const config = (await import('../src/game.config.js')).default
const ROOT = path.resolve(import.meta.dirname, '..')

// a real three.js renderer on the stand-in context (the shader check's)
function renderer() {
  const { gl } = fakeGL({ uniforms: true })
  const canvas = { width: 1, height: 1, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => gl }
  return new THREE.WebGLRenderer({ canvas, context: gl })
}
const VS = (k) => `varying float v; void main() { v = ${k}.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`
const FS = 'varying float v; void main() { gl_FragColor = vec4(v); }'
const tex = () => {
  const t = new THREE.DataTexture(new Uint8Array(16), 2, 2)
  t.needsUpdate = true
  return t
}

// a scene like the game's: things hidden at the start (a far machine, a
// shut fence's group, a prop kind drawn both sided, a dwarf jester's
// skinned mesh, a hologram behind the camera), helpers that are never
// drawn, and textures in uniforms
function gameLikeScene() {
  const scene = new THREE.Scene()
  const geo = new THREE.BoxGeometry(1, 1, 1)
  const mat = (k, extra = {}) => new THREE.ShaderMaterial({ vertexShader: VS(k), fragmentShader: FS, ...extra })
  const seen = new THREE.Mesh(geo, mat(1, { uniforms: { uT: { value: tex() } } }))
  scene.add(seen)
  const far = new THREE.Mesh(geo, mat(2))
  far.visible = false
  scene.add(far)
  const fence = new THREE.Group()
  fence.visible = false
  const strand = new THREE.Mesh(geo, mat(3, { uniforms: { uA: { value: [tex(), tex()] } } }))
  fence.add(strand)
  const aim = new THREE.Mesh(geo) // an aim box: three's default material, hidden, never drawn
  aim.visible = false
  fence.add(aim)
  scene.add(fence)
  const shell = new THREE.Mesh(geo, mat(1, { side: THREE.DoubleSide }))
  shell.visible = false
  scene.add(shell)
  const bones = [new THREE.Bone(), new THREE.Bone()]
  bones[0].add(bones[1])
  const sg = new THREE.BoxGeometry(1, 1, 1)
  const n = sg.attributes.position.count
  sg.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(n * 4), 4))
  sg.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Float32Array(n * 4).fill(0.25), 4))
  const dwarf = new THREE.SkinnedMesh(sg, new THREE.ShaderMaterial({ vertexShader: '#include <skinning_pars_vertex>\nvoid main() { vec3 transformed = position;\n#include <skinbase_vertex>\n#include <skinning_vertex>\ngl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0); }', fragmentShader: FS }))
  dwarf.add(bones[0])
  dwarf.bind(new THREE.Skeleton(bones))
  dwarf.visible = false
  scene.add(dwarf)
  const behind = new THREE.Mesh(geo, mat(4))
  behind.position.set(0, 0, 50) // behind the camera: frustum culled at a first draw
  scene.add(behind)
  return { scene, far, fence, aim, shell, dwarf, behind }
}

test('the warm up compiles every program and uploads every texture of everything mounted, hidden or not', async () => {
  const gl = renderer()
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100)
  camera.position.set(0, 0, 5)
  camera.updateMatrixWorld()
  const s = gameLikeScene()
  const names = []
  const w = warmScene(gl, s.scene, camera, (m) => {
    names.push(m.name)
    return `program ${names.length}`
  })
  await w.promise
  w.draw()
  w.restore()
  // put back as it was
  assert.equal(s.far.visible, false)
  assert.equal(s.fence.visible, false)
  assert.equal(s.aim.visible, false, 'the aim box was never shown')
  assert.equal(s.dwarf.visible, false)
  assert.equal(s.behind.frustumCulled, true)
  const programs = gl.info.programs.length
  const textures = gl.info.memory.textures
  assert.ok(s.dwarf.skeleton.boneTexture, 'the dwarf\'s bone texture made under the black')
  assert.equal(w.textures, 4, 'the uniforms\' 3 textures and the bone texture')
  assert.ok(programs >= 5, `${programs} programs: the 4 kinds, the both sided one, the skinned one`)
  // now play: everything shows, the camera turns round: nothing new is built or uploaded
  for (const o of [s.far, s.fence, s.shell, s.dwarf]) o.visible = true
  camera.position.set(0, 0, 60)
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld()
  gl.render(s.scene, camera)
  camera.position.set(0, 0, 5)
  camera.lookAt(0, 0, 50)
  camera.updateMatrixWorld()
  gl.render(s.scene, camera)
  assert.equal(gl.info.programs.length, programs, 'no program built late')
  assert.equal(gl.info.memory.textures, textures, 'no texture uploaded late')
  // every material got its program's name (the late guard names a late one)
  for (const o of [s.far, s.shell, s.dwarf]) assert.match(o.material.name, /^program \d/)
})

test('without the warm up pass, the same scene uploads late (what Run 20 did): three compiles hidden things, but uploads only at a draw', () => {
  const gl = renderer()
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100)
  camera.position.set(0, 0, 5)
  camera.updateMatrixWorld()
  const s = gameLikeScene()
  gl.compile(s.scene, camera) // three's own compile (Run 20's warm up)
  const compiled = gl.info.programs.length
  gl.render(s.scene, camera)
  const textures = gl.info.memory.textures
  for (const o of [s.far, s.fence, s.shell, s.dwarf]) o.visible = true
  gl.render(s.scene, camera)
  assert.ok(gl.info.memory.textures > textures, 'late textures (the bone texture, the hidden uniforms\')')
  assert.ok(compiled >= 4, 'its compile did build the hidden things\' programs')
})

test('the late guard: counts programs and new textures from landing on, not a resize', () => {
  const L = { ...late, names: [] }
  stepGuard(L, 3, 40, [])
  assert.equal(L.compiles, 0, 'before landing nothing counts')
  landGuard(L, 40)
  stepGuard(L, 0, 40, [])
  stepGuard(L, 0, 36, []) // a render target dropped (a resize)...
  stepGuard(L, 0, 40, []) // ...and made again: not an upload
  assert.equal(L.uploads, 0)
  stepGuard(L, 1, 41, [{ name: 'element props (both sides)' }])
  assert.equal(L.compiles, 1)
  assert.equal(L.uploads, 1)
  assert.deepEqual(L.names, ['element props (both sides)'])
  assert.equal(texturesOf({ uniforms: { a: { value: null }, b: { value: { isTexture: true } } } }).size, 1)
})

test('every runtime texture is made under the black: the world mounts warmScene, the hills and the note load before it', () => {
  const world = fs.readFileSync(path.join(ROOT, 'src/world/World.jsx'), 'utf8')
  assert.match(world, /warmScene\(gl, scene, camera, shaderName\)/)
  assert.match(world, /hillsPicture\(\)/, 'the big map\'s hills picture under the black')
  assert.match(world, /use\(loadNote\(\)\)/, 'the note drawn before the warm up')
  const digits = fs.readFileSync(path.join(ROOT, 'src/world/digits.js'), 'utf8')
  assert.doesNotMatch(digits, /\.then\(draw\)/, 'the digits never redraw (re-upload) after a late font')
  assert.match(world, /use\(loadDigitFont\(\)\)/, 'their font loaded under the black')
  const fd = fs.readFileSync(path.join(ROOT, 'src/engine/FrameDriver.jsx'), 'utf8')
  assert.match(fd, /stepGuard\(late/)
  const perf = fs.readFileSync(path.join(ROOT, 'src/engine/PerfMeter.jsx'), 'utf8')
  assert.match(perf, /late compiles: \$\{late\.compiles\}/)
  assert.match(perf, /late uploads: \$\{late\.uploads\}/)
})

test('the sand\'s cost by quality: no pool loop, the contact loops bounded, the detail a uniform branch', async () => {
  const { SAND_HEIGHT, CONTACT } = await import('../src/world/sandHeight.js')
  const sand = fs.readFileSync(path.join(ROOT, 'src/world/Sand.jsx'), 'utf8')
  assert.doesNotMatch(sand, /uPool/, 'the installations\' pools are gone from the sand')
  assert.match(CONTACT, /float\(i\) >= uContactN\.x\) break/)
  assert.match(CONTACT, /float\(j\) >= uContactN\.y\) break/)
  assert.match(sand, /rk > 0\.0 && uSandDetail > 0\.5/, 'the ripples by the detail branch')
  assert.equal((sand.match(/uSandDetail > 0\.5/g) || []).length, 3, 'the ripples, the pebbles, the ember cracks')
  // the hills stay in the vertex shader only
  const frag = sand.slice(sand.indexOf('const FRAG'))
  assert.doesNotMatch(frag.slice(0, frag.indexOf('export function sectorLooks')), /groundWith|\$\{SAND_HEIGHT\}/)
  void SAND_HEIGHT
  const Q = config.qualityLevels
  assert.deepEqual([Q.high.footSlots, Q.medium.footSlots, Q.low.footSlots], [16, 8, 4])
  assert.deepEqual([Q.high.sandDetail, Q.medium.sandDetail, Q.low.sandDetail], [1, 0, 0])
  for (const q of Object.values(Q)) assert.ok(q.spotSlots <= config.contact.spots && q.footSlots <= config.contact.slots)
})

test('the Gate: high clouds at medium\'s cost, fewer binary columns, the fine parts their own near draw; an unknown GPU starts at 1x high', async () => {
  const O = config.world.gate.octaves
  const cost = (o) => 2 * Math.ceil(o[0]) + 2 * Math.ceil(o[1]) + Math.ceil(o[2])
  assert.equal(cost(O.high), cost(O.medium), 'high costs what medium does')
  assert.ok(cost(O.high) < cost([3, 3, 4]))
  assert.ok(config.qualityLevels.high.binary < 1)
  const { splitByPart, FINE_PARTS } = await import('../src/world/splitGeo.js')
  const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed()
  const n = g.attributes.position.count
  g.setIndex([...Array(n).keys()])
  g.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(n).map((_, i) => (i < 6 ? 3 : 7)), 1))
  const [fine, body] = splitByPart(g, (p) => FINE_PARTS.has(p))
  assert.equal(fine.index.count + body.index.count, n)
  assert.equal(fine.attributes.position.count, 6)
  assert.equal(body.attributes.position.count, n - 6)
  const { buildLadder, startStepFor } = await import('../src/engine/ladder.js')
  const P = config.performance
  const lad = buildLadder(P, 2)
  const s = lad[startStepFor(lad, 'unknown', P)]
  assert.equal(s.scale, 1)
  assert.equal(s.level, 'high')
})

// ── PART B: THE 7 GATES AND THEIR WEDGE FENCES ──────────────────────────
const t21 = { fences: {}, crossings: [] }
const shut = async () => {
  const { freshProgress, unlockAll } = await import('../src/progress/progress.js')
  return unlockAll(freshProgress())
}

test('7 gates; each fence runs round its whole sector (its wedge\'s outline, no fence on the wall), posts 1.6 m and strands up to 1.5 m, about every 4 m, no post within 1 m of any beam leg; one draw under 45,000 vertices', async () => {
  const { FENCED, fenceAt, wedgeOf, fenceLegs } = await import('../src/levels/gates/fences.js')
  const { buildFence } = await import('../src/world/fenceParts.js')
  const { legDistance } = await import('../src/beam/legs.js')
  const { groundAt } = await import('../src/world/ground.js')
  const { DISC } = await import('../src/sectors/geometry.js')
  const { PUZZLES } = await import('../src/levels/gates/index.js')
  const { lays, rods } = await (async () => {
    const { branchLayouts } = await import('../src/beam/branch.js')
    const l = branchLayouts()
    const r = l.stops.Y.rodPath
    return { lays: l, rods: r.slice(1).map((p, i) => ({ ax: r[i].x, az: r[i].z, bx: p.x, bz: p.z })) }
  })()
  const F = config.fences
  assert.deepEqual(FENCED, ['H', 'W', 'A', 'G', 'N', 'J', 'Lp'])
  assert.equal(Object.keys(PUZZLES).length, 7)
  const legs = fenceLegs()
  for (const k of FENCED) {
    const fc = fenceAt(k)
    const w = wedgeOf(fc.id)
    // every post on the wedge's line, inset: on a slice line or a ring edge, never along the wall
    for (const p of fc.posts) {
      const rr = Math.hypot(p.x, p.z)
      const d0 = p.x * Math.cos(w.a0) + p.z * Math.sin(w.a0)
      const d1 = -(p.x * Math.cos(w.a1) + p.z * Math.sin(w.a1))
      const onLine = Math.abs(d0 - F.inset) < 0.05 || Math.abs(d1 - F.inset) < 0.05 || Math.abs(rr - (w.r0 + F.inset)) < 0.05 || (!w.wall && Math.abs(rr - (w.r1 - F.inset)) < 0.05)
      assert.ok(onLine && d0 > F.inset - 0.05 && d1 > F.inset - 0.05, `${k}: a post on its wedge's line`)
      assert.ok(rr < DISC.edge - config.world.wallInset, `${k}: inside the wall`)
      assert.ok(legDistance(legs.all, p.x, p.z) > F.legClear, `${k}: no post within 1 m of a beam leg`)
      assert.ok(legDistance(rods, p.x, p.z) > F.rodClear, `${k}: no post on Addresses' rods`)
      assert.ok(Math.abs(p.y - groundAt(p.x, p.z)) < 1e-6, `${k}: on the sand`)
    }
    // its line covers the whole outline: the inner arc, both slice lines (and the outer arc, but not the wall)
    const L = fc.line.length
    const expect = (w.r0 + F.inset) * (w.a1 - w.a0) + 2 * ((w.wall ? DISC.edge - config.world.wallInset - F.wallGap : w.r1 - F.inset) - (w.r0 + F.inset)) + (w.wall ? 0 : (w.r1 - F.inset) * (w.a1 - w.a0))
    assert.ok(Math.abs(L - expect) < 3, `${k}: its line ${L.toFixed(0)} m, the outline ${expect.toFixed(0)} m`)
    assert.equal(fc.line.closed, !w.wall, `${k}: a Ring 1 fence stops at the wall`)
    for (const sp of fc.spans) {
      const a = fc.posts[sp.a]
      const b = fc.posts[sp.b]
      const d = Math.hypot(a.x - b.x, a.z - b.z)
      assert.ok(d > 1.5 && d < 7, `${k}: a span of ${d.toFixed(2)} m (about 4 m)`)
    }
    // heights over the sand: the posts 1.6 m, the strands up to 1.5 m; the held loop (1.92 m) and the branch (2.9 m) pass over
    const geo = buildFence(fc)
    const pos = geo.attributes.position.array
    const part = geo.attributes.aPart.array
    const piece = geo.attributes.aPiece.array
    let postTop = 0
    for (let i = 0; i < pos.length / 3; i++) {
      const x = pos[i * 3] + fc.center.x
      const z = pos[i * 3 + 2] + fc.center.z
      const h = pos[i * 3 + 1] - groundAt(x, z)
      const doors = piece[i] >= fc.groups
      const nearArch = Math.hypot(x - fc.arch.x, z - fc.arch.z) < 1.4
      if (Math.round(part[i]) !== 32 && !doors && !nearArch) postTop = Math.max(postTop, h)
    }
    // the strands: up to 1.5 m over their posts' feet; where a beam crosses a span the top strand is well under it
    const strandTop = Math.max(...F.strands)
    for (const sp of fc.spans) {
      const a = fc.posts[sp.a]
      const b = fc.posts[sp.b]
      for (const l of [...legs.loop, ...legs.branch]) {
        const den = (b.x - a.x) * (l.bz - l.az) - (b.z - a.z) * (l.bx - l.ax)
        if (Math.abs(den) < 1e-9) continue
        const t = ((l.ax - a.x) * (l.bz - l.az) - (l.az - a.z) * (l.bx - l.ax)) / den
        const u = ((l.ax - a.x) * (b.z - a.z) - (l.az - a.z) * (b.x - a.x)) / den
        if (t < 0 || t > 1 || u < 0 || u > 1) continue
        const cx = a.x + (b.x - a.x) * t
        const cz = a.z + (b.z - a.z) * t
        const top = Math.min(a.y + (b.y - a.y) * t, groundAt(cx, cz)) + strandTop // (the strands follow the sand)
        assert.ok(top < l.y - 0.1, `${k}: a beam (${l.y.toFixed(2)} m) crosses a span over its top strand (${top.toFixed(2)} m)`)
        t21.crossings.push(`${k}: ${l.y > 2.5 ? 'the branch' : 'the held loop'} over a span`)
      }
    }
    assert.ok(postTop <= 1.6 + 0.01, `${k}: posts ${postTop.toFixed(2)} m`)
    assert.ok(strandTop <= 1.5 + 0.02, `${k}: strands up to ${strandTop.toFixed(2)} m`)
    assert.ok(legs.loop.every((l) => l.y > 1.5 + 0.3) && legs.branch.every((l) => l.y > 1.6 + 1), 'the beams pass over: the held loop at 1.92 m, the branch at 2.9 m')
    const v = geo.attributes.position.count
    assert.ok(v < 45000, `${k}: ${v} vertices`)
    assert.ok(fc.groups + 2 <= 40, `${k}: its fade groups and doors fit the pieces' slots`)
    t21.fences[k] = { spans: fc.spans.length, posts: fc.posts.length, vertices: v, length: L }
  }
})

test('the arch where the branch comes in (clear of every beam), the gate machine and its jester outside it beside the arch, 3 m off the held loop; the beams\' traces unchanged and the held loop home and locked', async () => {
  const { FENCED, fenceAt, fenceLegs, inWedge, wedgeZone, wedgeOf } = await import('../src/levels/gates/fences.js')
  const { branchLayouts, branchLegs } = await import('../src/beam/branch.js')
  const { legDistance, beamLegs } = await import('../src/beam/legs.js')
  const { skipToGate } = await import('../src/levels/act2.js')
  const { freshProgress } = await import('../src/progress/progress.js')
  const { machine, stepMachine, syncMachine } = await import('../src/levels/act1.js')
  const { endsIn } = await import('../src/beam/beam.js')
  const F = config.fences
  const lays = branchLayouts()
  const legs = fenceLegs()
  assert.equal(branchLegs().length, 31, 'the branch: 31 legs, as before')
  assert.equal(beamLegs().length, legs.loop.length)
  const zones = FENCED.map((k) => wedgeZone(wedgeOf(fenceAt(k).id), F.inset, 0))
  for (const k of FENCED) {
    const fc = fenceAt(k)
    const m = lays.stops[k].mirror
    const inLeg = legs.branch.find((l) => Math.hypot(l.bx - m.x, l.bz - m.z) < 0.3)
    // the arch is near where that leg crosses the line, and clear of it
    assert.ok(legDistance([inLeg], fc.arch.x, fc.arch.z) < 17, `${k}: its arch near the branch's way in`)
    for (const p of fc.posts.filter((q) => q.arch)) assert.ok(legDistance(legs.all, p.x, p.z) > F.legClear, `${k}: its arch's posts clear of the beams`)
    // the receiver inside, the gate machine, its jester and his seat outside (and outside every other fence)
    assert.ok(inWedge(zones[FENCED.indexOf(k)], m.x, m.z, -1), `${k}: its receiver inside`)
    for (const b of fc.machine.blockers) {
      assert.ok(!zones.some((z) => inWedge(z, b.x, b.z, b.r)), `${k}: its gate machine outside every fence`)
      assert.ok(legDistance(legs.loop, b.x, b.z) - b.r > F.clearLoop - 0.6, `${k}: its gate machine off the held loop`)
    }
    for (const q of [fc.dwarf, fc.seat]) {
      assert.ok(!zones.some((z) => inWedge(z, q.x, q.z, 0.3)), `${k}: the little jester outside`)
      assert.ok(legDistance(legs.loop, q.x, q.z) > F.clearLoop, `${k}: never in the held loop`)
      assert.ok(Math.hypot(q.x - fc.arch.x, q.z - fc.arch.z) < 3.5, `${k}: by the arch`)
    }
    assert.ok(Math.hypot(fc.machine.center.x - fc.arch.x, fc.machine.center.z - fc.arch.z) < 6, `${k}: its machine beside the arch`)
    assert.ok(!zones.some((z) => inWedge(z, fc.stand.x, fc.stand.z, 0.4)), `${k}: a jump lands outside the arch`)
  }
  // everything solved: the held loop home and locked (the fences add nothing to the beam's world)
  const p = skipToGate(freshProgress())
  syncMachine(machine, p)
  for (let f = 0; f < 3; f++) {
    machine.dt = 1 / 60
    stepMachine(machine)
  }
  assert.ok(machine.locked && endsIn(machine.trace, 'switchboard'))
  assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'src/beam/beam.js'), 'utf8'), /fence/i)
})

test('the keep out: a shut fence is its wedge, for you walking, jogging, running and flying, the rabbit, the big jester, jumps, flights and the walkthrough; set outside its arch if it rises on you; once open, only the posts', async () => {
  const { FENCED, fenceAt, fenceBlockers, outsideFences, riseCheck, inWedge, fenceUp } = await import('../src/levels/gates/fences.js')
  const { openFence, freshProgress } = await import('../src/progress/progress.js')
  const { createWalker, stepWalker, flightTo } = await import('../src/engine/fly.js')
  const { freeSpot } = await import('../src/sectors/jump.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { makeSectors } = await import('../src/sectors/sectors.js')
  const { createRabbit, createJester, stepRabbit, stepJester } = await import('../src/world/critters.js')
  const p = await shut()
  const obs = allObstacles()
  const sectors = makeSectors()
  // not risen before its sector opens
  const fresh = freshProgress()
  assert.ok(FENCED.every((k) => !fenceUp(fresh, k)) && fenceBlockers(fresh).length === 0, 'no fence before its sector opens')
  for (const k of FENCED) {
    const fc = fenceAt(k)
    const inside = (x, z) => inWedge(fc.closed, x, z, -config.fences.keep - 0.01)
    const bl = [...fenceBlockers(p), ...obs]
    const mid = fc.center
    // you head for its middle from outside the arch: walking, jogging, running (Run), flying (Fly)
    for (const how of ['walk', 'jog', 'run', 'fly']) {
      const w = createWalker(fc.stand.x, fc.stand.z)
      w.yaw = Math.atan2(-(mid.x - w.x), -(mid.z - w.z))
      w.run = how === 'run' ? 1 : 0
      w.fly = how === 'fly' ? 1 : 0
      w.hold = w.fly
      w.jump = w.fly
      for (let i = 0; i < 900; i++) {
        w.dt = 1 / 60
        if (i % 120 === 0) w.yaw = Math.atan2(-(mid.x - w.x), -(mid.z - w.z)) + (i % 240 ? 0.6 : -0.6)
        stepWalker(w, { f: true, jog: how === 'jog' || how === 'run' }, bl)
        assert.ok(!inside(w.x, w.z), `${k}: ${how} you stay out (frame ${i})`)
      }
      if (how === 'fly') assert.ok(w.alt > 1, 'flying, high over the sand')
    }
    // a jump at its middle lands outside its arch; a flight to its sector too; never inside
    const o = outsideFences(p, mid.x, mid.z, config.dev.jumpClearance)
    const j = freeSpot(o.x, o.z, [...obs, ...fenceBlockers(p)])
    assert.ok(!inside(j.x, j.z) && Math.hypot(j.x - fc.stand.x, j.z - fc.stand.z) < 2, `${k}: a jump lands outside the arch`)
    const s = { ...sectors.find((x) => x.id === fc.id), state: 'new' }
    const fl = flightTo(0, 10, 0, s, obs, p)
    assert.ok(fl && !inside(fl.tx, fl.tz), `${k}: a flight lands outside`)
    // it rises with you inside: you are set outside its arch, facing it
    const r = riseCheck(p, mid.x, mid.z)
    assert.ok(r && Math.hypot(r.x - fc.stand.x, r.z - fc.stand.z) < 1e-9 && !inside(r.x, r.z), `${k}: set outside its arch`)
    const f = { x: -Math.sin(r.yaw), z: -Math.cos(r.yaw) }
    assert.ok(f.x * (fc.arch.x - r.x) + f.z * (fc.arch.z - r.z) > 0, `${k}: facing the arch`)
    // open: you walk in through the arch; a flight lands by its machine
    const q = openFence(p, k)
    assert.equal(riseCheck(q, mid.x, mid.z), null)
    const w = createWalker(fc.stand.x, fc.stand.z)
    const bq = [...fenceBlockers(q), ...obs]
    for (let i = 0; i < 300; i++) {
      w.yaw = Math.atan2(-(fc.arch.x - fc.arch.nx * 3 - w.x), -(fc.arch.z - fc.arch.nz * 3 - w.z))
      w.dt = 1 / 60
      stepWalker(w, { f: true }, bq)
    }
    assert.ok(inside(w.x, w.z), `${k}: once open you walk in through its arch`)
  }
  // the rabbit and the big jester, you walking along a shut fence's edge: never inside
  for (const k of ['H', 'J']) {
    const fc = fenceAt(k)
    const bl = [...fenceBlockers(p), ...obs]
    const inside = (x, z) => inWedge(fc.closed, x, z, -config.fences.keep - 0.01)
    const r = createRabbit(fc.stand.x, fc.stand.z)
    const jj = createJester()
    const a0 = fc.arch
    for (let i = 0; i < 60 * 90; i++) {
      const t = i / 60
      const u = Math.sin(t * 0.07) * 25
      const px = a0.x + a0.tx * u + a0.nx * 2.5
      const pz = a0.z + a0.tz * u + a0.nz * 2.5
      for (const c of [r, jj]) {
        c.dt = 1 / 60
        c.now = t
        c.px = px
        c.pz = pz
        c.pyaw = 0
      }
      r.alt = 0
      r.eyeX = px
      r.eyeZ = pz
      r.lookX = px - a0.nx * 7
      r.lookZ = pz - a0.nz * 7
      stepRabbit(r, bl)
      stepJester(jj, bl)
      if (r.shown === 1) assert.ok(!inside(r.x, r.z), `${k}: the rabbit stays out (${t.toFixed(1)} s)`)
      if (jj.shown === 1) assert.ok(!inside(jj.x, jj.z), `${k}: the jester stays out (${t.toFixed(1)} s)`)
    }
  }
})

test('the walkthrough: 47 steps (7 gates, each just before its lesson); from a fresh game to won, every standing spot outside every shut fence, the held loop home and locked after every step; version 11 and version 10 saves carry on from the right step', async () => {
  const { STEPS, runNextStep, nextStep, stepLabel } = await import('../src/dev/walkthrough.js')
  const { FENCED, fenceShut, fenceAt, inWedge } = await import('../src/levels/gates/fences.js')
  const { freshProgress, serialize, parseSave } = await import('../src/progress/progress.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { doNextStep } = await import('../src/dev/nextStep.js')
  const { getProgress, resetProgress } = await import('../src/progress/store.js')
  const { machine, stepMachine, syncMachine } = await import('../src/levels/act1.js')
  const { endsIn } = await import('../src/beam/beam.js')
  assert.equal(STEPS.length, 47)
  const gateSteps = FENCED.map((k) => STEPS.findIndex((s) => s.fence === k) + 1)
  assert.deepEqual(gateSteps, [7, 10, 13, 22, 26, 33, 37], 'the gate steps')
  for (const k of FENCED) {
    const i = STEPS.findIndex((s) => s.fence === k)
    assert.equal(STEPS[i + 1].key, k, `${k}'s gate is the step just before its lesson`)
  }
  assert.ok(!STEPS.some((s) => s.name === "The Vault's gate"))
  assert.equal(stepLabel(STEPS[6]), "step 7 of 47: Honeycomb's gate")
  const obs = allObstacles()
  let p = freshProgress()
  for (let i = 0; i < STEPS.length; i++) {
    const r = runNextStep(p, obs)
    assert.equal(r.step.n, i + 1)
    for (const k of FENCED) if (fenceShut(r.p, k)) assert.ok(!inWedge(fenceAt(k).closed, r.stand.x, r.stand.z, 0), `step ${i + 1} (${r.step.name}): not inside ${k}'s shut fence`)
    if (r.step.fence) assert.ok(!fenceShut(r.p, r.step.fence), `${r.step.name}: its fence open after`)
    p = r.p
  }
  assert.equal(nextStep(p), null)
  assert.ok(p.gate.won && FENCED.every((k) => p.fences[k].open))
  // the 3D side's own path (the next step button): the held loop home and locked after every one of the 47
  resetProgress()
  for (let n = 1; n <= 47; n++) {
    const s = doNextStep()
    assert.equal(s?.n, n)
    syncMachine(machine, getProgress())
    for (let f = 0; f < 3; f++) {
      machine.dt = 1 / 60
      stepMachine(machine)
    }
    if (getProgress().act1.loop) assert.ok(machine.locked && endsIn(machine.trace, 'switchboard'), `step ${n}: the loop home and locked`)
  }
  assert.equal(machine.reaimed, 0)
  resetProgress()
  // a version 11 save (Run 20: 8 gates) made after The Vault's gate: The Vault's gate dropped (its fence, its Codex line), the rest kept; it carries on at The Vault
  let q = freshProgress()
  while (nextStep(q).name !== 'The Vault') q = runNextStep(q, obs).p
  const v11 = JSON.parse(serialize(q))
  v11.v = 11
  v11.fences.V = { open: true, set: 3 }
  v11.codex.push('gate-divider')
  const back = parseSave(JSON.stringify(v11))
  assert.ok(back && back.v === 12, 'a version 11 save loads')
  assert.equal(back.fences.V, undefined, "The Vault's gate dropped")
  assert.ok(!back.codex.includes('gate-divider'), "...and its Codex line")
  assert.ok(back.fences.H.open && back.fences.W.open && back.fences.A.open && !back.fences.G.open, 'the rest kept')
  assert.deepEqual(back.sectors, q.sectors)
  assert.equal(nextStep(back).name, 'The Vault')
  // a version 10 save (Run 19: no fences) made after Ring Lock L: its solved sectors' gates open; it carries on at The Abacus' gate
  let o = freshProgress()
  while (!o.sectors[5].state.startsWith('sol')) o = runNextStep(o, obs).p
  const v10 = JSON.parse(serialize(o))
  delete v10.fences
  v10.v = 10
  v10.codex = v10.codex.filter((c) => !c.startsWith('gate-'))
  const b10 = parseSave(JSON.stringify(v10))
  assert.ok(b10 && b10.v === 12)
  assert.ok(b10.fences.H.open && b10.fences.W.open && ['A', 'G', 'N', 'J', 'Lp'].every((k) => !b10.fences[k].open))
  assert.equal(nextStep(b10).name, "The Abacus' gate")
  assert.equal(parseSave(JSON.stringify({ ...v10, v: 9 })), null, 'older ones start fresh')
})

test("the gates' hints: at a gate's machine (when it is the next step) the rabbit's are about it, a nudge then stronger, never its numbers, settings or orientations; all in TEST_GUIDE.md 7b", async () => {
  const { GATE_HINTS, hintFor, HINTS } = await import('../src/progress/hints.js')
  const { STEPS, runNextStep, nextStep } = await import('../src/dev/walkthrough.js')
  const { FENCED, fenceAt } = await import('../src/levels/gates/fences.js')
  const { PUZZLES } = await import('../src/levels/gates/index.js')
  const { freshProgress } = await import('../src/progress/progress.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const guide = fs.readFileSync(path.join(ROOT, 'TEST_GUIDE.md'), 'utf8')
  assert.equal(Object.keys(GATE_HINTS).length, 7)
  assert.equal(HINTS.length, 47)
  const obs = allObstacles()
  let p = freshProgress()
  for (const k of FENCED) {
    const h = GATE_HINTS[k]
    for (const lv of ['nudge', 'strong']) {
      const s = h[lv]
      assert.ok(!/\d/.test(s) && !/\b(parallel|series|left|right|up|down|clockwise|ohms?|volts?|amps?)\b/i.test(s), `${k} ${lv}: ${s}`)
      for (const n of [PUZZLES[k].TARGET, PUZZLES[k].STRENGTH, PUZZLES[k].BEAT]) if (n != null) assert.ok(!s.includes(String(n)))
      assert.ok(guide.includes(s), `${k} ${lv} in TEST_GUIDE.md section 7b`)
    }
    while (nextStep(p).fence !== k) p = runNextStep(p, obs).p
    const m = fenceAt(k).machine.center
    const seen = new Map()
    const x = m.x + Math.sin(fenceAt(k).machine.turn) * 2.5
    const z = m.z + Math.cos(fenceAt(k).machine.turn) * 2.5
    assert.equal(hintFor(p, x, z, seen).text, h.nudge, `${k}: the nudge at its gate machine`)
    assert.equal(hintFor(p, x, z, seen).text, h.strong)
    assert.equal(STEPS.find((s) => s.fence === k).n, nextStep(p).n)
  }
  assert.ok(!guide.includes('The voltmeter wants its carved mark'), "The Vault's gate's hints gone from TEST_GUIDE.md")
})

test('the heap check: the changed frame code (the fences\' looks and their rising, the crackle\'s nearness, the dwarves sitting on the sand, you walking along a shut wedge, the late guard)', async (t) => {
  const v8 = await import('node:v8')
  const vm = await import('node:vm')
  v8.setFlagsFromString('--expose-gc')
  const gc = vm.runInNewContext('gc')
  const { FENCED, fenceAt, fenceBlockers } = await import('../src/levels/gates/fences.js')
  const { createFenceLook, stepFenceLook, nearLiveRing } = await import('../src/levels/gates/fenceLook.js')
  const { createDwarf, dwarfPose, stepDwarf } = await import('../src/world/dwarves.js')
  const { POSE } = await import('../src/world/critters.js')
  const { newPieces } = await import('../src/levels/pieces.js')
  const { createWalker, stepWalker } = await import('../src/engine/fly.js')
  const p = await shut()
  const bl = fenceBlockers(p)
  const fs7 = FENCED.map((k) => {
    const fc = fenceAt(k)
    return { fc, d: createDwarf(fc, config.dwarves.styles[k]), pose: new Float32Array(POSE.length), look: createFenceLook(newPieces(), fc.groups, false, false), out: { x: 0.5, z: 0.5, pad: config.fences.crackle.reach + 1, d: 0.5 } }
  })
  const fc = fenceAt('A')
  const w = createWalker(fc.stand.x, fc.stand.z)
  const G = { on: 1, compiles: 0, uploads: 0, texHigh: 10, names: [] }
  const keys = { f: true, jog: false }
  const NONE = []
  const frame = (i) => {
    const tt = i / 60
    for (let k = 0; k < fs7.length; k++) {
      const f = fs7[k]
      const d = f.d
      d.px = f.fc.arch.x + Math.sin(tt * 0.3) * 6
      d.pz = f.fc.arch.z + Math.cos(tt * 0.3) * 6
      d.now = tt
      d.dt = 1 / 60
      d.open = tt > 300 + k * 20 ? 1 : 0
      stepDwarf(d)
      dwarfPose(d, f.pose)
      f.look.now = tt
      f.look.up = tt > 10 + k ? 1 : 0
      f.look.open = d.open
      stepFenceLook(f.look)
      f.out.x = d.px
      f.out.z = d.pz
      nearLiveRing(f.fc, f.look.open === 1, f.out)
    }
    w.dt = 1 / 60
    w.yaw = Math.atan2(-(fc.center.x - w.x), -(fc.center.z - w.z)) + Math.sin(tt) * 0.8
    keys.jog = i % 2 === 0
    stepWalker(w, keys, bl)
    stepGuard(G, 0, 10, NONE)
  }
  const WARM = 240000 // (a long warm up: the tests before this one call the walker and the wedge checks with other shapes; V8 re-optimizes them late, as the Run 18 to 20 checks found)
  for (let i = 0; i < WARM; i++) frame(i)
  let best = Infinity
  for (let r = 0; r < 3; r++) {
    gc()
    let alloc = 0
    for (let c = 0; c < 10000; c += 1000) {
      gc()
      const a = process.memoryUsage().heapUsed
      for (let i = c; i < c + 1000; i++) frame(WARM + r * 10000 + i)
      alloc += process.memoryUsage().heapUsed - a
    }
    best = Math.min(best, alloc)
  }
  assert.ok(fs7.every((f) => f.d.state === 3 && f.look.rise === 1), 'every jester sat down, every fence risen')
  assert.ok(best < 24 * 1024, `allocated ${(best / 1024).toFixed(1)} kB over 10,000 frames`)
  t.diagnostic(`run 21 part B frame code: ${(best / 1024).toFixed(1)} kB allocated in 10,000 frames`)
})

// ── PART C: THE LIGHT INSTALLATIONS, REBUILT ────────────────────────────
test('the installations: one by every sector\'s pad of one of its act\'s two kinds (built from its machine pieces), 3 crystal braziers round the Gate (35), all 11 kinds; no solid light; their dressing the ring\'s element', async () => {
  const { KINDS, installPlan } = await import('../src/world/installs.js')
  const { installGeometry, LAMPS, SHAFTS } = await import('../src/world/installParts.js')
  const { sectorIdAt } = await import('../src/sectors/geometry.js')
  const { makeSectors, actOf } = await import('../src/sectors/sectors.js')
  const { PART } = await import('../src/world/switchboardParts.js')
  const C = config.installs
  const list = installPlan().list
  assert.equal(KINDS.length, 11)
  assert.equal(list.length, 35)
  for (let act = 1; act <= 5; act++) assert.equal(KINDS.filter((k) => C.kinds[k].act === act).length, 2, `act ${act}: two kinds`)
  assert.deepEqual(KINDS.filter((k) => C.kinds[k].act === 0), ['crystalBrazier'])
  const sectors = makeSectors()
  // one by every sector's pad (each sector's own: the plan places one round each pad)
  for (const s of sectors) if (s.ring > 0) assert.equal(list.filter((q) => q.ring === s.ring && Math.hypot(q.x - s.center.x, q.z - s.center.z) < 30 && C.kinds[q.kind].act === actOf(s.level)).length >= 1, true, `sector ${s.id}: its installation`)
  void sectorIdAt
  assert.equal(list.filter((q) => q.ring > 0).length, 32)
  for (const q of list.filter((q) => q.ring > 0)) assert.equal(C.kinds[q.kind].act - 1, q.tint, `${q.kind}: its act's kind`)
  assert.equal(list.filter((q) => q.kind === 'crystalBrazier').length, 3)
  for (const k of KINDS) assert.ok(list.some((q) => q.kind === k), `${k} is used`)
  for (const a of list) for (const b of list) if (a !== b && a.kind === b.kind) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= C.neighbor, `two ${a.kind}s ${Math.hypot(a.x - b.x, a.z - b.z).toFixed(1)} m apart`)
  for (const q of list) {
    if (q.ring > 0) assert.equal(q.elem, config.elements.rings.indexOf(config.elements.rings[q.ring - 1]))
    else assert.equal(q.elem, -1, 'none at the Gate')
  }
  const src = fs.readFileSync(path.join(ROOT, 'src/world/installParts.js'), 'utf8')
  assert.doesNotMatch(src, /glass\(new ConeGeometry/, 'no solid cone of light')
  for (const k of KINDS) {
    const g = installGeometry(k)
    const parts = new Set([...g.attributes.aPart.array].map(Math.round))
    const e = new Set(g.attributes.aElem.array)
    for (const v of [-1, 0, 1, 2, 3]) assert.ok(e.has(v), `${k}: dressing ${v}`)
    assert.ok(parts.has(PART.glow), `${k}: its glass glows`)
    assert.ok([PART.brass, PART.iron, PART.stone, PART.wood].some((p) => parts.has(p)), `${k}: the machine family's metal, stone or wood`)
    assert.ok(LAMPS[k]?.length >= 1, `${k}: its lamps for the halos`)
    // the moving parts only turn slowly
    const sp = g.attributes.aSpin.array
    for (let i = 3; i < sp.length; i += 4) assert.ok(sp[i] === -1 || sp[i] === 0, `${k}: only a slow turn moves`)
  }
  for (const k of Object.keys(SHAFTS)) assert.ok(KINDS.includes(k), `${k}'s soft shaft`)
})

test('no flashing: every lamp breathes slowly (its own 4 to 8 s, a whole number of breaths per 300 s, at most 15%), its light on the machines too; a halo fades to nothing at its edge; a shaft fades along its length and at its edges, sees the fog, carries motes', async () => {
  const { installPlan, installLights, breathOf, haloList, shaftList } = await import('../src/world/installs.js')
  const { stepLights, LIGHT_UNIFORMS } = await import('../src/world/lights.js')
  const B = config.installs.breath
  assert.ok(B.amp * 2 <= 0.15 + 1e-9, 'at most a 15% change')
  for (const q of installPlan().list) {
    const b = q.breath
    const sec = (Math.PI * 2) / b.rate
    assert.ok(sec >= 4 - 0.1 && sec <= 8 + 0.1, `${q.kind}: one breath in ${sec.toFixed(2)} s`)
    const turns = (b.rate * 300) / (Math.PI * 2)
    assert.ok(Math.abs(turns - Math.round(turns)) < 1e-6, 'a whole number of breaths per 300 s (the wrap never shows)')
    assert.deepEqual(breathOf(q.seed), b)
  }
  // the light on the machines: within ± amp, changing only slowly (frame to frame), never a flicker
  const lights = installLights()
  assert.ok(lights.every((l) => l.rate > 0 && l.amp === B.amp))
  const L = { list: [lights[0]], taken: new Uint8Array(4), now: 0, camX: lights[0].x, camZ: lights[0].z }
  const base = lights[0].r
  let last = null
  let worst = 0
  for (let i = 0; i < 60 * 20; i++) {
    L.now = i / 60
    stepLights(L)
    const c = LIGHT_UNIFORMS.uLightCol.value[0]
    assert.ok(c >= base * (1 - B.amp) - 1e-6 && c <= base * (1 + B.amp) + 1e-6)
    if (last != null) worst = Math.max(worst, Math.abs(c - last) / base)
    last = c
  }
  assert.ok(worst < 0.002, `a slow breath: at most ${(worst * 100).toFixed(3)}% a frame`)
  // the shaders: breathing, never the old flicker; the halo's edge exactly 0; the shaft's fades
  const I = fs.readFileSync(path.join(ROOT, 'src/world/Installs.jsx'), 'utf8')
  assert.doesNotMatch(I, /float flick|installs\.flicker|breath : flick/, 'no flicker anywhere (only the breath)')
  const halo = (r2) => (Math.exp(-r2 * 6) * 0.75 + 0.25 * Math.exp(-r2 * 2)) * (1 - r2) * (1 - r2)
  assert.match(I, /float edge = \(1\.0 - r2\) \* \(1\.0 - r2\);/)
  assert.ok(halo(1) === 0 && halo(0.98) < 0.0002 && halo(0) > 0.9, 'a halo fades smoothly to nothing at its edge')
  for (const bit of ['pow(1.0 - vAlong', 'smoothstep(0.0, 0.12, vAlong)', 'abs(dot(normalize(vNormal), V))', 'uFogDensity', 'uMotes', 'AdditiveBlending']) assert.ok(I.includes(bit), `the shaft: ${bit}`)
  assert.ok(config.installs.shaft.strength <= 0.2, 'never brighter than a soft haze')
  const H = haloList()
  const { LAMPS } = await import('../src/world/installLamps.js')
  assert.equal(H.n, installPlan().list.reduce((a, q) => a + LAMPS[q.kind].length, 0), 'a halo at every lamp')
  assert.ok(shaftList().n >= 2, 'the observatory lamps\' and the insulator posts\' shafts')
})

test('the installations\' draws: one instanced draw a kind within 70 m, one draw of halos, one of shafts, all compiled under the black; their light through the 4 light slots only', async () => {
  const { createInstalls, stepInstalls, installPlan } = await import('../src/world/installs.js')
  const { LIGHT_SLOTS } = await import('../src/world/lights.js')
  const st = createInstalls()
  assert.equal(st.packs.length, 11)
  st.camX = 0
  st.camZ = 150
  st.share = 1
  assert.equal(stepInstalls(st), 1)
  const near = installPlan().list.filter((q) => Math.hypot(q.x, q.z - 150) <= config.installs.range).length
  assert.equal(st.packs.reduce((a, p) => a + p.count, 0), near)
  assert.equal(LIGHT_SLOTS, 4)
  const I = fs.readFileSync(path.join(ROOT, 'src/world/Installs.jsx'), 'utf8')
  assert.match(I, /export const installsWarmUp = \(water\) => \[installMaterial\(water\), glowMaterial\(water\), shaftMaterial\(water\)\]/)
  assert.doesNotMatch(I, /stepPools|POOL_/)
  assert.ok(fs.readFileSync(path.join(ROOT, 'src/world/World.jsx'), 'utf8').includes('installsWarmUp(water)'))
})

test('the heap check: the installations\' frame code (their choice, the breathing lights in the slots)', async (t) => {
  const v8 = await import('node:v8')
  const vm = await import('node:vm')
  v8.setFlagsFromString('--expose-gc')
  const gc = vm.runInNewContext('gc')
  const { createInstalls, stepInstalls, installLights } = await import('../src/world/installs.js')
  const { stepLights } = await import('../src/world/lights.js')
  const st = createInstalls()
  const L = { list: installLights(), taken: new Uint8Array(256), now: 0.5, camX: 0.5, camZ: 0.5 }
  const P = { x: 0.5, z: 0.5 }
  const frame = (i) => {
    const tt = i / 60
    P.x = Math.sin(tt * 0.05) * (30 + 150 * (0.5 - 0.5 * Math.cos(tt * 0.01)))
    P.z = Math.cos(tt * 0.05) * (30 + 150 * (0.5 - 0.5 * Math.cos(tt * 0.01)))
    st.camX = P.x
    st.camZ = P.z
    L.camX = P.x
    L.camZ = P.z
    L.now = tt
    stepInstalls(st)
    stepLights(L)
  }
  for (let i = 0; i < 60000; i++) frame(i)
  let best = Infinity
  for (let r = 0; r < 3; r++) {
    gc()
    let alloc = 0
    for (let c = 0; c < 10000; c += 1000) {
      gc()
      const a = process.memoryUsage().heapUsed
      for (let i = c; i < c + 1000; i++) frame(60000 + r * 10000 + i)
      alloc += process.memoryUsage().heapUsed - a
    }
    best = Math.min(best, alloc)
  }
  assert.ok(best < 24 * 1024, `allocated ${(best / 1024).toFixed(1)} kB over 10,000 frames`)
  t.diagnostic(`run 21 part C frame code: ${(best / 1024).toFixed(1)} kB allocated in 10,000 frames`)
})
