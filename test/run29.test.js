// Run 29's tests. Part A: the beams (the spider's soft red beam toward you, its red lenses; one beam look for every laser).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import config from '../src/game.config.js'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8')
const code = (f) => read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')

async function keepOuts(p = {}) {
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { fenceBlockers } = await import('../src/levels/gates/fences.js')
  return [...allObstacles().filter((o) => Math.hypot(o.x, o.z) > 0.1 && o.r < 20), ...fenceBlockers(p)]
}

// ── PART A: THE BEAMS ───────────────────────────────────────────────────
test('Run 29 A: the spider\'s red dot is gone (its sprite, its config, its code)', () => {
  assert.equal(config.spider.dot, undefined, 'config.spider.dot gone')
  const jsx = code('src/world/Spider.jsx')
  const js = code('src/world/spider.js')
  assert.ok(!/\bdot\b|createDot|spiderDot|glowGeo|spot/.test(jsx), 'no dot in Spider.jsx')
  assert.ok(!/createDot|spiderDot|\(\)\.dot|D\.ahead|D\.lift/.test(js), 'no dot in spider.js')
  // one sprite only: its lenses' glow (the hit glow's program); one strip: its beam
  assert.equal((jsx.match(/beamMaterial\(/g) || []).length, 1, 'one sprite: its lenses\' glow')
  assert.equal((jsx.match(/laserGeometry\(1\)/g) || []).length, 1, 'one strip: its beam')
})

test('Run 29 A: the spider\'s beam: from its main lens toward your chest (1.2 m over your feet), ending 0.8 m short of it, never into your eyes; walking, jogging, running and flying', async () => {
  const { createWalker, stepWalker } = await import('../src/engine/fly.js')
  const { createSpider, spiderBeam, createBeam } = await import('../src/world/spider.js')
  const { sandAt } = await import('../src/world/drifts.js')
  const B = config.spider.beam
  assert.equal(B.chest, 1.2)
  assert.equal(B.short, 0.8)
  const s = createSpider()
  const d = createBeam()
  const keys = { f: true, b: false, l: false, r: false, jog: false, fly: false }
  for (const [mode, jog, run, fly] of [['walk', false, 0, 0], ['jog', true, 0, 0], ['run', true, 1, 0], ['fly', false, 1, 1]]) {
    const w = createWalker(30, 150)
    w.run = run
    w.fly = fly
    w.yaw = 0.7
    keys.jog = jog
    let worst = 0
    let eyes = Infinity
    for (let i = 0; i < 30 * 8; i++) {
      w.dt = 1 / 30
      w.hold = fly
      if (fly && i === 1) w.jump = 1
      stepWalker(w, keys, [])
      // the spider 20 m off to one side, its lens up at its head, watching you
      s.eyeX = w.x + 20
      s.eyeY = sandAt(w.x + 20, w.z + 4) + 1.0
      s.eyeZ = w.z + 4
      s.watchK = 1
      d.px = w.x
      d.pz = w.z
      d.alt = w.alt
      d.dt = 1 / 30
      spiderBeam(s, d, [])
      const feet = sandAt(w.x, w.z) + w.alt
      const cx = w.x
      const cy = feet + B.chest
      const cz = w.z
      assert.equal(d.hit, 0)
      assert.ok(d.ax === s.eyeX && d.ay === s.eyeY && d.az === s.eyeZ, 'from its lens')
      // its end: on the line to your chest, 0.8 m short of it
      const toEnd = Math.hypot(cx - d.bx, cy - d.by, cz - d.bz)
      const full = Math.hypot(cx - d.ax, cy - d.ay, cz - d.az)
      const along = Math.hypot(d.bx - d.ax, d.by - d.ay, d.bz - d.az)
      worst = Math.max(worst, Math.abs(toEnd - B.short), Math.abs(along + toEnd - full))
      // never into your eyes: the nearest its end comes to your eyes
      eyes = Math.min(eyes, Math.hypot(w.x - d.bx, feet + config.player.eyeHeight - d.by, w.z - d.bz))
    }
    assert.ok(worst < 1e-6, `${mode}: it ends 0.8 m short of your chest, on the line to it (off by ${worst})`)
    assert.ok(eyes > 0.75, `${mode}: never into your eyes (its end at least ${eyes.toFixed(2)} m from them)`)
    if (mode === 'fly') assert.ok(w.alt > 1, 'flying: it still aims at your chest, up in the water')
  }
})

test('Run 29 A: the spider\'s beam shows only while it watches you (fading in and out, no pop), a little stronger than Run 27\'s; hidden in the final shot and when off', async () => {
  const { createSpider, spiderBeam, createBeam } = await import('../src/world/spider.js')
  const B = config.spider.beam
  const s = createSpider()
  const d = createBeam()
  s.eyeX = 0
  s.eyeY = 1
  s.eyeZ = 120
  d.px = 0
  d.pz = 140
  d.alt = 0
  d.dt = 1 / 30
  assert.equal(d.k, 0, 'dark at first')
  s.watchK = 0
  for (let i = 0; i < 60; i++) spiderBeam(s, d, [])
  assert.equal(d.k, 0, 'roaming: dark')
  let jump = 0
  let last = d.k
  for (let i = 0; i < 90; i++) {
    s.watchK = Math.min(1, i / 30) // (its watching eases in)
    spiderBeam(s, d, [])
    jump = Math.max(jump, Math.abs(d.k - last))
    last = d.k
  }
  assert.ok(d.k > 0.95, `watching: lit (${d.k.toFixed(2)})`)
  assert.ok(jump < 0.15, `no pop (the most it changed in a frame: ${jump.toFixed(3)})`)
  for (let i = 0; i < 120; i++) {
    s.watchK = Math.max(0, 1 - i / 30)
    spiderBeam(s, d, [])
  }
  assert.ok(d.k < 0.01, 'it looked away: dark again')
  assert.ok(B.strength > 0.32 && B.width > 0.03 && B.glow > 0.55, 'a little stronger than Run 27\'s (0.32, 3 cm, 0.55)')
  const jsx = read('src/world/Spider.jsx')
  assert.match(jsx, /m\.visible = near && !shot/, 'hidden in the final shot and when off (shown is 0 then)')
  assert.match(jsx, /if \(ray\.beam\) ray\.beam\.visible = m\.visible && ray\.d\.k > 0\.004/)
  assert.match(jsx, /u\.uStrength\.value = Bm\.strength \* d\.k/)
  assert.ok(!/addLights|LIGHT_UNIFORMS|spark|chime|deepTone|ring\(/.test(code('src/world/Spider.jsx')), 'no light slot, no sparks, no tone')
  assert.ok(!/spider/.test(code('src/progress/progress.js')), 'never saved')
})

test('Run 29 A: the spider\'s beam is stopped by a machine, the Gate column or a shut wall between', async () => {
  const { createSpider, spiderBeam, createBeam } = await import('../src/world/spider.js')
  const { FENCED, fenceShut, wedgeOf, wedgeZone } = await import('../src/levels/gates/fences.js')
  const { BRANCH_IDS } = await import('../src/beam/branch.js')
  const B = config.spider.beam
  const s = createSpider()
  const d = createBeam()
  d.dt = 1 / 30
  d.alt = 0
  // a machine between
  d.px = 0
  d.pz = 150
  s.eyeX = 0
  s.eyeY = 1
  s.eyeZ = 120
  spiderBeam(s, d, [{ x: 0, z: 135, r: 1.5 }])
  assert.equal(d.hit, 1)
  assert.ok(Math.abs(d.bz - (135 - 1.5 - B.back)) < 0.02 && Math.abs(d.bx) < 1e-9, `on the machine's near side (${d.bz.toFixed(2)})`)
  // the Gate column between
  d.px = 0
  d.pz = -20
  s.eyeX = 0
  s.eyeZ = 20
  spiderBeam(s, d, [])
  assert.equal(d.hit, 1, 'the column stops it')
  assert.ok(d.bz > config.world.gate.radius - 0.01 && d.bz < config.world.gate.radius + 0.2, `on the column (${d.bz.toFixed(2)})`)
  // a shut wall between
  const zn = FENCED.filter((k) => fenceShut({}, k)).map((k) => wedgeZone(wedgeOf(BRANCH_IDS[k]), 0, 0))[3]
  const bl = await keepOuts({})
  const a = Math.atan2(zn.x, zn.z)
  d.px = Math.sin(a) * (zn.sIn - 3)
  d.pz = Math.cos(a) * (zn.sIn - 3)
  s.eyeX = Math.sin(a) * (zn.sOut + 3)
  s.eyeZ = Math.cos(a) * (zn.sOut + 3)
  spiderBeam(s, d, bl)
  assert.equal(d.hit, 1, 'the wall stops it')
  assert.ok(Math.abs(Math.hypot(d.bx, d.bz) - zn.sOut) < 0.2, `on the wall's outer seam (${Math.hypot(d.bx, d.bz).toFixed(2)} m, seam ${zn.sOut} m)`)
})

test('Run 29 A: the spider\'s lenses (the sprite and their glint) glow a soft red, not cold blue; its plates\' rim stays a faint cold light', async () => {
  const { Color } = await import('three')
  for (const [name, hex] of [['lensGlow.color', config.spider.lensGlow.color], ['look.eye', config.spider.look.eye]]) {
    const c = new Color(hex)
    assert.ok(c.r > 0.9 && c.r > c.g * 2 && c.r > c.b * 2, `${name} soft red (${hex})`)
  }
  assert.ok(config.spider.look.rimK < 0.2)
})

test('Run 29 A: one look for every beam: the held loop, the branch, the finale beam and the spider\'s beam share the laser shader and config.beam.shaft (Laser.jsx beamLook); the shaft stronger, fuller and wider than Run 26\'s, still soft and round, no flicker; in clear water only the core and glow', async () => {
  const { shaftAt } = await import('../src/world/laserStrips.js')
  const S = config.beam.shaft
  const L = read('src/world/Laser.jsx')
  assert.match(L, /export function beamLook\(u, k = 1, wk = 1\)/)
  assert.match(read('src/world/Spider.jsx'), /beamLook\(u, Bm\.shaft, Bm\.shaftWidth\)/, 'the spider\'s at its share')
  // the finale beam: the same laser material and its shaft (config.beam.shaft), its own warm white gold
  const F = read('src/world/Finale.jsx')
  assert.match(F, /const mat = laserMaterial\(water\)/)
  assert.ok(!/uShaft/.test(F), 'the finale beam keeps the shared shaft (one look)')
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
  const [gr, gg, gb] = hex(config.finale.beamColor)
  assert.ok(gr > 0.9 && gg > 0.8 && gb > 0.6 && gb < gg, 'warm white gold')
  // stronger and fuller, wider
  assert.ok(S.strength > 1.1 && S.halo > 0.6 && S.core > 0.13 && S.soft > 0.3, 'stronger and wider than Run 26 (1.1, 0.6 m, 0.13, 0.3)')
  // Run 26's numbers, for a side by side
  const old = { ...S }
  const at = (r, d = 20, sinA = 1, b = 0.7) => shaftAt(r, d, sinA, b)
  const now0 = at(0)
  const now5 = at(0.5)
  Object.assign(S, { strength: 1.1, halo: 0.6, core: 0.13, soft: 0.3, coreShare: 0.6, fogLeft: 0.22 })
  const was0 = at(0)
  const was5 = at(0.5)
  Object.assign(S, old)
  assert.ok(now0 > was0 * 1.3, `brighter at the beam in a bank (${was0.toFixed(2)} → ${now0.toFixed(2)})`)
  assert.ok(now5 > was5 * 3, `fuller half a meter off it (${was5.toFixed(3)} → ${now5.toFixed(3)})`)
  // still soft and round: falling smoothly from the beam, no hard tube edge
  let prev = at(0)
  let steepest = 0
  for (let r = 0.02; r <= S.halo; r += 0.02) {
    const v = at(r)
    assert.ok(v <= prev + 1e-12, 'falling off across')
    steepest = Math.max(steepest, prev - v)
    prev = v
  }
  assert.ok(steepest < now0 * 0.12, `soft: no step across it bigger than ${(steepest / now0).toFixed(2)} of its middle`)
  assert.ok(at(S.halo * 0.5) < now0 * 0.5, 'round: brightest at the beam, never a flat tube')
  assert.equal(shaftAt(0, 20, 1, 0), 0, 'clear water: no shaft')
  const shaft = L.slice(L.indexOf('// (Run 25) THE SHAFT'), L.indexOf('gl_FragColor = vec4(col, 1.0);'))
  assert.ok(!/uTime|sin\(/.test(shaft), 'no flicker')
  // the beam engine, its heights and the light slots unchanged
  assert.equal(config.switchboard.emitter.height, 1.92)
  assert.equal(config.finale.beamY, 4.52)
  assert.equal(config.branch.maxLegs, 36)
})
