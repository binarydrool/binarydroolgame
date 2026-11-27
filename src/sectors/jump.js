import config from '../game.config.js'
import { DISC, mapScale } from './geometry.js'
import { makeSectors } from './sectors.js'
import { SPINE_IDS } from '../beam/spine.js'
import { pulleyLayout, switchboardLayout, turntableLayout } from '../levels/layout.js'
import { branchLayouts } from '../beam/branch.js'
import { runStoneLayout, wingStoneLayout, workbenchLayout } from '../levels/powerLayout.js'
import { cradleLayout, jarSpot, processorLayout } from '../levels/gateLayout.js'
import { FENCED, fenceAt, insideBlocker, outOfWedge } from '../levels/gates/fences.js'
import { START } from './start.js'

// EXACT MAP JUMPS (Run 9, dev tools): a click on the corner map or the
// full map drops you on the exact spot of the sand under the click, always
// facing north. If that spot is inside the Gate column, a machine (or the
// Gate's furniture) or past the wall, you are pushed to the nearest free
// spot. Plain JavaScript (Node tests it: map point → world point → back).

// A map point (the maps' SVG units: the disc's edge is MAP_R) → the sand (meters).
export function mapToWorld(mx, my) {
  return { x: mx / mapScale, z: my / mapScale }
}
// ...and back (geometry.js worldToMap does the same).
export function worldToMapPoint(x, z) {
  return { x: x * mapScale, y: z * mapScale }
}

// What a jump must not land in: circles { x, z, r } (meters): the Gate
// column (with the walking clearance), every machine's footprint (Act 1's, and Run 10's prism and Act 2 and 3 machines)
// (whether or not it stands yet), (Run 17) the Gate's processor, the gem
// cradle and the jar's spot, and `extra` (the Gate's furniture).
export function jumpObstacles(sectors = makeSectors(), extra = []) {
  const at = (id) => sectors.find((s) => s.id === id).center
  const out = [{ x: 0, z: 0, r: config.world.gate.radius + config.player.gateClearance }]
  const sb = switchboardLayout(at(SPINE_IDS.switchboard))
  const pa = pulleyLayout(at(SPINE_IDS.A))
  const tb = turntableLayout(at(SPINE_IDS.B))
  const tc = turntableLayout(at(SPINE_IDS.C))
  const br = branchLayouts(sectors) // Run 10: the prism and Act 2's and 3's machines
  const more = [...br.prism.blockers, ...Object.values(br.stops).flatMap((s) => s.blockers), ...Object.values(br.relays).flatMap((r) => r.blockers)] // (Run 13: The Cipher's relay mast too)
  const run16 = [...runStoneLayout(br).blockers, ...wingStoneLayout(br).blockers, ...workbenchLayout().blockers] // (Run 16: the power ups' stones, the Workbench)
  const j = jarSpot()
  const run15 = [...processorLayout().blockers, ...cradleLayout().blockers, { x: j.x, z: j.z, r: config.finale.jar.block }] // (Run 17: the Gate's machines too)
  // (Run 20) the sector gates: each gate machine, its little jester and where he sits (Run 22: no posts; a shut wall's whole wedge is added by its state: fences.js fenceBlockers)
  // (Run 23: the little jesters hang out elsewhere now (world/hangouts.js, in obstacles.js); their old spots by the gate machines stay small keep outs, so the installations' seeded plan, which reads this list, is unchanged)
  const run20 = FENCED.flatMap((k) => {
    const f = fenceAt(k)
    const D = config.fences
    return [...f.machine.blockers, { x: f.dwarf.x, z: f.dwarf.z, r: D.dwarfKeep }, { x: f.seat.x, z: f.seat.z, r: D.dwarfKeep }] // (Run 21: where he sits, no stool)
  })
  for (const b of [...sb.blockers, ...pa.blockers, ...tb.blockers, ...tc.blockers, ...more, ...run16, ...run15, ...run20, ...extra]) out.push({ x: b.x, z: b.z, r: b.r })
  return out
}

// The nearest free spot to (x, z): inside the wall, outside every obstacle
// by at least `clear` meters. Pushes out (a few rounds, since pushing out of
// one circle can push into another) and spirals outward if still stuck.
export function freeSpot(x, z, obstacles, clear = config.dev.jumpClearance) {
  const wall = DISC.edge - config.world.wallInset - clear
  const inside = (px, pz) => {
    for (const o of obstacles) if (insideBlocker(o, px, pz, clear)) return o // (Run 21: a shut fence's wedge, or a circle)
    return null
  }
  let px = x
  let pz = z
  for (let round = 0; round < 24; round++) {
    const r = Math.hypot(px, pz)
    if (r > wall) {
      px *= wall / r
      pz *= wall / r
    }
    const o = inside(px, pz)
    if (!o) return { x: px, z: pz }
    if (o.wedge === 1) {
      // (Run 21) out of a shut fence's wedge the shortest way
      const q = outOfWedge(o, px, pz, clear + 1e-3)
      px = q.x
      pz = q.z
      continue
    }
    let dx = px - o.x
    let dz = pz - o.z
    let d = Math.hypot(dx, dz)
    if (d < 1e-6) {
      dx = 0 // dead center: step south (toward where you'd come from at the Gate)
      dz = 1
      d = 1
    }
    const k = (o.r + clear + 1e-3) / d
    px = o.x + dx * k
    pz = o.z + dz * k
  }
  // still stuck between obstacles: the nearest free point on rings round the click
  for (let ring = 1; ring < 60; ring++) {
    const rr = ring * 0.25
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2
      const qx = x + Math.sin(a) * rr
      const qz = z + Math.cos(a) * rr
      if (Math.hypot(qx, qz) <= wall && !inside(qx, qz)) return { x: qx, z: qz }
    }
  }
  return { x: START.x, z: START.z } // (Run 22: where you start)
}
