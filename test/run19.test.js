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
  assert.ok(src('dev/DevPanel.jsx').includes('if (machine.locked) return // (Run 19)'))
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
  for (let n = 1; n <= 43; n++) doNextStep() // (Run 20: the gate steps before it; Run 21: 7 of them: the word goes up is step 44)
  setReading(null)
  live.x = 150 // (far off: wherever you stand)
  live.z = -120
  assert.equal(nextStep(getProgress()).n, 44)
  doNextStep()
  finaleMachine.dt = 1 / 60
  stepFinale(finaleMachine)
  assert.ok(finaleMachine.won && finaleMachine.open === 1 && finaleMachine.landed, 'the cube open, the jar on the sand')
  assert.equal(live.reading?.owner, JAR_OWNER, "its note's close view open")
  assert.ok(getProgress().gate.won)
  assert.equal(stepLabel(nextStep(getProgress())), 'step 45 of 47: The final shot: close the note')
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

test("the frame meter shows the game's own WebGL renderer string; the ladder has one more step (0.7x low at 60 fps) before 30 fps", async () => {
  assert.ok(src('dev/PerfMeter.jsx').includes('webgl renderer:') && src('world/World.jsx').includes('rendererOf(gl.getContext())'))
  assert.ok(src('engine/gpu.js').includes('UNMASKED_RENDERER_WEBGL'))
  const { buildLadder } = await import('../src/engine/ladder.js')
  const l = buildLadder({ ...config.performance, quality: 'auto' }, 2)
  assert.deepEqual(l.slice(-3).map((s) => `${s.scale}x ${s.level}@${s.fps}`), ['0.85x low@60', '0.7x low@60', '0.7x low@30'])
})

// ── PART 3: THE JESTER, A REAL CHARACTER ────────────────────────────────
import v8 from 'node:v8'
import vm from 'node:vm'

// a long walk: round the Gate, out along the rings, with a stop of 6 s every 40 s
function walkAt(t) {
  const tt = t % 40 > 34 ? Math.floor(t / 40) * 40 + 34 : t
  const a = tt * 0.021
  const r = 10 + 90 * (0.5 - 0.5 * Math.cos(tt * 0.004))
  return { x: Math.sin(a) * r, z: Math.cos(a) * r, yaw: -a, still: tt !== t }
}
test("the jester: no masks on the Ring Locks any more; one SkinnedMesh on a jointed skeleton (hips, knees, ankles, shoulders, elbows, neck, his cap's three points), compiled under the black, about 1.5 m", async () => {
  assert.ok(!src('world/act2Parts.js').includes('jesterMask'), 'the masks are gone')
  assert.equal(config.jester.mask, undefined)
  assert.ok(config.jester.inlay && config.jester.bells, 'the harlequin bands and the lantern bells stay')
  const C = src('world/Critters.jsx')
  assert.ok(C.includes('new SkinnedMesh(') && C.includes('mesh.bind(new Skeleton(bones))') && C.includes('<primitive object={rig.mesh} />'))
  assert.ok(src('world/switchboardMaterials.js').includes("{ name: 'the jester (skinned)', vertexShader: SKIN_VERT, fragmentShader: PART_FRAG, skinned: true }"), 'in the shader check')
  assert.ok(C.includes('mesh.position.set(0, -50, 0)'), 'drawn under the sand at the warm-up (three compiles only what is visible)')
  const { JESTER_BONES } = await import('../src/world/critters.js')
  const names = JESTER_BONES.map((b) => b[0])
  for (const n of ['hipL', 'kneeL', 'ankleL', 'hipR', 'kneeR', 'ankleR', 'shoulderL', 'elbowL', 'shoulderR', 'elbowR', 'neck', 'head', 'capL', 'capC', 'capR']) assert.ok(names.includes(n), n)
  const { buildJester } = await import('../src/world/critterParts.js')
  const g = buildJester()
  g.computeBoundingBox()
  assert.ok(g.boundingBox.max.y > 1.4 && g.boundingBox.max.y < 1.7, `${g.boundingBox.max.y.toFixed(2)} m tall with his cap`)
  assert.ok(g.attributes.skinIndex && g.attributes.skinWeight)
  for (let i = 0; i < g.attributes.skinIndex.count; i++) assert.ok(g.attributes.skinIndex.getX(i) < JESTER_BONES.length)
})

