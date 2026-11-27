import { CylinderGeometry, SphereGeometry, TorusGeometry, Vector3 } from 'three'
import config from '../game.config.js'
import { PART, spin, tag } from './switchboardParts.js'
import { ball, box, crest, cyl, gauge, organPipes, plaqueFrame, rivets, rod, scroll, stoneBase } from './ornate.js'
import { asPiece, at, bead, carveText, faceFrame, finish, gearTrain, lanterns, lever, leverSlot, showIf, steamValve, topMirror } from './act2Parts.js'
import { A as MUL_A, ROWS, bitOf, rowValue } from '../levels/multiplier.js'
import { MARKS, PIECE_MARK, PIECE_POINTER } from '../levels/darkRing.js'
import { PIECE_BALL as TA_BALL, PIECE_LEVER as TA_LEVER, PIECE_SUM, ROW1 as TA_ROW1, beadUp as taBead } from '../levels/takeAway.js'
import { PIECE_BALL as OV_BALL, PIECE_WHEEL, WEIGHTS } from '../levels/overflow.js'
import { BOLTS, EQUATIONS, PIECE_BOLT, PIECE_DOOR } from '../levels/vault.js'

// RING 2'S SHAPES (Run 11): The Multiplier, The Dark Ring, Take Away,
// Overflow and The Vault (Ring Lock O is Ring Lock L's lock: act2Parts.js
// buildLock). Act 3's clockwork counting house: brass engines on carved
// stone, emerald lamps, filigree, live gauges, turning gears, a steam valve
// and two lanterns each. Each is ONE draw: its body and moving pieces
// together (the pieces material: every piece turns, slides, shows or glows
// by its slot in uPiece / uSel). Scene space: x left to right as you face
// the machine, y up from the sand, z toward you (the way you come in).

const V3 = (x, y, z) => new Vector3(x, y, z)
const BY = () => config.branch.height
// a lamp shown while a select channel's bit is set, dark glass while clear
function bitLamp(parts, ch, bit, x, y, z, r = 0.04) {
  parts.push(...showIf([tag(new SphereGeometry(r, 12, 8).scale(1, 1, 0.6).translate(x, y, z), PART.lamp)], ch, 1, bit))
  parts.push(...showIf([tag(new SphereGeometry(r, 12, 8).scale(1, 1, 0.6).translate(x, y, z), PART.lit)], ch, 2, bit))
  parts.push(tag(new TorusGeometry(r * 1.2, r * 0.22, 6, 18).translate(x, y, z + 0.005), PART.polished))
}
// a plaque at eye level on its brass post, carved with `lines` (top to bottom)
function postPlaque(parts, Q, lines, h = 0.15, w = 0.028) {
  parts.push(cyl(0.03, 0.045, Q.y - Q.height / 2, Q.x, (Q.y - Q.height / 2) / 2, Q.z, PART.brass, 12))
  parts.push(cyl(0.09, 0.11, 0.08, Q.x, 0.04, Q.z, PART.stone, 14))
  plaqueFrame(parts, Q.x, Q.y, Q.z, Q.width, Q.height, 0.035)
  lines.forEach((t, i) => parts.push(...at(carveText(t, h, w), Q.x, Q.y + ((lines.length - 1) / 2 - i) * h * 1.45, Q.z + 0.022)))
}
// the top mirror on its own small stone base behind the machine, braced from its frame top
function mirrorOnBase(parts, lay, piece, openAngle, braceY, braceZ = -0.04) {
  stoneBase(parts, lay.mirror.lx, lay.mirror.lz, 0.3, 0.3, 0.16)
  topMirror(parts, lay, piece, openAngle, 0.16)
  parts.push(rod(V3(0, braceY, braceZ), V3(lay.mirror.lx, braceY, lay.mirror.lz + 0.04), 0.018, PART.brass, 8))
}

