import { CylinderGeometry, SphereGeometry, TorusGeometry, Vector3 } from 'three'
import config from '../game.config.js'
import { PART, tag } from './switchboardParts.js'
import { ball, box, crest, cyl, gauge, gear, organPipes, plaqueFrame, rivets, rod, scroll, stoneBase } from './ornate.js'
import { asPiece, at, carveText, faceFrame, finish, gearTrain, lanterns, lever, leverSlot, showIf, steamValve, stroke, topMirror } from './act2Parts.js'
import { bitLamp, glassPath, glassRod } from './act4Parts.js'
import { PIECE_BELL, PIECE_BELLOWS as CK_BELLOWS, PIECE_FLYWHEEL as CK_FLYWHEEL, PIECE_GOVERNOR, PIECE_HAMMER, PIECE_LAMP, PIECE_PISTON as CK_PISTON, PIECE_WHEEL } from '../levels/clock.js'
import { BITS as JR_BITS, PIECE_BELLOWS as JR_BELLOWS, PIECE_FLYWHEEL as JR_FLYWHEEL, PIECE_LEVER as JR_LEVER, PIECE_PISTON as JR_PISTON } from '../levels/lightJars.js'
import { DOCK, SEL_DEMO, SEL_DEMO_POINTER, SEL_OPEN, SEL_POINTER, SEL_PUNCHED, SEL_REG, SEL_TRAIL, cellU, cellV, lineBit, lineChannel } from '../levels/program.js'
import * as IN from '../levels/instructions.js'
import * as LP from '../levels/loops.js'
import * as CH from '../levels/choices.js'
import * as BP from '../levels/brokenProgram.js'
import { PIECE_BELLOWS as AD_BELLOWS, PIECE_FLYWHEEL as AD_FLYWHEEL, PIECE_LEVER as AD_LEVER, PIECE_MIRROR as AD_MIRROR, PIECE_PISTON as AD_PISTON, ROWS as AD_ROWS } from '../levels/addresses.js'

// ACT 5'S SHAPES (Run 13): The Clock, Light Jars and Addresses, and The
// Cipher's relay mast. An organ and engine hall: organ pipe ranks, bellows
// that breathe, flywheels with pistons on their cranks, a spinning flyball
// governor, riveted iron and brass, ice blue lamps, in the shared machine
// materials with filigree, a live gauge, turning gears, a steam valve and
// two lanterns each. Each is ONE draw (the pieces material); every small
// beam is a glass rod of that draw (act4Parts.js glassRod), never the
// laser mesh. Scene space: x left to right as you face the machine, y up
// from the sand, z toward you (the way you come in).

const V3 = (x, y, z) => new Vector3(x, y, z)
const BY = () => config.branch.height

// ── SHARED BITS: the engine hall ────────────────────────────────────────
// A riveted iron plate (w × h, facing +z) with a brass edge.
export function ironPlate(parts, x, y, z, w, h, d = 0.04) {
  parts.push(box(w, h, d, x, y, z, PART.iron))
  faceFrame(parts, x, y, z + d / 2 + 0.004, w + 0.02, h + 0.02, 0.022)
  rivets(parts, V3(x - w / 2 + 0.04, y + h / 2 - 0.04, z + d / 2 + 0.004), V3(x + w / 2 - 0.04, y + h / 2 - 0.04, z + d / 2 + 0.004), Math.max(3, Math.round(w / 0.09)), 0.008, V3(0, 0, 1))
  rivets(parts, V3(x - w / 2 + 0.04, y - h / 2 + 0.04, z + d / 2 + 0.004), V3(x + w / 2 - 0.04, y - h / 2 + 0.04, z + d / 2 + 0.004), Math.max(3, Math.round(w / 0.09)), 0.008, V3(0, 0, 1))
}
// Bellows on a stone block (piece i: its top board and leather pleats rise and fall as it breathes).
export function bellows(parts, x, z, i, w = 0.5, d = 0.4) {
  stoneBase(parts, x, z, w + 0.12, d + 0.12, 0.3)
  parts.push(box(w, 0.04, d, x, 0.32, z, PART.wood))
  const g = []
  const pleats = 4
  for (let k = 1; k <= pleats; k++) {
    // each pleat rises its share of the breath (its slide vector: k / pleats of the top's)
    const y = 0.32 + k * 0.055
    const pl = [box(w - 0.04 - (k & 1) * 0.04, 0.05, d - 0.04 - (k & 1) * 0.04, x, y, z, PART.rust)]
    asPiece(pl, i, { slide: [0, k / (pleats + 1), 0] })
    parts.push(...pl)
  }
  g.push(box(w + 0.02, 0.04, d + 0.02, x, 0.32 + (pleats + 1) * 0.055, z, PART.wood))
  g.push(box(w * 0.3, 0.03, d * 0.3, x, 0.32 + (pleats + 1) * 0.055 + 0.035, z, PART.brass))
  g.push(rod(V3(x, 0.32 + (pleats + 1) * 0.055 + 0.05, z), V3(x, 0.32 + (pleats + 1) * 0.055 + 0.22, z - 0.12), 0.012, PART.polished, 6))
  parts.push(...asPiece(g, i, { slide: [0, 1, 0] }))
  // its brass nozzle, a pipe into the machine
  parts.push(rod(V3(x + w / 2, 0.42, z), V3(x + w / 2 + 0.16, 0.42, z), 0.03, PART.brass, 10, 0.012))
}
// A flywheel standing up (facing +z at x, y, z: piece `wheel`, turning) and its piston (piece `piston`, riding its crank: slide up).
export function flywheel(parts, x, y, z, r, wheel, piston) {
  stoneBase(parts, x, z - 0.02, 2 * r + 0.3, 0.5, 0.18)
  for (const sz of [-1, 1]) parts.push(box(0.06, y - 0.18, 0.06, x, 0.18 + (y - 0.18) / 2, z + sz * 0.11, PART.iron))
  parts.push(tag(new CylinderGeometry(0.025, 0.025, 0.3, 10).rotateX(Math.PI / 2).translate(x, y, z), PART.polished))
  const g = [tag(new TorusGeometry(r, r * 0.09, 8, 36).translate(x, y, z), PART.iron), tag(new TorusGeometry(r * 0.92, r * 0.03, 6, 36).translate(x, y, z + r * 0.07), PART.brass)]
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2
    g.push(rod(V3(x, y, z), V3(x + Math.sin(a) * r * 0.92, y + Math.cos(a) * r * 0.92, z), r * 0.04, PART.iron, 6))
  }
  g.push(tag(new CylinderGeometry(r * 0.16, r * 0.16, 0.08, 16).rotateX(Math.PI / 2).translate(x, y, z), PART.brass))
  g.push(ball(r * 0.07, x + r * 0.7, y, z + 0.05, PART.polished, 8)) // the crank pin
  parts.push(...asPiece(g, wheel, { pivot: [x, y, z], turn: [0, 0, 1] }))
  // the piston beside it: a riveted cylinder, its rod rising and falling with the crank
  const px = x + r + 0.2
  parts.push(cyl(0.08, 0.09, 0.42, px, 0.18 + 0.21, z, PART.iron, 16))
  parts.push(tag(new TorusGeometry(0.085, 0.012, 6, 16).rotateX(Math.PI / 2).translate(px, 0.6, z), PART.brass))
  parts.push(...asPiece([rod(V3(px, 0.5, z), V3(px, y + 0.05, z), 0.022, PART.polished, 10), ball(0.035, px, y + 0.05, z, PART.brass, 8)], piston, { slide: [0, 1, 0] }))
}
// A flyball governor standing at (x, y, z), its spindle up: piece `i` spins it about the up axis.
export function governor(parts, x, y, z, i, s = 1) {
  parts.push(cyl(0.05 * s, 0.07 * s, 0.06 * s, x, y + 0.03 * s, z, PART.brass, 14))
  const g = [rod(V3(x, y, z), V3(x, y + 0.5 * s, z), 0.012 * s, PART.polished, 8), ball(0.03 * s, x, y + 0.52 * s, z, PART.brass, 8)]
  for (const sx of [-1, 1]) {
    const top = V3(x, y + 0.44 * s, z)
    const bob = V3(x + sx * 0.2 * s, y + 0.26 * s, z)
    g.push(rod(top, bob, 0.007 * s, PART.brass, 6), ball(0.05 * s, bob.x, bob.y, bob.z, PART.polished, 12))
    g.push(rod(V3(x, y + 0.18 * s, z), V3(x + sx * 0.11 * s, y + 0.34 * s, z), 0.005 * s, PART.brass, 6))
  }
  g.push(cyl(0.03 * s, 0.03 * s, 0.04 * s, x, y + 0.18 * s, z, PART.brass, 10))
  parts.push(...asPiece(g, i, { pivot: [x, y, z], turn: [0, 1, 0] }))
}
// A carved stone console: its body, brass top, a riveted face (z = its front) and scrolls.
function console_(parts, x, z, w, d, h) {
  stoneBase(parts, x, z, w + 0.12, d + 0.12, 0.14)
  parts.push(box(w, h - 0.14, d, x, 0.14 + (h - 0.14) / 2, z, PART.stone))
  parts.push(box(w + 0.06, 0.05, d + 0.06, x, h + 0.025, z, PART.brass))
  rivets(parts, V3(x - w / 2 + 0.05, h - 0.05, z + d / 2 + 0.002), V3(x + w / 2 - 0.05, h - 0.05, z + d / 2 + 0.002), Math.max(4, Math.round(w / 0.1)), 0.008, V3(0, 0, 1))
  for (const sx of [-1, 1]) scroll(parts, x + sx * (w / 2 - 0.06), h + 0.08, z, 0.06, { flip: -sx, tube: 0.006, rot: Math.PI * 0.5 })
}
// Small carved dots under a lever: its worth (8, 4, 2 or 1 dots, in a little block).
function worthDots(parts, x, y, z, n) {
  const cols = n > 2 ? 2 : n
  const rows = Math.ceil(n / cols)
  for (let k = 0; k < n; k++) {
    const cx = x + ((k % cols) - (cols - 1) / 2) * 0.026
    const cy = y - Math.floor(k / cols) * 0.026 + ((rows - 1) * 0.026) / 2
    parts.push(tag(new CylinderGeometry(0.008, 0.008, 0.006, 8).rotateX(Math.PI / 2).translate(cx, cy, z), PART.engrave))
  }
}
// the top mirror on its own small stone base, with its post
function mirrorOnBase(parts, lay, piece, angle) {
  stoneBase(parts, lay.mirror.lx, lay.mirror.lz, 0.34, 0.34, 0.18)
  topMirror(parts, lay, piece, angle, 0.18)
}