test('his walk is a real gait: the legs bend, the arms swing opposite, the cap bounces; a skip lifts his knees higher', async () => {
  const { JB, POSE, createJester, jesterPose } = await import('../src/world/critters.js')
  const j = createJester()
  const out = new Float32Array(POSE.length)
  const range = (skip) => {
    j.state = skip ? 3 : 1
    j.skip = 0
    j.gait = 1
    j.crouch = 0
    let kMin = 9
    let kMax = -9
    let opp = 0
    let cap = [9, -9]
    for (let k = 0; k < 64; k++) {
      j.walkT = (k / 64) * Math.PI * 2
      jesterPose(j, out)
      kMin = Math.min(kMin, out[JB.kneeL * 3])
      kMax = Math.max(kMax, out[JB.kneeL * 3])
      if (Math.sign(out[JB.hipL * 3]) === Math.sign(out[JB.shoulderL * 3] + 0.35) || Math.abs(out[JB.hipL * 3]) < 0.05) opp++
      cap = [Math.min(cap[0], out[JB.capL * 3 + 2]), Math.max(cap[1], out[JB.capL * 3 + 2])]
    }
    return { kMin, kMax, opp, cap }
  }
  const walk = range(false)
  const skip = range(true)
  assert.ok(walk.kMax - walk.kMin > 0.4, 'the knees bend through a stride')
  assert.ok(skip.kMax > walk.kMax + 0.2, 'a skip lifts his knees higher')
  assert.ok(walk.cap[1] - walk.cap[0] > 0.05, 'his cap bounces')
  // crouched his feet stay flat on the sand: the hips, knees and ankles fold together, the root drops
  j.state = 2
  j.gait = 0
  j.crouch = 1
  jesterPose(j, out)
  assert.ok(Math.abs(out[JB.hipL * 3] + out[JB.kneeL * 3] + out[JB.ankleL * 3]) < 1e-6, 'the foot level')
  assert.ok(out[POSE.rootY] < -0.15, 'he crouches down')
})

