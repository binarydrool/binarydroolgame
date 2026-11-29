import config from '../game.config.js'
import { DISC, pointAt } from '../sectors/geometry.js'
import { START } from '../sectors/start.js'
import { allBeamLegs } from '../beam/legs.js'
import { finaleGeometry } from '../levels/finale.js'
import { FOOTPRINTS, sandInto } from './drifts.js'
import { WALL, wallHas, wallPush, wallsCrossed } from '../levels/gates/wallRule.js'
import { allObstacles } from '../sectors/obstacles.js'
import { beginWay, buildPocketPlan, createPocketPlan, createWay, seedWay, stepWay, wayDist, wayFree, wayTo } from './pockets.js'

// (Run 22) THE SPIDER ROBOT, in plain JavaScript (no three.js: the Node
// tests walk it for a long while and run its frame 10,000 times for
// garbage). (Run 24) A HARMLESS CREATURE THAT SPIES ON YOU. (Run 29) Its
// harmless soft red beam (spiderBeam): from its main lens toward your chest
// while it watches you, ending short of you. It keeps spider.spy.keep (Run 26: 15 to 30 m) from
// you, roaming near you so you can find it, often at the edge of your view.
// (Run 26) It lurks by the walls of light, the machines and the hills, often
// beyond the big jester as you see him (watching you both: its head turns to
// him now and then), its lenses glowing a soft red (Spider.jsx; Run 29: red, was cold blue); with
// you in the Gate's area it waits at the area's edge, where you can see it:
//  PEEKING  it picks a spot beside or behind a machine, a lantern, an
//           hill (the sand rising between it and you), on
//           your side of it, creeps there and watches you, its head and lenses
//           turning to track you (their glint a little brighter while it watches)
//  STILL    it creeps only while you look away: within spy.still (20°) of where
//           you look it goes still (its head still tracks you)
//  NOW AND THEN it scuttles to a new hiding spot (out of the middle of your view)
//  FLEEING  as you reach spy.flee (Run 26: 12 m) it scuttles away fast (spy.fleeSpeed),
//           and you are a keep out to it (spy.never: you never get within 10 m)
// Never in a beam's way (it keeps off every leg of the held loop, the branch
// and the finale beam: it never crosses one, only pops past), never on a
// machine's front (its spots), never through a machine or
// the column, never in the Gate's area (spider.gateKeep), never in the
// start's view north, never in the Gate spot's (Run 26: a keep out of its own, past the area's edge).
// Squeezed, it pops in elsewhere, out of your view; past spy.popFar from you
// (a jump, a flight) it pops in spy.popDist (Run 26: 22 to 30 m) away, out of view.
// (Run 27) IT NEVER VANISHES IN VIEW: a pop happens only when both the spot it
// leaves and the spot it lands on are out of your view by spy.pop.margin past
// your view cone's edge (s.vh: Spider.jsx sets it from the camera), or both lie
// past spy.pop.fog of the fog (meters worked out from the fog's density in its
// clearest water); otherwise it goes on foot (fleeing straight away from you if
// it has to). It lands only on your side of every shut wall, and never steps
// across one (levels/gates/wallRule.js: the rule you and the critters keep).
// (Run 30) CHASED, IT LEADS YOU INTO A DEAD END (the jester's opposite): you closing on it for spider.lead.chase seconds
// within lead.within, it works out its way (pockets.js: a few thousand cells a frame) and leads you to the nearest dead
// end pocket lead.far meters off along it (never one behind you), scuttling lead.ahead in front of you, glancing back,
// waiting (watching you, its beam on you) while you lag lead.wait behind. At the end spot it turns and watches you come;
// within dart.at it DARTS PAST YOU along the pocket's widest side (never within dart.near of you, never through you, a
// wall, a machine or a beam leg) to a spot dart.out outside the mouth and watches you from there, then spies as before
// (no lead for lead.cool). NEVER STUCK: wanting to move and making less than headway.meters in headway.seconds (or a
// step refused, or squeezed), near you it slides along what holds it or darts past you at once (pinned nearer you than a
// dart's berth already, it squeezes past no nearer than dart.squeeze; walled in between a shut wall and a beam leg with you
// in its one way out, its last way out darts under the beam leg: 1.2 m tall under beams at 1.92 m and up, never stopping
// there), farther off it slides along what holds it or picks another spot. It never
// pops while it leads or darts, nor within spy.pop.near of you (the cause of Run 29's vanish in a corner: pinned 10 m from
// you, it popped as soon as its middle was 20° past your view's edge, its legs still in view).
// It pauses only while the big map or the Codex is open (s.frozen), is
// hidden in the final shot and when switched off (s.on 0), is never saved,
// watches the big jester now and then, and minds no other creature (none of them minds it).
// THE GAIT: 8 legs in two alternating sets of four (left 1, right 2, left
// 3, right 4; and the others): a set swings while the other stands, each
// standing foot planted on the sand where it landed; a phase goes round
// with the ground it covers (and its turning); standing still, a foot far
// from its rest steps back. Each leg: a hip drum turning about the up axis
// toward its foot, then its upper and lower leg bending to reach it (two
// bone IK, the knee up). The body bobs a little with each step.
// Every number a frame changes lives in its own fields (none handed to a
// call or returned: V8 would box them); its speed in a typed array slot.

const S = () => config.spider
const TAU = Math.PI * 2
const DEG = Math.PI / 180
export const LEGS = 8
// the bones: 0 root (on the sand, under its middle), 1 body, 2 head, then each leg's hip drum, upper leg and lower leg (3 + leg × 3 + 0, 1, 2)
export const SPIDER_BONES = 3 + LEGS * 3
export const BONE = { root: 0, body: 1, head: 2, coxa: (i) => 3 + i * 3, femur: (i) => 4 + i * 3, tibia: (i) => 5 + i * 3 }
// (Run 26) the head bone's place on the body (meters: up, forward; spiderParts.js builds it there; the lenses' glow is worked out from it)
export const HEAD = { y: 0.04, z: 0.34 }
// each leg: its side (+1: +x), its place along the body (front to back) and its rest angle
export function legRest(i) {
  const C = S()
  const side = i < 4 ? -1 : 1
  const j = i % 4
  const hz = [0.24, 0.09, -0.07, -0.22][j] // where its hip is along the body (meters, +z the front)
  const hx = side * [0.2, 0.25, 0.25, 0.2][j]
  const splay = C.splay[j] * DEG
  const dx = side * Math.cos(splay)
  const dz = Math.sin(splay)
  return { side, j, hx, hz, dx, dz, yaw: Math.atan2(-dz, dx), set: (j + (side > 0 ? 1 : 0)) % 2 }
}
const REST = Array.from({ length: LEGS }, (_, i) => legRest(i))
const HX = new Float64Array(REST.map((r) => r.hx))
const HZ = new Float64Array(REST.map((r) => r.hz))
const RX = new Float64Array(REST.map((r) => r.hx + r.dx * S().reach))
const RZ = new Float64Array(REST.map((r) => r.hz + r.dz * S().reach))
const SET = new Uint8Array(REST.map((r) => r.set))
// its standing pose (the bones' rest: the IK for every foot at its rest, the body at its height)
export function restAngles() {
  const C = S()
  return REST.map((r) => {
    const h = C.reach - C.coxa
    const v = -C.bodyHeight
    const D = Math.min(C.femur + C.tibia - 1e-3, Math.hypot(h, v))
    const phi = Math.atan2(v, h)
    const a1 = Math.acos((C.femur * C.femur + D * D - C.tibia * C.tibia) / (2 * C.femur * D))
    const a2 = Math.acos((C.femur * C.femur + C.tibia * C.tibia - D * D) / (2 * C.femur * C.tibia))
    return { yaw: r.yaw, femur: phi + a1, tibia: -(Math.PI - a2) }
  })
}

// the pose array: 3 angles a bone (x, y, z), then the body's height, the lenses' glow (1: at rest; brighter while it watches you)
export const SPOSE = { bodyY: SPIDER_BONES * 3, glow: SPIDER_BONES * 3 + 1, length: SPIDER_BONES * 3 + 2 }

// its modes (the frame meter: MODES): creeping to its spot, watching you from it, scuttling to a new one, fleeing from you;
// (Run 30) leading you to a dead end, watching you come at its end spot, darting past you
export const MODE = { creep: 0, watch: 1, scuttle: 2, flee: 3, lead: 4, end: 5, dart: 6 }
export const MODES = ['creeping', 'watching', 'scuttling', 'fleeing', 'leading', 'at the dead end', 'darting']

// WHAT IT KEEPS OFF, besides the keep out circles it is handed: every beam leg and the start's view north, as capsules
// (a line and a radius: its own radius and spy.legPad round each leg, the view's half width round the start's line)
let LINES = null
export function spyLines() {
  if (LINES) return LINES
  const C = S()
  const out = []
  const g = finaleGeometry()
  for (const l of [...allBeamLegs(), { ax: g.from.x, az: g.from.z, bx: g.crown.x, bz: g.crown.z }]) out.push({ ax: l.ax, az: l.az, bx: l.bx, bz: l.bz, r: C.radius + C.spy.legPad })
  const V = config.player.start
  const fx = -Math.sin(START.yaw)
  const fz = -Math.cos(START.yaw)
  out.push({ ax: START.x, az: START.z, bx: START.x + fx * V.viewLength, bz: START.z + fz * V.viewLength, r: Math.max(V.viewHalfWidth, V.clear) + C.radius + 0.3 })
  // (Run 26) the Gate spot's view north (it waits at the Gate area's edge now: never in that view, past the edge too)
  const gz = config.player.startDistance
  out.push({ ax: 0, az: gz, bx: 0, bz: gz - C.gateViewLength, r: config.furniture.viewHalfWidth + C.radius + 0.3 })
  LINES = out
  return out
}
// the machines' footprints (a spot is never on one's front)
const MACHINES = FOOTPRINTS.filter((f) => f.kind === 'machine' || f.kind === 'stone')

