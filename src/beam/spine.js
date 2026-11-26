import config from '../game.config.js'
import { DISC, sectorIdOf } from '../sectors/geometry.js'
import { makeSectors } from '../sectors/sectors.js'
import { sceneFrame, switchboardLayout } from '../levels/layout.js'
import { groundAt } from '../world/ground.js'
import { createTrace, cubeBottom, endsIn, makeCube, makeShape, traceBeam, windowSpans } from './beam.js'

// THE BEAM SPINE, Act 1 (GAME_DESIGN.md): the Switchboard's laser runs
// straight through the Gate to Sector A (the Pulley), A's mirror cube sends
// it up and left to B, B's across to C, and C's back into the Switchboard.
// Hold it there 9 s and the machine locks (light feeding itself: a bit
// remembered). Plain JavaScript: the Node tests solve it; the 3D side
// draws it (world/Laser.jsx).
//
// Where things stand (each at its sector's middle, on its flat sand pad):
//  Switchboard  Ring 1 slice 1: the emitter on its face (it fires toward the Gate)
//  A, the Pulley  Ring 4 slice 5: just south of the Gate, near where you land.
//               Its cube hangs in a frame of two posts; a receiver stone
//               stands behind it (the beam ends there while the cube is low).
//  B  Ring 3 slice 8 (upper left)    C  Ring 3 slice 2 (upper right):
//               a cube on a stone stand, at the beam's height.
// The legs (straight lines): Switchboard → A through the Gate's middle (the
// Gate lets it pass), A → B, B → C, C → the Switchboard; none of the last
// three comes near the Gate column or a blocker (tested).
// Each cube's turn 0 (angle0) is set so that exactly one turn of its 16
// sends the beam to the next stop: RIGHT_TURNS. Its right height (the one
// pulley step whose mirror window spans the beam) follows from the config.

export const SPINE_IDS = { switchboard: sectorIdOf(1, 1), A: sectorIdOf(4, 5), B: sectorIdOf(3, 8), C: sectorIdOf(3, 2) }
// the turn (0..15) that sends each cube's leg on (design data: the puzzles' answers)
export const RIGHT_TURNS = { A: 0, B: 9, C: 14 }
export const LEGS = ['A', 'B', 'C']

const norm = (x, z) => {
  const l = Math.hypot(x, z) || 1
  return { x: x / l, z: z / l }
}

