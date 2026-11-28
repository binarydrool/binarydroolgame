// RUN 22's TESTS: the loading animation, the south start and the warm up.
// (Run 24: the walls of light, their keep outs and draining, the dwarf
// parade, the hunting spider and the 3 lives are gone, and their tests with
// them; every step reachable on foot is now run24.test.js's, with no walls.)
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

test('the start: on open sand near the far south wall (200 to 210 m out), at least 20 m from every pad, beam leg, surge path and installation, far from every gated sector\'s seams, facing north toward the Gate; its view kept clear; the Gate spot\'s rules, the jar, the Workbench and the processor unchanged', async () => {
  const { START, inStartView } = await import('../src/sectors/start.js')
  const { keepOffLegs, propPlan } = await import('../src/world/props.js')
  const { legDistance } = await import('../src/beam/legs.js')
  const { padCenter, groundAt } = await import('../src/world/ground.js')
  const { installPlan } = await import('../src/world/installs.js')
  const { FOOTPRINTS } = await import('../src/world/drifts.js')
  const { fenceLineDistance } = await import('../src/levels/gates/fences.js')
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
  assert.ok(fenceLineDistance(START.x, START.z) > 20, "far from every gated sector's seams") // (Run 24: was outside every fence)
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

// ── PART C ──────────────────────────────────────────────────────────────
test('the warm up covers the spider (Run 24: no laser, no walls): its program built and its bone texture uploaded under the black, nothing late', async () => {
  const { fakeGL } = await import('./helpers/fakeGL.js')
  const THREE = await import('three')
  const { warmScene } = await import('../src/engine/warmup.js')
  const { makeWaterUniforms } = await import('../src/world/shaders.js')
  const { skinnedMaterial } = await import('../src/world/switchboardMaterials.js')
  const { buildSpider, spiderBones } = await import('../src/world/spiderParts.js')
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
  mesh.visible = false
  scene.add(mesh)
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
  mesh.visible = true
  mesh.position.set(0, 0, 0)
  r.render(scene, camera)
  assert.equal(r.info.programs.length, before, 'nothing compiles later')
  assert.equal(r.info.memory.textures, tex, 'nothing uploads later')
  assert.ok(before >= 1, `${before} programs`)
  assert.ok(!fs.existsSync(path.join(ROOT, 'src/world/wallParts.js')) && !fs.existsSync(path.join(ROOT, 'src/levels/gates/walls.js')) && !read('src/world/shaderNames.js').includes('wall'), 'no walls left in the warm up or the shader names')
})
