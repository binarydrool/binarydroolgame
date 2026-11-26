import config from '../game.config.js'
import { DISC, sectorIdOf } from '../sectors/geometry.js'
import { makeSectors } from '../sectors/sectors.js'
import { pulleyLayout, sceneFrame, switchboardLayout, turntableLayout } from '../levels/layout.js'
import { groundAt } from '../world/ground.js'
import { createTrace, cubeBottom, endsIn, makeCube, makeShape, traceBeam, windowSpans } from './beam.js'

// THE BEAM SPINE, Act 1 (GAME_DESIGN.md): the Switchboard's laser runs
// straight through the Gate to Sector A (the Pulley), A's mirror cube sends
// it up and left to B, B's across to C, and C's back into the Switchboard's
// center light. Hold it there 9 s and the machine locks red (light feeding
// itself: a bit remembered). Plain JavaScript: the Node tests solve it; the
// 3D side draws it (world/Laser.jsx) and the puzzles set it (levels/act1.js).
//
// Where things stand (each at its sector's middle, on its flat sand pad):
//  Switchboard  Ring 1 slice 1: the emitter on its face (it fires toward the Gate)
//  A, the Pulley  Ring 4 slice 5: just south of the Gate, behind where you
//               land. Its cube hangs on a chain in a brass frame: its notch
//               (0 to 15) is the weights hung (8, 4, 2, 1), its turn is
//               A's 4 lever dial. A backstop stone stands behind it (the
//               beam ends there while the cube is out of it).
//  B  Ring 3 slice 8 (upper left)    C  Ring 3 slice 2 (upper right):
//               a cube on a turntable at the laser's height, turned by a
//               4 lever dial.
// Each cube's turn 0 (angle0) is set so that exactly one turn of its 16
// sends its leg on (RIGHT_TURNS); A's right notch is the one whose mirror
// window spans the laser (6 with today's numbers: never the Pulley's 11).

export const SPINE_IDS = { switchboard: sectorIdOf(1, 1), A: sectorIdOf(4, 5), B: sectorIdOf(3, 8), C: sectorIdOf(3, 2) }
// the turn (0..15) that sends each cube's leg on (design data: the aiming answers)
export const RIGHT_TURNS = { A: 5, B: 9, C: 14 }
export const LEGS = ['A', 'B', 'C']
// the turns that point B's and C's mirrors along their carved arrows (their first puzzles)
export const ARROW_TURNS = { B: 3, C: 10 }

