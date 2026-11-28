import config from '../game.config.js'
import { makeSectors } from '../sectors/sectors.js'
import { SPINE_IDS } from '../beam/spine.js'
import { pulleyLayout } from './layout.js'
import { WORD } from './processor.js'
import { groundAt } from '../world/ground.js'
import { frameToward } from './act2Layout.js'

// THE GATE FINALE (Run 15), in plain JavaScript (no three.js): the Node
// tests run it, the 3D side shows it (world/Finale.jsx, CradleScene in
// world/FinaleScene.jsx).
//
// THE GEM CRADLE AND THE CROWN MIRROR (at the Pulley, A). The held loop must
// never break, so A's mirror cube stays at notch 6 for good. The 7 gems
// lift a SECOND mirror instead: the crown mirror (a thin mirror plate in a
// brass bezel) on its own chain, resting low behind the frame. A gem
// cradle (7 sockets in a brass ring on a carved stone pedestal beside the
// Pulley) shows once sector 33 is new: each click sets one gem (the gem
// count drops by one, the socket glows with the gem's light). Fewer than
// 7: the crown rides partway, one notch a gem, and waits; the 7th takes it
// up its rails to the top and over the top beam, where it tips up to face
// the cube at the top of the dome. Gems set stay set (saved).
//
// THE FINALE BEAM. Once the processor is solved, each run sends L, O, V, E
// as a beam of light (1 beat a bit, lit = 1, then a few dark beats) from
// the column toward the Pulley at finale.beamY, over everything: until the
// crown mirror is up it burns a red spot on the Pulley's top beam; with it
// up it bounces up into the cube. When the cube has taken the whole word
// once: a deep chord, the cube stops spinning and its faces open like
// petals, a glass jar sinks through the water and lands on the sand at the
// landing spot's side of the Gate. Its note reads "you won ♥". Then THE
// FINAL SHOT: the camera rises from your eyes to the top of the dome and
// looks straight down (the floor reads LOVE), holds, and glides back.

const lerp = (a, b, t) => a + (b - a) * t
const smooth = (t) => {
  const x = Math.min(1, Math.max(0, t))
  return x * x * (3 - 2 * x)
}
export const GEMS = 7

// ── THE CRADLE ──────────────────────────────────────────────────────────
// { set (gems set, 0..7) }. A click sets the next gem if you have one:
// events 'set' (and 'full' with the 7th), or 'empty' (no gem to set).
export const createCradle = (set = 0) => ({ set: Math.max(0, Math.min(GEMS, set | 0)) })
export function setGem(state, gems) {
  if (state.set >= GEMS) return { state, events: [] }
  if (gems <= 0) return { state, events: ['empty'] }
  const set = state.set + 1
  return { state: { set }, events: set === GEMS ? ['set', 'full'] : ['set'] }
}

