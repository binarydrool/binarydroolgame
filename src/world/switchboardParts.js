import { BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, CylinderGeometry, PlaneGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import config from '../game.config.js'
import { groundAt } from './ground.js'
import { crest, cyl, gauge, gear, lantern, organPipes, pipe, rivets, scroll, valve } from './ornate.js'

// THE SWITCHBOARD'S SHAPES, built once from plain boxes, cylinders, balls
// and rings and merged, so the whole machine is a handful of draws:
//  panel   every static piece (stone, brass, slots, the lamp's and the
//          emitter's glass), each vertex tagged with its part (aPart,
//          switchboardMaterials.js)
//  levers  the 8 levers, each vertex tagged with its lever and pivot
//  hits    one plain box per lever, never drawn: what a click in the close
//          view is tested against; and one plain box over the whole face,
//          never drawn: what the center dot aims at (12 triangles to test,
//          not the panel's thousands)
//  cables  the 3 cables (uv.x along each, 0 at the panel)
//  surge   the ribbon of light along the surge's path (world space)
// Panel space: x along the panel, y up from the sand, z out of its face.

// What each vertex is (aPart): the machine shader (switchboardMaterials.js)
// shades it by this. Run 9 adds the lanterns, engraving, iron and the
// textured family's metals, wood and rock.
export const PART = { stone: 0, frame: 1, slot: 2, lamp: 3, emitter: 4, carve: 5, engrave: 6, brass: 7, lever: 8, lanternGlass: 9, flame: 10, iron: 11, scorch: 12, patina: 13, rust: 14, wood: 15, gauge: 16, polished: 17, rock: 18, lit: 19, paper: 20, shell: 21, coral: 22, char: 23, velvet: 24, velvetBlack: 25, porcelain: 26, fur: 27, pane: 28, skin: 29, copper: 30, current: 31, strand: 32, glow: 33, gunmetal: 34, lens: 35 }

// Tags a geometry with its part and the attributes every machine piece
// carries, so any of them merge into one draw: aSpin (a turning piece's
// pivot xyz and its spin channel, −1 = still: gears and gauge needles turn
// in the vertex shader by uSpin[channel]) and aAxis (the axis it turns
// about). `extra` overrides or adds attributes ({ name: [size, values] }).
// A geometry without an index gets one (merging needs all or none).
export function tag(g, part, extra = {}) {
  const n = g.attributes.position.count
  g.setAttribute('aPart', new BufferAttribute(new Float32Array(n).fill(part), 1))
  const all = { aSpin: [4, [0, 0, 0, -1]], aAxis: [3, [0, 1, 0]], ...extra }
  for (const [name, [size, value]] of Object.entries(all)) {
    const a = new Float32Array(n * size)
    for (let i = 0; i < n; i++) for (let j = 0; j < size; j++) a[i * size + j] = value[j]
    g.setAttribute(name, new BufferAttribute(a, size))
  }
  if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i))
  if (!g.attributes.uv) g.setAttribute('uv', new BufferAttribute(new Float32Array(n * 2), 2))
  return g
}
// Makes a tagged piece turn: its spin channel, pivot and axis (scene space).
export function spin(g, channel, px, py, pz, ax = 0, ay = 0, az = 1) {
  const n = g.attributes.position.count
  const s = g.attributes.aSpin.array
  const a = g.attributes.aAxis.array
  for (let i = 0; i < n; i++) {
    s[i * 4] = px
    s[i * 4 + 1] = py
    s[i * 4 + 2] = pz
    s[i * 4 + 3] = channel
    a[i * 3] = ax
    a[i * 3 + 1] = ay
    a[i * 3 + 2] = az
  }
  return g
}
export const box = (w, h, d, x, y, z, part) => tag(new BoxGeometry(w, h, d).translate(x, y, z), part)
// a cylinder whose axis points out of the face (z)
export const disc = (r, depth, x, y, z, part, seg = 20) => tag(new CylinderGeometry(r, r, depth, seg).rotateX(Math.PI / 2).translate(x, y, z), part)
export const ring = (r, tube, x, y, z, part) => tag(new TorusGeometry(r, tube, 8, 28).translate(x, y, z), part)
export const dome = (r, flat, x, y, z, part) => tag(new SphereGeometry(r, 18, 12).scale(1, 1, flat).translate(x, y, z), part)

