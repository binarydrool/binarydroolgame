import { CylinderGeometry, OctahedronGeometry, SphereGeometry, TorusGeometry, Vector3 } from 'three'
import config from '../game.config.js'
import { PART, tag } from './switchboardParts.js'
import { ball, box, crest, cyl, gauge, organPipes, plaqueFrame, rivets, rod, scroll, stoneBase } from './ornate.js'
import { asPiece, at, carveText, faceFrame, finish, gearTrain, lanterns, showIf, steamValve } from './act2Parts.js'
import { bellows, flywheel, lineLamp, programRoll, rollLines } from './act5Parts.js'
import { crownAt } from '../levels/finale.js'
import { MEMORY, PIECES_OF, SEL_FLASH01, SEL_FLASH23, SEL_FLASHED, WHEELS, level, registerBit } from '../levels/processor.js'
import { SEL_REG } from '../levels/program.js'

// RUN 15'S SHAPES (the Gate finale), each ONE draw (the pieces material),
// in the shared machine materials:
//  buildCradle     the gem cradle beside the Pulley (a carved stone
//                  pedestal, a brass ring of 7 sockets, a gem in each as it
//                  is set) and the crown mirror on the Pulley's frame: the
//                  plate in its brass bezel, its rails behind the frame and
//                  over the top beam, its chain and sheave on a brass gantry
//                  (built in the Pulley's own frame: y up from the sand, z
//                  toward the Gate)
//  buildProcessor  the Gate's processor: its roll of 5 lines, register A,
//                  the memory wall (16 rows of 8 lamps, each address carved
//                  as 4 dots, a brass shutter on each row's light port),
//                  the flash register, 8 glass rods in to a brass and stone
//                  collar round the column's foot, the engine hall, two
//                  lanterns
//  buildCube       the black cube at the top of the dome: 4 side faces that
//                  open like petals, a lid that lifts, glowing edges, a core
//  buildJar        the glass jar: its brass lid (it lifts), the rolled note
//                  inside, its soft glow

const V3 = (x, y, z) => new Vector3(x, y, z)
// a lamp always lit (on) or dark glass, in a brass ring, facing +z (cheap: 128 of them on the memory wall)
function fixedLamp(parts, on, x, y, z, r) {
  parts.push(tag(new SphereGeometry(r, 8, 6).scale(1, 1, 0.6).translate(x, y, z), on ? PART.lamp : PART.lit))
  parts.push(tag(new TorusGeometry(r * 1.2, r * 0.22, 4, 10).translate(x, y, z + 0.004), PART.polished))
}
const TAU = Math.PI * 2
const HEXES = '0123456789ABCDEF'