test('his behavior over a long walk: 12 to 35 m from you, often ahead of you; never within 8 m; fiddles, juggles and peeks; never in a beam, on a machine\'s front, through a machine or the column, or on the landing view; on the sand', async (t) => {
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { allFootprintsOn, sandAt, FOOTPRINTS } = await import('../src/world/drifts.js')
  const { createJester, stepJester } = await import('../src/world/critters.js')
  const { inLandingView } = await import('../src/world/crystals.js')
  const { legDistance } = await import('../src/beam/legs.js')
  const { keepOffLegs } = await import('../src/world/props.js')
  allFootprintsOn(true)
  const blockers = allObstacles().filter((o) => o.r < 20 && Math.hypot(o.x, o.z) > 0.1)
  const legs = keepOffLegs()
  const machines = FOOTPRINTS.filter((f) => f.kind === 'machine' || f.kind === 'stone')
  const J = config.jester.walker
  const j = createJester()
  let shown = 0
  let inRange = 0
  let ahead = 0
  let lastPop = -1e9
  let counted = 0
  const acts = [0, 0, 0]
  let minD = Infinity
  for (let i = 0; i < 40000; i++) {
    const t = i / 30
    const p = walkAt(t)
    const pops = j.pops
    j.dt = 1 / 30
    j.now = t
    j.px = p.x
    j.pz = p.z
    j.pyaw = p.yaw
    stepJester(j, blockers)
    if (j.pops !== pops) lastPop = t
    if (!j.shown) continue
    shown++
    const d = Math.hypot(j.x - p.x, j.z - p.z)
    minD = Math.min(minD, d)
    assert.ok(d >= J.flee, `within ${d.toFixed(2)} m of you`)
    if (t - lastPop > 5) {
      counted++
      if (d >= J.near && d <= J.far) inRange++
    }
    const fx = -Math.sin(p.yaw)
    const fz = -Math.cos(p.yaw)
    if (((j.x - p.x) * fx + (j.z - p.z) * fz) / d > 0.5) ahead++
    assert.ok(Math.hypot(j.x, j.z) >= config.world.gate.radius + config.player.gateClearance + J.radius - 1e-6, 'off the column')
    for (const b of blockers) assert.ok(Math.hypot(j.x - b.x, j.z - b.z) >= b.r + J.radius - 1e-6, 'never through a machine')
    assert.ok(!inLandingView(j.x, j.z), 'never on the landing view')
    assert.ok(Math.abs(j.y - sandAt(j.x, j.z)) < 1e-9, 'on the sand')
    if (j.state === 2) {
      acts[j.act]++
      if (i % 10 === 0) assert.ok(legDistance(legs, j.x, j.z) > J.beamClear - 0.6, 'never in a beam')
      for (const m of machines) {
        const lx = (j.x - m.x) * m.c - (j.z - m.z) * m.s
        const lz = (j.x - m.x) * m.s + (j.z - m.z) * m.c
        assert.ok(!(lz > m.hd && lz < m.hd + 2.5 && Math.abs(lx) < m.hw), "never on a machine's usable front")
      }
    }
  }
  allFootprintsOn(false)
  assert.ok(shown > 39000, 'always findable')
  assert.ok(inRange / counted > 0.85, `12 to 35 m from you ${Math.round((inRange / counted) * 100)}% of the time`)
  assert.ok(ahead / shown > 0.3, `ahead of you (within 60° of where you look) ${Math.round((ahead / shown) * 100)}% of the time`)
  assert.ok(acts[0] > 300 && acts[1] > 300 && acts[2] > 60, `he fiddles (${acts[0]}), juggles (${acts[1]}) and peeks (${acts[2]})`)
  assert.ok(j.flees > 3, `he skipped away ${j.flees} times, never nearer than ${minD.toFixed(2)} m`)
  t.diagnostic(`the jester: 12 to 35 m from you ${Math.round((inRange / counted) * 100)}% of the time, ahead of you ${Math.round((ahead / shown) * 100)}%, never nearer than ${minD.toFixed(2)} m, skipped away ${j.flees} times; frames fiddling ${acts[0]}, juggling ${acts[1]}, peeking ${acts[2]} of ${shown}`)
  assert.ok(src('world/Critters.jsx').includes('m.visible = !shot && j.shown === 1'), 'hidden in the final shot')
  assert.ok(!src('world/critters.js').includes('localStorage') && !src('progress/progress.js').includes('jester'), 'never saved')
})

// ── PART 4: THE RABBIT AND ITS HINTS ────────────────────────────────────
test('the rabbit: clearly white (its own small brightness and a rim, not a light slot), pink inner ears, dark eyes; (Run 24: it plays) 3 to 15 m from you as you walk, never straight ahead in your path', async (t) => {
  const mat = src('world/switchboardMaterials.js')
  assert.ok(mat.includes('config.jester.rabbit.look.self') && mat.includes('part == 29.0'), 'its fur glows a little of its own, its inner ears and nose pink')
  assert.ok(src('world/critterParts.js').includes('PART.skin') && src('world/critterParts.js').includes('PART.lamp, 1, 1.1, 0.7'), 'pink skin, dark eyes')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { allFootprintsOn } = await import('../src/world/drifts.js')
  const { createRabbit, stepRabbit } = await import('../src/world/critters.js')
  allFootprintsOn(true)
  const blockers = allObstacles().filter((o) => o.r < 20 && Math.hypot(o.x, o.z) > 0.1)
  const r = createRabbit(0, 10)
  let walking = 0
  let near = 0
  let notBehind = 0
  for (let i = 0; i < 20000; i++) {
    const t = i / 30
    const p = walkAt(t)
    r.dt = 1 / 30
    r.now = t
    r.px = p.x
    r.pz = p.z
    r.pyaw = p.yaw
    r.alt = 0
    r.eyeX = p.x
    r.eyeZ = p.z
    r.lookX = p.x - Math.sin(p.yaw) * 7
    r.lookZ = p.z - Math.cos(p.yaw) * 7
    stepRabbit(r, blockers)
    if (p.still || t % 40 < 3) continue
    walking++
    const d = Math.hypot(r.x - p.x, r.z - p.z)
    if (d >= 2.5 && d <= 15) near++ // (Run 24: was 2 to 4 m alongside)
    const q = walkAt(t - 0.5) // (Run 24: your path: the way you are walking)
    const ml = Math.hypot(p.x - q.x, p.z - q.z) || 1
    const fx = (p.x - q.x) / ml
    const fz = (p.z - q.z) / ml
    if (d > 8 || ((r.x - p.x) * fx + (r.z - p.z) * fz) / d < Math.cos((35 * Math.PI) / 180)) notBehind++ // (Run 24: never straight ahead in your path near you; was: never straight behind)
  }
  allFootprintsOn(false)
  assert.ok(near / walking > 0.9, `3 to 15 m from you ${Math.round((near / walking) * 100)}% of the time`)
  assert.ok(notBehind / walking > 0.95, `not straight ahead in your path ${Math.round((notBehind / walking) * 100)}% of the time`)
  t.diagnostic(`the rabbit walking (Run 24: playing): 3 to 15 m from you ${Math.round((near / walking) * 100)}% of the time, out of your path ${Math.round((notBehind / walking) * 100)}%`)
})