// ── LESSON 25, THE CLOCK ────────────────────────────────────────────────
// pieces 0..3 the levers, 4 the hammer, 6 the beat lamp, 7 the bell, 8 the
// shutter wheel, 9 the governor, 10 the bellows, 11 the flywheel, 12 the
// piston, 13 the fixed mirror. Spin channels: 0, 1 the gears, 2 the gauge
// (the count), 3 the escape wheel (set: a tooth a tick).
export const CLOCK_MIRROR = CK_PISTON + 1
export function buildClock(lay, mirrorAngle) {
  const C = config.clock
  const W = C.wheel
  const F = C.frame
  const parts = []
  // the carved step and the riveted iron frame: two posts, brass caps, the top beam with the governor on it
  stoneBase(parts, 0, W.z, 2 * F.x + 0.5, 0.7, 0.3)
  for (const sx of [-1, 1]) {
    const x = sx * F.x
    parts.push(box(0.16, F.top - 0.3, 0.2, x, 0.3 + (F.top - 0.3) / 2, W.z, PART.iron))
    parts.push(box(0.03, F.top - 0.5, 0.06, x - sx * 0.09, 0.3 + (F.top - 0.3) / 2, W.z, PART.polished)) // the wheel's guide rail
    rivets(parts, V3(x, 0.45, W.z + 0.101), V3(x, F.top - 0.15, W.z + 0.101), 16, 0.009, V3(0, 0, 1))
    parts.push(box(0.22, 0.07, 0.26, x, 0.33, W.z, PART.brass))
    scroll(parts, x + sx * 0.13, F.top - 0.45, W.z + 0.05, 0.12, { flip: sx, tube: 0.009, rot: Math.PI * 0.5 })
  }
  parts.push(box(2 * F.x + 0.34, 0.16, 0.26, 0, F.top, W.z, PART.iron))
  parts.push(box(2 * F.x + 0.3, 0.03, 0.02, 0, F.top, W.z + 0.135, PART.frame))
  rivets(parts, V3(-F.x, F.top, W.z + 0.135), V3(F.x, F.top, W.z + 0.135), 14, 0.009, V3(0, 0, 1))
  crest(parts, -0.55, F.top + 0.12, W.z + 0.04, 0.09, { tube: 0.008 })
  governor(parts, 0, F.top + 0.08, W.z, PIECE_GOVERNOR, 1.1)
  // the great shutter wheel (piece 8): its rim, 8 iron blades with windows between, its open hub, the glass eye on its top blade
  const cy = BY() - W.lift
  const wz = W.z
  const g = []
  g.push(tag(new TorusGeometry(W.radius, 0.05, 10, 56).translate(0, cy, wz), PART.brass))
  g.push(tag(new TorusGeometry(W.radius - 0.06, 0.02, 6, 56).translate(0, cy, wz + 0.03), PART.polished))
  g.push(tag(new TorusGeometry(W.hub, 0.045, 10, 28).translate(0, cy, wz), PART.polished))
  for (let k = 0; k < W.blades; k++) {
    const a = (k / W.blades) * Math.PI * 2
    const r0 = W.hub + 0.04
    const r1 = W.radius - 0.04
    g.push(box(0.035, r1 - r0, W.depth, 0, (r0 + r1) / 2, 0, PART.iron).rotateZ(a + Math.PI / W.blades).translate(0, cy, wz)) // a spoke
    g.push(box(0.36, r1 - r0 - 0.04, W.depth * 0.6, 0, (r0 + r1) / 2, 0, PART.iron).rotateZ(a).translate(0, cy, wz)) // a blade
    for (const rr of [r0 + 0.08, r1 - 0.08]) g.push(ball(0.012, Math.sin(-a) * rr, cy + Math.cos(a) * rr, wz + W.depth * 0.32, PART.polished, 6))
  }
  // the glass eye the branch strikes while closed (it glows red then)
  g.push(tag(new CylinderGeometry(0.075, 0.075, 0.02, 18).rotateX(Math.PI / 2).translate(0, BY(), wz + W.depth * 0.32 + 0.01), PART.emitter))
  g.push(tag(new TorusGeometry(0.09, 0.013, 6, 18).translate(0, BY(), wz + W.depth * 0.32 + 0.02), PART.polished))
  parts.push(...asPiece(g, PIECE_WHEEL, { pivot: [0, cy, wz], turn: [0, 0, 1], slide: [0, 1, 0] }))
  // the fixed mirror behind the wheel
  mirrorOnBase(parts, lay, CLOCK_MIRROR, mirrorAngle)
  // the beat lamp (piece 6) on its brass stand, caged in brass, its cables along the sand toward the Gate
  const L = C.beatLamp
  stoneBase(parts, L.x, L.z, 0.36, 0.36, 0.14)
  parts.push(cyl(0.03, 0.045, L.y - 0.14 - 0.1, L.x, 0.14 + (L.y - 0.24) / 2, L.z, PART.brass, 12))
  parts.push(cyl(0.09, 0.07, 0.06, L.x, L.y - 0.1, L.z, PART.brass, 14))
  parts.push(...asPiece([tag(new SphereGeometry(0.12, 18, 12).translate(L.x, L.y + 0.04, L.z), PART.lit)], PIECE_LAMP))
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2
    parts.push(rod(V3(L.x + Math.sin(a) * 0.13, L.y - 0.07, L.z + Math.cos(a) * 0.13), V3(L.x + Math.sin(a) * 0.13, L.y + 0.15, L.z + Math.cos(a) * 0.13), 0.006, PART.brass, 5))
  }
  parts.push(tag(new TorusGeometry(0.135, 0.008, 5, 20).rotateX(Math.PI / 2).translate(L.x, L.y + 0.15, L.z), PART.brass))
  parts.push(ball(0.03, L.x, L.y + 0.2, L.z, PART.polished, 8))
  const gx = lay.gate.lx
  const gz = lay.gate.lz
  for (let c = -1; c <= 1; c++) {
    const ox = -gz * c * 0.07
    const oz = gx * c * 0.07
    const e = lay.cableEnd
    parts.push(rod(V3(L.x + ox, 0.32, L.z + oz), V3(L.x + ox + gx * 0.25, 0.04, L.z + oz + gz * 0.25), 0.022, PART.brass, 8))
    parts.push(rod(V3(L.x + ox + gx * 0.25, 0.04, L.z + oz + gz * 0.25), V3(e.lx + ox, 0.03, e.lz + oz), 0.022, PART.brass, 8))
    parts.push(rod(V3(e.lx + ox, 0.03, e.lz + oz), V3(e.lx + ox + gx * 0.3, -0.25, e.lz + oz + gz * 0.3), 0.022, PART.brass, 8))
  }
  // the escapement on its stone pedestal: the escape wheel (spin 3), its anchor, the hammer (piece 4) and the small bell (piece 7)
  const E = C.escapement
  stoneBase(parts, E.x, E.z, 0.58, 0.5, 0.16)
  parts.push(box(0.46, E.y - 0.36, 0.38, E.x, 0.16 + (E.y - 0.36) / 2, E.z, PART.stone))
  parts.push(box(0.52, 0.04, 0.44, E.x, E.y - 0.18, E.z, PART.brass))
  ironPlate(parts, E.x - 0.05, E.y + 0.06, E.z - 0.12, 0.36, 0.42, 0.03)
  gear(parts, E.x - 0.08, E.y + 0.08, E.z - 0.08, 0.1, 15, 0.02, 3, PART.polished)
  parts.push(rod(V3(E.x - 0.08, E.y + 0.24, E.z - 0.07), V3(E.x - 0.16, E.y + 0.15, E.z - 0.07), 0.008, PART.iron, 6))
  parts.push(rod(V3(E.x - 0.08, E.y + 0.24, E.z - 0.07), V3(E.x + 0.0, E.y + 0.15, E.z - 0.07), 0.008, PART.iron, 6))
  const bx = E.x + 0.14
  const by = E.y - 0.12
  const bz = E.z + 0.1
  parts.push(cyl(0.012, 0.012, 0.06, bx, by - 0.03, bz, PART.brass, 8))
  parts.push(...asPiece([tag(new SphereGeometry(0.06, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(bx, by, bz), PART.polished), tag(new TorusGeometry(0.06, 0.006, 5, 16).rotateX(Math.PI / 2).translate(bx, by, bz), PART.lit)], PIECE_BELL, { pivot: [bx, by, bz], turn: [0, 0, 1] }))
  const hx = E.x - 0.12
  const hy = by + 0.075
  parts.push(cyl(0.015, 0.02, hy - (E.y - 0.16), hx, (hy + E.y - 0.16) / 2, bz, PART.brass, 8))
  parts.push(...asPiece([rod(V3(hx, hy, bz), V3(bx, hy, bz), 0.008, PART.iron, 6), tag(new CylinderGeometry(0.022, 0.022, 0.06, 10).rotateX(Math.PI / 2).translate(bx, hy, bz), PART.brass), ball(0.016, hx, hy, bz, PART.polished, 8)], PIECE_HAMMER, { pivot: [hx, hy, bz], turn: [0, 0, 1] }))
  // the levers' console: 4 levers (up = 1), worth 8, 4, 2 and 1 (carved dots under each), a gauge (the count)
  const K = C.console
  console_(parts, K.x, K.z, K.width, K.depth, K.height)
  lay.levers.forEach((lv, i) => {
    leverSlot(parts, lv.lx, lv.ly, lay.kface, 0.07, 0.3)
    lever(parts, i, lv.lx, lv.ly, lay.kface + 0.02, 0.2, 0.032, 0.012)
    worthDots(parts, lv.lx, lv.ly - 0.22, lay.kface + 0.004, 8 >> i)
  })
  gauge(parts, K.x + K.width / 2 - 0.15, K.height + 0.14, K.z + 0.08, 0.07, 2)
  // the engine hall behind: a rank of organ pipes, the flywheel and its piston, bellows, gears, steam, lanterns
  organPipes(parts, 0.1, 1.15, 0.0, -1.3, 7, 2.1, 0.045)
  flywheel(parts, -0.95, 0.62, -1.25, 0.36, CK_FLYWHEEL, CK_PISTON)
  bellows(parts, -1.85, -0.15, CK_BELLOWS, 0.45, 0.36)
  gearTrain(parts, -F.x - 0.25, 0.75, W.z + 0.05, 0.1, 0)
  steamValve(parts, lay.steam[0])
  lanterns(parts, lay)
  return finish(parts)
}

