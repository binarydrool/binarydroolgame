// RUN 19'S TESTS: the column's bands as a ray of light and the processor's
// pulses, the receiver ring's mount, the drums' odometer windows, the held
// loop through the whole walkthrough, the state after step 37 and the
// finale's cues (part 1); the jester, the rabbit and its hints, and the
// heap check over the new frame code (further down).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import config from '../src/game.config.js'

const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// ── PART 1: THE COLUMN'S BANDS AS A RAY OF LIGHT ────────────────────────
// The shader's band light, restated in JS (GateColumn.jsx main: the ray,
// a lit bit, the seam, the fog they see), far from the column (its clouds
// lost in the fog: their noise reads its middle, n = 0.5).
function bandLight(d) {
  const G = config.gateBands
  const show = smooth(G.ray.showFrom, G.ray.showTo, d)
  const inCloud = 1 + (0.55 + 0.9 * smooth(0.25, 0.8, 0.5) - 1) * G.cloud
  const bd = config.world.fog.density * G.fogLeft * d
  const fogLeft = Math.exp(-bd * bd)
  const seam = G.seam.near + (G.seam.far - G.seam.near) * smooth(G.seam.fadeFrom, G.seam.fadeTo, d)
  const dark = G.ray.strength * show
  const lit = dark + G.strength * inCloud
  return { show, fogLeft, dark: dark * fogLeft, lit: lit * fogLeft, seam }
}
// Where each Ring Lock's byte is read from (its machine's middle, 3 m in front, at eye height) and the processor.
async function readingSpots() {
  const { branchLayouts } = await import('../src/beam/branch.js')
  const { processorLayout } = await import('../src/levels/gateLayout.js')
  const s = branchLayouts().stops
  const p = processorLayout()
  const R = config.gateBands.rings
  return [
    { who: 'Ring Lock L', d: Math.hypot(s.R.center.x, s.R.center.z) - 3, ring: R[0] },
    { who: 'Ring Lock O', d: Math.hypot(s.K.center.x, s.K.center.z) - 3, ring: R[1] },
    { who: 'Ring Lock V', d: Math.hypot(s.U.center.x, s.U.center.z) - 3, ring: R[2] },
    { who: 'Ring Lock E', d: Math.hypot(s.E.center.x, s.E.center.z) - 3, ring: R[3] },
    { who: 'the processor (ring L)', d: Math.hypot(p.center.x, p.center.z) + 1.5, ring: R[0] },
  ]
}

test('the bands read as one ray of light from each Ring Lock: a dark bit is the ray\'s own light, a lit bit brighter and warmer, bits fade into each other over 25%, a faint thin seam between them, countable', async (t) => {
  const G = config.gateBands
  const col = src('world/GateColumn.jsx')
  // a dark bit is the column's own light (the ray, or near you its clouds): nothing darker than it; no dark outline
  assert.ok(!/bk\.y \* uBandK\.y/.test(col), 'no dark band outline any more')
  assert.ok(col.includes('uRayColor * uRay.x * show') && col.includes('(1.0 - seamK)'))
  assert.ok(G.soft === 0.25, 'bits fade into each other over 25% of a band')
  assert.ok(G.seam.near <= 0.25 && G.seam.far >= 0.1 && G.seam.far < G.seam.near, 'the seam: very faint, fading with distance, never gone')
  // warmer: the lit bit's color has less blue than the ray's
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const [rr, , rb] = rgb(G.ray.color)
  const [lr, , lb] = rgb(G.color)
  assert.ok(lr - lb > rr - rb, 'a lit bit is warmer than the ray')
  // the readability numbers from each Ring Lock and from the processor (a 1313 pixel tall view, the player's fov)
  const pxPerRad = 1313 / ((config.player.fov * Math.PI) / 180)
  const lines = []
  for (const s of await readingSpots()) {
    const h = (s.ring[1] - s.ring[0]) / 8
    const mid = (s.ring[0] + s.ring[1]) / 2 - config.player.eyeHeight
    const slant = Math.hypot(s.d, mid)
    const cos = s.d / slant
    const bandPx = (h * cos * pxPerRad) / slant
    const seamPx = Math.max(G.line * bandPx, 1.2)
    const L = bandLight(s.d)
    const far = s.d > G.ray.showTo
    lines.push(`${s.who}: ${s.d.toFixed(0)} m, a band ${bandPx.toFixed(0)} px, seam ${seamPx.toFixed(1)} px ${Math.round(L.seam * 100)}% dimmer, ${Math.round(L.fogLeft * 100)}% of the light left, lit ${L.dark > 0 ? `${(L.lit / L.dark).toFixed(1)}× the ray` : 'over the clouds'}`)
    assert.ok(bandPx >= 6, `${s.who}: a band is ${bandPx.toFixed(1)} px`) // (E's bands are 1.5 m, 98 m up: about 7.5 px from Ring Lock E)
    assert.ok(L.fogLeft > 0.85, `${s.who}: ${L.fogLeft} of the light left`)
    assert.ok(L.seam >= 0.1, `${s.who}: the seam still counts`)
    if (far) assert.ok(L.lit / L.dark >= 3, `${s.who}: lit ${(L.lit / L.dark).toFixed(2)}× dark`)
  }
  for (const l of lines) t.diagnostic(l)
})

