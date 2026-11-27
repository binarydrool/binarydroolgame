// RUN 22's TESTS: the loading animation, the south start, the walls of
// light (on the seams, one wall where two share a seam, no gaps, their
// draining), every step reachable on foot, the dwarf parade, the spider
// and the 3 lives, save version 13, and the heap check over the new frame
// code.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

globalThis.self ??= globalThis
const config = (await import('../src/game.config.js')).default
const ROOT = path.resolve(import.meta.dirname, '..')
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8')

// ── PART A ──────────────────────────────────────────────────────────────
test('the loading animation: an HTML and CSS overlay in index.html from its first byte (8 bit lamps counting in binary, a Gate pulse, drifting 0s and 1s, no words, no WebGL); it fades out with the black and leaves the page', async () => {
  const { loaderMarkup, loaderCss, injectLoader, hideLoader } = await import('../src/engine/loader.js')
  const L = config.start.loader
  const html = loaderMarkup(L)
  const lamps = [...html.matchAll(/class="loader-lamp" style="--slot:(\d);--period:([\d.]+)s"/g)].map((m) => ({ slot: +m[1], period: +m[2] }))
  assert.equal(lamps.length, 8, '8 bit lamps')
  // slot 0 (the top) is the highest bit: its period is the longest; each next slot clockwise halves it (a binary count)
  for (const l of lamps) assert.ok(Math.abs(l.period - L.tick * 2 ** (8 - l.slot)) < 1e-3, `slot ${l.slot}: ${l.period} s`)
  // on for the second half of its period, all started together: at tick n the lamps read n in binary
  const css = loaderCss(L)
  assert.match(css, /@keyframes loader-bit\{0%\{opacity:0\}50%\{opacity:1\}100%\{opacity:1\}\}/)
  assert.match(css, /step-end infinite/)
  for (let n = 0; n < 256; n += 37) {
    const t = (n + 0.5) * L.tick
    const bits = lamps.map((l) => ((t % l.period) / l.period >= 0.5 ? 1 : 0)).join('')
    assert.equal(parseInt(bits, 2), n, `tick ${n}`)
  }
  assert.match(html, /class="loader-pulse"/)
  assert.match(css, /loader-breath/)
  assert.equal((html.match(/class="loader-orbit"/g) ?? []).length, L.digits, 'a few drifting digits')
  assert.match(css, /Noto Sans Mono/, "in the digits' own font")
  // no words: only 0s and 1s as text
  const text = html.replace(/<[^>]*>/g, '')
  assert.match(text, /^[01]+$/)
  assert.doesNotMatch(html + css, /canvas|webgl/i, 'no WebGL')
  // in index.html from the first byte: vite.config.js injects it (style in the head, markup outside React's root)
  const page = injectLoader('<html><head></head><body><div id="root"></div></body></html>', L)
  assert.ok(page.indexOf('<style id="loader-style">') < page.indexOf('</head>') && page.indexOf('id="loader"') > page.indexOf('<div id="root"></div>'))
  assert.match(read('vite.config.js'), /transformIndexHtml: \(html\) => injectLoader\(html, gameConfig\.start\.loader\)/)
  assert.match(read('src/App.jsx'), /hideLoader\(document, config\.start\.fadeSeconds\)/)
  // it fades with the black, then is removed (a stand-in element: no DOM)
  const listeners = {}
  const classes = new Set()
  let removed = false
  const el = { dataset: {}, style: {}, classList: { add: (c) => classes.add(c) }, addEventListener: (k, f) => (listeners[k] = f), remove: () => (removed = true) }
  const doc = { getElementById: (id) => (id === 'loader' && !removed ? el : null) }
  assert.equal(hideLoader(doc, config.start.fadeSeconds), true)
  assert.ok(classes.has('is-gone') && el.style.transitionDuration.startsWith(`${config.start.fadeSeconds}s`))
  assert.equal(removed, false, 'still there while it fades')
  listeners.transitionend()
  assert.equal(removed, true, 'gone after the fade')
  assert.equal(hideLoader(doc, 1), false, 'once only')
})

test('the loads start together: the textures, the HDR, the note and the digits\' font all begin before the scene first suspends', () => {
  const w = read('src/world/World.jsx')
  assert.match(w, /useState\(startLoads\)/)
  const body = w.slice(w.indexOf('function startLoads'), w.indexOf('function Scene'))
  for (const k of ['useLoader.preload(TextureLoader, cleanUrl)', 'loadAssets()', 'loadNote()', 'loadDigitFont()']) assert.ok(body.includes(k), k)
})

test('the start: on open sand near the far south wall (200 to 210 m out), at least 20 m from every pad, beam leg, surge path and installation, outside every fence, facing north toward the Gate; its view kept clear; the Gate spot\'s rules, the jar, the Workbench and the processor unchanged', async () => {
  const { START, inStartView } = await import('../src/sectors/start.js')
  const { keepOffLegs, propPlan } = await import('../src/world/props.js')
  const { legDistance } = await import('../src/beam/legs.js')
  const { padCenter, groundAt } = await import('../src/world/ground.js')
  const { installPlan } = await import('../src/world/installs.js')
  const { FOOTPRINTS } = await import('../src/world/drifts.js')
  const { FENCED, fenceAt, inWedge, fenceLineDistance } = await import('../src/levels/gates/fences.js')
  const { inLandingView } = await import('../src/world/crystals.js')
  const { jarSpot, processorLayout } = await import('../src/levels/gateLayout.js')
  const { workbenchLayout } = await import('../src/levels/powerLayout.js')
  const { createWalker } = await import('../src/engine/fly.js')
  const { createRabbit } = await import('../src/world/critters.js')
  const { live } = await import('../src/engine/live.js')
  const { DISC } = await import('../src/sectors/geometry.js')
  const r = Math.hypot(START.x, START.z)
  assert.ok(r >= 200 && r <= 210 && r < DISC.edge - config.world.wallInset - 5, `${r.toFixed(1)} m out`)
  assert.ok(START.z > 195 && Math.abs(START.x) < 45, 'on the far south side')
  const PR = config.world.sand.padRadius
  for (let ring = 1; ring <= 4; ring++) for (let s = 1; s <= 8; s++) {
    const c = padCenter(ring, s)
    assert.ok(Math.hypot(c.x - START.x, c.z - START.z) - PR >= 20, `20 m off the pad of ring ${ring} slice ${s}`)
  }
  assert.ok(legDistance(keepOffLegs(), START.x, START.z) >= 20, 'off every beam leg and surge path')
  for (const q of installPlan().list) assert.ok(Math.hypot(q.x - START.x, q.z - START.z) >= 20, 'off every installation')
  for (const f of FOOTPRINTS) assert.ok(Math.hypot(f.x - START.x, f.z - START.z) >= 20, 'off every machine')
  assert.ok(FENCED.every((k) => !inWedge(fenceAt(k).closed, START.x, START.z, 5)) && fenceLineDistance(START.x, START.z) > 20, 'outside every fence')
  assert.ok(Math.abs(groundAt(START.x, START.z)) < 0.6, 'open sand')
  // facing north toward the Gate
  const f = { x: -Math.sin(START.yaw), z: -Math.cos(START.yaw) }
  assert.ok(f.z < -0.95, 'facing north')
  assert.ok(Math.abs(f.x * START.z - f.z * START.x) < 1e-9 && f.x * -START.x + f.z * -START.z > 0, 'straight at the Gate')
  // its own view: no prop and no installation in it
  const props = Object.values(propPlan().kinds).flatMap((k) => k.list)
  assert.ok(!props.some((p) => inStartView(p.x, p.z)), 'no prop in its view')
  assert.ok(!installPlan().list.some((q) => inStartView(q.x, q.z)), 'no installation in its view')
  // you, the rabbit and the world start there
  const w = createWalker()
  assert.ok(w.x === START.x && w.z === START.z)
  const rb = createRabbit()
  assert.ok(Math.hypot(rb.x - START.x, rb.z - START.z) < 6)
  assert.ok(live.x === START.x && live.z === START.z && live.yaw === START.yaw)
  for (const p of ['src/world/Player.jsx', 'src/world/World.jsx']) assert.match(read(p), /START\.x/)
  assert.match(read('src/DevPanel.jsx'), /resetProgress\(\), \(live\.teleport = \{ x: START\.x, z: START\.z, yaw: START\.yaw \}\)/, 'reset progress sets you back at the start')
  // the Gate spot keeps its rules (its view north), the jar, the Workbench and the processor where they were
  assert.equal(config.player.startDistance, 10)
  assert.ok(inLandingView(0, 0 - 20) && inLandingView(0, 10) && !inLandingView(20, 0))
  const j = jarSpot()
  assert.deepEqual([j.x, j.z], [-2.6, 6.2], 'the jar lands where it did')
  const wb = workbenchLayout().center
  const pr = processorLayout().center
  assert.ok(Math.abs(wb.x + 8.1953) < 1e-3 && Math.abs(wb.z - 6.4029) < 1e-3, 'the Workbench where it was')
  assert.ok(Math.abs(pr.x - 8.1413) < 1e-3 && Math.abs(pr.z - 5.0872) < 1e-3, 'the processor where it was')
})

