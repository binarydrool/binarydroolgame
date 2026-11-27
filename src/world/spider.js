import config from '../game.config.js'
import { DISC, pointAt } from '../sectors/geometry.js'
import { sandInto } from './drifts.js'
import { buildGrid, createGrid, fieldTo, lineClear, steerOn } from './gridPath.js'

// (Run 22) THE SPIDER ROBOT, in plain JavaScript (no three.js: the Node
// tests walk it for a long while and run its frame 10,000 times for
// garbage). One enemy. It keeps to the walker's keep outs (the column,
// every machine, every shut wall of light, every installation, the disc's
// wall) and never enters the Gate's area (spider.gateKeep): the Gate is a
// safe spot. (Run 23) Its speed is the same at every jester count
// (spider.huntSpeed, roamSpeed); ITS SENSORS get worse with each little
// jester you collect (spider.detect, 0 to 7):
//  0      it always knows where you are (no line of sight needed) and walks
//         straight at you, round the keep outs (gridPath.js: a grid path
//         round long walls of light)
//  1..6   it finds you only within its range, with a clear line past the
//         machines, looking again each rescan; it heads for its guess of
//         your spot (off by its error), and searches round there if it
//         finds nobody (spider.searchSeconds), then roams
//  7      TAME: it roams aimlessly, its lenses a calm white, its laser
//         scanning the sand; it ignores you. You can climb on and ride it
//         (s.ridden: s.inF, inB, inL, inR, inFast and s.pyaw steer it)
// THE LASER LOCK (it replaces Run 22's touch catch): it has you within
// lock.range with a clear line: it stops about lock.stand away and aims;
// its dot climbs onto you (wobbling by detect.wobble). Only while the dot
// is on you (lock.on) the lock builds (s.lk[0], seconds); off you, out of
// range, behind a machine or in the Gate's area it drains (lock.drainSeconds
// for a full lock). A full lock (lock.seconds) sets s.caught for the frame
// (Spider.jsx: a life lost) and it backs off far away, out of your view.
// It freezes in place (laser and all) only while the big map or the Codex
// is open (s.frozen: a pause; Run 23: no more in close views or hint
// cards), and is hidden in the final shot.
// THE GAIT: 8 legs in two alternating sets of four (left 1, right 2, left
// 3, right 4; and the others): a set swings while the other stands, each
// standing foot planted on the sand where it landed; a phase goes round
// with the ground it covers (and its turning); standing still, a foot far
// from its rest steps back. Each leg: a hip drum turning about the up axis
// toward its foot, then its upper and lower leg bending to reach it (two
// bone IK, the knee up). The body bobs a little with each step.
// Every number a frame changes lives in its own fields (none handed to a
// call or returned: V8 would box them).

const S = () => config.spider
const TAU = Math.PI * 2
const DEG = Math.PI / 180
export const LEGS = 8
// the bones: 0 root (on the sand, under its middle), 1 body, 2 head, then each leg's hip drum, upper leg and lower leg (3 + leg × 3 + 0, 1, 2)
export const SPIDER_BONES = 3 + LEGS * 3
export const BONE = { root: 0, body: 1, head: 2, coxa: (i) => 3 + i * 3, femur: (i) => 4 + i * 3, tibia: (i) => 5 + i * 3 }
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

// the pose array: 3 angles a bone (x, y, z), then the body's height, its pitch, its roll, the laser's yaw offset, the lenses' glow (0..1)
export const SPOSE = { bodyY: SPIDER_BONES * 3, glow: SPIDER_BONES * 3 + 1, length: SPIDER_BONES * 3 + 2 }