// ── THE CRADLE AND THE CROWN MIRROR ─────────────────────────────────────
// pieces: 0 the crown mirror (it slides up its path and tips: turn about
// −x, slide y, slide2 −z), 1 its chain (it hangs from the sheave and turns
// toward the crown; its links run up: slide y), 2..8 the 7 gems, 9 the
// sheave. Selects: 0, 1 the chain's pieces shown (CHAIN_BITS a channel),
// 2 the gems set (bit k: gem k).
export const CRADLE_PIECES = { crown: 0, chain: 1, gems: [2, 3, 4, 5, 6, 7, 8], sheave: 9 }
export const CHAIN_BITS = 21
export const SEL_GEMS = 2
export const chainPitch = () => config.crown.link * 0.78
export const chainSegments = () => Math.ceil((config.crown.sheave[0] - 0.08 - config.crown.restY) / config.crown.segment) + 1
export function buildCradle(lay) {
  const C = config.cradle
  const W = config.crown
  const U = config.pulley
  const parts = []
  // the pedestal: a carved stone column on a stepped base, a brass ring of 7 sockets on its top, leaning toward you
  const [px, pz] = C.at
  stoneBase(parts, px, pz, 0.6, 0.52, 0.18)
  parts.push(cyl(0.17, 0.21, C.top - 0.32, px, 0.18 + (C.top - 0.32) / 2, pz, PART.stone, 14))
  parts.push(cyl(0.26, 0.2, 0.12, px, C.top - 0.08, pz, PART.stone, 14))
  parts.push(tag(new TorusGeometry(0.215, 0.012, 6, 28).rotateX(Math.PI / 2).translate(px, C.top - 0.2, pz), PART.brass))
  for (const sx of [-1, 1]) scroll(parts, px + sx * 0.2, C.top - 0.28, pz + 0.12, 0.06, { flip: -sx, tube: 0.006, rot: Math.PI * 0.5 })
  const ring = []
  const ry = C.top + 0.06
  ring.push(tag(new CylinderGeometry(C.ring + 0.07, C.ring + 0.09, 0.05, 36).rotateX(Math.PI / 2), PART.brass))
  ring.push(tag(new TorusGeometry(C.ring + 0.08, 0.012, 6, 36), PART.polished))
  ring.push(tag(new TorusGeometry(C.ring - 0.07, 0.008, 6, 28), PART.polished))
  ring.push(tag(new CylinderGeometry(0.045, 0.045, 0.03, 16).rotateX(Math.PI / 2).translate(0, 0, 0.03), PART.lamp)) // its glowing heart
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * TAU
    const x = Math.sin(a) * C.ring
    const y = Math.cos(a) * C.ring
    ring.push(tag(new TorusGeometry(C.socket, 0.009, 6, 16).translate(x, y, 0.03), PART.polished))
    ring.push(tag(new CylinderGeometry(C.socket * 0.85, C.socket * 0.85, 0.01, 14).rotateX(Math.PI / 2).translate(x, y, 0.026), PART.slot))
  }
  for (const g of ring) g.rotateX(-C.tilt).translate(px, ry, pz)
  parts.push(...ring)
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * TAU
    const g = [tag(new OctahedronGeometry(C.socket * 0.8, 0).scale(1, 1, 0.7).translate(Math.sin(a) * C.ring, Math.cos(a) * C.ring, 0.05), PART.lit)]
    for (const q of g) q.rotateX(-C.tilt).translate(px, ry, pz)
    parts.push(...showIf(asPiece(g, CRADLE_PIECES.gems[k]), SEL_GEMS, 1, k))
  }
  // the crown's rails: up behind the frame, then over the top beam to the front (brass, either side of the plate)
  const s = W.size
  const rx = s / 2 + 0.05
  const p = { y: 0, z: 0, tilt: 0 }
  for (const sx of [-1, 1]) {
    parts.push(rod(V3(sx * rx, 0.12, W.backZ - 0.03), V3(sx * rx, W.topY, W.backZ - 0.03), 0.014, PART.brass, 8))
    parts.push(box(0.08, 0.12, 0.08, sx * rx, 0.06, W.backZ - 0.03, PART.stone))
    let last = null
    for (let i = 0; i <= 12; i++) {
      crownAt(6 / 7 + (i / 12) / 7, p)
      const q = V3(sx * rx, p.y, p.z - 0.03 * Math.cos(p.tilt))
      if (last) parts.push(rod(last, q, 0.012, PART.brass, 6))
      last = q
    }
    parts.push(ball(0.022, sx * rx, W.topY, W.backZ - 0.03, PART.polished, 8))
  }
  // the gantry over the top beam: two brass uprights, a crossbar, the sheave's housing
  const [sy, sz] = W.sheave
  for (const sx of [-1, 1]) {
    parts.push(box(0.05, sy + 0.2 - U.height, 0.05, sx * W.gantryX, (U.height + sy + 0.2) / 2, sz, PART.brass))
    parts.push(ball(0.035, sx * W.gantryX, sy + 0.22, sz, PART.polished, 10))
    scroll(parts, sx * (W.gantryX - 0.08), sy + 0.05, sz + 0.03, 0.06, { flip: -sx, tube: 0.006, rot: Math.PI * 0.25 })
  }
  parts.push(box(2 * W.gantryX + 0.05, 0.05, 0.06, 0, sy + 0.2, sz, PART.iron))
  crest(parts, 0, sy + 0.32, sz, 0.08, { tube: 0.007 })
  parts.push(box(0.05, 0.12, 0.14, 0, sy + 0.1, sz, PART.brass))
  parts.push(box(0.08, 0.16, 0.1, 0, sy, sz, PART.iron)) // (its housing: the chain winds in here)
  parts.push(...asPiece([tag(new TorusGeometry(0.07, 0.016, 6, 20).rotateY(Math.PI / 2).translate(0, sy, sz), PART.polished), box(0.012, 0.13, 0.012, 0, sy, sz, PART.brass), box(0.012, 0.012, 0.13, 0, sy, sz, PART.brass)], CRADLE_PIECES.sheave, { pivot: [0, sy, sz], turn: [1, 0, 0] }))
  // the crown mirror: a thin mirror plate in a brass bezel, built at rest (piece 0: it rides and tips)
  const cy = W.restY
  const cz = W.backZ
  const d = W.depth
  const g = [box(s, s, d * 0.6, 0, cy, cz - d * 0.2, PART.iron), box(s - 0.07, s - 0.07, 0.01, 0, cy, cz + d * 0.1 + 0.005, PART.polished)]
  for (const sy2 of [-1, 1]) g.push(box(s + 0.02, 0.04, d * 0.7, 0, cy + sy2 * (s / 2 - 0.01), cz + d * 0.1, PART.brass))
  for (const sx of [-1, 1]) g.push(box(0.04, s - 0.04, d * 0.7, sx * (s / 2 - 0.01), cy, cz + d * 0.1, PART.brass))
  g.push(tag(new TorusGeometry(s * 0.56, 0.008, 6, 40).translate(0, cy, cz + d * 0.1 + 0.012), PART.polished))
  g.push(tag(new TorusGeometry(0.025, 0.006, 6, 12).rotateY(Math.PI / 2).translate(0, cy + s / 2 + 0.03, cz), PART.brass)) // its hook ring
  for (const sx of [-1, 1]) g.push(cyl(0.012, 0.012, 0.05, 0, 0, 0, PART.polished, 8).rotateZ(Math.PI / 2).translate(sx * (s / 2 + 0.03), cy, cz)) // its guide pins in the rails
  parts.push(...asPiece(g, CRADLE_PIECES.crown, { pivot: [0, cy, cz], turn: [-1, 0, 0], slide: [0, 1, 0] }))
  // its chain: hanging straight down from the sheave (piece 1 turns it toward the crown), its links in short pieces (each shown while it is above the crown)
  const pitch = chainPitch()
  const n = Math.ceil((sy - 0.08 - W.restY) / pitch) + 4
  const segs = chainSegments()
  for (let i = 0; i < n; i++) {
    const dd = 0.08 + (i + 0.5) * pitch
    const j = Math.min(segs - 1, Math.floor((dd - 0.08) / W.segment))
    const link = new TorusGeometry(W.link * 0.32, 0.0065, 5, 10).scale(1, 1.6, 1)
    if (i % 2) link.rotateY(Math.PI / 2)
    const l = [tag(link.translate(0, sy - dd, sz), PART.iron)]
    parts.push(...showIf(asPiece(l, CRADLE_PIECES.chain, { pivot: [0, sy, sz], turn: [1, 0, 0], slide: [0, 1, 0] }), j < CHAIN_BITS ? 0 : 1, 1, j % CHAIN_BITS))
  }
  return finish(parts)
}