// ── PART B ──────────────────────────────────────────────────────────────
const shutAll = async () => {
  const { freshProgress, unlockAll } = await import('../src/progress/progress.js')
  return unlockAll(freshProgress())
}

test('the walls of light stand exactly on the seams (no setback, none along the disc\'s wall); a seam two fenced sectors share is ONE wall; no posts, no wire, no arch; under the held loop and the branch with room to spare', async () => {
  const { FENCED, fenceAt, wedgeOf, fenceLegs } = await import('../src/levels/gates/fences.js')
  const { wallPlan } = await import('../src/levels/gates/walls.js')
  const { DISC, ringBounds } = await import('../src/sectors/geometry.js')
  const { legDistance } = await import('../src/beam/legs.js')
  const { groundAt } = await import('../src/world/ground.js')
  const F = config.fences
  const plan = wallPlan()
  const wallR = DISC.edge - config.world.wallInset - F.wallGap
  // every ray on a seam of each of its owners' wedges: on a slice line (distance 0 to it) or on a ring circle
  for (const r of plan.rays) {
    for (const fi of r.own.filter((i) => i >= 0)) {
      const w = wedgeOf(fenceAt(FENCED[fi]).id)
      const rr = Math.hypot(r.x, r.z)
      const d0 = r.x * Math.cos(w.a0) + r.z * Math.sin(w.a0)
      const d1 = -(r.x * Math.cos(w.a1) + r.z * Math.sin(w.a1))
      const onSlice = (Math.abs(d0) < 1e-6 || Math.abs(d1) < 1e-6) && rr >= w.r0 - 1e-6 && rr <= (w.wall ? wallR : w.r1) + 1e-6
      const onRing = (Math.abs(rr - w.r0) < 1e-6 || (!w.wall && Math.abs(rr - w.r1) < 1e-6)) && d0 > -1e-6 && d1 > -1e-6
      assert.ok(onSlice || onRing, `a ray of ${FENCED[fi]} exactly on its seam`)
      assert.ok(!(w.wall && Math.abs(rr - w.r1) < 0.5 && !onSlice), 'none along the disc\'s wall')
    }
    assert.ok(Math.abs(r.y - groundAt(r.x, r.z)) < 1e-9, 'standing on the sand')
    assert.ok(r.h > 0 && r.h <= F.top + 1e-9, `up to ${F.top} m`)
  }
  // ONE wall where two share a seam: One Crystal's inner arc is Loops' outer arc, one piece with both owners; no two pieces overlap
  const shared = plan.pieces.filter((p) => p.owners.length > 1)
  assert.deepEqual(shared.map((p) => p.owners.map((i) => FENCED[i]).sort()), [['Lp', 'N']])
  assert.ok(Math.abs(shared[0].at(0.5).x ** 2 + shared[0].at(0.5).z ** 2 - ringBounds(3).inner ** 2) < 1e-6, 'on the ring circle between them')
  const cells = new Map()
  plan.rays.forEach((r, i) => {
    const key = `${Math.round(r.x * 10)} ${Math.round(r.z * 10)}`
    for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) {
      const j = cells.get(`${Math.round(r.x * 10) + dx} ${Math.round(r.z * 10) + dz}`)
      if (j !== undefined && Math.hypot(plan.rays[j].x - r.x, plan.rays[j].z - r.z) < 0.08) assert.fail('two rays on the same spot: a seam drawn twice')
    }
    cells.set(key, i)
  })
  const sum = FENCED.reduce((a, k) => a + fenceAt(k).line.length, 0)
  assert.ok(Math.abs(plan.length - (sum - shared[0].len)) < 2, `${plan.length.toFixed(0)} m of wall: the lines less the shared seam once`)
  // under the beams: within wall.beamReach of a held loop or branch leg, a ray's top stays beamGap under it
  const legs = fenceLegs()
  let near = 0
  for (const l of [...legs.loop, ...legs.branch]) {
    for (const r of plan.rays) {
      if (legDistance([l], r.x, r.z) > 1) continue
      near++
      assert.ok(r.y + r.h <= l.y - F.wall.beamGap + 1e-6, `a ray's top ${(r.y + r.h).toFixed(2)} m under a beam at ${l.y.toFixed(2)} m`)
    }
  }
  assert.ok(near > 20, `the beams cross the walls (${near} rays under them)`)
  assert.ok(legs.loop.every((l) => l.y > F.top + F.wall.beamGap) && legs.branch.every((l) => l.y > F.top + 1), 'the held loop at 1.92 m and the branch at 2.9 m pass over')
  // no posts, no strands, no arch, no doors
  assert.ok(!fs.existsSync(path.join(ROOT, 'src/world/fenceParts.js')) && !fs.existsSync(path.join(ROOT, 'src/levels/gates/fenceLook.js')))
  for (const k of FENCED) assert.ok(!fenceAt(k).posts && fenceAt(k).open.length === 0, `${k}: no posts`)
  for (const key of ['post', 'strands', 'arch', 'postEvery', 'doorSeconds', 'inset']) assert.equal(F[key], undefined, `no fences.${key}`)
  // the studs: flush (a hand's height at most), every few meters, on the seams
  assert.ok(F.studs.height <= 0.1 && F.studs.every <= 4)
  assert.ok(plan.studs.length > plan.length / (F.studs.every + 1))
})