export function createSpider() {
  const s = { x: 0.5, z: 0.5, y: 0.5, yaw: 0.5, wantYaw: 0.5, dyaw: 0.5, v: null, mode: 0, tx: 0.5, tz: 0.5, px: 0.5, pz: 0.5, py: 0.5, pyaw: 0.5, dt: 0.5, now: 0.5, seed: 0.5, rnd: 0.5, pd: 0.5, sight: 0.5, wob: 0.5, look: 0.5, scan: 0.5, seen: 0, known: 0, gx: 0.5, gz: 0.5, clear: 0, blind: 0.5, searchT: 0.5, stuck: 0.5, lastD: 0.5, calm: 0.5, caught: 0, catches: 0, frozen: 0, dwarfs: 0, tame: 0, ridden: 0, inF: 0, inB: 0, inL: 0, inR: 0, inFast: 0, on: 1, shown: 0, ox: 0.5, oz: 0.5, pad: 0.5, phase: 0.5, moved: 0.5, turned: 0.5, step: 0, steps: 0, bob: 0.5, near: 0, feetOk: 0, pops: 0, hunts: 0, aims: 0, lk: null, onYou: 0, pathT: 0.5, paths: 0, laser: 0.5, laserX: 0.5, laserY: 0.5, laserZ: 0.5, dotX: 0.5, dotY: 0.5, dotZ: 0.5, eyeX: 0.5, eyeY: 0.5, eyeZ: 0.5, gk: 0.5, foot: null, fx: null, fz: null, fy: null, lx: null, lz: null, ly: null, swing: null, half: 0, grid: null }
  // (only constants in the literal, so its number fields stay unboxed doubles: a computed value in it, like a typed array, makes V8 keep every field tagged, and every store then makes a new heap number)
  s.foot = { x: 0.5, z: 0.5, y: 0.5 }
  s.fx = new Float64Array(LEGS)
  s.fz = new Float64Array(LEGS)
  s.fy = new Float64Array(LEGS)
  s.lx = new Float64Array(LEGS)
  s.lz = new Float64Array(LEGS)
  s.ly = new Float64Array(LEGS)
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
  s.py = 0
  s.pyaw = 0
  s.dt = 0
  s.now = 0
  s.seed = 0.43
  s.rnd = 0
  s.pd = 1e3
  s.sight = C.detect.range[0]
  s.wob = 0
  s.look = 0
  s.scan = 0
  s.gx = s.x
  s.gz = s.z
  s.blind = 0
  s.searchT = 0
  s.stuck = 0
  s.lastD = 1e9
  s.calm = 0
  s.ox = s.x
  s.oz = s.z
  s.pad = C.radius
  s.phase = 0
  s.moved = 0
  s.turned = 0
  s.bob = 0
  s.lk = new Float64Array(1) // (Run 23: its lock's seconds, a typed array slot: as its speed, a plain field made a heap number on every write)
  s.pathT = 0
  s.laser = 0
  s.dotX = s.x
  s.dotY = 0
  s.dotZ = s.z
  s.gk = C.gateKeep + C.radius
  // (Run 23) its way round the keep outs: a grid over the disc, the Gate's whole area kept out
  s.grid = createGrid(C.path.cell, C.gateKeep, C.radius + 0.4)
  s.grid.ahead = C.path.ahead
  return s
}
// a little seeded wobble (never Math.random: the tests replay it), into s.rnd
function wob(s, k) {
  s.seed = (s.seed * 9301 + 49297 + k) % 233280
  s.rnd = s.seed / 233280
}
// out of the column and the Gate's area, every machine's circle, every shut wall's wedge, the disc's wall (its own copy: one shape a function)
function spiderKeep(s, blockers) {
  const pad = s.pad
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
        const x = s.x
        const z = s.z
        const dx = x - b.x
        const dz = z - b.z
        const R = b.r + pad
        if (dx * dx + dz * dz > R * R) continue
        const lo = b.lo - pad
        const p0 = x * b.c0 + z * b.s0 - lo
        if (p0 <= 0) continue
        const p1 = -(x * b.c1 + z * b.s1) - lo
        if (p1 <= 0) continue
        const rr = Math.sqrt(x * x + z * z)
        const pi = rr - (b.rIn - pad)
        if (pi <= 0) continue
        const po = b.rOut + pad - rr
        if (po <= 0) continue
        if (p0 <= p1 && p0 <= pi && p0 <= po) {
          s.x = x - b.c0 * (p0 + 1e-4)
          s.z = z - b.s0 * (p0 + 1e-4)
        } else if (p1 <= pi && p1 <= po) {
          s.x = x + b.c1 * (p1 + 1e-4)
          s.z = z + b.s1 * (p1 + 1e-4)
        } else {
          const k = rr > 1e-6 ? 1 / rr : 0
          const m = pi <= po ? -(pi + 1e-4) : po + 1e-4
          s.x = x + x * k * m
          s.z = z + z * k * m
        }
        moved = 1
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
    const wall = DISC.edge - config.world.wallInset - pad
    r = Math.sqrt(s.x * s.x + s.z * s.z)
    if (r > wall) {
      s.x *= wall / r
      s.z *= wall / r
    }
    if (moved === 0) return
  }
}
// is (s.tx, s.tz) a free spot for it? (rare: picking a spot)
function spotFree(s, blockers) {
  const x = s.tx
  const z = s.tz
  const r = Math.sqrt(x * x + z * z)
  if (r < s.gk + 2 || r > DISC.edge - config.world.wallInset - s.pad - 2) return false
  for (let i = 0; i < blockers.length; i++) {
    const b = blockers[i]
    if (b.wedge === 1) {
      const pad = s.pad + 1
      const dx = x - b.x
      const dz = z - b.z
      if (dx * dx + dz * dz > (b.r + pad) * (b.r + pad)) continue
      if (x * b.c0 + z * b.s0 <= b.lo - pad || -(x * b.c1 + z * b.s1) <= b.lo - pad) continue
      if (r <= b.rIn - pad || r >= b.rOut + pad) continue
      return false
    }
    const R = b.r + s.pad + 0.5
    const dx = x - b.x
    const dz = z - b.z
    if (dx * dx + dz * dz < R * R) return false
  }
  return true
}
// (Run 23) a clear line from it to you past the machines' circles? (the walls of light never hide you) → 1 or 0
function lineToYou(s, blockers) {
  const ax = s.x
  const az = s.z
  const vx = s.px - ax
  const vz = s.pz - az
  const L2 = vx * vx + vz * vz || 1
  for (let i = 0; i < blockers.length; i++) {
    const b = blockers[i]
    if (b.wedge === 1 || b.soft === 1 || b.r < 0.25) continue
    let t = ((b.x - ax) * vx + (b.z - az) * vz) / L2
    if (t <= 0 || t >= 1) continue
    const qx = ax + vx * t - b.x
    const qz = az + vz * t - b.z
    if (qx * qx + qz * qz < b.r * b.r) return 0
  }
  return 1
}
// (Run 23) a spot to search: near its guess of you (none free: roaming)
function pickSearch(s, blockers) {
  const C = S()
  for (let k = 0; k < 10; k++) {
    wob(s, 71 + k)
    const a = s.rnd * TAU
    wob(s, 73)
    const d = C.searchRadius * (0.3 + 0.7 * s.rnd)
    s.tx = s.gx + Math.sin(a) * d
    s.tz = s.gz + Math.cos(a) * d
    if (spotFree(s, blockers)) {
      s.stuck = 0
      s.lastD = 1e9
      return
    }
  }
  pickRoam(s, blockers)
}
// a new roaming spot: some way off, free, out of the Gate's area (none: it keeps its old one)
function pickRoam(s, blockers) {
  const C = S()
  for (let k = 0; k < 12; k++) {
    wob(s, 17 + k)
    const a = s.rnd * TAU
    wob(s, 23)
    const d = C.roam[0] + (C.roam[1] - C.roam[0]) * s.rnd
    s.tx = s.x + Math.sin(a) * d
    s.tz = s.z + Math.cos(a) * d
    if (spotFree(s, blockers)) {
      s.stuck = 0
      s.lastD = 1e9
      return
    }
  }
  s.tx = s.x
  s.tz = s.z
}
// it backs off: it comes back far from you (backOff), out of your view (behind you), on a free spot
export function spiderAway(s, blockers) {
  const C = S()
  for (let k = 0; k < 40; k++) {
    wob(s, 31 + k)
    const sg = s.rnd < 0.5 ? 1 : -1
    wob(s, 37)
    const a = s.pyaw + sg * (100 + 80 * s.rnd) * DEG // (out of your view)
    wob(s, 41)
    const d = C.backOff[0] + (C.backOff[1] - C.backOff[0]) * s.rnd
    s.tx = s.px - Math.sin(a) * d
    s.tz = s.pz - Math.cos(a) * d
    if (!spotFree(s, blockers)) continue
    s.x = s.tx
    s.z = s.tz
    s.ox = s.x
    s.oz = s.z
    s.feetOk = 0
    s.mode = 0
    s.known = 0
    s.lk[0] = 0
    s.calm = C.calmSeconds
    s.pops++
    pickRoam(s, blockers)
    return
  }
  // (none behind you: the far side of the disc)
  const r = Math.sqrt(s.px * s.px + s.pz * s.pz) || 1
  s.x = (-s.px / r) * 160
  s.z = (-s.pz / r) * 160
  s.ox = s.x
  s.oz = s.z
  s.feetOk = 0
  spiderKeep(s, blockers)
  s.mode = 0
  s.known = 0
  s.lk[0] = 0
  s.calm = C.calmSeconds
  s.pops++
}
// (Run 23) the dev panel's "spider to me": it comes in spider.toMe from you, out of your view (behind you), on a free spot, hunting
export function spiderToYou(s, blockers) {
  const C = S()
  for (let k = 0; k < 40; k++) {
    wob(s, 83 + k)
    const a = s.pyaw + (s.rnd < 0.5 ? 1 : -1) * (120 + 50 * s.rnd) * DEG
    s.tx = s.px - Math.sin(a) * C.toMe
    s.tz = s.pz - Math.cos(a) * C.toMe
    if (!spotFree(s, blockers)) continue
    s.x = s.tx
    s.z = s.tz
    s.ox = s.x
    s.oz = s.z
    s.feetOk = 0
    s.calm = 0
    s.lk[0] = 0
    s.known = 1
    s.gx = s.px
    s.gz = s.pz
    s.scan = 0
    if (s.tame === 0) {
      s.mode = 1
      s.hunts++
    }
    s.pops++
    return
  }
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
    s.lx[i] = f.x
    s.lz[i] = f.z
    s.ly[i] = f.y
    s.swing[i] = 0
  }
  s.feetOk = 1
}

