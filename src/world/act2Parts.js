import { BoxGeometry, BufferAttribute, BufferGeometry, ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import config from '../game.config.js'
import { PART, tag } from './switchboardParts.js'
import { ball, box, crest, cyl, gauge, gear, lantern, organPipes, pipe, plaqueFrame, rivets, rod, scroll, stoneBase, valve } from './ornate.js'
import { HEX, cellBits } from '../levels/honeycomb.js'
import { EXAMPLES, PARITY, SIZE, stone as liarStone, TRUTH } from '../levels/liar.js'
import { LETTERS, TAPE, holesOf } from '../levels/firstWords.js'
import { ROW1, ROW2, beadUp } from '../levels/abacus.js'

// ACT 2'S AND ACT 3'S SHAPES (Run 10): the prism, Honeycomb, The Liar,
// First Words, Ring Lock L, The Abacus, Mirror Rails and The Multiplier's
// placeholder receiver. Each machine is built once from tagged pieces of
// the machine family (switchboardParts.js tag, ornate.js) and merged into
// ONE draw: its body and its moving pieces together (the pieces material,
// switchboardMaterials.js pieceMaterial: every piece turns, slides, shows
// or glows by its slot in uPiece / uSel). Scene space: x left to right as
// you face the machine, y up from the sand, z toward you (the way you come in).

const BY = () => config.branch.height
const V3 = (x, y, z) => new Vector3(x, y, z)

// ── PIECES ──────────────────────────────────────────────────────────────
const fill = (g, name, size, v) => {
  const n = g.attributes.position.count
  const a = new Float32Array(n * size)
  for (let i = 0; i < n; i++) for (let j = 0; j < size; j++) a[i * size + j] = v[j]
  g.setAttribute(name, new BufferAttribute(a, size))
}
// Marks every geometry in `list` as piece i (it turns about `pivot` and
// `turn`, slides along `slide` and its cross with `turn`).
export function asPiece(list, i, { pivot = [0, 0, 0], turn = [0, 1, 0], slide = [0, 0, 0] } = {}) {
  for (const g of list) {
    fill(g, 'aPiece', 1, [i])
    fill(g, 'aPivot', 3, pivot)
    fill(g, 'aTurn', 3, turn)
    fill(g, 'aSlide', 3, slide)
  }
  return list
}
// Shows every geometry in `list` only for select channel `ch`: mode 0 when
// it equals `value`, 1 when its bit `value` is set, 2 when that bit is clear.
export function showIf(list, ch, mode, value) {
  for (const g of list) fill(g, 'aShow', 3, [ch, mode, value])
  return list
}
// Fills in the attributes a still piece lacks, and merges.
export function finish(parts) {
  for (const g of parts) {
    if (!g.attributes.aPiece) asPiece([g], -1)
    if (!g.attributes.aShow) fill(g, 'aShow', 3, [-1, 0, 0])
  }
  const geo = mergeGeometries(parts)
  for (const p of parts) p.dispose()
  return geo
}
const move = (list, fn) => {
  for (const g of list) fn(g)
  return list
}

// ── CARVED LETTERS AND DIGITS ───────────────────────────────────────────
// each glyph a few straight strokes in a cell 0.6 wide, 1 tall
const GLYPHS = {
  0: [[0, 0, 0.6, 0], [0.6, 0, 0.6, 1], [0.6, 1, 0, 1], [0, 1, 0, 0], [0.08, 0.1, 0.52, 0.9]],
  1: [[0.3, 0, 0.3, 1], [0.3, 1, 0.08, 0.8], [0.08, 0, 0.52, 0]],
  2: [[0, 1, 0.6, 1], [0.6, 1, 0.6, 0.5], [0.6, 0.5, 0, 0.5], [0, 0.5, 0, 0], [0, 0, 0.6, 0]],
  3: [[0, 1, 0.6, 1], [0.6, 1, 0.6, 0], [0.6, 0, 0, 0], [0.15, 0.5, 0.6, 0.5]],
  4: [[0, 1, 0, 0.45], [0, 0.45, 0.6, 0.45], [0.45, 1, 0.45, 0]],
  5: [[0.6, 1, 0, 1], [0, 1, 0, 0.5], [0, 0.5, 0.6, 0.5], [0.6, 0.5, 0.6, 0], [0.6, 0, 0, 0]],
  6: [[0.6, 1, 0, 1], [0, 1, 0, 0], [0, 0, 0.6, 0], [0.6, 0, 0.6, 0.5], [0.6, 0.5, 0, 0.5]],
  7: [[0, 1, 0.6, 1], [0.6, 1, 0.2, 0]],
  8: [[0, 0, 0.6, 0], [0.6, 0, 0.6, 1], [0.6, 1, 0, 1], [0, 1, 0, 0], [0, 0.5, 0.6, 0.5]],
  9: [[0.6, 0.5, 0, 0.5], [0, 0.5, 0, 1], [0, 1, 0.6, 1], [0.6, 1, 0.6, 0], [0.6, 0, 0, 0]],
  A: [[0, 0, 0.3, 1], [0.3, 1, 0.6, 0], [0.12, 0.4, 0.48, 0.4]],
  B: [[0, 0, 0, 1], [0, 1, 0.45, 1], [0.45, 1, 0.55, 0.88], [0.55, 0.88, 0.55, 0.62], [0.55, 0.62, 0.45, 0.5], [0, 0.5, 0.45, 0.5], [0.45, 0.5, 0.6, 0.38], [0.6, 0.38, 0.6, 0.12], [0.6, 0.12, 0.48, 0], [0.48, 0, 0, 0]],
  C: [[0.6, 1, 0, 1], [0, 1, 0, 0], [0, 0, 0.6, 0]],
  D: [[0, 0, 0, 1], [0, 1, 0.4, 1], [0.4, 1, 0.6, 0.75], [0.6, 0.75, 0.6, 0.25], [0.6, 0.25, 0.4, 0], [0.4, 0, 0, 0]],
  E: [[0.6, 1, 0, 1], [0, 1, 0, 0], [0, 0, 0.6, 0], [0, 0.5, 0.45, 0.5]],
  F: [[0.6, 1, 0, 1], [0, 1, 0, 0], [0, 0.5, 0.45, 0.5]],
  G: [[0.6, 1, 0, 1], [0, 1, 0, 0], [0, 0, 0.6, 0], [0.6, 0, 0.6, 0.45], [0.6, 0.45, 0.32, 0.45]],
  H: [[0, 0, 0, 1], [0.6, 0, 0.6, 1], [0, 0.5, 0.6, 0.5]],
  I: [[0.3, 0, 0.3, 1], [0.1, 1, 0.5, 1], [0.1, 0, 0.5, 0]],
  J: [[0.6, 1, 0.6, 0.15], [0.6, 0.15, 0.45, 0], [0.45, 0, 0.15, 0], [0.15, 0, 0, 0.2]],
  K: [[0, 0, 0, 1], [0.6, 1, 0, 0.45], [0.18, 0.6, 0.6, 0]],
  L: [[0, 1, 0, 0], [0, 0, 0.6, 0]],
  M: [[0, 0, 0, 1], [0, 1, 0.3, 0.45], [0.3, 0.45, 0.6, 1], [0.6, 1, 0.6, 0]],
  N: [[0, 0, 0, 1], [0, 1, 0.6, 0], [0.6, 0, 0.6, 1]],
  O: [[0, 0, 0.6, 0], [0.6, 0, 0.6, 1], [0.6, 1, 0, 1], [0, 1, 0, 0]],
  P: [[0, 0, 0, 1], [0, 1, 0.6, 1], [0.6, 1, 0.6, 0.5], [0.6, 0.5, 0, 0.5]],
  Q: [[0, 0, 0.6, 0], [0.6, 0, 0.6, 1], [0.6, 1, 0, 1], [0, 1, 0, 0], [0.35, 0.3, 0.65, -0.05]],
  R: [[0, 0, 0, 1], [0, 1, 0.6, 1], [0.6, 1, 0.6, 0.5], [0.6, 0.5, 0, 0.5], [0.2, 0.5, 0.6, 0]],
  S: [[0.6, 1, 0, 1], [0, 1, 0, 0.5], [0, 0.5, 0.6, 0.5], [0.6, 0.5, 0.6, 0], [0.6, 0, 0, 0]],
  T: [[0, 1, 0.6, 1], [0.3, 1, 0.3, 0]],
  U: [[0, 1, 0, 0], [0, 0, 0.6, 0], [0.6, 0, 0.6, 1]],
  V: [[0, 1, 0.3, 0], [0.3, 0, 0.6, 1]],
  W: [[0, 1, 0.12, 0], [0.12, 0, 0.3, 0.55], [0.3, 0.55, 0.48, 0], [0.48, 0, 0.6, 1]],
  X: [[0, 0, 0.6, 1], [0, 1, 0.6, 0]],
  Y: [[0, 1, 0.3, 0.5], [0.6, 1, 0.3, 0.5], [0.3, 0.5, 0.3, 0]],
  Z: [[0, 1, 0.6, 1], [0.6, 1, 0, 0], [0, 0, 0.6, 0]],
  '<': [[0.6, 0.5, 0, 0.5], [0, 0.5, 0.28, 0.82], [0, 0.5, 0.28, 0.18]],
  '>': [[0, 0.5, 0.6, 0.5], [0.6, 0.5, 0.32, 0.82], [0.6, 0.5, 0.32, 0.18]],
  '+': [[0.3, 0.15, 0.3, 0.85], [0, 0.5, 0.6, 0.5]],
  '=': [[0, 0.32, 0.6, 0.32], [0, 0.68, 0.6, 0.68]],
  // Run 11: minus, times and a small x (the Vault's equations, the Dark Ring's negatives)
  '-': [[0.08, 0.5, 0.52, 0.5]],
  '×': [[0.1, 0.25, 0.5, 0.75], [0.1, 0.75, 0.5, 0.25]],
  x: [[0.08, 0.05, 0.52, 0.6], [0.08, 0.6, 0.52, 0.05]],
}
// (Run 16) A ROUNDED, BEVELLED STROKE from (ax, ay) to (bx, by), `w` wide
// and `d` deep (it spans −d/2 to d/2 in z, facing +z): a stadium (round
// caps of STROKE_CAP segments each) whose top is inset a little (the bevel)
// with smooth normals, so a carved glyph reads rounded, never boxy. Fewer
// vertices than a box (2 rings of 2 × (STROKE_CAP + 1)).
const STROKE_CAP = 3
export function stroke(ax, ay, bx, by, w, d, part) {
  const len = Math.hypot(bx - ax, by - ay)
  const ux = len > 1e-7 ? (bx - ax) / len : 1
  const uy = len > 1e-7 ? (by - ay) / len : 0
  const nx = -uy
  const ny = ux
  const r = w / 2
  const bevel = Math.min(r * config.carving.bevel, d * 0.9)
  const ring = [] // [cx, cy, ox, oy]: a cap's middle and the outward direction
  for (let k = 0; k <= STROKE_CAP; k++) {
    const t = -Math.PI / 2 + (Math.PI * k) / STROKE_CAP
    ring.push([bx, by, Math.cos(t) * ux + Math.sin(t) * nx, Math.cos(t) * uy + Math.sin(t) * ny])
  }
  for (let k = 0; k <= STROKE_CAP; k++) {
    const t = Math.PI / 2 + (Math.PI * k) / STROKE_CAP
    ring.push([ax, ay, Math.cos(t) * ux + Math.sin(t) * nx, Math.cos(t) * uy + Math.sin(t) * ny])
  }
  const m = ring.length
  const pos = new Float32Array(m * 2 * 3)
  const nor = new Float32Array(m * 2 * 3)
  const T = config.carving
  ring.forEach(([cx, cy, ox, oy], i) => {
    // the top (inset by the bevel), then the foot
    pos.set([cx + ox * (r - bevel), cy + oy * (r - bevel), d / 2], i * 3)
    pos.set([cx + ox * r, cy + oy * r, -d / 2], (m + i) * 3)
    const lt = Math.hypot(ox * T.topTilt, oy * T.topTilt, 1)
    nor.set([(ox * T.topTilt) / lt, (oy * T.topTilt) / lt, 1 / lt], i * 3)
    const lf = Math.hypot(ox, oy, T.sideLift)
    nor.set([ox / lf, oy / lf, T.sideLift / lf], (m + i) * 3)
  })
  const index = []
  for (let i = 1; i < m - 1; i++) index.push(0, i, i + 1) // the top: a fan (the stadium is convex)
  for (let i = 0; i < m; i++) {
    const j = (i + 1) % m
    index.push(m + i, m + j, j, m + i, j, i) // the bevelled side
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(pos, 3))
  g.setAttribute('normal', new BufferAttribute(nor, 3))
  g.setIndex(index)
  return tag(g, part)
}
// (Run 16) Rounder glyphs: each glyph's strokes are joined into chains (a
// stroke that starts where the last ended), and every real corner of a
// chain is cut by a short chamfer (carving.chamfer of the cell's height),
// so the round letters and digits read round. Worked out once per glyph.
const ROUND = {}
function roundGlyph(ch) {
  if (ROUND[ch]) return ROUND[ch]
  const segs = GLYPHS[ch] ?? []
  const chains = []
  for (const [ax, ay, bx, by] of segs) {
    const last = chains[chains.length - 1]
    const end = last?.[last.length - 1]
    if (end && Math.abs(end[0] - ax) < 1e-6 && Math.abs(end[1] - ay) < 1e-6) last.push([bx, by])
    else chains.push([[ax, ay], [bx, by]])
  }
  const out = []
  const c0 = config.carving.chamfer
  for (const pts of chains) {
    const closed = pts.length > 3 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 1e-6
    const P = closed ? pts.slice(0, -1) : pts
    const n = P.length
    const cut = [] // each point: [in point, out point] (the same when it is no corner)
    for (let i = 0; i < n; i++) {
      const prev = closed ? P[(i - 1 + n) % n] : P[i - 1]
      const next = closed ? P[(i + 1) % n] : P[i + 1]
      const p = P[i]
      if (!prev || !next) {
        cut.push([p, p])
        continue
      }
      const l0 = Math.hypot(p[0] - prev[0], p[1] - prev[1])
      const l1 = Math.hypot(next[0] - p[0], next[1] - p[1])
      const d0 = [(p[0] - prev[0]) / l0, (p[1] - prev[1]) / l0]
      const d1 = [(next[0] - p[0]) / l1, (next[1] - p[1]) / l1]
      const turn = Math.acos(Math.max(-1, Math.min(1, d0[0] * d1[0] + d0[1] * d1[1])))
      const c = Math.min(c0, l0 * 0.34, l1 * 0.34)
      if (turn < 0.5 || c < 0.02) cut.push([p, p])
      else cut.push([[p[0] - d0[0] * c, p[1] - d0[1] * c], [p[0] + d1[0] * c, p[1] + d1[1] * c]])
    }
    const m = closed ? n : n - 1
    for (let i = 0; i < m; i++) {
      const a = cut[i][1]
      const b = cut[(i + 1) % n][0]
      out.push([a[0], a[1], b[0], b[1]])
      const q = cut[(i + 1) % n]
      if (q[0] !== q[1]) out.push([q[0][0], q[0][1], q[1][0], q[1][1]]) // the chamfer
    }
  }
  ROUND[ch] = out
  return out
}
// Carved text centered on (0, 0) in the x-y plane, facing +z: a list of
// geometries (h tall, strokes `w` wide, `d` deep).
export function carveText(text, h, w, part = PART.engrave, d = 0.012, gap = h * 0.28) {
  const cell = 0.6 * h
  const width = text.length * cell + (text.length - 1) * gap
  const out = []
  ;[...text].forEach((ch, i) => {
    const x0 = -width / 2 + i * (cell + gap)
    for (const [ax, ay, bx, by] of roundGlyph(ch)) out.push(stroke(x0 + ax * h, ay * h - h / 2, x0 + bx * h, by * h - h / 2, w, d, part))
  })
  return out
}
export const at = (list, x, y, z) => move(list, (g) => g.translate(x, y, z))

// ── SHARED BITS ─────────────────────────────────────────────────────────
// A lever on a face (+z): its shaft and knob pointing out (+z), as piece i
// (it turns up for a positive angle about its pivot).
export function lever(parts, i, x, y, z, len = 0.3, knob = 0.05, shaft = 0.016) {
  const g = [
    tag(new CylinderGeometry(0.024, 0.024, 0.09, 12).rotateZ(Math.PI / 2).translate(x, y, z), PART.lever),
    tag(new CylinderGeometry(shaft * 0.7, shaft, len, 10).rotateX(Math.PI / 2).translate(x, y, z + len / 2), PART.lever),
    tag(new SphereGeometry(knob, 14, 10).scale(1, 1, 1.15).translate(x, y, z + len), PART.polished),
  ]
  parts.push(...asPiece(g, i, { pivot: [x, y, z], turn: [-1, 0, 0] }))
}
// A carved slot with a brass edge behind a lever (on a face at z).
export function leverSlot(parts, x, y, z, wide = 0.1, tall = 0.5) {
  parts.push(box(wide, tall, 0.008, x, y, z + 0.004, PART.slot))
  const bw = 0.014
  parts.push(box(wide + 2 * bw, bw, 0.016, x, y + tall / 2 + bw / 2, z + 0.008, PART.brass))
  parts.push(box(wide + 2 * bw, bw, 0.016, x, y - tall / 2 - bw / 2, z + 0.008, PART.brass))
  for (const sx of [-1, 1]) parts.push(box(bw, tall, 0.016, x + sx * (wide / 2 + bw / 2), y, z + 0.008, PART.brass))
}
// A brass frame (the usable glow) round a face w × h centered on (x, y) at z.
export function faceFrame(parts, x, y, z, w, h, t = 0.04) {
  parts.push(box(w, t, 0.03, x, y + h / 2 - t / 2, z, PART.frame))
  parts.push(box(w, t, 0.03, x, y - h / 2 + t / 2, z, PART.frame))
  for (const sx of [-1, 1]) parts.push(box(t, h - 2 * t, 0.03, x + sx * (w / 2 - t / 2), y, z, PART.frame))
}
// A steam valve on a pipe out of the sand, its relief nozzle at (x, y, z).
export function steamValve(parts, [x, y, z]) {
  pipe(parts, [[x - 0.45, 0.22, z], [x - 0.12, 0.22, z], [x, 0.14, z], [x, -0.25, z]], 0.04, PART.patina)
  parts.push(rod(V3(x - 0.3, 0.22, z), V3(x - 0.3, 0.34, z), 0.012, PART.brass, 8))
  valve(parts, x - 0.3, 0.36, z, 0.07, V3(0, 1, 0))
  parts.push(cyl(0.02, 0.028, 0.12, x, y - 0.06, z, PART.brass, 10))
}
// The machine's two lanterns on the sand.
export function lanterns(parts, lay) {
  for (const l of lay.lanterns) lantern(parts, l.lx, l.y - lay.center.y, l.lz)
}
// A gear train (channel `ch` turning, `ch + 1` meshing with it) facing +z at (x, y, z).
export function gearTrain(parts, x, y, z, r, ch) {
  gear(parts, x, y, z, r, 16, 0.025, ch, PART.polished)
  gear(parts, x + r * 1.75, y - r * 0.35, z, r * 0.78, 12, 0.025, ch + 1, PART.brass)
}
// THE TOP MIRROR (or the hex crystal): a mirror plate at the branch's
// height, built facing where it sends the branch on (`openAngle`, the
// scene's own angle), as piece i: it turns about its upright axis (π: closed,
// its back with the receiver's glass toward the incoming branch). Its
// spindle and fork are still; the post runs down to `postFrom`.
export function topMirror(parts, lay, i, openAngle, postFrom, crystal = false) {
  const K = config.beam.cube
  const d = config.branch.mirrorDepth
  const x = lay.mirror.lx
  const z = lay.mirror.lz
  const y = BY()
  const s = K.size
  const g = []
  if (crystal) {
    // the hex crystal: an amber glass hexagon with a polished mirror facet on its front and the receiver eye on its back
    g.push(tag(new CylinderGeometry(s * 0.5, s * 0.5, s, 6).rotateY(Math.PI / 6), PART.lit))
    g.push(box(s * 0.44, s * 0.82, 0.014, 0, 0, s * 0.43 + 0.008, PART.polished))
    g.push(tag(new CylinderGeometry(s * 0.2, s * 0.2, 0.03, 6).translate(0, s / 2 + 0.015, 0), PART.brass))
    g.push(tag(new CylinderGeometry(s * 0.2, s * 0.2, 0.03, 6).translate(0, -s / 2 - 0.015, 0), PART.brass))
    g.push(tag(new CylinderGeometry(0.06, 0.06, 0.02, 16).rotateX(Math.PI / 2).translate(0, 0, -s * 0.43 - 0.01), PART.emitter))
  } else {
    g.push(box(s, s, d * 0.6, 0, 0, -d * 0.2, PART.iron))
    g.push(box(s - 0.1, s - 0.1, 0.012, 0, 0, d * 0.1 + 0.006, PART.polished))
    for (const sy of [-1, 1]) g.push(box(s, 0.05, d * 0.5, 0, sy * (s / 2 - 0.025), d * 0.15, PART.brass))
    for (const sx of [-1, 1]) g.push(box(0.05, s - 0.1, d * 0.5, sx * (s / 2 - 0.025), 0, d * 0.15, PART.brass))
    g.push(tag(new CylinderGeometry(0.07, 0.07, 0.02, 18).rotateX(Math.PI / 2).translate(0, 0, -d * 0.5 - 0.01), PART.emitter))
    g.push(tag(new TorusGeometry(0.08, 0.012, 6, 18).translate(0, 0, -d * 0.5 - 0.012), PART.polished))
  }
  for (const p of g) p.rotateY(openAngle).translate(x, y, z)
  parts.push(...asPiece(g, i, { pivot: [x, y, z], turn: [0, 1, 0] }))
  // the spindle, a collar and the post down to the machine
  parts.push(cyl(0.035, 0.035, 0.12, x, y - s / 2 - 0.06, z, PART.polished, 12))
  parts.push(cyl(0.07, 0.07, 0.03, x, y - s / 2 - 0.135, z, PART.brass, 14))
  const top = y - s / 2 - 0.15
  if (top > postFrom) parts.push(cyl(0.04, 0.05, top - postFrom, x, (top + postFrom) / 2, z, PART.brass, 12))
}

// ── THE PRISM (beside the Switchboard) ──────────────────────────────────
// A tall brass and glass prism: a carved stone base, a triangular glass
// column (PART.lit: it glows by its piece's glow while it splits the
// beam), brass corner posts, caps and filigree. All of it is piece 0: it
// rises out of the sand (slide up).
export function buildPrism() {
  const P = config.prism
  const parts = []
  const r = P.side / Math.sqrt(3)
  const g = []
  stoneBase(g, 0, 0, P.side * 2.2, P.side * 2.2, 0.35)
  g.push(tag(new CylinderGeometry(r, r, P.height - 0.65, 3).translate(0, 0.35 + (P.height - 0.65) / 2 + 0.05, 0), PART.lit))
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2
    g.push(cyl(0.025, 0.025, P.height - 0.5, Math.sin(a) * r * 1.05, 0.35 + (P.height - 0.5) / 2, Math.cos(a) * r * 1.05, PART.brass, 8))
  }
  g.push(tag(new CylinderGeometry(r * 1.35, r * 1.5, 0.1, 3).translate(0, 0.4, 0), PART.brass))
  g.push(tag(new CylinderGeometry(r * 1.5, r * 1.35, 0.1, 3).translate(0, P.height - 0.18, 0), PART.brass))
  g.push(tag(new CylinderGeometry(0.02, r * 1.0, 0.18, 3).translate(0, P.height - 0.04, 0), PART.polished))
  g.push(ball(0.035, 0, P.height + 0.06, 0, PART.polished, 10))
  for (const y of [1.2, 2.4]) g.push(tag(new TorusGeometry(r * 1.12, 0.012, 6, 3).rotateX(Math.PI / 2).rotateY(Math.PI / 6).translate(0, y, 0), PART.polished))
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + Math.PI / 3
    const s = []
    scroll(s, 0, 0, 0, 0.06, { tube: 0.006, rot: Math.PI * 0.5 })
    for (const p of s) g.push(p.rotateY(a).translate(Math.sin(a) * r * 0.8, P.height - 0.38, Math.cos(a) * r * 0.8))
  }
  parts.push(...asPiece(g, 0, { slide: [0, 1, 0] }))
  // a brass ring set in the sand where it rises
  parts.push(tag(new TorusGeometry(P.side * 1.15, 0.03, 6, 24).rotateX(Math.PI / 2).translate(0, 0.01, 0), PART.patina))
  return finish(parts)
}