export function buildPanel(lay) {
  const B = config.switchboard
  const P = B.panel
  const V = B.levers
  const W = P.width
  const D = P.depth
  const H = P.height
  const f = D / 2 // the face
  const parts = []
  const add = (g) => parts.push(g)
  // stone: plinth, body, cornice, the two side pillars
  add(box(W + 2 * P.plinthOut, P.plinth, D + 2 * P.plinthOut, 0, P.plinth / 2, 0, PART.stone))
  add(box(W, H - P.plinth, D, 0, P.plinth + (H - P.plinth) / 2, 0, PART.stone))
  add(box(W + 0.14, 0.12, D + 0.14, 0, H + 0.06, 0, PART.stone))
  for (const sx of [-1, 1]) {
    const x = sx * (W / 2 - P.pillar / 2)
    add(box(P.pillar, P.pillarHeight - P.plinth, D + 0.1, x, P.plinth + (P.pillarHeight - P.plinth) / 2, 0, PART.stone))
    add(box(P.pillar + 0.08, 0.09, D + 0.18, x, P.pillarHeight + 0.045, 0, PART.brass))
    add(tag(new SphereGeometry(0.085, 14, 10).translate(x, P.pillarHeight + 0.17, 0), PART.brass))
  }
  // the brass frame round the face (between the pillars), and two rails
  // framing the row of levers: this is what glows when you look at it
  const ix = W / 2 - P.pillar
  const fw = P.frame
  const fz = f + 0.02
  add(box(2 * ix, fw, 0.04, 0, H - fw / 2 - 0.05, fz, PART.frame))
  add(box(2 * ix, fw, 0.04, 0, P.plinth + fw / 2 + 0.06, fz, PART.frame))
  for (const sx of [-1, 1]) add(box(fw, H - P.plinth - 0.11, 0.04, sx * (ix - fw / 2), P.plinth + 0.06 + (H - P.plinth - 0.11) / 2, fz, PART.frame))
  for (const dy of [V.slotTall / 2 + 0.09, -(V.slotTall / 2 + 0.09)]) add(box(2 * ix - 2 * fw, 0.035, 0.03, 0, V.height + dy, fz, PART.frame))
  // the levers' carved slots, each with a brass surround and the pivot's boss
  for (const lv of lay.levers) {
    const x = lv.lx
    add(box(V.slotWide, V.slotTall, 0.008, x, V.height, f + 0.004, PART.slot))
    const bw = 0.018
    add(box(V.slotWide + 2 * bw, bw, 0.02, x, V.height + V.slotTall / 2 + bw / 2, f + 0.01, PART.brass))
    add(box(V.slotWide + 2 * bw, bw, 0.02, x, V.height - V.slotTall / 2 - bw / 2, f + 0.01, PART.brass))
    add(box(bw, V.slotTall, 0.02, x - V.slotWide / 2 - bw / 2, V.height, f + 0.01, PART.brass))
    add(box(bw, V.slotTall, 0.02, x + V.slotWide / 2 + bw / 2, V.height, f + 0.01, PART.brass))
    // the pivot's cheeks either side of the slot
    for (const sx of [-1, 1]) add(disc(0.034, 0.05, x + sx * (V.slotWide / 2 - 0.012), V.height, f + 0.03, PART.brass, 14))
  }
  // the one lamp (dark until solved, then green): a glass dome in a brass ring
  const L = B.lamp
  add(ring(L.radius + 0.014, 0.014, 0, L.height, f + 0.01, PART.brass))
  add(dome(L.radius, 0.6, 0, L.height, f + 0.01, PART.lamp))
  // the laser emitter: a small round dark glass eye in a brass ring, in the middle of the face
  const E = B.emitter
  add(ring(E.radius + 0.016, 0.016, 0, E.height, f + 0.012, PART.brass))
  add(disc(E.radius + 0.005, 0.02, 0, E.height, f + 0.01, PART.brass))
  add(dome(E.radius, 0.5, 0, E.height, f + 0.022, PART.emitter))
  // the orb's brass crown on the cornice: a short column, a cradle ring and four claws
  const O = B.orb
  const top = H + 0.12
  const ringY = O.height - O.radius * 0.6
  add(tag(new CylinderGeometry(0.1, 0.15, ringY - top, 14).translate(0, top + (ringY - top) / 2, O.out), PART.brass))
  add(tag(new TorusGeometry(O.radius * 0.82, 0.028, 8, 32).rotateX(Math.PI / 2).translate(0, ringY, O.out), PART.brass))
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4
    const from = new Vector3(Math.cos(a) * O.radius * 0.82, ringY, O.out + Math.sin(a) * O.radius * 0.82)
    const to = new Vector3(Math.cos(a) * O.radius * 0.93, O.height + O.radius * 0.25, O.out + Math.sin(a) * O.radius * 0.93)
    const len = from.distanceTo(to)
    // the cylinder's axis (y) turned to z, then z turned toward the claw's direction
    const claw = new CylinderGeometry(0.014, 0.022, len, 8).rotateX(Math.PI / 2)
    claw.lookAt(to.clone().sub(from))
    add(tag(claw.translate((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2), PART.brass))
  }
  // brass sockets where the cables leave the plinth
  for (const c of lay.cables) add(disc(B.cables.radius * 1.45, 0.06, c[0].lx, c[0].y - lay.panel.y + c[0].ly, c[0].lz - 0.01, PART.brass, 16))
  // two ornate lanterns on the sand either side (Run 9: warm light on the machine)
  for (const l of lay.lanterns) lantern(parts, l.lx, l.y - lay.panel.y, l.lz)
  switchboardDetail(parts)
  const geo = mergeGeometries(parts)
  for (const p of parts) p.dispose()
  return geo
}