// ── THE CROWN MIRROR'S PATH (the Pulley's local frame: y up from the sand,
// z toward the Gate) ────────────────────────────────────────────────────
// c (0..1, how far along): the first 6/7 is its rails behind the frame,
// straight up, a notch a gem; the last 1/7 is the arc over the top beam to
// the front, tipping up. out: { y, z, tilt } (tilt: radians the plate leans
// back, its face turned up: 0 upright facing the Gate).
const ARC = (GEMS - 1) / GEMS
export const notchOf = (set) => set / GEMS
// Where the beam meets the crown (local, world) and which way the cube is
// from there, so it faces halfway between the beam coming in and the cube.
let geo = null
export function finaleGeometry() {
  if (geo) return geo
  const center = makeSectors().find((s) => s.id === SPINE_IDS.A).center
  const lay = pulleyLayout(center)
  const F = config.finale
  const W = config.crown
  const U = config.pulley
  const world = (lx, ly, lz) => {
    const w = lay.toWorld(lx, lz)
    return { x: w.x, y: lay.center.y + ly, z: w.z }
  }
  const cube = { x: 0, y: F.cube.y, z: 0 }
  const crown = world(0, F.beamY, W.frontZ)
  const face = 0.08 + 0.012 // the top beam's brass face (act1Parts.js: the girder's face plate)
  const spot = world(0, F.beamY, face)
  // the beam leaves the column's surface on the side facing the Pulley
  const R = config.world.gate.radius
  const l = Math.hypot(crown.x, crown.z) || 1
  const from = { x: (crown.x / l) * R, y: F.beamY, z: (crown.z / l) * R }
  const bottom = { x: cube.x, y: cube.y - F.cube.size / 2, z: cube.z }
  // the crown's tilt: its normal halfway between back along the beam (local +z) and up toward the cube
  const dl = Math.hypot(bottom.x - crown.x, bottom.z - crown.z)
  const dy = bottom.y - crown.y
  const n = Math.hypot(dl, dy)
  const oy = dy / n
  const oz = dl / n // (local +z points at the Gate: the cube is over it)
  const tilt = Math.atan2(oy, oz + 1)
  geo = { lay, world, crown, spot, from, cube, bottom, tilt, topBeam: U.height }
  return geo
}
export function crownAt(c, out) {
  out.c = c
  return crownPose(out)
}
// (the same, reading c from out.c: a frame hands no number over, so V8 never boxes it)
export function crownPose(out) {
  const W = config.crown
  const F = config.finale
  const t = Math.min(1, Math.max(0, out.c))
  if (t <= ARC) {
    out.y = lerp(W.restY, W.topY, t / ARC)
    out.z = W.backZ
    out.tilt = 0
    return out
  }
  const u = (t - ARC) / (1 - ARC)
  // a curve over the top beam through apexY (a quadratic: its middle control point set so it peaks there)
  const y1 = 2 * W.apexY - 0.5 * (W.topY + F.beamY)
  const z1 = (W.backZ + W.frontZ) / 2
  const a = (1 - u) * (1 - u)
  const b = 2 * u * (1 - u)
  const d = u * u
  out.y = a * W.topY + b * y1 + d * F.beamY
  out.z = a * W.backZ + b * z1 + d * W.frontZ
  if (TILT.v > 9) TILT.v = finaleGeometry().tilt // (kept: once)
  out.tilt = u * u * (3 - 2 * u) * TILT.v
  return out
}
const TILT = { v: 10.5 }
// The crown's path in the world, sampled (the tests): [{ x, y, z, c }].
export function crownPath(n = 140) {
  const g = finaleGeometry()
  const p = { c: 0, y: 0, z: 0, tilt: 0 }
  const out = []
  for (let i = 0; i <= n; i++) {
    crownAt(i / n, p)
    out.push({ ...g.world(0, p.y, p.z), c: i / n, tilt: p.tilt })
  }
  return out
}
// The path's length (meters), so it rides at crown.speed.
let pathLen = 0
export function crownLength() {
  if (pathLen) return pathLen
  const p = crownPath(400)
  for (let i = 1; i < p.length; i++) pathLen += Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y, p[i].z - p[i - 1].z)
  return pathLen
}

// ── THE WORD AS LIGHT ───────────────────────────────────────────────────
// The bit the beam carries on Gate beat `beat`: 1 or 0 (L, O, V, E, high
// bit first, a beat a bit), or −1 in the dark beats after the word.
export const WORD_BEATS = WORD.length * 8
export const cycleBeats = () => WORD_BEATS + config.finale.gapBeats
export function streamBit(beat) {
  const n = cycleBeats()
  const i = ((beat % n) + n) % n
  if (i >= WORD_BEATS) return -1
  return (WORD[i >> 3] >> (7 - (i & 7))) & 1
}