export function createSpider() {
  const s = { x: 0.5, z: 0.5, y: 0.5, yaw: 0.5, wantYaw: 0.5, dyaw: 0.5, v: null, mode: 0, tx: 0.5, tz: 0.5, px: 0.5, pz: 0.5, pyaw: 0.5, lx: 0.5, lz: 0.5, dt: 0.5, now: 0.5, seed: 0.5, rnd: 0.5, pd: 0.5, off: 0.5, inView: 0, still: 0, watchT: 0.5, stuck: 0.5, lastD: 0.5, frozen: 0, on: 1, shown: 0, ox: 0.5, oz: 0.5, pad: 0.5, gk: 0.5, phase: 0.5, moved: 0.5, turned: 0.5, step: 0, steps: 0, bob: 0.5, feetOk: 0, pops: 0, flees: 0, peeks: 0, squeezed: 0, headYaw: 0.5, watchK: 0.5, eyeX: 0.5, eyeY: 0.5, eyeZ: 0.5, qx: 0.5, qz: 0.5, cover: 0, kind: 0, lpx: 0.5, lpz: 0.5, mvx: 0.5, mvz: 0.5, spx: 0.5, spz: 0.5, jx: 0.5, jz: 0.5, jOn: 0, k0: 0.5, k1: 0.5, p0: 0.5, p1: 0.5, walls: 0, beyonds: 0, glancing: 0, vh: 0.5, fogGone: 0.5, cut: 0, foot: null, fx: null, fz: null, fy: null, sx: null, sz: null, sy: null, swing: null, half: 0, hill: null, chase: 0.5, lastPd: 0.5, cool: 0.5, planning: 0, pk: 0, lg: 0.5, ws: 0.5, ys: 0.5, yo: 0.5, waiting: 0, glT: 0.5, lgl: 0, endT: 0.5, lostT: 0.5, hold: 0.5, nv: 0.5, hwT: 0.5, hx: 0.5, hz: 0.5, escT: 0.5, slT: 0.5, slx: 0.5, slz: 0.5, di: 0, dk: 0, dg: 0, dar: 0.5, snv: 0.5, xl: 0, lgo: 0.5, qa: 0.5, pj: 0.5, po: 0.5, fails: 0, lstk: 0, dd: null, plan: null, way: null }
  // (only constants in the literal, so its number fields stay unboxed doubles: a computed value in it, like a typed array, makes V8 keep every field tagged, and every store then makes a new heap number)
  // (Run 30: and at most 128 of them: V8 makes a literal with more in dictionary mode, where every number read or write
  // makes a heap number: the dart's points, its way's scratch and the counts live in s.dd)
  s.foot = { x: 0.5, z: 0.5, y: 0.5 }
  s.dd = { d0x: 0.5, d0z: 0.5, d1x: 0.5, d1z: 0.5, d2x: 0.5, d2z: 0.5, g0x: 0.5, g0z: 0.5, g1x: 0.5, g1z: 0.5, need: 0.5, leads: 0, ends: 0, darts: 0, escapes: 0, slides: 0, unders: 0 }
  s.hill = { x: 0.5, z: 0.5, y: 0.5 }
  s.fx = new Float64Array(LEGS)
  s.fz = new Float64Array(LEGS)
  s.fy = new Float64Array(LEGS)
  s.sx = new Float64Array(LEGS)
  s.sz = new Float64Array(LEGS)
  s.sy = new Float64Array(LEGS)
  s.swing = new Uint8Array(LEGS)
  const C = S()
  const p = pointAt(C.start.bearing * DEG, C.start.distance)
  s.x = p.x
  s.z = p.z
  s.y = 0
  s.yaw = Math.PI // (facing the Gate)
  s.wantYaw = s.yaw
  s.dyaw = 0
  s.v = new Float64Array(1) // (its speed, m/s: a typed array slot, so its every-frame update never makes a heap number)
  s.tx = s.x
  s.tz = s.z
  s.px = 0
  s.pz = 0
  s.pyaw = 0
  s.lx = 0
  s.lz = -1
  s.dt = 0
  s.now = 0
  s.seed = 0.43
  s.rnd = 0
  s.pd = 1e3
  s.off = 0
  s.watchT = 0
  s.stuck = 0
  s.lastD = 1e9
  s.ox = s.x
  s.oz = s.z
  s.pad = C.radius
  s.gk = C.gateKeep + C.radius
  s.phase = 0
  s.moved = 0
  s.turned = 0
  s.bob = 0
  s.headYaw = 0
  s.watchK = 0
  s.qx = s.x
  s.qz = s.z
  s.lpx = 0
  s.lpz = 0
  s.mvx = 0 // (your pace as it reads it: meters a second, eased)
  s.mvz = 0
  s.spx = 0
  s.spz = 0
  s.jx = 0 // (Run 26) the big jester (Spider.jsx copies live.jester): where he is, 1 while he is out
  s.jz = 0
  const Y = C.spy
  s.vh = viewHalf(config.player.fov, 16 / 9) // (Run 27) your view cone's half width, on the sand (radians: Spider.jsx sets it from the camera)
  s.fogGone = fogGone() // (Run 27) past this far from you (meters) it is spy.pop.fog lost in the fog, even in the clearest water
  s.k0 = Y.keep[0] // (Run 26) its keep and its spots' range this frame (they grow when you are in the Gate's area)
  s.k1 = Y.keep[1]
  s.p0 = Y.pick[0]
  s.p1 = Y.pick[1]
  // (Run 30) the dead ends: chased (how long you have been closing on it, seconds; how far you were last frame), how long
  // before it may lead again (seconds); its pocket (s.pk), the gap it keeps (s.lg) and where it and you are along its way
  // (s.ws, s.ys: meters); you off its way (s.yo); its glance back (s.glT); at the end spot (s.endT), you lost (s.lostT); after
  // a dart it watches this long whatever (s.hold); you a keep out this far (s.nv: spy.never, or dart.near darting); its
  // headway (s.hwT since (s.hx, s.hz)); a new dart or slide not before s.escT; a slide (s.slT toward s.slx, s.slz); a
  // dart's turn and stop (s.dd.d1x..s.dd.d2z, s.di the leg it is on, s.dk 1 from a pocket). Its plan and way (Spider.jsx sets
  // them: createSpiderPlan, createWay; none in a test that walks it without, and then it never leads)
  s.chase = 0
  s.lastPd = 1e3
  s.cool = 0
  s.pk = -1
  s.lg = 0
  s.ws = 0
  s.ys = 0
  s.yo = 0
  s.glT = 0
  s.endT = 0
  s.lostT = 0
  s.hold = 0
  s.nv = Y.never
  s.snv = Y.never
  s.dar = Y.never
  s.hwT = 0
  s.hx = s.x
  s.hz = s.z
  s.escT = 0
  s.slT = 0
  s.slx = s.x
  s.slz = s.z
  s.dd.d0x = s.x
  s.dd.d0z = s.z
  s.dd.d1x = s.x
  s.dd.d1z = s.z
  s.dd.d2x = s.x
  s.dd.d2z = s.z
  s.lgo = 0
  s.qa = 0
  s.pj = 0
  s.po = 0
  s.dd.need = 0
  return s
}
// (Run 30) ITS DEAD ENDS: the pocket plan (pockets.js) with its keep outs: the machines' circles, the beam legs and the
// views north (spyLines), the machines' fronts; what you reach on foot counted from the start. Built by buildSpiderPlan.
export function createSpiderPlan() {
  const circles = allObstacles().filter((o) => o.wedge !== 1 && o.r > 0 && o.r < 20 && Math.hypot(o.x, o.z) > 0.1)
  return createPocketPlan(circles, spyLines(), MACHINES, START)
}
// ...for these shut walls (fences.js fenceBlockers' wedge zones): a click's work
export function buildSpiderPlan(P, walls) {
  return buildPocketPlan(P, walls)
}
// (Run 30) the walls changed (its pockets with them): a lead or a dart in hand ends, a way being worked out is dropped
export function resetLead(s) {
  s.planning = 0
  s.chase = 0
  if (s.mode >= MODE.lead) endLead(s)
}
// a little seeded wobble (never Math.random: the tests replay it), into s.rnd
function wob(s, k) {
  s.seed = (s.seed * 9301 + 49297 + k) % 233280
  s.rnd = s.seed / 233280
}
// its distance from (s.qx, s.qz) to the line (ax, az)–(bx, bz) of b, into s.rnd's neighbour s.off... (an indexed helper: no numbers handed over) → returns nothing; writes s.cover
function lineHit(s, b, extra) {
  const vx = b.bx - b.ax
  const vz = b.bz - b.az
  let t = ((s.qx - b.ax) * vx + (s.qz - b.az) * vz) / (vx * vx + vz * vz || 1)
  t = t < 0 ? 0 : t > 1 ? 1 : t
  const dx = s.qx - (b.ax + vx * t)
  const dz = s.qz - (b.az + vz * t)
  const r = b.r + extra
  s.cover = dx * dx + dz * dz < r * r ? 1 : 0
}
// (Run 25) A SHUT WALL OF LIGHT (levels/gates/fences.js wedgeZone: its whole wedge). (Run 27) Through the one wall
// rule (levels/gates/wallRule.js, yours and the critters'), its numbers through the rule's scratch WALL.
// Is (s.qx, s.qz) inside zone b, grown by its pad and extra?
function wedgeHit(s, b, extra) {
  WALL.x = s.qx
  WALL.z = s.qz
  WALL.pad = s.pad
  WALL.extra = extra
  return wallHas(b)
}
// slides (s.x, s.z) out of zone b (grown by its pad) the shortest way: 1 if it moved
function wedgePush(s, b) {
  WALL.x = s.x
  WALL.z = s.z
  WALL.vx = 0
  WALL.vz = 0
  WALL.pad = s.pad
  if (wallPush(b) === 0) return 0
  s.x = WALL.x
  s.z = WALL.z
  return 1
}
// (Run 27) does the line to (s.qx, s.qz) from its last spot (s.ox, s.oz: from 0), from you (1) or from where it stands
// (s.x, s.z: 2) cross a shut wall?
function crossesWall(s, blockers, from) {
  WALL.ox = from === 1 ? s.px : from === 2 ? s.x : s.ox
  WALL.oz = from === 1 ? s.pz : from === 2 ? s.z : s.oz
  WALL.x = s.qx
  WALL.z = s.qz
  return wallsCrossed(blockers) === 1
}
// (Run 27) your view cone's half width across, on the sand (radians), from the camera's field of view (degrees, up and
// down) and its aspect (width / height)
export function viewHalf(fovDeg, aspect) {
  return Math.atan(Math.tan((fovDeg * DEG) / 2) * aspect)
}
// (Run 27) how far from you (meters) the fog hides spy.pop.fog of what stands there, in its clearest water (between the
// banks: world/shaders.js fogTau with no bank; the spider's lens glow fades out by then too)
export function fogGone() {
  const F = config.world.fog
  const clear = 1 - F.banks.strength * F.banks.gaps
  return Math.sqrt(-Math.log(1 - S().spy.pop.fog) / clear) / F.density
}
// (Run 27) is (s.qx, s.qz) hidden from you: out of your view cone by spy.pop.margin past its edge, or past fogGone?
// (Run 30) Its whole body out of it (its legs reach pop.body round its middle: that much nearer your view's middle as you
// see it), and never within pop.near of you (up close it goes on foot: Run 29's vanish in a corner was a pop 10 m from you,
// its middle just past the margin, its legs still in view)
function hiddenAt(s) {
  offView(s)
  const P = S().spy.pop
  const dx = s.qx - s.px
  const dz = s.qz - s.pz
  const d2 = dx * dx + dz * dz
  if (d2 < P.near * P.near) return false
  const d = Math.sqrt(d2)
  const body = d > P.body ? Math.asin(P.body / d) : Math.PI / 2
  if (s.off - body > s.vh + P.margin * DEG) return true
  return d2 > s.fogGone * s.fogGone
}
// (Run 30: the tests) is (s.qx, s.qz) hidden from you by the pop rule?
export function spiderHidden(s) {
  return hiddenAt(s)
}
// (Run 27) where it stands now hidden from you? (a pop may leave from here)
function hiddenNow(s) {
  s.qx = s.x
  s.qz = s.z
  return hiddenAt(s)
}
// OUT OF EVERYTHING: the column and the Gate's area, every keep out circle, every beam leg and the start's view (capsules),
// you (spy.never round you), the disc's wall; a few rounds (out of one can be into the next). Still inside after them: s.squeezed 1
// (Run 27) Then the wall rule's step check: a step from (s.ox, s.oz) across a shut wall is not taken (s.cut 1)
function spiderKeep(s, blockers) {
  spiderKeepOf(s, blockers)
  s.qx = s.x
  s.qz = s.z
  s.cut = crossesWall(s, blockers, 0) ? 1 : 0
  if (s.cut === 1) {
    s.x = s.ox
    s.z = s.oz
  }
}
function spiderKeepOf(s, blockers) {
  const C = S()
  const pad = s.pad
  const L = spyLines()
  const never = s.nv // (Run 30: spy.never, or dart.near while it darts past you)
  // (Run 27) a second pass without you: pinned between you and something, it slides along that rather than stay pinned
  for (let pass = 0; pass < 2; pass++)
  for (let round = 0; round < 6; round++) {
    let moved = 0
    let r = Math.sqrt(s.x * s.x + s.z * s.z)
    if (r < s.gk) {
      const k = s.gk / (r || 1e-6)
      s.x *= k
      s.z *= k
      moved = 1
    }
    for (let i = 0; i < blockers.length; i++) {
      const b = blockers[i]
      if (b.wedge === 1) {
        moved += wedgePush(s, b) // (Run 25) a shut wall of light: its whole wedge
        continue
      }
      const R = b.r + pad
      const dx = s.x - b.x
      const dz = s.z - b.z
      const d2 = dx * dx + dz * dz
      if (d2 >= R * R) continue
      const d = Math.sqrt(d2)
      s.x = b.x + (d > 1e-4 ? dx / d : 0) * R
      s.z = b.z + (d > 1e-4 ? dz / d : 1) * R
      moved = 1
    }
    for (let i = 0; i < L.length && s.xl === 0; i++) {
      const b = L[i]
      const vx = b.bx - b.ax
      const vz = b.bz - b.az
      let t = ((s.x - b.ax) * vx + (s.z - b.az) * vz) / (vx * vx + vz * vz || 1)
      t = t < 0 ? 0 : t > 1 ? 1 : t
      const cx = b.ax + vx * t
      const cz = b.az + vz * t
      const dx = s.x - cx
      const dz = s.z - cz
      const d2 = dx * dx + dz * dz
      if (d2 >= b.r * b.r) continue
      const d = Math.sqrt(d2)
      // out the way it came from (its last spot's side), else straight out
      let nx = d > 1e-4 ? dx / d : 0
      let nz = d > 1e-4 ? dz / d : 1
      const ox = s.ox - cx
      const oz = s.oz - cz
      if (ox * nx + oz * nz < 0) {
        nx = -nx
        nz = -nz
      }
      s.x = cx + nx * b.r
      s.z = cz + nz * b.r
      moved = 1
    }
    const yx = s.x - s.px
    const yz = s.z - s.pz
    const y2 = yx * yx + yz * yz
    if (pass === 0 && y2 < never * never) {
      // (pinned against something by you it gets free on its own: Run 30, a slide along it or a dart past you, with you
      // a keep out only as far as its way out keeps: s.nv)
      const d = Math.sqrt(y2)
      s.x = s.px + (d > 1e-4 ? yx / d : 0) * never
      s.z = s.pz + (d > 1e-4 ? yz / d : 1) * never
      moved = 1
    }
    const wall = DISC.edge - config.world.wallInset - pad
    r = Math.sqrt(s.x * s.x + s.z * s.z)
    if (r > wall) {
      s.x *= wall / r
      s.z *= wall / r
    }
    if (moved === 0) {
      s.squeezed = 0
      return
    }
  }
  // (Run 27) not settled after every round (pinned between you and something): where it stood last, if that is free
  // (it stops there, nearer you than spy.never for a moment, rather than be squeezed and pop away in your view)
  s.qx = s.ox
  s.qz = s.oz
  if (!inAny(s, blockers, 0)) {
    s.x = s.ox
    s.z = s.oz
    s.squeezed = 0
    return
  }
  // (Run 26) not settled after every round: one last pass out of the keep out circles (a machine's), so it is never left
  // standing a few centimeters inside one; (Run 27) and out of every shut wall's wedge. You no longer count then (pinned
  // between you and something it may stand nearer you than spy.never: squeezed, it would have to pop, in your view)
  for (let i = 0; i < blockers.length; i++) {
    const b = blockers[i]
    if (b.wedge === 1) {
      wedgePush(s, b)
      continue
    }
    const R = b.r + pad
    const dx = s.x - b.x
    const dz = s.z - b.z
    const d2 = dx * dx + dz * dz
    if (d2 >= R * R) continue
    const d = Math.sqrt(d2)
    s.x = b.x + (d > 1e-4 ? dx / d : 0) * R
    s.z = b.z + (d > 1e-4 ? dz / d : 1) * R
  }
  // still in something after every round: squeezed
  s.qx = s.x
  s.qz = s.z
  s.squeezed = inAny(s, blockers, -0.01) ? 1 : 0 // (Run 26: 1 cm, was 5: it is never left standing inside a keep out)
}
// is (s.qx, s.qz) inside anything it keeps off (grown by extra)? (the Gate's area, a circle, a capsule; Run 27: not you)
function inAny(s, blockers, extra) {
  const r = Math.sqrt(s.qx * s.qx + s.qz * s.qz)
  if (r < s.gk + extra) return true
  for (let i = 0; i < blockers.length; i++) {
    const b = blockers[i]
    if (b.wedge === 1) {
      if (wedgeHit(s, b, extra)) return true
      continue
    }
    const R = b.r + s.pad + extra
    const dx = s.qx - b.x
    const dz = s.qz - b.z
    if (dx * dx + dz * dz < R * R) return true
  }
  if (s.xl === 1) return false // (Run 30: a pinned dart's last way out, under a beam leg)
  const L = spyLines()
  for (let i = 0; i < L.length; i++) {
    lineHit(s, L[i], extra)
    if (s.cover === 1) return true
  }
  return false
}