// The 8 levers (one geometry): a hub round the pivot, the handle and its
// knob, pointing straight out of the face; the shader turns each one.
export function buildLevers(lay) {
  const V = config.switchboard.levers
  const f = config.switchboard.panel.depth / 2
  const parts = []
  lay.levers.forEach((lv, k) => {
    const pivot = [lv.lx, V.height, f + 0.03]
    const extra = { aLever: [1, [k]], aPivot: [3, pivot] }
    const at = (g) => tag(g.translate(pivot[0], pivot[1], pivot[2]), PART.lever, extra)
    parts.push(at(new CylinderGeometry(0.036, 0.036, V.slotWide - 0.03, 16).rotateZ(Math.PI / 2)))
    parts.push(at(new CylinderGeometry(0.019, 0.026, V.length, 12).rotateX(Math.PI / 2).translate(0, 0, V.length / 2)))
    parts.push(at(new SphereGeometry(V.knob, 18, 12).scale(1, 1, 1.15).translate(0, 0, V.length)))
  })
  const geo = mergeGeometries(parts)
  for (const p of parts) p.dispose()
  return geo
}

// Plain boxes to click: one per lever, generous; and one over the face to aim at.
export function buildHits() {
  const B = config.switchboard
  const V = B.levers
  const P = B.panel
  return {
    lever: new BoxGeometry(V.spacing * 0.9, V.slotTall + 0.2, V.length + 0.15).translate(0, 0, (V.length + 0.15) / 2),
    face: new BoxGeometry(P.width, P.pillarHeight, P.depth + 0.3).translate(0, P.pillarHeight / 2, 0.15),
  }
}

// The cables, from the layout's points (panel space; y above the panel's base).
export function buildCables(lay) {
  const C = config.switchboard.cables
  const y0 = lay.panel.y
  const tubes = lay.cables.map((pts) => {
    const curve = new CatmullRomCurve3(pts.map((p) => new Vector3(p.lx, p.y - y0 + p.ly, p.lz)))
    return new TubeGeometry(curve, pts.length * 2, C.radius, 10, false)
  })
  const geo = mergeGeometries(tubes)
  for (const t of tubes) t.dispose()
  return geo
}

// The surge's ribbon on the sand, in world space: uv.x = meters along, uv.y = −1..1 across.
export function buildSurge(path) {
  const U = config.switchboard.surge
  const pts = path.points
  const n = pts.length
  const pos = new Float32Array(n * 2 * 3)
  const uv = new Float32Array(n * 2 * 2)
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)]
    const b = pts[Math.min(n - 1, i + 1)]
    let tx = b.x - a.x
    let tz = b.z - a.z
    const l = Math.hypot(tx, tz) || 1
    tx /= l
    tz /= l
    const p = pts[i]
    for (let side = 0; side < 2; side++) {
      const u = side ? 1 : -1
      const x = p.x - tz * u * (U.width / 2)
      const z = p.z + tx * u * (U.width / 2)
      const j = i * 2 + side
      pos.set([x, groundAt(x, z) + 0.12, z], j * 3)
      uv.set([p.s, u], j * 2)
    }
  }
  const index = []
  for (let i = 0; i < n - 1; i++) {
    const a = i * 2
    index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(pos, 3))
  geo.setAttribute('uv', new BufferAttribute(uv, 2))
  geo.setIndex(index)
  return geo
}

export function buildSmall() {
  const B = config.switchboard
  return {
    orb: new SphereGeometry(B.orb.radius, 32, 22),
    plane: new PlaneGeometry(1, 1),
  }
}