test('the walls\' draws: one additive draw of light for every wall and one pieces draw of every stud, cheap (far under Run 21\'s 22,000 to 37,000 vertices a fence); never a slab (thin rays, gone up close, capped, spread far off, never brighter); compiled and drawn at the warm up', async () => {
  const { buildWalls, buildStuds, SHADERS, FENCES } = await import('../src/world/wallParts.js')
  const { FENCED } = await import('../src/levels/gates/fences.js')
  const A = config.fences.wall
  const g = buildWalls()
  const st = buildStuds()
  const v = g.attributes.position.count + st.attributes.position.count
  assert.ok(v < 40000, `${v} vertices for all 7 walls (Run 21: 195,100 for the 7 fences)`)
  assert.ok(FENCED.length <= FENCES)
  assert.equal(SHADERS.length, 1)
  const src = read('src/world/wallParts.js')
  assert.match(src, /blending: AdditiveBlending/)
  assert.match(src, /depthWrite: false/)
  assert.ok(A.rayWidth <= 0.03 && A.rayEvery >= 8 * A.rayWidth, 'thin rays with dark between')
  assert.ok(A.near[0] >= 1 && A.near[1] > A.near[0], 'gone up close, fading in')
  assert.ok(A.strength <= 0.8, 'its brightness capped')
  assert.match(src, /float w = max\(aRay\.w, d \* uSpread\); \/\/ far off its light spreads \(never brighter: energy\)\n    energy = aRay\.w \/ w;/)
  assert.doesNotMatch(src, /uStrand|swell/, 'no swelling')
  // the fragment fades to nothing at its top and its edges
  assert.match(src, /a = x \* x \* pow\(1\.0 - v, 1\.7\)/)
  // mounted in Fences.jsx (one mesh each), hidden at the start: the warm up shows and draws them under the black
  const fj = read('src/world/Fences.jsx')
  assert.equal((fj.match(/<mesh ref=\{light\}/g) ?? []).length, 1)
  assert.equal((fj.match(/<mesh ref=\{studs\}/g) ?? []).length, 1)
  assert.match(read('src/world/shaderNames.js'), /SHADERS as walls/)
})

test('the drain: solved, the light drains into the sand in a ripple running both ways from the gate machine along the whole wall (about 4 s), the studs sink after it; it stays gone (saved); an already open gate loads with no wall at all', async () => {
  const { FENCED, fenceAt } = await import('../src/levels/gates/fences.js')
  const { wallPlan, createWallLook, stepWallLook, rayLevel, writeWalls } = await import('../src/levels/gates/walls.js')
  const { newPieces } = await import('../src/levels/pieces.js')
  const plan = wallPlan()
  const fi = FENCED.indexOf('A')
  const fc = fenceAt('A')
  const rays = plan.rays.filter((r) => r.own[0] === fi)
  const L = createWallLook(false, true)
  L.now = 10
  stepWallLook(L)
  assert.ok(rays.every((r) => rayLevel(L, r.rip[0]) === 1), 'shut: all lit')
  L.open = 1
  stepWallLook(L) // solved now (t = 0)
  const at = (t) => {
    L.now = 10 + t
    stepWallLook(L)
    return rays.map((r) => rayLevel(L, r.rip[0]))
  }
  // the ripple's place: 0 at the gate spot, both ways round (a closed wall: the same either side), 1 at the far side
  const nearGate = rays.filter((r) => Math.hypot(r.x - fc.arch.x, r.z - fc.arch.z) < 4)
  assert.ok(nearGate.length > 4 && nearGate.every((r) => r.rip[0] < 0.05), 'the ripple starts at the gate machine')
  const s = (r) => { const d = Math.abs(rays.indexOf(r)); return d }
  void s
  const mid = at(2)
  const drained = rays.filter((r, i) => mid[i] === 0)
  const lit = rays.filter((r, i) => mid[i] === 1)
  assert.ok(drained.length > rays.length * 0.3 && lit.length > rays.length * 0.3, 'halfway: drained near the gate, lit far off')
  assert.ok(Math.max(...drained.map((r) => r.rip[0])) < Math.min(...lit.map((r) => r.rip[0])), 'a front running out from the gate')
  // both ways: drained rays on both sides of the gate spot along the wall
  const side = (r) => Math.sign((r.x - fc.arch.x) * fc.arch.tx + (r.z - fc.arch.z) * fc.arch.tz)
  assert.ok(drained.some((r) => side(r) > 0) && drained.some((r) => side(r) < 0), 'both ways from the gate machine')
  assert.ok(at(3.9).some((x) => x > 0) && at(config.fences.wall.drainSeconds * (1 + config.fences.wall.drainSoft) + 0.05).every((x) => x === 0), 'about 4 s')
  // the studs sink after the drain
  const looks = FENCED.map(() => createWallLook(false, true))
  looks[fi] = L
  const u = new Float32Array(32)
  const piece = newPieces()
  for (const l of looks) if (l !== L) { l.now = 20; stepWallLook(l) }
  writeWalls(looks, u, piece, plan.slots)
  const slot = plan.slots.findIndex((o) => o.length === 1 && o[0] === fi)
  at(config.fences.wall.drainSeconds + config.fences.studs.sinkSeconds + 0.1)
  writeWalls(looks, u, piece, plan.slots)
  assert.ok(piece[slot * 4 + 1] < -config.fences.studs.height, 'its studs sank into the sand')
  // a shared seam's studs stay while the other wall is shut
  const sharedSlot = plan.slots.findIndex((o) => o.length === 2)
  const nl = FENCED.indexOf('N')
  const n = createWallLook(false, true)
  n.now = 30
  stepWallLook(n)
  n.open = 1
  stepWallLook(n)
  n.now = 60
  stepWallLook(n)
  looks[nl] = n
  writeWalls(looks, u, piece, plan.slots)
  assert.equal(piece[sharedSlot * 4 + 1], 0, "the shared seam stands while Loops' wall is shut")
  // an already open gate: no wall at all, at once
  const o = createWallLook(true, true)
  stepWallLook(o)
  assert.ok(rays.every((r) => rayLevel(o, r.rip[0]) === 0) && o.sunk === 1)
  const allOpen = FENCED.map(() => { const q = createWallLook(true, true); stepWallLook(q); return q })
  assert.equal(writeWalls(allOpen, u, piece, plan.slots), 0, 'nothing drawn')
})

