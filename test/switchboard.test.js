// Level 1, the Switchboard (src/levels/switchboard.js): one play. A solver
// reads the light (the green start, yellow 1, blue 0) and solves it; the
// byte (a capital I); the timing (1.5 beats a slot, even slots with gaps,
// one green blink, an exact loop, nothing random); the surge's straight
// path through the Gate to Sector A; and the panel, its levers, its lamp,
// its emitter and its cables standing on the sand (levels/layout.js).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import config from '../src/game.config.js'
import { byteOf, makeSectors } from '../src/sectors/sectors.js'
import { groundAt } from '../src/world/ground.js'
import { switchboardLayout } from '../src/levels/layout.js'
import { surgePath } from '../src/sectors/surge.js'
import { opensOf } from '../src/progress/progress.js'
import { BYTE, SWITCHES, createSwitchboard, flip, matches, readByte, sequenceOf, signalAt, slotAt } from '../src/levels/switchboard.js'

const B = config.switchboard
// the game's own timing, as SwitchboardScene.jsx passes it
const seq = sequenceOf({ slot: B.slotBeats, pulse: B.pulseShare })

// The solver: read the byte off the orb (as a player would: wait for the
// green, then 8 colors), then flip exactly the levers that are wrong.
function solve(state, from = 0) {
  const byte = readByte(seq, from)
  assert.equal(byte, BYTE, 'the orb shows the byte it wants')
  const events = []
  for (let i = 0; i < SWITCHES; i++) {
    if (state.switches[i] !== (byte[i] === '1')) {
      const r = flip(state, i)
      state = r.state
      events.push(...r.events)
    }
  }
  return { state, events }
}

// the light, sampled finely over one showing: [beat, light]
function samples(s, perBeat = 40) {
  const out = []
  for (let b = 0; b < s.length; b += 1 / perBeat) out.push([b, signalAt(s, b)])
  return out
}

test('a solver reads the light and solves it in one play', () => {
  // from any moment of the showing (it waits for the green)
  for (const from of [0, 0.3, 2.9, 5.5, seq.length - 0.2, seq.length * 3 + 1.1]) {
    const r = solve(createSwitchboard(), from)
    assert.equal(r.state.solved, true, `solved, reading from beat ${from}`)
    assert.equal(r.events.filter((e) => e === 'match').length, 1, 'exactly one match')
    assert.equal(r.events.at(-1), 'match', 'it completes by itself the moment the levers match')
  }
  // once solved the levers stay put
  const done = solve(createSwitchboard()).state
  assert.deepEqual(flip(done, 3), { state: done, events: [] })
  assert.ok(matches(createSwitchboard(true).switches), 'a solved save shows the byte on the levers')
})

test('the byte is 01001001 (a capital I), and only it matches', () => {
  assert.equal(BYTE, '01001001')
  assert.equal(BYTE, byteOf('I'))
  for (let n = 0; n < 256; n++) {
    const bits = n.toString(2).padStart(8, '0')
    assert.equal(matches(bits.split('').map((b) => b === '1')), bits === BYTE, bits)
  }
  // a wrong answer does nothing bad: every lever flips, nothing else happens
  let st = createSwitchboard()
  for (let i = 0; i < SWITCHES; i++) {
    const r = flip(st, i)
    assert.equal(r.state.switches[i], !st.switches[i])
    st = r.state
  }
  assert.equal(flip(st, 8).events.length, 0, 'no ninth lever')
  assert.equal(flip(st, -1).events.length, 0)
})

test('the timing: 1.5 beats a slot, even slots with a gap each, one green blink, it loops exactly', () => {
  assert.equal(seq.beatsPerSlot, 1.5, 'one and a half beats a slot')
  const n = BYTE.length
  assert.equal(seq.length, (n + 1) * seq.beatsPerSlot, 'a showing is the green blink plus 8 slots')
  for (let j = 0; j < 40; j++) {
    const b = ((j + 0.5) / 40) * seq.beatsPerSlot * seq.pulse
    assert.equal(signalAt(seq, b), 'start', `green at beat ${b.toFixed(3)}`)
    assert.equal(slotAt(seq, b), -1)
  }
  assert.equal(signalAt(seq, seq.beatsPerSlot * (seq.pulse + (1 - seq.pulse) / 2)), 'dark', 'a gap after the green')
  for (let k = 0; k < n; k++) {
    const from = (k + 1) * seq.beatsPerSlot
    const want = BYTE[k] === '1' ? 'one' : 'zero'
    for (let j = 0; j < 40; j++) {
      const b = from + ((j + 0.5) / 40) * seq.beatsPerSlot * seq.pulse
      assert.equal(signalAt(seq, b), want, `slot ${k}`)
      assert.equal(slotAt(seq, b), k)
    }
    assert.equal(signalAt(seq, from + seq.beatsPerSlot * (seq.pulse + (1 - seq.pulse) / 2)), 'dark', 'each slot ends in a gap')
  }
  // exactly 9 pulses (1 green + 8), all the same length; exactly one green
  const runs = []
  let run = null
  for (const [, light] of samples(seq)) {
    if (light === 'dark') {
      if (run) runs.push(run)
      run = null
    } else if (!run) run = { light, len: 1 }
    else run.len++
  }
  if (run) runs.push(run)
  assert.equal(runs.length, n + 1, 'one pulse per slot plus the green')
  assert.equal(runs.filter((r) => r.light === 'start').length, 1, 'one green blink a showing')
  assert.equal(runs[0].light, 'start', 'the green comes first')
  const lens = runs.map((r) => r.len)
  assert.ok(Math.max(...lens) - Math.min(...lens) <= 1, `every pulse as long as the others (${lens})`)
  for (const b of [0.01, 0.3, 1.7, seq.length / 2, seq.length - 0.01]) {
    assert.equal(signalAt(seq, b), signalAt(seq, b + seq.length), 'it repeats exactly')
    assert.equal(signalAt(seq, b), signalAt(seq, b + seq.length * 7))
  }
  assert.ok(new Set([B.oneColor, B.zeroColor, B.startColor]).size === 3, 'three different colors')
})

