// Level 1, the Switchboard (src/levels/switchboard.js): a solver that reads
// the light (the green start, yellow 1, blue 0) and solves every layer; the
// two fixed bytes; the timing (even slots with gaps, one green blink, an
// exact loop, the speeds, nothing random); the surge's path; and the panel,
// its levers and cables standing on the sand (levels/layout.js).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import config from '../src/game.config.js'
import { byteOf, makeSectors } from '../src/sectors/sectors.js'
import { groundAt } from '../src/world/ground.js'
import { switchboardLayout } from '../src/levels/layout.js'
import { surgePath, surgeSeam } from '../src/sectors/surge.js'
import { nextInChain } from '../src/progress/progress.js'
import {
  ALL_SWITCHES,
  LEARN_BYTE,
  PROVE_BYTE,
  SWITCHES,
  activeSwitches,
  createSwitchboard,
  flip,
  matches,
  newMasterByte,
  readByte,
  replayMaster,
  sequenceOf,
  signalAt,
} from '../src/levels/switchboard.js'

const seeded = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)
// the game's own timing (config.switchboard), as SwitchboardScene.jsx passes it
const B = config.switchboard
const TIMING = { slot: { learn: B.learnBeats, prove: B.proveBeats, master: B.masterBeats }, pulse: B.pulseShare }
const seqOf = (state) => sequenceOf(state, TIMING)

// The solver: read the byte off the orb (as a player would: wait for the
// green, then 8 colors), then flip exactly the levers that are wrong.
function solveLayer(state, rng, from = 0) {
  const byte = readByte(seqOf(state), from)
  assert.equal(byte, state.byte, `${state.layer}: the orb shows the byte it wants`)
  const events = []
  for (let i = 0; i < SWITCHES; i++) {
    if (state.switches[i] !== (byte[i] === '1')) {
      const r = flip(state, i, rng)
      state = r.state
      events.push(...r.events)
    }
  }
  return { state, events }
}

test('a solver reads the light and solves Learn, Prove and Master', () => {
  const rng = seeded(1)
  let st = createSwitchboard({}, rng)
  assert.equal(st.layer, 'learn')
  // from any moment of the showing (it waits for the green)
  let r = solveLayer(st, rng, 3.3)
  assert.ok(r.events.includes('learn'))
  st = r.state
  assert.equal(st.layer, 'prove')
  assert.ok(st.switches.every((s) => !s), 'after Learn every lever is back down')
  r = solveLayer(st, rng, 5.9)
  assert.ok(r.events.includes('prove'))
  st = r.state
  assert.equal(st.layer, 'master')
  assert.ok(st.switches.every((s) => !s), 'after Prove every lever is back down')
  // Master waits for its button; then it shows its byte once
  st = replayMaster(st, rng)
  assert.equal(st.shows, 1)
  r = solveLayer(st, rng)
  assert.ok(r.events.includes('master'))
  assert.equal(r.state.layer, 'done')
  // done: the levers are free to play with (no more events)
  const d = flip(r.state, 3, rng)
  assert.deepEqual(d.events, ['flip'])
})

test('Learn is 10101010 and Prove is 01001001 (a capital I)', () => {
  assert.equal(LEARN_BYTE, '10101010')
  assert.equal(PROVE_BYTE, '01001001')
  assert.equal(PROVE_BYTE, byteOf('I'))
  assert.equal(createSwitchboard({}).byte, '10101010')
  assert.equal(createSwitchboard({ learn: true }).byte, '01001001')
  assert.equal(readByte(seqOf(createSwitchboard({}))), '10101010')
  assert.equal(readByte(seqOf(createSwitchboard({ learn: true }))), '01001001')
})

test('all 8 levers work in every layer; only the exact byte matches; wrong answers do nothing bad', () => {
  for (const layer of ['learn', 'prove', 'master', 'done']) {
    assert.deepEqual(activeSwitches(layer), ALL_SWITCHES)
    const st = { ...createSwitchboard({}), layer, shows: 1, byte: '11111111' }
    for (let i = 0; i < SWITCHES; i++) {
      const r = flip(st, i)
      assert.notEqual(r.state, st, `${layer}: lever ${i} flips`)
      assert.equal(r.state.switches[i], true)
    }
  }
  for (let n = 0; n < 256; n++) {
    const byte = n.toString(2).padStart(8, '0')
    const sw = byte.split('').map((b) => b === '1')
    assert.ok(matches(sw, byte))
    for (let i = 0; i < 8; i++) {
      const wrong = sw.slice()
      wrong[i] = !wrong[i]
      assert.ok(!matches(wrong, byte))
    }
  }
  // flipping every lever up in Learn: no match (it wants 10101010), no game over
  let st = createSwitchboard({})
  for (let i = 0; i < 8; i++) st = flip(st, i).state
  assert.equal(st.layer, 'learn')
  assert.equal(flip(st, 8).state, st, 'no ninth lever')
})