// ── ITS SPOTS (rare: a few times a minute) ─────────────────────────────
// is (s.qx, s.qz) a fine spot? its keep (d0..d1 from you), off everything with room to spare, off every beam leg by
// spy.legClear, off every machine's front, inside the wall; `route` 1: reachable straight from where it is without
// crossing a beam leg or the start's view
function spotOk(s, blockers, d0, d1, route) {
  const C = S()
  const Y = C.spy
  const x = s.qx
  const z = s.qz
  const yx = x - s.px
  const yz = z - s.pz
  const yd = yx * yx + yz * yz
  if (yd < d0 * d0 || yd > d1 * d1) return false
  const r = Math.sqrt(x * x + z * z)
  if (r < s.gk + 2 || r > DISC.edge - config.world.wallInset - s.pad - 2) return false
  for (let i = 0; i < blockers.length; i++) {
    const b = blockers[i]
    if (b.wedge === 1) {
      if (wedgeHit(s, b, Y.spotRoom)) return false
      continue
    }
    const R = b.r + s.pad + Y.spotRoom
    const dx = x - b.x
    const dz = z - b.z
    if (dx * dx + dz * dz < R * R) return false
  }
  const L = spyLines()
  for (let i = 0; i < L.length; i++) {
    lineHit(s, L[i], Y.legClear - Y.legPad)
    if (s.cover === 1) return false
  }
  // never on a machine's front (its usable side: local +z within its reach)
  for (let i = 0; i < MACHINES.length; i++) {
    const m = MACHINES[i]
    const dx = x - m.x
    const dz = z - m.z
    const reach = (m.hw > m.hd ? m.hw : m.hd) + Y.front
    if (dx * dx + dz * dz > reach * reach) continue
    if (dx * m.s + dz * m.c > 0) return false
  }
  if (route === 1) {
    // the straight way there crosses no beam leg (nor the start's view): sampled every 1.5 m
    // (Run 30) nor through a shut wall's keep (the pinch where two walled sectors touch at a corner has no seam to cross,
    // but no room either: Run 29's spider fled into one and stuck)
    const ex = x - s.x
    const ez = z - s.z
    const el = Math.sqrt(ex * ex + ez * ez)
    const n = Math.ceil(el / 1.5)
    for (let k = 1; k < n; k++) {
      s.qx = s.x + (ex * k) / n
      s.qz = s.z + (ez * k) / n
      let hit = inWall(s, blockers) ? 1 : 0
      for (let i = 0; i < L.length && hit === 0; i++) {
        lineHit(s, L[i], 0.2)
        hit = s.cover
      }
      if (hit === 1) {
        s.qx = x
        s.qz = z
        return false
      }
    }
    s.qx = x
    s.qz = z
    // (Run 25) nor through a shut wall of light (Run 27: the wall rule's exact step check, the whole way there)
    if (crossesWall(s, blockers, 2)) return false
  }
  // (Run 27) and always on your side of every shut wall (seen from you without one between)
  return !crossesWall(s, blockers, 1)
}
// the angle (radians, 0..π) between where you look and (s.qx, s.qz), as seen from you → s.off
function offView(s) {
  const dx = s.qx - s.px
  const dz = s.qz - s.pz
  const d = Math.sqrt(dx * dx + dz * dz) || 1
  let c = (dx * s.lx + dz * s.lz) / d
  c = c > 1 ? 1 : c < -1 ? -1 : c
  s.off = Math.acos(c)
}
// A HIDING SPOT: beside or behind cover on your side of it (a machine, a lantern: a keep out circle at
// least spy.coverMin across; or a hill: the sand rising between it and you), keep.d0..d1 from you, often at the edge of
// your view; `away` (fleeing): away from you, farther. False if none (it keeps its old one).
// (Run 24) Not fleeing, it picks round where you will be spy.lead seconds on, as you are going (so it keeps up as you walk).
function pickSpot(s, blockers, away) {
  const lead = away === 1 ? 0 : S().spy.lead
  s.spx = s.px
  s.spz = s.pz
  s.px += s.mvx * lead
  s.pz += s.mvz * lead
  const ok = pickSpotNear(s, blockers, away)
  s.px = s.spx
  s.pz = s.spz
  return ok
}
function pickSpotNear(s, blockers, away) {
  const C = S()
  const Y = C.spy
  const d0 = away === 1 ? Y.fleeTo[0] : s.p0
  const d1 = away === 1 ? Y.fleeTo[1] : s.p1
  let best = -1
  let bs = -1e9
  let bx = 0
  let bz = 0
  let kind = 0
  // cover: the keep out circles near its keep from you
  for (let i = 0; i < blockers.length; i++) {
    const b = blockers[i]
    if (b.r < Y.coverMin || b.wedge === 1) continue // (Run 25: a wall of light hides nothing)
    const yx = b.x - s.px
    const yz = b.z - s.pz
    const yd = Math.sqrt(yx * yx + yz * yz)
    if (yd < d0 - 4 || yd > d1 + 4) continue
    wob(s, 7 + (i % 13))
    // beside or behind it as you see it: its angle off the line from the cover to you, either side
    const a0 = Math.atan2(-yx, -yz) // (from the cover, away from you)
    const side = s.rnd < 0.5 ? 1 : -1
    wob(s, 11)
    const a = a0 + side * (Y.peek[0] + (Y.peek[1] - Y.peek[0]) * s.rnd) * DEG
    const R = b.r + s.pad + Y.spotRoom + 0.2
    s.qx = b.x + Math.sin(a) * R
    s.qz = b.z + Math.cos(a) * R
    if (!spotOk(s, blockers, d0, d1, 1)) continue
    const score = spotScore(s, away)
    if (score > bs) {
      bs = score
      best = i
      bx = s.qx
      bz = s.qz
      kind = 1
    }
  }
  // hills: the sand rising between it and you (a crest at least spy.hillRise over the spot, spy.hillAhead toward you)
  for (let k = 0; k < Y.hillTries; k++) {
    wob(s, 29 + k)
    const a = away === 1 ? Math.atan2(s.x - s.px, s.z - s.pz) + (s.rnd - 0.5) * 1.6 : s.rnd * TAU
    wob(s, 31)
    const d = d0 + (d1 - d0) * s.rnd
    s.qx = s.px + Math.sin(a) * d
    s.qz = s.pz + Math.cos(a) * d
    const h = s.hill
    h.x = s.qx
    h.z = s.qz
    sandInto(h)
    const y0 = h.y
    h.x = s.qx - (Math.sin(a) * Y.hillAhead)
    h.z = s.qz - (Math.cos(a) * Y.hillAhead)
    sandInto(h)
    if (h.y - y0 < Y.hillRise) continue
    if (!spotOk(s, blockers, d0, d1, 1)) continue
    const score = spotScore(s, away)
    if (score > bs) {
      bs = score
      best = blockers.length + k
      bx = s.qx
      bz = s.qz
      kind = 2
    }
  }
  // (Run 26) by a wall of light: just outside a shut wall (within spy.wall.near of it), in its keep from you
  if (away === 0) {
    for (let i = 0; i < blockers.length; i++) {
      const b = blockers[i]
      if (b.wedge !== 1) continue
      const wx = b.x - s.px
      const wz = b.z - s.pz
      if (Math.sqrt(wx * wx + wz * wz) - b.r > d1 + Y.wall.near) continue // (its zone nowhere near the ring)
      for (let k = 0; k < Y.wall.tries; k++) {
        wob(s, 89 + k)
        const a = s.rnd * TAU
        wob(s, 97)
        const d = d0 + (d1 - d0) * s.rnd
        s.qx = s.px + Math.sin(a) * d
        s.qz = s.pz + Math.cos(a) * d
        if (!wedgeHit(s, b, Y.wall.near)) continue
        if (!spotOk(s, blockers, d0, d1, 1)) continue
        const score = spotScore(s, away) + Y.wall.score
        if (score > bs) {
          bs = score
          best = i
          bx = s.qx
          bz = s.qz
          kind = 4
        }
      }
    }
  }
  // (Run 26) beyond the big jester as you see him: on the far side of him, watching you both
  if (away === 0 && s.jOn === 1) {
    const jx = s.jx - s.px
    const jz = s.jz - s.pz
    const jd = Math.sqrt(jx * jx + jz * jz)
    if (jd > 2 && jd + Y.beyond.past[0] < d1) {
      const a0 = Math.atan2(jx, jz)
      for (let k = 0; k < Y.beyond.tries; k++) {
        wob(s, 101 + k)
        const a = a0 + (s.rnd - 0.5) * 2 * Y.beyond.spread * DEG
        wob(s, 103)
        const d = jd + Y.beyond.past[0] + (Y.beyond.past[1] - Y.beyond.past[0]) * s.rnd
        s.qx = s.px + Math.sin(a) * d
        s.qz = s.pz + Math.cos(a) * d
        if (!spotOk(s, blockers, d0, d1, 1)) continue
        const score = spotScore(s, away) + Y.beyond.score
        if (score > bs) {
          bs = score
          best = blockers.length + Y.hillTries + k
          bx = s.qx
          bz = s.qz
          kind = 5
        }
      }
    }
  }
  // fleeing with no cover: any free spot away from you
  if (best < 0 && away === 1) {
    for (let k = 0; k < 16; k++) {
      wob(s, 41 + k)
      const a = Math.atan2(s.x - s.px, s.z - s.pz) + (s.rnd - 0.5) * 2.6
      wob(s, 43)
      const d = d0 + (d1 - d0) * s.rnd
      s.qx = s.px + Math.sin(a) * d
      s.qz = s.pz + Math.cos(a) * d
      if (!spotOk(s, blockers, d0, d1, 1)) continue
      best = 0
      bx = s.qx
      bz = s.qz
      kind = 3
      break
    }
  }
  if (best < 0) return false
  s.tx = bx
  s.tz = bz
  s.kind = kind // (what hides it there: 1 a keep out circle, 2 a hill, 3 open sand, fleeing; Run 26: 4 a wall of light, 5 beyond the jester)
  s.stuck = 0
  s.lastD = 1e9
  s.peeks++
  if (kind === 4) s.walls++
  else if (kind === 5) s.beyonds++
  return true
}
// how good a spot is: at the edge of your view (spy.edge), not far round behind you; fleeing: away from you, near it
function spotScore(s, away) {
  const C = S()
  const Y = C.spy
  offView(s)
  const deg = s.off / DEG
  const ex = s.qx - s.x
  const ez = s.qz - s.z
  const near = Math.sqrt(ex * ex + ez * ez)
  wob(s, 53)
  if (away === 1) return -near * 0.05 + deg * 0.02 + s.rnd
  const edge = deg >= Y.edge[0] && deg <= Y.edge[1] ? 2 : deg < Y.edge[0] ? 0.4 : deg < 120 ? 1 : 0.6
  // (Run 24) ahead of the way you are going (you walk toward it, so it stays in its keep longer)
  const vl = Math.sqrt(s.mvx * s.mvx + s.mvz * s.mvz)
  const yx = s.qx - s.px
  const yz = s.qz - s.pz
  const yl = Math.sqrt(yx * yx + yz * yz) || 1
  const ahead = vl > 0.5 ? (yx * s.mvx + yz * s.mvz) / (vl * yl) : 0
  return edge + s.rnd * 1.2 - near * 0.01 + ahead * Y.ahead
}
// it pops in out of your view (spy.popDist from you, behind or beside you), on a fine spot; false if none yet
// (Run 27: out of your view cone by spy.pop.margin past its edge, on your side of every shut wall)
export function spiderPop(s, blockers) {
  const C = S()
  const Y = C.spy
  // (Run 26) you in the Gate's area: it pops in at the area's edge (its spots' range there: stepSpider's s.p0, s.p1)
  const q0 = s.p0 > Y.popDist[0] ? s.p0 : Y.popDist[0]
  const q1 = s.p1 > Y.popDist[1] ? s.p1 : Y.popDist[1]
  let out = s.vh / DEG + Y.pop.margin + 8 // (Run 30: its body's reach too, at its landing's distance)
  if (out < Y.popOut) out = Y.popOut
  if (out > 176) out = 176
  for (let k = 0; k < 40; k++) {
    wob(s, 61 + k)
    const sg = s.rnd < 0.5 ? 1 : -1
    wob(s, 67)
    const a = Math.atan2(s.lx, s.lz) + sg * (out + (180 - out) * s.rnd) * DEG
    wob(s, 71)
    const d = q0 + (q1 - q0) * s.rnd
    s.qx = s.px + Math.sin(a) * d
    s.qz = s.pz + Math.cos(a) * d
    if (!hiddenAt(s)) continue // (Run 30: the cheap check first)
    if (!spotOk(s, blockers, q0 - 0.5, q1 + 0.5, 0)) continue
    s.x = s.qx
    s.z = s.qz
    s.ox = s.x
    s.oz = s.z
    s.tx = s.x
    s.tz = s.z
    s.yaw = Math.atan2(s.px - s.x, s.pz - s.z)
    s.v[0] = 0
    s.feetOk = 0
    s.squeezed = 0
    s.kind = 0
    s.mode = MODE.watch
    wob(s, 73)
    s.watchT = 1 + s.rnd * 2
    s.pops++
    s.lastPd = 1e3 // (Run 30: a pop is no chase; a way being worked out is dropped)
    s.chase = 0
    s.planning = 0
    s.hwT = 0
    s.hx = s.x
    s.hz = s.z
    return true
  }
  return false
}

