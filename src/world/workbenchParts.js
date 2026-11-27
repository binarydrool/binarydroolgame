import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three'
import config from '../game.config.js'
import { PART, tag } from './switchboardParts.js'
import { box, crest, cyl, gauge, lantern, rivets, scroll, stoneBase } from './ornate.js'
import { asPiece, at, carveText, faceFrame, finish, gearTrain, lever, leverSlot, showIf } from './act2Parts.js'
import { lineLamp, pixelBoard, programRoll } from './act5Parts.js'
import { LINES, PIECES_OF, SEL, GATE_BITS, SIGN_HUNDRED, SIGN_MINUS, SIGN_TENS, TOOLS } from '../levels/workbench.js'
import { Vector3 } from 'three'

// THE WORKBENCH (Run 16): ONE draw (the pieces material), built once. A
// long brass and stone table at the Gate with three tools' upright stone
// panels on its top (the byte register, the gate bench, the 4 bit adder),
// the program roll standing on its own legs behind the table's right end,
// its little pixel board on its stand beside it and the flash lamps on the
// table in front of the roll. A tool not earned yet hides behind a covered
// brass plate (select SEL.tools: its bit clear shows the cover) and its
// levers are gone. Scene space: x left to right as you face it, y up from
// the sand, z toward you. Pieces and selects: levels/workbench.js.

const V3 = (x, y, z) => new Vector3(x, y, z)
const HEX = '0123456789ABCDEF'
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const shown = (list, tool) => showIf(list, SEL.tools, 1, tool)
const covered = (list, tool) => showIf(list, SEL.tools, 2, tool)

// a lamp lit while bit `bit` of select `ch` is set (dark glass while clear)
const lamp = (parts, ch, bit, x, y, z, r = 0.026) => lineLamp(parts, ch, bit, x, y, z, r)
// a covered brass plate over a w × h window at (x, y), in front of z (shown while `tool` isn't earned)
function cover(parts, tool, x, y, z, w, h) {
  const g = [box(w, h, 0.014, x, y, z + 0.007, PART.brass)]
  for (const sy of [-1, 1]) g.push(box(w + 0.02, 0.016, 0.02, x, y + sy * (h / 2), z + 0.01, PART.polished))
  for (const sx of [-1, 1]) g.push(box(0.016, h, 0.02, x + sx * (w / 2), y, z + 0.01, PART.polished))
  g.push(tag(new SphereGeometry(0.022, 10, 6).scale(1, 1, 0.6).translate(x, y, z + 0.018), PART.polished))
  parts.push(...covered(g, tool))
}
// a readout window: a polished frame round w × h at (x, y) on a face at z
function windowFrame(parts, x, y, z, w, h) {
  parts.push(box(w, h, 0.006, x, y, z + 0.002, PART.slot))
  faceFrame(parts, x, y, z + 0.008, w + 0.03, h + 0.03, 0.014)
}
// one glyph place: every text in `glyphs` carved there, each shown while select `ch` equals its value (mode 0) or has its bit set (mode 1)
function glyphs(parts, ch, mode, list, x, y, z, h) {
  for (const [text, v] of list) parts.push(...showIf(at(carveText(text, h, h * 0.17, PART.lamp, 0.006), x, y, z), ch, mode, v))
}