test('the keep out on the seam: a shut wall keeps you out at every height (the rabbit and the big jester: Run 21\'s check, now on the seams); no gap between neighbours or at the points where seams meet (a walker along every seam and corner); an opened wall leaves no keep out (you walk in anywhere)', async () => {
  const { FENCED, fenceAt, fenceBlockers, inWedge, wedgeOf } = await import('../src/levels/gates/fences.js')
  const { openFence } = await import('../src/progress/progress.js')
  const { createWalker, stepWalker } = await import('../src/engine/fly.js')
  const { pointAt } = await import('../src/sectors/geometry.js')
  const p = await shutAll()
  const bl = fenceBlockers(p)
  const inside = (x, z) => FENCED.some((k) => inWedge(fenceAt(k).closed, x, z, -config.fences.keep - 0.01))
  let tries = 0
  for (const k of FENCED) {
    const fc = fenceAt(k)
    const w = wedgeOf(fc.id)
    // along its whole line every 3 m and at every corner: walk straight in from 3 m outside, and at a slant both ways, walking and flying
    const P = fc.line.path
    const spots = P.filter((_, i) => i % 12 === 0)
    for (const c of fc.line.corners) spots.push(P.reduce((b, q) => (Math.abs(q.s - c) < Math.abs(b.s - c) ? q : b), P[0]))
    for (const q of spots) {
      const mid = pointAt((w.a0 + w.a1) / 2, (w.r0 + (w.wall ? 210 : w.r1)) / 2)
      const ix = mid.x - q.x
      const iz = mid.z - q.z
      const il = Math.hypot(ix, iz)
      for (const slant of [0, 0.7, -0.7]) {
        for (const fly of [0, 1]) {
          const w0 = createWalker(q.x - (ix / il) * 3, q.z - (iz / il) * 3)
          if (inside(w0.x, w0.z)) continue // (a corner's outside is another shut wedge)
          const yaw = Math.atan2(-ix, -iz) + slant
          w0.fly = fly
          w0.hold = fly
          w0.jump = fly
          for (let i = 0; i < 240; i++) {
            w0.dt = 1 / 60
            w0.yaw = yaw
            stepWalker(w0, { f: true, jog: true }, bl)
            assert.ok(!inside(w0.x, w0.z), `${k}: through the wall at s ${q.s.toFixed(1)} (${fly ? 'flying' : 'walking'})`)
          }
          tries++
        }
      }
    }
  }
  // the points where seams meet, diagonally (Doors' and Light Jars' corners touch at one point; One Crystal and Loops share an arc)
  for (const [a, b] of [['G', 'J'], ['N', 'Lp']]) {
    const A = fenceAt(a).closed
    const B = fenceAt(b).closed
    const wa = wedgeOf(fenceAt(a).id)
    const c = pointAt(wa.a0, wa.r0) // Doors' corner on the slice line it shares with Light Jars' corner
    for (let ang = 0; ang < 8; ang++) {
      const t = (ang / 8) * Math.PI * 2
      const w0 = createWalker(c.x + Math.sin(t) * 3, c.z + Math.cos(t) * 3)
      if (inside(w0.x, w0.z)) continue
      for (let i = 0; i < 200; i++) {
        w0.dt = 1 / 60
        w0.yaw = Math.atan2(-(c.x - w0.x) * 2 + Math.sin(t), -(c.z - w0.z) * 2 + Math.cos(t))
        stepWalker(w0, { f: true }, bl)
        assert.ok(!inWedge(A, w0.x, w0.z, -config.fences.keep - 0.01) && !inWedge(B, w0.x, w0.z, -config.fences.keep - 0.01), `${a}/${b}: through the point`)
      }
      tries++
    }
  }
  assert.ok(tries > 300)
  // opened: no keep out at all; you walk straight in anywhere
  for (const k of FENCED) {
    const q = openFence(p, k)
    assert.ok(!fenceBlockers(q).includes(fenceAt(k).closed), `${k}: open: nothing in the way`)
    const fc = fenceAt(k)
    const s = fc.line.path[Math.floor(fc.line.path.length * 0.37)]
    const w = wedgeOf(fc.id)
    const mid = pointAt((w.a0 + w.a1) / 2, (w.r0 + (w.wall ? 210 : w.r1)) / 2)
    const w0 = createWalker(s.x - (mid.x - s.x) * 0.05, s.z - (mid.z - s.z) * 0.05)
    const bq = fenceBlockers(q)
    for (let i = 0; i < 200; i++) {
      w0.dt = 1 / 60
      w0.yaw = Math.atan2(-(mid.x - w0.x), -(mid.z - w0.z))
      stepWalker(w0, { f: true }, bq)
    }
    assert.ok(inWedge(fc.closed, w0.x, w0.z, -1), `${k}: open: walked in across its seam`)
  }
})

// a grid path search on foot (no Fly) from the start round every shut wall, the column and every blocker
async function footPaths() {
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { FENCED, fenceAt, inWedge, fenceShut } = await import('../src/levels/gates/fences.js')
  const { DISC } = await import('../src/sectors/geometry.js')
  const C = 0.5
  const N = Math.ceil((DISC.edge * 2) / C)
  const at = (i) => -DISC.edge + (i + 0.5) * C
  const cell = (x, z) => Math.floor((x + DISC.edge) / C) + Math.floor((z + DISC.edge) / C) * N
  const base = new Uint8Array(N * N)
  const wall = DISC.edge - config.world.wallInset
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const r = Math.hypot(at(i), at(j))
    if (r > wall || r < config.world.gate.radius + config.player.gateClearance) base[i + j * N] = 1
  }
  for (const o of allObstacles()) {
    const i0 = Math.max(0, Math.floor((o.x - o.r + DISC.edge) / C))
    const i1 = Math.min(N - 1, Math.ceil((o.x + o.r + DISC.edge) / C))
    const j0 = Math.max(0, Math.floor((o.z - o.r + DISC.edge) / C))
    const j1 = Math.min(N - 1, Math.ceil((o.z + o.r + DISC.edge) / C))
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (Math.hypot(at(i) - o.x, at(j) - o.z) < o.r) base[i + j * N] = 1
  }
  const wedges = FENCED.map((k) => {
    const m = new Uint8Array(N * N)
    const b = fenceAt(k).closed
    const i0 = Math.max(0, Math.floor((b.x - b.r + DISC.edge) / C))
    const i1 = Math.min(N - 1, Math.ceil((b.x + b.r + DISC.edge) / C))
    const j0 = Math.max(0, Math.floor((b.z - b.r + DISC.edge) / C))
    const j1 = Math.min(N - 1, Math.ceil((b.z + b.r + DISC.edge) / C))
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (inWedge(b, at(i), at(j), 0)) m[i + j * N] = 1
    return m
  })
  const seen = new Int32Array(N * N)
  const queue = new Int32Array(N * N)
  let stamp = 0
  // from (x0, z0) with progress p: is (x1, z1) reachable? (the nearest free cell within 1 m of each end)
  const masks = new Map()
  const reach = (p, x0, z0, targets) => {
    const shut = FENCED.map((k) => fenceShut(p, k))
    const key = shut.map(Number).join('')
    let mask = masks.get(key)
    if (!mask) {
      mask = base.slice()
      wedges.forEach((m, i) => {
        if (shut[i]) for (let c = 0; c < m.length; c++) mask[c] |= m[c]
      })
      masks.set(key, mask)
    }
    const blocked = (c) => mask[c] === 1
    const free = (x, z) => {
      for (let r = 0; r <= 2; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
        const c = cell(x + di * C, z + dj * C)
        if (!blocked(c)) return c
      }
      return -1
    }
    stamp++
    const s = free(x0, z0)
    let h = 0
    let t = 0
    queue[t++] = s
    seen[s] = stamp
    while (h < t) {
      const c = queue[h++]
      const i = c % N
      const j = (c - i) / N
      if (i + 1 < N && seen[c + 1] !== stamp && mask[c + 1] === 0) { seen[c + 1] = stamp; queue[t++] = c + 1 }
      if (i > 0 && seen[c - 1] !== stamp && mask[c - 1] === 0) { seen[c - 1] = stamp; queue[t++] = c - 1 }
      if (j + 1 < N && seen[c + N] !== stamp && mask[c + N] === 0) { seen[c + N] = stamp; queue[t++] = c + N }
      if (j > 0 && seen[c - N] !== stamp && mask[c - N] === 0) { seen[c - N] = stamp; queue[t++] = c - N }
    }
    return targets.map((g) => {
      const c = free(g.x, g.z)
      return c >= 0 && seen[c] === stamp
    })
  }
  return { reach }
}

