import { CylinderGeometry, SphereGeometry, TorusGeometry, Vector3 } from 'three'
import config from '../game.config.js'
import { PART, spin, tag } from './switchboardParts.js'
import { ball, box, crest, cyl, gauge, plaqueFrame, rivets, rod, scroll, stoneBase } from './ornate.js'
import { asPiece, at, carveText, faceFrame, finish, gearTrain, lanterns, lever, leverSlot, showIf, steamValve, topMirror } from './act2Parts.js'
import { GATE_TABLES, tableBit } from '../levels/logic.js'
import { PIECE_CRYSTAL as DR_CRYSTAL, PIECE_DEMO as DR_DEMO, PIECE_DOOR as DR_DOOR } from '../levels/doors.js'
import { CELLS, PIECE_ARM, PIECE_DEMO as PP_DEMO } from '../levels/poppyField.js'
import { KINDS, PIECE_CRADLE, PIECE_DOOR as TS_DOOR, PIECE_LEVER as TS_LEVER, STONES } from '../levels/truthStones.js'

// ACT 4'S SHAPES (Run 12): Doors, Poppy Field, Truth Stones, One Crystal,
// Half Adder and Full Adder. A glass and optics observatory: brass
// telescopes and lens mounts, prisms, armillary rings, glass domes and
// cases, star wheels carved in stone (no words), violet lamps, in the
// shared machine materials with filigree, a live gauge, turning gears, a
// steam valve and two lanterns each. Each is ONE draw (the pieces
// material). Every small logic beam inside a machine (a gate's inputs and
// outputs) is a glowing GLASS ROD of that draw: two copies, lit (shown
// while its select bit is set) and dark glass (while clear), never the
// laser mesh. Scene space: x left to right as you face the machine, y up
// from the sand, z toward you (the way you come in).

const V3 = (x, y, z) => new Vector3(x, y, z)
const BY = () => config.branch.height
const RR = () => config.act4.rod