// The processor's pulses, restated (GateColumn.jsx flashes, processor.js writeFlash).
function pulseAt(y, head, bits) {
  const P = config.processor
  let k = 0
  for (let j = 0; j < 8; j++) {
    const d = (y - (head - j * P.flash.spacing)) / P.flash.soft
    k += Math.exp(-d * d) * (P.flash.dark + (1 - P.flash.dark) * bits[j])
  }
  return k * smooth(P.flashFrom, P.flashFrom + 1.2, y) * (1 - smooth(P.flashTo - 2.5, P.flashTo, y))
}
test("the processor's flashes: 8 soft pulses rising in a short train, a soft vertical falloff (about 1.5 m), fading in and out at both ends, never a hard edge", async () => {
  const P = config.processor
  const Pr = await import('../src/levels/processor.js')
  const fx = { up: new Float64Array([0x4c, 0.5, 0]) }
  const fl = new Float32Array(4)
  const bits = new Float32Array(8)
  Pr.writeFlash(fx, fl, bits)
  assert.deepEqual([...bits], [0, 1, 0, 0, 1, 1, 0, 0], 'L, the top pulse the high bit')
  assert.ok(Math.abs(fl[1] - P.flash.spacing) < 1e-6)
  // one pulse: about 1.5 m top to bottom, soft (no hard edge)
  const one = (y) => Math.exp(-((y / P.flash.soft) ** 2))
  assert.ok(one(0.75) < 0.01 && one(0.5) > 0.05, 'its soft falloff spans about 1.5 m')
  // mid way up the train is 8 pulses: 8 bumps, lit ones bright, dark ones faint
  const head = 9.5
  const row = []
  for (let y = 1; y < 12; y += 0.02) row.push(pulseAt(y, head, [1, 1, 1, 1, 1, 1, 1, 1]))
  let peaks = 0
  for (let i = 1; i + 1 < row.length; i++) if (row[i] > row[i - 1] && row[i] >= row[i + 1] && row[i] > 0.2) peaks++
  assert.equal(peaks, 8, 'eight pulses in the train')
  let steep = 0
  for (let i = 1; i < row.length; i++) steep = Math.max(steep, Math.abs(row[i] - row[i - 1]) / 0.02)
  assert.ok(steep < 4, `soft: at most ${steep.toFixed(2)} a meter`)
  // the train fades in at the column's foot and out at its top
  assert.ok(pulseAt(P.flashFrom, P.flashFrom, [1, 1, 1, 1, 1, 1, 1, 1]) < 1e-6 && pulseAt(P.flashTo, P.flashTo, [1, 1, 1, 1, 1, 1, 1, 1]) < 1e-6)
  // it rises the whole way: from its top pulse at the foot until its last has passed the top
  fx.up[1] = 0
  Pr.writeFlash(fx, fl, bits)
  assert.ok(Math.abs(fl[0] - P.flashFrom) < 1e-6)
  fx.up[1] = 0.999
  Pr.writeFlash(fx, fl, bits)
  assert.ok(fl[0] - 7 * P.flash.spacing > P.flashTo, 'the last pulse has passed the top')
  assert.ok(!src('world/GateColumn.jsx').includes('uFlashBits[int(b)]'), 'no hard edged flashed bands')
})