function table(parts) {
  const T = config.workbench.table
  const w = T.width
  const d = T.depth
  const h = T.height
  // carved stone legs on a stone footing, a stone top with a brass band
  for (const sx of [-1, 1]) {
    stoneBase(parts, sx * (w / 2 - 0.3), 0, 0.5, d - 0.1, 0.12)
    parts.push(box(0.34, h - 0.2, d - 0.3, sx * (w / 2 - 0.3), 0.12 + (h - 0.2) / 2, 0, PART.stone))
    scroll(parts, sx * (w / 2 - 0.47), h - 0.16, d / 2 - 0.16, 0.08, { flip: -sx, tube: 0.008, rot: Math.PI * 0.5 })
  }
  parts.push(box(w - 0.8, 0.16, 0.12, 0, 0.32, 0, PART.stone)) // the stretcher
  parts.push(box(w, 0.08, d, 0, h - 0.04, 0, PART.stone))
  parts.push(box(w + 0.03, 0.03, d + 0.03, 0, h - 0.085, 0, PART.brass))
  for (const sz of [-1, 1]) parts.push(box(w + 0.04, 0.025, 0.02, 0, h - 0.012, sz * (d / 2 + 0.005), PART.polished))
  rivets(parts, V3(-w / 2 + 0.1, h - 0.085, d / 2 + 0.017), V3(w / 2 - 0.1, h - 0.085, d / 2 + 0.017), 14, 0.008, V3(0, 0, 1))
  crest(parts, 0, h - 0.18, d / 2 + 0.02, 0.11, { tube: 0.008 })
}

// an upright stone panel standing on the table top, its brass frame
function panel(parts, x, width) {
  const T = config.workbench.table
  const P = config.workbench.panel
  const h = P.top - T.height
  parts.push(box(width, h, P.depth, x, T.height + h / 2, P.z, PART.stone))
  parts.push(box(width + 0.04, 0.05, P.depth + 0.04, x, P.top + 0.025, P.z, PART.stone))
  faceFrame(parts, x, T.height + h / 2, P.z + P.depth / 2 + 0.012, width - 0.02, h - 0.02, 0.026)
  for (const sx of [-1, 1]) scroll(parts, x + sx * (width / 2 - 0.08), P.top + 0.07, P.z + P.depth / 2 - 0.02, 0.05, { flip: sx, tube: 0.006, rot: Math.PI * 0.5 })
}

function register(parts, lay) {
  const B = config.workbench
  const P = B.panel
  const R = lay.register
  const f = lay.face
  const w = P.widths[0]
  panel(parts, R.x, w)
  // 8 levers (up = 1, the left the high bit), their lamps
  R.levers.forEach((lv, i) => {
    leverSlot(parts, lv.lx, lv.ly, f, 0.08, 0.32)
    const g = []
    lever(g, PIECES_OF.register + i, lv.lx, lv.ly, lv.lz, 0.2, 0.034, 0.012)
    parts.push(...shown(g, TOOLS.register))
    lamp(parts, SEL.byte, 7 - i, lv.lx, R.lampY, f + 0.008)
  })
  // the readouts: hex (two digits), its capital letter (blank if none), signed (−128 to 127)
  const h = B.digit
  const y = R.readY
  const hx = R.x - 0.29
  windowFrame(parts, hx, y, f, 0.17, h + 0.05)
  glyphs(parts, SEL.hexHi, 0, [...HEX].map((c, v) => [c, v]), hx - 0.04, y, f + 0.008, h)
  glyphs(parts, SEL.hexLo, 0, [...HEX].map((c, v) => [c, v]), hx + 0.04, y, f + 0.008, h)
  const lx = R.x - 0.06
  windowFrame(parts, lx, y, f, 0.1, h + 0.05)
  glyphs(parts, SEL.letter, 0, [...LETTERS].map((c, i) => [c, i + 1]), lx, y, f + 0.008, h)
  cover(parts, TOOLS.letter, lx, y, f + 0.02, 0.13, h + 0.08)
  const sx = R.x + 0.24
  windowFrame(parts, sx, y, f, 0.31, h + 0.05)
  const at4 = (k) => sx - 0.105 + k * 0.07
  glyphs(parts, SEL.signed, 1, [['-', SIGN_MINUS]], at4(0), y, f + 0.008, h)
  glyphs(parts, SEL.signed, 1, [['1', SIGN_HUNDRED]], at4(1), y, f + 0.008, h)
  glyphs(parts, SEL.signed, 1, Array.from({ length: 10 }, (_, d) => [`${d}`, SIGN_TENS + d]), at4(2), y, f + 0.008, h)
  glyphs(parts, SEL.signed, 1, Array.from({ length: 10 }, (_, d) => [`${d}`, d]), at4(3), y, f + 0.008, h)
  cover(parts, TOOLS.signed, sx, y, f + 0.02, 0.34, h + 0.08)
  // the whole register covered until the Switchboard is solved
  cover(parts, TOOLS.register, R.x, (config.workbench.table.height + P.top) / 2, f + 0.03, w - 0.06, P.top - config.workbench.table.height - 0.06)
}