// (Run 23) steer for (s.tx, s.tz): straight if the line is clear, else down its grid path (worked out again at most path.every) → (s.ex, s.ez) through the grid's wx, wz
function steerFor(s, blockers) {
  const g = s.grid
  buildGrid(g, blockers) // (only when the keep outs changed: a quick signature check)
  g.qx = s.x
  g.qz = s.z
  g.wx = s.tx
  g.wz = s.tz
  lineClear(g)
  if (g.clear === 1) return
  if (s.pathT <= 0 || g.goal < 0) {
    s.pathT = S().path.every
    g.gx = s.tx
    g.gz = s.tz
    fieldTo(g)
    s.paths++
  }
  g.qx = s.x
  g.qz = s.z
  steerOn(g)
  if (g.ok === 0) {
    g.wx = s.tx
    g.wz = s.tz
  }
}

// ONE FRAME: set s.px, s.pz, s.py (your feet over the sand), s.pyaw (you), s.dt, s.now, s.dwarfs (collected: 0..7),
// s.frozen (1: the big map or the Codex is open), s.on (the dev switch), s.ridden (1: you ride it, tame) with
// s.inF, inB, inL, inR, inFast (your keys: 1 or 0); then stepSpider(s, blockers)
export function stepSpider(s, blockers) {
  const C = S()
  const K = C.lock
  s.caught = 0
  s.step = 0
  const dw = s.dwarfs > 7 ? 7 : s.dwarfs < 0 ? 0 : s.dwarfs
  s.sight = C.detect.range[dw]
  s.wob = C.detect.wobble[dw]
  s.tame = dw === 7 ? 1 : 0
  if (s.tame === 0) s.ridden = 0
  let dx = s.px - s.x
  let dz = s.pz - s.z
  s.pd = Math.sqrt(dx * dx + dz * dz)
  if (s.on === 0) {
    s.shown = 0
    s.lk[0] = 0
    return
  }
  s.shown = 1
  if (s.frozen === 1) return // (a pause: in place, laser and all)
  const dt = s.dt
  if (s.calm > 0) s.calm -= dt
  if (s.pathT > 0) s.pathT -= dt
  const inGate = s.px * s.px + s.pz * s.pz < C.gateKeep * C.gateKeep ? 1 : 0
  // ridden: column and machines only (it may enter the Gate's area); else the Gate's whole area
  s.gk = s.ridden === 1 ? config.world.gate.radius + config.player.gateClearance + C.radius : C.gateKeep + C.radius
  // its line to you past the machines (now and then)
  s.look -= dt
  if (s.look <= 0) {
    s.look = C.sightCheck
    s.clear = s.tame === 0 ? lineToYou(s, blockers) : 0
  }
  // ── WHERE IT THINKS YOU ARE (its sensors by the jesters collected)
  if (s.tame === 1) {
    s.known = 0
    s.mode = s.ridden === 1 ? 5 : 4
  } else if (dw === 0) {
    // it always knows (no line of sight needed)
    s.known = s.calm <= 0 ? 1 : 0
    s.gx = s.px
    s.gz = s.pz
  } else {
    s.scan -= dt
    if (s.scan <= 0) {
      s.scan = C.detect.rescan[dw]
      if (s.calm <= 0 && inGate === 0 && s.pd < s.sight && s.clear === 1) {
        // found: its guess of your spot, off by its error (a new seeded guess each rescan)
        wob(s, 89)
        const a = s.rnd * TAU
        wob(s, 97)
        const e = C.detect.error[dw] * (0.5 + 0.5 * s.rnd)
        s.gx = s.px + Math.sin(a) * e
        s.gz = s.pz + Math.cos(a) * e
        s.known = 1
        s.seen = 1
      } else s.seen = 0
    }
    if (s.calm > 0) s.known = 0
  }
  // ── WHAT IT DOES
  if (s.tame === 0) {
    const canAim = s.known === 1 && inGate === 0 && s.calm <= 0 && s.clear === 1 && s.pd < K.range && (dw === 0 || s.seen === 1 || s.mode === 3)
    if (s.mode === 3) {
      // aiming: it keeps you (out of range, behind a machine a while, in the Gate's area, calm: back to hunting)
      s.blind = s.clear === 1 ? 0 : s.blind + dt
      if (inGate === 1 || s.calm > 0 || s.pd > K.range * 1.15 || s.blind > 0.75) {
        s.mode = s.known === 1 ? 1 : 0
        if (s.mode === 0) pickRoam(s, blockers)
      } else {
        s.gx = s.px
        s.gz = s.pz
      }
    } else if (canAim) {
      s.mode = 3
      s.aims++
      s.blind = 0
      // its dot starts from where it scans the sand ahead
      s.dotX = s.x + Math.sin(s.yaw) * C.laser.ahead
      s.dotZ = s.z + Math.cos(s.yaw) * C.laser.ahead
    } else if (s.known === 1 && s.mode !== 1) {
      s.mode = 1
      s.hunts++
    } else if (s.known === 0 && s.mode === 1) {
      s.mode = 0
      pickRoam(s, blockers)
    }
    if (s.mode === 1) {
      // hunting: for its guess (dw 0: you), never into the Gate's area (it waits at its edge)
      s.tx = s.gx
      s.tz = s.gz
      const r = Math.sqrt(s.tx * s.tx + s.tz * s.tz)
      if (r < s.gk) {
        const k = (s.gk + 0.5) / (r || 1e-6)
        s.tx *= k
        s.tz *= k
      }
      const ex = s.tx - s.x
      const ez = s.tz - s.z
      if (dw > 0 && ex * ex + ez * ez < 4) {
        // at its guess and nobody there: it searches round it
        s.known = 0
        s.mode = 2
        s.searchT = C.searchSeconds
        pickSearch(s, blockers)
      }
    } else if (s.mode === 2) {
      s.searchT -= dt
      if (s.searchT <= 0) {
        s.mode = 0
        pickRoam(s, blockers)
      }
    } else if (s.mode === 3) {
      // it stops about lock.stand from you, facing you
      s.tx = s.px
      s.tz = s.pz
    }
  }
  // ── HOW IT MOVES
  let goal = 0
  let turnRate = C.turnRate
  if (s.mode === 5) {
    // ridden: it turns and walks the way you look (W A S D), fast; Shift faster
    const R = C.ride
    const f = s.inF - s.inB
    const sd = s.inR - s.inL
    const sy = Math.sin(s.pyaw)
    const cy = Math.cos(s.pyaw)
    const wx = -sy * f + cy * sd
    const wz = -cy * f - sy * sd
    const L = Math.sqrt(wx * wx + wz * wz)
    if (L > 0.01) {
      s.wantYaw = Math.atan2(wx, wz)
      goal = s.inFast === 1 ? R.fast : R.speed
    } else s.wantYaw = s.yaw
    turnRate = s.v[0] > 0.5 && R.grip / s.v[0] < R.turnRate ? R.grip / s.v[0] : R.turnRate
    s.v[0] += (goal - s.v[0]) * (1 - Math.exp(-R.accel * dt))
  } else {
    if ((s.mode === 0 || s.mode === 4 || s.mode === 2) && (s.tx - s.x) * (s.tx - s.x) + (s.tz - s.z) * (s.tz - s.z) < 2.25) {
      if (s.mode === 2) pickSearch(s, blockers)
      else pickRoam(s, blockers)
    }
    steerFor(s, blockers)
    const g = s.grid
    const ex = g.wx - s.x
    const ez = g.wz - s.z
    const d = Math.sqrt(ex * ex + ez * ez)
    const fx = s.tx - s.x
    const fz = s.tz - s.z
    const left = Math.sqrt(fx * fx + fz * fz) // (to its spot itself)
    goal = s.mode === 1 ? C.huntSpeed : s.mode === 3 ? (s.pd > K.stand + 0.4 ? C.huntSpeed : 0) : C.roamSpeed
    if (left < 0.3) goal = 0
    s.v[0] += (goal - s.v[0]) * (1 - Math.exp(-C.accel * dt))
    if (s.mode === 3 && s.pd <= K.stand + 0.4) s.wantYaw = Math.atan2(dx, dz)
    else if (d > 0.05) s.wantYaw = Math.atan2(ex, ez)
    else s.wantYaw = s.yaw
  }
  let a = s.wantYaw - s.yaw
  a -= Math.round(a / TAU) * TAU
  s.dyaw = a
  const k = turnRate * dt
  const applied = a > k ? k : a < -k ? -k : a
  s.yaw += applied
  s.turned = applied < 0 ? -applied : applied
  const cs = Math.cos(s.dyaw)
  const step = s.v[0] * dt * (cs > 0.2 ? cs : 0.2)
  s.ox = s.x
  s.oz = s.z
  s.x += Math.sin(s.yaw) * step
  s.z += Math.cos(s.yaw) * step
  spiderKeep(s, blockers)
  const mx = s.x - s.ox
  const mz = s.z - s.oz
  s.moved = Math.sqrt(mx * mx + mz * mz)
  // held up (sliding round something)? its way again at once (roaming or searching: another spot)
  s.stuck = s.moved < step * 0.3 && step > 0.001 && s.mode !== 5 ? s.stuck + dt : 0
  if (s.stuck > C.stuckSeconds) {
    s.stuck = 0
    s.pathT = 0
    s.grid.goal = -1
    if (s.mode === 0 || s.mode === 4) pickRoam(s, blockers)
    else if (s.mode === 2) pickSearch(s, blockers)
  }
  s.foot.x = s.x
  s.foot.z = s.z
  sandInto(s.foot)
  s.y = s.foot.y
  dx = s.px - s.x
  dz = s.pz - s.z
  s.pd = Math.sqrt(dx * dx + dz * dz)
  // ── ITS LASER'S DOT: scanning the sand ahead, or (aiming) climbing onto you, wobbling
  const f = s.foot
  if (s.mode === 3) {
    const w = s.wob * s.pd * (Math.sin(s.now * 1.7) + 0.6 * Math.sin(s.now * 3.1 + 1.3)) * 0.625
    const ux = s.pd > 1e-3 ? dx / s.pd : 0
    const uz = s.pd > 1e-3 ? dz / s.pd : 1
    const ax = s.px - uz * w
    const az = s.pz + ux * w
    const qx = ax - s.dotX
    const qz = az - s.dotZ
    const q = Math.sqrt(qx * qx + qz * qz)
    const mv = K.climb * dt
    if (q > mv) {
      s.dotX += (qx / q) * mv
      s.dotZ += (qz / q) * mv
    } else {
      s.dotX = ax
      s.dotZ = az
    }
    f.x = s.dotX
    f.z = s.dotZ
    sandInto(f)
    const ox = s.dotX - s.px
    const oz = s.dotZ - s.pz
    const off = Math.sqrt(ox * ox + oz * oz)
    const up = off < 1.2 ? 1 - off / 1.2 : 0
    s.dotY = f.y + 0.02 + (s.py - f.y + K.chest) * up * up * (3 - 2 * up)
    s.onYou = off < K.on && s.clear === 1 && inGate === 0 && s.calm <= 0 ? 1 : 0
  } else {
    s.laser = Math.sin((s.now / C.laser.sweepSeconds) * TAU) * C.laser.sweep
    const la = s.yaw + s.laser
    f.x = s.x + Math.sin(la) * C.laser.ahead
    f.z = s.z + Math.cos(la) * C.laser.ahead
    sandInto(f)
    s.dotX = f.x
    s.dotZ = f.z
    s.dotY = f.y + 0.02
    s.onYou = 0
  }
  // ── THE LOCK: it builds only while the dot is on you; else it drains. Full: a life lost, and it backs off far away
  if (s.onYou === 1) s.lk[0] += dt
  else if (s.lk[0] > 0) s.lk[0] -= dt * (K.seconds / K.drainSeconds)
  if (s.lk[0] < 0) s.lk[0] = 0
  if (s.lk[0] >= K.seconds) {
    s.lk[0] = 0
    s.caught = 1
    s.catches++
    spiderAway(s, blockers)
  }
}

