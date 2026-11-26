import { CylinderGeometry, SphereGeometry, TorusGeometry, Vector3 } from 'three'
import config from '../game.config.js'
import { PART, tag } from './switchboardParts.js'
import { ball, box, crest, cyl, gauge, gear, organPipes, plaqueFrame, rivets, rod, scroll, stoneBase } from './ornate.js'
import { asPiece, at, carveText, faceFrame, finish, gearTrain, lanterns, lever, leverSlot, showIf, steamValve, topMirror } from './act2Parts.js'
import { bitLamp, glassPath, glassRod } from './act4Parts.js'
import { PIECE_BELL, PIECE_BELLOWS as CK_BELLOWS, PIECE_FLYWHEEL as CK_FLYWHEEL, PIECE_GOVERNOR, PIECE_HAMMER, PIECE_LAMP, PIECE_PISTON as CK_PISTON, PIECE_WHEEL } from '../levels/clock.js'
import { BITS as JR_BITS, PIECE_BELLOWS as JR_BELLOWS, PIECE_FLYWHEEL as JR_FLYWHEEL, PIECE_LEVER as JR_LEVER, PIECE_PISTON as JR_PISTON } from '../levels/lightJars.js'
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