// ── LESSON 26, LIGHT JARS ───────────────────────────────────────────────
// pieces 0..7 the jars' light (a bead round each jar's little loop of
// mirrors), 8, 9 the write and clear levers, 10 the bellows, 11 the
// flywheel, 12 the piston, 13 the top mirror. selects: see levels/lightJars.js.
export const JARS_MIRROR = JR_PISTON + 1
export function buildJars(lay, openAngle) {
  const J = config.lightJars
  const Jr = J.jar
  const Bn = J.bench
  const parts = []
  const hw = lay.hw
  // the riveted iron bench on its carved base, a brass top
  stoneBase(parts, 0, Bn.z, 2 * hw + 0.12, Bn.depth + 0.12, 0.2)
  parts.push(box(2 * hw, Jr.y - 0.25, Bn.depth, 0, 0.2 + (Jr.y - 0.25) / 2, Bn.z, PART.iron))
  parts.push(box(2 * hw + 0.06, 0.05, Bn.depth + 0.06, 0, Jr.y - 0.025, Bn.z, PART.brass))
  rivets(parts, V3(-hw + 0.05, Jr.y - 0.12, Bn.z + Bn.depth / 2 + 0.002), V3(hw - 0.05, Jr.y - 0.12, Bn.z + Bn.depth / 2 + 0.002), 22, 0.008, V3(0, 0, 1))
  rivets(parts, V3(-hw + 0.05, 0.32, Bn.z + Bn.depth / 2 + 0.002), V3(hw - 0.05, 0.32, Bn.z + Bn.depth / 2 + 0.002), 22, 0.008, V3(0, 0, 1))
  // the 8 jars: glass (lit ice blue while it holds light: select 1), brass foot and lid, a little loop of 4 mirrors round it and the light running round it (pieces 0..7)
  for (let i = 0; i < JR_BITS; i++) {
    const x = lay.jarX(i)
    const y0 = Jr.y
    const yc = y0 + Jr.height / 2
    parts.push(cyl(Jr.radius * 1.2, Jr.radius * 1.3, 0.04, x, y0 + 0.02, Bn.z, PART.brass, 18))
    parts.push(...showIf([cyl(Jr.radius, Jr.radius, Jr.height, x, yc, Bn.z, PART.lamp, 18)], 1, 1, 7 - i))
    parts.push(...showIf([cyl(Jr.radius, Jr.radius, Jr.height, x, yc, Bn.z, PART.lit, 18)], 1, 2, 7 - i))
    parts.push(cyl(Jr.radius * 1.1, Jr.radius * 1.05, 0.04, x, y0 + Jr.height + 0.02, Bn.z, PART.brass, 18))
    parts.push(ball(0.022, x, y0 + Jr.height + 0.06, Bn.z, PART.polished, 8))
    const lr = Jr.radius * 1.45
    parts.push(tag(new TorusGeometry(lr, 0.004, 4, 24).rotateX(Math.PI / 2).translate(x, yc, Bn.z), PART.brass))
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4
      const m = box(0.045, 0.05, 0.006, 0, 0, 0, PART.polished).rotateY(a + Math.PI / 4).translate(x + Math.sin(a) * lr, yc, Bn.z + Math.cos(a) * lr)
      parts.push(m)
    }
    parts.push(...asPiece([ball(0.016, x + lr, yc, Bn.z, PART.lit, 8)], i, { pivot: [x, yc, Bn.z], turn: [0, 1, 0] }))
    // its glass rod from the rail lamp above (it glows when a write lands: select 2)
    glassRod(parts, 2, 7 - i, V3(x, J.railY - 0.05, Bn.z + 0.02), V3(x, y0 + Jr.height + 0.09, Bn.z + 0.02), 0.009)
  }
  // the data rail over them on two brass posts: 8 lamps (select 0: the byte this beat), fed by a glass rod from the top mirror
  parts.push(box(2 * hw + 0.1, 0.07, 0.08, 0, J.railY, Bn.z, PART.brass))
  parts.push(box(2 * hw + 0.06, 0.02, 0.02, 0, J.railY + 0.045, Bn.z + 0.04, PART.frame))
  for (const sx of [-1, 1]) {
    parts.push(cyl(0.03, 0.04, J.railY - Jr.y, sx * (hw + 0.05), Jr.y + (J.railY - Jr.y) / 2, Bn.z, PART.brass, 10))
    parts.push(ball(0.04, sx * (hw + 0.05), J.railY + 0.07, Bn.z, PART.polished, 10))
  }
  for (let i = 0; i < JR_BITS; i++) bitLamp(parts, 0, 7 - i, lay.jarX(i), J.railY, Bn.z + 0.045, 0.03)
  const feed = [V3(0, BY() - 0.5, J.mirrorZ + 0.05), V3(0, J.railY + 0.25, J.mirrorZ + 0.05), V3(-hw - 0.05, J.railY + 0.25, Bn.z), V3(-hw - 0.05, J.railY + 0.08, Bn.z)]
  for (let k = 0; k + 1 < feed.length; k++) parts.push(rod(feed[k], feed[k + 1], 0.012, PART.lamp, 8)) // (lit: the branch's light)
  // the write and clear levers (pieces 8, 9) on their stand: a carved arrow down (write), a carved empty ring (clear)
  const Lv = J.levers
  console_(parts, 0, Lv.z, 0.9, 0.3, Lv.y + 0.12)
  lay.levers.forEach((lv, j) => {
    leverSlot(parts, lv.lx, lv.ly, Lv.z + 0.15, 0.08, 0.32)
    lever(parts, JR_LEVER + j, lv.lx, lv.ly, Lv.z + 0.17, 0.24, 0.04, 0.014)
    if (j === 0) parts.push(...at(carveText('>', 0.07, 0.012), 0, 0, 0).map((s) => s.rotateZ(-Math.PI / 2).translate(lv.lx, lv.ly - 0.25, Lv.z + 0.155)))
    else parts.push(tag(new TorusGeometry(0.03, 0.007, 5, 16).translate(lv.lx, lv.ly - 0.25, Lv.z + 0.155), PART.engrave))
  })
  // the plaque carved 45 (eye level) on its post
  const Pq = J.plaque
  parts.push(cyl(0.03, 0.04, Pq.y - Pq.height / 2, Pq.x, (Pq.y - Pq.height / 2) / 2, Pq.z, PART.brass, 10))
  parts.push(box(Pq.width, Pq.height, 0.04, Pq.x, Pq.y, Pq.z, PART.stone))
  plaqueFrame(parts, Pq.x, Pq.y, Pq.z + 0.025, Pq.width, Pq.height, 0.025)
  parts.push(...at(carveText('45', 0.14, 0.022), Pq.x, Pq.y, Pq.z + 0.03))
  // the top mirror behind, the engine hall round it: organ pipes, bellows, a flywheel and its piston, a gauge (how many jars hold light), gears, steam, lanterns
  mirrorOnBase(parts, lay, JARS_MIRROR, openAngle)
  organPipes(parts, -1.15, 1.15, 0.0, -0.42, 11, 1.85, 0.042)
  bellows(parts, 1.95, -0.25, JR_BELLOWS, 0.5, 0.42)
  flywheel(parts, -2.0, 0.6, -0.25, 0.33, JR_FLYWHEEL, JR_PISTON)
  gauge(parts, hw - 0.25, 0.6, Bn.z + Bn.depth / 2 + 0.03, 0.07, 2)
  gearTrain(parts, -hw - 0.05, 0.6, Bn.z + 0.1, 0.1, 0)
  steamValve(parts, lay.steam[0])
  lanterns(parts, lay)
  return finish(parts)
}