// ── SHARED BITS ─────────────────────────────────────────────────────────
// A glass rod from a to b on select channel ch's bit: lit violet while set, dark glass while clear.
export function glassRod(parts, ch, bit, a, b, r = RR()) {
  parts.push(...showIf([rod(a, b, r, PART.lamp, 8)], ch, 1, bit))
  parts.push(...showIf([rod(a, b, r * 0.85, PART.lit, 8)], ch, 2, bit))
}
// A rod along a path of points (each a Vector3), with small glass joints.
export function glassPath(parts, ch, bit, pts, r = RR()) {
  for (let i = 0; i + 1 < pts.length; i++) glassRod(parts, ch, bit, pts[i], pts[i + 1], r)
  for (let i = 1; i + 1 < pts.length; i++) {
    const p = pts[i]
    parts.push(...showIf([ball(r * 1.5, p.x, p.y, p.z, PART.lamp, 8)], ch, 1, bit))
    parts.push(...showIf([ball(r * 1.3, p.x, p.y, p.z, PART.lit, 8)], ch, 2, bit))
  }
}
// A rod (or path) shown only while a bit is set on `chLit` (lit) or on `chDark` (dark glass): One Crystal's feeds.
function feedPath(parts, chLit, chDark, bit, pts, r = RR()) {
  for (let i = 0; i + 1 < pts.length; i++) {
    parts.push(...showIf([rod(pts[i], pts[i + 1], r, PART.lamp, 8)], chLit, 1, bit))
    parts.push(...showIf([rod(pts[i], pts[i + 1], r * 0.85, PART.lit, 8)], chDark, 1, bit))
  }
}
// A lamp lit while a select bit is set, dark glass while clear, in a brass ring (facing +z).
export function bitLamp(parts, ch, bit, x, y, z, r = 0.035) {
  parts.push(...showIf([tag(new SphereGeometry(r, 12, 8).scale(1, 1, 0.6).translate(x, y, z), PART.lamp)], ch, 1, bit))
  parts.push(...showIf([tag(new SphereGeometry(r, 12, 8).scale(1, 1, 0.6).translate(x, y, z), PART.lit)], ch, 2, bit))
  parts.push(tag(new TorusGeometry(r * 1.2, r * 0.22, 6, 16).translate(x, y, z + 0.005), PART.polished))
}
// A lamp always lit (on) or dark glass (a carved target), in a brass ring (facing +z).
export function fixedLamp(parts, on, x, y, z, r = 0.035) {
  parts.push(tag(new SphereGeometry(r, 12, 8).scale(1, 1, 0.6).translate(x, y, z), on ? PART.lamp : PART.lit))
  parts.push(tag(new TorusGeometry(r * 1.2, r * 0.22, 6, 16).translate(x, y, z + 0.005), PART.polished))
}
// A lamp shown only while select channel ch equals `value` (a pointer).
function pointerLamp(parts, ch, value, x, y, z, r = 0.016) {
  parts.push(...showIf([tag(new SphereGeometry(r, 8, 6).translate(x, y, z), PART.lamp)], ch, 0, value))
}
// A gate's truth table etched in n small squares (n = 4: 00 01 10 11, or 2: 0 1), lit ones glowing, on a brass plate facing +z.
export function etched(table, n, x, y, z, s = 0.022, part0 = PART.carve) {
  const g = [box(n * s * 1.5 + s * 0.6, s * 1.7, 0.008, x, y, z, PART.brass)]
  for (let k = 0; k < n; k++) {
    const on = n === 4 ? tableBit(table, k) : (table >> (n - 1 - k)) & 1
    g.push(box(s, s, 0.006, x + (k - (n - 1) / 2) * s * 1.5, y, z + 0.006, on ? PART.engrave : part0))
  }
  return g
}
// A glass crystal (a six sided prism standing up, its axis y) of height h, with brass caps.
function crystal(x, y, z, r, h, part = PART.lit) {
  return [
    tag(new CylinderGeometry(r * 0.9, r, h, 6).translate(x, y, z), part),
    tag(new CylinderGeometry(0.0, r * 0.9, h * 0.35, 6).translate(x, y + h / 2 + h * 0.175, z), part),
    tag(new CylinderGeometry(r * 1.12, r * 1.12, 0.014, 6).translate(x, y - h / 2, z), PART.brass),
  ]
}
// A NAND crystal lying across a board (its axis along x), with brass end caps.
function lyingCrystal(x, y, z, r, len) {
  return [
    tag(new CylinderGeometry(r, r, len, 6).rotateZ(Math.PI / 2).translate(x, y, z), PART.lit),
    ...[-1, 1].map((s) => tag(new CylinderGeometry(r * 1.15, r * 1.15, 0.012, 6).rotateZ(Math.PI / 2).translate(x + (s * len) / 2, y, z), PART.brass)),
  ]
}
// An armillary sphere: three crossed brass rings round a polished ball (they turn on spin channel ch), on a short post.
export function armillary(parts, x, y, z, r, ch = -1) {
  const rings = [
    tag(new TorusGeometry(r, r * 0.05, 6, 32).translate(x, y, z), PART.polished),
    tag(new TorusGeometry(r * 0.92, r * 0.045, 6, 32).rotateY(Math.PI / 2).translate(x, y, z), PART.brass),
    tag(new TorusGeometry(r * 0.96, r * 0.04, 6, 32).rotateX(Math.PI / 2).rotateZ(0.41).translate(x, y, z), PART.patina),
  ]
  for (const g of rings) parts.push(ch >= 0 ? spin(g, ch, x, y, z, 0, 1, 0) : g)
  parts.push(ball(r * 0.22, x, y, z, PART.polished, 12))
  parts.push(cyl(r * 0.06, r * 0.08, r * 0.9, x, y - r - r * 0.35, z, PART.brass, 8))
  parts.push(cyl(r * 0.35, r * 0.45, r * 0.12, x, y - r - r * 0.8, z, PART.brass, 14))
}
// A brass telescope on a tripod, its tube aimed up toward the dome.
export function telescope(parts, x, z, h = 1.25, tilt = 0.75, yaw = 0) {
  const top = V3(x, h, z)
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + yaw
    parts.push(rod(top, V3(x + Math.sin(a) * 0.42, 0, z + Math.cos(a) * 0.42), 0.014, PART.brass, 6))
  }
  parts.push(ball(0.045, x, h, z, PART.polished, 10))
  const dir = V3(Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt))
  const a = top.clone().addScaledVector(dir, -0.35)
  const b = top.clone().addScaledVector(dir, 0.6)
  parts.push(rod(a, b, 0.045, PART.brass, 14, 0.065))
  parts.push(rod(top.clone().addScaledVector(dir, 0.05), top.clone().addScaledVector(dir, 0.25), 0.072, PART.polished, 14))
  parts.push(rod(b, b.clone().addScaledVector(dir, 0.04), 0.075, PART.polished, 14))
  parts.push(rod(a.clone().addScaledVector(dir, -0.08), a, 0.025, PART.polished, 10))
}
// A star wheel carved in stone: a stone disc facing +z with an eight pointed star and a ring carved in it.
export function starWheel(parts, x, y, z, r) {
  parts.push(tag(new CylinderGeometry(r, r, 0.04, 28).rotateX(Math.PI / 2).translate(x, y, z), PART.stone))
  parts.push(tag(new TorusGeometry(r * 0.86, r * 0.035, 4, 28).translate(x, y, z + 0.02), PART.carve))
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2
    const len = k % 2 ? r * 0.5 : r * 0.78
    parts.push(box(r * 0.06, len, 0.01, 0, len / 2, 0, PART.carve).rotateZ(a).translate(x, y, z + 0.021))
  }
  parts.push(ball(r * 0.09, x, y, z + 0.02, PART.polished, 8))
}
// A glass dome on a brass ring, its finial on top.
export function glassDome(parts, x, y, z, r) {
  parts.push(tag(new SphereGeometry(r, 18, 7, 0, Math.PI * 2, 0, Math.PI / 2).translate(x, y, z), PART.lit))
  parts.push(tag(new TorusGeometry(r, r * 0.06, 6, 24).rotateX(Math.PI / 2).translate(x, y, z), PART.brass))
  parts.push(ball(r * 0.1, x, y + r + r * 0.06, z, PART.polished, 8))
}
// A lens mount: a polished ring holding a glass disc (facing +z): an emitter or a socket.
function lensMount(parts, x, y, z, r) {
  parts.push(tag(new TorusGeometry(r, r * 0.2, 6, 18).translate(x, y, z), PART.polished))
  parts.push(tag(new CylinderGeometry(r * 1.25, r * 1.25, 0.02, 18).rotateX(Math.PI / 2).translate(x, y, z - 0.015), PART.brass))
}
// the top mirror on its own small stone base, with its post
function mirrorOnBase(parts, lay, piece, angle, crystalTop = false) {
  stoneBase(parts, lay.mirror.lx, lay.mirror.lz, 0.34, 0.34, 0.18)
  topMirror(parts, lay, piece, angle, 0.18, crystalTop)
}