function gateBench(parts, lay) {
  const B = config.workbench
  const P = B.panel
  const G = lay.gates
  const f = lay.face
  const w = P.widths[1]
  panel(parts, G.x, w)
  G.levers.forEach((lv, j) => {
    leverSlot(parts, lv.lx, lv.ly, f, 0.08, 0.32)
    const g = []
    lever(g, PIECES_OF.a + j, lv.lx, lv.ly, lv.lz, 0.2, 0.034, 0.012)
    parts.push(...shown(g, TOOLS.gates))
    parts.push(...at(carveText(j ? 'B' : 'A', 0.06, 0.011), lv.lx, lv.ly - 0.22, f + 0.004))
    lamp(parts, SEL.gates, j ? GATE_BITS.b : GATE_BITS.a, lv.lx, P.lampY, f + 0.008)
  })
  // the crystal socket: a brass ring holding the crystal (it turns to its kind; it glows with its output)
  const C = G.crystal
  parts.push(tag(new TorusGeometry(0.075, 0.014, 8, 24).translate(C.lx, C.ly, f + 0.012), PART.polished))
  parts.push(...shown([cyl(0.05, 0.06, 0.06, C.lx, C.ly - 0.12, f + 0.05, PART.brass, 14)], TOOLS.gates))
  const cr = [tag(new CylinderGeometry(0.045, 0.045, 0.16, 6).translate(C.lx, C.ly, C.lz), PART.lit), tag(new CylinderGeometry(0.045, 0.0, 0.05, 6).translate(C.lx, C.ly + 0.105, C.lz), PART.lit), tag(new CylinderGeometry(0.0, 0.045, 0.05, 6).translate(C.lx, C.ly - 0.105, C.lz), PART.lit)]
  parts.push(...shown(asPiece(cr, PIECES_OF.crystal, { pivot: [C.lx, C.ly, C.lz], turn: [0, 1, 0] }), TOOLS.gates))
  // its etched truth table: 4 squares (A B = 00, 01, 10, 11), lit where the gate gives 1
  for (let k = 0; k < 4; k++) {
    const x = C.lx - 0.105 + k * 0.07
    const y = P.readY + 0.01
    parts.push(...showIf([box(0.05, 0.05, 0.008, x, y, f + 0.008, PART.lamp)], SEL.gates, 1, GATE_BITS.table + k))
    parts.push(...showIf([box(0.05, 0.05, 0.008, x, y, f + 0.008, PART.lit)], SEL.gates, 2, GATE_BITS.table + k))
    for (let q = 0; q < 2; q++) parts.push(tag(new SphereGeometry(0.008, 6, 4).translate(x - 0.012 + q * 0.024, y - 0.045, f + 0.006), ((k >> (1 - q)) & 1) ? PART.engrave : PART.carve)) // the combination as two dots (filled = 1)
  }
  windowFrame(parts, C.lx, P.readY + 0.01, f - 0.004, 0.3, 0.1)
  // its output lamp, bigger
  lamp(parts, SEL.gates, GATE_BITS.out, G.outX, C.ly, f + 0.01, 0.042)
  parts.push(...at(carveText('=', 0.06, 0.011), G.outX - 0.085, C.ly, f + 0.004))
  cover(parts, TOOLS.gates, G.x, (config.workbench.table.height + P.top) / 2, f + 0.03, w - 0.06, P.top - config.workbench.table.height - 0.06)
}