// ── LESSON 27, ADDRESSES ────────────────────────────────────────────────
// pieces 0..7 the rows' shutters, 8..10 the address levers, 11 the reading
// mirror, 12 the bellows, 13 the flywheel, 14 the piston, 15 the top
// mirror. selects: see levels/addresses.js.
export const ADDRESSES_MIRROR = AD_PISTON + 1
export function buildAddresses(lay, openAngle) {
  const D = config.addresses
  const W = D.wall
  const K = D.console
  const parts = []
  const wf = W.z + W.depth / 2 // the wall's face
  // the riveted iron memory wall on its carved base, a crest on top
  stoneBase(parts, 0, W.z, W.width + 0.3, W.depth + 0.24, 0.3)
  const wy = 0.3 + (W.top - 0.3) / 2
  parts.push(box(W.width, W.top - 0.3, W.depth, 0, wy, W.z, PART.iron))
  faceFrame(parts, 0, wy, wf + 0.01, W.width + 0.02, W.top - 0.3 + 0.02, 0.035)
  crest(parts, 0, W.top + 0.08, W.z, 0.1, { tube: 0.008 })
  for (const sx of [-1, 1]) {
    rivets(parts, V3(sx * (W.width / 2 - 0.05), 0.4, wf + 0.003), V3(sx * (W.width / 2 - 0.05), W.top - 0.08, wf + 0.003), 20, 0.008, V3(0, 0, 1))
    scroll(parts, sx * (W.width / 2 + 0.02), W.top - 0.2, wf, 0.1, { flip: sx, tube: 0.008, rot: Math.PI * 0.5 })
  }
  // each row: its 8 small jars (lit = 1, fixed), its number as 3 carved dots (filled = 1), its iron shutter (piece r: it swings up to show the row)
  const sw = 8 * D.jarGap + 0.08
  const sh = D.rowGap - 0.025
  for (let r = 0; r < 8; r++) {
    const y = lay.rowY(r)
    parts.push(box(sw, sh, 0.01, 0, y, wf + 0.003, PART.slot))
    for (let j = 0; j < 8; j++) {
      const x = lay.jarX(j)
      const on = ((AD_ROWS[r] >> (7 - j)) & 1) === 1
      parts.push(cyl(D.jar.radius, D.jar.radius, D.jar.height, x, y, wf + 0.03, on ? PART.lamp : PART.lit, 12))
      parts.push(cyl(D.jar.radius * 1.15, D.jar.radius * 1.15, 0.012, x, y + D.jar.height / 2, wf + 0.03, PART.brass, 12))
    }
    for (let b = 0; b < 3; b++) {
      const x = D.dotsX + (b - 1) * 0.05
      if ((r >> (2 - b)) & 1) parts.push(tag(new CylinderGeometry(0.014, 0.014, 0.008, 12).rotateX(Math.PI / 2).translate(x, y, wf + 0.012), PART.engrave))
      else parts.push(tag(new TorusGeometry(0.014, 0.0035, 4, 12).translate(x, y, wf + 0.012), PART.carve))
    }
    const top = y + sh / 2
    const sz = wf + 0.085
    const g = [box(sw, sh, 0.014, 0, y, sz, PART.iron), box(sw + 0.01, 0.014, 0.02, 0, top - 0.007, sz, PART.brass), ball(0.012, 0, y - sh / 2 + 0.025, sz + 0.012, PART.polished, 8)]
    for (const sx of [-1, 1]) g.push(ball(0.007, sx * (sw / 2 - 0.02), y, sz + 0.008, PART.polished, 5))
    parts.push(...asPiece(g, r, { pivot: [0, top, sz], turn: [1, 0, 0] }))
    // the reading beam from this row to the reading mirror (shown only while it is chosen: select 0)
    parts.push(...showIf([rod(V3(sw / 2 - 0.02, y, wf + 0.04), V3(D.mirror.x, lay.my, D.mirror.z), 0.01, PART.lamp, 8)], 0, 0, r))
  }
  // the reading mirror (piece 11) on its brass post, turned toward the wall; it tilts to face the chosen row
  const M = D.mirror
  stoneBase(parts, M.x, M.z, 0.26, 0.26, 0.12)
  parts.push(cyl(0.025, 0.035, lay.my - 0.12 - 0.08, M.x, 0.12 + (lay.my - 0.2) / 2, M.z, PART.brass, 10))
  const yaw = Math.atan2(M.x - 0.2, M.z - W.z) // it looks back at the wall
  const mg = [box(0.2, 0.14, 0.012, 0, 0, 0, PART.polished), box(0.22, 0.16, 0.012, 0, 0, -0.012, PART.brass)]
  for (const q of mg) q.rotateY(yaw + Math.PI).translate(M.x, lay.my, M.z)
  parts.push(...asPiece(mg, AD_MIRROR, { pivot: [M.x, lay.my, M.z], turn: [Math.cos(yaw), 0, -Math.sin(yaw)] }))
  parts.push(tag(new TorusGeometry(0.035, 0.008, 6, 14).rotateY(yaw + Math.PI / 2).translate(M.x, lay.my, M.z), PART.brass))
  // the console: the 3 address levers (worth 4, 2, 1), the read register (select 1), Light Jars' byte (select 2), the comparator lamp (select 3)
  console_(parts, 0, K.z, K.width, K.depth, K.height)
  lay.levers.forEach((lv, i) => {
    leverSlot(parts, lv.lx, lv.ly, lay.kface, 0.07, 0.3)
    lever(parts, AD_LEVER + i, lv.lx, lv.ly, lay.kface + 0.02, 0.2, 0.032, 0.012)
    worthDots(parts, lv.lx, lv.ly - 0.22, lay.kface + 0.004, 4 >> i)
  })
  const bz = K.z - K.depth / 2 + 0.06
  const by0 = K.height + 0.05
  parts.push(box(K.width - 0.1, 0.46, 0.04, 0, by0 + 0.23, bz, PART.brass))
  faceFrame(parts, 0, by0 + 0.23, bz + 0.024, K.width - 0.08, 0.48, 0.022)
  const lampX = (j) => -0.12 + (j - 3.5) * 0.105
  const zf = bz + 0.03
  for (let j = 0; j < 8; j++) {
    bitLamp(parts, 1, 7 - j, lampX(j), by0 + 0.33, zf, 0.026)
    bitLamp(parts, 2, 7 - j, lampX(j), by0 + 0.13, zf, 0.026)
  }
  parts.push(...at(carveText('=', 0.06, 0.012), 0.42, by0 + 0.23, zf))
  bitLamp(parts, 3, 0, 0.57, by0 + 0.23, zf, 0.045)
  // the reading beam on from the mirror down into the read register (lit: it carries the chosen row)
  parts.push(rod(V3(M.x, lay.my, M.z), V3(lampX(7) + 0.07, by0 + 0.33, zf + 0.01), 0.01, PART.lamp, 8))
  // the 8 glass rods from Light Jars (select 2, a bit each), over the sand on brass posts, into the junction box, up to their row of lamps
  const path = lay.rodPath
  const G = D.rodGap
  for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i]
    const b = path[i + 1]
    const dl = Math.hypot(b.lx - a.lx, b.lz - a.lz) || 1
    const nx = -(b.lz - a.lz) / dl
    const nz = (b.lx - a.lx) / dl
    for (let j = 0; j < 8; j++) {
      const o = (j - 3.5) * G
      glassRod(parts, 2, 7 - j, V3(a.lx + nx * o, a.ly, a.lz + nz * o), V3(b.lx + nx * o, b.ly, b.lz + nz * o), 0.006)
    }
  }
  for (const p of path) {
    parts.push(cyl(0.015, 0.02, Math.max(0.02, p.ly - p.ground - 0.02), p.lx, p.ground + (p.ly - p.ground - 0.02) / 2, p.lz, PART.brass, 8))
    parts.push(box(10 * G, 0.012, 10 * G, p.lx, p.ly - 0.012, p.lz, PART.patina)) // its saddle under the rods
  }
  const jn = lay.junction
  parts.push(box(0.2, 0.5, 0.24, jn.lx, 0.25, jn.lz, PART.iron))
  parts.push(box(0.22, 0.03, 0.26, jn.lx, 0.51, jn.lz, PART.brass))
  rivets(parts, V3(jn.lx - 0.07, 0.45, jn.lz + 0.122), V3(jn.lx + 0.07, 0.45, jn.lz + 0.122), 4, 0.007, V3(0, 0, 1))
  for (let j = 0; j < 8; j++) {
    const yy = by0 + 0.13
    glassPath(parts, 2, 7 - j, [V3(jn.lx + (j - 3.5) * 0.018, 0.52, jn.lz), V3(jn.lx + (j - 3.5) * 0.018, yy + (j - 3.5) * 0.012, jn.lz), V3(lampX(0) - 0.05, yy + (j - 3.5) * 0.012, zf + 0.005)], 0.005)
  }
  // its top mirror behind, the engine hall: organ pipes, a flywheel and piston, bellows, gauge (the address), gears, steam, lanterns
  mirrorOnBase(parts, lay, ADDRESSES_MIRROR, openAngle)
  organPipes(parts, -1.55, -1.0, 0.0, -0.75, 5, 1.7, 0.04)
  flywheel(parts, -1.85, 0.6, -0.1, 0.3, AD_FLYWHEEL, AD_PISTON)
  bellows(parts, 1.8, -0.2, AD_BELLOWS, 0.44, 0.4)
  gauge(parts, K.width / 2 - 0.12, K.height + 0.62, K.z - 0.05, 0.06, 2)
  gearTrain(parts, W.width / 2 + 0.12, 0.6, W.z + 0.05, 0.09, 0)
  steamValve(parts, lay.steam[0])
  lanterns(parts, lay)
  return finish(parts)
}

// ── THE CIPHER'S RELAY (Run 13) ─────────────────────────────────────────
// A brass mast on the open sand with a fixed mirror at the branch's height,
// built facing where it sends the branch on (`openAngle`, its own scene
// angle). One still draw; its rim glows while the branch passes.
export function buildRelay(lay, openAngle) {
  const parts = []
  const y = BY() - lay.center.y
  const K = config.beam.cube
  const d = config.branch.mirrorDepth
  stoneBase(parts, 0, 0, 0.62, 0.62, 0.32)
  parts.push(cyl(0.05, 0.07, y - K.size / 2 - 0.32 - 0.1, 0, 0.32 + (y - K.size / 2 - 0.42) / 2, 0, PART.brass, 14))
  parts.push(cyl(0.08, 0.08, 0.04, 0, y - K.size / 2 - 0.12, 0, PART.polished, 14))
  rivets(parts, V3(0.06, 0.5, 0.0), V3(0.06, y - 0.6, 0.0), 10, 0.008, V3(1, 0, 0))
  const s = K.size
  const g = [box(s, s, d * 0.6, 0, 0, -d * 0.2, PART.iron), box(s - 0.1, s - 0.1, 0.012, 0, 0, d * 0.1 + 0.006, PART.polished)]
  for (const sy of [-1, 1]) g.push(box(s, 0.05, d * 0.5, 0, sy * (s / 2 - 0.025), d * 0.15, PART.brass))
  for (const sx of [-1, 1]) g.push(box(0.05, s - 0.1, d * 0.5, sx * (s / 2 - 0.025), 0, d * 0.15, PART.brass))
  g.push(tag(new TorusGeometry(s * 0.47, 0.012, 6, 28).translate(0, 0, d * 0.2), PART.emitter))
  for (const p of g) p.rotateY(openAngle).translate(0, y, 0)
  parts.push(...g)
  parts.push(cyl(0.03, 0.03, 0.1, 0, y + s / 2 + 0.05, 0, PART.polished, 10))
  crest(parts, 0, y + s / 2 + 0.16, 0, 0.08, { tube: 0.007 })
  for (const sy of [-1, 1]) scroll(parts, 0.06, y - 0.5 + sy * 0.12, 0, 0.06, { tube: 0.006, rot: sy > 0 ? 0 : Math.PI })
  return finish(parts)
}

// ── RUN 14: THE PROGRAM MACHINES (lessons 28 to 31) ─────────────────────
// Instructions, Loops, Choices and The Broken Program share these: a
// punched brass ROLL of lines (an organ roll: paper between brass rollers;
// each line its pointer lamp, its carved hex line number, an opcode wheel
// and a number wheel (16 sided brass drums, a hex digit carved on each
// face; a punched wheel carries a brass pin), and 8 lamps showing its
// byte; the carved end stop under the last line), the PIXEL BOARD leaning
// back on its stand (16 glass cells, each with its hex digit carved faint,
// lit as the bot leaves its trail; register A's 4 lamps under it; the
// dock), the little brass PIXEL BOT (a piece sliding over the board), a
// carved TARGET BOARD and a DEMO PLINTH. Selects: levels/program.js SEL_*.

