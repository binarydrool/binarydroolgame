import config from '../../game.config.js'
import { decode } from './circuit.js'
import { PUZZLES } from './index.js'
import { PIECE, boardOf } from './specs.js'

// (Run 20) A GATE MACHINE'S LOOK, in plain JavaScript (the Node heap test
// runs its frame): its controls ease to their states (knife blades swing,
// plugs slide, levers flip, drums turn, diodes flip end for end), its lamps
// light, current runs along its wires as light (a shorted wire glows hot),
// its needles read (motion channels: the kit sets them), One Crystal's
// latch lifts or rattles jammed, Loops' jar fills and dumps by the Gate's
// beat, Light Jars' fuse flares. setGateReading(L, v) on a click (it may
// make garbage: a click is rare); stepGateLook(L) every frame (none).
// Each kind's resting pose for a state: [angle (radians), slide, slide2].
export const CONTROL_LOOK = {
  switch: (s) => [s ? 0 : 1.15, 0, 0], // a knife switch: closed lies in its clips, open swings out
  plug: (s) => [0, s ? 0 : 0.07, 0], // a plug link: in, or pulled out toward you
  lever: (s) => [s ? 0.55 : -0.55, 0, 0], // a lever: up (1) or down (0)
  tiny: (s) => [s ? 0.6 : -0.6, 0, 0],
  cells: (s) => [s ? 0.55 : -0.55, 0, 0],
  drum: (s) => [(s / 8) * Math.PI * 2, 0, 0], // a number drum: face s to the front
  diode: (s) => [s ? Math.PI : 0, 0, 0], // a diode: flipped end for end
}
export const KNIFE = 'switch'

export function createGateLook(key, piece) {
  const P = PUZZLES[key]
  const n = P.CONTROLS.length
  const spec = boardOf(key)
  const plug3 = spec.els.find((e) => e.type === 'plug3')
  const L = {
    key,
    piece,
    n,
    kinds: P.KINDS.map((k) => (k === 'switch' ? 0 : k === 'plug' ? 1 : k === 'lever' || k === 'cells' ? 2 : k === 'tiny' ? 3 : k === 'drum' ? 4 : k === 'diode' ? 5 : 6)),
    want: new Float64Array(n * 3), // each control's pose it eases to
    pose: new Float64Array(n * 3), // ...and where it is now
    to: new Float64Array(6), // (Light Jars' plug: its three spots, x and y)
    lamps: new Float64Array(3),
    wires: new Float64Array(8),
    bypass: new Float64Array(4),
    needle: new Float64Array(2),
    hot: 0,
    jam: 0,
    lift: 0,
    liftNow: 0.5,
    burn: 0,
    period: 1,
    solved: 0,
    now: 0.5,
    dt: 0.5,
    burnAt: -1e9,
    jamAt: -1e9,
    lastDump: -1,
    dumps: 0,
    beats: 0,
  }
  L.liftNow = 0
  L.now = 0
  L.dt = 0
  if (plug3) plug3.to.forEach(([dx, dy], i) => ((L.to[i * 2] = dx), (L.to[i * 2 + 1] = dy)))
  return L
}
// The machine set to v (a click, a load): its controls' poses to ease to, and what it reads.
export function setGateReading(L, v, snap = false) {
  const P = PUZZLES[L.key]
  const st = decode(P.CONTROLS, v)
  const kinds = P.KINDS
  for (let i = 0; i < L.n; i++) {
    let w
    if (kinds[i] === 'plug3') w = [0, L.to[st[i] * 2], L.to[st[i] * 2 + 1]]
    else w = CONTROL_LOOK[kinds[i]](st[i])
    for (let k = 0; k < 3; k++) {
      L.want[i * 3 + k] = w[k]
      if (snap) L.pose[i * 3 + k] = w[k]
    }
  }
  const r = P.read(v)
  L.lamps.fill(0)
  ;(r.lamps ?? []).forEach((a, i) => (L.lamps[i] = a))
  L.wires.fill(0)
  ;(r.wires ?? []).forEach((a, i) => (L.wires[i] = a))
  L.bypass.fill(0)
  ;(r.bypass ?? []).forEach((a, i) => (L.bypass[i] = a))
  L.needle[0] = r.needle ?? 0
  L.needle[1] = r.needle2 ?? 0
  L.hot = r.hot ? 1 : 0
  L.jam = r.jam ? 1 : 0
  L.lift = r.lift ? 1 : 0
  L.burn = r.burn ? 1 : 0
  L.period = r.period ?? 1
  if (snap) L.liftNow = L.lift
  return r
}