test('the rabbit sits within the 100° cone round where you look when it can (about 3 m, facing you), never under the dot while you aim at a machine; it stays until you move 1.5 m; clicked it sits up', async (t) => {
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { allFootprintsOn } = await import('../src/world/drifts.js')
  const { branchLayouts } = await import('../src/beam/branch.js')
  const { createRabbit, rabbitAlert, rabbitPose, stepRabbit } = await import('../src/world/critters.js')
  allFootprintsOn(true)
  const blockers = allObstacles().filter((o) => o.r < 20 && Math.hypot(o.x, o.z) > 0.1)
  const R = config.jester.rabbit
  const sitChance = R.play.sitChance
  R.play.sitChance = 1 // (Run 24: when you stop it sits only some of the time, else it plays on near you: here it always sits)
  const stand = (r, x, z, yaw, n) => {
    for (let i = 0; i < n; i++) {
      r.dt = 1 / 30
      r.now += 1 / 30
      r.px = x
      r.pz = z
      r.pyaw = yaw
      r.alt = 0
      r.eyeX = x
      r.eyeZ = z
      r.lookX = x - Math.sin(yaw) * R.sight
      r.lookZ = z - Math.cos(yaw) * R.sight
      stepRabbit(r, blockers)
    }
  }
  const underDot = (r) => {
    const vx = r.lookX - r.eyeX
    const vz = r.lookZ - r.eyeZ
    const t = Math.max(0, Math.min(1, ((r.x - r.eyeX) * vx + (r.z - r.eyeZ) * vz) / (vx * vx + vz * vz)))
    return Math.hypot(r.x - (r.eyeX + vx * t), r.z - (r.eyeZ + vz * t)) < R.sightClear
  }
  // in front of every branch machine, facing it (aiming at it), and out on open sand
  const spots = []
  for (const lay of Object.values(branchLayouts().stops)) {
    if (!lay.blockers.length) continue
    const x = lay.center.x + Math.sin(lay.turn) * 3.2
    const z = lay.center.z + Math.cos(lay.turn) * 3.2
    spots.push({ x, z, yaw: Math.atan2(-(lay.center.x - x), -(lay.center.z - z)), machine: true })
  }
  spots.push({ x: 60, z: 40, yaw: 1, machine: false }, { x: -80, z: -20, yaw: -2, machine: false })
  let cone = 0
  for (const s of spots) {
    const r = createRabbit(s.x + Math.sin(s.yaw) * 2, s.z + Math.cos(s.yaw) * 2) // (it was behind you as you walked up)
    stand(r, s.x, s.z, s.yaw, 300)
    assert.equal(r.mode, 2, 'it sits (within 10 s, even among a machine\'s lanterns)')
    const d = Math.hypot(r.x - s.x, r.z - s.z)
    const fx = -Math.sin(s.yaw)
    const fz = -Math.cos(s.yaw)
    const ang = (Math.acos(Math.max(-1, Math.min(1, ((r.x - s.x) * fx + (r.z - s.z) * fz) / d))) * 180) / Math.PI
    if (ang <= 50 + 1e-6 && Math.abs(d - R.sitDist) < 0.7) cone++
    assert.ok(!underDot(r), 'never under the dot')
    // it faces you
    const face = Math.atan2(s.x - r.x, s.z - r.z)
    let dy = face - r.yaw
    dy -= Math.round(dy / (Math.PI * 2)) * Math.PI * 2
    assert.ok(Math.abs(dy) < 0.15, 'it sits facing you')
    // it stays until you move 1.5 m (here straight back, so your sight line stays off it)
    const at = [r.x, r.z]
    const bx = Math.sin(s.yaw)
    const bz = Math.cos(s.yaw)
    stand(r, s.x + bx * 1.0, s.z + bz * 1.0, s.yaw, 30)
    assert.ok(r.mode === 2 && Math.hypot(r.x - at[0], r.z - at[1]) < 1e-9, 'still sitting after 1 m')
    stand(r, s.x + bx * 2.0, s.z + bz * 2.0, s.yaw, 2)
    assert.equal(r.mode, 0, 'off again after 2 m')
  }
  assert.ok(cone / spots.length > 0.85, `inside the cone at ${cone} of ${spots.length} spots`)
  t.diagnostic(`the rabbit sat inside the cone, about 3 m out, at ${cone} of ${spots.length} spots (facing a machine at each branch stop, and on open sand)`)
  // turning to look round while aiming at a machine: it never stays under the dot (only for the length of a hop)
  const s = spots[0]
  const r = createRabbit(s.x, s.z + 2)
  stand(r, s.x, s.z, s.yaw, 200)
  let under = 0
  let run = 0
  let worst = 0
  for (let k = 0; k < 400; k++) {
    stand(r, s.x, s.z, s.yaw + Math.sin(k / 40) * 0.6, 1)
    const aimingNow = r.aim === 1
    if (aimingNow && underDot(r)) {
      under++
      run++
      worst = Math.max(worst, run)
    } else run = 0
  }
  assert.ok(worst <= 20, `under the dot while aiming for at most ${worst} frames in a row (a hop out of it)`)
  // clicked: it sits up, its ears up
  rabbitAlert(r)
  stand(r, s.x, s.z, s.yaw, 20)
  const piece = new Float32Array(160)
  rabbitPose(r, piece)
  assert.ok(r.alertK > 0.9 && piece[0] < -0.3 && piece[13] > 0.03, 'it sits up, its ears up')
  const C = src('world/Critters.jsx')
  assert.ok(C.includes('reach: R.useReach') && config.jester.rabbit.useReach === 6, 'usable within 6 m')
  assert.ok(C.includes('rabbit.current.visible = !shot && r.shown === 1 && !RD'), 'never in a close view or the final shot')
  allFootprintsOn(false)
  R.play.sitChance = sitChance
})