const TAU = Math.PI * 2
const PG = () => config.program
// a small lamp lit while bit `bit` of select `ch` is set (cheaper than act4Parts' bitLamp: 80 of them on The Broken Program's roll)
export function lineLamp(parts, ch, bit, x, y, z, r) {
  parts.push(...showIf([tag(new SphereGeometry(r, 8, 6).scale(1, 1, 0.6).translate(x, y, z), PART.lamp)], ch, 1, bit))
  parts.push(...showIf([tag(new SphereGeometry(r, 8, 6).scale(1, 1, 0.6).translate(x, y, z), PART.lit)], ch, 2, bit))
  parts.push(tag(new TorusGeometry(r * 1.2, r * 0.22, 4, 12).translate(x, y, z + 0.004), PART.polished))
}
// A drum on its upright axle (along y: Run 16, so a digit can be 4.5 cm
// tall on a 16 sided drum: each digit runs along the axle, and the drums
// turn sideways) at (x, y, z) with `faces` sides; labels: [[text, slot,
// dy, h, rotZ, dx], ...] carved on its faces (slot k is turned k / faces
// of the way round: the drum turned by that much shows it to you). Returns its geometries.
function drumGeo(x, y, z, faces, labels, R = PG().wheel.radius) {
  const W = PG().wheel
  const half = Math.PI / faces
  const g = [tag(new CylinderGeometry(R, R, W.length, faces, 1, false, -half).translate(x, y, z), PART.patina)]
  for (const sy of [-1, 1]) g.push(tag(new CylinderGeometry(R, R, 0.008, faces, 1, false, -half).translate(x, y + sy * (W.length / 2 + 0.004), z), PART.polished)) // (Run 19: flush, so they turn inside the housing)
  for (const label of labels) for (const s of drumLabel(faces, R, label)) g.push(s.translate(x, y, z))
  return g
}
// One label carved on a drum's face (the drum's middle at 0, not turned): [text, slot, dy, h, rotZ, dx].
// (Run 19: odometer digits, narrowed (window.condense), so the window shows only the one facing you.)
export function drumLabel(faces, R, [text, slot, dy = 0, h = PG().wheel.digit, rotZ = 0, dx = 0]) {
  const flat = R * Math.cos(Math.PI / faces)
  const narrow = PG().window.condense
  return carveText(text, h, h * 0.16, PART.engrave, 0.006).map((s) => s.scale(narrow, 1, 1).rotateZ(rotZ).translate(dx, dy, flat + 0.002).rotateY((-slot * TAU) / faces))
}
// (Run 19) the step wheels' faces (Choices): each its digit and its arrow
export const stepLabels = () => {
  const S = config.choices.stepLabels
  return STEP_FACES.flatMap(([d, rot], k) => [[d, k, 0, PG().wheel.digit, 0, S.digitX], ['>', k, 0, S.arrow, rot, S.arrowX]])
}
// (Run 19) THE ODOMETER WINDOW: every upright drum (the four program
// machines, the processor, the Workbench: all through programRoll) sits in
// a brass housing back to the roll's face, its faceplate with ONE window
// that shows only the digit facing you (a slight glass shine on it: PART.pane
// draws only its shine). The window's sizes, in the drum's frame (x across,
// y up, z out of the roll; the plate's back face at z = plate from the axle):
// { plate, ww, wh (the window), pw, ph (the plate), face (one face's width) }.
export function drumWindow(faces, R = PG().wheel.radius) {
  const W = PG().wheel
  const D = PG().window
  const face = 2 * R * Math.sin(Math.PI / faces)
  return { plate: R + D.gap, ww: faces <= 4 ? D.stepWidth : D.width, wh: W.digit + D.over, pw: 2 * R + D.margin, ph: W.length + D.margin, face }
}
// The housing round a drum at (x, y, z) (its axle), back to the roll's face at rz.
function drumHousing(parts, x, y, z, rz, faces, R) {
  const D = PG().window
  const H = drumWindow(faces, R)
  const t = D.plate
  const zf = z + H.plate
  const zc = zf + t / 2
  const side = (H.pw - H.ww) / 2
  const cap = (H.ph - H.wh) / 2
  parts.push(box(H.pw, cap, t, x, y + H.wh / 2 + cap / 2, zc, PART.brass))
  parts.push(box(H.pw, cap, t, x, y - H.wh / 2 - cap / 2, zc, PART.brass))
  for (const sx of [-1, 1]) parts.push(box(side, H.wh, t, x + sx * (H.ww / 2 + side / 2), y, zc, PART.brass))
  // its cheeks and caps back to the roll (the drum's other faces hidden)
  const d = zf - rz
  for (const sx of [-1, 1]) parts.push(box(t, H.ph, d, x + sx * (H.pw / 2 - t / 2), y, rz + d / 2, PART.brass))
  for (const sy of [-1, 1]) parts.push(box(H.pw, t, d, x, y + sy * (H.ph / 2 - t / 2), rz + d / 2, PART.patina))
  // the polished bezel round the window, a little proud, and four rivets
  const b = D.bezel
  const zb = zf + t + b / 2
  for (const sy of [-1, 1]) parts.push(box(H.ww + 2 * b, b, b, x, y + sy * (H.wh / 2 + b / 2), zb, PART.polished))
  for (const sx of [-1, 1]) parts.push(box(b, H.wh, b, x + sx * (H.ww / 2 + b / 2), y, zb, PART.polished))
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) parts.push(ball(0.0045, x + sx * (H.pw / 2 - 0.009), y + sy * (H.ph / 2 - 0.009), zf + t, PART.polished, 6))
  // the glass in it: only its shine is drawn (the digit shows through)
  parts.push(box(H.ww, H.wh, 0.0008, x, y, zf + t * 0.5, PART.pane))
}
const HEXES = '0123456789ABCDEF'
// A hex wheel: piece `piece` turns it (digit d shows when turned d / 16 of the way round); only the
// digits it can show are carved (`digits`: a jump's wheel 0 to the end stop, an opcode wheel 1 to 4).
function hexWheel(parts, piece, x, y, z, digits = null) {
  const list = digits ?? [...HEXES].map((_, i) => i)
  parts.push(...asPiece(drumGeo(x, y, z, 16, list.map((d) => [HEXES[d], d])), piece, { pivot: [x, y, z], turn: [0, 1, 0] }))
}
// A punched wheel (still): it shows `digit` (its neighbors either side of it), a brass pin through its top.
function punchedWheel(parts, digit, x, y, z) {
  parts.push(...drumGeo(x, y, z, 16, [-2, -1, 0, 1, 2].map((k) => [HEXES[(digit + k + 16) & 15], k])))
  wheelPin(parts, x, y, z)
}
function wheelPin(parts, x, y, z, ch = -1, bit = 0) {
  const W = PG().wheel
  const py = y + drumWindow(16).ph / 2 + 0.012 // (Run 19: on top of its housing)
  const pz = z + W.radius * 0.55
  const g = [rod(V3(x - W.radius * 0.85, py, pz), V3(x + W.radius * 0.85, py, pz), 0.007, PART.polished, 8), ball(0.013, x + W.radius * 0.85, py, pz, PART.brass, 8)]
  parts.push(...(ch >= 0 ? showIf(g, ch, 1, bit) : g))
}
// A step wheel (Choices): 4 faces, 1, 4, C, F, with a carved arrow beside each (right, down, up, left).
const STEP_FACES = [['1', 0], ['4', -Math.PI / 2], ['C', Math.PI / 2], ['F', Math.PI]]
function stepWheel(parts, piece, x, y, z) {
  const R = config.choices.stepWheel
  parts.push(...asPiece(drumGeo(x, y, z, 4, stepLabels(), R), piece, { pivot: [x, y, z], turn: [0, 1, 0] }))
}

// THE ROLL. lines: [{ op: { piece, value, step }, arg: { ... } }, ...] (a
// piece −1: punched, showing its value). opt: { pins (The Broken Program:
// every wheel a piece, its pins shown by SEL_PUNCHED), numbers (its line
// numbers are buttons, lit while open) }.
export function programRoll(parts, lay, lines, opt = {}) {
  const R = lay.roll
  const G = PG()
  const n = R.n
  const top = R.top + R.pitch * 0.55
  const bottom = R.bottom - 0.02
  const h = top - bottom
  const cx = R.cx
  const hw = R.hw
  // its stand: a carved base, two iron legs, the brass rollers top and bottom, brass cheeks with scrolls
  stoneBase(parts, cx, R.z - 0.08, 2 * hw + 0.2, 0.36, 0.16)
  for (const sx of [-1, 1]) {
    parts.push(box(0.07, bottom - 0.12, 0.08, cx + sx * (hw - 0.12), 0.16 + (bottom - 0.16) / 2, R.z - 0.08, PART.iron))
    parts.push(box(0.035, h + 0.18, 0.16, cx + sx * (hw + 0.02), bottom + h / 2, R.z - 0.05, PART.brass))
    scroll(parts, cx + sx * (hw + 0.05), top + 0.02, R.z - 0.02, 0.07, { flip: sx, tube: 0.007, rot: Math.PI * 0.5 })
  }
  parts.push(box(2 * hw, h, 0.09, cx, bottom + h / 2, R.z - 0.055, PART.iron))
  parts.push(box(2 * hw - 0.05, h - 0.03, 0.006, cx, bottom + h / 2, R.z - 0.007, PART.paper))
  for (const y of [top + 0.05, bottom - 0.05]) {
    parts.push(tag(new CylinderGeometry(0.05, 0.05, 2 * hw + 0.03, 20).rotateZ(Math.PI / 2).translate(cx, y, R.z - 0.03), PART.polished))
    for (const sx of [-1, 1]) parts.push(ball(0.03, cx + sx * (hw + 0.035), y, R.z - 0.03, PART.brass, 10))
  }
  crest(parts, cx, top + 0.16, R.z - 0.04, 0.08, { tube: 0.007 })
  // each line
  const W = G.wheel
  for (let i = 0; i < n; i++) {
    const y = R.lineY(i)
    const z = R.z
    parts.push(box(2 * hw - 0.1, R.pitch * 0.82, 0.004, cx, y, z - 0.002, PART.slot))
    // the pointer lamp (lit while this line runs)
    const px = R.rowX('pointer')
    parts.push(ball(0.017, px, y, z + 0.012, PART.lit, 10))
    parts.push(...showIf([ball(0.022, px, y, z + 0.014, PART.lamp, 10)], SEL_POINTER, 0, i))
    parts.push(tag(new TorusGeometry(0.024, 0.005, 5, 14).translate(px, y, z + 0.012), PART.polished))
    // its number carved (The Broken Program: on a brass button, ringed in light while the line is open)
    const nx = R.rowX('number')
    if (opt.numbers) {
      parts.push(box(0.1, 0.1, 0.025, nx, y, z + 0.012, PART.frame))
      parts.push(...showIf([tag(new TorusGeometry(0.066, 0.008, 5, 20).translate(nx, y, z + 0.02), PART.lamp)], SEL_OPEN, 0, i))
      parts.push(...at(carveText(HEXES[i], 0.055, 0.009), nx, y, z + 0.027))
    } else parts.push(...at(carveText(HEXES[i], 0.055, 0.009), nx, y, z + 0.004))
    // its wheels
    for (const field of ['op', 'arg']) {
      const w = lines[i][field]
      const wx = R.rowX(field)
      parts.push(box(2 * W.radius + 0.03, W.length + 0.03, 0.01, wx, y, z + 0.001, PART.slot))
      if (w.piece < 0) punchedWheel(parts, w.value, wx, y, R.wz)
      else if (w.step) stepWheel(parts, w.piece, wx, y, R.wz)
      else {
        hexWheel(parts, w.piece, wx, y, R.wz, w.digits)
        if (opt.pins) wheelPin(parts, wx, y, R.wz, SEL_PUNCHED, i)
      }
      // (Run 19) its housing: one window, only the digit facing you
      if (w.step) drumHousing(parts, wx, y, R.wz, R.z, 4, config.choices.stepWheel)
      else drumHousing(parts, wx, y, R.wz, R.z, 16, W.radius)
    }
    // its 8 byte lamps
    for (let j = 0; j < 8; j++) lineLamp(parts, lineChannel(i), lineBit(i, j), R.rowX('lamps') + j * G.row.lampGap, y, z + 0.008, 0.017)
  }
  // the carved end stop under the last line: a brass bar and the line count
  const ey = R.lineY(n - 1) - R.pitch * 0.8
  parts.push(box(2 * hw - 0.04, 0.02, 0.03, cx, ey + 0.045, R.z + 0.01, PART.brass))
  parts.push(...at(carveText(HEXES[n], 0.05, 0.009), R.rowX('number'), ey - 0.005, R.z + 0.004))
  parts.push(box(0.5, 0.008, 0.006, R.rowX('lamps') + 0.12, ey - 0.005, R.z + 0.002, PART.carve))
}