// (Run 30) is anything it keeps off on the straight way from where it stands, (s.dd.g1x, s.dd.g1z) on? (sampled every
// meter; rare)
function blockedOn(s, blockers) {
  const ex = s.dd.g1x
  const ez = s.dd.g1z
  const el = Math.sqrt(ex * ex + ez * ez)
  const n = Math.ceil(el)
  const L = spyLines()
  for (let k = 1; k < n; k++) {
    s.qx = s.x + (ex * k) / n
    s.qz = s.z + (ez * k) / n
    if (offDisc(s) || inWall(s, blockers)) return true
    for (let i = 0; i < L.length; i++) {
      lineHit(s, L[i], -0.05) // (grazing what it stands against is fine: it slides along it)
      if (s.cover === 1) return true
    }
  }
  return false
}
// (Run 30) is (s.qx, s.qz) inside a shut wall's keep (grown by its pad, a little less: grazing it is fine)?
function inWall(s, blockers) {
  for (let i = 0; i < blockers.length; i++) {
    const b = blockers[i]
    if (b.wedge === 1 && wedgeHit(s, b, -0.05)) return true
  }
  return false
}
// (Run 30) is (s.qx, s.qz) past the disc's wall (by its radius) or in the Gate's area?
function offDisc(s) {
  const r = Math.sqrt(s.qx * s.qx + s.qz * s.qz)
  return r < s.gk || r > DISC.edge - config.world.wallInset - s.pad
}
// (Run 27) it flees on foot, away from you (no spot fits, or it was squeezed in your view): straight away if that way is
// clear, else the first clear way fanned out to either side (never into a wall or a keep out: pinned, it would stay near you)
const FAN = new Float64Array([0, 35, -35, 70, -70, 95, -95])
function awayFrom(s, blockers) {
  const Y = S().spy
  const k = Y.fleeTo[0] / (s.pd > 1e-3 ? s.pd : 1e-3)
  const ux = (s.x - s.px) * k
  const uz = (s.z - s.pz) * k
  s.tx = s.x + ux
  s.tz = s.z + uz
  // (each way tried over its first fleeProbe meters; Run 30: none, then over half that)
  let found = 0
  for (let h = 0; h < 2 && found === 0; h++) {
    const pr = (Y.fleeProbe * (h === 0 ? 1 : 0.5)) / Y.fleeTo[0]
    for (let i = 0; i < FAN.length; i++) {
      const c = Math.cos(FAN[i] * DEG)
      const sn = Math.sin(FAN[i] * DEG)
      const vx = ux * c - uz * sn
      const vz = ux * sn + uz * c
      s.qx = s.x + vx * pr
      s.qz = s.z + vz * pr
      if (offDisc(s) || inAny(s, blockers, 0.3) || crossesWall(s, blockers, 2)) continue
      s.dd.g1x = vx * pr
      s.dd.g1z = vz * pr
      if (blockedOn(s, blockers)) continue // (Run 30: and never out past the disc's wall, nor through a pinch)
      s.tx = s.x + vx
      s.tz = s.z + vz
      found = 1
      break
    }
  }
  s.stuck = 0
  // (Run 30) no way away from you clear (cornered: chased into a dead end, a pinch, the disc's wall): near you it darts past you
  if (found === 0 && s.pd < S().dart.range && planDart(s, blockers, 0)) return
  if (s.mode !== MODE.flee) s.flees++
  s.mode = MODE.flee
}