test('every step reachable on foot from the start (no Fly): at every gate state the walkthrough passes through, a grid path search round every shut wall, the column and every blocker finds a way to the step\'s machine', async () => {
  const { STEPS, runNextStep } = await import('../src/dev/walkthrough.js')
  const { freshProgress, unlockAll } = await import('../src/progress/progress.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { START } = await import('../src/sectors/start.js')
  const { FENCED, fenceShut } = await import('../src/levels/gates/fences.js')
  const { reach } = await footPaths()
  const obs = allObstacles()
  let p = freshProgress()
  const states = []
  for (let i = 0; i < STEPS.length; i++) {
    const r = runNextStep(p, obs)
    // where you must walk to for this step, with the walls as they stand before it
    const [ok] = reach(p, START.x, START.z, [r.stand])
    assert.ok(ok, `step ${i + 1} (${r.step.name}): reachable on foot from the start (shut: ${FENCED.filter((k) => fenceShut(p, k)).join(' ') || 'none'})`)
    states.push(FENCED.filter((k) => fenceShut(p, k)).join(''))
    p = r.p
  }
  assert.ok(new Set(states).size >= 5, 'through many gate states')
  // the worst case: every sector open, every gate shut: still every gate machine reachable
  const all = unlockAll(freshProgress())
  const gates = STEPS.filter((s) => s.fence)
  const { standFor } = await import('../src/dev/walkthrough.js')
  assert.ok(reach(all, START.x, START.z, gates.map((s) => standFor(s, obs, all))).every(Boolean), 'every gate machine with every wall shut')
})

// (the heap check before the parade's and the spider's own tests: they put their frame code through rare states, and V8 then re-optimizes it late)
test('the heap check: the new frame code (the walls\' looks and their uniforms, the crackle\'s nearness, the parade following you, the spider walking, hunting and its gait, you walking along a shut wall)', async (t) => {
  const v8 = await import('node:v8')
  const vm = await import('node:vm')
  v8.setFlagsFromString('--expose-gc')
  const gc = vm.runInNewContext('gc')
  const { FENCED, fenceAt, fenceBlockers } = await import('../src/levels/gates/fences.js')
  const { createWallLook, stepWallLook, writeWalls, nearLiveRing, wallPlan } = await import('../src/levels/gates/walls.js')
  const { createDwarf, collectLook, followDwarf, dwarfPose } = await import('../src/world/dwarves.js')
  const { hangoutOf } = await import('../src/world/hangouts.js') // (Run 23: the little jesters at their hangouts)
  const { POSE } = await import('../src/world/critters.js')
  const { createSpider, stepSpider, spiderGait, SPOSE } = await import('../src/world/spider.js')
  const { createWalker, stepWalker } = await import('../src/engine/fly.js')
  const { newPieces } = await import('../src/levels/pieces.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { freshProgress, unlockAll } = await import('../src/progress/progress.js')
  const p = unlockAll(freshProgress())
  const bl = [...fenceBlockers(p), ...allObstacles().filter((o) => Math.hypot(o.x, o.z) > 0.1 && o.r < 20).slice(0, 160)]
  const plan = wallPlan()
  const looks = FENCED.map(() => createWallLook(false, false))
  const u = new Float32Array(32)
  const piece = newPieces()
  const near = FENCED.map(() => ({ x: 0.5, z: 0.5, pad: config.fences.crackle.reach + 1, d: 0.5 }))
  const fcs = FENCED.map((k) => fenceAt(k))
  const ds = FENCED.map((k, i) => {
    const d = createDwarf(hangoutOf(k), config.dwarves.styles[k]) // (Run 23: at his hangout; no seatDwarf)
    collectLook(d, i)
    return d
  })
  const pose = new Float32Array(POSE.length)
  const sp = createSpider()
  const spose = new Float32Array(SPOSE.length)
  const fc = fenceAt('A')
  const w = createWalker(fc.stand.x, fc.stand.z)
  const keys = { f: true, jog: false }
  const frame = (i) => {
    const tt = i / 60
    for (let k = 0; k < looks.length; k++) {
      const L = looks[k]
      L.now = tt
      L.up = tt > 5 + k ? 1 : 0
      L.open = (i % 6000) > 3000 + k * 200 ? 1 : 0
      stepWallLook(L)
      near[k].x = w.x
      near[k].z = w.z
      nearLiveRing(fcs[k], L.open === 1 || L.up === 0, near[k])
    }
    writeWalls(looks, u, piece, plan.slots)
    w.dt = 1 / 60
    w.yaw = Math.atan2(-(fc.center.x - w.x), -(fc.center.z - w.z)) + Math.sin(tt) * 0.8
    keys.f = (i % 600) < 450
    keys.jog = i % 2 === 0
    stepWalker(w, keys, bl)
    for (let k = 0; k < ds.length; k++) {
      const d = ds[k]
      d.px = w.x
      d.pz = w.z
      d.pyaw = w.yaw
      d.eyeX = w.x
      d.eyeZ = w.z
      d.lookX = w.x - Math.sin(w.yaw) * 7
      d.lookZ = w.z - Math.cos(w.yaw) * 7
      d.alt = 0
      d.now = tt
      d.dt = 1 / 60
      followDwarf(d, bl)
      dwarfPose(d, pose)
    }
    sp.dt = 1 / 60
    sp.now = tt
    sp.px = w.x
    sp.pz = w.z
    sp.pyaw = w.yaw
    sp.dwarfs = (i >> 12) % 3
    sp.frozen = (i % 900) > 860 ? 1 : 0
    stepSpider(sp, bl)
    spiderGait(sp, spose)
  }
  const WARM = 120000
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
  assert.ok(ds.every((d) => d.state === 5), 'the parade following')
  assert.ok(best < 24 * 1024, `allocated ${(best / 1024).toFixed(1)} kB over 10,000 frames`)
  t.diagnostic(`run 22 frame code: ${(best / 1024).toFixed(1)} kB allocated in 10,000 frames`)
})

// ── PART C ──────────────────────────────────────────────────────────────
// a long walk for the critters' tests: round the disc, with stops (seconds t → you)
function walkAt(t) {
  const tt = t % 40 > 33 ? Math.floor(t / 40) * 40 + 33 : t // (a 7 s stop every 40 s)
  const a = tt * 0.018
  const r = 75 + 60 * (0.5 - 0.5 * Math.cos(tt * 0.006))
  return { x: Math.sin(a) * r, z: Math.cos(a) * r, yaw: -a + Math.PI / 2 + 0.6 * Math.sin(tt * 0.2), still: tt !== t }
}

test('the dwarf parade: (Run 23: at his hangout, any time) he is usable; clicked he hops up, waves and follows; over a long walk every one stays out of every keep out (walls shut too), never under the center dot, sits when you stop, pops in near after a jump; never in a close view or the final shot; collected ones saved', async () => {
  const { FENCED, fenceAt, fenceBlockers, inWedge } = await import('../src/levels/gates/fences.js')
  const { createDwarf, collectLook, followDwarf, stepDwarf, dwarfPose } = await import('../src/world/dwarves.js')
  const { hangoutOf } = await import('../src/world/hangouts.js') // (Run 23: the little jesters at their hangouts)
  const { POSE } = await import('../src/world/critters.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { freshProgress, unlockAll, openFence, collectDwarf, serialize, parseSave, crewCount } = await import('../src/progress/progress.js')
  const D = config.dwarves
  // the save: (Run 23) a little jester can be collected any time, his gate open or not; collected ones kept
  let p = unlockAll(freshProgress())
  assert.ok(collectDwarf(p, 'H').crew.H, '(Run 23) before his gate opens too')
  p = collectDwarf(openFence(p, 'H'), 'H')
  assert.ok(p.crew.H && crewCount(p) === 1)
  const back = parseSave(serialize(p))
  assert.ok(back.crew.H && !back.crew.W, 'collected ones saved')
  // usable (Run 23: at his hangout, any time), not collected (Fences.jsx)
  const fj = read('src/world/Fences.jsx')
  assert.match(fj, /enabled: \(\) => it\.dwarf\.mesh\.visible && it\.dwarf\.d\.state === 0 && !live\.reading && !getProgress\(\)\.crew\?\.\[it\.key\]/)
  assert.match(fj, /reach: config\.interact\.reach/)
  assert.match(fj, /D\.mesh\.visible = !shot && !live\.reading && dd\.hidden === 0/, 'never in a close view or the final shot')
  // seven of them, collected one by one, follow you on a long walk with every other wall shut
  const shutP = unlockAll(freshProgress())
  const bl = [...allObstacles(), ...fenceBlockers(shutP)].filter((o) => Math.hypot(o.x, o.z) > 0.1 && (o.wedge === 1 || o.r < 20) && o.r !== config.fences.dwarfKeep && o.r !== config.dwarves.hangouts.keep) // (not the jumps' own circles on the jesters' spots; Run 23: nor at their hangouts)
  const ds = FENCED.map((k, i) => {
    const d = createDwarf(hangoutOf(k), D.styles[k]) // (Run 23: at his hangout)
    collectLook(d, i)
    return d
  })
  const pose = new Float32Array(POSE.length)
  // you walk for real (the walker: you never stand in a shut wall), steering after the long walk
  const { createWalker, stepWalker } = await import('../src/engine/fly.js')
  const me = createWalker(walkAt(0).x, walkAt(0).z)
  const keys = { f: false, jog: false }
  let underDot = 0
  let aimed = 0
  let sat = 0
  let pops = 0
  let hopped = 0
  const far = []
  for (let i = 0; i < 60 * 240; i++) {
    const t = i / 60
    const w = walkAt(t)
    me.dt = 1 / 60
    me.yaw = Math.atan2(-(w.x - me.x), -(w.z - me.z))
    keys.f = !w.still && Math.hypot(w.x - me.x, w.z - me.z) > 0.5
    keys.jog = keys.f
    stepWalker(me, keys, bl)
    if (i === 60 * 120) {
      pops = ds.reduce((a, d) => a + d.pops, 0)
      me.x = -me.x // (a jump across the disc)
      me.z = -me.z
    }
    const px = me.x
    const pz = me.z
    w.yaw = keys.f ? me.yaw : w.yaw
    const look = 7
    for (const d of ds) {
      d.px = px
      d.pz = pz
      d.pyaw = w.yaw
      d.eyeX = px
      d.eyeZ = pz
      d.lookX = px - Math.sin(w.yaw) * look
      d.lookZ = pz - Math.cos(w.yaw) * look
      d.alt = 0
      d.now = t
      d.dt = 1 / 60
      if (d.state < 4) stepDwarf(d)
      else followDwarf(d, bl)
      dwarfPose(d, pose)
      if (d.state === 4) hopped++
      if (d.state !== 5 || i % 10 !== 0) continue
      for (const b of bl) {
        if (b.wedge === 1) assert.ok(!inWedge(b, d.x, d.z, -0.01), 'never inside a shut wall')
        else assert.ok(Math.hypot(d.x - b.x, d.z - b.z) >= b.r - 1e-6, `never through a machine (${(b.r - Math.hypot(d.x - b.x, d.z - b.z)).toFixed(3)} m in, at ${t.toFixed(1)} s, r ${b.r}, pops ${d.pops})`)
      }
      assert.ok(Math.hypot(d.x, d.z) > config.world.gate.radius + config.player.gateClearance - 1e-6, 'off the column')
      // the dot: from your eyes along where you look, its first 7 m
      const vx = d.lookX - d.eyeX
      const vz = d.lookZ - d.eyeZ
      const tt = Math.max(0, Math.min(1, ((d.x - d.eyeX) * vx + (d.z - d.eyeZ) * vz) / (vx * vx + vz * vz)))
      aimed++
      if (Math.hypot(d.x - (d.eyeX + vx * tt), d.z - (d.eyeZ + vz * tt)) < 0.35) underDot++
      if (w.still && t % 40 > 38) sat += d.sit > 0.9 ? 1 : 0
      if (!(i >= 60 * 120 && i < 60 * 122)) far.push(Math.hypot(d.x - px, d.z - pz))
    }
  }
  assert.ok(hopped > 0, 'each hops up and waves first')
  assert.ok(ds.every((d) => d.state === 5), 'all seven follow')
  assert.ok(underDot / aimed < 0.003, `under the center dot ${(underDot / aimed * 100).toFixed(2)}% of the time`)
  assert.ok(sat > 7 * 6 * 0.8, 'they sit when you stop')
  assert.ok(ds.reduce((a, d) => a + d.pops, 0) > pops, 'after a jump they pop in near you')
  far.sort((a, b) => a - b)
  assert.ok(far[Math.floor(far.length * 0.95)] < 12, `the parade trails close behind you (95% within ${far[Math.floor(far.length * 0.95)].toFixed(1)} m)`)
})

test('the spider: modern gunmetal, 8 jointed legs, a lens cluster, a thin red laser from its top (purely visual), about 1.2 m tall and 2.4 m across, one SkinnedMesh drawn at the warm up; a real gait (two alternating sets of four, standing feet planted), its body bobbing', async () => {
  const { buildSpider, spiderBones, laserGeometry } = await import('../src/world/spiderParts.js')
  const { createSpider, stepSpider, spiderGait, SPOSE, LEGS, legRest } = await import('../src/world/spider.js')
  const { PART } = await import('../src/world/switchboardParts.js')
  const bones = spiderBones()
  const g = buildSpider(bones)
  g.computeBoundingBox()
  const bb = g.boundingBox
  assert.ok(bb.max.y > 1.05 && bb.max.y < 1.35, `${bb.max.y.toFixed(2)} m tall`)
  assert.ok(bb.max.x - bb.min.x > 2.2 && bb.max.x - bb.min.x < 2.6, `${(bb.max.x - bb.min.x).toFixed(2)} m across`)
  const parts = new Set(Array.from(g.attributes.aPart.array, (v) => Math.round(v)))
  assert.ok(parts.has(PART.gunmetal) && parts.has(PART.lens) && parts.has(PART.emitter), 'gunmetal plates, lenses, the laser emitter')
  assert.ok(!parts.has(PART.brass) && !parts.has(PART.polished), 'no brass: a sharp contrast with the steampunk')
  assert.ok(g.attributes.skinIndex && g.attributes.position.count < 12000, `${g.attributes.position.count} vertices`)
  const sj = read('src/world/Spider.jsx')
  assert.match(sj, /new SkinnedMesh\(buildSpider\(bones\), mat\)/)
  assert.match(sj, /mesh\.position\.set\(0, -50, 0\) \/\/ \(drawn under the sand at the warm up\)/)
  assert.match(read('src/world/World.jsx'), /<Spider progress=\{progress\} water=\{water\} \/>/)
  // its laser: thinner than the puzzle beams, never in the beam engine, lighting nothing
  assert.ok(config.spider.laser.width * 2 < config.beam.coreWidth, 'thinner than the puzzle beams')
  assert.doesNotMatch(read('src/beam/beam.js') + read('src/levels/act1.js') + read('src/levels/act2.js'), /spider/i)
  assert.doesNotMatch(sj, /addLights|lantern/i, 'it lights nothing')
  assert.equal(laserGeometry().index.count, 12)
  // its gait: walking along, standing feet stay planted, the two sets alternate (never both swinging), the body bobs
  const s = createSpider()
  s.x = 100
  s.z = 100
  s.tx = 0
  s.tz = 0
  const out = new Float32Array(SPOSE.length)
  const sets = Array.from({ length: LEGS }, (_, i) => legRest(i).set)
  assert.deepEqual(sets, [0, 1, 0, 1, 1, 0, 1, 0], 'left 1, right 2, left 3, right 4 together (and the others)')
  let planted = 0
  let slid = 0
  let bobs = new Set()
  let steps = 0
  const prev = { x: new Float64Array(LEGS), z: new Float64Array(LEGS), sw: new Uint8Array(LEGS) }
  for (let i = 0; i < 600; i++) {
    s.dt = 1 / 60
    s.now = i / 60
    s.px = 1000
    s.pz = 1000
    s.dwarfs = 0
    s.frozen = 0
    s.mode = 0
    s.tx = 0 // (it walks toward the Gate's edge)
    s.tz = 0
    stepSpider(s, [])
    spiderGait(s, out)
    steps += s.step
    const swinging = [0, 1].map((k) => sets.some((st, j) => st === k && s.swing[j] === 1))
    assert.ok(!(swinging[0] && swinging[1]), 'never both sets in the air')
    for (let j = 0; j < LEGS; j++) {
      if (i > 0 && prev.sw[j] === 0 && s.swing[j] === 0) {
        if (Math.hypot(s.fx[j] - prev.x[j], s.fz[j] - prev.z[j]) < 1e-9) planted++
        else slid++
      }
      prev.x[j] = s.fx[j]
      prev.z[j] = s.fz[j]
      prev.sw[j] = s.swing[j]
    }
    bobs.add(Math.round(out[SPOSE.bodyY] * 1000))
  }
  assert.equal(slid, 0, 'a standing foot never slides')
  assert.ok(planted > 1000 && steps > 10, `${steps} steps`)
  assert.ok(bobs.size > 10, 'its body bobs')
})

// (Run 23: the strength table is gone: its speed is the same at every jester count and its sensors weaken instead, test/run23.test.js; at 7 it is tame, not gone)
test('(Run 23) the spider\'s speed: faster than your walk, slower than the jog, the same with any number of jesters collected; at 7 tame for good (saved)', async () => {
  const S = config.spider
  const P = config.player
  assert.ok(S.huntSpeed > P.walkSpeed && S.huntSpeed < P.jogSpeed, 'Shift outruns it')
  assert.ok(S.huntSpeed < P.runSpeed * 0.6, 'Run outruns it easily')
  const { createSpider, stepSpider } = await import('../src/world/spider.js')
  const { freshProgress, unlockAll, openFence, collectDwarf, serialize, parseSave } = await import('../src/progress/progress.js')
  const { FENCED } = await import('../src/levels/gates/fences.js')
  // it really hunts at the same speed (on open sand, you in front of it, in range)
  for (const k of [0, 3, 6]) {
    const s = createSpider()
    s.x = 0
    s.z = 120
    let hv = 0
    for (let i = 0; i < 400; i++) {
      s.dt = 1 / 60
      s.now = i / 60
      s.px = 0
      s.pz = 120 - Math.min(S.detect.range[k] * 0.8, 40)
      s.dwarfs = k
      s.frozen = 0
      stepSpider(s, [])
      if (s.mode === 1 || s.mode === 3) hv = Math.max(hv, s.v[0]) // (hunting, or closing in to aim)
    }
    assert.ok(Math.abs(hv - S.huntSpeed) < 0.15, `${hv.toFixed(2)} m/s with ${k}`)
  }
  let p = unlockAll(freshProgress())
  for (const k of FENCED) p = collectDwarf(openFence(p, k), k)
  assert.ok(p.spider.tame, 'the 7th collected: tame for good')
  assert.ok(parseSave(serialize(p)).spider.tame, 'saved')
})

test('the spider keeps out over a long walk (the column and the Gate\'s area, every machine, every shut wall, every installation, the wall); it starts far on the north side; (Run 23: it pauses only for the big map and the Codex) it catches you (Run 23: its laser lock): a life, and it backs off at least 120 m out of your view; 3 lost: back at the start, the bulbs refilled', async () => {
  const { createSpider, stepSpider, spiderGait, SPOSE } = await import('../src/world/spider.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { fenceBlockers, inWedge } = await import('../src/levels/gates/fences.js')
  const { freshProgress, unlockAll, loseLife, refillLives } = await import('../src/progress/progress.js')
  const { START } = await import('../src/sectors/start.js')
  const S = config.spider
  const bl = [...allObstacles(), ...fenceBlockers(unlockAll(freshProgress()))].filter((o) => Math.hypot(o.x, o.z) > 0.1 && (o.wedge === 1 || o.r < 20))
  const s = createSpider()
  assert.ok(s.z < -100 && Math.hypot(s.x - START.x, s.z - START.z) > 300, 'it starts far from you, on the north side')
  const out = new Float32Array(SPOSE.length)
  let hunting = 0
  let catches = 0
  for (let i = 0; i < 60 * 900; i++) {
    const t = i / 60
    const w = walkAt(t)
    s.dt = 1 / 60
    s.now = t
    s.px = w.x
    s.pz = w.z
    s.pyaw = w.yaw
    s.dwarfs = 0
    s.frozen = 0
    stepSpider(s, bl)
    if (s.pd < S.drawRange) spiderGait(s, out)
    else s.feetOk = 0
    if (s.mode === 1 || s.mode === 3) hunting++ // (Run 23: hunting or aiming)
    if (s.caught === 1) {
      catches++
      const d = Math.hypot(s.x - w.x, s.z - w.z)
      assert.ok(d >= 120, `it backs off far: ${d.toFixed(0)} m`)
      const f = { x: -Math.sin(w.yaw), z: -Math.cos(w.yaw) }
      assert.ok(((s.x - w.x) * f.x + (s.z - w.z) * f.z) / d < Math.cos((90 * Math.PI) / 180) + 1e-6, 'out of your view')
    }
    assert.ok(Math.hypot(s.x, s.z) >= S.gateKeep + S.radius - 1e-6, 'never in the Gate\'s area')
    if (i % 4 === 0) for (const b of bl) {
      if (b.wedge === 1) assert.ok(!inWedge(b, s.x, s.z, -0.01), 'never inside a shut wall')
      else assert.ok(Math.hypot(s.x - b.x, s.z - b.z) >= b.r + S.radius - 1e-6, 'never through a machine or an installation')
    }
    assert.ok(Math.hypot(s.x, s.z) <= 220 - config.world.wallInset - S.radius + 1e-6, 'inside the wall')
  }
  assert.ok(hunting > 600, `it hunted you (${hunting} frames)`)
  assert.ok(catches >= 1, `it caught you ${catches} times (you only walk)`)
  // the freeze: in place, laser and all
  const f = createSpider()
  f.x = 0
  f.z = 120
  for (let i = 0; i < 30; i++) {
    f.dt = 1 / 60
    f.now = i / 60
    f.px = 0
    f.pz = 100
    f.frozen = 0
    stepSpider(f, [])
    spiderGait(f, out)
  }
  const at = [f.x, f.z, f.yaw, f.dotX, f.dotZ, f.phase]
  for (let i = 0; i < 120; i++) {
    f.dt = 1 / 60
    f.now = 1 + i / 60
    f.px = 0
    f.pz = 110 // (Run 23: in its lock's range: no lock while frozen)
    f.frozen = 1
    stepSpider(f, [])
    spiderGait(f, out)
    assert.equal(f.caught, 0)
  }
  assert.deepEqual([f.x, f.z, f.yaw, f.dotX, f.dotZ, f.phase], at, 'frozen in place, laser and all')
  assert.match(read('src/world/Spider.jsx'), /s\.frozen = live\.mapOpen \|\| live\.codexOpen \|\| shot \|\| st\.resetT > 0 \? 1 : 0/) // (Run 23: a close view or a hint card no longer)
  // the lives: 3, one a catch, refilled at the start
  let p = freshProgress()
  assert.equal(p.lives, 3)
  p = loseLife(loseLife(loseLife(p)))
  assert.equal(p.lives, 0)
  assert.equal(loseLife(p).lives, 0)
  p = refillLives(p)
  assert.equal(p.lives, 3)
  const sj = read('src/world/Spider.jsx')
  assert.match(sj, /live\.teleport = \{ x: START\.x, z: START\.z, yaw: START\.yaw \}\n        updateProgress\(refillLives\)/, 'set back at the start, the bulbs refilled')
  const lv = read('src/codex/Lives.jsx')
  assert.match(lv, /life-bulb/)
  assert.doesNotMatch(lv.replace(/\/\/.*$/gm, '').replace(/className="[^"]*"/g, ''), />[A-Za-z]{3,}</, 'no words')
})

test('the rabbit: one new hint (Run 23: near a little jester at his hangout) before he is collected (under 20 words, never an answer); the dev panel\'s spider switch; ?perf\'s spider line', async () => {
  const { hintFor, DWARF_HINT } = await import('../src/progress/hints.js')
  const { hangoutOf } = await import('../src/world/hangouts.js')
  const { freshProgress, unlockAll, collectDwarf } = await import('../src/progress/progress.js')
  assert.ok(DWARF_HINT.split(/\s+/).length < 20 && !/\d/.test(DWARF_HINT))
  const p = freshProgress() // (Run 23: by his hangout, his gate open or not; no puzzle to do there, whose own hint would win)
  void unlockAll
  const seat = hangoutOf('A')
  const seen = new Map()
  assert.equal(hintFor(p, seat.x + 2, seat.z, seen).text, DWARF_HINT, 'near him: he is the hint')
  assert.notEqual(hintFor(p, seat.x + 2, seat.z, seen).text, DWARF_HINT, 'once a visit')
  assert.notEqual(hintFor(collectDwarf(p, 'A'), seat.x + 2, seat.z, new Map()).text, DWARF_HINT, 'collected: no more')
  assert.ok(read('TEST_GUIDE.md').includes(DWARF_HINT), 'in TEST_GUIDE.md 7b')
  assert.match(read('src/DevPanel.jsx'), /spider off' : 'spider on'/)
  assert.match(read('src/engine/PerfMeter.jsx'), /`spider: \$\{live\.spider\.state\}/)
})

test('the walkthrough: (Run 23: 55) steps from a fresh game to won (each little jester collected by his own step; the spider tame at the end), the held loop home and locked after every step; version 12 saves carry over (none collected, 3 lives)', async () => {
  const { STEPS, runNextStep, nextStep } = await import('../src/dev/walkthrough.js')
  const { FENCED } = await import('../src/levels/gates/fences.js')
  const { freshProgress, serialize, parseSave, crewCount } = await import('../src/progress/progress.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { doNextStep } = await import('../src/dev/nextStep.js')
  const { getProgress, resetProgress } = await import('../src/progress/store.js')
  const { machine, stepMachine, syncMachine } = await import('../src/levels/act1.js')
  const { endsIn } = await import('../src/beam/beam.js')
  assert.equal(STEPS.length, 55) // (Run 23: 55: each gate's little jester his own step just after it, the ride last)
  const obs = allObstacles()
  let p = freshProgress()
  for (let i = 0; i < STEPS.length; i++) {
    const r = runNextStep(p, obs)
    if (r.step.dwarf) assert.ok(r.p.crew[r.step.dwarf], `${r.step.name}: collected`)
    p = r.p
  }
  assert.equal(nextStep(p), null)
  assert.ok(p.gate.won && crewCount(p) === FENCED.length && p.spider.tame, 'won, all 7 collected, the spider tame') // (Run 23: tame, not gone)
  resetProgress()
  for (let n = 1; n <= STEPS.length; n++) {
    assert.equal(doNextStep()?.n, n)
    syncMachine(machine, getProgress())
    for (let f = 0; f < 3; f++) {
      machine.dt = 1 / 60
      stepMachine(machine)
    }
    if (getProgress().act1.loop) assert.ok(machine.locked && endsIn(machine.trace, 'switchboard'), `step ${n}: the loop home and locked`)
  }
  assert.ok(getProgress().spider.tame) // (Run 23)
  resetProgress()
  // a version 12 save (Run 21) made mid game: carried over, none collected, 3 lives
  let q = freshProgress()
  while (nextStep(q).name !== 'Doors') q = runNextStep(q, obs).p
  const v12 = JSON.parse(serialize(q))
  v12.v = 12
  delete v12.crew
  delete v12.lives
  delete v12.spider
  const b = parseSave(JSON.stringify(v12))
  assert.ok(b && b.v === 14 && crewCount(b) === 0 && b.lives === 3 && !b.spider.tame) // (Run 23: into version 14)
  assert.deepEqual(b.sectors, q.sectors)
  assert.equal(nextStep(b).name, 'The drummer (a little jester)') // (Run 23: none collected: the first little jester comes first)
  assert.equal(STEPS.find((s) => !s.done(b) && !s.dwarf).name, 'Doors')
  assert.equal(config.save.version, 14) // (Run 23)
})

test('the warm up covers the spider, its laser, the walls and the studs: their programs built and their textures (the spider\'s bone texture) uploaded under the black, nothing late', async () => {
  const { fakeGL } = await import('./helpers/fakeGL.js')
  const THREE = await import('three')
  const { warmScene } = await import('../src/engine/warmup.js')
  const { makeWaterUniforms } = await import('../src/world/shaders.js')
  const { skinnedMaterial, pieceMaterial } = await import('../src/world/switchboardMaterials.js')
  const { buildSpider, spiderBones, laserGeometry, spiderLaserMaterial } = await import('../src/world/spiderParts.js')
  const { buildWalls, buildStuds, wallMaterial } = await import('../src/world/wallParts.js')
  const { LIGHT_UNIFORMS } = await import('../src/world/lights.js')
  const { BONE } = await import('../src/world/spider.js')
  const { gl } = fakeGL({ uniforms: true })
  const canvas = { width: 1, height: 1, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => gl }
  const r = new THREE.WebGLRenderer({ canvas, context: gl })
  const water = makeWaterUniforms()
  const scene = new THREE.Scene()
  const bones = spiderBones()
  const mesh = new THREE.SkinnedMesh(buildSpider(bones), skinnedMaterial(water))
  mesh.add(bones[BONE.root])
  mesh.updateMatrixWorld(true)
  mesh.bind(new THREE.Skeleton(bones))
  mesh.position.set(0, -50, 0)
  scene.add(mesh)
  const laser = new THREE.Mesh(laserGeometry(), spiderLaserMaterial(water, LIGHT_UNIFORMS.uWorldTime))
  laser.frustumCulled = false
  scene.add(laser)
  const walls = new THREE.Mesh(buildWalls(), wallMaterial(water))
  walls.visible = false
  scene.add(walls)
  const studs = new THREE.Mesh(buildStuds(), pieceMaterial(water))
  studs.visible = false
  scene.add(studs)
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 400)
  camera.position.set(0, 1.7, 10)
  camera.updateMatrixWorld()
  const w = warmScene(r, scene, camera)
  await w.promise
  w.draw()
  w.restore()
  assert.ok(mesh.skeleton.boneTexture, "the spider's bone texture made under the black")
  const before = r.info.programs.length
  const tex = r.info.memory.textures
  walls.visible = studs.visible = true
  r.render(scene, camera)
  assert.equal(r.info.programs.length, before, 'nothing compiles later')
  assert.equal(r.info.memory.textures, tex, 'nothing uploads later')
  assert.ok(before >= 4, `${before} programs`)
})