// ── LESSON 17, DOORS ────────────────────────────────────────────────────
// pieces 0..2 the socket crystals, 3, 4 the doors, 5 the fixed mirror,
// 6..8 the demo crystals. selects: see levels/doors.js.
export const DOORS_MIRROR = 5
export function buildDoors(lay, mirrorAngle) {
  const D = config.doors
  const parts = []
  const hw = lay.hw
  const fz = D.frameZ
  const H = D.height
  // the carved step under the doors; on its face the target row (left) and the live row (right)
  stoneBase(parts, 0, fz, D.width + 0.9, 0.7, D.sill)
  const face = fz + 0.29 + 0.004
  const rowX = (row, k) => D.rows.x + (row ? 0.33 : -0.33) + (k - 1.5) * D.rows.gap
  parts.push(box(1.12, 0.17, 0.01, D.rows.x, D.rows.y, face - 0.002, PART.slot))
  faceFrame(parts, D.rows.x, D.rows.y, face, 1.16, 0.2, 0.02)
  for (let k = 0; k < 4; k++) {
    fixedLamp(parts, tableBit(0b0010, k) === 1, rowX(0, k), D.rows.y, face + 0.01, 0.028)
    bitLamp(parts, 2, 3 - k, rowX(1, k), D.rows.y, face + 0.01, 0.028)
    for (const row of [0, 1]) pointerLamp(parts, 4, k, rowX(row, k), D.rows.y + 0.065, face + 0.01, 0.01)
  }
  parts.push(...at(carveText('=', 0.06, 0.012), D.rows.x, D.rows.y, face + 0.008))
  for (const sx of [-1, 1]) starWheel(parts, sx * (hw + 0.2), D.sill * 0.55, fz + 0.355, 0.12)
  // the brass observatory frame: two posts, polished capitals, the lintel, a glass dome with an armillary inside
  for (const sx of [-1, 1]) {
    const x = sx * (hw + 0.13)
    parts.push(box(0.16, D.frameTop - D.sill, 0.2, x, D.sill + (D.frameTop - D.sill) / 2, fz, PART.brass))
    parts.push(box(0.2, 0.06, 0.24, x, D.sill + 0.03, fz, PART.polished))
    parts.push(box(0.2, 0.06, 0.24, x, H + 0.05, fz, PART.polished))
    parts.push(ball(0.07, x, D.frameTop + 0.06, fz, PART.polished, 12))
    rivets(parts, V3(x, D.sill + 0.2, fz + 0.101), V3(x, H - 0.1, fz + 0.101), 12, 0.009, V3(0, 0, 1))
    scroll(parts, sx * (hw + 0.24), H - 0.4, fz + 0.05, 0.13, { flip: sx, tube: 0.01, rot: Math.PI * 0.5 })
  }
  parts.push(box(D.width + 0.42, 0.14, 0.22, 0, H + 0.12, fz, PART.brass))
  parts.push(box(D.width + 0.38, 0.03, 0.02, 0, H + 0.12, fz + 0.115, PART.frame))
  crest(parts, 0, H + 0.24, fz + 0.06, 0.1, { tube: 0.008 })
  glassDome(parts, 0.55, H + 0.19, fz, 0.2)
  armillary(parts, 0.55, H + 0.38, fz, 0.1, 3)
  glassDome(parts, -0.55, H + 0.19, fz, 0.2)
  telescopeStub(parts, -0.55, H + 0.3, fz)
  // the doors (pieces 3, 4): brass stiles and rails round tall glass panes, each on its outer hinge; the glass eye at their meeting edge
  const dz = D.depth
  for (const sx of [-1, 1]) {
    const g = []
    const x0 = sx * hw // the hinge side
    const xm = sx * hw * 0.5
    const h = H - D.sill
    const y0 = D.sill
    g.push(box(hw - 0.02, h - 0.02, 0.025, xm, y0 + h / 2, fz, PART.lit))
    for (const x of [x0 - sx * 0.04, sx * 0.03]) g.push(box(0.07, h, dz, x, y0 + h / 2, fz, PART.brass))
    for (const y of [y0 + 0.05, y0 + h * 0.36, y0 + h * 0.72, y0 + h - 0.05]) g.push(box(hw, 0.06, dz, xm, y, fz, PART.brass))
    g.push(box(0.025, h - 0.1, dz * 0.7, xm, y0 + h / 2, fz, PART.polished))
    g.push(tag(new TorusGeometry(0.16, 0.012, 6, 24).translate(xm, y0 + h * 0.54, fz + dz / 2), PART.polished))
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2
      g.push(ball(0.012, xm + Math.sin(a) * 0.16, y0 + h * 0.54 + Math.cos(a) * 0.16, fz + dz / 2 + 0.01, PART.brass, 6))
    }
    g.push(ball(0.035, sx * 0.09, y0 + h * 0.45, fz + dz / 2 + 0.03, PART.polished, 10)) // a knob
    if (sx > 0) {
      // the glass eye the branch strikes (it glows red while the branch ends here)
      g.push(tag(new CylinderGeometry(0.075, 0.075, 0.02, 18).rotateX(Math.PI / 2).translate(0.02, BY(), fz + dz / 2 + 0.03), PART.emitter))
      g.push(tag(new TorusGeometry(0.09, 0.013, 6, 18).translate(0.02, BY(), fz + dz / 2 + 0.04), PART.polished))
    }
    parts.push(...asPiece(g, DR_DOOR + (sx > 0 ? 1 : 0), { pivot: [x0, 0, fz], turn: [0, 1, 0] }))
    for (const y of [D.sill + 0.4, H - 0.4]) parts.push(cyl(0.035, 0.035, 0.2, x0, y, fz, PART.polished, 10)) // hinge knuckles
  }
  // the fixed mirror behind the doors
  mirrorOnBase(parts, lay, DOORS_MIRROR, mirrorAngle)
  // the console: carved stone, its brass board with the A and B emitters, the three crystal sockets and their glass rods
  const C = D.console
  const B = D.board
  const zf = lay.boardZ + 0.03 // the board's face
  stoneBase(parts, C.x, C.z, C.width + 0.1, C.depth + 0.1, 0.16)
  parts.push(box(C.width, C.height - 0.16, C.depth, C.x, 0.16 + (C.height - 0.16) / 2, C.z, PART.stone))
  parts.push(box(C.width + 0.08, 0.05, C.depth + 0.08, C.x, C.height + 0.025, C.z, PART.stone))
  starWheel(parts, C.x, C.height * 0.5, C.z + C.depth / 2 + 0.004, 0.2)
  parts.push(box(C.width - 0.08, B.height, 0.04, C.x, C.height + B.height / 2, lay.boardZ, PART.brass))
  faceFrame(parts, C.x, C.height + B.height / 2, zf - 0.008, C.width - 0.06, B.height + 0.02, 0.03)
  for (const sx of [-1, 1]) scroll(parts, C.x + sx * (C.width / 2 - 0.08), C.height + B.height + 0.05, lay.boardZ, 0.07, { flip: -sx, tube: 0.007, rot: Math.PI * 0.5 })
  const ex = C.x + B.emitX
  const mid = (B.rodA + B.rodB) / 2
  const [sA, sB, sJ] = lay.sockets
  for (const [y, bit] of [[B.rodA, 0], [B.rodB, 1]]) {
    lensMount(parts, ex, y, zf, 0.04)
    bitLamp(parts, 1, bit, ex, y, zf + 0.01, 0.026)
    glassRod(parts, 1, bit, V3(ex + 0.05, y, zf + 0.02), V3(sA.lx - 0.07, y, zf + 0.02))
  }
  // after their crystals, into the join
  glassPath(parts, 1, 2, [V3(sA.lx + 0.07, B.rodA, zf + 0.02), V3(sJ.lx - 0.16, B.rodA, zf + 0.02), V3(sJ.lx - 0.07, mid + 0.04, zf + 0.02)])
  glassPath(parts, 1, 3, [V3(sB.lx + 0.07, B.rodB, zf + 0.02), V3(sJ.lx - 0.16, B.rodB, zf + 0.02), V3(sJ.lx - 0.07, mid - 0.04, zf + 0.02)])
  // the door's output: out of the join, down the console's back and over the sand into the live row
  const ox = C.x + C.width / 2 - 0.12
  const bz = C.z - C.depth / 2 - 0.03
  const liveEnd = D.rows.x + 0.33 + 2.2 * D.rows.gap
  glassPath(parts, 1, 4, [V3(sJ.lx + 0.07, mid, zf + 0.02), V3(ox, mid, zf + 0.02), V3(ox, C.height + 0.03, zf + 0.02), V3(ox, C.height + 0.03, bz), V3(ox, 0.05, bz), V3(liveEnd + 0.06, 0.05, face + 0.06), V3(liveEnd + 0.06, D.rows.y, face + 0.06), V3(liveEnd, D.rows.y, face + 0.02)])
  bitLamp(parts, 1, 4, ox, mid + 0.09, zf + 0.01, 0.022)
  // the three socket crystals (pieces 0..2): A's and B's clear glass or NOT (etched 01 / 10), the join AND or OR (0001 / 0111)
  lay.sockets.forEach((s, i) => {
    lensMount(parts, s.lx, s.ly, zf, 0.075)
    const cr = crystal(s.lx, s.ly, s.lz, 0.045, 0.13)
    const plate = (t, n) => etched(t, n, s.lx, s.ly - 0.12, s.lz + 0.03, 0.016)
    // bit (2 − i) of select 3: set = NOT (or OR for the join)
    const off = i < 2 ? plate(0b01, 2) : plate(GATE_TABLES[0], 4)
    const on = i < 2 ? plate(0b10, 2) : plate(GATE_TABLES[1], 4)
    if (i < 2) on.push(tag(new TorusGeometry(0.02, 0.006, 5, 12).translate(s.lx, s.ly + 0.095, s.lz + 0.01), PART.engrave)) // NOT's little ring
    parts.push(...asPiece([...cr, ...showIf(off, 3, 2, 2 - i), ...showIf(on, 3, 1, 2 - i)], DR_CRYSTAL + i, { pivot: [s.lx, s.ly, s.lz], turn: [0, 1, 0] }))
  })
  // the three demo gates on their plinths (NOT, AND, OR): rods cycling, output lit when it should
  const kinds = [[0b10, 2, [[0, 1]], 1], [GATE_TABLES[0], 4, [[2, 0.06], [3, -0.06]], 4], [GATE_TABLES[1], 4, [[5, 0.06], [6, -0.06]], 7]]
  lay.demos.forEach((d, n) => {
    const x = D.demos[n][0]
    const z = D.demos[n][1]
    const y = D.demoY
    stoneBase(parts, x, z, 0.52, 0.44, 0.14)
    parts.push(box(0.34, y - 0.14, 0.3, x, 0.14 + (y - 0.14) / 2, z, PART.stone))
    parts.push(box(0.44, 0.04, 0.36, x, y + 0.02, z, PART.stone))
    parts.push(box(0.42, 0.3, 0.03, x, y + 0.2, z - 0.1, PART.brass))
    faceFrame(parts, x, y + 0.2, z - 0.08, 0.42, 0.3, 0.018)
    const [table, cells, inputs, outBit] = kinds[n]
    const zf2 = z - 0.07
    for (const [bit, dy] of inputs) {
      const yy = y + 0.2 + (inputs.length > 1 ? dy : 0)
      bitLamp(parts, 0, bit, x - 0.16, yy, zf2, 0.018)
      glassRod(parts, 0, bit, V3(x - 0.14, yy, zf2 + 0.01), V3(x - 0.04, y + 0.2 + (inputs.length > 1 ? dy * 0.4 : 0), zf2 + 0.01), 0.011)
    }
    glassRod(parts, 0, outBit, V3(x + 0.04, y + 0.2, zf2 + 0.01), V3(x + 0.14, y + 0.2, zf2 + 0.01), 0.011)
    bitLamp(parts, 0, outBit, x + 0.16, y + 0.2, zf2, 0.022)
    parts.push(...asPiece(crystal(x, y + 0.2, zf2 + 0.02, 0.03, 0.08), DR_DEMO + n, { pivot: [x, y + 0.2, zf2], turn: [0, 1, 0] }))
    parts.push(...etched(table, cells, x, y + 0.08, zf2 + 0.01, 0.014))
    if (n === 0) parts.push(tag(new TorusGeometry(0.014, 0.004, 5, 12).translate(x, y + 0.27, zf2 + 0.02), PART.engrave))
  })
  // gears on the console's side (they turn), a gauge (how much of the live row is lit), steam, lanterns, a telescope
  gearTrain(parts, C.x + C.width / 2 + 0.02, 0.62, C.z + 0.05, 0.11, 0)
  gauge(parts, C.x - C.width / 2 + 0.2, C.height + 0.14, C.z + 0.12, 0.07, 2)
  telescope(parts, 2.05, -0.9, 1.3, 0.85, Math.PI * 0.85)
  steamValve(parts, lay.steam[0])
  lanterns(parts, lay)
  return finish(parts)
}
// a small brass telescope lying on a dome's ring, aimed up
function telescopeStub(parts, x, y, z) {
  parts.push(rod(V3(x - 0.12, y - 0.04, z), V3(x + 0.12, y + 0.12, z), 0.03, PART.brass, 10, 0.04))
  parts.push(rod(V3(x + 0.1, y + 0.106, z), V3(x + 0.14, y + 0.133, z), 0.045, PART.polished, 10))
}