test('nothing in the timing is random', () => {
  const before = samples(seq, 30)
  const real = Math.random
  Math.random = () => {
    throw new Error('the timing asked for a random number')
  }
  try {
    assert.deepEqual(samples(seq, 30), before, 'the same light at the same beat, every time')
    solve(createSwitchboard())
  } finally {
    Math.random = real
  }
})

test('the surge runs straight from the panel through the Gate to Sector A', () => {
  const sectors = makeSectors()
  const from = sectors.find((s) => s.level === 1 && s.ring > 0)
  const opens = opensOf(from.id)
  assert.equal(opens.length, 1, 'the Switchboard opens one sector')
  const to = sectors.find((s) => s.id === opens[0])
  assert.equal(to.name, 'The Pulley')
  assert.deepEqual([to.ring, to.slice], [4, 5], 'Sector A: Ring 4 slice 5, just south of the Gate')
  const lay = switchboardLayout(from.center)
  const path = surgePath(lay.panel, to, B.surge.step)
  const pts = path.points
  assert.ok(Math.hypot(pts[0].x - lay.panel.x, pts[0].z - lay.panel.z) < 1e-9, 'it starts at the panel')
  const end = pts[pts.length - 1]
  assert.ok(Math.hypot(end.x - to.center.x, end.z - to.center.z) < 1e-9, "it ends at Sector A's middle")
  assert.ok(Math.abs(end.s - path.length) < 1e-9)
  let throughGate = false
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z)
    assert.ok(d <= B.surge.step + 1e-6, 'points close together')
    assert.ok(Math.abs(pts[i].s - pts[i - 1].s - d) < 1e-9, 's counts meters along')
    assert.ok(Math.abs(pts[i].x) < 1e-6, 'straight along the beam line (x = 0)')
    if (Math.hypot(pts[i].x, pts[i].z) < config.world.gate.radius) throughGate = true
  }
  assert.ok(throughGate, "through the Gate's middle")
  assert.ok(path.length / B.surge.speed < 9, `it lands in a few seconds (${(path.length / B.surge.speed).toFixed(1)} s)`)
})

test('the panel, its levers, lamp, emitter and cables sit on the sand (within 2 cm), on its flat pad', () => {
  const sectors = makeSectors()
  const s = sectors.find((x) => x.level === 1 && x.ring > 0)
  const lay = switchboardLayout(s.center)
  const near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.02, `${what} (${(a - b).toFixed(3)} m)`)
  near(lay.panel.y, groundAt(lay.panel.x, lay.panel.z), 'the panel at its middle')
  lay.panel.foot.forEach((p, i) => near(lay.panel.y, groundAt(p.x, p.z), `the plinth's footprint, point ${i}`))
  lay.levers.forEach((lv, k) => {
    near(lv.y, lay.panel.y, `lever ${k + 1}: the sand under it is the panel's base`)
    assert.ok(lv.ly > 1.0 && lv.ly < 1.6, 'the levers at about chest height')
  })
  assert.equal(lay.levers.length, 8)
  for (let k = 1; k < 8; k++) assert.ok(lay.levers[k].lx > lay.levers[k - 1].lx, 'left to right')
  // one lamp at the top, the emitter in the middle between the levers and the lamp
  assert.equal(lay.lamp.lx, 0)
  assert.equal(lay.emitter.lx, 0)
  assert.ok(lay.lamp.ly > lay.emitter.ly && lay.emitter.ly > B.levers.height + B.levers.slotTall / 2, 'the emitter sits between the levers and the lamp')
  assert.ok(lay.lamp.ly < B.panel.height, 'the lamp is on the face')
  assert.equal(lay.sign, undefined, 'no picture sign: the light on top is enough')
  for (const c of lay.cables) {
    for (const p of c) {
      if (p.s < 0.8 || p.s > B.cables.length - 1.4) continue // (down the plinth; sinking in)
      near(p.y + p.ly - B.cables.radius, groundAt(p.x, p.z), 'a cable lies on the sand')
    }
    assert.ok(c[c.length - 1].ly < 0, 'it ends sunk into the sand')
    const a = c[0]
    const b = c[c.length - 1]
    assert.ok(Math.hypot(b.x, b.z) < Math.hypot(a.x, a.z), 'it runs toward the Gate')
  }
})