// ── THE PROCESSOR ───────────────────────────────────────────────────────
// pieces: processor.js PIECES_OF (0..3 the wheels, 4..19 the rows'
// shutters, 20..27 the glass rods, 28 the bellows, 29 the flywheel, 30 its
// piston). Selects: program.js SEL_* (the lines' bytes, the pointer,
// register A) and processor.js SEL_FLASH01, SEL_FLASH23, SEL_FLASHED.
export function buildProcessor(lay) {
  const C = config.processor
  const P = PIECES_OF
  const parts = []
  // the roll (5 lines: LOAD, FLASH, jump if zero, ADD, JUMP punched), register A under it
  programRoll(parts, lay, rollLines(level.programOf([0, 0, 0, 0]), WHEELS, P.wheels))
  const R = lay.roll
  const ay = R.bottom - 0.16
  parts.push(box(0.36, 0.1, 0.03, R.cx, ay, R.z - 0.02, PART.iron))
  for (let j = 0; j < 4; j++) lineLamp(parts, SEL_REG, 3 - j, R.cx - 0.06 + (j - 1.5) * 0.06, ay, R.z + 0.002, 0.017)
  parts.push(...at(carveText('A', 0.04, 0.007), R.cx - 0.24, ay, R.z + 0.002))
  // the memory wall: riveted iron in a brass frame on a carved stone base; 16 rows
  const M = lay.wall
  const wb = M.bottom
  stoneBase(parts, M.x, M.z, M.width + 0.2, M.depth + 0.14, 0.2)
  parts.push(box(M.width, M.top - 0.2, M.depth, M.x, 0.2 + (M.top - 0.2) / 2, M.z, PART.iron))
  const face = M.z + M.depth / 2
  faceFrame(parts, M.x, (wb + M.top) / 2, face + 0.006, M.width + 0.03, M.top - wb + 0.04, 0.024)
  crest(parts, M.x, M.top + 0.12, M.z, 0.1, { tube: 0.008 })
  for (const sx of [-1, 1]) scroll(parts, M.x + sx * (M.width / 2 + 0.04), M.top - 0.12, face, 0.07, { flip: sx, tube: 0.007, rot: Math.PI * 0.5 })
  for (let a = 0; a < 16; a++) {
    const y = M.rowY(a)
    parts.push(box(M.width - 0.06, M.pitch * 0.8, 0.004, M.x, y, face + 0.002, PART.slot))
    // its address carved as 4 dots (filled = 1, the high bit on the left)
    for (let k = 0; k < 4; k++) {
      const x = M.dotX(k)
      if ((a >> (3 - k)) & 1) parts.push(tag(new CylinderGeometry(0.011, 0.011, 0.006, 10).rotateX(Math.PI / 2).translate(x, y, face + 0.006), PART.engrave))
      else parts.push(tag(new TorusGeometry(0.01, 0.0025, 4, 10).translate(x, y, face + 0.005), PART.carve))
    }
    // a pointer lamp while register A points here
    const px = M.dotX(0) - 0.045
    parts.push(...showIf([ball(0.014, px, y, face + 0.01, PART.lamp, 8)], SEL_REG, 0, a))
    parts.push(ball(0.011, px, y, face + 0.008, PART.lit, 8))
    // its byte: 8 lamps, always lit where it holds a 1
    for (let j = 0; j < 8; j++) fixedLamp(parts, ((MEMORY[a] >> (7 - j)) & 1) === 1, M.lampX(j), y, face + 0.008, 0.016)
    // its light port at the row's end, under a brass shutter (it swings up while this row is flashed)
    const sx = M.shutterX
    parts.push(tag(new CylinderGeometry(0.03, 0.03, 0.01, 14).rotateX(Math.PI / 2).translate(sx, y, face + 0.004), PART.slot))
    parts.push(...showIf([tag(new CylinderGeometry(0.026, 0.026, 0.012, 14).rotateX(Math.PI / 2).translate(sx, y, face + 0.008), PART.lamp)], SEL_FLASHED, 0, a))
    const sh = [box(0.075, 0.075, 0.008, sx, y - 0.0375, face + 0.018, PART.brass), ball(0.008, sx, y - 0.065, face + 0.024, PART.polished, 6)]
    for (const q of sh) q.translate(0, 0.0375, 0)
    parts.push(...asPiece(sh, P.shutters[a], { pivot: [sx, y + 0.0375, face + 0.018], turn: [1, 0, 0] }))
    parts.push(box(0.085, 0.008, 0.012, sx, y + 0.042, face + 0.014, PART.polished))
  }
  // the flash register: a brass panel on an iron stand, 4 rows of 8 lamps (the bytes flashed this run, in order)
  const Q = lay.register
  stoneBase(parts, Q.x, Q.z - 0.05, 0.62, 0.36, 0.16)
  parts.push(box(0.09, Q.y - 0.3, 0.09, Q.x, 0.16 + (Q.y - 0.3) / 2, Q.z - 0.08, PART.iron))
  const top = Q.rowY(0) + 0.1
  const bot = Q.rowY(3) - 0.1
  const qz = Q.z
  parts.push(box(0.6, top - bot, 0.04, Q.x, (top + bot) / 2, qz - 0.02, PART.iron))
  plaqueFrame(parts, Q.x, (top + bot) / 2, qz + 0.002, 0.62, top - bot + 0.02, 0.018)
  for (let k = 0; k < 4; k++) {
    const y = Q.rowY(k)
    for (let j = 0; j < 8; j++) lineLamp(parts, k < 2 ? SEL_FLASH01 : SEL_FLASH23, registerBit(k, j), Q.lampX(j), y, qz + 0.014, 0.017)
    parts.push(...at(carveText(HEXES[k + 1], 0.04, 0.007), Q.x - 0.27, y, qz + 0.014))
  }
  crest(parts, Q.x, top + 0.1, qz - 0.02, 0.07, { tube: 0.006 })
  // the 8 glass rods from the wall's foot along the sand in to the collar round the column's foot (each a piece: it glows with its bit)
  const Rd = lay.rods
  for (let j = 0; j < 8; j++) {
    const x = Rd.x(j)
    const g = [rod(V3(x, 0.55, Rd.z0 + 0.04), V3(x, Rd.y, Rd.z0 - 0.1), config.act5.rod, PART.lit, 8), rod(V3(x, Rd.y, Rd.z0 - 0.1), V3(x, Rd.y, Rd.z1), config.act5.rod, PART.lit, 8), rod(V3(x, Rd.y, Rd.z1), V3(x, config.processor.footRing.height + 0.02, Rd.z1 - 0.12), config.act5.rod, PART.lit, 8)]
    parts.push(...asPiece(g, P.rods[j]))
  }
  for (const q of lay.posts) {
    parts.push(box(0.03, Rd.y - 0.02, 0.03, q.lx, (Rd.y - 0.02) / 2, q.lz, PART.brass))
    parts.push(box(8 * Rd.gap + 0.03, 0.014, 0.04, q.lx, Rd.y - 0.025, q.lz, PART.polished))
  }
  // the collar round the column's foot (a carved stone ring with a brass rim, the rods feed it)
  const F = config.processor.footRing
  const g0 = lay.gate
  parts.push(tag(new CylinderGeometry(F.radius + 0.12, F.radius + 0.2, F.height, 72, 1, true).translate(g0.lx, F.height / 2, g0.lz), PART.stone))
  parts.push(tag(new TorusGeometry(F.radius + 0.12, 0.03, 6, 96).rotateX(Math.PI / 2).translate(g0.lx, F.height, g0.lz), PART.brass))
  parts.push(tag(new TorusGeometry(F.radius - 0.2, 0.02, 6, 96).rotateX(Math.PI / 2).translate(g0.lx, F.height - 0.02, g0.lz), PART.polished))
  parts.push(tag(new CylinderGeometry(F.radius + 0.12, F.radius + 0.12, 0.02, 72, 1, false).translate(g0.lx, F.height - 0.01, g0.lz), PART.stone))
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * TAU
    parts.push(ball(0.028, g0.lx + Math.sin(a) * (F.radius + 0.12), F.height + 0.03, g0.lz + Math.cos(a) * (F.radius + 0.12), PART.polished, 8))
  }
  // its engine hall: organ pipes behind, bellows, a flywheel and its piston, a gauge, gears, steam, two lanterns
  const H = config.processor.hall
  const [x0, x1, z, n, h] = H.pipes
  organPipes(parts, x0, x1, 0, z, n, h, 0.045)
  bellows(parts, H.bellows[0], H.bellows[1], P.bellows, 0.48, 0.4)
  flywheel(parts, H.flywheel[0], 0.6, H.flywheel[1], H.flywheel[2], P.flywheel, P.piston)
  gauge(parts, R.cx + R.hw - 0.12, R.top + R.pitch * 0.55 + 0.17, R.z - 0.02, 0.06, 2)
  gearTrain(parts, Q.x + 0.42, 0.55, Q.z - 0.08, 0.08, 0)
  steamValve(parts, lay.steam[0])
  lanterns(parts, lay)
  return finish(parts)
}