// ── THE FINALE MACHINE (no garbage: every number in its own fields) ─────
// Set f.now (the Gate's clock, seconds), f.dt, f.crownGoal (gems set / 7),
// f.ran (the processor solved), then stepFinale(f). Returns TAKEN the frame
// the cube has taken the whole word (the chord; saved as won), LANDED the
// frame the jar lands, else 0. A loaded won game snaps to its end (snapWon).
export const TAKEN = 1
export const LANDED = 2
export function createFinale() {
  const f = {
    now: 0.5,
    dt: 0.5,
    crown: 0.5, // the crown's place on its path, shown (0..1)
    crownGoal: 0.5, // ...easing to this (gems set / 7)
    travel: 0.5, // meters it has ridden (its chain and the Pulley's wheel turn with it)
    ran: false, // the processor is solved: the beam carries the word
    won: false, // the cube has taken the word (saved)
    bit: -1, // the bit on the beam now (−1: dark)
    beam: 0.5, // its brightness now
    up: false, // the crown is at the top: the beam goes up into the cube
    beat: -1, // the last Gate beat seen
    ok: false, // this word has gone in whole so far (the crown up since its first bit)
    t: 0.5, // seconds since the cube took the word (−1: not yet)
    spin: 0.5, // the cube's turn (radians)
    rate: 0.5, // ...and how fast it turns
    open: 0.5, // its petals (0 shut .. 1 open)
    jar: 0.5, // the jar's fall (0 not yet .. 1 landed)
    jarX: 0.5, // where it is (world)
    jarY: 0.5,
    jarZ: 0.5,
    jarTilt: 0.5, // its little sway (radians)
    landed: false,
    len: 0.5, // (the crown's path length and the sand under the jar, kept: a frame calls nothing that hands a number back)
    ground: 0.5,
  }
  f.len = crownLength()
  f.ground = jarGround()
  f.now = 0
  f.dt = 0
  f.crown = 0
  f.crownGoal = 0
  f.travel = 0
  f.beam = 0
  f.t = -1
  f.spin = 0
  f.rate = (Math.PI * 2) / Math.max(1, config.finale.cube.spinSeconds)
  f.open = 0
  f.jar = 0
  const J = config.finale.jar
  f.jarX = J.at[0]
  f.jarY = -100
  f.jarZ = J.at[1]
  f.jarTilt = 0
  return f
}
// The save says it is won: the cube open and still, the jar on the sand.
export function snapWon(f) {
  f.won = true
  f.t = 1e4
  f.rate = 0
  f.spin = 0
  f.open = 1
  f.jar = 1
  f.landed = true
  const J = config.finale.jar
  f.jarX = J.at[0]
  f.jarZ = J.at[1]
  f.jarY = jarGround()
  f.jarTilt = 0
}
// Replays it (the dev panel): the cube shut and spinning, no jar, the word to send again.
export function unWin(f) {
  f.won = false
  f.t = -1
  f.rate = (Math.PI * 2) / Math.max(1, config.finale.cube.spinSeconds)
  f.open = 0
  f.jar = 0
  f.landed = false
  f.jarY = -100
  f.ok = false
}
// the sand's height where the jar lands
// Brings the finale to a saved progress (snap: at load, the crown at its
// notch at once; later it rides there). A won save snaps to the end; a
// replay (the dev panel: won no longer set) starts it again.
export function syncFinale(f, gate, snap = false) {
  f.crownGoal = notchOf(gate.cradle)
  if (snap) {
    f.crown = f.crownGoal
    f.up = f.crown >= 1 - 1e-6
  }
  f.ran = gate.ran
  if (gate.won && !f.won) snapWon(f)
  else if (!gate.won && f.won) unWin(f)
}
let ground = null
export function jarGround() {
  if (ground === null) ground = groundAt(config.finale.jar.at[0], config.finale.jar.at[1])
  return ground
}
export function stepFinale(f) {
  const F = config.finale
  const W = config.crown
  const dt = f.dt
  let ev = 0
  // the crown rides toward its notch at crown.speed (meters a second along its path)
  const len = f.len
  const d = f.crownGoal - f.crown
  if (d !== 0) {
    const step = (W.speed * dt) / len
    const m = Math.abs(d) <= step ? d : d > 0 ? step : -step
    f.crown += m
    f.travel += m * len
  }
  f.up = f.crown >= 1 - 1e-6
  // the word as light, a beat a bit (only once the processor is solved)
  const beat = Math.floor(f.now / config.act5.beat)
  if (f.ran) {
    if (beat !== f.beat) {
      f.beat = beat
      const n = cycleBeats()
      const i = ((beat % n) + n) % n
      f.bit = streamBit(beat)
      if (!f.up) f.ok = false
      else if (i === 0) f.ok = true // the word's first bit went in with the crown up
      if (i === WORD_BEATS && f.ok && !f.won) {
        f.won = true // ...and its last: the cube has taken the whole word
        f.t = 0
        ev = TAKEN
      }
    }
    f.beam = f.bit === 1 ? F.bitOn : f.bit === 0 ? F.bitOff : 0
  } else {
    f.bit = -1
    f.beam = 0
    f.beat = beat
    f.ok = false
  }
  // the cube: spinning until the word is in; then it slows to a stop and opens like a flower
  if (f.t >= 0 && f.t < 1e4) f.t += dt
  if (f.won) {
    const s = Math.max(0.1, F.stopSeconds)
    f.rate = Math.max(0, f.rate - (dt * (Math.PI * 2)) / Math.max(1, F.cube.spinSeconds) / s)
    let o = (f.t - F.openAt) / Math.max(0.1, F.openSeconds)
    o = o < 0 ? 0 : o > 1 ? 1 : o
    f.open = o * o * (3 - 2 * o)
    // the jar sinks through the water, swaying a little, slowing as it nears the sand
    if (!f.landed && f.t >= F.jarAt) {
      const p = Math.min(1, (f.t - F.jarAt) / Math.max(1, F.fallSeconds))
      f.jar = p
      const e = 1 - (1 - p) * (1 - p) // (eased out: it settles softly)
      const J = F.jar
      const g = f.ground
      const sway = F.sway * (1 - e) * Math.sin(((f.t - F.jarAt) / Math.max(0.5, F.swaySeconds)) * Math.PI * 2)
      f.jarX = J.at[0] + sway
      f.jarZ = J.at[1] + sway * 0.4
      f.jarY = g + F.jarFrom * (1 - e)
      f.jarTilt = sway * 0.35
      if (p >= 1) {
        f.landed = true
        f.jarX = J.at[0]
        f.jarZ = J.at[1]
        f.jarY = g
        f.jarTilt = 0
        ev = LANDED
      }
    }
  }
  f.spin = (f.spin + f.rate * dt) % (Math.PI * 2)
  return ev
}