test('Master: a new byte on every press, never the last, never what the levers show; it only counts once shown', () => {
  const rng = seeded(42)
  let st = createSwitchboard({ learn: true, prove: true }, rng)
  assert.equal(st.layer, 'master')
  assert.equal(st.shows, 0, 'it waits for its button')
  // setting the levers to the unseen byte doesn't count
  let blind = st
  for (let i = 0; i < 8; i++) if (st.byte[i] === '1') blind = flip(blind, i, rng).state
  assert.equal(blind.layer, 'master', 'an unseen byte never pays')
  const seq = seqOf(replayMaster(st, rng))
  assert.equal(seq.loop, false, 'shown only once')
  assert.equal(signalAt(seq, seq.length + 2).light, 'rest', 'the orb rests after its one showing')
  const seen = []
  for (let k = 0; k < 300; k++) {
    const nx = replayMaster(st, rng)
    assert.match(nx.byte, /^[01]{8}$/)
    assert.notEqual(nx.byte, st.byte, 'never the last one')
    assert.notEqual(nx.byte, st.switches.map((s) => (s ? '1' : '0')).join(''), 'never what the levers show')
    assert.equal(nx.shows, st.shows + 1)
    st = nx
    seen.push(st.byte)
    if (k % 7 === 0) st = flip(st, k % 8, rng).state // the levers move too
  }
  assert.ok(new Set(seen).size > 60, 'the bytes really vary')
  const stuck = () => 0
  const a = newMasterByte(stuck, null, Array(8).fill(false))
  const b = newMasterByte(stuck, a, Array(8).fill(false))
  assert.notEqual(a, '00000000')
  assert.notEqual(a, b)
})

// Samples a showing finely: [beat, light, slot] every 1/200 of a beat.
function samples(seq, beats = seq.length) {
  const out = []
  for (let i = 0; i < beats * 200; i++) {
    const b = i / 200
    const s = signalAt(seq, b)
    out.push([b, s.light, s.slot])
  }
  return out
}