function adder(parts, lay) {
  const B = config.workbench
  const P = B.panel
  const A = lay.adder
  const f = lay.face
  const w = P.widths[2]
  panel(parts, A.x, w)
  const rows = [A.a, A.b]
  rows.forEach((row, r) => {
    row.forEach((lv, i) => {
      leverSlot(parts, lv.lx, lv.ly, f, 0.08, 0.16)
      const g = []
      lever(g, PIECES_OF.adder + r * 4 + i, lv.lx, lv.ly, lv.lz, 0.16, 0.03, 0.011)
      parts.push(...shown(g, TOOLS.adder))
    })
  })
  parts.push(...at(carveText('+', 0.08, 0.014), A.b[0].lx - 0.14, (A.a[0].ly + A.b[0].ly) / 2, f + 0.004))
  // the sum: 5 lamps (the carry on the left), under a polished rule, '=' carved before them
  const y = P.readY
  parts.push(box(0.56, 0.008, 0.006, A.x + 0.03, y - 0.065, f + 0.003, PART.polished))
  parts.push(...at(carveText('=', 0.08, 0.014), A.b[0].lx - 0.26, y, f + 0.004))
  for (let k = 0; k < 5; k++) lamp(parts, SEL.adder, 12 - k, A.b[0].lx - B.leverGap + k * B.leverGap, y, f + 0.008, 0.03)
  cover(parts, TOOLS.adder, A.x, (config.workbench.table.height + P.top) / 2, f + 0.03, w - 0.06, P.top - config.workbench.table.height - 0.06)
}

function roll(parts, lay) {
  const R = lay.roll
  const lines = Array.from({ length: LINES }, (_, i) => ({ op: { piece: PIECES_OF.wheels + 2 * i, digits: [1, 2, 3, 4, 5] }, arg: { piece: PIECES_OF.wheels + 2 * i + 1 } }))
  programRoll(parts, { roll: R }, lines)
  // covered until Instructions is solved: a brass lid over the roll's face (in front of its wheels)
  const top = R.top + R.pitch * 0.55
  const bottom = R.bottom - 0.02
  const z = R.wz + config.program.wheel.radius + 0.02
  cover(parts, TOOLS.roll, R.cx, (top + bottom) / 2, z, 2 * R.hw + 0.06, top - bottom + 0.06)
  for (const sx of [-1, 1]) parts.push(...covered([box(0.02, top - bottom + 0.06, z - R.z + 0.02, R.cx + sx * (R.hw + 0.04), (top + bottom) / 2, (z + R.z) / 2, PART.brass)], TOOLS.roll))
  // the flash lamps on the table in front of it: a brass bar of 8 (the byte FLASH sends: at memory address A)
  const F = lay.flash
  parts.push(box(0.5, 0.06, 0.1, F.x, F.y - 0.03, F.z, PART.brass))
  parts.push(box(0.46, 0.012, 0.03, F.x, F.y + 0.005, F.z - 0.045, PART.polished))
  for (let j = 0; j < 8; j++) lamp(parts, SEL.flash, 7 - j, F.x + (j - 3.5) * 0.055, F.y + 0.012, F.z, 0.02)
  cover(parts, TOOLS.flash, F.x, F.y + 0.02, F.z + 0.03, 0.5, 0.07)
  // its pixel board on its stand (the trail, register A's lamps, the bot)
  const Bd = lay.board
  pixelBoard(parts, { x: Bd.x, y: Bd.y, z: Bd.z }, Bd.cell, { lit: SEL.trail, reg: SEL.reg }, PIECES_OF.bot, { botSize: Bd.cell / config.program.cell })
}

export function buildWorkbench(lay) {
  const parts = []
  table(parts)
  register(parts, lay)
  gateBench(parts, lay)
  adder(parts, lay)
  roll(parts, lay)
  // life: a gauge and a gear train on the table's end, the two lanterns
  const T = config.workbench.table
  gauge(parts, -T.width / 2 + 0.2, T.height + 0.2, T.depth / 2 - 0.25, 0.07, 2)
  gearTrain(parts, -T.width / 2 + 0.12, 0.5, T.depth / 2 - 0.08, 0.07, 0)
  for (const l of lay.lanterns) lantern(parts, l.lx, l.y - lay.center.y, l.lz)
  return finish(parts)
}