// ── (Run 30) THE DEAD END ──────────────────────────────────────────────
// CHASED? you closing on it for lead.chase seconds within lead.within (as the jester's chase): it works out its way from
// where it stands (pockets.js stepWay: lead.budget cells a frame, a few frames), then picks its pocket and leads you
function chaseCheck(s, blockers) {
  const L = S().lead
  const dt = s.dt
  const closing = s.lastPd > 500 ? 0 : (s.lastPd - s.pd) / (dt > 1e-4 ? dt : 1e-4)
  s.lastPd = s.pd
  if (s.plan === null || s.way === null || s.plan.count === 0) {
    s.chase = 0
    s.planning = 0
    return
  }
  if (s.mode < MODE.lead && s.planning === 0) {
    if (s.cool === 0 && s.pd < L.within && closing > L.closing) s.chase += dt
    else s.chase = s.chase > dt * 2 ? s.chase - dt * 2 : 0
    if (s.chase >= L.chase) {
      s.chase = 0
      // its way from the cells round it it can step to straight (never across a wall, a beam leg or a pinch)
      beginWay(s.way, L.cap)
      s.dd.need = 0
      s.xl = 0
      if (seedAround(s, blockers) === 1) s.planning = 1
      else {
        s.way.state = 0
        s.cool = L.none
      }
    }
  }
  if (s.planning === 1) {
    stepWay(s.way, s.plan, L.budget)
    if (s.way.state === 2) {
      s.planning = 0
      const k = s.mode < MODE.lead ? choosePocket(s) : -1
      if (k >= 0) startLead(s, k)
      else s.cool = L.none // (none fits: it flees as before)
    }
  }
}
// ITS POCKET: the nearest lead.far meters off along its way, on its side of you and farther from you than it is (never
// one behind you), its way never coming back toward you (lead.behind); −1 if none (rare: a few times a chase)
function choosePocket(s) {
  const L = S().lead
  const P = s.plan
  const W = s.way
  W.tried.fill(0)
  const near = (s.pd < S().spy.never ? s.pd : S().spy.never) * L.behind
  for (let t = 0; t < P.count; t++) {
    let best = -1
    let bd = 1e9
    for (let i = 0; i < P.count; i++) {
      if (W.tried[i] === 1) continue
      const d = wayDist(W, P, P.ex[i], P.ez[i])
      if (!(d >= L.far[0] && d <= L.far[1])) continue
      const ex = P.ex[i] - s.px
      const ez = P.ez[i] - s.pz
      if (ex * (s.x - s.px) + ez * (s.z - s.pz) <= 0 || ex * ex + ez * ez <= s.pd * s.pd) continue
      if (d < bd) {
        bd = d
        best = i
      }
    }
    if (best < 0) return -1
    W.tried[best] = 1
    if (wayTo(W, P, P.ex[best], P.ez[best]) === 0) continue
    let ok = 1
    for (let j = 0; j < W.np && ok === 1; j++) {
      const x = W.path[j * 2] - s.px
      const z = W.path[j * 2 + 1] - s.pz
      if (x * x + z * z < near * near) ok = 0
    }
    if (ok === 1) return best
  }
  return -1
}
function startLead(s, k) {
  const L = S().lead
  s.pk = k
  s.mode = MODE.lead
  s.ws = 0
  wob(s, 113)
  s.lg = L.ahead[0] + (L.ahead[1] - L.ahead[0]) * s.rnd
  s.waiting = 0
  s.glT = 0
  s.lgl = 0
  s.lostT = 0
  s.endT = 0
  s.lstk = 0
  s.lgo = 0
  s.hold = 0
  s.dd.leads++
}
// the lead (or the dart) is over: it watches you, then spies as before; no lead for lead.cool
function endLead(s) {
  const L = S().lead
  s.mode = MODE.watch
  wob(s, 127)
  s.watchT = 1 + s.rnd * 2
  s.planning = 0
  s.chase = 0
  s.cool = L.cool
  s.waiting = 0
  s.pk = -1
  s.slT = 0
  s.xl = 0
  s.tx = s.x
  s.tz = s.z
}
// the nearest point of its way to (s.qx, s.qz), from s.qa meters along it on: s.pj (meters along), s.po (how far off it)
function onWay(s) {
  const W = s.way
  const P = W.path
  const A = W.arc
  let best = 1e18
  let bj = 0
  for (let i = 1; i < W.np; i++) {
    if (A[i] < s.qa) continue
    const ax = P[i * 2 - 2]
    const az = P[i * 2 - 1]
    const vx = P[i * 2] - ax
    const vz = P[i * 2 + 1] - az
    const l2 = vx * vx + vz * vz
    let t = l2 > 1e-9 ? ((s.qx - ax) * vx + (s.qz - az) * vz) / l2 : 0
    t = t < 0 ? 0 : t > 1 ? 1 : t
    const ex = ax + vx * t - s.qx
    const ez = az + vz * t - s.qz
    const d2 = ex * ex + ez * ez
    if (d2 < best) {
      best = d2
      bj = A[i - 1] + (A[i] - A[i - 1]) * t
    }
  }
  s.pj = bj
  s.po = best < 1e17 ? Math.sqrt(best) : 1e9
}
// the point s.qa meters along its way → s.qx, s.qz
function wayPoint(s) {
  const W = s.way
  const P = W.path
  const A = W.arc
  const a = s.qa < 0 ? 0 : s.qa > W.len ? W.len : s.qa
  let i = 1
  while (i < W.np - 1 && A[i] < a) i++
  const l = A[i] - A[i - 1]
  const t = l > 1e-9 ? (a - A[i - 1]) / l : 1
  s.qx = P[i * 2 - 2] + (P[i * 2] - P[i * 2 - 2]) * t
  s.qz = P[i * 2 - 1] + (P[i * 2 + 1] - P[i * 2 - 1]) * t
}
// LEADING: lead.ahead in front of you along its way, glancing back; you fallen behind, it waits (watching you)
function stepLead(s) {
  const L = S().lead
  const W = s.way
  const dt = s.dt
  // you on its way, and it (never back more than a few meters along it)
  s.qx = s.px
  s.qz = s.pz
  s.qa = -1
  onWay(s)
  s.ys = s.pj
  s.yo = s.po
  s.qx = s.x
  s.qz = s.z
  s.qa = s.ws - 4
  onWay(s)
  if (s.pj > s.ws) s.ws = s.pj
  // its pace holds it lead.ahead in front of you along the way; you fallen behind (lead.wait off, or so far back along it
  // that its pace is nothing): it waits, watching you, its beam on you. You near it (spy.flee) it never waits: it hurries
  // on, at its fastest; you level with it or past it along its way (you cut across to it): the lead is over, it flees as before
  let v = L.speed + (s.lg - (s.ws - s.ys)) * L.gain
  const sprint = W.len - s.ws < L.sprint ? 1 : 0 // (its last stretch: below)
  if (s.pd < S().spy.flee) {
    // (behind it: on the other side of it from where its way heads, a few meters on)
    s.qa = s.ws + L.look
    wayPoint(s)
    if ((s.px - s.x) * (s.qx - s.x) + (s.pz - s.z) * (s.qz - s.z) > 0) {
      endLead(s)
      return
    }
    s.waiting = 0
    v = L.max
  } else if (sprint === 1) s.waiting = 0 // (its last stretch it never waits: it watches you come from its end spot)
  else if (s.pd > L.wait || v <= L.speed * L.slow) s.waiting = 1
  else if (s.pd < L.resume && v > L.speed * 0.5) s.waiting = 0
  // you gone off (lost a while): it spies again
  if (s.pd > L.lost) {
    s.lostT += dt
    if (s.lostT > L.lostSeconds) {
      endLead(s)
      return
    }
  } else s.lostT = 0
  // at its end spot: it turns and watches you come
  const ex = s.plan.ex[s.pk] - s.x
  const ez = s.plan.ez[s.pk] - s.z
  if (W.len - s.ws < L.endAt || ex * ex + ez * ez < L.endAt * L.endAt) {
    s.mode = MODE.end
    s.endT = 0
    s.dd.ends++
    s.tx = s.x
    s.tz = s.z
    return
  }
  v = v < 0 ? 0 : v > L.max ? L.max : v
  // its last stretch it scuttles fast, to be there before you and turn to watch you come
  if (sprint === 1 && s.waiting === 0) v = L.max
  s.lgo = s.waiting === 1 ? 0 : v
  s.qa = s.ws + L.look
  wayPoint(s)
  s.tx = s.qx
  s.tz = s.qz
  const G = L.glance
  s.glT += dt
  if (s.glT > G.every) s.glT -= G.every
  s.lgl = s.glT < G.hold ? 1 : 0
}
// AT THE DEAD END: still, watching you come, its beam on you; within dart.at it darts past you
function stepEnd(s, blockers) {
  const L = S().lead
  s.endT += s.dt
  s.tx = s.x
  s.tz = s.z
  if (s.pd < S().dart.at) {
    if (!planDart(s, blockers, 1) && !planDart(s, blockers, 0)) endLead(s) // (no way past you: it flees as before)
    return
  }
  if (s.endT > L.endWait || s.pd > L.lost) endLead(s)
}
// is the straight way (s.dd.g0x, s.dd.g0z) → (s.dd.g1x, s.dd.g1z) clear: off everything it keeps off (sampled every half meter, its
// first sample just off its start), inside the disc and out of the Gate's area, never nearer you than s.dd.need, across no
// shut wall?
function segOk(s, blockers) {
  const ex = s.dd.g1x - s.dd.g0x
  const ez = s.dd.g1z - s.dd.g0z
  const el = Math.sqrt(ex * ex + ez * ez)
  const n = Math.ceil(el / 0.5)
  const rim = DISC.edge - config.world.wallInset - s.pad
  for (let k = 1; k <= n; k++) {
    s.qx = s.dd.g0x + (ex * k) / n
    s.qz = s.dd.g0z + (ez * k) / n
    const r = Math.sqrt(s.qx * s.qx + s.qz * s.qz)
    if (r < s.gk || r > rim) return false
    const yx = s.qx - s.px
    const yz = s.qz - s.pz
    if (yx * yx + yz * yz < s.dd.need * s.dd.need) return false
    if (inAny(s, blockers, -0.05)) return false // (grazing what it stands against at its start is fine)
  }
  WALL.ox = s.dd.g0x
  WALL.oz = s.dd.g0z
  WALL.x = s.dd.g1x
  WALL.z = s.dd.g1z
  return wallsCrossed(blockers) !== 1
}
// how much room there is beside you toward (s.dd.g1x, s.dd.g1z) (a unit direction): meters, at most 16
function roomBeside(s, blockers) {
  for (let t = 0.5; t <= 16; t += 0.5) {
    s.qx = s.px + s.dd.g1x * t
    s.qz = s.pz + s.dd.g1z * t
    const r = Math.sqrt(s.qx * s.qx + s.qz * s.qz)
    if (r < s.gk || r > DISC.edge - config.world.wallInset - s.pad || inAny(s, blockers, 0) || crossesWall(s, blockers, 1)) return t - 0.5
  }
  return 16
}
// THE DART PAST YOU (or, pocket 0, its escape when held up near you): beside you on the side with more room, dart.lanes
// meters off, then on to a stop dart.out meters past the pocket's mouth (out along its way out) or past you; every leg
// clear and never nearer you than dart.near (+ dart.clear); the stop a fine spot on your side of every wall. True if it darts.
function planDart(s, blockers, pocket) {
  const D = S().dart
  const P = s.plan
  const usePk = pocket === 1 && P !== null && s.pk >= 0 ? 1 : 0
  let ux = s.px - s.x
  let uz = s.pz - s.z
  const ul = Math.sqrt(ux * ux + uz * uz) || 1
  ux /= ul
  uz /= ul
  const vx = uz
  const vz = -ux
  const ax = usePk === 1 ? P.ux[s.pk] : ux
  const az = usePk === 1 ? P.uz[s.pk] : uz
  const bx = usePk === 1 ? P.mx[s.pk] : s.px
  const bz = usePk === 1 ? P.mz[s.pk] : s.pz
  // with its plan (the game always has one): a real way past you over its grid, never nearer you than dart.near + clear
  s.xl = 0
  if (P !== null && s.way !== null && gridDart(s, blockers, usePk, ax, az, bx, bz, vx, vz)) return true
  s.dd.g1x = vx
  s.dd.g1z = vz
  const roomA = roomBeside(s, blockers)
  s.dd.g1x = -vx
  s.dd.g1z = -vz
  const roomB = roomBeside(s, blockers)
  const need = D.near + D.clear
  for (let o = 0; o < 2; o++) {
    const sd = (roomA >= roomB) === (o === 0) ? 1 : -1 // (the widest side first)
    const room = sd === 1 ? roomA : roomB
    for (let li = 0; li < D.lanes.length; li++) {
      const lane = D.lanes[li]
      if (lane + s.pad + 0.4 > room) continue
      const w1x = s.px + vx * sd * lane
      const w1z = s.pz + vz * sd * lane
      // its first legs: a step aside from where it stands (dart.aside of the lane: never nearer you), then to beside you
      // (never nearer you than dart.near + dart.clear, or than it is if it is nearer already)
      s.dd.need = s.pd < need ? s.pd - 0.05 : need
      let w0 = -1
      for (let ai = 0; ai < D.aside.length && w0 < 0; ai++) {
        const l0 = lane * D.aside[ai]
        s.dd.g0x = s.x
        s.dd.g0z = s.z
        s.dd.g1x = s.x + vx * sd * l0
        s.dd.g1z = s.z + vz * sd * l0
        if (l0 > 0.01 && !segOk(s, blockers)) continue
        s.dd.g0x = s.dd.g1x
        s.dd.g0z = s.dd.g1z
        s.dd.g1x = w1x
        s.dd.g1z = w1z
        if (!segOk(s, blockers)) continue
        w0 = ai
      }
      if (w0 < 0) continue
      const w0x = s.x + vx * sd * lane * D.aside[w0]
      const w0z = s.z + vz * sd * lane * D.aside[w0]
      s.dd.need = need
      for (let k = 0; k < 6; k++) {
        wob(s, 131 + k)
        const out = D.out[0] + (D.out[1] - D.out[0]) * s.rnd
        const side = D.side * (k < 3 ? 0.5 : k < 5 ? 0 : 1) * sd
        const x2 = bx + ax * out + vx * side
        const z2 = bz + az * out + vz * side
        s.qx = x2
        s.qz = z2
        if (!spotOk(s, blockers, 0, 1e4, 0)) continue
        s.dd.g0x = w1x
        s.dd.g0z = w1z
        s.dd.g1x = x2
        s.dd.g1z = z2
        if (!segOk(s, blockers)) continue
        s.dd.d0x = w0x
        s.dd.d0z = w0z
        s.dd.d1x = w1x
        s.dd.d1z = w1z
        s.dd.d2x = x2
        s.dd.d2z = z2
        s.di = 0
        s.dg = 0
        s.dar = s.pd < need ? s.pd - 0.1 : need
        s.dk = usePk
        s.mode = MODE.dart
        s.dd.darts++
        s.slT = 0
        s.planning = 0
        s.hwT = 0
        s.hx = s.x
        s.hz = s.z
        return true
      }
    }
  }
  return false
}
// THE DART'S WAY over its grid (pockets.js: its way, from where it stands, never into the circle round you): to the first
// stop (dart.out past the mouth or past you, dart.side to either side) it reaches; the straight step onto the way clear
function gridDart(s, blockers, usePk, ax, az, bx, bz, vx, vz) {
  const D = S().dart
  const P = s.plan
  const W = s.way
  const need = D.near + D.clear
  s.planning = 0
  // its berth round you, widest first: dart.near + clear and a half cell, then dart.near + clear, then (held up nearer
  // you than that already: pinned, cornered) never nearer you than it stands (dart.pinned at most)
  // (and last, only then: the same, crossing under a beam leg at a dart: walled in between a wall and a beam leg with you
  // in its one way out, there is no other; it never stops under one, and stands 1.2 m tall under beams at 1.92 m and up)
  for (let lv = 0; lv < 4; lv++) {
    let ar = lv === 0 ? need + P.cell * 0.71 : lv === 1 ? need : D.pinned
    if (ar > s.pd - 0.3) ar = s.pd > 0.3 ? s.pd - 0.3 : 0 // (never nearer you than it stands already)
    if (ar < D.squeeze) ar = D.squeeze // (...nor than dart.squeeze: never through you)
    if (gridDartAt(s, blockers, usePk, ax, az, bx, bz, vx, vz, ar, lv === 3 ? 1 : 0) === 1) return true
  }
  return false
}
function gridDartAt(s, blockers, usePk, ax, az, bx, bz, vx, vz, ar, under) {
  const D = S().dart
  const P = s.plan
  const W = s.way
  beginWay(W, D.cap)
  W.ax = s.px
  W.az = s.pz
  W.ar = ar
  W.under = under
  s.xl = under
  s.dd.need = s.pd - 0.05 < ar ? s.pd - 0.05 : ar
  if (seedAround(s, blockers) === 0) {
    s.xl = 0
    return 0
  }
  stepWay(W, P, 1e9)
  // its stop: the cell its way reaches nearest the spot it wants (dart.out past the mouth or you), a fine spot; else
  // (nothing past you within reach) the nearest the spot as far from you beyond where it stands
  wob(s, 151)
  const out = D.out[0] + (D.out[1] - D.out[0]) * s.rnd
  let ux = s.x - s.px
  let uz = s.z - s.pz
  const ul = Math.sqrt(ux * ux + uz * uz) || 1
  ux /= ul
  uz /= ul
  for (let pass = 0; pass < 2; pass++) {
    const r = gridStop(s, blockers, pass === 0 ? bx + ax * out : s.x + ux * out, pass === 0 ? bz + az * out : s.z + uz * out, pass === 0 ? D.find : D.cap, ar, usePk, under)
    if (r === 1) return 1
  }
  W.ar = 0
  W.under = 0
  s.xl = 0
  return 0
}
// (Run 30) its way's start cells: every cell round it (3 cells) it can step to straight from where it stands (clear,
// across no wall, never nearer you than s.dd.need), at that straight distance; 1 if any
function seedAround(s, blockers) {
  const P = s.plan
  const W = s.way
  const n = P.n
  const cell = P.cell
  const half = P.half
  const ci = Math.floor((s.x + half) / cell)
  const ck = Math.floor((s.z + half) / cell)
  let any = 0
  for (let dk = -3; dk <= 3; dk++)
    for (let di = -3; di <= 3; di++) {
      const i = ci + di
      const k = ck + dk
      if (i < 0 || k < 0 || i >= n || k >= n) continue
      const q = k * n + i
      if (!wayFree(W, P, q)) continue
      s.dd.g0x = s.x
      s.dd.g0z = s.z
      s.dd.g1x = -half + (i + 0.5) * cell
      s.dd.g1z = -half + (k + 0.5) * cell
      const ex = s.dd.g1x - s.x
      const ez = s.dd.g1z - s.z
      const d = Math.sqrt(ex * ex + ez * ez)
      if (d > 1e-3 && !segOk(s, blockers)) continue
      seedWay(W, q, d)
      any = 1
    }
  return any
}
// its stop on its dart's way: the reached cell nearest (wx, wz) within `find` meters, out of your way (dart.clearOf), a
// fine spot, the nearest dart.tries tried in turn; 1 if it darts
function gridStop(s, blockers, wx, wz, find, ar, usePk, under) {
  const D = S().dart
  const P = s.plan
  const W = s.way
  const n = P.n
  const cell = P.cell
  const R = Math.ceil(find / cell)
  const ci = Math.floor((wx + P.half) / cell)
  const ck = Math.floor((wz + P.half) / cell)
  let last = -1
  for (let k = 0; k < D.tries; k++) {
    let best = -1
    let bd = 1e18
    for (let dk = -R; dk <= R; dk++)
      for (let di = -R; di <= R; di++) {
        const i = ci + di
        const kk = ck + dk
        if (i < 0 || kk < 0 || i >= n || kk >= n) continue
        const q = kk * n + i
        if (W.dist[q] === Infinity) continue
        const x = -P.half + (i + 0.5) * cell
        const z = -P.half + (kk + 0.5) * cell
        const ex = x - wx
        const ez = z - wz
        const e2 = ex * ex + ez * ez
        if (e2 >= bd || e2 <= last) continue
        // out of your way (the nearest the spot past you: past you where it can get there)
        const yx = x - s.px
        const yz = z - s.pz
        if (yx * yx + yz * yz < D.clearOf * D.clearOf) continue
        bd = e2
        best = q
      }
    if (best < 0) break
    last = bd
    const x2 = -P.half + ((best % n) + 0.5) * cell
    const z2 = -P.half + ((best - (best % n)) / n + 0.5) * cell
    s.qx = x2
    s.qz = z2
    if (!spotOk(s, blockers, 0, 1e4, 0)) continue
    if (wayTo(W, P, x2, z2) === 0) continue
    s.mode = MODE.dart
    s.dg = 1
    s.dar = ar - P.cell * 0.36 // (its berth round you: the way's cells keep ar, the way between them a little less)
    s.ws = 0
    s.di = 0
    s.dk = usePk
    s.dd.darts++
    s.slT = 0
    s.hwT = 0
    s.hx = s.x
    s.hz = s.z
    s.xl = under
    if (under === 1) s.dd.unders++
    return 1
  }
  return 0
}
// DARTING: a step aside, beside you, then on to its stop (with its plan: along the dart's way); there it watches you (its
// beam on you) dart.watch, then spies as before
function stepDart(s, blockers) {
  const D = S().dart
  if (s.dg === 1) {
    const W = s.way
    s.qx = s.x
    s.qz = s.z
    s.qa = s.ws - 4
    onWay(s)
    if (s.pj > s.ws) s.ws = s.pj
    const ex = W.path[W.np * 2 - 2] - s.x
    const ez = W.path[W.np * 2 - 1] - s.z
    if (W.len - s.ws < D.reach || ex * ex + ez * ez < D.reach * D.reach) {
      endLead(s)
      s.hold = D.watch
      s.watchT = D.watch + 1
      return
    }
    s.qa = s.ws + D.look
    wayPoint(s)
    s.tx = s.qx
    s.tz = s.qz
    // you stepped into its way ahead: a new way (soon)
    const r = D.near + 0.2
    for (let i = 0; i < W.np; i++) {
      if (W.arc[i] < s.ws || W.arc[i] > s.ws + D.recheck) continue
      const yx = W.path[i * 2] - s.px
      const yz = W.path[i * 2 + 1] - s.pz
      if (yx * yx + yz * yz < r * r) {
        escape(s, blockers)
        break
      }
    }
    return
  }
  for (let n = 0; n < 2; n++) {
    const tx = s.di === 0 ? s.dd.d0x : s.di === 1 ? s.dd.d1x : s.dd.d2x
    const tz = s.di === 0 ? s.dd.d0z : s.di === 1 ? s.dd.d1z : s.dd.d2z
    const ex = tx - s.x
    const ez = tz - s.z
    if (ex * ex + ez * ez >= D.reach * D.reach) break
    s.di++
    if (s.di >= 3) {
      endLead(s)
      s.hold = D.watch
      s.watchT = D.watch + 1
      return
    }
  }
  s.tx = s.di === 0 ? s.dd.d0x : s.di === 1 ? s.dd.d1x : s.dd.d2x
  s.tz = s.di === 0 ? s.dd.d0z : s.di === 1 ? s.dd.d1z : s.dd.d2z
  // you stepped into its way past you: a new way (soon)
  if (s.di <= 1) {
    const yx = s.dd.d1x - s.px
    const yz = s.dd.d1z - s.pz
    const r = D.near + D.clear
    if (yx * yx + yz * yz < r * r) escape(s, blockers)
  }
}
// HELD UP (no headway, squeezed, a step refused): near you a dart past you, else a slide along what holds it; farther off,
// not leading, it picks another spot as before
function heldUp(s, blockers) {
  const D = S().dart
  if (s.mode === MODE.lead) {
    s.lstk++
    if (s.lstk > S().lead.stucks) {
      endLead(s)
      if (s.pd >= D.range) return
    }
  }
  if (s.mode >= MODE.lead || s.pd < D.range) {
    escape(s, blockers)
    return
  }
  s.stuck = 0
  if (!pickSpot(s, blockers, s.mode === MODE.flee ? 1 : 0)) {
    if (s.mode === MODE.flee) awayFrom(s, blockers) // (Run 27: fleeing, it never stops in front of you: the next clear way)
    else slide(s, blockers)
  }
}
function escape(s, blockers) {
  if (s.escT > 0) return
  s.escT = S().dart.every
  s.dd.escapes++
  if (s.pd < S().dart.range && (planDart(s, blockers, s.mode === MODE.end || s.mode === MODE.lead || (s.mode === MODE.dart && s.dk === 1) ? 1 : 0) || planDart(s, blockers, 0))) return
  // (a dart whose new way failed has lost its old one too (the same grid way): it flees as before, and slides)
  if (s.mode === MODE.dart) {
    s.dg = 0
    s.mode = MODE.watch
    awayFrom(s, blockers)
    if (s.mode === MODE.dart) return
  }
  slide(s, blockers)
}
// A SLIDE along what holds it: the first way clear over dart.probe, fanned out from the way it wants to go (away from you
// if it has none), never toward you while you are near
const SLIDE = new Float64Array([35, -35, 70, -70, 100, -100, 135, -135, 0, 180])
function slide(s, blockers) {
  const D = S().dart
  let wx = s.tx - s.x
  let wz = s.tz - s.z
  let wl = Math.sqrt(wx * wx + wz * wz)
  if (wl < 0.5) {
    wx = s.x - s.px
    wz = s.z - s.pz
    wl = Math.sqrt(wx * wx + wz * wz)
  }
  wl = wl || 1
  wx /= wl
  wz /= wl
  const pinned = s.pd < D.near + D.clear ? 1 : 0
  for (let i = 0; i < SLIDE.length; i++) {
    const c = Math.cos(SLIDE[i] * DEG)
    const sn = Math.sin(SLIDE[i] * DEG)
    const vx = wx * c - wz * sn
    const vz = wx * sn + wz * c
    s.qx = s.x + vx * D.probe
    s.qz = s.z + vz * D.probe
    if (offDisc(s) || inAny(s, blockers, 0) || crossesWall(s, blockers, 2)) continue
    s.dd.g1x = vx * D.probe
    s.dd.g1z = vz * D.probe
    if (blockedOn(s, blockers)) continue
    s.qx = s.x + vx * D.probe
    s.qz = s.z + vz * D.probe
    const yx = s.qx - s.px
    const yz = s.qz - s.pz
    // never toward you while you are near; pinned nearer than dart.near + clear already, along what pins it past you,
    // never nearer you than dart.squeeze (never through you)
    if (pinned === 0 && s.pd < D.range && yx * yx + yz * yz < s.pd * s.pd) continue
    if (pinned === 1) {
      const ox = s.px - s.x
      const oz = s.pz - s.z
      let t = (ox * vx + oz * vz) / D.probe
      t = t < 0 ? 0 : t > D.probe ? D.probe : t
      const cx = s.x + vx * t - s.px
      const cz = s.z + vz * t - s.pz
      if (cx * cx + cz * cz < D.squeeze * D.squeeze) continue
    }
    s.slx = s.qx
    s.slz = s.qz
    s.slT = D.slide
    s.snv = pinned === 1 ? D.squeeze : S().spy.never
    s.dd.slides++
    return
  }
}