// ── THE RECEIVER RING'S MOUNT ───────────────────────────────────────────
const segDist = (p, a, b) => {
  const v = [b.x - a.x, b.y - a.y, b.z - a.z]
  const w = [p.x - a.x, p.y - a.y, p.z - a.z]
  const t = Math.max(0, Math.min(1, (w[0] * v[0] + w[1] * v[1] + w[2] * v[2]) / (v[0] ** 2 + v[1] ** 2 + v[2] ** 2 || 1)))
  return Math.hypot(w[0] - v[0] * t, w[1] - v[1] * t, w[2] - v[2] * t)
}
test("the Gate's receiver ring stands on four fluted brass struts from the collar at the column's foot, part of its one draw, clear of every beam and the processor's rods", async () => {
  const { gateRingStruts } = await import('../src/world/act5Parts.js')
  const { beamLegs } = await import('../src/beam/legs.js')
  const { branchLegs } = await import('../src/beam/branch.js')
  const R = config.gateReceiver
  const M = R.mount
  const struts = gateRingStruts()
  assert.equal(struts.length, 4)
  assert.equal(struts.filter((s) => s.cable).length, 1, 'a thin cable up one strut')
  assert.ok(src('world/act5Parts.js').includes('gateRingMount(parts, lay, y)'), "built into the ring's own geometry (one draw)")
  const collar = config.processor.footRing
  const legs = [...beamLegs().map((l) => ({ a: { x: l.ax, y: l.y, z: l.az }, b: { x: l.bx, y: l.y, z: l.bz }, what: 'the loop' })), ...branchLegs().map((l) => ({ a: { x: l.ax, y: config.branch.height, z: l.az }, b: { x: l.bx, y: config.branch.height, z: l.bz }, what: 'the branch' }))]
  for (const s of struts) {
    const rf = Math.hypot(s.foot.x, s.foot.z)
    assert.ok(rf > config.world.gate.radius + M.radius && rf < collar.radius + 0.12, 'its foot on the collar, off the column')
    assert.ok(M.plinth > collar.height, 'its plinth stands a little over the collar')
    const rt = Math.hypot(s.top.x, s.top.z)
    assert.ok(Math.abs(rt - (R.radius + R.lip + M.radius)) < 0.01 && Math.abs(s.top.y - (config.branch.height - R.band / 2)) < 0.02, 'it meets the ring')
    // clear of the loop's leg through the column, the branch (its landing too) and the processor's rods
    for (let k = 0; k <= 20; k++) {
      const p = { x: s.foot.x + (s.top.x - s.foot.x) * (k / 20), y: s.foot.y + (s.top.y - s.foot.y) * (k / 20), z: s.foot.z + (s.top.z - s.foot.z) * (k / 20) }
      for (const l of legs) assert.ok(segDist(p, l.a, l.b) > 0.4, `strut ${s.bearing}° within ${segDist(p, l.a, l.b).toFixed(2)} m of ${l.what}`)
    }
    const off = (a, b) => Math.abs(((a - b + 540) % 360) - 180)
    assert.ok(off(s.bearing, config.processor.bearing) >= 30, "off the processor's rods")
    assert.ok(off(s.bearing, 0) >= 15 && off(s.bearing, 180) >= 15, "off the loop's leg through the column")
  }
})