// ── LESSON 11, THE MULTIPLIER ───────────────────────────────────────────
// pieces 0..3 the rows (slide forward into the sum; their 1s glow while
// in), 4..7 their levers, 8 the mirror. selects 0: the sum's lamps, 1: the carry lamps.
export const MULTIPLIER_MIRROR = 8
export function buildMultiplier(lay, openAngle) {
  const M = config.multiplier
  const parts = []
  const hw = lay.hw
  const top = lay.top
  stoneBase(parts, 0, 0, 2 * hw + 0.8, 0.62, 0.3)
  // the brass frame: two posts, the lever post on the right, the top beam and its crest
  for (const sx of [-1, 1]) {
    parts.push(box(0.09, top - 0.3, 0.12, sx * (hw + 0.05), 0.3 + (top - 0.3) / 2, 0, PART.brass))
    parts.push(ball(0.06, sx * (hw + 0.05), top + 0.06, 0, PART.polished, 12))
  }
  parts.push(box(0.14, top - 0.3, 0.16, M.leverX, 0.3 + (top - 0.3) / 2, -0.02, PART.brass))
  parts.push(ball(0.07, M.leverX, top + 0.07, -0.02, PART.polished, 12))
  parts.push(box(2 * hw + 0.45, 0.08, 0.1, 0.12, top, 0, PART.iron))
  parts.push(box(2 * hw + 0.4, 0.04, 0.02, 0.12, top, 0.06, PART.frame))
  crest(parts, 0, top + 0.12, 0.02, 0.1, { tube: 0.008 })
  rivets(parts, V3(-hw, top + 0.025, 0.051), V3(hw + 0.3, top + 0.025, 0.051), 10, 0.008, V3(0, 1, 0))
  // the fixed carved register on top: 00001011, each column's digit carved, a lit stud for a 1
  const cell = (x, y, z, on, part) => {
    parts.push(tag(new CylinderGeometry(0.045, 0.045, 0.02, 18).rotateX(Math.PI / 2).translate(x, y, z), on ? part : PART.carve))
    parts.push(tag(new TorusGeometry(0.05, 0.007, 5, 18).translate(x, y, z + 0.006), PART.brass))
  }
  parts.push(box(2 * hw, 0.2, 0.08, 0, M.regY, -0.03, PART.stone))
  for (let i = 0; i < 8; i++) {
    const x = lay.colX(i)
    const on = bitOf(MUL_A, i)
    cell(x, M.regY - 0.02, 0.015, on, PART.lamp)
    parts.push(...at(carveText(on ? '1' : '0', 0.05, 0.009), x, M.regY + 0.07, 0.012))
  }
  // the 4 rows (pieces 0..3): a patina carriage holding the register shifted k places; its 1s glow while it is in
  for (let k = 0; k < ROWS; k++) {
    const y = M.rowY[k]
    const g = [box(2 * hw - 0.02, 0.17, 0.05, 0, y, 0, PART.patina)]
    const v = rowValue(k)
    for (let i = 0; i < 8; i++) {
      const x = lay.colX(i)
      const on = ((v >> (7 - i)) & 1) === 1
      g.push(tag(new CylinderGeometry(0.042, 0.042, 0.02, 18).rotateX(Math.PI / 2).translate(x, y, 0.03), on ? PART.lit : PART.carve))
      g.push(tag(new TorusGeometry(0.048, 0.007, 5, 18).translate(x, y, 0.038), PART.brass))
    }
    // its shift carved at the left end: k small notches
    for (let j = 0; j < k; j++) g.push(box(0.012, 0.06, 0.01, -hw + 0.03 + j * 0.022, y, 0.03, PART.engrave))
    parts.push(...asPiece(g, k, { slide: [0, -0.25, 1] }))
    // its rails (still): two polished rods it rides on
    for (const sy of [-1, 1]) parts.push(rod(V3(-hw, y + sy * 0.07, -0.04), V3(hw, y + sy * 0.07, -0.04), 0.008, PART.polished, 6))
    // its big lever on the right post
    const lv = lay.levers[k]
    leverSlot(parts, lv.lx, lv.ly, 0.06, 0.07, 0.2)
    lever(parts, ROWS + k, lv.lx, lv.ly, lv.lz - 0.05, 0.26, 0.04, 0.013)
  }
  // the sum: a polished line, the carry lamps (select 1) and the sum's 8 lamps (select 0) on a carved stone strip
  parts.push(box(2 * hw + 0.1, 0.015, 0.02, 0, (M.rowY[3] + M.carryY) / 2 + 0.02, 0.05, PART.polished))
  parts.push(box(2 * hw, 0.34, 0.1, 0, (M.sumY + M.carryY) / 2, -0.03, PART.stone))
  faceFrame(parts, 0, (M.sumY + M.carryY) / 2, 0.025, 2 * hw + 0.02, 0.36, 0.025)
  for (let i = 0; i < 8; i++) {
    const x = lay.colX(i)
    bitLamp(parts, 0, 7 - i, x, M.sumY, 0.03, 0.045)
    bitLamp(parts, 1, 7 - i, x - M.pitch / 2, M.carryY, 0.03, 0.018) // (a column's carry goes on to the column on its left)
  }
  parts.push(...at(carveText('=', 0.09, 0.018), -hw - 0.16, M.sumY, 0.04))
  parts.push(...at(carveText('+', 0.09, 0.018), -hw - 0.16, (M.rowY[0] + M.rowY[3]) / 2, 0.04))
  // gears on the left post (they turn), a gauge (the sum) on the base, organ pipes behind
  gearTrain(parts, -hw - 0.22, 1.6, 0.06, 0.11, 0)
  gauge(parts, hw - 0.1, 0.42, 0.33, 0.08, 2)
  organPipes(parts, -hw + 0.1, hw - 0.1, 0.3, -0.25, 6, 0.9, 0.035)
  postPlaque(parts, M.plaque, ['×0101'], 0.15, 0.026)
  mirrorOnBase(parts, lay, MULTIPLIER_MIRROR, openAngle, top - 0.02)
  steamValve(parts, lay.steam[0])
  lanterns(parts, lay)
  return finish(parts)
}