// ONE FRAME: set s.px, s.pz (you), s.lx, s.lz (where you look: a unit vector on the sand), s.dt, s.now, s.frozen (1: the
// big map or the Codex is open), s.on (the dev switch); then stepSpider(s, blockers)
export function stepSpider(s, blockers) {
  const C = S()
  const Y = C.spy
  const D = C.dart
  s.step = 0
  let dx = s.px - s.x
  let dz = s.pz - s.z
  s.pd = Math.sqrt(dx * dx + dz * dz)
  if (s.on === 0) {
    s.shown = 0
    resetLead(s)
    return
  }
  if (s.frozen === 1) return // (a pause: in place)
  const dt = s.dt
  // (Run 26) its keep this frame: you in the Gate's area, it waits at the area's edge (spy.gateWait past its own keep
  // from the Gate's middle), where you can see it from the Gate
  const ry = Math.sqrt(s.px * s.px + s.pz * s.pz)
  s.k0 = Y.keep[0]
  s.k1 = Y.keep[1]
  s.p0 = Y.pick[0]
  s.p1 = Y.pick[1]
  if (ry < DISC.gateR) {
    const e0 = s.gk + Y.gateWait[0] - ry
    const e1 = s.gk + Y.gateWait[1] - ry
    if (e1 + Y.slack > s.k1) s.k1 = e1 + Y.slack
    if (e0 > s.p0) s.p0 = e0
    if (e1 > s.p1) s.p1 = e1
  }
  // (Run 24) your pace, eased (a jump or a flight, faster than spy's 20 m/s, is not a pace)
  const ux = s.px - s.lpx
  const uz = s.pz - s.lpz
  s.lpx = s.px
  s.lpz = s.pz
  if (dt > 1e-4 && ux * ux + uz * uz < 400 * dt * dt) {
    const ke = 1 - Math.exp(-dt / Y.leadEase)
    s.mvx += (ux / dt - s.mvx) * ke
    s.mvz += (uz / dt - s.mvz) * ke
  }
  // far from you (a jump, a flight, a fresh game) or squeezed: it pops in, out of your view (none yet: hidden, it tries again)
  // (Run 27) only from where you can't see it (out of your view by the margin, or lost in the fog): never in your view;
  // seen, it goes on foot (squeezed: straight away from you)
  s.escT = s.escT > dt ? s.escT - dt : 0
  s.cool = s.cool > dt ? s.cool - dt : 0
  s.hold = s.hold > dt ? s.hold - dt : 0
  s.slT = s.slT > dt ? s.slT - dt : 0
  // (Run 30) leading you or darting past you it never pops: only you far off (a jump, a flight) ends that first
  if (s.mode >= MODE.lead && s.pd > Y.popFar) endLead(s)
  if (s.mode < MODE.lead && (s.pd > Y.popFar || s.squeezed === 1 || s.shown === 0)) {
    if (s.shown === 0 || hiddenNow(s)) {
      if (!spiderPop(s, blockers)) {
        s.shown = 0
        return
      }
      dx = s.px - s.x
      dz = s.pz - s.z
      s.pd = Math.sqrt(dx * dx + dz * dz)
    } else if (s.squeezed === 1) {
      s.squeezed = 0
      if (s.pd < D.range) escape(s, blockers)
      // (Run 30: near you it darts past you)
      else awayFrom(s, blockers)
    }
  }
  s.shown = 1
  // where it stands in your view: in its middle (within spy.still of where you look) it goes still
  s.qx = s.x
  s.qz = s.z
  offView(s)
  s.inView = s.off < Y.still * DEG ? 1 : 0
  // (Run 30) chased? it works out its way and leads you into a dead end
  chaseCheck(s, blockers)
  // ── WHAT IT DOES
  if (s.mode < MODE.lead) {
    if (s.pd < Y.flee && s.mode !== MODE.flee) {
      // you come near: it scuttles away (Run 26: no spot that fits, straight away from you: never shoved along by you,
      // still, in the middle of your view)
      if (!pickSpot(s, blockers, 1)) awayFrom(s, blockers)
      // (Run 30: no way away from you clear, it may dart past you instead)
      if (s.mode !== MODE.dart) {
        if (s.mode !== MODE.flee) s.flees++
        s.mode = MODE.flee
      }
    }
    // (Run 30) fleeing and you within spy.never all the same (its way runs along something it may not cross, a beam leg or
    // a wall, and you gain on it): the first way clear away from you again, now and then (none: it darts past you)
    if (s.mode === MODE.flee && s.pd < Y.never && s.escT === 0) {
      s.escT = D.every * 2
      awayFrom(s, blockers)
    }
    const ox = s.tx - s.x
    const oz = s.tz - s.z
    const was = Math.sqrt(ox * ox + oz * oz)
    if (s.mode === MODE.flee && (was < 1.5 || s.pd > Y.fleeTo[0])) {
      s.mode = MODE.watch
      wob(s, 79)
      s.watchT = Y.watch[0] + (Y.watch[1] - Y.watch[0]) * s.rnd
    } else if ((s.mode === MODE.creep || s.mode === MODE.scuttle) && was < 0.6) {
      s.mode = MODE.watch
      wob(s, 83)
      s.watchT = Y.watch[0] + (Y.watch[1] - Y.watch[0]) * s.rnd
    }
    if (s.mode === MODE.watch) {
      s.watchT -= dt
      // its spot gone stale (you moved on: out of its keep) or watched long enough (and out of the middle of your view): a new one
      // (Run 30: after a dart it watches you a while whatever: s.hold)
      const stale = s.hold === 0 && (s.pd > s.k1 + Y.slack || s.pd < s.k0 - Y.slack)
      if ((stale || s.watchT <= 0) && s.inView === 0) {
        if (pickSpot(s, blockers, 0)) s.mode = s.pd > s.k1 || s.watchT <= 0 ? MODE.scuttle : MODE.creep
        else if (stale && hiddenNow(s) && spiderPop(s, blockers)) {
          // (Run 24) no way to a spot (a beam leg between it and you: it never crosses one): out of your view, it pops past
          // (Run 27: only where you can't see it go, nor where it lands)
        } else s.watchT = 1
      }
    } else if (s.mode === MODE.creep && s.pd > s.k1) s.mode = MODE.scuttle // (you pulled away: it hurries)
  } else if (s.mode === MODE.lead) stepLead(s)
  else if (s.mode === MODE.end) stepEnd(s, blockers)
  if (s.mode === MODE.dart) stepDart(s, blockers)
  if (s.slT > 0) {
    // (Run 30) sliding along what held it, a moment
    s.tx = s.slx
    s.tz = s.slz
  }
  const tx = s.tx - s.x
  const tz = s.tz - s.z
  const left = Math.sqrt(tx * tx + tz * tz)
  // ── HOW IT MOVES
  const md = s.mode
  let goal = 0
  if (md === MODE.flee) goal = Y.fleeSpeed
  else if (md === MODE.scuttle) goal = s.inView === 1 ? 0 : Y.scuttle
  else if (md === MODE.creep) goal = s.inView === 1 ? 0 : Y.creep
  else if (md === MODE.lead) goal = s.lgo
  else if (md === MODE.dart) goal = D.speed
  if (s.slT > 0 && md !== MODE.watch && md !== MODE.end && goal < Y.scuttle) goal = Y.scuttle
  s.still = (md === MODE.creep || md === MODE.scuttle) && s.inView === 1 ? 1 : 0 // (in the middle of your view it goes still, creeping or scuttling; fleeing it runs on; Run 30: leading and darting too)
  if (left < 0.3) goal = 0
  if (md === MODE.watch || md === MODE.end) goal = 0
  const fast = md === MODE.flee || md === MODE.scuttle || md === MODE.lead || md === MODE.dart ? 1 : 0
  const acc = fast === 1 ? Y.dash : C.accel
  s.v[0] += (goal - s.v[0]) * (1 - Math.exp(-acc * dt))
  if (goal === 0 && s.still === 1) s.v[0] = 0 // (still at once: it froze)
  // (Run 30: at the dead end, and waiting for you while it leads, it faces you too)
  const face = md === MODE.watch || md === MODE.end || (md === MODE.lead && s.waiting === 1) ? 1 : 0
  if (face === 1 || s.still === 1) s.wantYaw = face === 1 ? Math.atan2(dx, dz) : s.yaw
  else if (left > 0.05) s.wantYaw = Math.atan2(tx, tz)
  let a = s.wantYaw - s.yaw
  a -= Math.round(a / TAU) * TAU
  s.dyaw = a
  const k = (fast === 1 ? Y.dashTurn : C.turnRate) * dt
  const applied = s.still === 1 ? 0 : a > k ? k : a < -k ? -k : a
  s.yaw += applied
  s.turned = applied < 0 ? -applied : applied
  const cs = Math.cos(s.dyaw)
  let step = s.v[0] * dt * (cs > 0.2 ? cs : 0.2)
  if (step > left) step = left
  s.ox = s.x
  s.oz = s.z
  s.x += Math.sin(s.yaw) * step
  s.z += Math.cos(s.yaw) * step
  if ((s.mode === MODE.creep || s.mode === MODE.scuttle) && step > 0) {
    // (Run 24) a step that would take it into the middle of your view is not taken: it goes still on the edge of it
    s.qx = s.x
    s.qz = s.z
    offView(s)
    if (s.off < Y.still * DEG) {
      s.x = s.ox
      s.z = s.oz
      s.v[0] = 0
      s.still = 1
    }
  }
  // (Run 30: darting past you, you keep it only dart.near off; pinned nearer already, only as far as its way out keeps)
  s.nv = s.mode === MODE.dart ? (s.dar < D.near + D.clear * 0.5 ? s.dar : D.near + D.clear * 0.5) : s.slT > 0 ? s.snv : Y.never
  if (s.mode !== MODE.dart) s.xl = 0 // (under a beam leg only while it darts there)
  spiderKeep(s, blockers)
  if (s.squeezed === 1) {
    // squeezed (stuck in a keep out): it pops in elsewhere at once, out of your view (none: hidden, tried again next frame)
    // (Run 27) only where you can't see it go: in your view it goes on, straight away from you
    // (Run 30) leading or darting it never pops, nor near you: it darts past you (or slides along what holds it)
    if (s.mode < MODE.lead && s.pd >= D.range && hiddenNow(s)) {
      if (!spiderPop(s, blockers)) {
        s.shown = 0
        return
      }
    } else {
      s.squeezed = 0
      if (s.mode >= MODE.lead || s.pd < D.range) escape(s, blockers)
      else awayFrom(s, blockers)
    }
  }
  const mx = s.x - s.ox
  const mz = s.z - s.oz
  s.moved = Math.sqrt(mx * mx + mz * mz)
  // (Run 30) a step that fails (refused: it would have crossed a shut wall; or held to under a quarter of it by what pins
  // it, a few frames running) near you: at once it slides along what holds it, or (no way along it) darts past you
  s.fails = step > 0.01 && (s.cut === 1 || s.moved < step * 0.25) ? s.fails + 1 : 0
  if (s.fails >= 3 && s.pd < D.range && s.mode !== MODE.watch && s.mode !== MODE.end && s.escT === 0 && s.slT === 0) {
    slide(s, blockers)
    if (s.slT === 0) escape(s, blockers)
    else s.escT = D.every
  }
  // (Run 30) NEVER STUCK: wanting to move (and facing its way), it must make headway.meters in headway.seconds
  const H = C.headway
  const ad = s.dyaw < 0 ? -s.dyaw : s.dyaw
  if (goal > 0.3 && s.still === 0 && left > 0.5 && ad < 0.9) {
    s.hwT += dt
    if (s.hwT >= H.seconds) {
      const hx = s.x - s.hx
      const hz = s.z - s.hz
      s.hwT = 0
      s.hx = s.x
      s.hz = s.z
      if (hx * hx + hz * hz < H.meters * H.meters) heldUp(s, blockers)
    }
  } else {
    s.hwT = 0
    s.hx = s.x
    s.hz = s.z
  }
  s.foot.x = s.x
  s.foot.z = s.z
  sandInto(s.foot)
  s.y = s.foot.y
  dx = s.px - s.x
  dz = s.pz - s.z
  s.pd = Math.sqrt(dx * dx + dz * dz)
  // its head and lenses track you (never past spy.headTurn off its body); their glint a little brighter while it watches
  // (Run 26) watching, now and then it glances at the big jester when he is near it (it watches you both)
  let hx = dx
  let hz = dz
  s.glancing = 0
  // (Run 30) scuttling ahead of you it looks where it goes, glancing back at you now and then (waiting: at you)
  if ((s.mode === MODE.lead && s.waiting === 0 && s.lgl === 0) || s.mode === MODE.dart) {
    hx = Math.sin(s.yaw)
    hz = Math.cos(s.yaw)
  }
  if (s.jOn === 1 && (s.mode === MODE.watch || s.still === 1)) {
    const gx = s.jx - s.x
    const gz = s.jz - s.z
    const G = Y.glance
    if (gx * gx + gz * gz < G.near * G.near && s.now % G.every < G.hold) {
      hx = gx
      hz = gz
      s.glancing = 1
    }
  }
  let h = Math.atan2(hx, hz) - s.yaw
  h -= Math.round(h / TAU) * TAU
  const ht = h > Y.headTurn ? Y.headTurn : h < -Y.headTurn ? -Y.headTurn : h
  s.headYaw += (ht - s.headYaw) * (1 - Math.exp(-Y.headRate * dt))
  // (Run 30: at the dead end and waiting for you while it leads it watches you too: its beam on you)
  const wk = s.mode === MODE.watch || s.mode === MODE.end || s.still === 1 || (s.mode === MODE.lead && s.waiting === 1) ? 1 : 0
  s.watchK += (wk - s.watchK) * (1 - Math.exp(-2 * dt))
}