// ── LESSON 18, POPPY FIELD ──────────────────────────────────────────────
// pieces 0..11 the poppies, 12 the demo arm, 13, 14 the demo poppies, 15
// the top mirror. selects 0: the field's lit poppies, 1: the demo's.
export const POPPY_MIRROR = PP_DEMO + 2
function poppy(x, y0, z, P, ch, bit) {
  const g = [rod(V3(x, y0, z), V3(x, y0 + P.stem, z), 0.009, PART.brass, 6)]
  for (const s of [-1, 1]) g.push(tag(new SphereGeometry(0.035, 8, 5).scale(1, 0.25, 0.55).rotateZ(s * 0.6).translate(x + s * 0.03, y0 + P.stem * 0.45, z), PART.patina))
  const top = y0 + P.stem
  const cup = (part) => tag(new CylinderGeometry(P.bloom, P.bloom * 0.3, P.bloom * 0.85, 6, 1).translate(x, top + P.bloom * 0.42, z), part)
  g.push(...showIf([cup(PART.lamp)], ch, 1, bit), ...showIf([cup(PART.lit)], ch, 2, bit))
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + Math.PI / 6
    const pet = (part) => tag(new SphereGeometry(P.bloom * 0.42, 6, 4).scale(1, 0.25, 0.6).translate(0, 0, P.bloom * 0.55).rotateX(-0.5).rotateY(a).translate(x, top + P.bloom * 0.8, z), part)
    g.push(...showIf([pet(PART.lamp)], ch, 1, bit), ...showIf([pet(PART.lit)], ch, 2, bit))
  }
  g.push(ball(P.bloom * 0.22, x, top + P.bloom * 0.75, z, PART.polished, 8))
  return g
}
export function buildPoppy(lay, openAngle) {
  const P = config.poppy
  const Bd = P.bed
  const parts = []
  const { hx, hz } = lay.bed
  // the carved stone bed: a raised planter, its top a darker carved soil, brass rims round each poppy's hole, star wheels on its sides
  stoneBase(parts, 0, Bd.z, 2 * hx, 2 * hz, Bd.y)
  parts.push(box(2 * hx - 0.2, 0.02, 2 * hz - 0.2, 0, Bd.y + 0.005, Bd.z, PART.slot))
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(ball(0.05, sx * (hx - 0.08), Bd.y + 0.05, Bd.z + sz * (hz - 0.08), PART.polished, 10))
  for (const x of [-0.75, 0, 0.75]) starWheel(parts, x, Bd.y * 0.45, Bd.z + hz + 0.004, 0.15)
  rivets(parts, V3(-hx + 0.1, Bd.y - 0.05, Bd.z + hz - 0.055), V3(hx - 0.1, Bd.y - 0.05, Bd.z + hz - 0.055), 14, 0.009, V3(0, 0, 1))
  lay.poppies.forEach((p, i) => {
    parts.push(tag(new TorusGeometry(0.06, 0.01, 5, 16).rotateX(Math.PI / 2).translate(p.lx, Bd.y + 0.02, p.lz), PART.brass))
    parts.push(...asPiece(poppy(p.lx, Bd.y + 0.01, p.lz, P, 0, i), i, { slide: [0, 1, 0] }))
  })
  // the demo bed beside it: 2 poppies and the brass arm that presses them in turn
  const Dm = P.demo
  stoneBase(parts, Dm.x, Dm.z, 0.74, 0.44, 0.12)
  parts.push(box(0.6, 0.68, 0.32, Dm.x, 0.12 + 0.34, Dm.z, PART.stone))
  parts.push(box(0.68, 0.04, 0.38, Dm.x, 0.82, Dm.z, PART.stone))
  const dy = 0.84
  const demo = { ...P, stem: 0.22, bloom: 0.075 }
  lay.demo.poppies.forEach((p, j) => parts.push(...asPiece(poppy(p.lx, dy, p.lz, demo, 1, j), PP_DEMO + j, { slide: [0, 1, 0] })))
  const off = Dm.gap / 2 / Math.tan(P.armSwing / 2)
  const pz = Dm.z - off
  const top = dy + 0.22 + 0.2
  parts.push(cyl(0.025, 0.03, top - dy + 0.06, Dm.x, dy + (top - dy) / 2, pz, PART.brass, 10))
  parts.push(cyl(0.06, 0.06, 0.03, Dm.x, dy + 0.015, pz, PART.polished, 12))
  const len = Math.hypot(Dm.gap / 2, off)
  const arm = [rod(V3(Dm.x, top, pz), V3(Dm.x, top, pz + len), 0.012, PART.polished, 8), cyl(0.02, 0.012, 0.09, Dm.x, top - 0.05, pz + len, PART.brass, 8), ball(0.03, Dm.x, top, pz, PART.polished, 10)]
  parts.push(...asPiece(arm, PIECE_ARM, { pivot: [Dm.x, top, pz], turn: [0, 1, 0], slide: [0, 1, 0] }))
  // the top mirror behind, an armillary and a telescope, a gauge (how many are lit), gears, steam, lanterns
  mirrorOnBase(parts, lay, POPPY_MIRROR, openAngle)
  armillary(parts, -1.75, 1.2, -0.75, 0.22, 3)
  stoneBase(parts, -1.75, -0.75, 0.4, 0.4, 0.5)
  telescope(parts, 1.85, -0.55, 1.2, 0.9, Math.PI * 0.9)
  gauge(parts, hx - 0.25, Bd.y * 0.55, Bd.z + hz + 0.04, 0.07, 2)
  gearTrain(parts, -hx - 0.02, Bd.y * 0.5, Bd.z - 0.2, 0.1, 0)
  steamValve(parts, lay.steam[0])
  lanterns(parts, lay)
  return finish(parts)
}