// ── LESSON 12, THE DARK RING ────────────────────────────────────────────
// pieces 0..7 the levers, 8 invert, 9 +1, 10 the pointer, 11..26 the
// marks' shutters, 27 the mirror. selects 0: the pointer's 4 bits, 1: the byte.
export const DARK_MIRROR = PIECE_MARK + MARKS
export function buildDarkRing(lay, openAngle) {
  const D = config.darkRing
  const parts = []
  const y = D.y
  const R = D.radius
  const z = lay.ringZ
  // the carved stone base and pedestal
  stoneBase(parts, 0, z, 2 * R + 0.5, 0.6, 0.3)
  parts.push(box(0.6, y - R - 0.3 + 0.15, 0.36, 0, 0.3 + (y - R - 0.15) / 2, z, PART.stone))
  // the ring: a dark iron disc, a polished brass rim, the bright half's patina backing, the dark half's iron
  parts.push(tag(new CylinderGeometry(R, R, 0.08, 64).rotateX(Math.PI / 2).translate(0, y, z - 0.04), PART.iron))
  parts.push(tag(new TorusGeometry(R, 0.035, 10, 72).translate(0, y, z), PART.polished))
  parts.push(tag(new TorusGeometry(D.marks - D.mark * 0.75, 0.012, 6, 64).translate(0, y, z + 0.01), PART.brass))
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2
    parts.push(ball(0.014, Math.sin(a) * (R - 0.05), y + Math.cos(a) * (R - 0.05), z + 0.012, PART.polished, 6))
  }
  // the 16 marks (pieces 11..26): 0..7 bright brass, 8..15 dark iron read −8..−1 with a dark notch (the minus)
  for (let k = 0; k < MARKS; k++) {
    const p = lay.markAt(k)
    const dark = k >= 8
    const s = D.mark
    const g = [box(s, s, 0.03, 0, 0, 0, dark ? PART.iron : PART.patina)]
    g.push(tag(new TorusGeometry(s * 0.5, 0.006, 4, 4).rotateZ(Math.PI / 4).translate(0, 0, 0.016), dark ? PART.rust : PART.polished))
    const label = dark ? `-${16 - k}` : `${k}`
    for (const q of carveText(label, s * 0.48, s * 0.09, dark ? PART.carve : PART.engrave, 0.006)) g.push(q.translate(0, 0, 0.016))
    if (dark) g.push(box(s * 0.36, s * 0.08, 0.008, 0, s * 0.36, 0.017, PART.carve)) // the dark notch
    for (const q of g) q.translate(p.lx, p.ly, z + 0.03)
    parts.push(...asPiece(g, PIECE_MARK + k, { pivot: [p.lx, p.ly, z + 0.03], turn: [Math.sin(p.a), Math.cos(p.a), 0] }))
    // a tick on the rim
    parts.push(box(0.012, 0.06, 0.012, 0, 0, 0, dark ? PART.iron : PART.brass).rotateZ(-p.a).translate(Math.sin(p.a) * (R - 0.02), y + Math.cos(p.a) * (R - 0.02), z + 0.03))
  }
  // the hub and the pointer (piece 10: it turns about the hub)
  parts.push(tag(new CylinderGeometry(D.hub, D.hub * 1.1, 0.08, 28).rotateX(Math.PI / 2).translate(0, y, z + 0.05), PART.brass))
  parts.push(tag(new TorusGeometry(D.hub, 0.012, 6, 28).translate(0, y, z + 0.09), PART.polished))
  const len = D.marks - D.mark * 0.62
  const pg = [
    box(0.024, len - D.hub * 0.5, 0.012, 0, y + D.hub * 0.5 + (len - D.hub * 0.5) / 2, z + 0.1, PART.polished),
    tag(new CylinderGeometry(0.0, 0.035, 0.08, 3).translate(0, y + len + 0.02, z + 0.1), PART.polished),
    tag(new CylinderGeometry(0.05, 0.05, 0.03, 16).rotateX(Math.PI / 2).translate(0, y, z + 0.1), PART.polished),
  ]
  parts.push(...asPiece(pg, PIECE_POINTER, { pivot: [0, y, z + 0.1], turn: [0, 0, 1] }))
  // the pointer's 4 bit pattern, lit under the hub (select 0)
  parts.push(box(0.36, 0.1, 0.03, 0, y - D.hub - 0.12, z + 0.06, PART.brass))
  for (let j = 0; j < 4; j++) bitLamp(parts, 0, 3 - j, (j - 1.5) * 0.08, y - D.hub - 0.12, z + 0.085, 0.025)
  // the console: carved stone, the 8 levers and their register (select 1), the invert and +1 levers
  const C = D.console
  const face = lay.face
  stoneBase(parts, 0, C.z, C.width + 0.12, C.depth + 0.12, 0.18)
  parts.push(box(C.width, C.height - 0.18, C.depth, 0, 0.18 + (C.height - 0.18) / 2, C.z, PART.stone))
  parts.push(box(C.width + 0.1, 0.06, C.depth + 0.1, 0, C.height + 0.03, C.z, PART.stone))
  faceFrame(parts, 0, D.leverY, face + 0.012, 8 * D.leverGap + 0.12, 0.42)
  lay.levers.forEach((lv, i) => {
    const big = i >= 8
    leverSlot(parts, lv.lx, lv.ly, face, big ? 0.09 : 0.07, big ? 0.42 : 0.34)
    lever(parts, i, lv.lx, lv.ly, face + 0.02, big ? 0.28 : 0.22, big ? 0.045 : 0.032, big ? 0.015 : 0.012)
    if (i < 8) bitLamp(parts, 1, 7 - i, lv.lx, C.height + 0.075, face - 0.06, 0.026) // (on the top slab)
  })
  // the invert lever's mark: a lit and a dark square swapping (an arrow over them); the +1 lever's: +1
  const ix = lay.levers[8].lx
  parts.push(box(0.05, 0.05, 0.01, ix - 0.04, D.leverY - 0.3, face + 0.006, PART.lamp))
  parts.push(box(0.05, 0.05, 0.01, ix + 0.04, D.leverY - 0.3, face + 0.006, PART.carve))
  parts.push(...at(carveText('<', 0.04, 0.008), ix - 0.035, D.leverY - 0.24, face + 0.006))
  parts.push(...at(carveText('>', 0.04, 0.008), ix + 0.035, D.leverY - 0.36, face + 0.006))
  parts.push(...at(carveText('+1', 0.07, 0.014), lay.levers[9].lx, D.leverY - 0.3, face + 0.006))
  rivets(parts, V3(-C.width / 2 + 0.06, C.height - 0.05, face + 0.002), V3(C.width / 2 - 0.06, C.height - 0.05, face + 0.002), 12, 0.008, V3(0, 0, 1))
  gauge(parts, C.width / 2 - 0.2, C.height + 0.17, C.z, 0.08, 2)
  parts.push(cyl(0.02, 0.02, 0.12, C.width / 2 - 0.2, C.height + 0.04, C.z, PART.brass, 8))
  // gears behind the ring (they turn), filigree on the ring's shoulders, the −6 plaque
  gearTrain(parts, R + 0.25, y + 0.55, z - 0.02, 0.12, 0)
  for (const sx of [-1, 1]) scroll(parts, sx * (R + 0.08), y + 0.75, z, 0.09, { flip: -sx, tube: 0.008, rot: Math.PI * 0.25 })
  postPlaque(parts, D.plaque, ['-6'], 0.16, 0.028)
  mirrorOnBase(parts, lay, DARK_MIRROR, openAngle, y + R - 0.05, z - 0.06)
  steamValve(parts, lay.steam[0])
  lanterns(parts, lay)
  return finish(parts)
}

