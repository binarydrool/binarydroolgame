import config from '../game.config.js'
import { groundAt } from '../world/ground.js'
import { pointAt } from '../sectors/geometry.js'
import { footprint, frameToward, lanternAt, lanternBlocks, placer } from './act2Layout.js'
import { finaleGeometry } from './finale.js'
import { workbenchLayout } from './powerLayout.js'

// WHERE RUN 15'S PIECES STAND (the Gate finale), in plain JavaScript (no
// three.js), like the other layouts: every piece on the sand's real height.
//  cradleLayout     the gem cradle beside the Pulley, in the Pulley's own
//                   frame (local +z toward the Gate), and the crown
//                   mirror's rails and gantry on the Pulley's frame
//  processorLayout  the Gate's processor: a console off the landing spot's
//                   view north (processor.bearing, radius), facing out
//                   (local +z away from the Gate: you stand in front of it,
//                   the column behind it), its glass rods running in to a
//                   collar round the column's foot
//  jarSpot          where the jar lands (the landing spot's side of the Gate)

const DEG = Math.PI / 180

export function cradleLayout() {
  const g = finaleGeometry()
  const lay = g.lay // the Pulley's layout (layout.js): its frame, its pad
  const C = config.cradle
  const f = { turn: lay.turn, toWorld: lay.toWorld }
  const place = placer(f)
  const [cx, cz] = C.at
  const center = place(cx, cz)
  return {
    turn: lay.turn,
    toWorld: lay.toWorld,
    pulley: lay.center, // the scene stands in the Pulley's frame
    center, // the pedestal's middle
    lx: cx,
    lz: cz,
    foot: footprint(place, cx, cz, 0.3, 0.26),
    blockers: [{ ...center, r: 0.42 }],
    lanterns: [],
    steam: [],
    // its close view is from in front of the pedestal (the Pulley's local frame, offset to it)
    view: C.view,
  }
}

// THE PROCESSOR. Local frame: +z away from the Gate (toward you as you
// stand in front of it), x left to right as you face it; the column's
// middle is at local (0, −radius).
export function processorLayout() {
  const C = config.processor
  const c = pointAt(C.bearing * DEG, C.radius)
  const out = pointAt(C.bearing * DEG, C.radius + 10)
  const f = frameToward(c, out)
  const place = placer(f)
  const center = place(0, 0)
  const lanterns = C.lanterns.map(([x, z]) => lanternAt(place, x, z))
  const R = C.roll
  const G = config.program
  const lines = 5
  const pitch = G.pitch
  const lineY = (i) => R.top - i * pitch
  const rowX = (key) => R.x + G.row[key]
  const W = G.wheel
  const wz = R.z + W.radius * 0.45
  const roll = {
    ...R,
    n: lines,
    pitch,
    cx: R.x + (G.row.pointer + G.row.lamps + 7 * G.row.lampGap) / 2,
    hw: (G.row.lamps + 7 * G.row.lampGap - G.row.pointer) / 2 + 0.07,
    bottom: lineY(lines - 1) - pitch * 1.15,
    lineY,
    rowX,
    wz,
  }
  const M = C.wall
  const rowY = (a) => M.top - 0.12 - a * M.pitch
  const wall = { ...M, rowY, bottom: rowY(15) - 0.1, lampX: (j) => M.x - 0.02 + (j - 3.5) * C.lampGap, dotX: (k) => M.x - M.width / 2 + 0.07 + k * 0.034, shutterX: M.x + M.width / 2 - 0.06 }
  const Q = C.register
  const register = { ...Q, rowY: (k) => Q.y + 0.35 - k * Q.pitch, lampX: (j) => Q.x + (j - 3.5) * C.lampGap }
  const H = C.hall
  // the 8 glass rods: from the wall's foot back (local −z) along the sand to the collar round the column's foot
  const Rd = C.rods
  const footZ = -C.radius + C.footRing.radius // (local z of the collar's near edge)
  const rods = { ...Rd, x: (j) => M.x + (j - 3.5) * Rd.gap, z0: M.z - M.depth / 2 - 0.05, z1: footZ + 0.05 }
  const posts = []
  for (let z = rods.z0 - 0.5; z > rods.z1 + 0.4; z -= Rd.post) posts.push(place(M.x, z))
  const foot = [
    ...footprint(place, roll.cx, R.z - 0.08, roll.hw + 0.1, 0.18),
    ...footprint(place, M.x, M.z, M.width / 2 + 0.06, M.depth / 2 + 0.04),
    ...footprint(place, Q.x, Q.z - 0.05, 0.36, 0.2),
    ...footprint(place, H.flywheel[0], H.flywheel[1] - 0.02, H.flywheel[2] + 0.15, 0.25),
    ...footprint(place, H.bellows[0], H.bellows[1], 0.3, 0.26),
    ...footprint(place, (H.pipes[0] + H.pipes[1]) / 2, H.pipes[2], (H.pipes[1] - H.pipes[0]) / 2 + 0.06, 0.06),
    ...posts,
  ]
  const blockers = [
    { ...place(roll.cx - 0.25, R.z - 0.08), r: 0.4 },
    { ...place(roll.cx + 0.25, R.z - 0.08), r: 0.4 },
    { ...place(M.x, M.z), r: 0.5 },
    { ...place(Q.x, Q.z), r: 0.38 },
    { ...place(H.flywheel[0], H.flywheel[1]), r: H.flywheel[2] + 0.2 },
    { ...place(H.bellows[0], H.bellows[1]), r: 0.38 },
    ...lanternBlocks(lanterns),
  ]
  return {
    turn: f.turn,
    toWorld: f.toWorld,
    center,
    place,
    roll,
    wall,
    register,
    rods,
    posts,
    gate: { lx: 0, lz: -C.radius }, // the column's middle (local)
    wheels: [0, 2, 3, 4].map((line) => ({ line, field: 'arg', lx: rowX('arg'), ly: lineY(line), lz: wz })),
    lanterns,
    steam: [H.steam],
    foot,
    blockers,
    view: C.view,
  }
}

// THE JAR: where it lands (world), on the sand.
export function jarSpot() {
  const [x, z] = config.finale.jar.at
  return { x, z, y: groundAt(x, z) }
}

// What the Gate's furniture and crystals keep off (Run 15): the processor
// (its pieces and lanterns), its glass rods' lane in to the column's foot,
// and the jar's spot; (Run 16) the Workbench. Circles { x, z, r } (meters).
let keep = null
export function gateKeep() {
  if (keep) return keep
  const lay = processorLayout()
  const out = lay.blockers.map((b) => ({ x: b.x, z: b.z, r: b.r + 0.6 }))
  const W = lay.wall
  for (let z = lay.rods.z0; z > lay.rods.z1; z -= 0.8) out.push({ ...lay.place(W.x, z), r: 0.7 })
  out.push({ ...lay.center, r: 3.2 })
  const j = jarSpot()
  out.push({ x: j.x, z: j.z, r: 1.4 })
  // (Run 16) the Workbench: its table, roll, board and lanterns
  const wb = workbenchLayout()
  out.push(...wb.blockers.map((b) => ({ x: b.x, z: b.z, r: b.r + 0.6 })))
  out.push({ ...wb.center, r: config.workbench.keep })
  keep = out
  return keep
}
export const inGateKeep = (x, z, size = 0) => gateKeep().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + size)