// ITS LEGS AND ITS LASER (only near you: s.near 1). The gait's phase goes round with the ground it covers and its turning;
// a set of legs swings while the other stands. Writes the pose (SPOSE) and the laser's ends.
export function spiderGait(s, out) {
  const C = S()
  const G = C.gait
  const c = Math.cos(s.yaw)
  const sn = Math.sin(s.yaw)
  if (s.feetOk === 0) placeFeet(s)
  const f = s.foot
  if (s.frozen === 0) {
    // (Run 23) its stride grows with its speed up to strideMax (a planted foot stays in its leg's reach), the stride rate up to rateMax; faster still, the stride grows past it
    let stride = G.stride + G.strideGrow * s.v[0]
    if (stride > G.strideMax) stride = G.strideMax
    if (s.v[0] > stride * G.rateMax) stride = s.v[0] / G.rateMax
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
        s.lx[i] = s.fx[i]
        s.lz[i] = s.fz[i]
        s.ly[i] = s.fy[i]
      }
      // (Run 23) its swing just ended: it plants right on its spot (fast, a swing's last frame can fall short of it)
      const landing = swinging === 0 && s.swing[i] === 1 ? 1 : 0
      s.swing[i] = swinging
      if (swinging === 0 && landing === 0) continue
      const hx = s.x + RX[i] * c + RZ[i] * sn + vx
      const hz = s.z - RX[i] * sn + RZ[i] * c + vz
      const e = landing === 1 ? 1 : u * u * (3 - 2 * u)
      f.x = s.lx[i] + (hx - s.lx[i]) * e
      f.z = s.lz[i] + (hz - s.lz[i]) * e
      sandInto(f)
      s.fx[i] = f.x
      s.fz[i] = f.z
      s.fy[i] = f.y + (landing === 1 ? 0 : G.lift * Math.sin(Math.PI * u))
    }
    s.bob = G.bob * (0.5 - 0.5 * Math.cos(ph * TAU * 2))
  }
  // the body: its height over the sand (Run 23: never powered down: tame at 7, its lenses calm: Spider.jsx)
  const fold = 0
  const bodyY = C.bodyHeight + s.bob
  out[SPOSE.bodyY] = bodyY
  out[SPOSE.glow] = 1
  out[BONE.root * 3] = 0
  out[BONE.root * 3 + 1] = 0
  out[BONE.root * 3 + 2] = 0
  out[BONE.body * 3] = 0.03 * Math.sin(s.phase * TAU * 2) * (1 - fold) - (0.05 * (s.v[0] < C.huntSpeed ? s.v[0] : C.huntSpeed)) / C.huntSpeed
  out[BONE.body * 3 + 1] = 0
  out[BONE.body * 3 + 2] = 0.025 * Math.sin(s.phase * TAU) * (1 - fold)
  out[BONE.head * 3] = 0
  out[BONE.head * 3 + 1] = 0.25 * Math.sin(s.now * 0.7) * (s.mode === 1 || s.mode === 3 ? 0.2 : 1) * (1 - fold)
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
    out[k + 5] = fem * (1 - fold) + 1.35 * fold
    out[k + 6] = 0
    out[k + 7] = 0
    out[k + 8] = tib * (1 - fold) - 2.7 * fold
  }
  // the laser: from the emitter on its top to its dot (stepSpider: scanning the sand ahead, or on you)
  s.laserX = s.x + Math.sin(s.yaw) * 0.12
  s.laserZ = s.z + Math.cos(s.yaw) * 0.12
  s.laserY = s.y + bodyY + 0.2
  // its eyes (the whir's place)
  s.eyeX = s.x
  s.eyeY = s.y + bodyY
  s.eyeZ = s.z
}