// One frame: set L.now (the Gate's clock: seconds), L.dt; it writes the pieces.
export function stepGateLook(L) {
  const K = config.circuit
  const p = L.piece
  const e = 1 - Math.exp(-L.dt * 9)
  for (let i = 0; i < L.n * 3; i++) L.pose[i] += (L.want[i] - L.pose[i]) * e
  for (let i = 0; i < L.n; i++) {
    const j = i * 4
    p[j] = L.pose[i * 3]
    p[j + 1] = L.pose[i * 3 + 1]
    p[j + 2] = L.pose[i * 3 + 2]
    p[j + 3] = 0
  }
  const glow = config.circuit.litGlow
  // the lamps (lit by their share of full brightness); a shorted circuit flickers them dark
  for (let i = 0; i < 3; i++) p[(PIECE.lamp + i) * 4 + 3] = L.lamps[i] > 0.02 ? Math.min(1, 0.25 + L.lamps[i]) : 0
  // the wires: their current as running light; hot when shorted (2 and over)
  const burnK = L.burn ? Math.max(0, 1 - (L.now - L.burnAt) / K.fuseSeconds) : 0
  for (let g = 0; g < 8; g++) p[(PIECE.wire + g) * 4 + 3] = L.hot && L.wires[g] > 0.5 ? 2 + (L.burn ? burnK : 0.8 + 0.2 * Math.sin(L.now * 37 + g)) : L.wires[g]
  for (let c = 0; c < 4; c++) p[(PIECE.bypass + c) * 4 + 3] = L.hot && L.bypass[c] > 0 ? 2.9 : L.bypass[c]
  // One Crystal's latch: it lifts at the carved pull; jammed, it rattles a moment and stays down
  L.liftNow += ((L.lift ? 1 : 0) - L.liftNow) * (1 - Math.exp(-L.dt * 4))
  const lt = PIECE.latch * 4
  const jamK = Math.max(0, 1 - (L.now - L.jamAt) / K.jamSeconds)
  p[lt] = jamK * 0.06 * Math.sin(L.now * 60)
  p[lt + 1] = L.liftNow * 0.07 + jamK * 0.006 * Math.sin(L.now * 47)
  // Light Jars' fuse flares as it burns
  p[PIECE.fuse * 4 + 3] = L.burn ? 2 + burnK : L.wires[0] > 0 ? 0.4 : 0
  // Loops' jar fills through its resistor and dumps every period beats; the Gate's beat lamp every BEAT beats
  const beat = config.act5.beat
  const b = L.now / beat
  const per = Math.max(1, L.period)
  const ph = b / per - Math.floor(b / per)
  const since = ph * per * beat
  p[PIECE.jar * 4 + 3] = 0.12 + 0.55 * ph * ph + (since < K.blinkSeconds ? 1.6 : 0)
  const bp = b / 9 - Math.floor(b / 9)
  p[PIECE.beat * 4 + 3] = bp * 9 * beat < K.blinkSeconds ? 1.4 : 0.08
  // (the count of the jar's dumps, for the kit: its blink keeping time with the beat lamp)
  const dump = Math.floor(b / per)
  if (dump !== L.lastDump) {
    L.lastDump = dump
    L.dumps++
  }
  void glow
}