// ── LESSON 19, TRUTH STONES ─────────────────────────────────────────────
// pieces 0..2 the cradles' crystals, 3 the stone door, 4..9 the levers, 10
// the fixed mirror. selects 0: the stones' lamps, 1: the input rods, 2..4
// each cradle's crystal.
export const TRUTH_MIRROR = TS_LEVER + 6
export function buildTruth(lay, mirrorAngle) {
  const T = config.truth
  const parts = []
  const Dd = T.door
  const R = Dd.radius
  const fz = Dd.z + Dd.depth / 2 // the door's face
  // the track: a stone sleeve along the door's foot, out to where it rolls
  parts.push(box(2 * R + T.roll + 0.4, 0.12, Dd.depth + 0.3, T.roll / 2, 0.06, Dd.z, PART.stone))
  for (const sz of [-1, 1]) parts.push(box(2 * R + T.roll + 0.4, 0.06, 0.05, T.roll / 2, 0.15, Dd.z + sz * (Dd.depth / 2 + 0.06), PART.iron))
  // the pillars just behind the track and the lintel over them, star wheels carved on the pillars, an armillary on top
  const F = T.frame
  for (const sx of [-1, 1]) {
    const x = sx * F.x
    stoneBase(parts, x, F.z, 0.6, 0.5, 0.3)
    parts.push(box(0.4, F.top - 0.45, 0.32, x, 0.3 + (F.top - 0.45) / 2, F.z, PART.stone))
    parts.push(box(0.48, 0.1, 0.4, x, F.top - 0.2, F.z, PART.stone))
    starWheel(parts, x, 2.2, F.z + 0.165, 0.15)
  }
  parts.push(box(2 * F.x + 0.6, 0.25, 0.42, 0, F.top - 0.125, F.z, PART.stone))
  parts.push(box(2 * F.x + 0.4, 0.04, 0.02, 0, F.top - 0.125, F.z + 0.215, PART.frame))
  armillary(parts, 0, F.top + 0.36, F.z, 0.2, 3)
  // the great round stone door (piece 3: it rolls aside), the three sealed truth stones set in it with their lamps, the eye at its top
  const door = []
  door.push(tag(new CylinderGeometry(R, R, Dd.depth, 56).rotateX(Math.PI / 2).translate(0, Dd.y, Dd.z), PART.stone))
  for (const rr of [R * 0.95, R * 0.72]) door.push(tag(new TorusGeometry(rr, 0.02, 5, 56).translate(0, Dd.y, fz), PART.carve))
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2
    door.push(box(0.02, R * 0.2, 0.01, 0, R * 0.835, 0, PART.carve).rotateZ(a).translate(0, Dd.y, fz))
  }
  T.stones.forEach((x, i) => {
    const y = T.stoneY
    door.push(tag(new CylinderGeometry(0.17, 0.19, 0.06, 20).rotateX(Math.PI / 2).translate(x, y, fz + 0.01), PART.iron))
    door.push(tag(new TorusGeometry(0.19, 0.018, 6, 22).translate(x, y, fz + 0.03), PART.polished))
    door.push(...starWheelList(x, y, fz + 0.045, 0.11))
    for (const sx of [-1, 1]) door.push(tag(new TorusGeometry(0.022, 0.007, 5, 10).translate(x + sx * 0.1, y - 0.2, fz + 0.01), PART.brass))
    const lampY = y + 0.3
    door.push(...showIf([tag(new SphereGeometry(0.045, 12, 8).scale(1, 1, 0.6).translate(x, lampY, fz + 0.02), PART.lamp)], 0, 1, i))
    door.push(...showIf([tag(new SphereGeometry(0.045, 12, 8).scale(1, 1, 0.6).translate(x, lampY, fz + 0.02), PART.lit)], 0, 2, i))
    door.push(tag(new TorusGeometry(0.055, 0.01, 6, 16).translate(x, lampY, fz + 0.025), PART.polished))
  })
  door.push(tag(new CylinderGeometry(0.075, 0.075, 0.02, 18).rotateX(Math.PI / 2).translate(0, BY(), fz + 0.012), PART.emitter))
  door.push(tag(new TorusGeometry(0.09, 0.013, 6, 18).translate(0, BY(), fz + 0.02), PART.polished))
  parts.push(...asPiece(door, TS_DOOR, { pivot: [0, Dd.y, Dd.z], turn: [0, 0, 1], slide: [1, 0, 0] }))
  // the fixed mirror behind the door
  mirrorOnBase(parts, lay, TRUTH_MIRROR, mirrorAngle)
  // the bench: carved stone, each stone's two levers (pieces 4..9) on its face, their lamps and glass rods up into the stone, each cradle and its crystal
  const Bn = T.bench
  const bf = lay.face
  stoneBase(parts, 0, Bn.z, Bn.width + 0.12, Bn.depth + 0.12, 0.16)
  parts.push(box(Bn.width, Bn.height - 0.16, Bn.depth, 0, 0.16 + (Bn.height - 0.16) / 2, Bn.z, PART.stone))
  parts.push(box(Bn.width + 0.08, 0.05, Bn.depth + 0.08, 0, Bn.height + 0.025, Bn.z, PART.stone))
  rivets(parts, V3(-Bn.width / 2 + 0.08, Bn.height - 0.06, bf + 0.002), V3(Bn.width / 2 - 0.08, Bn.height - 0.06, bf + 0.002), 16, 0.008, V3(0, 0, 1))
  lay.levers.forEach((lv, j) => {
    leverSlot(parts, lv.lx, lv.ly, bf, 0.07, 0.3)
    lever(parts, TS_LEVER + j, lv.lx, lv.ly, bf + 0.02, 0.2, 0.032, 0.012)
    parts.push(...at(carveText(j & 1 ? 'B' : 'A', 0.045, 0.009), lv.lx, lv.ly - 0.2, bf + 0.004))
    bitLamp(parts, 1, j, lv.lx, Bn.height + 0.08, Bn.z - Bn.depth / 2 + 0.06, 0.02)
    const sx = T.stones[j >> 1] + ((j & 1) * 2 - 1) * 0.1
    glassPath(parts, 1, j, [V3(lv.lx, Bn.height + 0.1, Bn.z - Bn.depth / 2 + 0.04), V3(lv.lx, Bn.height + 0.22, Bn.z - Bn.depth / 2 - 0.05), V3(sx, T.stoneY - 0.2, fz + 0.05)])
  })
  for (let i = 0; i < STONES; i++) {
    const c = lay.cradles[i]
    // the brass cradle (still): a ring on two curled arms
    parts.push(tag(new TorusGeometry(0.07, 0.012, 6, 18).rotateX(Math.PI / 2).translate(c.lx, c.ly + 0.06, c.lz + 0.08), PART.polished))
    for (const sx of [-1, 1]) parts.push(rod(V3(c.lx + sx * 0.06, c.ly + 0.005, c.lz + 0.08), V3(c.lx + sx * 0.07, c.ly + 0.06, c.lz + 0.08), 0.01, PART.brass, 6))
    // its crystal (piece i), one shape and etched table per kind (select 2 + i)
    const g = []
    for (let kind = 0; kind < KINDS; kind++) g.push(...showIf([...crystal(c.lx, c.ly + 0.15, c.lz + 0.08, 0.05, 0.16), ...etched(GATE_TABLES[kind], 4, c.lx, c.ly + 0.15, c.lz + 0.13, 0.016)], 2 + i, 0, kind))
    parts.push(...asPiece(g, PIECE_CRADLE + i, { pivot: [c.lx, c.ly, c.lz + 0.08], turn: [0, 1, 0] }))
  }
  // gears at the bench's end (they turn), a gauge (how many stones are lit), steam, lanterns, a telescope
  gearTrain(parts, -Bn.width / 2 - 0.02, 0.55, Bn.z + 0.1, 0.11, 0)
  gauge(parts, Bn.width / 2 - 0.15, Bn.height + 0.13, Bn.z + 0.1, 0.07, 2)
  telescope(parts, -2.3, -0.6, 1.3, 0.9, Math.PI * 1.1)
  steamValve(parts, lay.steam[0])
  lanterns(parts, lay)
  return finish(parts)
}
function starWheelList(x, y, z, r) {
  const l = []
  starWheel(l, x, y, z, r)
  return l
}
