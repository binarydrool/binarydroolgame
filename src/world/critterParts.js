import { ConeGeometry, CylinderGeometry, LatheGeometry, SphereGeometry, TorusGeometry, Vector2 } from 'three'
import config from '../game.config.js'
import { PART, spin, tag } from './switchboardParts.js'
import { asPiece, finish, stroke } from './act2Parts.js'
import { JESTER_LIMB } from './critters.js'

// (Run 18) THE RABBIT'S AND THE JESTER'S SHAPES: ONE draw each (the
// machine family's pieces shader: their moving parts are pieces, turned
// and slid by critters.js rabbitPose / jesterPose). Facing +z, standing on
// y = 0. The rabbit is soft white fur; the jester a brass automaton in
// worn red and black velvet motley, a painted porcelain face, a three
// pointed cap with brass bells (they swing by themselves: spin channels
// past 8), a wind up key in his back.

// (a shape built at 1 and scaled: its pivots and spin centers scale with it)
function scaled(geo, k) {
  if (k === 1) return geo
  geo.scale(k, k, k)
  for (const [name, w] of [['aPivot', 3], ['aSpin', 4]]) {
    const a = geo.attributes[name]
    if (!a) continue
    for (let i = 0; i < a.count; i++) for (let j = 0; j < 3; j++) a.array[i * w + j] *= k
  }
  return geo
}
const sph = (r, w, h, part, sx = 1, sy = 1, sz = 1, x = 0, y = 0, z = 0) => tag(new SphereGeometry(r, w, h).scale(sx, sy, sz).translate(x, y, z), part)
const rodY = (r0, r1, len, part, x, yTop, z, segs = 10) => tag(new CylinderGeometry(r0, r1, len, segs).translate(x, yTop - len / 2, z), part)

// THE RABBIT (sitting about rabbit.size tall). Pieces: 0 its body, 1 its
// hind legs, 2 its forelegs, 3 and 4 its ears, 5 its head, 6 its tail.
export function buildRabbit() {
  const k = config.jester.rabbit.size / 0.35
  const P = PART.fur
  const parts = []
  parts.push(...asPiece([sph(0.13, 16, 12, P, 1, 0.95, 1.35, 0, 0.13, -0.02)], 0, { pivot: [0, 0.06, 0], turn: [1, 0, 0] }))
  const hind = []
  for (const sx of [-1, 1]) {
    hind.push(sph(0.07, 10, 8, P, 0.8, 1, 1.2, sx * 0.075, 0.075, -0.07))
    hind.push(sph(0.04, 8, 6, P, 0.6, 0.4, 1.6, sx * 0.065, 0.018, 0.015))
  }
  parts.push(...asPiece(hind, 1, { pivot: [0, 0.1, -0.06], turn: [1, 0, 0] }))
  const fore = []
  for (const sx of [-1, 1]) {
    fore.push(rodY(0.018, 0.016, 0.11, P, sx * 0.04, 0.12, 0.1, 8))
    fore.push(sph(0.022, 8, 6, P, 1, 0.6, 1.3, sx * 0.04, 0.012, 0.11))
  }
  parts.push(...asPiece(fore, 2, { pivot: [0, 0.12, 0.1], turn: [1, 0, 0] }))
  // the head (it looks round: piece 5) and its ears (pieces 3, 4: they turn with it, and flick)
  const head = [sph(0.075, 14, 10, P, 1, 0.95, 1.15, 0, 0.27, 0.1), sph(0.04, 10, 8, P, 1.2, 0.9, 1, 0, 0.245, 0.15)]
  for (const sx of [-1, 1]) head.push(sph(0.012, 8, 6, PART.lamp, 1, 1.1, 0.7, sx * 0.045, 0.29, 0.158))
  head.push(sph(0.011, 8, 6, PART.coral, 1.3, 1, 1, 0, 0.262, 0.19))
  const HP = { pivot: [0, 0.24, 0.08], turn: [0, 1, 0] }
  parts.push(...asPiece(head, 5, HP))
  for (const [i, sx] of [[3, -1], [4, 1]]) {
    const ear = [sph(0.026, 10, 8, P, 1, 4.2, 0.45, sx * 0.032, 0.41, 0.07), sph(0.016, 8, 6, PART.coral, 1, 4.6, 0.3, sx * 0.032, 0.41, 0.078)]
    for (const g of ear) g.rotateZ(sx * 0.16)
    parts.push(...asPiece(ear, i, HP))
  }
  parts.push(...asPiece([sph(0.04, 10, 8, P, 1, 1, 0.9, 0, 0.1, -0.2)], 6, { pivot: [0, 0.1, -0.18], turn: [0, 1, 0] }))
  return scaled(finish(parts), k)
}