// ── LESSON 5, HONEYCOMB ─────────────────────────────────────────────────
// pieces 0..7 the levers, 8.. the hornets, then the crystal (PIECE).
export const HONEYCOMB_CRYSTAL = 8 + config.honeycomb.hornets
export function buildHoneycomb(lay, openAngle) {
  const H = config.honeycomb
  const R = H.cell
  const parts = []
  const W = lay.wall
  const z = W.z
  // the carved stone base and the stone backing slab, the brass posts and crown
  stoneBase(parts, 0, z - 0.12, 2 * W.hw + 0.55, 0.62, H.wallY)
  parts.push(box(2 * W.hw + 0.2, W.top - H.wallY + 0.08, 0.16, 0, (H.wallY + W.top) / 2, z - 0.12, PART.stone))
  for (const sx of [-1, 1]) {
    const x = sx * (W.hw + 0.16)
    parts.push(box(0.12, W.top - H.wallY + 0.25, 0.22, x, H.wallY + (W.top - H.wallY + 0.25) / 2 - 0.1, z - 0.08, PART.brass))
    parts.push(ball(0.07, x, W.top + 0.2, z - 0.08, PART.polished, 12))
    scroll(parts, x - sx * 0.12, W.top + 0.05, z + 0.04, 0.08, { flip: -sx, tube: 0.008, rot: Math.PI * 0.2 })
  }
  // the crown along the top (the usable glow) with its crest, and the crystal's post
  parts.push(box(2 * W.hw + 0.3, 0.05, 0.08, 0, W.top + 0.035, z, PART.frame))
  parts.push(box(2 * W.hw + 0.3, 0.05, 0.08, 0, H.wallY - 0.02, z, PART.frame))
  crest(parts, -0.7, W.top + 0.13, z + 0.02, 0.09, { tube: 0.008 })
  crest(parts, 0.7, W.top + 0.13, z + 0.02, 0.09, { tube: 0.008 })
  // the 16 cells: a brass hexagon round each, a patina back, the digit carved big, its 4 bit lamps under it
  for (const c of lay.cells) {
    const corners = Array.from({ length: 6 }, (_, k) => {
      const a = Math.PI / 2 + (k * Math.PI) / 3
      return [c.lx + Math.cos(a) * R * 0.97, c.ly + Math.sin(a) * R * 0.97]
    })
    for (let k = 0; k < 6; k++) {
      const [ax, ay] = corners[k]
      const [bx, by] = corners[(k + 1) % 6]
      parts.push(stroke(ax, ay, bx, by, 0.035, 0.06, PART.brass).translate(0, 0, z + 0.03))
    }
    parts.push(tag(new CylinderGeometry(R * 0.93, R * 0.93, 0.04, 6).rotateX(Math.PI / 2).translate(c.lx, c.ly, z - 0.01), PART.patina))
    parts.push(...at(carveText(HEX[c.digit], H.digit.height, H.digit.stroke), c.lx, c.ly + 0.05, z + 0.016))
    const bits = cellBits(c.digit)
    for (let j = 0; j < 4; j++) {
      const lx = c.lx + (j - 1.5) * H.lampGap
      const ly = c.ly - 0.135
      parts.push(tag(new TorusGeometry(H.lamp * 1.2, 0.006, 6, 14).translate(lx, ly, z + 0.018), PART.brass))
      parts.push(ball(H.lamp, lx, ly, z + 0.014, bits[j] ? PART.lamp : PART.lit, 10))
    }
  }
  // the hornets (pieces 8..): brass clockwork bodies with striped abdomens and glassy wings
  const hk = H.hornetSize / 0.12
  for (let h = 0; h < H.hornets; h++) {
    const g = []
    g.push(ball(0.017 * hk, 0.045 * hk, 0, 0, PART.polished, 10))
    g.push(ball(0.022 * hk, 0, 0, 0, PART.brass, 10))
    g.push(tag(new SphereGeometry(0.022 * hk, 12, 8).scale(1.9, 1, 1).translate(-0.055 * hk, 0, 0), PART.brass))
    for (const sx of [-0.04, -0.06, -0.08]) g.push(tag(new TorusGeometry(0.019 * hk, 0.004 * hk, 4, 12).rotateY(Math.PI / 2).translate(sx * hk, 0, 0), PART.iron))
    for (const sy of [-1, 1]) g.push(box(0.07 * hk, 0.025 * hk, 0.003, -0.03 * hk, sy * 0.022 * hk, 0.02 * hk, PART.lanternGlass).rotateZ(sy * 0.35))
    for (const sy of [-1, 1]) for (const lx of [-0.01, 0.01]) g.push(rod(V3(lx * hk, 0, -0.005), V3((lx * 1.6) * hk, sy * 0.04 * hk, -0.02 * hk), 0.003 * hk, PART.iron, 5))
    for (const p of g) p.translate(0, 0, z + 0.075)
    parts.push(...asPiece(g, 8 + h, { pivot: [0, 0, z + 0.075], turn: [0, 0, 1], slide: [1, 0, 0] }))
  }
  // the hex crystal on top (it turns once solved)
  topMirror(parts, lay, HONEYCOMB_CRYSTAL, openAngle, W.top + 0.06, true)
  // the console: carved stone with a brass frame, two groups of 4 levers in slots, a gauge
  const Cn = H.console
  const cz = Cn.z
  const face = cz + Cn.depth / 2
  stoneBase(parts, 0, cz, Cn.width + 0.12, Cn.depth + 0.12, 0.18)
  parts.push(box(Cn.width, Cn.height - 0.18, Cn.depth, 0, 0.18 + (Cn.height - 0.18) / 2, cz, PART.stone))
  parts.push(box(Cn.width + 0.1, 0.06, Cn.depth + 0.1, 0, Cn.height + 0.03, cz, PART.stone))
  faceFrame(parts, 0, H.leverY, face + 0.012, Cn.width - 0.08, 0.46)
  parts.push(box(0.03, 0.4, 0.03, 0, H.leverY, face + 0.015, PART.brass))
  lay.levers.forEach((lv, i) => {
    leverSlot(parts, lv.lx, H.leverY, face, 0.075, 0.36)
    lever(parts, i, lv.lx, H.leverY, face + 0.02, 0.22, 0.034, 0.012)
  })
  rivets(parts, V3(-Cn.width / 2 + 0.06, Cn.height - 0.05, face + 0.002), V3(Cn.width / 2 - 0.06, Cn.height - 0.05, face + 0.002), 10, 0.008, V3(0, 0, 1))
  gauge(parts, 0.62, Cn.height + 0.17, cz, 0.09, 2)
  parts.push(cyl(0.02, 0.02, 0.12, 0.62, Cn.height + 0.04, cz, PART.brass, 8))
  // a clockwork of gears on the right post, organ pipes on the left
  gearTrain(parts, W.hw + 0.16, 1.2, z + 0.13, 0.13, 0)
  organPipes(parts, -W.hw - 0.55, -W.hw - 0.2, 0.0, z - 0.1, 4, 1.1, 0.04)
  // the 4C plaque at eye level on its brass post
  const Q = H.plaque
  parts.push(cyl(0.03, 0.045, Q.y - Q.height / 2, Q.x, (Q.y - Q.height / 2) / 2, Q.z, PART.brass, 12))
  parts.push(cyl(0.09, 0.11, 0.08, Q.x, 0.04, Q.z, PART.stone, 14))
  plaqueFrame(parts, Q.x, Q.y, Q.z, Q.width, Q.height, 0.035)
  parts.push(...at(carveText('4C', 0.17, 0.03), Q.x, Q.y, Q.z + 0.022))
  steamValve(parts, lay.steam[0])
  lanterns(parts, lay)
  return finish(parts)
}