// ── LESSON 13, TAKE AWAY ────────────────────────────────────────────────
// pieces 0..7 row 2's beads, 8..15 the sum row's beads, 16 the carry ball,
// 17 the invert lever, 18 the +1 lever, 19 the mirror. selects 0: the ball
// shown, 1: the carry lamps over the sum row.
export const TAKE_MIRROR = TA_LEVER + 2
export function buildTakeAway(lay, openAngle) {
  const T = config.takeAway
  const parts = []
  const hw = T.width / 2
  const top = lay.top
  stoneBase(parts, 0, 0, T.width + 0.9, 0.6, 0.3)
  for (const sx of [-1, 1]) {
    const x = sx * (hw + 0.1)
    parts.push(box(0.09, top - 0.3, 0.12, x, 0.3 + (top - 0.3) / 2, 0, PART.brass))
    parts.push(ball(0.06, x, top + 0.05, 0, PART.polished, 12))
    parts.push(cyl(0.07, 0.08, 0.06, x, 0.33, 0, PART.brass, 12))
  }
  parts.push(box(T.width + 0.32, 0.08, 0.1, 0, top, 0, PART.iron))
  parts.push(box(T.width + 0.26, 0.04, 0.02, 0, top, 0.06, PART.frame))
  crest(parts, 0, top + 0.12, 0.02, 0.1, { tube: 0.008 })
  rivets(parts, V3(-hw, top + 0.025, 0.051), V3(hw, top + 0.025, 0.051), 9, 0.008, V3(0, 1, 0))
  const travel = T.rod - 2 * T.bead - 0.04
  T.rowY.forEach((ry, r) => {
    for (const dy of [-1, 1]) parts.push(box(T.width + 0.12, 0.04, 0.07, 0, ry + dy * (T.rod / 2), 0, r === 1 ? PART.frame : PART.brass))
    for (let i = 0; i < 8; i++) {
      const x = lay.rodX(i)
      parts.push(cyl(0.008, 0.008, T.rod, x, ry, 0, PART.iron, 6))
      const down = ry - T.rod / 2 + 0.02 + T.bead
      if (r === 0) parts.push(bead(T.bead, x, down + (taBead(TA_ROW1, i) ? travel : 0), 0, PART.polished))
      else if (r === 1) parts.push(...asPiece([bead(T.bead, x, down, 0, PART.brass), tag(new TorusGeometry(T.bead * 0.98, 0.006, 4, 16).rotateX(Math.PI / 2).translate(x, down, 0), PART.lit)], i, { slide: [0, 1, 0] }))
      else parts.push(...asPiece([bead(T.bead, x, down, 0, PART.patina), tag(new TorusGeometry(T.bead * 0.98, 0.007, 4, 16).rotateX(Math.PI / 2).translate(x, down, 0), PART.lamp)], PIECE_SUM + i, { slide: [0, 1, 0] }))
    }
  })
  // the carry lamps over the sum row (select 1), the sum line, the carved + and = on the left tablet (no minus anywhere)
  for (let i = 0; i < 8; i++) bitLamp(parts, 1, 7 - i, lay.rodX(i) - T.width / 16, T.rowY[2] + T.rod / 2 + 0.05, 0.05, 0.016)
  parts.push(box(T.width + 0.1, 0.015, 0.02, 0, (T.rowY[1] + T.rowY[2]) / 2 + 0.03, 0.05, PART.polished))
  const tx = hw + 0.42
  parts.push(box(0.24, T.rowY[0] - T.rowY[2] + 0.5, 0.1, tx, (T.rowY[0] + T.rowY[2]) / 2, 0.02, PART.stone))
  parts.push(...at(carveText('+', 0.12, 0.024), tx, T.rowY[1], 0.075))
  parts.push(...at(carveText('=', 0.12, 0.024), tx, T.rowY[2], 0.075))
  // the carry ball (piece 16, shown while there is a carry) at the 8th rod's end, its chute, and the tray it falls into
  const bx = lay.tray.lx
  const by = T.rowY[2] - T.rod / 2 + 0.02 + T.bead
  parts.push(box(-bx - hw + 0.02, 0.012, 0.06, (bx - hw) / 2, by - T.bead - 0.012, 0, PART.iron))
  parts.push(...showIf(asPiece([ball(T.bead * 0.9, bx, by, 0, PART.polished, 14)], TA_BALL, { slide: [0, 1, 0] }), 0, 0, 1))
  const ty = lay.tray.ly
  parts.push(tag(new CylinderGeometry(0.11, 0.07, 0.05, 20, 1, true).translate(bx, ty, 0), PART.brass))
  parts.push(cyl(0.07, 0.07, 0.008, bx, ty - 0.024, 0, PART.brass, 16))
  parts.push(tag(new TorusGeometry(0.11, 0.008, 6, 20).rotateX(Math.PI / 2).translate(bx, ty + 0.025, 0), PART.polished))
  parts.push(cyl(0.02, 0.03, ty - 0.3, bx, 0.3 + (ty - 0.3) / 2, 0, PART.brass, 8))
  // the invert and +1 levers on their stand (the Dark Ring's lesson carries over)
  const [sx0, sz0] = T.levers
  stoneBase(parts, sx0, sz0, 0.62, 0.46, 0.2)
  parts.push(box(0.54, 0.8, 0.36, sx0, 0.2 + 0.4, sz0, PART.stone))
  faceFrame(parts, sx0, 0.95, sz0 + 0.185, 0.52, 0.5, 0.025)
  lay.levers.forEach((lv, j) => {
    leverSlot(parts, lv.lx, lv.ly, sz0 + 0.18, 0.08, 0.38)
    lever(parts, TA_LEVER + j, lv.lx, lv.ly, sz0 + 0.2, 0.26, 0.043, 0.014)
  })
  parts.push(box(0.04, 0.04, 0.01, lay.levers[0].lx - 0.03, 0.6, sz0 + 0.186, PART.lamp))
  parts.push(box(0.04, 0.04, 0.01, lay.levers[0].lx + 0.03, 0.6, sz0 + 0.186, PART.carve))
  parts.push(...at(carveText('+1', 0.06, 0.012), lay.levers[1].lx, 0.6, sz0 + 0.186))
  // the plaque at eye level: 01011001 over −00011101
  postPlaque(parts, T.plaque, ['01011001', '-00011101'], T.plaque.text, T.plaque.text * 0.17) // (Run 16: 9 cm digits, were 7.5)
  // gears, a gauge (the sum), the mirror
  gearTrain(parts, -hw - 0.3, 1.9, 0.08, 0.11, 0)
  gauge(parts, hw + 0.36, 0.62, 0.12, 0.08, 2)
  mirrorOnBase(parts, lay, TAKE_MIRROR, openAngle, top - 0.02)
  steamValve(parts, lay.steam[0])
  lanterns(parts, lay)
  return finish(parts)
}