// (Run 22) THE WARM UP: its rare branches (a new roaming spot, seeing you, a detour, backing off) once at load, under the black.
// (Run 23) and its new ones: every sensor table row, hunting, searching, aiming and its lock to a life lost, its grid
// path, "spider to me", tame and ridden at both speeds, the pause
let warmed = false
export function warmSpider(blockers) {
  if (warmed) return
  warmed = true
  const s = createSpider()
  const out = new Float32Array(SPOSE.length)
  for (let i = 0; i < 3600; i++) {
    const t = i / 30
    const ph = Math.floor(i / 300)
    s.dt = 1 / 30
    s.now = t
    const far = ph % 3 === 0 ? 11 : ph % 3 === 1 ? 45 : 95
    s.px = s.x + Math.sin(t * 0.3) * far
    s.pz = s.z + Math.cos(t * 0.3) * far
    s.py = 0
    s.pyaw = t
    s.dwarfs = ph < 9 ? ph % 7 : 7
    s.ridden = ph >= 10 ? 1 : 0
    s.inF = i % 90 < 60 ? 1 : 0
    s.inL = i % 120 < 30 ? 1 : 0
    s.inR = 0
    s.inB = 0
    s.inFast = i % 200 < 100 ? 1 : 0
    s.frozen = i % 400 > 385 ? 1 : 0
    if (i % 700 === 350) spiderToYou(s, blockers)
    stepSpider(s, blockers)
    spiderGait(s, out)
  }
  s.ridden = 0
  s.dwarfs = 0
}