// ── LESSON 6, THE LIAR ──────────────────────────────────────────────────
// pieces 0..15 the data stones (flip, and slide with the grid), 16 the
// frame and parity stones (slide).
export function buildLiar(lay, mirrorAngle) {
  const L = config.liar
  const parts = []
  const gz = L.z
  const sd = 0.1 // a stone's depth
  const G = lay.grid
  // the sill the grid sinks into (it hides what slides into it)
  const sillTop = G.bottom - 0.02
  stoneBase(parts, 0, gz - 0.05, 2 * G.hx + 0.5, 0.75, 0.25)
  parts.push(box(2 * G.hx + 0.3, sillTop - 0.25, 0.62, 0, 0.25 + (sillTop - 0.25) / 2, gz - 0.05, PART.stone))
  parts.push(box(2 * G.hx + 0.38, 0.05, 0.7, 0, sillTop + 0.01, gz - 0.05, PART.brass))
  // the frame and the parity stones (piece 16): it slides down with the stones
  const frame = []
  const fh = G.top - G.bottom + 0.1
  const fy = (G.top + G.bottom) / 2
  for (const sx of [-1, 1]) frame.push(box(0.14, fh, 0.24, sx * (G.hx + 0.02), fy, gz - 0.06, PART.stone))
  frame.push(box(2 * G.hx + 0.18, 0.14, 0.24, 0, G.top + 0.02, gz - 0.06, PART.stone))
  frame.push(box(2 * G.hx - 0.1, fh - 0.1, 0.05, 0, fy, gz - 0.14, PART.stone))
  faceFrame(frame, 0, fy, gz + 0.075, 2 * G.hx + 0.24, fh + 0.1, 0.035)
  // a brass rule between the data and the parity stones
  const px = lay.at(0, 3.5).lx
  const py = lay.at(3.5, 0).ly
  frame.push(box(0.025, fh - 0.14, 0.03, px, fy, gz + 0.02, PART.brass))
  frame.push(box(2 * G.hx - 0.12, 0.025, 0.03, 0, py, gz + 0.02, PART.brass))
  const parity = (r, c, on) => {
    const p = lay.at(r, c)
    frame.push(box(L.stone, L.stone, sd, p.lx, p.ly, gz - sd / 2, PART.stone))
    frame.push(tag(new TorusGeometry(L.stone * 0.36, 0.014, 6, 24).translate(p.lx, p.ly, gz + 0.004), PART.polished))
    if (on) frame.push(tag(new CylinderGeometry(L.stone * 0.3, L.stone * 0.3, 0.02, 20).rotateX(Math.PI / 2).translate(p.lx, p.ly, gz), PART.lamp))
    else frame.push(tag(new CylinderGeometry(L.stone * 0.3, L.stone * 0.3, 0.01, 20).rotateX(Math.PI / 2).translate(p.lx, p.ly, gz - 0.002), PART.carve))
  }
  for (let r = 0; r < SIZE; r++) parity(r, SIZE, PARITY.rows[r])
  for (let c = 0; c < SIZE; c++) parity(SIZE, c, PARITY.cols[c])
  const corner = lay.at(SIZE, SIZE)
  frame.push(ball(0.06, corner.lx, corner.ly, gz - 0.02, PART.polished, 12))
  parts.push(...asPiece(frame, 16, { slide: [0, 1, 0] }))
  // the 16 data stones: a lit glass face (front at angle 0) and a carved dark face (its back)
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const p = lay.at(r, c)
      const cz = gz - sd / 2
      const g = [
        box(L.stone, L.stone, sd, 0, 0, 0, PART.stone),
        tag(new CylinderGeometry(L.stone * 0.3, L.stone * 0.3, 0.02, 20).rotateX(Math.PI / 2).translate(0, 0, sd / 2), PART.lamp),
        tag(new TorusGeometry(L.stone * 0.33, 0.01, 6, 22).translate(0, 0, sd / 2 + 0.004), PART.brass),
        tag(new TorusGeometry(L.stone * 0.3, 0.012, 6, 22).translate(0, 0, -sd / 2 - 0.004), PART.carve),
        box(L.stone * 0.1, L.stone * 0.1, 0.01, 0, 0, -sd / 2 - 0.004, PART.carve),
      ]
      for (const q of g) q.translate(p.lx, p.ly, cz)
      parts.push(...asPiece(g, r * SIZE + c, { pivot: [p.lx, p.ly, cz], turn: [1, 0, 0], slide: [0, 1, 0] }))
    }
  }
  // the fixed mirror behind on its mast (it never turns: the shutters open the way)
  const mz = lay.mirror.lz
  stoneBase(parts, 0, mz, 0.5, 0.5, 0.25)
  topMirror(parts, lay, 17, mirrorAngle, 0.25)
  rivets(parts, V3(-0.04, 0.6, mz + 0.05), V3(-0.04, 2.3, mz + 0.05), 7, 0.007, V3(0, 0, 1))
  // a gauge on the sill: how many rows and columns are odd (spin channel 2)
  gauge(parts, G.hx + 0.42, 0.5, gz + 0.2, 0.09, 2)
  parts.push(cyl(0.03, 0.04, 0.4, G.hx + 0.42, 0.2, gz + 0.12, PART.brass, 10))
  gearTrain(parts, -G.hx - 0.38, 0.45, gz + 0.12, 0.1, 0)
  // the three example grids on their plinths (every row and column even): they glow content
  lay.examples.forEach((ex, k) => {
    const s = L.exampleStone
    const pitch = s * 1.18
    const x = ex.lx
    const z = ex.lz
    stoneBase(parts, x, z, 0.62, 0.62, 0.18)
    parts.push(box(0.5, 0.82, 0.5, x, 0.18 + 0.41, z, PART.stone))
    parts.push(box(0.58, 0.05, 0.58, x, 1.02, z, PART.brass))
    const fz = z + 0.255
    faceFrame(parts, x, 0.72, fz, 6 * pitch + 0.04, 6 * pitch + 0.04, 0.02)
    const { grid, parity: par } = EXAMPLES[k]
    for (let r = 0; r <= SIZE; r++) {
      for (let c = 0; c <= SIZE; c++) {
        if (r === SIZE && c === SIZE) continue
        const on = r < SIZE && c < SIZE ? liarStone(grid, r, c) : r === SIZE ? par.cols[c] : par.rows[r]
        const sx = x + (c - 2) * pitch
        const sy = 0.72 + (2 - r) * pitch
        parts.push(box(s, s, 0.02, sx, sy, fz, PART.stone))
        if (on) parts.push(tag(new CylinderGeometry(s * 0.32, s * 0.32, 0.012, 12).rotateX(Math.PI / 2).translate(sx, sy, fz + 0.012), PART.lamp))
        if (r === SIZE || c === SIZE) parts.push(tag(new TorusGeometry(s * 0.38, 0.004, 4, 14).translate(sx, sy, fz + 0.014), PART.polished))
      }
    }
    // the content glow: a small steady crystal on top
    parts.push(tag(new CylinderGeometry(0.05, 0.07, 0.2, 6).translate(x, 1.15, z), PART.lamp))
    parts.push(tag(new CylinderGeometry(0.0, 0.05, 0.1, 6).translate(x, 1.3, z), PART.lamp))
  })
  steamValve(parts, lay.steam[0])
  lanterns(parts, lay)
  // (the truth the grid is carved for, checked by the tests: TRUTH's parity)
  void TRUTH
  return finish(parts)
}

