import { BoxGeometry, CatmullRomCurve3, CylinderGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector3 } from 'three'
import config from '../game.config.js'
import { PART, tag } from './switchboardParts.js'
import { ball, box, crest, cyl, gauge, lantern, rivets, scroll, stoneBase } from './ornate.js'
import { asPiece, at, carveText, faceFrame, finish, lever, stroke } from './act2Parts.js'
import { PIECE, boardOf } from '../levels/gates/specs.js'
import { CONTROL_LOOK } from '../levels/gates/look.js'

// (Run 20) THE GATE MACHINES' SHAPES, ONE draw each (the pieces material):
// a carved stone base, an upright dark iron board in a brass frame (the
// usable glow), and on it the circuit (levels/gates/specs.js): cells of a
// battery, glass lamps (they light by their piece), knife switches, plug
// links, levers, copper coils, number drums, glass diodes with an arrow of
// light inside, needle meters with carved marks, an iron latch, a glass
// jar, a fuse, and copper wires along which current runs as light
// (PART.current: their piece's glow). A carved picture on the board's top
// where the puzzle needs one (no words). Scene space: x left to right as you
// face it, y up from the sand, z toward you.
// Returns { geo, picks: [{ control, piece, w, h, d, x, y, z }] } (the boxes a click is tested against).

const V3 = (x, y, z) => new Vector3(x, y, z)
const C = () => config.circuit

function wire(parts, pts, z, piece) {
  const r = C().wire
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i]
    const [bx, by] = pts[i + 1]
    const len = Math.hypot(bx - ax, by - ay)
    if (len < 1e-4) continue
    const g = new CylinderGeometry(r, r, len, 6).rotateZ(-Math.atan2(bx - ax, by - ay)).translate((ax + bx) / 2, (ay + by) / 2, z)
    parts.push(...asPiece([tag(g, PART.current)], piece, {}))
    parts.push(ball(r * 1.5, bx, by, z, PART.copper, 6))
  }
}
function helix(x, y, z, turns, len, r, vertical) {
  const pts = []
  const n = Math.max(12, turns * 10)
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const a = t * turns * Math.PI * 2
    const u = (t - 0.5) * len
    pts.push(vertical ? V3(x + Math.cos(a) * r, y + u, z + Math.sin(a) * r) : V3(x + u, y + Math.cos(a) * r, z + Math.sin(a) * r))
  }
  return new TubeGeometry(new CatmullRomCurve3(pts), n * 2, C().wire * 0.9, 5, false)
}
// a lamp: a brass socket, a glass bulb lit by its piece, a filament
function lamp(parts, x, y, z, piece) {
  parts.push(tag(new CylinderGeometry(0.03, 0.034, 0.05, 14).translate(x, y - 0.065, z + 0.03), PART.brass))
  parts.push(tag(new TorusGeometry(0.033, 0.006, 5, 14).rotateX(Math.PI / 2).translate(x, y - 0.04, z + 0.03), PART.polished))
  parts.push(...asPiece([tag(new SphereGeometry(0.05, 16, 12).scale(1, 1.15, 1).translate(x, y + 0.01, z + 0.03), PART.lit)], piece, {}))
}
// a carved picture of lamps (lit: rays round it) on a small stone plaque
function picture(parts, x, y, z, lamps) {
  const w = 0.16 * lamps.length + 0.08
  parts.push(box(w, 0.18, 0.05, x, y, z - 0.02, PART.stone))
  for (const sy of [-1, 1]) parts.push(box(w + 0.03, 0.02, 0.06, x, y + sy * 0.1, z - 0.02, PART.brass))
  lamps.forEach((lit, i) => {
    const cx = x + (i - (lamps.length - 1) / 2) * 0.16
    parts.push(tag(new TorusGeometry(0.035, 0.006, 5, 18).translate(cx, y + 0.01, z + 0.006), lit ? PART.engrave : PART.carve))
    parts.push(stroke(cx - 0.012, y - 0.04, cx + 0.012, y - 0.04, 0.008, 0.006, lit ? PART.engrave : PART.carve).translate(0, 0, z + 0.006))
    if (lit) for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + 0.26
      parts.push(stroke(cx + Math.cos(a) * 0.048, y + 0.01 + Math.sin(a) * 0.048, cx + Math.cos(a) * 0.066, y + 0.01 + Math.sin(a) * 0.066, 0.006, 0.006, PART.engrave).translate(0, 0, z + 0.006))
    }
  })
}
const carved = (parts, text, h, x, y, z, part = PART.engrave) => parts.push(...at(carveText(text, h, h * 0.16, part, 0.008), x, y, z))