// THE PIXEL BOT, at a board's middle (board space: x right, y up, z out of its face), `s` its size.
function botGeo(s = 1) {
  const g = []
  g.push(tag(new CylinderGeometry(0.03 * s, 0.034 * s, 0.012 * s, 16).rotateX(Math.PI / 2).translate(0, 0, 0.008 * s), PART.polished))
  g.push(box(0.044 * s, 0.04 * s, 0.03 * s, 0, 0, 0.03 * s, PART.brass))
  g.push(ball(0.02 * s, 0, 0.006 * s, 0.058 * s, PART.polished, 10))
  g.push(ball(0.008 * s, 0, 0.006 * s, 0.077 * s, PART.lit, 8)) // its eye (it glows: brighter at rest)
  for (const sx of [-1, 1]) g.push(tag(new CylinderGeometry(0.012 * s, 0.012 * s, 0.008 * s, 10).rotateZ(Math.PI / 2).translate(sx * 0.026 * s, -0.012 * s, 0.022 * s), PART.iron))
  g.push(rod(V3(0, 0.022 * s, 0.06 * s), V3(0, 0.05 * s, 0.07 * s), 0.003 * s, PART.brass, 5))
  g.push(ball(0.007 * s, 0, 0.052 * s, 0.071 * s, PART.lit, 6))
  return g
}
// A brass clockwork hornet (Honeycomb's), in board space at (x, y), facing out of the board.
function hornetGeo(x, y, s = 0.75) {
  const g = []
  g.push(ball(0.017 * s, 0.045 * s, 0, 0, PART.polished, 10))
  g.push(ball(0.022 * s, 0, 0, 0, PART.brass, 10))
  g.push(tag(new SphereGeometry(0.022 * s, 12, 8).scale(1.9, 1, 1).translate(-0.055 * s, 0, 0), PART.brass))
  for (const sx of [-0.04, -0.06, -0.08]) g.push(tag(new TorusGeometry(0.019 * s, 0.004 * s, 4, 12).rotateY(Math.PI / 2).translate(sx * s, 0, 0), PART.iron))
  for (const sy of [-1, 1]) g.push(box(0.07 * s, 0.025 * s, 0.003, -0.03 * s, sy * 0.022 * s, 0.02 * s, PART.lanternGlass).rotateZ(sy * 0.35))
  for (const q of g) q.rotateZ(0.6).translate(x, y, 0.035)
  return g
}
// Board space → the scene (a board leaning back by `tilt` with its middle at (x, y, z)).
const onBoard = (list, B, tilt) => {
  for (const g of list) g.rotateX(-tilt).translate(B.x, B.y, B.z)
  return list
}
// THE PIXEL BOARD. B: { x, y, z } its middle; cell; sel: { lit, reg } (reg −1: no register);
// bot: its piece; opt: { hornets: [{ piece, cell }], nest, botSize, stand }.
export function pixelBoard(parts, B, cell, sel, bot, opt = {}) {
  const t = PG().tilt
  const s = cell / PG().cell // (a demo board is smaller)
  const half = 2 * cell + 0.05 * s
  const low = sel.reg >= 0 ? half + 0.11 * s : half
  const bp = []
  // its iron plate in a brass frame, the cells, their grid
  bp.push(box(2 * half, half + low, 0.03 * s, 0, (half - low) / 2, -0.016 * s, PART.iron))
  faceFrame(bp, 0, (half - low) / 2, 0.004, 2 * half + 0.02, half + low + 0.02, 0.02 * s)
  for (let c = 0; c < 16; c++) {
    const u = cellU(c) * cell
    const v = cellV(c) * cell
    bp.push(...showIf([box(cell * 0.86, cell * 0.86, 0.012 * s, u, v, 0.006 * s, PART.lamp)], sel.lit, 1, c))
    bp.push(...showIf([box(cell * 0.86, cell * 0.86, 0.012 * s, u, v, 0.006 * s, PART.lit)], sel.lit, 2, c))
    bp.push(...at(carveText(HEXES[c], cell * 0.34, cell * 0.05, PART.carve, 0.004), u, v, 0.0135 * s))
  }
  for (let k = 0; k <= 4; k++) {
    const o = (k - 2) * cell
    bp.push(box(0.008 * s, 4 * cell + 0.008, 0.016 * s, o, 0, 0.006 * s, PART.brass))
    bp.push(box(4 * cell + 0.008, 0.008 * s, 0.016 * s, 0, o, 0.006 * s, PART.brass))
  }
  // register A: 4 lamps under the board (A's 4 bits, the high one on the left), an A carved by them
  if (sel.reg >= 0) {
    const ry = -half - 0.055 * s
    for (let j = 0; j < 4; j++) lineLamp(bp, sel.reg, 3 - j, (j - 1.5) * 0.06 * s, ry, 0.004, 0.017 * s)
    bp.push(...at(carveText('A', 0.04 * s, 0.007 * s), -0.16 * s, ry, 0.004))
  }
  // the dock: a little brass shelf off its bottom left
  const du = cellU(DOCK) * cell
  const dv = cellV(DOCK) * cell
  bp.push(box(0.075 * s, 0.012 * s, 0.06 * s, du, dv - 0.035 * s, 0.02 * s, PART.brass), box(0.012 * s, 0.05 * s, 0.012 * s, du, dv - 0.06 * s, 0.006 * s, PART.polished))
  // the nest (Choices: cell 0), a ring of woven wood
  if (opt.nest != null) bp.push(tag(new TorusGeometry(cell * 0.36, cell * 0.06, 6, 18).translate(cellU(opt.nest) * cell, cellV(opt.nest) * cell, 0.016 * s), PART.wood))
  parts.push(...onBoard(bp, B, t))
  // the hornets (pieces: the one the bot lands on shakes)
  for (const h of opt.hornets ?? []) {
    const u = cellU(h.cell) * cell
    const v = cellV(h.cell) * cell
    const p = boardPoint(B, t, u, v, 0.035)
    parts.push(...asPiece(onBoard(hornetGeo(u, v), B, t), h.piece, { pivot: [p.x, p.y, p.z], turn: [0, Math.sin(t), Math.cos(t)] }))
  }
  // the bot (its piece slides over the board: along x by its slide, up the board by its slide2)
  parts.push(...asPiece(onBoard(botGeo(opt.botSize ?? 1), B, t), bot, { pivot: [B.x, B.y, B.z], turn: [0, Math.sin(t), Math.cos(t)], slide: [1, 0, 0] }))
  // its stand
  if (opt.stand !== false) {
    const foot = boardPoint(B, t, 0, -low, -0.03)
    stoneBase(parts, B.x, B.z - 0.1, 0.62, 0.46, 0.14)
    parts.push(box(0.09, foot.y - 0.14, 0.09, B.x, 0.14 + (foot.y - 0.14) / 2, foot.z - 0.03, PART.iron))
    parts.push(box(0.4, 0.05, 0.12, B.x, foot.y - 0.02, foot.z - 0.03, PART.brass))
    for (const sx of [-1, 1]) scroll(parts, B.x + sx * 0.12, foot.y - 0.12, foot.z + 0.02, 0.06, { flip: sx, tube: 0.006, rot: Math.PI * 0.5 })
  }
}
const boardPoint = (B, t, u, v, h) => ({ x: B.x + u, y: B.y + v * Math.cos(t) + h * Math.sin(t), z: B.z - v * Math.sin(t) + h * Math.cos(t) })
// THE TARGET BOARD: a carved stone slab on its plinth: labels { cell: text } carved in their cells, filled (cells carved solid), arrow ([from, to]).
function targetBoard(parts, T, labels = {}, filled = [], arrow = null) {
  const c = T.cell
  const stand = PG().targetStand
  const half = 2 * c + 0.05
  stoneBase(parts, T.x, T.z, 0.5, 0.34, 0.16)
  parts.push(box(0.34, stand - 0.16, 0.2, T.x, 0.16 + (stand - 0.16) / 2, T.z, PART.stone))
  parts.push(box(0.42, 0.04, 0.26, T.x, stand, T.z, PART.brass))
  parts.push(cyl(0.035, 0.045, T.y - half - stand, T.x, stand + (T.y - half - stand) / 2, T.z, PART.brass, 10))
  const z = T.z + 0.05
  parts.push(box(2 * half, 2 * half, 0.06, T.x, T.y, z, PART.stone))
  plaqueFrame(parts, T.x, T.y, z + 0.032, 2 * half + 0.03, 2 * half + 0.03, 0.02)
  const f = z + 0.033
  for (let k = 0; k <= 4; k++) {
    const o = (k - 2) * c
    parts.push(box(0.005, 4 * c, 0.006, T.x + o, T.y, f + 0.003, PART.carve), box(4 * c, 0.005, 0.006, T.x, T.y + o, f + 0.003, PART.carve))
  }
  for (const cell of filled) parts.push(box(c * 0.78, c * 0.78, 0.006, T.x + cellU(cell) * c, T.y + cellV(cell) * c, f + 0.004, PART.engrave))
  for (const [cell, text] of Object.entries(labels)) parts.push(...at(carveText(text, c * PG().targetDigit, c * PG().targetDigit * 0.16), T.x + cellU(+cell) * c, T.y + cellV(+cell) * c, f + 0.004)) // (Run 16: 9 cm, were 4.3)
  if (arrow) {
    const [a, b] = arrow
    const ay = T.y + cellV(a) * c + c * 0.36
    const ax = T.x + cellU(a) * c
    const bx = T.x + cellU(b) * c
    parts.push(stroke(ax, ay, bx + 0.012, ay, 0.008, 0.006, PART.engrave).translate(0, 0, f + 0.005))
    parts.push(...at(carveText(bx < ax ? '<' : '>', c * 0.3, 0.008), bx + (bx < ax ? 0.01 : -0.01), ay, f + 0.005))
  }
}
// THE DEMO PLINTH: a stone plinth with a small board (its own bot), and a brass plate carved with its program (a pointer lamp by each line).
function demoPlinth(parts, lay, prog, bot) {
  const D = lay.demo
  stoneBase(parts, D.x, D.z, 0.66, 0.48, 0.16)
  parts.push(box(0.56, D.y - 0.16, 0.38, D.x, 0.16 + (D.y - 0.16) / 2, D.z, PART.stone))
  parts.push(box(0.62, 0.04, 0.44, D.x, D.y, D.z, PART.brass))
  for (const sx of [-1, 1]) scroll(parts, D.x + sx * 0.25, D.y - 0.12, D.z + 0.2, 0.05, { flip: -sx, tube: 0.005, rot: Math.PI * 0.5 })
  const c = lay.demo.cell
  const b = { x: D.x + 0.12, y: D.y + 2 * c + 0.06, z: D.z }
  pixelBoard(parts, b, c, { lit: SEL_DEMO, reg: -1 }, bot, { botSize: c / PG().cell, stand: false })
  const px = D.x - 0.19
  const py = D.y + 0.2
  const pz = D.z + 0.03
  parts.push(box(0.15, 0.34, 0.025, px, py, pz, PART.brass), box(0.008, 0.34, 0.03, px + 0.08, py, pz, PART.polished))
  for (let k = 0; k < prog.length; k++) {
    const y = py + 0.12 - k * 0.08
    parts.push(...at(carveText(HEXES[prog[k] >> 4] + HEXES[prog[k] & 15], 0.032, 0.006), px + 0.015, y, pz + 0.014))
    parts.push(...showIf([ball(0.011, px - 0.05, y, pz + 0.015, PART.lamp, 8)], SEL_DEMO_POINTER, 0, k))
    parts.push(ball(0.008, px - 0.05, y, pz + 0.013, PART.lit, 8))
  }
}
// The engine hall round a program machine: organ pipes, bellows, a flywheel and its piston, gauges, gears, steam, lanterns.
function programHall(parts, lay, pc) {
  const H = PG().hall
  const [x0, x1, z, n, h] = H.pipes
  organPipes(parts, x0, x1, 0, z, n, h, 0.045)
  bellows(parts, H.bellows[0], H.bellows[1], pc.bellows, 0.48, 0.4)
  flywheel(parts, H.flywheel[0], 0.6, H.flywheel[1], H.flywheel[2], pc.flywheel, pc.piston)
  const R = lay.roll
  gauge(parts, R.cx + R.hw - 0.12, R.top + R.pitch * 0.55 + 0.17, R.z - 0.02, 0.06, 2)
  gearTrain(parts, lay.board.x + 0.36, 0.55, lay.board.z - 0.02, 0.08, 0)
  steamValve(parts, lay.steam[0])
  lanterns(parts, lay)
}
// every line of a wheel level's roll: its opcode punched, its number punched or a wheel (pieces in WHEELS order)
export function rollLines(base, wheels, pieces) {
  return Array.from(base, (b, i) => {
    const w = wheels.findIndex((q) => q.line === i)
    return { op: { piece: -1, value: b >> 4 }, arg: w < 0 ? { piece: -1, value: b & 15 } : { piece: pieces[w], step: !!wheels[w].step, digits: wheels[w].faces } }
  })
}