// ── LESSON 7, FIRST WORDS ───────────────────────────────────────────────
// pieces 0..26 the keys, 27 the carriage, 28 the punch arm, 29 the relay mirror.
// selects 0..4: the carriage's letters; 5..9: the typed tape's bytes.
export const WORDS_MIRROR = 29
export function buildWords(lay, openAngle) {
  const W = config.firstWords
  const D = W.desk
  const parts = []
  const tx = lay.tx
  // the oak desk: its top, legs, brass corners
  parts.push(box(D.width, 0.06, D.depth, 0, D.height - 0.03, D.z, PART.wood))
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    parts.push(box(0.07, D.height - 0.06, 0.07, sx * (D.width / 2 - 0.08), (D.height - 0.06) / 2, D.z + sz * (D.depth / 2 - 0.08), PART.wood))
    parts.push(box(0.09, 0.03, 0.09, sx * (D.width / 2 - 0.08), 0.015, D.z + sz * (D.depth / 2 - 0.08), PART.brass))
  }
  parts.push(box(D.width - 0.16, 0.12, 0.03, 0, D.height - 0.12, D.z + D.depth / 2 - 0.05, PART.wood))
  faceFrame(parts, 0, D.height - 0.12, D.z + D.depth / 2 - 0.03, D.width - 0.1, 0.16, 0.025)
  // the typewriter's body (dark iron, brass trim) and its sloped key bed
  const top = D.height
  const bw = 8 * W.keyGap + 0.14 // (Run 13: as wide as its keys)
  parts.push(box(bw, 0.12, 0.42, tx, top + 0.06, D.z - 0.05, PART.iron))
  parts.push(box(bw + 0.02, 0.025, 0.44, tx, top + 0.125, D.z - 0.05, PART.brass))
  parts.push(box(bw - 0.02, 0.05, 2 * W.keyRow + 0.16, tx, top + 0.06, D.z + W.keyRow + 0.02, PART.iron))
  for (const sx of [-1, 1]) parts.push(box(0.04, 0.22, 0.4, tx + sx * (bw / 2 + 0.01), top + 0.11, D.z - 0.06, PART.brass))
  // the keys (pieces 0..26): a brass stem, a cream cap with its letter in ink
  for (const k of lay.keys) {
    const g = []
    g.push(cyl(0.006, 0.006, 0.08, k.lx, k.ly - 0.04, k.lz, PART.brass, 6))
    g.push(cyl(W.keyRadius, W.keyRadius, 0.018, k.lx, k.ly, k.lz, PART.paper, 18))
    g.push(tag(new TorusGeometry(W.keyRadius, 0.005, 5, 18).rotateX(Math.PI / 2).translate(k.lx, k.ly, k.lz), PART.polished))
    const ch = k.k < 26 ? LETTERS[k.k] : '<'
    for (const s of carveText(ch, 0.036, 0.006, PART.slot, 0.004)) g.push(s.rotateX(-Math.PI / 2).translate(k.lx, k.ly + 0.0095, k.lz))
    parts.push(...asPiece(g, k.k, { slide: [0, 1, 0] }))
  }
  // the carriage (piece 27): the platen, its knobs, the paper with the typed letters (selects 0..4)
  const cy = W.carriageY
  const cz = D.z - 0.22
  const pitch = 0.1
  const car = []
  car.push(tag(new CylinderGeometry(0.045, 0.045, 0.82, 18).rotateZ(Math.PI / 2).translate(tx + 0.25, cy, cz), PART.iron))
  for (const sx of [-1, 1]) car.push(tag(new CylinderGeometry(0.035, 0.035, 0.04, 14).rotateZ(Math.PI / 2).translate(tx + 0.25 + sx * 0.44, cy, cz), PART.polished))
  car.push(box(0.9, 0.03, 0.06, tx + 0.25, cy - 0.06, cz + 0.02, PART.brass))
  car.push(box(0.72, 0.3, 0.004, tx + 0.25, cy + 0.17, cz - 0.03, PART.paper))
  for (let i = 0; i < 5; i++) {
    for (let k = 0; k < 26; k++) {
      const g = carveText(LETTERS[k], 0.05, 0.008, PART.slot, 0.003)
      for (const s of g) s.translate(tx + i * pitch, cy + 0.12, cz - 0.025)
      car.push(...showIf(g, i, 0, k + 1))
    }
  }
  parts.push(...asPiece(car, 27, { slide: [pitch, 0, 0] }))
  // the type guide where the next letter prints
  parts.push(box(0.012, 0.05, 0.03, tx, cy + 0.06, cz + 0.02, PART.polished))
  // the two tapes on their brass frame: the telegraph's DROOL above, the typed bytes under it (selects 5..9)
  const tz = lay.tapeZ
  const halfLen = 2.5 * W.byteGap + 0.08
  for (const sx of [-1, 1]) {
    parts.push(cyl(0.025, 0.025, W.tapeY[0] + 0.3 - top, tx + sx * (halfLen + 0.07), top + (W.tapeY[0] + 0.3 - top) / 2, tz, PART.brass, 10))
    parts.push(ball(0.04, tx + sx * (halfLen + 0.07), W.tapeY[0] + 0.32, tz, PART.polished, 10))
    for (const ty of W.tapeY) parts.push(cyl(0.022, 0.022, W.tapeWidth + 0.04, tx + sx * (halfLen + 0.02), ty, tz, PART.polished, 12))
  }
  crest(parts, tx, W.tapeY[0] + 0.33, tz, 0.08, { tube: 0.007 })
  W.tapeY.forEach((ty, t) => {
    parts.push(box(2 * halfLen, W.tapeWidth, 0.004, tx, ty, tz, PART.paper))
    lay.bytes.forEach((b, i) => {
      for (let bit = 0; bit < 8; bit++) {
        const hy = lay.holeY(t, bit)
        const hole = tag(new CylinderGeometry(W.hole, W.hole, 0.006, 12).rotateX(Math.PI / 2).translate(b.lx, hy, tz + 0.004), PART.slot)
        if (t === 0) {
          if (holesOf(TAPE[i])[bit]) parts.push(hole)
          else hole.dispose()
        } else parts.push(...showIf([hole], 5 + i, 1, 7 - bit))
      }
      // the small feed hole every tape has (always punched), between bits 4 and 5
      parts.push(tag(new CylinderGeometry(W.hole * 0.45, W.hole * 0.45, 0.006, 8).rotateX(Math.PI / 2).translate(b.lx, (lay.holeY(t, 4) + lay.holeY(t, 5)) / 2, tz + 0.004), PART.slot))
    })
  })
  // the telegraph: an iron box on the desk's left (gears turning in it, its punch arm, piece 28), wires up its mast
  const bx = -0.78
  parts.push(box(0.36, 0.26, 0.32, bx, top + 0.13, D.z - 0.12, PART.iron))
  parts.push(box(0.38, 0.03, 0.34, bx, top + 0.27, D.z - 0.12, PART.brass))
  gear(parts, bx - 0.08, top + 0.14, D.z + 0.045, 0.07, 12, 0.02, 0, PART.polished)
  gear(parts, bx + 0.06, top + 0.12, D.z + 0.045, 0.055, 10, 0.02, 1, PART.brass)
  const arm = [rod(V3(bx + 0.02, top + 0.3, D.z - 0.12), V3(bx + 0.02, top + 0.3, D.z + 0.08), 0.012, PART.brass, 8), ball(0.022, bx + 0.02, top + 0.3, D.z + 0.08, PART.polished, 10)]
  parts.push(...asPiece(arm, 28, { pivot: [bx + 0.02, top + 0.3, D.z - 0.12], turn: [-1, 0, 0] }))
  parts.push(tag(new TorusGeometry(0.03, 0.01, 6, 14).translate(bx - 0.1, top + 0.3, D.z - 0.12), PART.polished))
  // the tape running out of the punch to the frame
  {
    const ax = bx + 0.18
    const ay = top + 0.24
    const qx = tx - halfLen - 0.02
    const qy = W.tapeY[0]
    const len = Math.hypot(qx - ax, qy - ay)
    parts.push(tag(new BoxGeometry(len, W.tapeWidth * 0.8, 0.003).rotateZ(Math.atan2(qy - ay, qx - ax)).translate((ax + qx) / 2, (ay + qy) / 2, tz + 0.02), PART.paper))
  }
  // the telegraph's mast with its insulators and the relay mirror at the top (piece 29)
  const [mx, mz] = W.telegraph
  stoneBase(parts, mx, mz, 0.5, 0.5, 0.25)
  for (const y of [1.2, 1.8, 2.3]) {
    parts.push(box(0.42, 0.035, 0.05, mx, y, mz, PART.wood))
    for (const sx of [-1, 1]) parts.push(tag(new CylinderGeometry(0.018, 0.026, 0.06, 10).translate(mx + sx * 0.17, y + 0.045, mz), PART.lanternGlass))
  }
  topMirror(parts, lay, WORDS_MIRROR, openAngle, 0.25)
  for (const sx of [-1, 1]) parts.push(rod(V3(mx + sx * 0.17, 1.27, mz), V3(bx + sx * 0.12, top + 0.27, D.z - 0.12), 0.004, PART.iron, 5))
  gauge(parts, mx + 0.0, 0.9, mz + 0.07, 0.08, 2)
  steamValve(parts, lay.steam[0])
  lanterns(parts, lay)
  return finish(parts)
}