// THE JESTER (about walker.height tall, cap and all). Pieces: 0 his key,
// 1 his head, 2 and 3 his left arm, 4 and 5 his right arm (the wrench), 6
// and 7 his left leg, 8 and 9 his right leg (critters.js jesterPose).
export function buildJester() {
  const L = JESTER_LIMB
  const k = config.jester.walker.height / 1.4
  const R = PART.velvet
  const B = PART.velvetBlack
  const parts = []
  // the legs: thigh (from the hip) and shin with its pointed shoe, red and black
  for (const [up, lo, sx, cloth] of [[6, 7, -1, R], [8, 9, 1, B]]) {
    const x = sx * 0.08
    const thigh = [rodY(0.055, 0.045, L.kneeL, cloth, x, L.hipY, 0, 12), sph(0.04, 10, 8, PART.polished, 1, 1, 1, x, L.hipY - L.kneeL, 0)]
    parts.push(...asPiece(thigh, up, { pivot: [x, L.hipY, 0], turn: [1, 0, 0], slide: [0, 1, 0] }))
    const knee = L.hipY - L.kneeL
    const shin = [rodY(0.042, 0.034, knee - 0.04, cloth === R ? B : R, x, knee, 0, 12)]
    shin.push(tag(new ConeGeometry(0.04, 0.2, 10).rotateX(Math.PI / 2).scale(1, 0.6, 1).translate(x, 0.035, 0.08), cloth))
    shin.push(sph(0.042, 10, 8, cloth, 1, 0.7, 1.3, x, 0.035, 0.0))
    shin.push(sph(0.016, 8, 6, PART.polished, 1, 1, 1, x, 0.07, 0.18))
    parts.push(...asPiece(shin, lo, { pivot: [x, knee, 0], turn: [1, 0, 0], slide: [0, 1, 0] }))
  }
  // his brass body: hips, a riveted barrel chest, a belt; the velvet tunic over it in harlequin panels
  parts.push(tag(new LatheGeometry([[0, 0.52], [0.11, 0.53], [0.13, 0.6], [0.14, 0.7], [0.16, 0.84], [0.15, 0.96], [0.1, 1.02], [0, 1.03]].map(([r, y]) => new Vector2(r, y)), 18), PART.brass))
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    parts.push(tag(new CylinderGeometry(0.168, 0.15, 0.3, 4, 1, true, a, Math.PI / 4).translate(0, 0.73, 0), i % 2 ? B : R))
  }
  parts.push(tag(new TorusGeometry(0.155, 0.014, 6, 24).rotateX(Math.PI / 2).translate(0, 0.6, 0), PART.polished))
  parts.push(tag(new TorusGeometry(0.152, 0.01, 6, 24).rotateX(Math.PI / 2).translate(0, 0.88, 0), PART.polished))
  for (let i = 0; i < 3; i++) parts.push(sph(0.018, 8, 6, PART.polished, 1, 1, 1, 0, 0.66 + i * 0.1, 0.165))
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2
    parts.push(sph(0.007, 5, 4, PART.polished, 1, 1, 1, Math.sin(a) * 0.158, 0.93, Math.cos(a) * 0.158))
  }
  // the ruff round his neck
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2
    parts.push(sph(0.035, 8, 6, PART.paper, 1, 0.55, 1, Math.sin(a) * 0.1, 1.04, Math.cos(a) * 0.1))
  }
  // the wind up key in his back (piece 0: it turns)
  const key = [tag(new CylinderGeometry(0.012, 0.012, 0.12, 8).rotateX(Math.PI / 2).translate(0, 0.84, -0.2), PART.polished)]
  for (const sx of [-1, 1]) key.push(tag(new TorusGeometry(0.045, 0.011, 6, 16).translate(sx * 0.05, 0.84, -0.27), PART.brass))
  parts.push(...asPiece(key, 0, { pivot: [0, 0.84, -0.2], turn: [0, 0, 1] }))
  // the arms: velvet sleeves, brass hands; the right one holds a little wrench
  const SY = L.shoulderY
  for (const [up, lo, sx, cloth] of [[2, 3, -1, B], [4, 5, 1, R]]) {
    const x = sx * 0.19
    parts.push(sph(0.045, 10, 8, PART.polished, 1, 1, 1, x, SY, 0))
    const upper = [rodY(0.038, 0.032, L.elbowL, cloth, x, SY, 0, 10), sph(0.032, 8, 6, PART.brass, 1, 1, 1, x, SY - L.elbowL, 0)]
    parts.push(...asPiece(upper, up, { pivot: [x, SY, 0], turn: [1, 0, 0], slide: [0, 1, 0] }))
    const elbow = SY - L.elbowL
    const fore = [rodY(0.03, 0.026, 0.2, cloth === R ? B : R, x, elbow, 0, 10), sph(0.032, 10, 8, PART.brass, 1, 1.1, 0.8, x, elbow - 0.23, 0.0)]
    if (sx > 0) {
      fore.push(tag(new CylinderGeometry(0.008, 0.008, 0.16, 6).rotateX(Math.PI / 2).translate(x, elbow - 0.24, 0.08), PART.polished))
      fore.push(tag(new TorusGeometry(0.02, 0.007, 5, 10, Math.PI * 1.5).translate(x, elbow - 0.24, 0.17), PART.polished))
    }
    parts.push(...asPiece(fore, lo, { pivot: [x, elbow, 0], turn: [1, 0, 0], slide: [0, 1, 0] }))
  }
  // the head (piece 1): a painted porcelain face, half glad, half sad; the three pointed cap with brass bells
  const head = [sph(0.092, 16, 12, PART.porcelain, 0.92, 1.05, 0.95, 0, 1.15, 0.01)]
  const f = 0.098
  const line = (pts, part) => {
    for (let i = 0; i + 1 < pts.length; i++) head.push(stroke(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 0.007, 0.006, part).translate(0, 1.15, f - Math.abs(pts[i][0]) * 0.25))
  }
  line([[-0.045, 0.02], [-0.03, 0.027], [-0.015, 0.02]], B)
  line([[0.015, 0.02], [0.03, 0.014], [0.045, 0.02]], B)
  line([[-0.048, 0.042], [-0.03, 0.052], [-0.012, 0.045]], B)
  line([[0.012, 0.052], [0.03, 0.045], [0.048, 0.036]], B)
  const mouth = []
  for (let i = 0; i <= 6; i++) {
    const u = -0.04 + (0.08 * i) / 6
    const q = (u / 0.04) ** 2
    mouth.push([u, -0.04 + (u < 0 ? 0.016 * q : -0.014 * q)])
  }
  line(mouth, R)
  head.push(sph(0.012, 8, 6, PART.coral, 1, 0.7, 0.4, -0.05, 1.135, 0.085))
  head.push(sph(0.005, 6, 4, PART.lit, 1, 1.6, 0.6, 0.033, 1.147, 0.095))
  const J = config.jester.bells
  for (const [i, a] of [[0, -0.85], [1, 0], [2, 0.85]]) {
    const len = 0.2
    const bx = Math.sin(a) * 0.05
    const by = 1.22
    const g = tag(new ConeGeometry(0.06, len, 10).translate(0, len / 2, 0).scale(1, 1, 0.75).rotateZ(-a).translate(bx, by, 0), i === 1 ? B : R)
    head.push(g)
    const tx = bx + Math.sin(a) * len
    const ty = by + Math.cos(a) * len
    for (const p of [sph(0.02 * J.size, 8, 6, PART.polished, 1, 1, 1, tx, ty - 0.02, 0), sph(0.006, 5, 4, PART.brass, 1, 1, 1, tx, ty - 0.04, 0)]) head.push(spin(p, 8 + i, tx, ty, 0, 0, 0, 1))
  }
  head.push(tag(new TorusGeometry(0.085, 0.016, 6, 22).rotateX(Math.PI / 2).translate(0, 1.21, 0.005), PART.polished))
  parts.push(...asPiece(head, 1, { pivot: [0, 1.06, 0], turn: [0, 1, 0] }))
  return scaled(finish(parts), k)
}