// ── LESSON 28, INSTRUCTIONS ─────────────────────────────────────────────
export const INSTR_PIECES = { wheels: [0, 1, 2, 3, 4], bot: 5, demoBot: 6, bellows: 7, flywheel: 8, piston: 9, mirror: 10 }
export function buildInstructions(lay, openAngle) {
  const P = INSTR_PIECES
  const parts = []
  programRoll(parts, lay, rollLines(IN.level.programOf([0, 0, 0, 0, 0]), IN.WHEELS, P.wheels))
  pixelBoard(parts, lay.board, PG().cell, { lit: SEL_TRAIL, reg: SEL_REG }, P.bot)
  targetBoard(parts, lay.target, Object.fromEntries(IN.STEPS.map((c, k) => [c, String(k + 1)])))
  demoPlinth(parts, lay, IN.DEMO, P.demoBot)
  mirrorOnBase(parts, lay, P.mirror, openAngle)
  programHall(parts, lay, P)
  return finish(parts)
}

// ── LESSON 29, LOOPS ────────────────────────────────────────────────────
export const LOOPS_PIECES = { wheels: [0, 1, 2, 3], bot: 4, bead: 5, bellows: 6, flywheel: 7, piston: 8, mirror: 9 }
export function buildLoops(lay, openAngle) {
  const P = LOOPS_PIECES
  const M = config.loops.mirrorRing
  const parts = []
  programRoll(parts, lay, rollLines(LP.level.programOf([0, 0, 0, 0]), LP.WHEELS, P.wheels))
  pixelBoard(parts, lay.board, PG().cell, { lit: SEL_TRAIL, reg: SEL_REG }, P.bot)
  targetBoard(parts, lay.target, Object.fromEntries(LP.CYCLE.map((c, k) => [c, String(k + 1)])), [], [LP.CYCLE[LP.CYCLE.length - 1], LP.CYCLE[0]])
  mirrorOnBase(parts, lay, P.mirror, openAngle)
  // the ring of small mirrors round the top mirror, on two brass arms, and the bead of light running round it once solved
  const mx = lay.mirror.lx
  const mz = lay.mirror.lz
  const ry = BY() - M.below
  parts.push(tag(new TorusGeometry(M.radius, 0.016, 8, 48).rotateX(Math.PI / 2).translate(mx, ry, mz), PART.brass))
  for (let k = 0; k < M.mirrors; k++) {
    const a = (k / M.mirrors) * TAU
    const x = mx + Math.sin(a) * M.radius
    const z = mz + Math.cos(a) * M.radius
    parts.push(box(0.07, 0.07, 0.008, 0, 0, 0, PART.polished).rotateY(a + Math.PI / 4).translate(x, ry + 0.055, z))
    parts.push(box(0.08, 0.012, 0.016, 0, 0, 0, PART.brass).rotateY(a + Math.PI / 4).translate(x, ry + 0.018, z))
  }
  for (const sx of [-1, 1]) parts.push(rod(V3(mx, ry - 0.25, mz), V3(mx + sx * M.radius, ry, mz), 0.01, PART.brass, 6))
  parts.push(...asPiece([ball(0.022, mx + M.radius, ry + 0.03, mz, PART.lit, 10)], P.bead, { pivot: [mx, ry, mz], turn: [0, 1, 0] }))
  programHall(parts, lay, P)
  return finish(parts)
}

// ── LESSON 30, CHOICES ──────────────────────────────────────────────────
export const CHOICES_PIECES = { wheels: [0, 1, 2, 3], bot: 4, demoBot: 5, hornets: [6, 7, 8, 9, 10, 11, 12], shutter: 13, bellows: 14, flywheel: 15, piston: 16, mirror: 17 }
export function buildChoices(lay, mirrorAngle) {
  const P = CHOICES_PIECES
  const C = config.choices
  const S = C.shutter
  const F = C.frame
  const parts = []
  programRoll(parts, lay, rollLines(CH.level.programOf([0, 0, 0, 0]), CH.WHEELS, P.wheels))
  pixelBoard(parts, lay.board, PG().cell, { lit: SEL_TRAIL, reg: SEL_REG }, P.bot, { nest: CH.NEST, hornets: CH.HORNET_CELLS.map((cell, k) => ({ cell, piece: P.hornets[k] })) })
  demoPlinth(parts, lay, CH.DEMO, P.demoBot)
  // the great iron shutter in the branch, in its riveted iron frame (the posts reach over the branch: it passes between them)
  stoneBase(parts, 0, S.z, 2 * F.x + 0.5, 0.6, 0.3)
  for (const sx of [-1, 1]) {
    const x = sx * F.x
    parts.push(box(0.16, F.top - 0.3, 0.2, x, 0.3 + (F.top - 0.3) / 2, S.z, PART.iron))
    parts.push(box(0.03, F.top - 0.5, 0.06, x - sx * 0.09, 0.3 + (F.top - 0.3) / 2, S.z, PART.polished))
    rivets(parts, V3(x, 0.45, S.z + 0.101), V3(x, F.top - 0.15, S.z + 0.101), 18, 0.009, V3(0, 0, 1))
    parts.push(box(0.22, 0.07, 0.26, x, 0.33, S.z, PART.brass))
    scroll(parts, x + sx * 0.13, F.top - 0.45, S.z + 0.05, 0.12, { flip: sx, tube: 0.009, rot: Math.PI * 0.5 })
  }
  parts.push(box(2 * F.x + 0.34, 0.16, 0.26, 0, F.top, S.z, PART.iron))
  rivets(parts, V3(-F.x, F.top, S.z + 0.135), V3(F.x, F.top, S.z + 0.135), 12, 0.009, V3(0, 0, 1))
  crest(parts, 0, F.top + 0.12, S.z + 0.04, 0.1, { tube: 0.008 })
  const by = BY()
  const g = [box(S.width, S.height, S.depth, 0, by, S.z, PART.iron)]
  for (const sy of [-1, 0, 1]) g.push(box(S.width + 0.02, 0.04, S.depth + 0.02, 0, by + sy * (S.height / 2 - 0.05), S.z, PART.brass))
  rivets(g, V3(-S.width / 2 + 0.06, by + S.height / 2 - 0.12, S.z + S.depth / 2), V3(S.width / 2 - 0.06, by + S.height / 2 - 0.12, S.z + S.depth / 2), 9, 0.009, V3(0, 0, 1))
  rivets(g, V3(-S.width / 2 + 0.06, by - S.height / 2 + 0.12, S.z + S.depth / 2), V3(S.width / 2 - 0.06, by - S.height / 2 + 0.12, S.z + S.depth / 2), 9, 0.009, V3(0, 0, 1))
  g.push(tag(new CylinderGeometry(0.075, 0.075, 0.02, 18).rotateX(Math.PI / 2).translate(0, by, S.z + S.depth / 2 + 0.01), PART.emitter))
  g.push(tag(new TorusGeometry(0.09, 0.013, 6, 18).translate(0, by, S.z + S.depth / 2 + 0.02), PART.polished))
  parts.push(...asPiece(g, P.shutter, { slide: [0, 1, 0] }))
  mirrorOnBase(parts, lay, P.mirror, mirrorAngle)
  programHall(parts, lay, P)
  return finish(parts)
}