// (Run 29) ITS HARMLESS RED BEAM (spider.beam), plain JS (the tests walk it): only while it watches you, from its main
// lens (s.eyeX, eyeY, eyeZ: spiderGait works them out) toward your chest (d.px, d.pz, your feet; d.alt, how high they are
// over the sand: flying; beam.chest over them), ending beam.short meters short of it (never into your eyes), cut short
// where a machine's circle, the Gate column or a shut wall (wallRule.js's step check) stands in the way in plan.
// Writes d.ax..d.az (the lens), d.bx..d.bz (its end), d.hit (0 short of you, 1 on something), d.k (its light: 0 .. 1,
// eased toward how much it watches you). No garbage: every number in d's fields; the sand through d.foot (the player's
// foot's shape).
export function createBeam() {
  const d = { ax: 0.5, ay: 0.5, az: 0.5, bx: 0.5, by: 0.5, bz: 0.5, px: 0.5, pz: 0.5, alt: 0.5, dt: 0.5, hit: 0, u: 0.5, k: 0, foot: null }
  d.foot = { x: 0.5, z: 0.5, y: 0.5 }
  d.k = 0
  return d
}
const COLUMN_R = config.world.gate.radius
export function spiderBeam(s, d, blockers) {
  const D = S().beam
  // its light: eased toward how much it watches you (watchK: watching from its spot, or gone still in the middle of your
  // view, its head on you; none while it creeps, scuttles or flees)
  const w = (s.watchK - D.watch[0]) / (D.watch[1] - D.watch[0])
  const wt = w <= 0 ? 0 : w >= 1 ? 1 : w * w * (3 - 2 * w)
  d.k += (wt - d.k) * (1 - Math.exp(-D.fadeRate * d.dt))
  if (d.k < 1e-3 && wt === 0) d.k = 0
  const f = d.foot
  f.x = d.px
  f.z = d.pz
  sandInto(f)
  const cy = f.y + d.alt + D.chest
  d.ax = s.eyeX
  d.ay = s.eyeY
  d.az = s.eyeZ
  // toward your chest, ending beam.short meters short of it
  let ex = d.px - d.ax
  let ey = cy - d.ay
  let ez = d.pz - d.az
  const el = Math.sqrt(ex * ex + ey * ey + ez * ez)
  const keep = el > D.short ? (el - D.short) / el : 0
  ex *= keep
  ey *= keep
  ez *= keep
  const tx = d.ax + ex
  const tz = d.az + ez
  const e2 = ex * ex + ez * ez
  d.u = 1
  d.hit = 0
  if (e2 > 1e-8) {
    // the column and every machine's circle (entering it: the first root)
    for (let i = -1; i < blockers.length; i++) {
      const b = i < 0 ? null : blockers[i]
      if (b !== null && b.wedge === 1) continue
      const cx = b === null ? 0 : b.x
      const cz = b === null ? 0 : b.z
      const r = b === null ? COLUMN_R : b.r
      const qx = d.ax - cx
      const qz = d.az - cz
      const qb = 2 * (qx * ex + qz * ez)
      const qc = qx * qx + qz * qz - r * r
      if (qc <= 0) continue // (its lens inside one: never, but never blocked by it then)
      const disc = qb * qb - 4 * e2 * qc
      if (disc < 0) continue
      const u = (-qb - Math.sqrt(disc)) / (2 * e2)
      if (u >= 0 && u < d.u) {
        d.u = u
        d.hit = 1
      }
    }
    // every shut wall (the wall rule's step check, the lens to its end)
    WALL.ox = d.ax
    WALL.oz = d.az
    WALL.x = tx
    WALL.z = tz
    if (wallsCrossed(blockers) === 1 && WALL.u < d.u) {
      d.u = WALL.u
      d.hit = 1
    }
  }
  // stopped by something: ending a little before it, toward the spider
  let u = d.u
  if (d.hit === 1) {
    const pl = Math.sqrt(e2) || 1
    const back = D.back / pl
    u = u > back ? u - back : 0
  }
  d.bx = d.ax + ex * u
  d.by = d.ay + ey * u
  d.bz = d.az + ez * u
}