// ── LESSON 8, RING LOCK L ───────────────────────────────────────────────
// piece 0 the letter wheel, 1..4 the bolts, 5 the mirror.
export const LOCK_MIRROR = 5
// (Run 18) THE JESTER'S MASK: a relief, half smiling and half sad, in a
// three pointed cap with brass bells (facing +z, its middle at x, y, z, s:
// its height in meters). Polished brass with a porcelain face; the
// features raised strokes (the carving code).
export function jesterMask(parts, x, y, z, s) {
  const k = s / 0.2
  parts.push(tag(new SphereGeometry(0.1, 18, 12).scale(0.75 * k, 1 * k, 0.32 * k).translate(x, y, z), PART.porcelain))
  parts.push(tag(new TorusGeometry(0.1 * k, 0.008 * k, 6, 30).scale(0.75, 1, 1).translate(x, y, z + 0.004 * k), PART.polished))
  const w = 0.011 * k
  const d = 0.008 * k
  const f = z + 0.03 * k
  const line = (pts, part = PART.velvetBlack) => {
    for (let i = 0; i + 1 < pts.length; i++) parts.push(stroke(pts[i][0] * k, pts[i][1] * k, pts[i + 1][0] * k, pts[i + 1][1] * k, w, d, part).translate(x, y, f))
  }
  // the eyes (almonds) and the brows: the left glad, the right sad
  line([[-0.05, 0.022], [-0.035, 0.03], [-0.018, 0.022]])
  line([[0.018, 0.022], [0.035, 0.016], [0.05, 0.022]])
  line([[-0.055, 0.048], [-0.035, 0.058], [-0.015, 0.05]])
  line([[0.015, 0.058], [0.035, 0.05], [0.055, 0.04]])
  // the mouth: its left half smiling, its right half turned down; a tear on the sad side
  const mouth = []
  for (let i = 0; i <= 8; i++) {
    const u = -0.055 + (0.11 * i) / 8
    const q = (u / 0.055) ** 2
    mouth.push([u, -0.04 + (u < 0 ? 0.022 * q : -0.018 * q)])
  }
  line(mouth, PART.velvet)
  parts.push(tag(new SphereGeometry(0.006 * k, 6, 4).scale(1, 1.6, 0.6).translate(x + 0.04 * k, y - 0.002 * k, f), PART.lit))
  // the three pointed cap, a brass bell on each point
  for (const [a, len] of [[-0.75, 0.075], [0, 0.085], [0.75, 0.075]]) {
    const bx = x + Math.sin(a) * 0.055 * k
    const by = y + 0.085 * k
    const tip = [bx + Math.sin(a) * len * k, by + Math.cos(a) * len * k * 0.8]
    parts.push(tag(new ConeGeometry(0.035 * k, len * k, 8).translate(0, (len * k) / 2, 0).scale(1, 0.8, 0.5).rotateZ(-a).translate(bx, by, z), a === 0 ? PART.velvetBlack : PART.velvet))
    parts.push(ball(0.012 * k, tip[0], tip[1], z, PART.polished, 8))
  }
}

