import config from '../../game.config.js'
import { makeSectors, actOf } from '../../sectors/sectors.js'
import { BRANCH_IDS, branchLayouts } from '../../beam/branch.js'
import { allBeamLegs, beamLegs, legDistance } from '../../beam/legs.js'
import { footprint, frameToward, lanternAt, lanternBlocks, placer } from '../act2Layout.js'
import { groundAt } from '../../world/ground.js'
import { crystalPlan } from '../../world/crystals.js'

// (Run 20) THE SECTOR GATES' FENCES, in plain JavaScript (no three.js): where
// each one stands, worked out once from its sector's machine (the branch
// stop's layout), so the scenes, the walker, the jumps, the maps and the
// Node tests agree. A fence is a ring of posts round the machine's middle
// (fences.radius: outside the hologram's walk in radius, inside the
// crystals), its brass arch on the side you come in (the machine's front:
// the way the branch arrives), the gate machine on one side of the arch
// (the first spot clear of the crystals), its little jester and his stool
// on the other side, all outside the ring.
// Local frame: the machine's own (+z toward the arch, x left to right as
// you face the machine).
//  posts   every post (the arch's two first and last): { a (radians round
//          from the arch), lx, lz, x, y, z } on the sand's real height
//  closed  the keep out while the gate is shut: { x, z, r } (the ring and
//          everything in it)
//  open    the posts' circles once it is open (you walk between them)

const F = () => config.fences
const TAU = Math.PI * 2
export const FENCED = config.fences.keys
export const fenceSector = (key) => BRANCH_IDS[key]
export const isFenced = (id) => FENCED.some((k) => BRANCH_IDS[k] === id)
export const fenceOfSector = (id) => FENCED.find((k) => BRANCH_IDS[k] === id) ?? null

let PLAN = null
export function fencePlan() {
  if (PLAN) return PLAN
  const sectors = makeSectors()
  const lays = branchLayouts(sectors)
  const crystals = crystalPlan(sectors, allBeamLegs()).clusters
  const out = {}
  for (const key of FENCED) out[key] = fenceOf(key, lays.stops[key], sectors, crystals)
  PLAN = out
  return out
}
export const fenceAt = (key) => fencePlan()[key]

function fenceOf(key, lay, sectors, crystals) {
  const C = F()
  const R = C.radius
  const id = BRANCH_IDS[key]
  const sector = sectors.find((s) => s.id === id)
  const act = actOf(sector.level)
  const f = { turn: lay.turn, toWorld: lay.toWorld }
  const place = placer(f)
  const center = lay.center
  // the arch's gap: its two posts stand on the ring either side of the opening
  const A = C.arch
  const half = A.width / 2 + A.post
  const gap = Math.asin(half / R)
  const arc = TAU - 2 * gap
  const spans = Math.max(6, Math.round((arc * R) / C.postEvery))
  const posts = []
  for (let i = 0; i <= spans; i++) {
    const a = gap + (arc * i) / spans
    const p = place(R * Math.sin(a), R * Math.cos(a))
    posts.push({ ...p, a, arch: i === 0 || i === spans })
  }
  // the gate machine: the first spot beside the arch clear of the crystals
  const M = C.machine
  const B = config.circuit.base
  let spot = null
  for (const side of M.side) {
    for (const along of M.along) {
      for (const outw of M.out) {
        const lx = side * along
        const lz = Math.sqrt(R * R - lx * lx) + outw + B.depth / 2
        const w = f.toWorld(lx, lz)
        let near = Infinity
        for (const c of crystals) near = Math.min(near, Math.hypot(c.x - w.x, c.z - w.z))
        if (near < config.crystals.spread + B.width / 2 + 0.9) continue
        spot = { lx, lz, side }
        break
      }
      if (spot) break
    }
    if (spot) break
  }
  if (!spot) spot = { lx: M.side[0] * M.along[0], lz: R + M.out[M.out.length - 1] + B.depth / 2, side: M.side[0] }
  const other = -spot.side
  const dwarf = place(other * C.dwarf.along, Math.sqrt(R * R - C.dwarf.along ** 2) + C.dwarf.out)
  const stool = place(other * C.stool.along, Math.sqrt(R * R - C.stool.along ** 2) + C.stool.out)
  const arch = place(0, R)
  const stand = place(0, R + C.stand)
  const machine = gateMachineLayout(key, f, spot)
  return {
    key,
    id,
    act,
    lamp: C.lamp[act],
    center,
    turn: lay.turn,
    toWorld: lay.toWorld,
    place,
    radius: R,
    posts,
    spans,
    gap,
    arch,
    stand,
    dwarf: { ...dwarf, turn: lay.turn },
    stool,
    side: spot.side,
    machine,
    closed: { x: center.x, z: center.z, r: R + C.keep },
    open: posts.map((p) => ({ x: p.x, z: p.z, r: (p.arch ? A.post : C.post.foot) + C.postKeep })),
  }
}