// (Run 19) THE JAR'S CLOSE VIEW (the note): its reading, for live.reading
// (Finale.jsx opens it on a click; the dev panel's "next step" opens it at step 37
// wherever you stand, without waiting for the scene). Its owner is JAR_OWNER.
export const JAR_OWNER = 'gate jar'
let jarFrame = null
export function jarFrameOf() {
  const F = config.finale
  return jarFrame ?? (jarFrame = frameToward({ x: F.jar.at[0], z: F.jar.at[1] }, { x: 0, z: config.player.startDistance }))
}
export function jarReading(now = 0) {
  const F = config.finale
  const V = F.view
  const cam = jarFrameOf().toWorld(V.x, V.distance)
  const y0 = jarGround()
  return { x: cam.x, y: y0 + V.height, z: cam.z, lookX: F.jar.at[0], lookY: y0 + V.lookHeight, lookZ: F.jar.at[1], free: true, owner: JAR_OWNER, hint: ' ', seconds: V.seconds, since: now }
}
// (Run 19) What the player's cue is now (no words; the corner map and the
// chime read it): 'gate' once the processor is solved until the cube has
// opened, 'jar' once the jar is on the sand until its note has been read
// (the final shot starts when its close view closes), else ''.
export function finaleCue(gate, f) {
  if (gate.ran && !gate.won) return 'gate'
  if (gate.won && !gate.shot && f.landed) return 'jar'
  return ''
}

// ── THE FINAL SHOT ──────────────────────────────────────────────────────
// From your eyes the camera rises straight up until it is over the column
// and its bands (shot.clearColumn), gliding in over the Gate's middle as
// it goes on up to shot.top, turning to look straight down (north at the
// top of the view): the floor reads LOVE. It holds, then glides back down
// to your eyes. Walking or Esc skips it back (shot.skipSeconds). Its pose
// is worked out in place (no garbage): out.x, y, z (the camera), look (0
// your view .. 1 straight down), k (how far up: the fog, the sand, the fov).
export const SHOT_OFF = 0
export const SHOT_UP = 1
export const SHOT_HOLD = 2
export const SHOT_DOWN = 3
export function createShot() {
  const s = { phase: SHOT_OFF, t: 0.5, down: 0.5, sx: 0.5, sy: 0.5, sz: 0.5, x: 0.5, y: 0.5, z: 0.5, look: 0.5, k: 0.5, e: 0.5, w: 0.5, done: false }
  s.t = 0
  s.down = config.shot.downSeconds
  s.look = 0
  s.k = 0
  return s
}
export function startShot(s, x, y, z) {
  s.phase = SHOT_UP
  s.t = 0
  s.sx = x
  s.sy = y
  s.sz = z
  s.down = config.shot.downSeconds
  s.done = false
  // how far out it starts: from 8 m out (clear of the column) it begins gliding in at once
  let w = (Math.hypot(x, z) - 8) / 22
  w = w < 0 ? 0 : w > 1 ? 1 : w
  s.w = w * w * (3 - 2 * w)
  shotPose(s, 0)
}
// the pose at s.e (worked out in place)
function posed(s) {
  const S = config.shot
  const e = s.e
  const y = s.sy + (S.top - s.sy) * e
  let h = (y - S.clearColumn) / Math.max(1, S.top - S.clearColumn)
  h = h < 0 ? 0 : h > 1 ? 1 : h
  h = h * h * (3 - 2 * h)
  // (from far out it glides in from the start, in a straight line: inside the dome all the way)
  const w = s.w * e
  if (w > h) h = w
  s.x = s.sx * (1 - h)
  s.z = s.sz * (1 - h)
  s.y = y
  let l = e * 1.25
  l = l > 1 ? 1 : l
  s.look = l * l * (3 - 2 * l)
  s.k = e * e * (3 - 2 * e)
}
// eases s.e from a linear fraction (in s.e): slow at both ends
function eased(s) {
  let x = s.e
  x = x < 0 ? 0 : x > 1 ? 1 : x
  s.e = x < 0.5 ? 4 * x * x * x : 1 - ((-2 * x + 2) * (-2 * x + 2) * (-2 * x + 2)) / 2
}
// Walking or Esc: back down now (from wherever it is).
export function skipShot(s) {
  if (s.phase === SHOT_OFF || s.phase === SHOT_DOWN) return
  const S = config.shot
  const e = s.phase === SHOT_UP ? s.t / Math.max(0.1, S.riseSeconds) : 1
  s.phase = SHOT_DOWN
  s.down = Math.max(0.3, S.skipSeconds * e)
  s.t = (1 - e) * s.down // (it goes on down from as far up as it got)
}
// The pose at path fraction e (0 your eyes .. 1 the top).
export function shotPose(s, e) {
  s.e = e
  posed(s)
  return s
}
// One frame (dt seconds). Returns true the frame it ends (back at your eyes).
export function stepShot(s, dt) {
  if (s.phase === SHOT_OFF) return false
  const S = config.shot
  s.t += dt
  if (s.phase === SHOT_UP) {
    s.e = s.t / Math.max(0.1, S.riseSeconds)
    eased(s)
    posed(s)
    if (s.t >= S.riseSeconds) {
      s.phase = SHOT_HOLD
      s.t = 0
    }
  } else if (s.phase === SHOT_HOLD) {
    s.e = 1
    posed(s)
    if (s.t >= S.holdSeconds) {
      s.phase = SHOT_DOWN
      s.t = 0
      s.down = S.downSeconds
    }
  } else {
    s.e = s.t / Math.max(0.1, s.down)
    eased(s)
    s.e = 1 - s.e
    posed(s)
    if (s.t >= s.down) {
      s.phase = SHOT_OFF
      s.k = 0
      s.look = 0
      s.done = true
      return true
    }
  }
  return false
}
export const shotOn = (s) => s.phase !== SHOT_OFF