// its feet at their rests (it was far, or popped in)
function placeFeet(s) {
  const c = Math.cos(s.yaw)
  const sn = Math.sin(s.yaw)
  const f = s.foot
  for (let i = 0; i < LEGS; i++) {
    f.x = s.x + RX[i] * c + RZ[i] * sn
    f.z = s.z - RX[i] * sn + RZ[i] * c
    sandInto(f)
    s.fx[i] = f.x
    s.fz[i] = f.z
    s.fy[i] = f.y
    s.sx[i] = f.x
    s.sz[i] = f.z
    s.sy[i] = f.y
    s.swing[i] = 0
  }
  s.feetOk = 1
}

// (Run 22) THE WARM UP: its rare branches (picking a spot, a hill, fleeing, popping in, squeezed) once at load, under the
// black, so V8 optimizes them before you see it. (Run 24: the spy's: you walking round it, looking at it and away, walking at it, a jump)
// (Run 24) its stand-in kept for good: the optimized code holds its shape weakly, and its death would throw that code away (critters.js WARM_KEEP)
const WARM_KEEP = []
let warmed = false
// (Run 30) plan, way: its pocket plan (already built: Spider.jsx) and its way, for the dead end's rare turns (both optional)
export function warmSpider(blockers, plan, way) {
  if (warmed) return
  warmed = true
  const s = createSpider()
  const out = new Float32Array(SPOSE.length)
  const beam = createBeam() // (Run 29: its beam too, every branch: lit and dark, stopped by a machine, the column or a wall)
  WARM_KEEP.push(s, out, beam)
  const b = blockers.find((o) => o.wedge !== 1) ?? { x: 80, z: 80, r: 1 } // (Run 25: a machine, never a wall's wedge)
  let px = b.x + 30
  let pz = b.z
  for (let i = 0; i < 3600; i++) {
    const t = i / 30
    const ph = Math.floor(i / 300)
    s.dt = 1 / 30
    s.now = t
    if (ph % 4 === 3 && i % 300 === 0) {
      px = -px * 0.8 // (a jump: far across)
      pz = -pz * 0.8
    }
    const walkAt = ph % 4 === 1 ? 1 : 0
    const dx = s.x - px
    const dz = s.z - pz
    const d = Math.sqrt(dx * dx + dz * dz) || 1
    if (walkAt === 1) {
      px += (dx / d) * 4.8 / 30
      pz += (dz / d) * 4.8 / 30
    } else {
      px += Math.sin(t * 0.2) * 3.2 / 30
      pz += Math.cos(t * 0.2) * 3.2 / 30
    }
    s.px = px
    s.pz = pz
    // looking at it, then away
    const at = (i % 200 < 100 ? 1 : 0) || walkAt === 1
    const ly = at ? Math.atan2(dx, dz) : t
    s.lx = Math.sin(ly)
    s.lz = Math.cos(ly)
    s.frozen = i % 400 > 390 ? 1 : 0
    s.on = i % 1100 > 1090 ? 0 : 1
    stepSpider(s, blockers)
    spiderGait(s, out)
    beam.px = px
    beam.pz = pz
    beam.alt = i % 700 > 600 ? 3 : 0
    beam.dt = 1 / 30
    spiderBeam(s, beam, blockers)
    if (i % 50 === 0) {
      // its rarer stops: across the column, and through every machine and wall in turn
      const b2 = blockers[(i / 50) % blockers.length | 0]
      if (b2) {
        s.eyeX = b2.x + 25
        s.eyeZ = b2.z
        beam.px = b2.x - 25
        beam.pz = b2.z
      } else {
        s.eyeX = 0
        s.eyeZ = 60
        beam.px = 0
        beam.pz = -60
      }
      spiderBeam(s, beam, blockers)
    }
  }
  if (plan && way && plan.builds > 0) warmLead(s, out, blockers, plan, way)
}
// (Run 30) THE DEAD END'S RARE TURNS, once at load under the black: the plan built again twice (so a rebuild when a wall
// drains is a warm one), then the stand-in chased from past a few pockets' mouths: the way worked out, the lead, waiting
// for you, the end spot, the dart past you and its stop; and held up (the escape, a slide)
function warmLead(s, out, blockers, plan, way) {
  buildPocketPlan(plan, plan.walls)
  buildPocketPlan(plan, plan.walls)
  if (plan.count === 0) return
  s.plan = plan
  s.way = way
  const dt = 1 / 30
  for (let r = 0; r < 4; r++) {
    const k = r % plan.count
    resetLead(s)
    s.cool = 0
    s.x = plan.mx[k] + plan.ux[k] * 30
    s.z = plan.mz[k] + plan.uz[k] * 30
    s.ox = s.x
    s.oz = s.z
    s.tx = s.x
    s.tz = s.z
    s.shown = 1
    s.mode = MODE.watch
    s.watchT = 60
    let px = plan.mx[k] + plan.ux[k] * 52
    let pz = plan.mz[k] + plan.uz[k] * 52
    for (let i = 0; i < 1500; i++) {
      // you walk at it and follow it, stopping now and then (it waits)
      const dx = s.x - px
      const dz = s.z - pz
      const d = Math.sqrt(dx * dx + dz * dz) || 1
      if (i % 400 < 330 && d > 3) {
        px += (dx / d) * 3.6 * dt
        pz += (dz / d) * 3.6 * dt
      }
      s.dt = dt
      s.now = i * dt
      s.px = px
      s.pz = pz
      s.lx = dx / d
      s.lz = dz / d
      s.frozen = 0
      s.on = 1
      stepSpider(s, blockers)
      spiderGait(s, out)
    }
  }
  // held up in a corner near you: the escape (a dart, a slide) straight from its rare calls
  for (let i = 0; i < 40; i++) {
    s.x = plan.ex[i % plan.count]
    s.z = plan.ez[i % plan.count]
    s.px = s.x + plan.ux[i % plan.count] * (6 + (i % 5) * 3)
    s.pz = s.z + plan.uz[i % plan.count] * (6 + (i % 5) * 3)
    s.escT = 0
    s.mode = i % 3 === 0 ? MODE.end : MODE.flee
    s.pk = i % 3 === 0 ? i % plan.count : -1
    const dx = s.px - s.x
    const dz = s.pz - s.z
    s.pd = Math.sqrt(dx * dx + dz * dz)
    if (i % 2 === 0) escape(s, blockers)
    else heldUp(s, blockers)
    slide(s, blockers)
  }
  resetLead(s)
  s.plan = null
  s.way = null
}
// ITS LEGS (only near you: drawn). The gait's phase goes round with the ground it covers and its turning;
// a set of legs swings while the other stands. Writes the pose (SPOSE): its legs, its body, its head turned to you, its lenses' glint.
export function spiderGait(s, out) {
  const C = S()
  const G = C.gait
  const c = Math.cos(s.yaw)
  const sn = Math.sin(s.yaw)
  if (s.feetOk === 0) placeFeet(s)
  const f = s.foot
  if (s.frozen === 0) {
    // its stride grows with its speed
    const stride = G.stride + G.strideGrow * s.v[0]
    let adv = (s.moved + s.turned * G.turnReach) / stride
    // standing still with a foot far from its rest: it steps back
    if (adv < 1e-4) {
      let worst = 0
      for (let i = 0; i < LEGS; i++) {
        const hx = s.x + RX[i] * c + RZ[i] * sn
        const hz = s.z - RX[i] * sn + RZ[i] * c
        const ddx = s.fx[i] - hx
        const ddz = s.fz[i] - hz
        const dd = ddx * ddx + ddz * ddz
        if (dd > worst) worst = dd
      }
      if (worst > G.settle * G.settle || (s.phase % 0.5) > 0.02) adv = s.dt * G.settleRate * 0.5
    }
    s.phase += adv
    if (s.phase > 1e4) s.phase -= 1e4
    const ph = s.phase % 1
    const half = ph < 0.5 ? 0 : 1
    if (half !== s.half) {
      s.half = half
      s.step = 1
      s.steps++
    }
    const u = (ph % 0.5) / 0.5 // (where the swinging set is in its swing)
    // ahead along where it goes: a quarter stride (Run 23: and half a frame's step more, so a fast stance stays centred on its rest)
    const lead = (stride * 0.25 + s.moved * 0.5) * (s.v[0] > 0.05 ? 1 : 0)
    // (Run 23) along the way it really went (sliding round something it goes sideways), else the way it faces
    const mvx = s.x - s.ox
    const mvz = s.z - s.oz
    const mvl = Math.sqrt(mvx * mvx + mvz * mvz)
    const vx = (mvl > 1e-4 && mvl < 2 ? mvx / mvl : Math.sin(s.yaw)) * lead
    const vz = (mvl > 1e-4 && mvl < 2 ? mvz / mvl : Math.cos(s.yaw)) * lead
    for (let i = 0; i < LEGS; i++) {
      const swinging = SET[i] === half ? 1 : 0
      if (swinging === 1 && s.swing[i] === 0) {
        s.sx[i] = s.fx[i]
        s.sz[i] = s.fz[i]
        s.sy[i] = s.fy[i]
      }
      // (Run 23) its swing just ended: it plants right on its spot (fast, a swing's last frame can fall short of it)
      const landing = swinging === 0 && s.swing[i] === 1 ? 1 : 0
      s.swing[i] = swinging
      if (swinging === 0 && landing === 0) continue
      const hx = s.x + RX[i] * c + RZ[i] * sn + vx
      const hz = s.z - RX[i] * sn + RZ[i] * c + vz
      const e = landing === 1 ? 1 : u * u * (3 - 2 * u)
      f.x = s.sx[i] + (hx - s.sx[i]) * e
      f.z = s.sz[i] + (hz - s.sz[i]) * e
      sandInto(f)
      s.fx[i] = f.x
      s.fz[i] = f.z
      s.fy[i] = f.y + (landing === 1 ? 0 : G.lift * Math.sin(Math.PI * u))
    }
    s.bob = G.bob * (0.5 - 0.5 * Math.cos(ph * TAU * 2))
  }
  // the body: its height over the sand; its lenses' glint (a little brighter while it watches you)
  const bodyY = C.bodyHeight + s.bob
  out[SPOSE.bodyY] = bodyY
  out[SPOSE.glow] = 1 + (C.spy.watchGlow - 1) * s.watchK
  out[BONE.root * 3] = 0
  out[BONE.root * 3 + 1] = 0
  out[BONE.root * 3 + 2] = 0
  out[BONE.body * 3] = 0.03 * Math.sin(s.phase * TAU * 2) - (0.05 * (s.v[0] < C.spy.fleeSpeed ? s.v[0] : C.spy.fleeSpeed)) / C.spy.fleeSpeed
  out[BONE.body * 3 + 1] = 0
  out[BONE.body * 3 + 2] = 0.025 * Math.sin(s.phase * TAU)
  out[BONE.head * 3] = 0
  out[BONE.head * 3 + 1] = s.headYaw // (its head and lenses tracking you)
  out[BONE.head * 3 + 2] = 0
  // each leg: its hip drum turns toward its foot, its upper and lower leg bend to reach it (the knee up)
  const L1 = C.femur
  const L2 = C.tibia
  for (let i = 0; i < LEGS; i++) {
    // the foot in the body's own space (the body at bodyY over the root on the sand)
    const wx = s.fx[i] - s.x
    const wz = s.fz[i] - s.z
    const bx = wx * c - wz * sn
    const bz = wx * sn + wz * c
    const by = s.fy[i] - s.y - bodyY
    const ddx = bx - HX[i]
    const ddz = bz - HZ[i]
    const yaw = Math.atan2(-ddz, ddx)
    const h = Math.sqrt(ddx * ddx + ddz * ddz) - C.coxa
    let D = Math.sqrt(h * h + by * by)
    if (D > L1 + L2 - 1e-3) D = L1 + L2 - 1e-3
    if (D < Math.abs(L1 - L2) + 1e-3) D = Math.abs(L1 - L2) + 1e-3
    const phi = Math.atan2(by, h)
    let ca = (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D)
    ca = ca > 1 ? 1 : ca < -1 ? -1 : ca
    let cb = (L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2)
    cb = cb > 1 ? 1 : cb < -1 ? -1 : cb
    const fem = phi + Math.acos(ca)
    const tib = -(Math.PI - Math.acos(cb))
    const k = BONE.coxa(i) * 3
    out[k] = 0
    out[k + 1] = yaw
    out[k + 2] = 0
    out[k + 3] = 0
    out[k + 4] = 0
    out[k + 5] = fem
    out[k + 6] = 0
    out[k + 7] = 0
    out[k + 8] = tib
  }
  // its eyes (its lenses' glow and its beam start here, in front of its head, which turns to you)
  const hy = s.yaw + s.headYaw
  const fr = C.lensGlow.front
  s.eyeX = s.x + Math.sin(s.yaw) * HEAD.z + Math.sin(hy) * fr
  s.eyeY = s.y + bodyY + HEAD.y
  s.eyeZ = s.z + Math.cos(s.yaw) * HEAD.z + Math.cos(hy) * fr
}