export function buildLock(lay, openAngle) {
  const K = config.ringLock
  const parts = []
  const y = K.y
  const R = K.radius
  stoneBase(parts, 0, 0, 2 * R + 1.25, 0.75, 0.38)
  parts.push(box(0.7, y - R - 0.38 + 0.1, 0.4, 0, 0.38 + (y - R - 0.38 + 0.1) / 2, 0, PART.stone))
  // the great ring: brass, a polished inner bezel, rivets, the usable glow on its outer rim
  parts.push(tag(new TorusGeometry(R, 0.1, 14, 72).translate(0, y, 0), PART.brass))
  parts.push(tag(new TorusGeometry(R - 0.1, 0.03, 8, 72).translate(0, y, 0.04), PART.polished))
  parts.push(tag(new TorusGeometry(R + 0.1, 0.018, 6, 72).translate(0, y, 0.05), PART.frame))
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2
    parts.push(ball(0.016, Math.sin(a) * R, y + Math.cos(a) * R, 0.095, PART.polished, 6))
  }
  parts.push(tag(new CylinderGeometry(R - 0.08, R - 0.08, 0.04, 48).rotateX(Math.PI / 2).translate(0, y, -0.06), PART.iron))
  // the letter wheel (piece 0): a patina disc, spokes, the 26 letters round its rim (A at the top, clockwise)
  const w = []
  w.push(tag(new CylinderGeometry(K.wheel, K.wheel, 0.05, 52).rotateX(Math.PI / 2).translate(0, y, 0), PART.patina))
  w.push(tag(new TorusGeometry(K.wheel, 0.018, 6, 52).translate(0, y, 0.026), PART.polished))
  w.push(tag(new TorusGeometry(K.wheel * 0.72, 0.012, 6, 44).translate(0, y, 0.026), PART.brass))
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2
    w.push(rod(V3(0, y, 0.03), V3(Math.sin(a) * K.wheel * 0.7, y + Math.cos(a) * K.wheel * 0.7, 0.03), 0.012, PART.brass, 6))
  }
  w.push(tag(new CylinderGeometry(0.1, 0.12, 0.08, 18).rotateX(Math.PI / 2).translate(0, y, 0.05), PART.polished))
  for (let k = 0; k < 26; k++) {
    const a = -(k / 26) * Math.PI * 2 // clockwise as you face it
    const g = carveText(LETTERS[k], 0.095, 0.014, PART.engrave)
    for (const s of g) s.rotateZ(a).translate(-Math.sin(a) * K.wheel * 0.86, y + Math.cos(a) * K.wheel * 0.86, 0.028)
    w.push(...g)
  }
  parts.push(...asPiece(w, 0, { pivot: [0, y, 0], turn: [0, 0, 1] }))
  // the index at the top: a brass pointer over a small glass window
  parts.push(tag(new CylinderGeometry(0.0, 0.05, 0.1, 3).rotateZ(Math.PI).translate(0, y + K.wheel + 0.06, 0.06), PART.polished))
  parts.push(tag(new TorusGeometry(0.085, 0.012, 6, 20).translate(0, y + K.wheel * 0.86, 0.05), PART.polished))
  // the 4 bolts (pieces 1..4): they slide back into the ring when it opens
  for (let b = 0; b < 4; b++) {
    const a = Math.PI / 4 + (b * Math.PI) / 2
    const dx = Math.sin(a)
    const dy = Math.cos(a)
    const g = [
      rod(V3(dx * (R + 0.02), y + dy * (R + 0.02), 0.04), V3(dx * (R + 0.3), y + dy * (R + 0.3), 0.04), 0.045, PART.polished, 14),
      tag(new SphereGeometry(0.05, 12, 8).translate(dx * (R + 0.3), y + dy * (R + 0.3), 0.04), PART.brass),
    ]
    parts.push(...asPiece(g, 1 + b, { slide: [dx, dy, 0] }))
    parts.push(...at([box(0.16, 0.12, 0.16, 0, 0, 0, PART.iron)], dx * (R + 0.08), y + dy * (R + 0.08), 0.02).map((g) => g.rotateZ(0)))
  }
  // the two handles that turn the wheel (left: back a letter, right: on a letter), arrows carved by them
  for (const hd of lay.handles) {
    const hx = hd.lx
    parts.push(cyl(0.05, 0.06, hd.ly - 0.38, hx, 0.38 + (hd.ly - 0.38) / 2, 0.05, PART.brass, 12))
    parts.push(tag(new TorusGeometry(0.15, 0.022, 8, 28).translate(hx, hd.ly + 0.12, 0.1), PART.polished))
    parts.push(rod(V3(hx, hd.ly + 0.12, 0.1), V3(hx + hd.dir * 0.15, hd.ly + 0.12, 0.1), 0.014, PART.brass, 8))
    parts.push(ball(0.045, hx + hd.dir * 0.15, hd.ly + 0.12, 0.13, PART.frame, 12))
    parts.push(...at(carveText(hd.dir < 0 ? '<' : '>', 0.1, 0.02), hx, hd.ly - 0.12, 0.08))
  }
  // gears behind the wheel turn with it (spin channels 0, 1), a gauge on the base, organ pipes
  gear(parts, 0, y, -0.12, 0.3, 30, 0.03, 0, PART.polished)
  gear(parts, 0.42, y - 0.42, -0.12, 0.2, 20, 0.03, 1, PART.brass)
  gauge(parts, -0.32, 0.6, 0.39, 0.08, 2)
  organPipes(parts, -R - 0.3, -R + 0.1, 0.38, -0.25, 4, 0.9, 0.035)
  // (Run 18) the jester's mask on the ring's face, at its top (its cap's bells stay under the branch at 2.9 m)
  jesterMask(parts, 0, y + R + 0.02, 0.125, config.jester.mask)
  // the mirror behind the top (piece 5) on its post
  topMirror(parts, lay, LOCK_MIRROR, openAngle, 0.38)
  steamValve(parts, lay.steam[0])
  lanterns(parts, lay)
  return finish(parts)
}