export function buildCircuit(key, lay) {
  const K = C()
  const Bd = K.board
  const spec = boardOf(key)
  const parts = []
  const picks = []
  const hit = K.hit
  const pick = (control, piece, w, h, d, x, y, z) => picks.push({ pick: control, piece, w: Math.max(hit, w), h: Math.max(hit, h), d: Math.max(hit, d), x, y, z })
  // the base, the board in its brass frame, its feet and a crest on top
  const Bs = K.base
  stoneBase(parts, 0, 0, Bs.width, Bs.depth, Bs.height)
  const face = Bd.z + Bd.depth / 2
  const cy = Bd.y + Bd.height / 2
  parts.push(box(Bd.width, Bd.height, Bd.depth, 0, cy, Bd.z, PART.iron))
  faceFrame(parts, 0, cy, face + 0.012, Bd.width + 0.06, Bd.height + 0.06, 0.035)
  rivets(parts, V3(-Bd.width / 2 + 0.03, Bd.y + Bd.height - 0.018, face + 0.03), V3(Bd.width / 2 - 0.03, Bd.y + Bd.height - 0.018, face + 0.03), 9, 0.006, V3(0, 0, 1))
  rivets(parts, V3(-Bd.width / 2 + 0.03, Bd.y + 0.018, face + 0.03), V3(Bd.width / 2 - 0.03, Bd.y + 0.018, face + 0.03), 9, 0.006, V3(0, 0, 1))
  for (const sx of [-1, 1]) {
    parts.push(box(0.05, Bd.height * 0.5, 0.18, sx * (Bd.width / 2 - 0.08), Bd.y + Bd.height * 0.25, Bd.z - 0.12, PART.brass)) // its braces behind
    scroll(parts, sx * (Bd.width / 2 - 0.12), Bd.y + Bd.height + 0.04, face, 0.05, { flip: sx, tube: 0.006, rot: Math.PI * 0.5 })
  }
  if (!spec.els.some((e) => e.type === 'picture')) crest(parts, 0, Bd.y + Bd.height + 0.05, face - 0.01, 0.06, { tube: 0.007 })
  const z = face + 0.02 // the circuit's pieces stand off the face this far
  for (const e of spec.els) {
    const { x, y } = e
    switch (e.type) {
      case 'battery': {
        if (e.studs) {
          // cells as a row (or column) of brass studs on an iron strip, + at its plus end
          const n = e.cells
          const pitch = 0.034
          const len = (n - 1) * pitch
          for (let i = 0; i < n; i++) {
            const t = -len / 2 + i * pitch
            parts.push(ball(0.012, e.vertical ? x : x + t, e.vertical ? y + t : y, z, PART.polished, 8))
          }
          parts.push(box(e.vertical ? 0.04 : len + 0.05, e.vertical ? len + 0.05 : 0.04, 0.012, x, y, z - 0.01, PART.iron))
          carved(parts, '+', 0.035, e.vertical ? x + 0.04 : x + len / 2 + 0.04, e.vertical ? y + len / 2 + 0.02 : y + 0.03, z)
        } else {
          // cells: brass cylinders with iron ends, stacked
          const n = e.cells
          const h = 0.06
          for (let i = 0; i < n; i++) {
            const t = (i - (n - 1) / 2) * (h + 0.006)
            const g = new CylinderGeometry(0.028, 0.028, h, 14)
            if (!e.vertical) g.rotateZ(Math.PI / 2)
            parts.push(tag(g.translate(e.vertical ? x : x + t, e.vertical ? y + t : y, z + 0.02), PART.brass))
            parts.push(tag(new CylinderGeometry(0.03, 0.03, 0.008, 14).translate(e.vertical ? x : x + t, (e.vertical ? y + t : y) + h / 2, z + 0.02), PART.iron))
          }
          carved(parts, '+', 0.035, x + 0.055, e.vertical ? y + (n * (h + 0.006)) / 2 : y + 0.05, z)
        }
        break
      }
      case 'lamp':
        lamp(parts, x, y, z, e.piece)
        break
      case 'knife': {
        // a knife switch: its stone base, two copper clips, the copper blade (it swings out from its hinge), a wooden handle
        const v = e.dir === 'v'
        const L = 0.16
        parts.push(box(v ? 0.05 : L + 0.06, v ? L + 0.06 : 0.05, 0.016, x, y, z - 0.004, PART.stone))
        const hx = v ? x : x - L / 2
        const hy = v ? y - L / 2 : y
        for (const end of [-1, 1]) parts.push(box(0.022, 0.022, 0.03, v ? x : x + end * L / 2, v ? y + end * L / 2 : y, z + 0.012, PART.copper))
        const blade = [box(v ? 0.012 : L, v ? L : 0.012, 0.008, v ? x : x, v ? y : y, z + 0.028, PART.copper), ball(0.018, v ? x : x + L / 2 + 0.01, v ? y + L / 2 + 0.01 : y, z + 0.03, PART.wood, 10)]
        parts.push(...asPiece(blade, e.control, { pivot: [hx, hy, z + 0.028], turn: v ? [1, 0, 0] : [0, -1, 0] }))
        pick(e.control, e.control, v ? 0.08 : L + 0.04, v ? L + 0.04 : 0.08, 0.1, x, y, z + 0.04)
        break
      }
      case 'plug': {
        // a plug link: two brass sockets, a copper bar with prongs and a wooden grip (it slides in and out)
        const v = e.dir === 'v'
        const L = 0.12
        for (const end of [-1, 1]) parts.push(tag(new TorusGeometry(0.013, 0.005, 5, 12).translate(v ? x : x + (end * L) / 2, v ? y + (end * L) / 2 : y, z), PART.polished))
        const bar = [box(v ? 0.012 : L, v ? L : 0.012, 0.01, x, y, z + 0.03, PART.copper), box(0.03, 0.03, 0.026, x, y, z + 0.046, PART.wood)]
        for (const end of [-1, 1]) bar.push(box(0.008, 0.008, 0.03, v ? x : x + (end * L) / 2, v ? y + (end * L) / 2 : y, z + 0.015, PART.copper))
        parts.push(...asPiece(bar, e.control, { pivot: [x, y, z], turn: [0, 0, 1], slide: [0, 0, 1] }))
        pick(e.control, e.control, v ? 0.08 : L + 0.04, v ? L + 0.04 : 0.08, 0.12, x, y, z + 0.05)
        break
      }
      case 'lever':
      case 'tiny': {
        const len = e.type === 'tiny' ? 0.1 : 0.18
        lever(parts, e.control, x, y, z, len, e.type === 'tiny' ? 0.022 : 0.034, e.type === 'tiny' ? 0.009 : 0.013)
        pick(e.control, e.control, 0.12, 0.2, len + 0.08, x, y, z + (len + 0.08) / 2)
        break
      }
      case 'coil': {
        // a copper coil on a brass spool, wound with its turns (it glows with its current); a brass bypass bar beside it
        const len = 0.05 + Math.min(8, e.turns) * 0.012
        const g = helix(x, y, z + 0.035, e.turns, len, 0.026, e.vertical)
        parts.push(...asPiece([tag(g, PART.current)], e.piece, {}))
        const core = new CylinderGeometry(0.014, 0.014, len + 0.03, 10)
        if (!e.vertical) core.rotateZ(Math.PI / 2)
        parts.push(tag(core.translate(x, y, z + 0.035), PART.iron))
        for (const end of [-1, 1]) {
          const cap = new CylinderGeometry(0.036, 0.036, 0.008, 14)
          if (!e.vertical) cap.rotateZ(Math.PI / 2)
          parts.push(tag(cap.translate(e.vertical ? x : x + (end * (len + 0.02)) / 2, e.vertical ? y + (end * (len + 0.02)) / 2 : y, z + 0.035), PART.brass))
        }
        if (e.bypass != null) {
          const bg = new CylinderGeometry(0.007, 0.007, len + 0.06, 6).rotateZ(Math.PI / 2).translate(x, y - 0.065, z + 0.01)
          parts.push(...asPiece([tag(bg, PART.current)], e.bypass, {}))
          // the coil's ends to the loop
          wire(parts, [[x - (len + 0.06) / 2, y], [x - 0.11, y]], z, PIECE.wire)
          wire(parts, [[x - (len + 0.06) / 2, y - 0.065], [x - (len + 0.06) / 2, y]], z, e.bypass)
        }
        carved(parts, String(e.turns), 0.03, x, y + 0.075, z - 0.01, PART.carve)
        break
      }
      case 'meter': {
        gauge(parts, x, y, z + 0.02, e.r, e.channel)
        // its carved marks: the target (a glowing tick), the limit (a red tick)
        for (const m of e.marks) {
          const a = -0.75 * Math.PI + 1.5 * Math.PI * m.f
          const r0 = e.r * 0.62
          const r1 = e.r * 1.0
          parts.push(stroke(x + Math.sin(a) * r0, y + Math.cos(a) * r0, x + Math.sin(a) * r1, y + Math.cos(a) * r1, 0.008, 0.005, m.kind === 'limit' ? PART.coral : PART.engrave).translate(0, 0, z + 0.03))
        }
        if (e.scale) {
          carved(parts, e.scale[0], 0.022, x - e.r * 0.62, y - e.r * 1.35, z + 0.01, PART.carve)
          carved(parts, e.scale[1], 0.022, x + e.r * 0.62, y - e.r * 1.35, z + 0.01, PART.carve)
        }
        if (e.label) carved(parts, e.label, 0.03, x, y + e.r * 1.45, z + 0.01)
        break
      }
      case 'drum': {
        // a numbered drum on a brass axle (8 faces: 1 to 8), it turns about its axle; a pointer on its housing
        const R = 0.07
        const g = []
        g.push(tag(new CylinderGeometry(R, R, 0.1, 8).rotateZ(Math.PI / 2).rotateX(Math.PI / 8).translate(x, y, z + 0.06), PART.brass))
        for (let i = 0; i < e.labels; i++) {
          const a = (i / e.labels) * Math.PI * 2
          for (const s of carveText(String(i + 1), 0.04, 0.007, PART.engrave, 0.006)) g.push(s.rotateX(-a).translate(x, y + Math.sin(a) * (R * 0.93), z + 0.06 + Math.cos(a) * (R * 0.93)))
        }
        parts.push(...asPiece(g, e.control, { pivot: [x, y, z + 0.06], turn: [1, 0, 0] }))
        for (const sx of [-1, 1]) parts.push(box(0.012, 0.18, 0.12, x + sx * 0.06, y, z + 0.04, PART.brass))
        parts.push(tag(new CylinderGeometry(0.009, 0.009, 0.14, 8).rotateZ(Math.PI / 2).translate(x, y, z + 0.06), PART.polished))
        parts.push(tag(new CylinderGeometry(0, 0.012, 0.024, 6).rotateX(-Math.PI / 2).translate(x + 0.085, y, z + 0.13), PART.polished))
        if (e.cap) {
          // a capacitor's drum: two copper plates beside it
          for (const sx of [-1, 1]) parts.push(box(0.006, 0.12, 0.06, x + sx * 0.085, y, z + 0.02, PART.copper))
        }
        pick(e.control, e.control, 0.14, 0.16, 0.16, x, y, z + 0.08)
        break
      }
      case 'diode': {
        // a glass diode: a tube with brass caps and an arrow of light inside (it flips end for end)
        const g = [tag(new CylinderGeometry(0.022, 0.022, 0.14, 12, 1, true).rotateZ(Math.PI / 2).translate(x, y, z + 0.035), PART.lamp)]
        for (const end of [-1, 1]) g.push(tag(new CylinderGeometry(0.025, 0.025, 0.02, 12).rotateZ(Math.PI / 2).translate(x + end * 0.07, y, z + 0.035), PART.brass))
        g.push(stroke(x - 0.04, y, x + 0.03, y, 0.008, 0.006, PART.lit).translate(0, 0, z + 0.035))
        g.push(stroke(x + 0.035, y, x + 0.012, y + 0.016, 0.008, 0.006, PART.lit).translate(0, 0, z + 0.035))
        g.push(stroke(x + 0.035, y, x + 0.012, y - 0.016, 0.008, 0.006, PART.lit).translate(0, 0, z + 0.035))
        g.push(stroke(x + 0.042, y - 0.018, x + 0.042, y + 0.018, 0.006, 0.006, PART.lit).translate(0, 0, z + 0.035))
        parts.push(...asPiece(g, e.control, { pivot: [x, y, z + 0.035], turn: [0, 0, 1] }))
        pick(e.control, e.control, 0.18, 0.08, 0.1, x, y, z + 0.04)
        break
      }
      case 'plug3': {
        // the big lamp's plug on its cord: out (hanging), the collector socket or the base socket (it slides between them)
        for (const [dx, dy] of e.to.slice(1)) parts.push(tag(new TorusGeometry(0.016, 0.006, 5, 12).translate(x + dx, y + dy, z), PART.polished))
        const g = [box(0.03, 0.05, 0.03, x, y, z + 0.03, PART.wood), box(0.008, 0.03, 0.008, x, y - 0.035, z + 0.02, PART.copper)]
        parts.push(...asPiece(g, e.control, { pivot: [x, y, z], turn: [0, 0, 1], slide: [1, 0, 0] }))
        pick(e.control, e.control, 0.12, 0.14, 0.12, x, y, z + 0.04)
        for (const [dx, dy] of e.to.slice(1)) pick(e.control, e.control, 0.1, 0.1, 0.1, x + dx, y + dy, z + 0.03)
        break
      }
      case 'transistor': {
        parts.push(tag(new CylinderGeometry(0.035, 0.035, 0.04, 16).rotateX(Math.PI / 2).translate(x, y, z + 0.02), PART.brass))
        parts.push(tag(new TorusGeometry(0.035, 0.005, 5, 16).translate(x, y, z + 0.04), PART.polished))
        parts.push(stroke(x - 0.012, y - 0.018, x - 0.012, y + 0.018, 0.006, 0.004, PART.engrave).translate(0, 0, z + 0.042))
        parts.push(stroke(x - 0.012, y + 0.004, x + 0.016, y + 0.02, 0.005, 0.004, PART.engrave).translate(0, 0, z + 0.042))
        parts.push(stroke(x - 0.012, y - 0.004, x + 0.016, y - 0.02, 0.005, 0.004, PART.engrave).translate(0, 0, z + 0.042))
        break
      }
      case 'fuse': {
        parts.push(tag(new CylinderGeometry(0.014, 0.014, 0.08, 10, 1, true).rotateZ(Math.PI / 2).translate(x, y, z + 0.025), PART.lamp))
        for (const end of [-1, 1]) parts.push(tag(new CylinderGeometry(0.016, 0.016, 0.014, 10).rotateZ(Math.PI / 2).translate(x + end * 0.046, y, z + 0.025), PART.brass))
        parts.push(...asPiece([tag(new CylinderGeometry(0.003, 0.003, 0.07, 5).rotateZ(Math.PI / 2).translate(x, y, z + 0.025), PART.current)], PIECE.fuse, {}))
        break
      }
      case 'latch': {
        // the iron latch on its brass guides, carved with its pull (and its limit, in red, just above)
        for (const sx of [-1, 1]) parts.push(box(0.016, 0.16, 0.03, x + sx * 0.16, y - 0.02, z + 0.02, PART.brass))
        parts.push(...asPiece([box(0.3, 0.04, 0.03, x, y - 0.06, z + 0.03, PART.iron), box(0.06, 0.02, 0.035, x, y - 0.035, z + 0.03, PART.polished)], PIECE.latch, { pivot: [x, y, z], turn: [0, 0, 1], slide: [0, 1, 0] }))
        carved(parts, e.label, 0.04, x - 0.06, y + 0.07, z)
        carved(parts, e.limit, 0.026, x + 0.08, y + 0.075, z, PART.coral)
        break
      }
      case 'jar': {
        // a glass jar of light (a capacitor: it fills and dumps), copper plates inside, a brass cap
        parts.push(...asPiece([tag(new CylinderGeometry(0.05, 0.055, 0.15, 16).translate(x, y, z + 0.06), PART.lit)], PIECE.jar, {}))
        parts.push(tag(new CylinderGeometry(0.058, 0.058, 0.02, 16).translate(x, y + 0.085, z + 0.06), PART.brass))
        parts.push(tag(new CylinderGeometry(0.06, 0.06, 0.016, 16).translate(x, y - 0.083, z + 0.06), PART.brass))
        for (const sx of [-1, 1]) parts.push(box(0.004, 0.11, 0.05, x + sx * 0.02, y, z + 0.06, PART.copper))
        break
      }
      case 'beat': {
        // the Gate's beat lamp: a small lamp in a brass ring (the Gate's), carved with its beats
        parts.push(tag(new TorusGeometry(0.05, 0.007, 5, 20).translate(x, y, z + 0.01), PART.polished))
        parts.push(...asPiece([tag(new SphereGeometry(0.03, 12, 10).translate(x, y, z + 0.03), PART.lit)], PIECE.beat, {}))
        carved(parts, e.label, 0.026, x, y - 0.085, z)
        break
      }
      case 'picture':
        picture(parts, x, y, face + 0.02, e.lamps)
        break
    }
  }
  for (const w of spec.wires) wire(parts, w.pts, z, PIECE.wire + w.group)
  for (const l of lay.lanterns) lantern(parts, l.lx, l.y - lay.center.y, l.lz)
  void CONTROL_LOOK
  return { geo: finish(parts), picks }
}
void BoxGeometry
void cyl