// THE GATE MACHINE's layout: a small stone and brass machine standing just
// outside the ring beside the arch, facing out (the way you come to it),
// with one lantern. Like the other layouts: { turn, toWorld, center, place,
// lanterns, foot, blockers, steam, view }.
function gateMachineLayout(key, fenceFrame, spot) {
  const B = config.circuit.base
  const c = fenceFrame.toWorld(spot.lx, spot.lz)
  const ahead = fenceFrame.toWorld(spot.lx, spot.lz + 10)
  const f = frameToward(c, ahead)
  const place = placer(f)
  const center = place(0, 0)
  const [llx, llz] = config.circuit.lantern
  const lanterns = [lanternAt(place, -spot.side * Math.abs(llx), llz)]
  return {
    key,
    turn: f.turn,
    toWorld: f.toWorld,
    place,
    center,
    lanterns,
    steam: [],
    foot: footprint(place, 0, 0, B.width / 2, B.depth / 2),
    blockers: [-0.42, 0.42].map((x) => ({ ...place(x, 0), r: 0.42 })).concat(lanternBlocks(lanterns)),
    view: config.circuit.view,
  }
}

// ── THE GATES' STATE, from the progress (progress.js keeps it: p.fences) ──
export const fenceOpen = (p, key) => !!p.fences?.[key]?.open
// a fence that stands shut (its sector is fenced and its gate not yet solved)
export const fenceClosed = (p, key) => !fenceOpen(p, key)

// Every circle the walker (you), the rabbit and the jester can't pass, for
// these gates as the progress has them: a shut fence is one keep out (its
// whole ring); an open one, its posts.
export function fenceBlockers(p) {
  const out = []
  for (const key of FENCED) {
    const fc = fenceAt(key)
    if (fenceClosed(p, key)) out.push(fc.closed)
    else out.push(...fc.open)
  }
  return out
}
// The shut fence (x, z) is inside, or null.
export function closedFenceAt(p, x, z, extra = 0) {
  for (const key of FENCED) {
    if (!fenceClosed(p, key)) continue
    const c = fenceAt(key).closed
    if (Math.hypot(x - c.x, z - c.z) < c.r + extra) return fenceAt(key)
  }
  return null
}
// A map jump or a flight to (x, z): inside a shut fence, it lands outside the arch instead.
export function outsideFences(p, x, z, extra = 0) {
  const fc = closedFenceAt(p, x, z, extra)
  return fc ? { x: fc.stand.x, z: fc.stand.z, fence: fc.key } : { x, z, fence: null }
}

// (the tests) every fence piece's distance from the held loop's legs (and the gate machine's)
export function loopClearance(key) {
  const fc = fenceAt(key)
  const legs = beamLegs()
  let best = Infinity
  for (const p of fc.posts) best = Math.min(best, legDistance(legs, p.x, p.z))
  for (const b of fc.machine.blockers) best = Math.min(best, legDistance(legs, b.x, b.z) - b.r)
  return best
}
export const groundOf = (p) => groundAt(p.x, p.z)
