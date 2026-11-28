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

// a CSS rule's body (the first rule with exactly this selector)
const block = (css, sel) => {
  const i = css.indexOf(`${sel} {`)
  assert.ok(i >= 0, `the rule ${sel}`)
  return css.slice(i, css.indexOf('}', i))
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

// ── PART B: THE CODEX ───────────────────────────────────────────────────
test('Run 29 B: the Codex in our brass and glass: smoked glass in a riveted brass frame with filigree corners and a warm inner glow, its title in brass small caps, gold serif text, brass tabs (the current one lit), brass buttons, the drawings in warm gold lines; no parchment', () => {
  const css = read('src/styles.css')
  const jsx = read('src/codex/Codex.jsx')
  assert.match(jsx, /<div className="codex-book brass-panel"/, 'the hint card\'s panel (smoked glass, rivets, warm inner glow)')
  assert.match(jsx, /className=\{`hint-corner codex-corner is-\$\{c\}`\}/, 'its filigree corners')
  assert.match(jsx, /<h2>The Codex<\/h2>/, 'its title: .brass-panel h2 (brass small caps)')
  assert.match(jsx, /className=\{`brass-button codex-tab\$\{i === page \? ' is-here' : ''\}`\}/, 'brass tabs')
  assert.ok(/background: linear-gradient\(180deg, #fff0c4, #e2b45e/.test(block(css, '.codex-tabs button.brass-button.is-here')), 'the current tab lit')
  for (const b of ['codex-turn', 'codex-close', 'codex-sheet-button']) assert.ok(new RegExp(`brass-button[^"]*${b}|${b}[^"]*brass-button`).test(jsx), `${b}: a brass button`)
  assert.ok(/color: var\(--gold-ink\)/.test(block(css, '.codex-book.brass-panel')) && /font-family: var\(--serif\)/.test(block(css, '.codex-book.brass-panel')), 'the warm gold serif')
  assert.ok(/stroke: #e9c27a/.test(block(css, '.fig-circuit')), 'circuit drawings in warm gold lines')
  assert.ok(/border: 1px solid rgba\(240, 207, 134/.test(block(css, '.fig-table th,\n.fig-table td')), 'tables in gold lines')
  // no parchment anywhere in the Codex
  const codexCss = css.slice(css.indexOf('/* ── (Run 16) THE CODEX'), css.indexOf('/* ── (Run 16) THE CHEAT SHEET'))
  assert.ok(!/--paper|#efe2c2|#d9c79c|Caveat|--ink-brown/.test(codexCss + jsx), 'no parchment, no paper colors, no handwriting title')
  // the cheat sheet's window and buttons match; the printed page stays dark ink on white
  const S = read('src/codex/CheatSheet.jsx')
  assert.ok(S.includes('<div className="sheet-bar brass-panel">') && (S.match(/className="brass-button"/g) ?? []).length === 2)
  assert.ok(/background: #fffdf6;/.test(block(css, '.cheat-sheet')) && /color: #1d140c;/.test(block(css, '.cheat-sheet')))
})

test('Run 29 B: every entry numbered in play order (1 to 44), with its own name and its place as the map has it ("Ring 1 · slice 1"); gate machines "a gate machine by the amber wall" in their act\'s color word, each just before its lesson; the extras say where to look', async () => {
  const { ALL, codexPages, entryView, placeOf, GATE_ENTRIES } = await import('../src/progress/codex.js')
  const { makeSectors } = await import('../src/sectors/sectors.js')
  const { freshProgress } = await import('../src/progress/progress.js')
  const { FENCE_SECTORS } = await import('../src/levels/gates/index.js')
  assert.equal(ALL.length, 44)
  assert.deepEqual(ALL.map((e) => e.n), Array.from({ length: 44 }, (_, i) => i + 1), 'numbered 1 to 44 in order')
  // play order: by act, then by lesson; a gate machine just before its lesson (its wall stands until it is solved)
  for (let i = 1; i < ALL.length; i++) assert.ok(ALL[i].page > ALL[i - 1].page || ALL[i].lesson > ALL[i - 1].lesson, `${ALL[i].name} after ${ALL[i - 1].name}`)
  const at = (name) => ALL.find((e) => e.name === name).n
  for (const g of GATE_ENTRIES) {
    const lesson = ALL.find((e) => !e.extra && e.sector === FENCE_SECTORS[g.gate])
    assert.equal(g.n, lesson.n - 1, `${g.name} just before ${lesson.name}`)
  }
  assert.ok(at('The Switchboard') === 1 && at('The Gate') === 44)
  // places, as the map's sectors have them
  const sectors = makeSectors()
  for (const e of ALL) {
    const s = sectors.find((x) => x.id === e.sector)
    assert.equal(placeOf(e.sector), s.ring === 0 ? 'the Gate' : `Ring ${s.ring} · slice ${s.slice}`)
  }
  assert.equal(placeOf(1), 'Ring 1 · slice 1')
  // where to look: the gates by their act's colored wall, the stones, the second byte, the held loop
  const words = { 2: 'amber', 3: 'emerald', 4: 'violet', 5: 'ice blue' }
  for (const g of GATE_ENTRIES) assert.equal(g.where, `a gate machine by the ${words[g.page + 1]} wall`)
  assert.equal(GATE_ENTRIES.find((g) => g.gate === 'H').where, 'a gate machine by the amber wall')
  const where = (name) => ALL.find((e) => e.name === name).where
  assert.equal(where('The Run Stone'), 'a carved stone near First Words')
  assert.equal(where('The Wing Stone'), 'a carved stone by The Vault')
  assert.equal(where('The second byte'), "the Switchboard's second byte")
  assert.equal(where('The loop'), 'the held loop')
  // every entry always shows its name and place, even unsolved
  const fresh = freshProgress()
  const views = codexPages(fresh).flatMap((p) => p.entries)
  assert.equal(views.length, 44)
  for (const v of views) {
    assert.ok(v.name && v.place && v.n >= 1, `${v.n}: its name and place`)
    assert.equal(v.status, 'not yet solved')
  }
  assert.equal(entryView(fresh, ALL[0]).name, 'The Switchboard')
})

test('Run 29 B: never an answer before it is solved (checked against the real answers); solved, its real name, its line and its drawing', async () => {
  const { ALL, codexPages, entryView } = await import('../src/progress/codex.js')
  const { freshProgress } = await import('../src/progress/progress.js')
  const { ANSWERS, skipToAct4 } = await import('../src/levels/act2.js')
  const { PUZZLES } = await import('../src/levels/gates/index.js')
  const SB = await import('../src/levels/switchboard.js')
  const Pu = await import('../src/levels/pulley.js')
  const Ws = await import('../src/levels/wingStone.js')
  const Rs = await import('../src/levels/runStone.js')
  const Pr = await import('../src/levels/processor.js')
  // every answer, in every form it might show
  const forms = new Set()
  const num = (n) => {
    if (n >= 10) forms.add(String(n))
    if (n >= 16) forms.add(n.toString(16).toUpperCase())
    forms.add(n.toString(2).padStart(8, '0'))
    if (n < 32) forms.add(n.toString(2).padStart(4, '0'))
  }
  const any = (v) => (typeof v === 'number' ? num(v) : typeof v === 'string' ? v.length > 1 && forms.add(v) : Array.isArray(v) || ArrayBuffer.isView(v) ? [...v].forEach(any) : v && typeof v === 'object' ? Object.values(v).forEach(any) : null)
  any(ANSWERS)
  for (const P of Object.values(PUZZLES)) any(P.ANSWER)
  any([SB.BYTE, SB.BYTE2, Pu.GOAL, Ws.GOAL, Rs.MESSAGE, Pr.GOAL, Pr.ANSWER])
  // ...and every entry's own real name, line and drawing
  for (const e of ALL) {
    forms.add(e.real)
    forms.add(e.text)
    const f = e.figure
    // (its cells with a number in them: the drawing's bytes and sums; its plain words like "byte" or "does" are labels)
    const cell = (c) => String(c).length > 1 && /\d/.test(String(c)) && forms.add(String(c))
    if (f?.rows) for (const r of f.rows) for (const c of r) cell(c)
    if (f?.head) for (const c of f.head) cell(c)
  }
  for (const p of [freshProgress(), skipToAct4(freshProgress())]) {
    for (const v of codexPages(p).flatMap((g) => g.entries)) {
      if (v.earned) continue
      assert.ok(v.real === null && v.text === null && v.figure === null, `${v.name}: nothing of its lesson`)
      const shown = [v.name, v.place, v.where, v.status].filter(Boolean).join(' | ')
      for (const a of forms) assert.ok(!shown.includes(a), `${v.n} ${v.name}: shows "${a}" (${shown})`)
    }
  }
  // solved: its real name, its line and its drawing
  const all = { ...freshProgress(), codex: ALL.map((e) => e.id) }
  for (const e of ALL) {
    const v = entryView(all, e)
    assert.ok(v.earned && v.real === e.real && v.text === e.text && v.figure === e.figure && v.status === null)
  }
  // Codex.jsx draws only the view (never the entry table)
  const jsx = code('src/codex/Codex.jsx')
  assert.ok(!/ENTRIES|EXTRAS|\.lesson\b/.test(jsx), 'it reads only entryView')
  assert.match(jsx, /\{e\.earned \? \(/)
})

test('Run 29 B: the Codex\'s foot ("solved N of 44", "gems N of 7", the page arrows, "make a cheat sheet", "close") and its help line', () => {
  const jsx = read('src/codex/Codex.jsx')
  assert.match(jsx, /solved \{got\} of \{ALL\.length\}/)
  assert.match(jsx, /gems \{progress\.gems\} of \{config\.map\.gems\}/)
  assert.match(jsx, /aria-label="the page before"/)
  assert.match(jsx, /aria-label="the next page"/)
  assert.match(jsx, /make a cheat sheet/)
  assert.match(jsx, />\s*close\s*</)
  assert.match(jsx, /<p className="codex-help">C or Esc closes · arrows turn pages<\/p>/)
  assert.equal(config.map.gems, 7)
})

// ── PART C: THE MUSIC ───────────────────────────────────────────────────
// a stand-in Web Audio and audio element: the element's time moves only when the test moves it (advance), firing
// timeupdate and, at its end, ended; a piece is fetched only when it is played or loaded (preload 'auto')
function musicEnv(lengths) {
  const env = { els: [], fetched: [], t: 0, block: false }
  class Param {
    constructor(v) {
      this.value = v
      this.events = []
    }
    setValueAtTime(v, t) {
      this.value = v
      this.events.push(['set', v, t])
    }
    linearRampToValueAtTime(v, t) {
      this.events.push(['ramp', v, t])
    }
    cancelScheduledValues() {}
    exponentialRampToValueAtTime() {}
  }
  class Node {
    constructor() {
      this.outs = []
      this.gain = new Param(1)
      this.frequency = new Param(440)
      this.Q = new Param(1)
    }
    connect(n) {
      this.outs.push(n)
      return n
    }
    disconnect() {}
    start() {}
    stop() {}
  }
  const ctx = {
    state: 'running',
    get currentTime() {
      return env.t
    },
    destination: new Node(),
    createGain: () => new Node(),
    createOscillator: () => new Node(),
    createBufferSource: () => new Node(),
    createBiquadFilter: () => new Node(),
    createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }),
    createMediaElementSource: () => new Node(),
    resume() {},
  }
  class El {
    constructor() {
      this.paused = true
      this.currentTime = 0
      this.duration = NaN
      this.preload = 'auto'
      this._src = ''
      this.on = {}
      env.els.push(this)
    }
    set src(v) {
      this._src = v
      this.duration = NaN
      this.currentTime = 0
    }
    get src() {
      return this._src
    }
    addEventListener(k, f) {
      ;(this.on[k] ??= []).push(f)
    }
    fire(k) {
      for (const f of this.on[k] ?? []) f()
    }
    fetch() {
      if (!env.fetched.includes(this._src)) env.fetched.push(this._src)
      if (Number.isNaN(this.duration)) {
        this.duration = lengths[this._src]
        this.fire('loadedmetadata')
      }
    }
    load() {
      if (this.preload === 'auto') this.fetch()
    }
    play() {
      if (env.block) return Promise.reject(new Error('NotAllowedError'))
      this.fetch()
      if (this.paused) {
        this.paused = false
        this.fire('playing')
      }
      return Promise.resolve()
    }
    pause() {
      this.paused = true
    }
  }
  // moves time on by `s` seconds in steps of `dt` (a timeupdate a step for each playing element)
  env.advance = (s, dt = 0.25, each = null) => {
    for (let k = 0; k < Math.round(s / dt); k++) {
      env.t += dt
      for (const el of env.els.filter((e) => !e.paused)) {
        el.currentTime = Math.min(el.duration, el.currentTime + dt)
        el.fire('timeupdate')
        if (el.currentTime >= el.duration && !el.paused) {
          el.paused = true
          el.fire('ended')
        }
      }
      each?.()
    }
  }
  const store = new Map()
  env.store = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) }
  env.raw = store
  return { env, ctx, El, Node }
}
const TEST_PIECES = [
  { src: 'audio/p-01.m4a', seconds: 60.5 },
  { src: 'audio/p-02.m4a', seconds: 60.5 },
  { src: 'audio/p-03.m4a', seconds: 60 },
]
const LENGTHS = Object.fromEntries(TEST_PIECES.map((p) => [`./${p.src}`, p.seconds]))

test('Run 29 C: the pieces play in order and loop back to the first; the next is loaded about 20 s before the end, a 0.5 s cross fade between two elements hides the join; only the playing piece and the next are fetched; never two playing but for the cross fade', async () => {
  const { createMusic, playMusic, playingCount } = await import('../src/engine/music.js')
  const M = config.sound.music
  assert.equal(M.ahead, 20)
  assert.equal(M.crossfade, 0.5)
  const { env, ctx, El, Node } = musicEnv(LENGTHS)
  const out = new Node()
  const m = createMusic({ ctx, out, newEl: () => new El(), url: (s) => `./${s}`, store: env.store, pieces: TEST_PIECES })
  playMusic(m)
  assert.equal(env.els.length, 1, 'one element at first')
  assert.equal(env.els[0].preload, 'none')
  assert.equal(env.els[0].loop, false, 'the list loops, not the element')
  assert.deepEqual(env.fetched, ['./audio/p-01.m4a'])
  let twoAt = []
  let most = 0
  const order = []
  env.advance(39.5, 0.25, () => most = Math.max(most, playingCount(m)))
  assert.deepEqual(env.fetched, ['./audio/p-01.m4a'], 'only the playing piece, until 20 s before its end')
  env.advance(1.25)
  assert.deepEqual(env.fetched, ['./audio/p-01.m4a', './audio/p-02.m4a'], 'the next one loading 20 s before the end')
  assert.equal(env.els.length, 2, 'two elements, taking turns')
  // on through three pieces and back to the first
  const piecesSeen = [m.piece]
  let early = 0
  env.advance(170, 0.25, () => {
    const n = playingCount(m)
    most = Math.max(most, n)
    if (n === 2) twoAt.push(env.t)
    if (piecesSeen.at(-1) !== m.piece) piecesSeen.push(m.piece)
    // the third piece fetched while the first still plays: too early
    if (env.fetched.includes('./audio/p-03.m4a') && piecesSeen.length < 2) early++
    order.push(env.fetched.length)
  })
  assert.deepEqual(piecesSeen, [0, 1, 2, 0], 'in order, looping back to the first')
  assert.ok(most <= 2, 'never more than two at once')
  // two play only inside each cross fade (about 0.5 s each, 3 joins)
  const spans = []
  for (const t of twoAt) if (!spans.length || t - spans.at(-1)[1] > 0.3) spans.push([t, t])
  else spans.at(-1)[1] = t
  assert.equal(spans.length, 3, `three joins cross faded (${JSON.stringify(spans)})`)
  for (const [a, b] of spans) assert.ok(b - a <= M.crossfade + 0.01, `two playing for ${(b - a).toFixed(2)} s at a join`)
  // the gains cross over at a join: out 1 → 0, in 0 → 1, over the cross fade
  const ramps = m.gains.map((g) => g.gain.events.filter((e) => e[0] === 'ramp'))
  assert.ok(ramps[0].some((e) => e[1] === 0) && ramps[1].some((e) => e[1] === 1), 'the two gains cross')
  // only ever the playing piece and the next were fetched (the third only once the second played)
  assert.equal(early, 0)
  assert.ok(order.every((n) => n <= 3))
})

test('Run 29 C: it pauses whenever you leave (the tab hidden, the window losing focus, minimized or the screen locked, pagehide) and resumes exactly where it stopped when you come back (focus or visible); muted it stays silent', async () => {
  const { live } = await import('../src/engine/live.js')
  const keep = ['window', 'AudioContext', 'Audio', 'document', 'localStorage'].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)])
  const { env, ctx, El } = musicEnv({ './audio/underboria-01.m4a': 1200.5 })
  const winOn = {}
  const docOn = {}
  const doc = { hidden: false, hasFocus: () => true, addEventListener: (k, f) => (docOn[k] ??= []).push(f), removeEventListener() {} }
  globalThis.window = { AudioContext: function () { return ctx }, addEventListener: (k, f) => (winOn[k] ??= []).push(f), removeEventListener() {} }
  globalThis.AudioContext = undefined
  globalThis.Audio = El
  globalThis.document = doc
  globalThis.localStorage = env.store
  const fireWin = (k) => (winOn[k] ?? []).forEach((f) => f())
  const fireDoc = (k) => (docOn[k] ?? []).forEach((f) => f())
  try {
    live.started = true
    const snd = await import('../src/engine/sound.js?r29c')
    snd.startMusic()
    const el = env.els[0]
    assert.ok(el && !el.paused, 'playing')
    assert.equal(el.src, './audio/underboria-01.m4a', 'the first piece, from the page')
    env.advance(42)
    for (const [leave, back, doLeave, doBack] of [
      ['the tab hidden', 'visible', () => ((doc.hidden = true), fireDoc('visibilitychange')), () => ((doc.hidden = false), fireDoc('visibilitychange'))],
      ['the window losing focus (another app or window)', 'focus', () => fireWin('blur'), () => fireWin('focus')],
      ['minimized or the screen locked', 'visible', () => (fireWin('blur'), (doc.hidden = true), fireDoc('visibilitychange')), () => ((doc.hidden = false), fireDoc('visibilitychange'), fireWin('focus'))],
      ['pagehide', 'pageshow', () => fireWin('pagehide'), () => fireWin('pageshow')],
    ]) {
      const at = el.currentTime
      doLeave()
      assert.equal(el.paused, true, `${leave}: paused`)
      env.advance(30) // (away: its time stands still)
      assert.equal(el.currentTime, at)
      assert.deepEqual(JSON.parse(env.raw.get(config.sound.music.placeKey)), { piece: 0, time: Math.round(at * 10) / 10 }, `${leave}: its place saved`)
      doBack()
      assert.equal(el.paused, false, `${back}: playing again`)
      assert.equal(el.currentTime, at, `${back}: exactly where it stopped`)
      assert.equal(env.els.filter((e) => !e.paused).length, 1, 'one music only')
      env.advance(5)
    }
    // muted: silent, and coming back keeps it silent
    snd.setMuted(true)
    assert.equal(el.paused, true)
    fireWin('blur')
    fireWin('focus')
    doc.hidden = true
    fireDoc('visibilitychange')
    doc.hidden = false
    fireDoc('visibilitychange')
    assert.equal(el.paused, true, 'muted: it stays silent when you come back')
    snd.setMuted(false)
    assert.equal(el.paused, false, 'unmuted: on again')
    // a gesture while it plays never starts a second one
    snd.startMusic()
    assert.equal(env.els.length, 1)
    assert.equal(env.els.filter((e) => !e.paused).length, 1)
    snd.setMuted(false)
  } finally {
    for (const [k, d] of keep) {
      if (d) Object.defineProperty(globalThis, k, d)
      else delete globalThis[k]
    }
    live.started = false
  }
})

test('Run 29 C: its place is kept across a reload (saved every 10 s while it plays and when it pauses, try/catch) to within a second, through a piece change too', async () => {
  const { createMusic, playMusic, musicAway, readPlace } = await import('../src/engine/music.js')
  const { env, ctx, El, Node } = musicEnv(LENGTHS)
  const io = { ctx, out: new Node(), newEl: () => new El(), url: (s) => `./${s}`, store: env.store, pieces: TEST_PIECES }
  const a = createMusic(io)
  playMusic(a)
  env.advance(23.75)
  const saved = readPlace(env.store)
  assert.equal(saved.piece, 0)
  assert.ok(saved.time >= 20 && saved.time <= 23.75 && 23.75 - saved.time <= config.sound.music.saveEvery, `saved every 10 s while it plays (${saved.time})`)
  // a reload (the page closes without a pause: the last 10 s save) → a new visit starts there, within the save's step
  const reload = () => {
    for (const el of env.els) el.pause()
    env.els.length = 0
    env.fetched.length = 0
    const b = createMusic(io)
    playMusic(b)
    return b
  }
  let b = reload()
  assert.equal(b.piece, 0)
  assert.ok(Math.abs(env.els[0].currentTime - saved.time) < 1e-9, 'resumed at its saved place')
  // pausing saves exactly (to within a second of where it stopped)
  env.advance(7.3)
  const here = env.els[0].currentTime
  musicAway(b)
  b = reload()
  assert.ok(Math.abs(env.els[0].currentTime - here) < 1, `across a reload, within a second (${env.els[0].currentTime} vs ${here})`)
  // through a piece change: into the second piece, 12 s in, then a reload
  b.away = 0
  env.advance(60.5 - here + 12)
  assert.equal(b.piece, 1)
  const into = env.els.find((e) => !e.paused).currentTime
  musicAway(b)
  b = reload()
  assert.equal(b.piece, 1, 'the second piece')
  assert.ok(Math.abs(env.els[0].currentTime - into) < 1, `in the second piece at ${env.els[0].currentTime.toFixed(1)} s (was ${into.toFixed(1)})`)
  assert.equal(env.els[0].src, './audio/p-02.m4a')
  // a storage that throws never breaks it
  const bad = { getItem() { throw new Error('denied') }, setItem() { throw new Error('denied') } }
  const c = createMusic({ ...io, store: bad })
  assert.doesNotThrow(() => playMusic(c))
  assert.doesNotThrow(() => musicAway(c))
  assert.equal(readPlace(bad), null)
  assert.equal(readPlace({ getItem: () => '{"piece":"x"}' }), null, 'a bad value: from the start')
  assert.notEqual(config.sound.music.placeKey, config.save.key)
  assert.notEqual(config.sound.music.placeKey, config.sound.mute.key)
})

test('Run 29 C: the music in pieces: about 20 minutes each, AAC 80 kb/s stereo (about 12 MB, none over 25 MB), tracked in public/audio/ with their list; the original moved to media/original/ (git ignored, never in the build); the tool cuts them with ffmpeg-static', async () => {
  const { PIECES } = await import('../src/engine/musicList.js')
  const { planPieces, pieceName } = await import('../tools/cut-music.mjs')
  const C = config.sound.music.cut
  assert.deepEqual([C.seconds, C.kbps, C.channels], [1200, 80, 2])
  assert.ok(PIECES.length >= 2, `${PIECES.length} pieces`)
  let total = 0
  PIECES.forEach((p, i) => {
    assert.equal(p.src, `audio/${pieceName(C.name, i)}`)
    const f = path.join(ROOT, 'public', p.src)
    assert.ok(fs.existsSync(f), `${p.src} is there`)
    const mb = fs.statSync(f).size / 1e6
    total += mb
    assert.ok(mb < 25, `${p.src}: ${mb.toFixed(1)} MB, under 25 MB`)
    if (i < PIECES.length - 1) assert.ok(p.seconds > 1000 && p.seconds < 1500, `${p.src}: about 20 minutes (${(p.seconds / 60).toFixed(1)})`)
    // its rate: about 80 kb/s
    const kbps = (fs.statSync(f).size * 8) / 1000 / p.seconds
    assert.ok(kbps > 60 && kbps < 100, `${p.src}: ${kbps.toFixed(0)} kb/s`)
  })
  assert.ok(total < 200, `${total.toFixed(0)} MB in all`)
  // the plan: equal pieces, each running the cross fade into the next, the last ending with the file
  const plan = planPieces(12600, 1200, 0.5)
  assert.equal(plan.length, 11)
  for (let i = 0; i + 1 < plan.length; i++) assert.ok(Math.abs(plan[i].start + plan[i].seconds - 0.5 - plan[i + 1].start) < 1e-9, 'overlapping by the cross fade')
  assert.ok(Math.abs(plan.at(-1).start + plan.at(-1).seconds - 12600) < 1e-9)
  // the original out of public/ (the build never copies it), ignored by git
  assert.ok(!fs.existsSync(path.join(ROOT, 'public/audio.m4a')), 'no original in public/')
  const ignore = read('.gitignore')
  assert.match(ignore, /^media\/$/m)
  const pkg = JSON.parse(read('package.json'))
  assert.ok(pkg.devDependencies['ffmpeg-static'], 'ffmpeg-static a dev dependency')
  assert.ok(!pkg.dependencies['ffmpeg-static'])
  assert.match(read('tools/cut-music.mjs'), /import ffmpeg from 'ffmpeg-static'/)
  // the game never imports the tool or ffmpeg
  assert.ok(!/ffmpeg|cut-music/.test(code('src/engine/sound.js') + code('src/engine/music.js')))
  // no timers
  assert.ok(!/setTimeout|setInterval/.test(code('src/engine/music.js') + code('src/engine/sound.js')))
})