const norm = (x, z) => {
  const l = Math.hypot(x, z) || 1
  return { x: x / l, z: z / l }
}
const TURN = (Math.PI * 2) / config.beam.cube.turnSteps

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
  // the Switchboard itself is a target: its stone body (the beam comes home into its center light)
  const board = makeShape({ id: 'switchboard', kind: 'box', x: lay.panel.x, z: lay.panel.z, hx: SB.panel.width / 2, hz: SB.panel.depth / 2 + 0.01, angle: lay.turn, y0: lay.panel.y, y1: lay.panel.y + SB.panel.pillarHeight })

  const cube = (key) => {
    const s = byId(SPINE_IDS[key])
    return makeCube({ id: key, sector: s.id, x: s.center.x, z: s.center.z, y: groundAt(s.center.x, s.center.z), size: K.size, mirror: K.mirror, step: K.step, base: K.base, turnSteps: K.turnSteps })
  }
  const cubes = { A: cube('A'), B: cube('B'), C: cube('C') }
  // the one notch whose mirror window spans the beam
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
  // front of the middle), so each aim is worked out from that point (a
  // fixed-point solve): the incoming beam passes through the cube's middle,
  // and the bounced one leaves from the face point straight through the
  // next stop's middle.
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
      const qx = c.x + n.x * (K.size / 2)
      const qz = c.z + n.z * (K.size / 2)
      const t = ((qx - ox) * n.x + (qz - oz) * n.z) / (din.x * n.x + din.z * n.z)
      px = ox + din.x * t
      pz = oz + din.z * t
      const dout = norm(next.x - px, next.z - pz)
      n = norm(dout.x - din.x, dout.z - din.z) // the mirror's normal halves the turn
    }
    c.angle0 = Math.atan2(n.x, n.z) - RIGHT_TURNS[key] * TURN
    rightHeights[key] = rightHeight(c)
    din = norm(next.x - px, next.z - pz)
    ox = px
    oz = pz
  })
  // B and C sit at the beam's height on their turntables (they never move up or down)
  cubes.B.height = rightHeights.B
  cubes.C.height = rightHeights.C

  // what stands in the way: A's frame, plinth and dial; B's and C's drums,
  // spindles and dials (all but the frame's posts and top are below the beam)
  const U = config.pulley
  const D = config.dial
  const pa = pulleyLayout({ x: cubes.A.x, z: cubes.A.z })
  const fa = sceneFrame({ x: cubes.A.x, z: cubes.A.z })
  const yA = cubes.A.y
  const blockers = []
  for (const p of pa.posts) blockers.push(makeShape({ id: 'A post', kind: 'circle', x: p.x, z: p.z, r: U.post, y0: yA + U.plinth.height, y1: yA + U.height }))
  blockers.push(makeShape({ id: 'A top', kind: 'box', x: cubes.A.x, z: cubes.A.z, hx: U.postX + 0.12, hz: 0.08, angle: fa.turn, y0: yA + U.height - 0.15, y1: yA + U.height + 0.05 }))
  blockers.push(makeShape({ id: 'A plinth', kind: 'box', x: cubes.A.x, z: cubes.A.z, hx: U.plinth.width / 2, hz: U.plinth.depth / 2, angle: fa.turn, y0: yA, y1: yA + U.plinth.height }))
  const dialShape = (id, d, y, turn) => makeShape({ id, kind: 'box', x: d.pedestal.x, z: d.pedestal.z, hx: D.width / 2, hz: D.depth / 2, angle: turn, y0: y, y1: y + D.height })
  blockers.push(dialShape('A dial', pa.dial, yA, fa.turn))
  for (const key of ['B', 'C']) {
    const c = cubes[key]
    const tl = turntableLayout({ x: c.x, z: c.z })
    blockers.push(makeShape({ id: `${key} turntable`, kind: 'circle', x: c.x, z: c.z, r: config.turntable.drum, y0: c.y, y1: cubeBottom(c) }))
    blockers.push(dialShape(`${key} dial`, tl.dial, c.y, tl.turn))
  }
  const receiverA = makeShape({ id: 'A backstop', kind: 'box', x: pa.back.x, z: pa.back.z, hx: Bm.receiverSize / 2, hz: 0.15, angle: fa.turn, y0: yA, y1: yA + Bm.receiverHeight })

  const world = {
    edge: DISC.edge,
    passes: [makeShape({ id: 'gate', kind: 'circle', x: 0, z: 0, r: config.world.gate.radius })],
    blockers,
    targets: [board, receiverA],
    cubes: [cubes.A, cubes.B, cubes.C],
  }
  return { world, laser, cubes, board, receiverA, rightHeights, layout: lay }
}

// The world angle (three.js rotation.y) a cube's mirror faces at a turn.
export function faceAngle(c, turn) {
  return c.angle0 + turn * TURN
}

// Does cube `key`'s leg work with the beam as it is? (it bounced off that
// cube and the very next thing it reached is the next stop)
export function legWorks(spine, trace, key) {
  const i = LEGS.indexOf(key)
  if (trace.nBounced <= i || trace.bounced[i] !== spine.cubes[key]) return false
  if (key === 'C') return trace.nBounced === 3 && endsIn(trace, 'switchboard')
  const next = spine.cubes[LEGS[i + 1]]
  return trace.nBounced > i + 1 ? trace.bounced[i + 1] === next : trace.end === next
}

// THE SOLVER: for A, then B, then C (each with the ones before it set),
// tries every setting its puzzle allows (A: every notch and turn; B and C:
// every turn, at their fixed height) and keeps the ones that send its leg
// on. Returns { A: [{ turn, height }], B: [...], C: [...] } (every working
// setting) and leaves each cube on its first working one (if any).
export function solveSpine(spine, trace = createTrace(config.beam.maxBounces)) {
  const found = {}
  for (const key of LEGS) {
    const c = spine.cubes[key]
    found[key] = []
    const heights = key === 'A' ? 16 : 1
    for (let turn = 0; turn < c.turnSteps; turn++) {
      for (let k = 0; k < heights; k++) {
        c.turn = turn
        if (key === 'A') c.height = k
        traceBeam(spine.world, spine.laser, trace)
        if (legWorks(spine, trace, key)) found[key].push({ turn, height: c.height })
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

// Sets the cubes from the Act 1 settings { weights (A's notch), turnA, turnB, turnC }.
export function applySettings(spine, s) {
  spine.cubes.A.height = s.weights
  spine.cubes.A.turn = s.turnA
  spine.cubes.B.turn = s.turnB
  spine.cubes.C.turn = s.turnC
}