// ── THE DRUMS' ODOMETER WINDOWS ─────────────────────────────────────────
test('every upright drum shows only the digit facing you through its one window, at every turn, from the close view and well off to the side; hit boxes stay 15 cm', async () => {
  const { drumWindow, drumLabel, stepLabels } = await import('../src/world/act5Parts.js')
  const TAU = Math.PI * 2
  const HEX = '0123456789ABCDEF'
  assert.equal(config.program.hit, 0.15)
  assert.ok(src('world/act5Parts.js').includes('drumHousing(parts, wx, y, R.wz, R.z, 16, W.radius)'), 'every roll (the four program machines, the processor, the Workbench) houses its drums')
  for (const [faces, R, labels] of [[16, config.program.wheel.radius, [...HEX].map((c, k) => [c, k])], [4, config.choices.stepWheel, stepLabels()]]) {
    const H = drumWindow(faces, R)
    assert.ok(H.plate > R, 'the plate clears the turning drum')
    for (let d = 0; d < faces; d++) {
      for (const ang of [-25, -10, 0, 10, 25]) {
        for (const vy of [-0.25, 0, 0.35]) {
          for (const dist of [0.6, 2.5]) {
            const a = (ang * Math.PI) / 180
            const eye = [Math.sin(a) * dist, vy * dist, Math.cos(a) * dist]
            for (const lab of labels) {
              const k = lab[1]
              for (const s of drumLabel(faces, R, lab)) {
                s.rotateY((d * TAU) / faces) // turned to show digit d
                const p = s.attributes.position
                const na = ((d - k) * TAU) / faces // its face's way out
                for (let i = 0; i < p.count; i++) {
                  const x = p.getX(i)
                  const y = p.getY(i)
                  const z = p.getZ(i)
                  const facing = Math.sin(na) * (eye[0] - x) + Math.cos(na) * (eye[2] - z) > 0
                  const t = (eye[2] - H.plate) / (eye[2] - z)
                  const inWin = Math.abs(eye[0] + (x - eye[0]) * t) < H.ww / 2 && Math.abs(eye[1] + (y - eye[1]) * t) < H.wh / 2
                  if (k !== d) assert.ok(!(facing && inWin), `a ${faces} sided drum at ${d}: ${lab[0]} shows from ${ang}°`)
                  else if (ang === 0 && vy === 0) assert.ok(inWin, `a ${faces} sided drum at ${d}: its digit fits its window`)
                }
                s.dispose()
              }
            }
          }
        }
      }
    }
  }
})

// ── PART 2: THE HELD LOOP THROUGH THE WHOLE WALKTHROUGH, STEP 37 ────────
test('the held loop comes home and stays locked after every one of the 40 steps (the 3D side\'s own path: the next step button, the machine synced from the save); nothing can move it off its aim once locked', async () => {
  const { doNextStep } = await import('../src/dev/nextStep.js')
  const { getProgress, updateProgress, resetProgress } = await import('../src/progress/store.js')
  const { AFTER_PUZZLES, machine, setSettings, stepMachine, syncMachine } = await import('../src/levels/act1.js')
  const { endsIn } = await import('../src/beam/beam.js')
  const { setAct1 } = await import('../src/progress/progress.js')
  const { skipToLaser } = await import('../src/levels/act1.js')
  const { finaleMachine, stepFinale } = await import('../src/levels/finale.js')
  resetProgress()
  const frames = (n) => {
    for (let i = 0; i < n; i++) {
      machine.dt = 1 / 60
      stepMachine(machine)
      finaleMachine.dt = 1 / 60
      finaleMachine.now += 1 / 60
      stepFinale(finaleMachine) // (the crown mirror rides, the word goes up: never in the loop's way)
    }
  }
  for (let n = 1; n <= 40; n++) {
    const s = doNextStep()
    assert.equal(s?.n, n)
    syncMachine(machine, getProgress()) // (Laser.jsx does this on every change of the save)
    frames(3)
    const p = getProgress()
    if (p.act1.loop) {
      assert.ok(machine.locked, `step ${n}: locked`)
      assert.ok(endsIn(machine.trace, 'switchboard'), `step ${n}: the loop ends at ${machine.end}, not home`)
    }
  }
  assert.equal(machine.reaimed, 0, 'never needed setting back')
  // the dev panel's "skip to the laser" (and "mirrors back to start") on a locked game used to set it off its aim: no more
  updateProgress((p) => skipToLaser(p))
  assert.deepEqual(getProgress().act1, { laser: true, loop: true, weights: 6, turnA: 5, turnB: 9, turnC: 14 })
  assert.equal(setAct1(getProgress(), AFTER_PUZZLES), getProgress())
  assert.ok(src('DevPanel.jsx').includes('if (machine.locked) return // (Run 19)'))
  // and if anything ever did, the locked loop is set back home at once (?perf counts it)
  setSettings(machine, AFTER_PUZZLES, true)
  frames(1)
  assert.equal(machine.reaimed, 1)
  frames(2)
  assert.ok(endsIn(machine.trace, 'switchboard') && machine.locked)
  resetProgress()
})