// The finale and the final shot of this visit (the scenes, the camera and the dev panel share them).
export const finaleMachine = createFinale()
export const finalShot = createShot()

// ── THE CRADLE'S LOOK (no garbage) ──────────────────────────────────────
// Writes the crown mirror (it rides and tips), its chain (turned toward
// its hook ring from the sheave, its links running, shown only down to
// the crown) and the gems set into the cradle's pieces and selects (world/
// gateParts.js buildCradle: pieces 0 the crown, 1 the chain, 2..8 the gems,
// 9 the sheave; selects 0, 1 the chain's pieces, 2 the gems). look: {
// piece, sel, set (gems set), now, segs (the chain's pieces), bits (a
// select channel's), pitch (a chain link's), p (a scratch pose) }.
export function createCradleLook(piece, sel, segs, bits, pitch) {
  return { piece, sel, set: 0, now: 0.5, segs, bits, pitch, p: { c: 0.5, y: 0.5, z: 0.5, tilt: 0.5 } }
}
export function writeCradle(f, look) {
  const W = config.crown
  const P = look.piece
  const sel = look.sel
  const pose = look.p
  pose.c = f.crown
  crownPose(pose)
  // the crown: turn about −x (its tilt), slide up, slide2 back (along −z)
  P[0] = pose.tilt
  P[1] = pose.y - W.restY
  P[2] = -(pose.z - W.backZ)
  // its chain, from the sheave to its hook ring
  const sy = W.sheave[0]
  const sz = W.sheave[1]
  const hy = pose.y + Math.cos(pose.tilt) * (W.size / 2 + 0.03)
  const hz = pose.z - Math.sin(pose.tilt) * (W.size / 2 + 0.03)
  const dy = hy - sy
  const dz = hz - sz
  const len = Math.sqrt(dy * dy + dz * dz)
  const per = 2 * look.pitch
  const run = f.travel % per
  P[4] = Math.atan2(-dz, -dy)
  P[5] = run
  let a = 0
  let b = 0
  for (let s = 0; s < look.segs; s++) {
    if (0.08 + (s + 1) * W.segment - run > len + 0.02) break
    if (s < look.bits) a += 1 << s
    else b += 1 << (s - look.bits)
  }
  sel[0] = a
  sel[1] = b
  // the sheave turns with the chain; the gems set glow in their sockets
  P[9 * 4] = -f.travel / 0.07
  let m = 0
  for (let g = 0; g < GEMS; g++) {
    if (g < look.set) m += 1 << g
    P[(2 + g) * 4 + 3] = 0.85 + 0.15 * Math.sin(look.now * 1.7 + g * 0.9)
  }
  sel[2] = m
}