test('the timing: even slots with a gap each, one green blink starts every showing, it loops exactly', () => {
  const states = [createSwitchboard({}), createSwitchboard({ learn: true }), replayMaster(createSwitchboard({ learn: true, prove: true }, seeded(3)), seeded(4))]
  for (const state of states) {
    const seq = seqOf(state)
    const n = state.byte.length
    assert.equal(seq.length, (n + 1) * seq.beatsPerSlot, 'a showing is the green blink plus 8 slots')
    // the green blink: the first slot, lit then its gap
    for (let j = 0; j < 40; j++) {
      const b = ((j + 0.5) / 40) * seq.beatsPerSlot * seq.pulse
      assert.equal(signalAt(seq, b).light, 'start', `${state.layer}: green at beat ${b.toFixed(3)}`)
    }
    assert.equal(signalAt(seq, seq.beatsPerSlot * (seq.pulse + (1 - seq.pulse) / 2)).light, 'dark', 'a gap after the green')
    for (let k = 0; k < n; k++) {
      const from = (k + 1) * seq.beatsPerSlot // every slot starts exactly one slot after the last
      const want = state.byte[k] === '1' ? 'one' : 'zero'
      for (let j = 0; j < 40; j++) {
        const b = from + ((j + 0.5) / 40) * seq.beatsPerSlot * seq.pulse
        const s = signalAt(seq, b)
        assert.equal(s.light, want, `${state.layer} slot ${k}`)
        assert.equal(s.slot, k)
      }
      assert.equal(signalAt(seq, from + seq.beatsPerSlot * (seq.pulse + (1 - seq.pulse) / 2)).light, 'dark', 'each slot ends in a gap')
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
    assert.equal(runs.length, n + 1, `${state.layer}: one pulse per slot plus the green`)
    assert.equal(runs.filter((r) => r.light === 'start').length, 1, 'one green blink a showing')
    assert.equal(runs[0].light, 'start', 'the green comes first')
    const lens = runs.map((r) => r.len)
    assert.ok(Math.max(...lens) - Math.min(...lens) <= 1, `${state.layer}: every pulse as long as the others (${lens})`)
    if (seq.loop) {
      for (const b of [0.01, 0.3, 1.7, seq.length / 2, seq.length - 0.01]) {
        assert.deepEqual(signalAt(seq, b), signalAt(seq, b + seq.length), 'it repeats exactly')
        assert.deepEqual(signalAt(seq, b), signalAt(seq, b + seq.length * 7))
      }
    }
  }
  const [learn, prove, master] = states.map(seqOf)
  assert.ok(learn.beatsPerSlot > prove.beatsPerSlot && prove.beatsPerSlot > master.beatsPerSlot, 'Learn slower, Master faster')
  assert.equal(prove.beatsPerSlot, 1, 'Prove: one slot per beat')
  assert.equal(master.beatsPerSlot, 0.5, 'Master: half a beat a slot')
  assert.ok(learn.loop && prove.loop && !master.loop)
  assert.equal(signalAt(seqOf({ ...createSwitchboard({}), layer: 'done' }), 3).light, 'rest', 'done: the orb rests')
  assert.ok(new Set([B.oneColor, B.zeroColor, B.startColor]).size === 3, 'three different colors')
})

test('nothing in the timing is random', () => {
  const states = [createSwitchboard({}), createSwitchboard({ learn: true }), { ...createSwitchboard({ learn: true }), layer: 'master', byte: '10011010', shows: 1 }]
  const before = states.map((s) => samples(seqOf(s), 30))
  const real = Math.random
  Math.random = () => {
    throw new Error('the timing asked for a random number')
  }
  try {
    const again = states.map((s) => samples(seqOf(s), 30))
    assert.deepEqual(again, before, 'the same light at the same beat, every time')
  } finally {
    Math.random = real
  }
})

test('the surge starts at the panel, runs along the seams, and ends at the next sector', () => {
  const sectors = makeSectors()
  const from = sectors.find((s) => s.level === 1 && s.ring > 0)
  const to = sectors.find((s) => s.id === nextInChain(from.id))
  assert.equal(to.name, 'The Scale')
  const lay = switchboardLayout(from.center)
  const path = surgePath(lay.panel, from, to, B.surge.step)
  const pts = path.points
  assert.ok(Math.hypot(pts[0].x - lay.panel.x, pts[0].z - lay.panel.z) < 1e-9, 'it starts at the panel')
  const end = pts[pts.length - 1]
  assert.ok(Math.hypot(end.x - to.center.x, end.z - to.center.z) < 1e-9, "it ends at the next sector's middle")
  assert.ok(Math.abs(end.s - path.length) < 1e-9)
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z)
    assert.ok(d <= B.surge.step + 1e-6, 'points close together')
    assert.ok(Math.abs(pts[i].s - pts[i - 1].s - d) < 1e-9, 's counts meters along')
  }
  // its middle runs along the seam circle between Ring 1 and Ring 2
  const seam = surgeSeam(from, to)
  assert.equal(seam, from.bounds.inner)
  const onSeam = pts.filter((p) => Math.abs(Math.hypot(p.x, p.z) - seam) < 1e-6)
  assert.ok(onSeam.length > pts.length * 0.6, 'most of it follows the seam')
  // every sector to the next, all the way to the Gate, works the same way
  for (const s of sectors) {
    const nid = nextInChain(s.id)
    if (!nid || s.ring === 0) continue
    const t = sectors.find((x) => x.id === nid)
    const p = surgePath(s.center, s, t, 1)
    const e = p.points[p.points.length - 1]
    assert.ok(Math.hypot(e.x - t.center.x, e.z - t.center.z) < 1e-9, `sector ${s.id} → ${nid}`)
  }
})

test('the panel, its levers and its cables sit on the sand (within 2 cm), on its flat pad', () => {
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
  for (const c of lay.cables) {
    for (const p of c) {
      if (p.s < 0.8 || p.s > B.cables.length - 1.4) continue // (down the plinth; sinking in)
      near(p.y + p.ly - B.cables.radius, groundAt(p.x, p.z), 'a cable lies on the sand')
    }
    assert.ok(c[c.length - 1].ly < 0, 'it ends sunk into the sand')
    // toward the Gate
    const a = c[0]
    const b = c[c.length - 1]
    assert.ok(Math.hypot(b.x, b.z) < Math.hypot(a.x, a.z), 'it runs toward the Gate')
  }
  // the sign hangs on the panel's side at about eye height
  assert.ok(lay.sign.ly > 1.2 && lay.sign.ly < 1.8)
  assert.ok(lay.sign.lx > B.panel.width / 2)
})