test("the next step at step 37: the cube open, the jar landed and its note's close view open at once, wherever you stand; step 38 reads \"The final shot: close the note\"", async () => {
  const { doNextStep } = await import('../src/dev/nextStep.js')
  const { getProgress, resetProgress } = await import('../src/progress/store.js')
  const { live, setReading } = await import('../src/engine/live.js')
  const { JAR_OWNER, finaleMachine, stepFinale } = await import('../src/levels/finale.js')
  const { nextStep, stepLabel } = await import('../src/dev/walkthrough.js')
  resetProgress()
  for (let n = 1; n <= 36; n++) doNextStep()
  setReading(null)
  live.x = 150 // (far off: wherever you stand)
  live.z = -120
  assert.equal(nextStep(getProgress()).n, 37)
  doNextStep()
  finaleMachine.dt = 1 / 60
  stepFinale(finaleMachine)
  assert.ok(finaleMachine.won && finaleMachine.open === 1 && finaleMachine.landed, 'the cube open, the jar on the sand')
  assert.equal(live.reading?.owner, JAR_OWNER, "its note's close view open")
  assert.ok(getProgress().gate.won)
  assert.equal(stepLabel(nextStep(getProgress())), 'step 38 of 40: The final shot: close the note')
  setReading(null)
  resetProgress()
})

test("the player's cues, no words: once the processor is solved the Gate pulses on the corner map until the cube opens (and a soft gold chime); the jar's glow pulses and its mark shows until its note is read", async () => {
  const { finaleCue } = await import('../src/levels/finale.js')
  const f = { landed: false }
  assert.equal(finaleCue({ ran: false, won: false, shot: false }, f), '')
  assert.equal(finaleCue({ ran: true, won: false, shot: false }, f), 'gate')
  assert.equal(finaleCue({ ran: true, won: true, shot: false }, f), '', 'the jar still sinking')
  f.landed = true
  assert.equal(finaleCue({ ran: true, won: true, shot: false }, f), 'jar')
  assert.equal(finaleCue({ ran: true, won: true, shot: true }, f), '', 'read')
  assert.ok(src('map/Maps.jsx').includes('finaleCue(getProgress().gate, finaleMachine)'))
  assert.ok(src('styles.css').includes(".disc[data-cue='gate'] .gate-cue") && src('styles.css').includes(".disc[data-cue='jar'] .jar-mark"))
  assert.ok(src('world/Finale.jsx').includes('success(F.cue.chime, F.cue.chimeDelay)') && src('world/Finale.jsx').includes('F.cue.jarPulse'))
})

test("?perf shows the game's own WebGL renderer string; the ladder has one more step (0.7x low at 60 fps) before 30 fps", async () => {
  assert.ok(src('engine/PerfMeter.jsx').includes('webgl renderer:') && src('world/World.jsx').includes('rendererOf(gl.getContext())'))
  assert.ok(src('engine/gpu.js').includes('UNMASKED_RENDERER_WEBGL'))
  const { buildLadder } = await import('../src/engine/ladder.js')
  const l = buildLadder({ ...config.performance, quality: 'auto' }, 2)
  assert.deepEqual(l.slice(-3).map((s) => `${s.scale}x ${s.level}@${s.fps}`), ['0.85x low@60', '0.7x low@60', '0.7x low@30'])
})