// ── LESSON 14, OVERFLOW ─────────────────────────────────────────────────
// pieces 0..4 the weights (16, 8, 4, 2, 1), 5..12 the bit wheels, 13 the
// 9th bit's ball, 14 the mirror. select 0: the ball shown.
export const OVERFLOW_MIRROR = OV_BALL + 1
const weightRadius = (v) => 0.065 + 0.013 * Math.log2(v)
export function buildOverflow(lay, openAngle) {
  const O = config.overflow
  const parts = []
  const hw = lay.hw
  const top = lay.top
  stoneBase(parts, 0, 0, 2 * hw + 0.6, 0.72, 0.3)
  for (const sx of [-1, 1]) {
    parts.push(box(0.1, top - 0.3, 0.14, sx * hw, 0.3 + (top - 0.3) / 2, 0, PART.brass))
    parts.push(ball(0.065, sx * hw, top + 0.06, 0, PART.polished, 12))
    scroll(parts, sx * (hw - 0.12), top - 0.05, 0.08, 0.08, { flip: -sx, tube: 0.008, rot: Math.PI * 0.2 })
  }
  parts.push(box(2 * hw + 0.2, 0.08, 0.12, 0, top, 0, PART.iron))
  parts.push(box(2 * hw + 0.14, 0.04, 0.02, 0, top, 0.07, PART.frame))
  crest(parts, 0, top + 0.12, 0.02, 0.1, { tube: 0.008 })
  // the odometer: an iron housing, the axle, a brass window frame, 8 bit wheels (pieces 5..12)
  const wy = O.wheelY
  const r = O.wheel
  parts.push(box(2 * hw - 0.1, 2 * r + 0.14, 0.12, 0, wy, -r - 0.04, PART.iron))
  parts.push(tag(new CylinderGeometry(0.014, 0.014, 2 * hw - 0.1, 8).rotateZ(Math.PI / 2).translate(0, wy, 0), PART.polished))
  faceFrame(parts, 0, wy, r + 0.03, 8 * O.pitch + 0.1, 2 * r * 0.9, 0.03)
  rivets(parts, V3(-hw + 0.1, wy + r + 0.1, -0.06), V3(hw - 0.1, wy + r + 0.1, -0.06), 10, 0.008, V3(0, 0, 1))
  for (let j = 0; j < 8; j++) {
    const x = lay.wheelX(j)
    const g = [tag(new CylinderGeometry(r, r, O.wheelWidth, 28).rotateZ(Math.PI / 2).translate(x, wy, 0), PART.patina)]
    for (const sx of [-1, 1]) g.push(tag(new TorusGeometry(r, 0.008, 6, 28).rotateY(Math.PI / 2).translate(x + (sx * O.wheelWidth) / 2, wy, 0), PART.polished))
    // 0 on its face toward you, 1 on its back (upright once it has rolled round half a turn)
    for (const q of carveText('0', r * 0.85, r * 0.16, PART.engrave, 0.01)) g.push(q.translate(x, wy, r + 0.002))
    for (const q of carveText('1', r * 0.85, r * 0.16, PART.engrave, 0.01)) g.push(q.translate(0, 0, r + 0.002).rotateX(Math.PI).translate(x, wy, 0))
    parts.push(...asPiece(g, PIECE_WHEEL + j, { pivot: [x, wy, 0], turn: [1, 0, 0] }))
  }
  // the 9th bit's ball (piece 13, shown past 255) at the odometer's left end, its chute and tray
  const b = lay.ball
  parts.push(box(0.2, 0.014, 0.08, b.lx + 0.08, b.ly - 0.06, 0, PART.iron))
  parts.push(...showIf(asPiece([ball(0.05, b.lx, b.ly, 0, PART.polished, 14)], OV_BALL, { slide: [0, 1, 0] }), 0, 0, 1))
  const ty = b.ly - O.ballDrop - 0.06
  parts.push(tag(new CylinderGeometry(0.1, 0.065, 0.05, 20, 1, true).translate(b.lx, ty, 0), PART.brass))
  parts.push(cyl(0.065, 0.065, 0.008, b.lx, ty - 0.024, 0, PART.brass, 16))
  parts.push(tag(new TorusGeometry(0.1, 0.008, 6, 20).rotateX(Math.PI / 2).translate(b.lx, ty + 0.025, 0), PART.polished))
  parts.push(rod(V3(b.lx, ty - 0.02, 0), V3(-hw, ty - 0.12, 0), 0.015, PART.brass, 8))
  // the hook beam and the 5 hooks; the oak shelf the weights rest on
  const hz = 0.16
  parts.push(box(2 * hw - 0.06, 0.06, 0.08, 0, O.hookY + 0.1, hz, PART.iron))
  for (const sx of [-1, 1]) parts.push(rod(V3(sx * (hw - 0.04), O.hookY + 0.1, hz), V3(sx * (hw - 0.04), O.hookY + 0.1, 0), 0.02, PART.brass, 8))
  parts.push(box(2 * hw - 0.1, 0.04, 0.26, 0, O.shelfY - 0.02, hz, PART.wood))
  for (const sx of [-1, 1]) parts.push(box(0.05, O.shelfY - 0.3, 0.2, sx * (hw - 0.08), 0.3 + (O.shelfY - 0.3) / 2, hz, PART.wood))
  WEIGHTS.forEach((v, k) => {
    const x = lay.hookX(k)
    parts.push(rod(V3(x, O.hookY + 0.07, hz), V3(x, O.hookY - 0.02, hz), 0.008, PART.iron, 6))
    parts.push(tag(new TorusGeometry(0.025, 0.006, 5, 14, Math.PI * 1.4).rotateZ(Math.PI * 0.8).translate(x, O.hookY - 0.04, hz), PART.polished))
    // the weight: a brass disc with v studs to count, its loop on top
    const wr = weightRadius(v)
    const rest = O.shelfY + wr + 0.012
    const hungY = O.hookY - 0.085 - wr
    const g = [
      tag(new CylinderGeometry(wr, wr, 0.05, 28).rotateX(Math.PI / 2).translate(x, rest, hz), PART.brass),
      tag(new TorusGeometry(wr, 0.007, 6, 28).translate(x, rest, hz + 0.026), PART.polished),
      tag(new TorusGeometry(0.022, 0.006, 5, 14).translate(x, rest + wr + 0.02, hz), PART.polished),
    ]
    const rows = v > 8 ? 2 : 1
    let n = 0
    for (let ring = 0; ring < rows; ring++) {
      const count = rows === 2 ? (ring === 0 ? 10 : 6) : v
      const rr = count === 1 ? 0 : wr * (rows === 2 ? (ring === 0 ? 0.74 : 0.38) : 0.6)
      for (let s = 0; s < count && n < v; s++, n++) {
        const a = (s / count) * Math.PI * 2
        g.push(ball(0.011, x + Math.sin(a) * rr, rest + Math.cos(a) * rr, hz + 0.028, PART.polished, 6))
      }
    }
    const H = O.hookY - O.shelfY
    parts.push(...asPiece(g, k, { slide: [0, (hungY - rest) / H, 0] }))
  })
  // gears (they turn), a gauge (the counter), organ pipes, the 3 plaque
  gearTrain(parts, hw + 0.2, 1.75, 0.06, 0.11, 0)
  gauge(parts, hw - 0.18, 0.95, 0.12, 0.075, 2)
  organPipes(parts, -hw + 0.15, hw - 0.15, 0.3, -0.3, 6, 1.0, 0.035)
  postPlaque(parts, O.plaque, ['3'], 0.17, 0.03)
  mirrorOnBase(parts, lay, OVERFLOW_MIRROR, openAngle, top - 0.02)
  steamValve(parts, lay.steam[0])
  lanterns(parts, lay)
  return finish(parts)
}