// ── LESSON 9, THE ABACUS ────────────────────────────────────────────────
// pieces 0..7 row 3's beads, 8..11 the small adder's beads, 12 the mirror.
export const ABACUS_MIRROR = 12
export function bead(r, x, y, z, part) {
  return tag(new SphereGeometry(r, 14, 10).scale(1, 0.72, 1).translate(x, y, z), part)
}
export function buildAbacus(lay, openAngle) {
  const A = config.abacus
  const parts = []
  const hw = A.width / 2
  const top = A.rowY[0] + A.rod / 2 + 0.18
  stoneBase(parts, 0, 0, A.width + 0.6, 0.6, 0.3)
  for (const sx of [-1, 1]) {
    const x = sx * (hw + 0.1)
    parts.push(box(0.09, top - 0.3, 0.12, x, 0.3 + (top - 0.3) / 2, 0, PART.brass))
    parts.push(ball(0.06, x, top + 0.05, 0, PART.polished, 12))
    parts.push(cyl(0.07, 0.08, 0.06, x, 0.33, 0, PART.brass, 12))
  }
  parts.push(box(A.width + 0.32, 0.08, 0.1, 0, top, 0, PART.iron))
  parts.push(box(A.width + 0.26, 0.04, 0.02, 0, top, 0.06, PART.frame))
  crest(parts, 0, top + 0.12, 0.02, 0.1, { tube: 0.008 })
  rivets(parts, V3(-hw, top + 0.025, 0.051), V3(hw, top + 0.025, 0.051), 9, 0.008, V3(0, 1, 0))
  const travel = A.rod - 2 * A.bead - 0.04
  A.rowY.forEach((ry, r) => {
    for (const dy of [-1, 1]) parts.push(box(A.width + 0.12, 0.04, 0.07, 0, ry + dy * (A.rod / 2), 0, r === 2 ? PART.frame : PART.brass))
    for (let i = 0; i < 8; i++) {
      const x = lay.rodX(i)
      parts.push(cyl(0.008, 0.008, A.rod, x, ry, 0, PART.iron, 6))
      const down = ry - A.rod / 2 + 0.02 + A.bead
      if (r < 2) {
        const up = beadUp(r === 0 ? ROW1 : ROW2, i)
        parts.push(bead(A.bead, x, down + (up ? travel : 0), 0, PART.polished))
      } else parts.push(...asPiece([bead(A.bead, x, down, 0, PART.brass), tag(new TorusGeometry(A.bead * 0.98, 0.006, 4, 16).rotateX(Math.PI / 2).translate(x, down, 0), PART.lit)], i, { slide: [0, 1, 0] }))
    }
  })
  // the sum line between row 2 and row 3, and the carved + and = on a stone tablet at the left
  parts.push(box(A.width + 0.1, 0.015, 0.02, 0, (A.rowY[1] + A.rowY[2]) / 2, 0.05, PART.polished))
  const tx = -hw - 0.42
  parts.push(box(0.26, A.rowY[0] - A.rowY[2] + 0.5, 0.1, tx, (A.rowY[0] + A.rowY[2]) / 2, 0.02, PART.stone))
  parts.push(cyl(0.05, 0.06, A.rowY[2] - 0.25 - 0.3, tx, 0.3 + (A.rowY[2] - 0.25 - 0.3) / 2, 0.02, PART.brass, 10))
  parts.push(...at(carveText('+', 0.13, 0.025), tx, A.rowY[1], 0.075))
  parts.push(...at(carveText('=', 0.13, 0.025), tx, A.rowY[2], 0.075))
  // the small working adder (pieces 8..11): 4 rods on a brass stand, counting up each beat
  const ad = lay.adder
  const ay = ad.y
  const small = A.bead * 0.7
  stoneBase(parts, ad.lx, ad.lz, 0.6, 0.45, 0.2)
  parts.push(cyl(0.04, 0.05, ay - 0.4, ad.lx, 0.2 + (ay - 0.4) / 2, ad.lz, PART.brass, 10))
  for (const dy of [-1, 1]) parts.push(box(0.56, 0.03, 0.05, ad.lx, ay + dy * A.rod * 0.36, ad.lz, PART.brass))
  for (const sx of [-1, 1]) parts.push(box(0.03, A.rod * 0.72 + 0.03, 0.05, ad.lx + sx * 0.28, ay, ad.lz, PART.brass))
  for (let j = 0; j < 4; j++) {
    const x = ad.rodX(j)
    parts.push(cyl(0.006, 0.006, A.rod * 0.72, x, ay, ad.lz, PART.iron, 6))
    const down = ay - A.rod * 0.36 + 0.015 + small
    parts.push(...asPiece([bead(small, x, down, ad.lz, PART.polished), tag(new TorusGeometry(small, 0.005, 4, 14).rotateX(Math.PI / 2).translate(x, down, ad.lz), PART.lamp)], 8 + j, { slide: [0, 1, 0] }))
  }
  gear(parts, ad.lx, ay + 0.3, ad.lz, 0.09, 14, 0.02, 3, PART.polished)
  // the clockwork on the right post, a gauge (row 3's value), the mirror on top (piece 12)
  gearTrain(parts, hw + 0.28, 1.95, 0.08, 0.12, 0)
  gauge(parts, hw + 0.36, 1.25, 0.1, 0.085, 2)
  stoneBase(parts, lay.mirror.lx, lay.mirror.lz, 0.3, 0.3, 0.16)
  topMirror(parts, lay, ABACUS_MIRROR, openAngle, 0.16)
  parts.push(rod(V3(0, top - 0.02, -0.04), V3(lay.mirror.lx, top - 0.02, lay.mirror.lz + 0.04), 0.018, PART.brass, 8)) // a bracket from the top beam
  steamValve(parts, lay.steam[0])
  lanterns(parts, lay)
  return finish(parts)
}