// THE SWITCHBOARD'S ORNATE DETAIL (Run 9): moldings round its plinth,
// rivets along its brass frame, curled filigree in the frame's corners and
// a crest on the cornice, a pressure gauge on each pillar (left: the orb's
// light, right: the loop: spin channels 0 and 1), a clockwork of three
// gears on the left pillar's side (channels 2, 3, 4), two ranks of small
// organ pipes behind the cornice, and a steam valve on the right
// (SWITCHBOARD_STEAM puffs).
export const SWITCHBOARD_GEARS = [0.16, 0.1, 0.1]
export function switchboardSteam() {
  const P = config.switchboard.panel
  return [P.width / 2 + 0.3, 1.12, -0.2]
}
function switchboardDetail(parts) {
  const B = config.switchboard
  const P = B.panel
  const W = P.width
  const D = P.depth
  const H = P.height
  const f = D / 2
  // moldings along the plinth's top edge
  for (const sz of [-1, 1]) parts.push(tag(new CylinderGeometry(0.035, 0.035, W + 2 * P.plinthOut - 0.04, 8).rotateZ(Math.PI / 2).translate(0, P.plinth, sz * (D / 2 + P.plinthOut - 0.03)), PART.stone))
  for (const sx of [-1, 1]) parts.push(tag(new CylinderGeometry(0.035, 0.035, D + 2 * P.plinthOut - 0.04, 8).rotateX(Math.PI / 2).translate(sx * (W / 2 + P.plinthOut - 0.03), P.plinth, 0), PART.stone))
  // rivets along the frame's top and bottom bars
  const ix = W / 2 - P.pillar
  const fz = f + 0.04
  rivets(parts, new Vector3(-ix + 0.08, H - P.frame / 2 - 0.05, fz), new Vector3(ix - 0.08, H - P.frame / 2 - 0.05, fz), 14, 0.011, new Vector3(0, 0, 1))
  rivets(parts, new Vector3(-ix + 0.08, P.plinth + P.frame / 2 + 0.06, fz), new Vector3(ix - 0.08, P.plinth + P.frame / 2 + 0.06, fz), 14, 0.011, new Vector3(0, 0, 1))
  // curled filigree in the frame's four inner corners
  for (const sx of [-1, 1])
    for (const sy of [-1, 1]) {
      const y = sy > 0 ? H - 0.24 : P.plinth + 0.26
      scroll(parts, sx * (ix - 0.2), y, f + 0.025, 0.07, { flip: -sx, rot: sy > 0 ? Math.PI * 0.75 : -Math.PI * 0.25, tube: 0.009 })
    }
  // a crest on the cornice's front, either side of the orb's crown
  for (const sx of [-1, 1]) crest(parts, sx * 0.75, H + 0.06, f + 0.08, 0.08, { tube: 0.01 })
  // a gauge on each pillar (left: the orb's light; right: the loop)
  for (const [k, sx] of [[0, -1], [1, 1]]) gauge(parts, sx * (W / 2 - P.pillar / 2), 1.98, (D + 0.1) / 2 + 0.025, 0.1, k)
  // a clockwork of three gears on the left pillar's side
  const gx = -W / 2 - 0.035
  const G = SWITCHBOARD_GEARS
  gear(parts, gx, 1.3, -0.08, G[0], 18, 0.03, 2, PART.polished, 'x')
  gear(parts, gx, 1.5, 0.09, G[1], 12, 0.03, 3, PART.brass, 'x')
  gear(parts, gx, 1.1, 0.09, G[2], 12, 0.03, 4, PART.patina, 'x')
  parts.push(box(0.03, 0.62, 0.5, -W / 2 - 0.012, 1.3, 0.0, PART.iron))
  rivets(parts, new Vector3(-W / 2 - 0.03, 1.0, -0.22), new Vector3(-W / 2 - 0.03, 1.6, -0.22), 4, 0.01, new Vector3(-1, 0, 0))
  // two ranks of small organ pipes behind the cornice
  organPipes(parts, -1.5, -0.62, H + 0.12, -0.12, 5, 0.95, 0.05)
  organPipes(parts, 0.62, 1.5, H + 0.12, -0.12, 5, 0.95, 0.05)
  // a steam valve on the right: a pipe out of the pillar, down into the sand, its wheel and relief nozzle
  const st = switchboardSteam()
  pipe(parts, [[W / 2 - 0.02, 0.95, -0.2], [W / 2 + 0.3, 0.95, -0.2], [W / 2 + 0.45, 0.7, -0.2], [W / 2 + 0.5, -0.3, -0.2]], 0.05, PART.patina)
  valve(parts, W / 2 + 0.16, 0.95, -0.2 + 0.09, 0.1, new Vector3(0, 0, 1))
  parts.push(cyl(0.025, 0.032, 0.14, st[0], st[1] - 0.08, st[2], PART.brass, 10))
}