// ── LESSON 15, THE VAULT ────────────────────────────────────────────────
// pieces 0..11 the levers, 12 the door, 13..16 its bolts, 17 the mirror
// (it never turns: the door stands in front of it until solved). select 0:
// the plaques' lamps. Spin channel 3: the door's handwheel (it spins as the bolts slide back).
export const VAULT_MIRROR = PIECE_BOLT + BOLTS
export function buildVault(lay, mirrorAngle) {
  const V = config.vault
  const parts = []
  const R = V.door.radius
  const y = V.door.y
  const dz = V.door.depth
  const cz = V.door.z // the door's middle (it closes against the frame's face)
  const F = V.frame
  // the carved stone base and the pedestal the frame stands on (under the door's swing)
  stoneBase(parts, 0, 0, 2 * F + 0.4, 0.9, 0.35)
  parts.push(box(1.5, y - R - 0.08 - 0.35, 0.5, 0, 0.35 + (y - R - 0.08 - 0.35) / 2, -0.05, PART.stone))
  // the frame: a thick carved stone ring, brass rims, rivets, the bolts' iron keepers
  parts.push(tag(new TorusGeometry((R + F) / 2 + 0.02, (F - R) / 2, 12, 72).translate(0, y, 0), PART.stone))
  parts.push(tag(new TorusGeometry(R + 0.03, 0.035, 8, 72).translate(0, y, 0.12), PART.brass))
  parts.push(tag(new TorusGeometry(F, 0.03, 8, 72).translate(0, y, 0.08), PART.frame))
  for (let k = 0; k < 32; k++) {
    const a = (k / 32) * Math.PI * 2
    parts.push(ball(0.018, Math.sin(a) * (R + 0.14), y + Math.cos(a) * (R + 0.14), 0.15, PART.polished, 6))
  }
  for (const sx of [-0.35, 0.35]) for (const sy of [-1, 1]) {
    const ey = y + sy * Math.sqrt(R * R - sx * sx)
    parts.push(box(0.12, 0.1, 0.2, sx, ey + sy * 0.12, cz - 0.04, PART.iron))
  }
  for (const sx of [-1, 1]) {
    crest(parts, sx * 0.9, y + F - 0.1, 0.16, 0.1, { tube: 0.008 })
    scroll(parts, sx * (F + 0.02), y - 0.3, 0.1, 0.12, { flip: -sx, tube: 0.01, rot: Math.PI * 0.5 })
  }
  // the hinge knuckles on the left
  const hx = lay.hinge.lx
  const hz = lay.hinge.lz
  for (const sy of [-0.6, 0.6]) {
    parts.push(cyl(0.05, 0.05, 0.24, hx, y + sy, hz, PART.polished, 14))
    parts.push(box(0.3, 0.1, hz - 0.1, hx - 0.12, y + sy, (hz + 0.1) / 2, PART.iron)) // its bracket on the frame's face
  }
  // the door (piece 12, on its left hinge): dark iron, a patina face, polished rings, rivets, the handwheel (spin 3), the eye the branch strikes
  const door = []
  const fz = cz + dz / 2 // the door's face
  door.push(tag(new CylinderGeometry(R, R, dz, 72).rotateX(Math.PI / 2).translate(0, y, cz), PART.iron))
  door.push(tag(new CylinderGeometry(R * 0.94, R * 0.94, 0.02, 72).rotateX(Math.PI / 2).translate(0, y, fz + 0.005), PART.patina))
  for (const rr of [R * 0.9, R * 0.62, R * 0.34]) door.push(tag(new TorusGeometry(rr, 0.016, 6, 64).translate(0, y, fz + 0.014), PART.polished))
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2
    door.push(ball(0.016, Math.sin(a) * R * 0.76, y + Math.cos(a) * R * 0.76, fz + 0.016, PART.brass, 6))
  }
  const wheel = []
  wheel.push(tag(new TorusGeometry(0.26, 0.022, 8, 32).translate(0, y, fz + 0.09), PART.polished))
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2
    wheel.push(rod(V3(0, y, fz + 0.09), V3(Math.sin(a) * 0.26, y + Math.cos(a) * 0.26, fz + 0.09), 0.012, PART.brass, 6))
    wheel.push(ball(0.03, Math.sin(a) * 0.3, y + Math.cos(a) * 0.3, fz + 0.09, PART.polished, 8))
  }
  wheel.push(tag(new CylinderGeometry(0.06, 0.07, 0.1, 16).rotateX(Math.PI / 2).translate(0, y, fz + 0.05), PART.brass))
  for (const g of wheel) door.push(spin(g, 3, 0, y, fz + 0.09, 0, 0, 1))
  door.push(tag(new CylinderGeometry(0.07, 0.07, 0.02, 18).rotateX(Math.PI / 2).translate(0, BY(), fz + 0.02), PART.emitter))
  door.push(tag(new TorusGeometry(0.085, 0.012, 6, 18).translate(0, BY(), fz + 0.03), PART.polished))
  // its hinge arms, out to the knuckles
  for (const sy of [-0.6, 0.6]) door.push(box(-R + 0.3 - hx, 0.08, 0.05, (hx - R + 0.3) / 2, y + sy, hz - 0.01, PART.brass))
  const hingeOpts = { pivot: [hx, y, hz], turn: [0, -1, 0] }
  parts.push(...asPiece(door, PIECE_DOOR, hingeOpts))
  // the bolts (pieces 13..16): top and bottom, they slide back into the door, then swing with it
  for (let k = 0; k < BOLTS; k++) {
    const sx = k % 2 ? 0.35 : -0.35
    const sy = k < 2 ? 1 : -1
    const ey = y + sy * Math.sqrt(R * R - sx * sx)
    const g = [rod(V3(sx, ey - sy * 0.14, cz), V3(sx, ey + sy * 0.16, cz), 0.035, PART.polished, 12), ball(0.04, sx, ey + sy * 0.16, cz, PART.brass, 10)]
    parts.push(...asPiece(g, PIECE_BOLT + k, { ...hingeOpts, slide: [0, 1, 0] }))
  }
  // the mirror inside, behind the door (it never turns)
  stoneBase(parts, 0, V.mirrorZ, 0.34, 0.34, 0.2)
  topMirror(parts, lay, VAULT_MIRROR, mirrorAngle, 0.2)
  // the three equation lecterns: carved stone, the plaque, its lamp (select 0), 4 levers for x
  lay.lecterns.forEach((l, p) => {
    const x = l.lx
    const z = l.lz
    const top = V.plaqueY + 0.17
    stoneBase(parts, x, z, 0.92, 0.46, 0.16)
    parts.push(box(0.84, top - 0.16, 0.36, x, 0.16 + (top - 0.16) / 2, z, PART.stone))
    parts.push(box(0.9, 0.05, 0.42, x, top + 0.025, z, PART.stone))
    plaqueFrame(parts, x, V.plaqueY, z + 0.18, V.plaqueWidth, 0.2, 0.03)
    parts.push(...at(carveText(EQUATIONS[p].text, V.plaqueText, V.plaqueText * 0.17), x, V.plaqueY, z + 0.2)) // (Run 16: 9 cm, were 7)
    bitLamp(parts, 0, p, x, top + 0.1, z, 0.045)
    parts.push(cyl(0.02, 0.03, 0.06, x, top + 0.05, z, PART.brass, 10))
    faceFrame(parts, x, V.leverY, z + 0.19, 4 * V.leverGap + 0.1, 0.4, 0.022)
    for (let j = 0; j < 4; j++) {
      const lv = lay.levers[p * 4 + j]
      leverSlot(parts, lv.lx, lv.ly, z + 0.18, 0.065, 0.3)
      lever(parts, p * 4 + j, lv.lx, lv.ly, z + 0.2, 0.2, 0.03, 0.011)
    }
  })
  // gears behind the frame (they turn), a gauge (how many plaques are right), organ pipes, steam, lanterns
  gearTrain(parts, F + 0.25, 0.85, 0.0, 0.14, 0)
  gauge(parts, F + 0.12, 1.55, 0.12, 0.08, 2)
  organPipes(parts, -F - 0.1, -F + 0.4, 0.35, -0.45, 4, 1.1, 0.04)
  steamValve(parts, lay.steam[0])
  lanterns(parts, lay)
  return finish(parts)
}