// ── LESSON 31, THE BROKEN PROGRAM ───────────────────────────────────────
export const BROKEN_PIECES = { wheels: Array.from({ length: 20 }, (_, i) => i), bot: 20, bellows: 21, flywheel: 22, piston: 23, mirror: 24 }
export function buildBroken(lay, openAngle) {
  const P = BROKEN_PIECES
  const parts = []
  const lines = Array.from({ length: BP.LINES }, (_, i) => ({ op: { piece: P.wheels[i], digits: BP.OPS }, arg: { piece: P.wheels[BP.LINES + i] } }))
  programRoll(parts, lay, lines, { pins: true, numbers: true })
  pixelBoard(parts, lay.board, PG().cell, { lit: SEL_TRAIL, reg: SEL_REG }, P.bot)
  targetBoard(parts, lay.target, {}, BP.E)
  mirrorOnBase(parts, lay, P.mirror, openAngle)
  programHall(parts, lay, P)
  return finish(parts)
}

// ── THE GATE'S RECEIVER (Run 14) ────────────────────────────────────────
// A brass ring round the Gate column at the branch's height, a glass band
// between its two rims (it glows when the branch lands: the receiver's
// glass), brass brackets round it. Built round the Gate's middle.
export function buildGateRing(lay) {
  // (Run 18) a slim brass band round the column with a narrow glass strip
  // in it (no bright red tube): the strip glows warm red only where the
  // branch lands (BranchExtras.jsx Receiver: uEmitAt), softly
  const R = config.gateReceiver
  const y = BY() - lay.center.y
  const parts = []
  parts.push(tag(new CylinderGeometry(R.radius, R.radius, R.band, 96, 1, true).translate(0, y, 0), PART.brass))
  parts.push(tag(new CylinderGeometry(R.radius - 0.02, R.radius - 0.02, R.band, 96, 1, true).translate(0, y, 0), PART.patina))
  for (const sy of [-1, 1]) parts.push(tag(new TorusGeometry(R.radius, R.lip, 6, 96).rotateX(Math.PI / 2).translate(0, y + (sy * R.band) / 2, 0), PART.polished))
  parts.push(tag(new CylinderGeometry(R.radius + R.strip.out, R.radius + R.strip.out, R.strip.height, 96, 1, true).translate(0, y, 0), PART.emitter))
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * TAU
    for (const sy of [-1, 1]) parts.push(ball(R.lip * 0.9, Math.sin(a) * (R.radius + 0.004), y + sy * (R.band / 2 - R.lip * 2.2), Math.cos(a) * (R.radius + 0.004), PART.polished, 6))
  }
  // (Run 19) its mount: four fluted brass struts up from the collar at the column's foot
  gateRingMount(parts, lay, y)
  return finish(parts)
}

// (Run 19) THE RING'S MOUNT, in the world (the Gate's middle, y up from
// the sand there): each strut { bearing (degrees), foot, top } (meters). The
// tests check them against the beams and the processor's rods.
export function gateRingStruts() {
  const R = config.gateReceiver
  const M = R.mount
  const y = BY()
  return M.bearings.map((b, i) => {
    const a = (b * Math.PI) / 180
    const at = (r, h) => ({ x: Math.sin(a) * r, y: h, z: -Math.cos(a) * r })
    return { i, bearing: b, foot: at(M.foot, M.plinth), top: at(R.radius + R.lip + M.radius + 0.004, y - R.band / 2 - 0.01), cable: i === M.cable }
  })
}
// A fluted rod along y (its flutes: every other side of a 2 × flutes sided cylinder sunk in by flute).
function fluted(r, len, flutes, depth, part) {
  const g = new CylinderGeometry(r, r, len, flutes * 2, 1, false)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    const z = p.getZ(i)
    const rr = Math.hypot(x, z)
    if (rr < 1e-6) continue
    const k = Math.round((Math.atan2(x, z) / TAU) * flutes * 2 + flutes * 4) % 2 === 1 ? 1 - depth : 1
    p.setX(i, x * k)
    p.setZ(i, z * k)
  }
  g.computeVertexNormals()
  return tag(g, part)
}
function gateRingMount(parts, lay, y) {
  const R = config.gateReceiver
  const M = R.mount
  const base = lay.center.y
  for (const s of gateRingStruts()) {
    // built in the strut's own frame (the column's axis at x = z = 0, the strut out along +z), then turned to its bearing (and back by the ring's own turn)
    const g = []
    const zf = M.foot
    const zt = Math.hypot(s.top.x, s.top.z)
    const y0 = M.plinth + 0.05
    const y1 = s.top.y - base
    const len = y1 - y0
    const lean = Math.atan2(zf - zt, len)
    const zAt = (h) => zf + ((h - y0) / len) * (zt - zf)
    // its plinth on the sand (carved stone, a brass shoe)
    g.push(box(0.17, M.plinth, 0.17, 0, M.plinth / 2, zf, PART.stone))
    g.push(box(0.19, 0.03, 0.19, 0, M.plinth - 0.015, zf, PART.brass))
    g.push(cyl(0.062, 0.07, 0.05, 0, M.plinth + 0.025, zf, PART.polished, 14))
    // the fluted strut, a polished collar at each end
    g.push(fluted(M.radius, len, M.flutes, M.flute, PART.brass).rotateX(-lean).translate(0, (y0 + y1) / 2, (zf + zt) / 2))
    for (const h of [y0 + 0.02, y1 - 0.03]) g.push(tag(new TorusGeometry(M.radius * 1.12, 0.007, 6, 18).rotateX(Math.PI / 2).translate(0, h, zAt(h)), PART.polished))
    // a small gear pair on its outer face
    const gy = M.gearAt
    const tmp = []
    gear(tmp, 0, gy, zAt(gy) + M.radius + 0.012, M.gear, 14, 0.018, -1, PART.polished)
    gear(tmp, 0, gy + M.gear + 0.036, zAt(gy + M.gear) + M.radius + 0.012, 0.044, 9, 0.016, -1, PART.brass)
    g.push(...tmp)
    // a turnbuckle: its barrel (a slot through it), hex nuts each end
    const T = M.turnbuckle
    const ty = M.turnbuckleAt
    g.push(cyl(T.radius, T.radius, T.length, 0, ty, zAt(ty), PART.brass, 16))
    g.push(box(0.026, T.length * 0.62, 0.012, 0, ty, zAt(ty) + T.radius - 0.004, PART.iron))
    for (const sy of [-1, 1]) g.push(cyl(T.radius * 0.95, T.radius * 0.95, 0.034, 0, ty + sy * (T.length / 2 + 0.017), zAt(ty), PART.polished, 6))
    // the riveted clamp round the ring where it meets it (a short brass arc over the band, a plate down to the strut)
    const half = M.clamp / R.radius
    const rc = R.radius + R.lip + 0.01
    g.push(tag(new CylinderGeometry(rc, rc, R.band + 0.06, 8, 1, true, -half, 2 * half).translate(0, y, 0), PART.brass))
    g.push(tag(new CylinderGeometry(rc + 0.006, rc + 0.006, 0.012, 8, 1, true, -half, 2 * half).translate(0, y + R.band / 2 + 0.024, 0), PART.polished))
    g.push(tag(new CylinderGeometry(rc + 0.006, rc + 0.006, 0.012, 8, 1, true, -half, 2 * half).translate(0, y - R.band / 2 - 0.024, 0), PART.polished))
    for (const ax of [-1, 1]) for (const sy of [-1, 1]) {
      const a = ax * half * 0.7
      g.push(ball(0.008, Math.sin(a) * (rc + 0.004), y + sy * (R.band / 2 + 0.008), Math.cos(a) * (rc + 0.004), PART.polished, 6))
    }
    g.push(box(0.07, 0.09, 0.012, 0, y1 - 0.02, zt + 0.004, PART.brass))
    // a thin cable runs up one strut to the ring, clipped on
    if (s.cable) {
      const cx = M.radius + 0.022
      g.push(rod(V3(cx, 0.02, zf + 0.09), V3(cx, y0, zf + 0.012), 0.007, PART.iron, 6))
      g.push(rod(V3(cx, y0, zf + 0.012), V3(cx, y - R.band / 2 - 0.03, zt + 0.012), 0.007, PART.iron, 6))
      for (let h = y0 + 0.3; h < y1 - 0.2; h += 0.45) g.push(tag(new TorusGeometry(0.014, 0.004, 4, 10).rotateX(Math.PI / 2).translate(cx, h, zAt(h) + 0.012), PART.polished))
    }
    // turned to its bearing (the strut's +z out along it), and back by the ring's turn (its mesh turns by lay.turn)
    const rot = Math.PI - (s.bearing * Math.PI) / 180 - lay.turn
    for (const q of g) q.rotateY(rot)
    parts.push(...g)
  }
}