// ── LESSON 10, MIRROR RAILS ─────────────────────────────────────────────
// pieces 0..2 the levers, 3 the comb, 4 the comb's glow, 5 the mirror.
// selects 0: the register's lamps, 1: the comb's teeth (the same bits).
export const RAILS_MIRROR = 5
export function buildRails(lay, openAngle) {
  const M = config.rails
  const parts = []
  const ly = M.lampY
  const hw = 4 * M.pitch + 0.2
  // the register: a carved stone panel on two legs, 8 lamps in brass bezels (lit: select 0's bit)
  stoneBase(parts, 0, 0, 2 * hw + 0.5, 0.55, 0.25)
  for (const sx of [-1, 1]) parts.push(box(0.22, ly - 0.25 - 0.2, 0.3, sx * (hw - 0.15), 0.25 + (ly - 0.45) / 2, 0, PART.stone))
  parts.push(box(2 * hw, 0.4, 0.26, 0, ly, 0, PART.stone))
  faceFrame(parts, 0, ly, 0.135, 2 * hw - 0.02, 0.4, 0.03)
  for (let i = 0; i < 8; i++) {
    const x = lay.lampX(i)
    parts.push(tag(new TorusGeometry(0.06, 0.012, 6, 20).translate(x, ly, 0.14), PART.polished))
    parts.push(...showIf([tag(new SphereGeometry(0.05, 14, 10).scale(1, 1, 0.6).translate(x, ly, 0.13), PART.lamp)], 0, 1, 7 - i))
    parts.push(...showIf([tag(new SphereGeometry(0.05, 14, 10).scale(1, 1, 0.6).translate(x, ly, 0.13), PART.lit)], 0, 2, 7 - i))
  }
  // the gantry: two posts, a top beam, the rail the comb rides on, and its light at the right end
  const gy = BY() - config.beam.cube.size / 2 - 0.12
  for (const sx of [-1, 1]) {
    parts.push(box(0.09, gy - 0.25, 0.1, sx * (hw + 0.12), 0.25 + (gy - 0.25) / 2, -0.12, PART.brass))
    parts.push(ball(0.05, sx * (hw + 0.12), gy + 0.05, -0.12, PART.polished, 10))
  }
  parts.push(box(2 * hw + 0.34, 0.06, 0.1, 0, gy, -0.12, PART.iron))
  const ry = M.combY + 0.12
  parts.push(box(2 * hw + 0.24, 0.03, 0.05, 0, ry, -0.02, PART.polished))
  for (const sx of [-1, 1]) parts.push(rod(V3(sx * (hw + 0.12), ry, -0.12), V3(sx * (hw + 0.1), ry, -0.02), 0.015, PART.brass, 6))
  parts.push(tag(new CylinderGeometry(0.06, 0.07, 0.12, 14).rotateZ(Math.PI / 2).translate(hw + 0.02, M.combY, -0.02), PART.brass))
  parts.push(tag(new SphereGeometry(0.045, 12, 8).translate(hw - 0.05, M.combY, -0.02), PART.lamp))
  // the comb (piece 3: it slides along the rail): a carriage with wheels, and its 8 tooth mirrors
  // (each one shown while its bit is set: select 1), each dropping a thin beam to its lamp
  const comb = []
  comb.push(box(8 * M.pitch + 0.1, 0.04, 0.04, 0, M.combY + 0.06, -0.02, PART.brass))
  for (const sx of [-1, 1]) comb.push(tag(new CylinderGeometry(0.03, 0.03, 0.03, 14).rotateX(Math.PI / 2).translate(sx * 3.2 * M.pitch, ry + 0.025, -0.02), PART.polished))
  for (let i = 0; i < 8; i++) {
    const x = lay.lampX(i)
    const tooth = [
      rod(V3(x, M.combY + 0.05, -0.02), V3(x, M.combY - 0.02, -0.02), 0.006, PART.brass, 6),
      box(0.07, 0.07, 0.008, x, M.combY - 0.05, -0.02, PART.polished).rotateX(0),
      box(0.012, M.combY - 0.08 - (ly + 0.06), 0.012, x, (M.combY - 0.08 + ly + 0.06) / 2, 0.02, PART.lamp),
    ]
    tooth[1].translate(0, 0, 0)
    comb.push(...showIf(tooth, 1, 1, 7 - i))
  }
  parts.push(...asPiece(comb, 3, { slide: [1, 0, 0] }))
  // the three big levers on their stand: left, right, and the reset (arrows and a ring carved under them)
  const [sx0, sz0] = M.levers
  stoneBase(parts, sx0, sz0, 0.9, 0.5, 0.2)
  parts.push(box(0.8, 0.85, 0.4, sx0, 0.2 + 0.425, sz0, PART.stone))
  faceFrame(parts, sx0, 0.95, sz0 + 0.205, 0.78, 0.5, 0.025)
  lay.levers.forEach((lv, i) => {
    leverSlot(parts, lv.lx, lv.ly, sz0 + 0.2, 0.08, 0.38)
    lever(parts, i, lv.lx, lv.ly, sz0 + 0.22, 0.28, 0.045, 0.014)
    const mark = i === 0 ? carveText('<', 0.08, 0.016) : i === 1 ? carveText('>', 0.08, 0.016) : [tag(new TorusGeometry(0.035, 0.008, 6, 18), PART.engrave)]
    parts.push(...at(mark, lv.lx, 0.55, sz0 + 0.206))
  })
  // the 11 plaque at eye level, gears on the left post (they turn as the comb slides), a gauge
  const Q = M.plaque
  parts.push(cyl(0.03, 0.045, Q.y - Q.height / 2, Q.x, (Q.y - Q.height / 2) / 2, Q.z, PART.brass, 12))
  parts.push(cyl(0.09, 0.11, 0.08, Q.x, 0.04, Q.z, PART.stone, 14))
  plaqueFrame(parts, Q.x, Q.y, Q.z, Q.width, Q.height, 0.035)
  parts.push(...at(carveText('11', 0.17, 0.03), Q.x, Q.y, Q.z + 0.022))
  gearTrain(parts, -hw - 0.1, 1.85, -0.02, 0.1, 0)
  gauge(parts, hw + 0.12, 0.85, 0.0, 0.08, 2)
  stoneBase(parts, lay.mirror.lx, lay.mirror.lz, 0.3, 0.3, 0.16)
  topMirror(parts, lay, RAILS_MIRROR, openAngle, 0.16)
  parts.push(rod(V3(0, gy, -0.17), V3(lay.mirror.lx, gy, lay.mirror.lz + 0.04), 0.018, PART.brass, 8)) // a bracket from the gantry
  steamValve(parts, lay.steam[0])
  lanterns(parts, lay)
  return finish(parts)
}

// ── A PLACEHOLDER RECEIVER (Run 10: The Multiplier's; Run 11: Doors') ───
export function buildReceiver() {
  const parts = []
  const y = BY()
  stoneBase(parts, 0, 0, 0.55, 0.55, 0.28)
  parts.push(cyl(0.05, 0.065, y - 0.18 - 0.28, 0, 0.28 + (y - 0.46) / 2, 0, PART.brass, 14))
  parts.push(tag(new CylinderGeometry(0.17, 0.2, 0.22, 20).rotateX(Math.PI / 2).translate(0, y, -0.02), PART.brass))
  parts.push(tag(new TorusGeometry(0.15, 0.025, 8, 24).translate(0, y, 0.1), PART.polished))
  parts.push(tag(new CylinderGeometry(0.13, 0.13, 0.03, 24).rotateX(Math.PI / 2).translate(0, y, 0.09), PART.emitter))
  crest(parts, 0, y + 0.25, 0, 0.08, { tube: 0.007 })
  for (const sy of [-1, 1]) scroll(parts, 0.09, y + sy * 0.32, 0, 0.05, { tube: 0.006, rot: sy > 0 ? 0 : Math.PI })
  return finish(parts)
}