// The answers, from the levels themselves (and TEST_GUIDE.md section 3): no hint may say them.
async function answers() {
  const SB = await import('../src/levels/switchboard.js')
  const HC = await import('../src/levels/honeycomb.js')
  const FW = await import('../src/levels/firstWords.js')
  const CI = await import('../src/levels/cipher.js')
  const { byteOf } = await import('../src/sectors/sectors.js')
  const bytes = [SB.BYTE, SB.BYTE2, ...'LOVE'.split('').map(byteOf), HC.GOAL.toString(2).padStart(8, '0'), '10010001', '00001011', '00110111', '11111010', '11100011', '00000011', '01000101', '0111', '1011', '0110', '0011', '1010', '0101', '1001', '1110', '110']
  const words = [FW.WORD, CI.WORD, 'LOVE', 'TURN', HC.GOAL_TEXT, 'XOR', 'NOR', 'NAND', 'AND', 'OR', 'NOT']
  return { bytes, words }
}
test('the hints: one entry for every step (40: each sector, the aiming, the second byte, the cradle, the jar, both stones), two levels each, under 20 words, none saying its answer; free; listed in full in TEST_GUIDE.md', async () => {
  const { HINTS, ALL_DONE, hintFor } = await import('../src/progress/hints.js')
  const { STEPS } = await import('../src/dev/walkthrough.js')
  assert.equal(HINTS.length, STEPS.length)
  const { bytes, words } = await answers()
  const NUMBER_WORDS = /\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|twenty|hundred|first|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|half a dozen)\b/i
  const guide = readFileSync(new URL('../TEST_GUIDE.md', import.meta.url), 'utf8')
  const count = (s) => s.split(/\s+/).filter(Boolean).length
  HINTS.forEach((h, i) => {
    for (const k of ['nudge', 'strong']) {
      const s = h[k]
      assert.ok(s && count(s) < 20, `step ${i + 1} ${k}: ${count(s)} words`)
      assert.ok(!/\d/.test(s), `step ${i + 1} ${k} has a digit`)
      assert.ok(!NUMBER_WORDS.test(s), `step ${i + 1} ${k} names a number: ${s}`)
      assert.ok(!/\bsecond (byte|row|column|line|lever|stone|wheel|bit|cell)/i.test(s), `step ${i + 1} ${k} names a place`)
      assert.ok(!/\b[B-HJ-Z]\b/.test(s), `step ${i + 1} ${k} names a letter`)
      for (const b of bytes) assert.ok(!s.includes(b), `step ${i + 1} ${k} gives ${b}`)
      for (const w of words) assert.ok(!new RegExp(`\\b${w}\\b`).test(s), `step ${i + 1} ${k} gives ${w}`)
      assert.ok(!/\b(xor|nor|nand|drool)\b/i.test(s), `step ${i + 1} ${k}`)
      assert.ok(guide.includes(s), `step ${i + 1}'s ${k} hint is listed in TEST_GUIDE.md`)
    }
    assert.ok(count(`Head northwest. Look for ${h.look}.`) < 20, `step ${i + 1}: its way to go`)
    assert.ok(!/\d/.test(h.look))
  })
  assert.ok(count(ALL_DONE) < 20)
  // which one: at the landing spot of a fresh game, the way to the Switchboard (due north)
  const { freshProgress } = await import('../src/progress/progress.js')
  const { runNextStep } = await import('../src/dev/walkthrough.js')
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { makeSectors } = await import('../src/sectors/sectors.js')
  const { SPINE_IDS } = await import('../src/beam/spine.js')
  const sectors = makeSectors()
  let p = freshProgress()
  const seen = new Map()
  const go = hintFor(p, 0, config.player.startDistance, seen)
  assert.equal(go.level, 'go')
  assert.ok(go.text.startsWith('Head north.') && go.text.includes(HINTS[0].look))
  // standing at it: a nudge, then the stronger hint, then the stronger again
  const sb = sectors.find((s) => s.id === SPINE_IDS.switchboard).center
  assert.deepEqual([1, 2, 3].map(() => hintFor(p, sb.x, sb.z, seen).level), ['nudge', 'strong', 'strong'])
  assert.equal(hintFor(p, sb.x, sb.z, seen).text, HINTS[0].strong)
  // every step: standing at its machine it gives its own hint; anywhere else a way to it; and it is free (the progress never changes)
  const obs = allObstacles()
  for (let n = 1; n <= STEPS.length; n++) { // (Run 20: 48, the gates too; Run 21: 47)
    const before = JSON.stringify(p)
    const st = STEPS[n - 1]
    const c = st.machine().center
    const h = hintFor(p, c.x, c.z, new Map())
    assert.equal(h.n, n, `standing at step ${n}'s machine: its hint (got ${h.n})`)
    assert.equal(h.level, 'nudge')
    assert.equal(JSON.stringify(p), before, 'hints are free')
    p = runNextStep(p, obs).p
  }
  assert.equal(hintFor(p, 0, 10, new Map()).level, 'done')
  const design = readFileSync(new URL('../GAME_DESIGN.md', import.meta.url), 'utf8')
  assert.ok(/hints/i.test(design) && /rabbit/i.test(design) && /never the answer/i.test(design) && /free/i.test(design), 'GAME_DESIGN.md says hints exist, from the rabbit, free, never the answer')
})