// Builds the spine's world, its laser and its three cubes (fresh objects:
// call once, then change cube.turn and cube.height in place).
export function makeSpine(sectors = makeSectors()) {
  const Bm = config.beam
  const K = Bm.cube
  const SB = config.switchboard
  const byId = (id) => sectors.find((s) => s.id === id)
  const sb = byId(SPINE_IDS.switchboard)
  const lay = switchboardLayout(sb.center)
  const dir = { x: Math.sin(lay.turn), z: Math.cos(lay.turn) } // the panel's face: toward the Gate
  const laser = { x: lay.emitter.x, z: lay.emitter.z, y: lay.panel.y + SB.emitter.height, dx: dir.x, dz: dir.z }
  // the Switchboard itself is a target: its stone body
  const board = makeShape({ id: 'switchboard', kind: 'box', x: lay.panel.x, z: lay.panel.z, hx: SB.panel.width / 2, hz: SB.panel.depth / 2 + 0.01, angle: lay.turn, y0: lay.panel.y, y1: lay.panel.y + SB.panel.pillarHeight })

  const cube = (key) => {
    const s = byId(SPINE_IDS[key])
    return makeCube({ id: key, sector: s.id, x: s.center.x, z: s.center.z, y: groundAt(s.center.x, s.center.z), size: K.size, mirror: K.mirror, step: K.step, base: K.base, turnSteps: K.turnSteps })
  }
  const cubes = { A: cube('A'), B: cube('B'), C: cube('C') }
  // the one pulley step whose mirror window spans the beam
  const rightHeight = (c) => {
    const keep = c.height
    let found = -1
    for (let h = 0; h < 16; h++) {
      c.height = h
      if (windowSpans(c, laser.y)) found = h
    }
    c.height = keep
    return found
  }
  // each cube's turn 0, so that RIGHT_TURNS[key] aims it exactly at the next stop
  const stops = [cubes.A, cubes.B, cubes.C, { x: laser.x, z: laser.z }] // C aims back at the emitter, in the Switchboard's face
  // The beam reflects where it meets the mirror's face (half a cube in
  // front of the middle), so each aim is worked out from that point: the
  // incoming beam passes through the cube's middle, and the bounced one
  // leaves from the face point straight through the next stop's middle.
  let din = dir
  let ox = laser.x
  let oz = laser.z
  const rightHeights = {}
  LEGS.forEach((key, i) => {
    const c = cubes[key]
    const next = stops[i + 1]
    let n = norm(next.x - c.x - din.x, next.z - c.z - din.z)
    let px = c.x
    let pz = c.z
    for (let k = 0; k < 8; k++) {
      // where the incoming beam meets the face plane (through the middle + n × size/2)
      const qx = c.x + n.x * (K.size / 2)
      const qz = c.z + n.z * (K.size / 2)
      const t = ((qx - ox) * n.x + (qz - oz) * n.z) / (din.x * n.x + din.z * n.z)
      px = ox + din.x * t
      pz = oz + din.z * t
      const dout = norm(next.x - px, next.z - pz)
      n = norm(dout.x - din.x, dout.z - din.z) // the mirror's normal halves the turn
    }
    c.angle0 = Math.atan2(n.x, n.z) - (RIGHT_TURNS[key] * Math.PI * 2) / K.turnSteps
    rightHeights[key] = rightHeight(c)
    din = norm(next.x - px, next.z - pz)
    ox = px
    oz = pz
  })
  // where they start: A hangs low (the beam passes over it into its
  // receiver), B and C sit at the beam's height on their stands, all at turn 0
  cubes.A.height = 0
  cubes.B.height = rightHeights.B
  cubes.C.height = rightHeights.C

  // A's frame and receiver, B's and C's stands
  const P = Bm.pulley
  const fa = sceneFrame({ x: cubes.A.x, z: cubes.A.z })
  const blockers = []
  for (const sx of [-1, 1]) {
    const w = fa.toWorld(sx * P.spread, 0)
    blockers.push(makeShape({ id: `A post ${sx < 0 ? 'left' : 'right'}`, kind: 'circle', x: w.x, z: w.z, r: P.post, y0: cubes.A.y, y1: cubes.A.y + P.height }))
  }
  blockers.push(makeShape({ id: 'A top', kind: 'box', x: cubes.A.x, z: cubes.A.z, hx: P.spread + P.post, hz: P.post, angle: fa.turn, y0: cubes.A.y + P.height - 0.15, y1: cubes.A.y + P.height }))
  for (const key of ['B', 'C']) {
    const c = cubes[key]
    blockers.push(makeShape({ id: `${key} stand`, kind: 'circle', x: c.x, z: c.z, r: Bm.stand, y0: c.y, y1: cubeBottom(c) }))
  }
  const back = fa.toWorld(0, -Bm.receiverBack)
  const receiverA = makeShape({ id: 'A receiver', kind: 'box', x: back.x, z: back.z, hx: Bm.receiverSize / 2, hz: 0.15, angle: fa.turn, y0: cubes.A.y, y1: cubes.A.y + Bm.receiverHeight })

  const world = {
    edge: DISC.edge,
    passes: [makeShape({ id: 'gate', kind: 'circle', x: 0, z: 0, r: config.world.gate.radius })],
    blockers,
    targets: [board, receiverA],
    cubes: [cubes.A, cubes.B, cubes.C],
  }
  return { world, laser, cubes, board, receiverA, rightHeights, layout: lay }
}

// Does cube `key`'s leg work with the beam as it is? (it bounced off that
// cube and the very next thing it reached is the next stop)
function legWorks(spine, trace, key) {
  const i = LEGS.indexOf(key)
  if (trace.nBounced <= i || trace.bounced[i] !== spine.cubes[key]) return false
  if (key === 'C') return trace.nBounced === 3 && endsIn(trace, 'switchboard')
  const next = spine.cubes[LEGS[i + 1]]
  return trace.nBounced > i + 1 ? trace.bounced[i + 1] === next : trace.end === next
}

// THE SOLVER: for A, then B, then C (each with the ones before it set),
// tries every turn and height and keeps the ones that send its leg on.
// Returns { A: [{ turn, height }], B: [...], C: [...] } (every working
// setting) and leaves each cube on its first working one (if any).
export function solveSpine(spine, trace = createTrace(config.beam.maxBounces)) {
  const found = {}
  for (const key of LEGS) {
    const c = spine.cubes[key]
    found[key] = []
    for (let turn = 0; turn < c.turnSteps; turn++) {
      for (let height = 0; height < 16; height++) {
        c.turn = turn
        c.height = height
        traceBeam(spine.world, spine.laser, trace)
        if (legWorks(spine, trace, key)) found[key].push({ turn, height })
      }
    }
    const first = found[key][0]
    if (first) {
      c.turn = first.turn
      c.height = first.height
    }
  }
  return found
}

// Puts every cube back where it starts.
export function resetSpine(spine) {
  for (const key of LEGS) spine.cubes[key].turn = 0
  spine.cubes.A.height = 0
  spine.cubes.B.height = spine.rightHeights.B
  spine.cubes.C.height = spine.rightHeights.C
}