// ── THE CUBE ────────────────────────────────────────────────────────────
// Centered on its middle. pieces: 0..3 the side faces (+z, −z, +x, −x:
// each swings out about its bottom edge), 4 the lid (it lifts), 5 the
// core, 6 the bottom (it never moves: a piece for its edges' glow).
export const CUBE_PIECES = { sides: [0, 1, 2, 3], lid: 4, core: 5, bottom: 6 }
export function buildCube() {
  const s = config.finale.cube.size
  const h = s / 2
  const t = s * 0.03
  const e = s * 0.012
  const parts = []
  // a side face (slab with glowing edges), built facing +z, then turned into place
  const face = () => {
    const g = [box(s - 2 * t, s - 2 * t, t, 0, 0, h - t / 2, PART.slot)]
    for (const sy of [-1, 1]) g.push(box(s, e, e, 0, sy * (h - e / 2), h, PART.lit))
    for (const sx of [-1, 1]) g.push(box(e, s, e, sx * (h - e / 2), 0, h, PART.lit))
    g.push(tag(new TorusGeometry(s * 0.18, e * 0.6, 6, 40).translate(0, 0, h + 0.01), PART.lit)) // a glowing ring on each face
    return g
  }
  const sides = [
    [0, [1, 0, 0], [0, -h, h]],
    [Math.PI, [-1, 0, 0], [0, -h, -h]],
    [Math.PI / 2, [0, 0, -1], [h, -h, 0]],
    [-Math.PI / 2, [0, 0, 1], [-h, -h, 0]],
  ]
  sides.forEach(([yaw, axis, pivot], i) => {
    const g = face()
    for (const q of g) q.rotateY(yaw)
    parts.push(...asPiece(g, CUBE_PIECES.sides[i], { pivot, turn: axis }))
  })
  const lid = face()
  for (const q of lid) q.rotateX(-Math.PI / 2)
  parts.push(...asPiece(lid, CUBE_PIECES.lid, { slide: [0, 1, 0] }))
  const bottom = face()
  for (const q of bottom) q.rotateX(Math.PI / 2)
  parts.push(...asPiece(bottom, CUBE_PIECES.bottom))
  // its eye on the bottom, where the beam goes in, and the core inside
  parts.push(tag(new CylinderGeometry(s * 0.08, s * 0.08, e, 24).translate(0, -h - e / 2, 0), PART.lamp))
  parts.push(...asPiece([tag(new SphereGeometry(s * 0.22, 24, 16), PART.lit), tag(new OctahedronGeometry(s * 0.3, 0), PART.lit)], CUBE_PIECES.core, { turn: [0, 1, 0] }))
  return finish(parts)
}