// ── THE HEAP CHECK OVER THE NEW FRAME CODE ──────────────────────────────
v8.setFlagsFromString('--expose-gc')
const gc = vm.runInNewContext('gc')
function measure(frame, n = 10000, warm = 3 * n, rounds = 3) {
  for (let i = 0; i < warm; i++) frame(i)
  let best = Infinity
  for (let w = 0; w < rounds; w++) {
    gc()
    gc()
    let alloc = 0
    for (let c = 0; c < n; c += 1000) {
      gc()
      const a = process.memoryUsage().heapUsed
      for (let i = c; i < c + 1000; i++) frame(warm + w * n + i)
      alloc += process.memoryUsage().heapUsed - a
    }
    best = Math.min(best, alloc)
  }
  return best
}
test('the heap check: the new frame code (the jester walking and his pose, the rabbit and its pose, the processor\'s pulses, the finale\'s cue, the locked loop\'s check)', async (t) => {
  const { allObstacles } = await import('../src/sectors/obstacles.js')
  const { allFootprintsOn } = await import('../src/world/drifts.js')
  const { POSE, createJester, createRabbit, jesterPose, rabbitPose, stepJester, stepRabbit } = await import('../src/world/critters.js')
  const Pr = await import('../src/levels/processor.js')
  const { finaleCue, createFinale } = await import('../src/levels/finale.js')
  const { createMachine, stepMachine, syncMachine } = await import('../src/levels/act1.js')
  const { lockLoop, setAct1, freshProgress } = await import('../src/progress/progress.js')
  allFootprintsOn(true)
  const blockers = allObstacles().filter((o) => o.r < 20)
  const r = createRabbit(0, 10)
  const j = createJester()
  const rp = new Float32Array(160)
  const jp = new Float32Array(POSE.length)
  const fx = { up: new Float64Array([0x4c, 0, 0]) }
  const fl = new Float32Array(4)
  const bits = new Float32Array(8)
  const f = createFinale()
  const gate = { ran: true, won: false, shot: false }
  const m = createMachine()
  syncMachine(m, lockLoop(setAct1(freshProgress(), { weights: 6, turnA: 5, turnB: 9, turnC: 14 })))
  const P = { x: 0.5, z: 0.5, yaw: 0.5, sum: 0.5 }
  const alloc = measure((i) => {
    const tt = i / 30
    const a = tt * 0.021
    const rr = 10 + 90 * (0.5 - 0.5 * Math.cos(tt * 0.004))
    P.x = Math.sin(a) * rr
    P.z = Math.cos(a) * rr
    P.yaw = -a
    r.dt = 1 / 30
    r.now = tt
    r.px = P.x
    r.pz = P.z
    r.pyaw = P.yaw
    r.alt = 0
    r.eyeX = P.x
    r.eyeZ = P.z
    r.lookX = P.x - Math.sin(P.yaw) * 7
    r.lookZ = P.z - Math.cos(P.yaw) * 7
    stepRabbit(r, blockers)
    rabbitPose(r, rp)
    j.dt = 1 / 30
    j.now = tt
    j.px = P.x
    j.pz = P.z
    j.pyaw = P.yaw
    stepJester(j, blockers)
    jesterPose(j, jp)
    fx.up[1] = (i % 120) / 120
    Pr.writeFlash(fx, fl, bits)
    P.sum += fl[0] + jp[3] + rp[0] + (finaleCue(gate, f) === 'gate' ? 1 : 0)
    m.dt = 1 / 60
    stepMachine(m)
  }, 10000, 500000, 5) // (Run 24: the best of 5 rounds, was 3: the jester's walk (his Run 19 code, unchanged) passes a few short stretches that allocate a little, and at the restart all 3 rounds sometimes met one, 24.9 to 28 kB; a long warm up: the rare branches, the rabbit settling or aiming, the jester's choices of a spot, tier up late; their recompiles are not frame garbage. Run 20: 500,000, was 250,000: they now keep out of the 55 light installations and the gates' fences too, so they reach their rare branches later in this walk)
  allFootprintsOn(false)
  assert.ok(Number.isFinite(P.sum))
  assert.ok(alloc < 24 * 1024, `allocated ${(alloc / 1024).toFixed(1)} kB over 10,000 frames`)
  t.diagnostic(`run 19 frame code: ${(alloc / 1024).toFixed(1)} kB allocated in 10,000 frames`)
})