// ── THE JAR ─────────────────────────────────────────────────────────────
// Its origin is its foot's middle. pieces: 0 the lid (it lifts), 1 the
// rolled note inside (it is gone once it rises: select 0), 2 its glow.
export const JAR_PIECES = { lid: 0, roll: 1, glow: 2 }
export function buildJar() {
  const J = config.finale.jar
  const r = J.radius
  const h = J.height
  const parts = []
  parts.push(tag(new CylinderGeometry(r * 0.92, r, h * 0.9, 28, 1, true).translate(0, h * 0.45, 0), PART.lanternGlass))
  parts.push(tag(new SphereGeometry(r * 0.92, 28, 10, 0, TAU, 0, Math.PI / 2).scale(1, 0.4, 1).translate(0, h * 0.9, 0), PART.lanternGlass))
  parts.push(cyl(r, r * 0.95, 0.02, 0, 0.01, 0, PART.lanternGlass, 28))
  parts.push(tag(new TorusGeometry(r * 0.99, 0.008, 6, 28).rotateX(Math.PI / 2).translate(0, 0.02, 0), PART.brass))
  parts.push(tag(new TorusGeometry(r * 0.62, 0.01, 6, 24).rotateX(Math.PI / 2).translate(0, h * 0.97, 0), PART.brass))
  const lid = [cyl(r * 0.66, r * 0.66, 0.045, 0, h + 0.02, 0, PART.brass, 24), cyl(r * 0.5, r * 0.6, 0.02, 0, h + 0.05, 0, PART.polished, 24), ball(0.022, 0, h + 0.08, 0, PART.polished, 10)]
  lid.push(tag(new TorusGeometry(r * 0.66, 0.006, 6, 24).rotateX(Math.PI / 2).translate(0, h + 0.042, 0), PART.polished))
  parts.push(...asPiece(lid, JAR_PIECES.lid, { slide: [0, 1, 0] }))
  // the rolled note inside, tied with a thread
  const roll = [tag(new CylinderGeometry(0.03, 0.03, h * 0.55, 16).rotateZ(0.25).translate(0, h * 0.42, 0), PART.paper), tag(new TorusGeometry(0.031, 0.004, 4, 14).rotateX(Math.PI / 2).rotateZ(0.25).translate(0, h * 0.42, 0), PART.wood)]
  parts.push(...showIf(asPiece(roll, JAR_PIECES.roll), 0, 0, 0))
  parts.push(...asPiece([ball(r * 0.5, 0, h * 0.35, 0, PART.lit, 14)], JAR_PIECES.glow))
  return finish(parts)
}
