import { BufferAttribute, CatmullRomCurve3, ConeGeometry, CylinderGeometry, IcosahedronGeometry, LatheGeometry, OctahedronGeometry, PlaneGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { PART, spin, tag } from './switchboardParts.js'
import { ball, box, cyl, gear, rod, scroll } from './ornate.js'

// (Run 20) THE LIGHT INSTALLATIONS' SHAPES, one merged geometry a kind
// (drawn instanced: Installs.jsx), at size 1, standing on y = 0, facing
// +z. (Run 21) REBUILT in each act's own machine language, from its
// machines' pieces (brass, iron, carved stone, wood, its lamps and its
// crystal glass in the act's lamp color), so they read as part of the
// world's machinery: Act 1 a power station insulator post and a cable
// drum lamp, Act 2 a telegraph pole and a honeycomb lantern, Act 3 a
// clockwork gear lamp and a counting frame lamp, Act 4 an observatory lamp
// on a tripod and an armillary with a crystal heart, Act 5 an organ pipe
// lamp cluster and a steam lantern on a flywheel stand, the Gate a pale
// gold crystal brazier. Their glass is PART.glow (it glows softly in its
// installation's tint, breathing slowly by its seed: never a flicker).
// NO SOLID GEOMETRY FOR LIGHT: each kind's lamps (LAMPS) get a soft
// additive halo, and a beam of light (SHAFTS) is a soft additive volume
// (Installs.jsx). A few turn slowly (the vertex shader: aSpin.w 0 a turn,
// about aSpin.xyz and aAxis). Every kind carries its
// four element dressings (aElem: 0 kelp wrapped round it in Water, 1 rocks
// nesting it in Earth, 2 a jellyfish float with a hanging lamp in Air, 3 an
// ember brazier beside it in Fire; −1 always shown): the shader shows only
// its ring's.
const V3 = (x, y, z) => new Vector3(x, y, z)
const MOVE = { turn: 0, swing: 1, bob: 2, dancer: 3 }
function elem(list, e) {
  for (const g of list) {
    const n = g.attributes.position.count
    g.setAttribute('aElem', new BufferAttribute(new Float32Array(n).fill(e), 1))
  }
  return list
}
const glass = (g) => tag(g, PART.glow)
const tube = (pts, r, part, seg = 24) => tag(new TubeGeometry(new CatmullRomCurve3(pts), seg, r, 6, false), part)
function done(parts, anchor) {
  // the element dressings, round its foot (anchor: { r: its base's radius, top: where a float hangs from })
  const A = anchor
  // water: kelp wrapped round its foot
  const kelp = []
  for (let k = 0; k < 2; k++) {
    const pts = []
    for (let i = 0; i <= 20; i++) {
      const t = i / 20
      const a = t * Math.PI * 3.2 + k * Math.PI
      pts.push(V3(Math.cos(a) * (A.r + 0.05), t * A.kelp, Math.sin(a) * (A.r + 0.05)))
    }
    kelp.push(tube(pts, 0.022, PART.patina, 40))
    kelp.push(tag(new PlaneGeometry(0.08, 0.5).translate(0, 0.25, 0).rotateZ(0.4 - k * 0.8).translate(Math.cos(k * 3) * (A.r + 0.08), A.kelp, Math.sin(k * 3) * (A.r + 0.08)), PART.patina))
  }
  parts.push(...elem(kelp, 0))
  // earth: rocks nesting its foot
  const rocks = []
  for (let k = 0; k < 4; k++) {
    const a = k * 1.7 + 0.4
    rocks.push(tag(new IcosahedronGeometry(0.16 + 0.05 * (k % 2), 0).scale(1.3, 0.75, 1).translate(Math.cos(a) * (A.r + 0.12), 0.06, Math.sin(a) * (A.r + 0.12)), PART.rock))
  }
  parts.push(...elem(rocks, 1))
  // air: a jellyfish float drifting over it, a little lamp hanging under it on a thread
  const fy = A.top + 0.55
  const air = [glass(new SphereGeometry(0.2, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.55).translate(0.35, fy, 0)), tag(new CylinderGeometry(0.003, 0.003, 0.4, 4).translate(0.35, fy - 0.2, 0), PART.brass), glass(new SphereGeometry(0.045, 10, 8).translate(0.35, fy - 0.42, 0))]
  for (let k = 0; k < 4; k++) air.push(tag(new CylinderGeometry(0.004, 0.002, 0.35, 3).translate(0.35 + Math.cos(k * 1.6) * 0.12, fy - 0.17, Math.sin(k * 1.6) * 0.12), PART.pane))
  parts.push(...elem(air, 2))
  // fire: a small iron brazier of embers beside it
  const fire = [tag(new LatheGeometry([[0.02, 0], [0.16, 0.02], [0.2, 0.16], [0.21, 0.2]].map(([r, y]) => new Vector2(r, y)), 12).translate(A.r + 0.42, 0.18, 0.1), PART.iron), tag(new CylinderGeometry(0.17, 0.17, 0.03, 12).translate(A.r + 0.42, 0.37, 0.1), PART.lit)]
  for (let k = 0; k < 3; k++) fire.push(tag(new CylinderGeometry(0.012, 0.016, 0.2, 5).translate(A.r + 0.42 + Math.cos(k * 2.1) * 0.13, 0.1, 0.1 + Math.sin(k * 2.1) * 0.13), PART.iron))
  parts.push(...elem(fire, 3))
  for (const g of parts) if (!g.attributes.aElem) elem([g], -1)
  const geo = mergeGeometries(parts)
  for (const p of parts) p.dispose()
  return geo
}
const lantern = (parts, x, y, z, r = 0.09, h = 0.22) => {
  parts.push(tag(new CylinderGeometry(r * 1.15, r * 0.8, 0.04, 8).translate(x, y + h / 2 + 0.02, z), PART.brass))
  parts.push(tag(new ConeGeometry(r * 0.9, 0.08, 8).translate(x, y + h / 2 + 0.08, z), PART.brass))
  parts.push(ball(0.02, x, y + h / 2 + 0.14, z, PART.polished, 6))
  parts.push(glass(new CylinderGeometry(r, r * 0.85, h, 8).translate(x, y, z)))
  for (let k = 0; k < 4; k++) parts.push(tag(new CylinderGeometry(0.006, 0.006, h, 4).translate(x + Math.cos(k * 1.571 + 0.78) * r, y, z + Math.sin(k * 1.571 + 0.78) * r), PART.brass))
  parts.push(tag(new CylinderGeometry(r * 0.85, r * 1.1, 0.03, 8).translate(x, y - h / 2 - 0.015, z), PART.brass))
}

// a ribbed glass insulator (a stack of bells), its foot at (x, y, z)
function insulator(p, x, y, z, r = 0.05) {
  p.push(glass(new LatheGeometry([[0.01, 0], [r, 0.012], [r * 0.82, 0.03], [r * 1.05, 0.045], [r * 0.7, 0.07], [r * 0.85, 0.08], [0.012, 0.1]].map(([a, b]) => new Vector2(a, b)), 10).translate(x, y, z)))
  p.push(tag(new CylinderGeometry(0.008, 0.008, 0.05, 5).translate(x, y - 0.02, z), PART.iron))
}
// a hexagonal glass cell
const hexCell = (r, h, x, y, z) => glass(new CylinderGeometry(r, r, h, 6).rotateX(Math.PI / 2).translate(x, y, z))
const stoneFoot = (p, w, h) => {
  p.push(box(w, h, w, 0, h / 2, 0, PART.stone))
  p.push(box(w * 0.78, 0.04, w * 0.78, 0, h + 0.02, 0, PART.stone))
}

const BUILD = {
  // ── ACT 1: a sunken power station ────────────────────────────────────
  insulatorPost() {
    // a carved stone foot, a riveted iron post, a crossarm with three ribbed glass insulators glowing
    const p = []
    stoneFoot(p, 0.38, 0.22)
    p.push(cyl(0.05, 0.065, 2.1, 0, 1.31, 0, PART.iron, 10))
    p.push(tag(new TorusGeometry(0.075, 0.014, 5, 12).rotateX(Math.PI / 2).translate(0, 0.32, 0), PART.brass))
    p.push(box(1.0, 0.06, 0.07, 0, 2.2, 0, PART.iron))
    for (const sx of [-1, 1]) p.push(tag(new CylinderGeometry(0.012, 0.012, 0.52, 5).rotateZ(sx * 0.95).translate(sx * 0.2, 2.02, 0), PART.iron))
    for (const x of [-0.42, 0, 0.42]) insulator(p, x, 2.26, 0, 0.055)
    scroll(p, 0.1, 2.06, 0.04, 0.08, { tube: 0.01, part: PART.brass, rot: Math.PI })
    scroll(p, -0.1, 2.06, 0.04, 0.08, { tube: 0.01, part: PART.brass, rot: Math.PI, flip: -1 })
    return done(p, { r: 0.2, kelp: 0.9, top: 2.4 })
  },
  cableDrum() {
    // a wooden cable drum on its side in an iron cradle, its coils of cable, a glowing glass core in its hub
    const p = []
    p.push(box(1.0, 0.12, 0.55, 0, 0.06, 0, PART.stone))
    for (const sx of [-1, 1]) {
      p.push(tag(new CylinderGeometry(0.42, 0.42, 0.05, 20).rotateZ(Math.PI / 2).translate(sx * 0.32, 0.58, 0), PART.wood))
      p.push(tag(new TorusGeometry(0.42, 0.018, 5, 22).rotateY(Math.PI / 2).translate(sx * 0.35, 0.58, 0), PART.iron))
      p.push(box(0.05, 0.5, 0.06, sx * 0.4, 0.37, -0.18, PART.iron))
      p.push(box(0.05, 0.5, 0.06, sx * 0.4, 0.37, 0.18, PART.iron))
    }
    for (let k = 0; k < 4; k++) p.push(tag(new TorusGeometry(0.3, 0.035, 5, 18).rotateY(Math.PI / 2).translate(-0.21 + k * 0.14, 0.58, 0), PART.rust))
    p.push(glass(new CylinderGeometry(0.12, 0.12, 0.72, 12).rotateZ(Math.PI / 2).translate(0, 0.58, 0)))
    for (const sx of [-1, 1]) p.push(tag(new CylinderGeometry(0.15, 0.15, 0.03, 12).rotateZ(Math.PI / 2).translate(sx * 0.37, 0.58, 0), PART.brass))
    p.push(tube([V3(0.2, 0.3, 0.28), V3(0.35, 0.08, 0.55), V3(0.6, 0.02, 0.75)], 0.03, PART.rust, 10))
    return done(p, { r: 0.5, kelp: 0.5, top: 1.0 })
  },
  // ── ACT 2: a hive and telegraph works ─────────────────────────────────
  telegraphPole() {
    // a weathered wooden pole, two crossarms, four glowing glass insulators, a short sagging wire
    const p = []
    p.push(cyl(0.07, 0.085, 2.3, 0, 1.15, 0, PART.wood, 9))
    for (const [y, w] of [[2.05, 0.9], [1.75, 0.7]]) p.push(box(w, 0.07, 0.08, 0, y, 0, PART.wood))
    p.push(tag(new TorusGeometry(0.09, 0.012, 5, 12).rotateX(Math.PI / 2).translate(0, 0.25, 0), PART.brass))
    for (const [x, y] of [[-0.38, 2.09], [0.38, 2.09], [-0.28, 1.79], [0.28, 1.79]]) insulator(p, x, y, 0, 0.045)
    p.push(tube([V3(0.38, 2.15, 0), V3(0.55, 1.9, 0.25), V3(0.7, 1.55, 0.55)], 0.006, PART.copper, 10))
    p.push(cyl(0.02, 0.02, 0.4, 0.06, 2.3, 0, PART.brass, 6))
    return done(p, { r: 0.12, kelp: 1.0, top: 2.3 })
  },
  honeycombLantern() {
    // a hexagonal brass lantern of glowing honeycomb cells on a fluted stand
    const p = []
    stoneFoot(p, 0.34, 0.18)
    p.push(cyl(0.04, 0.05, 1.0, 0, 0.7, 0, PART.brass, 8))
    const y = 1.42
    p.push(tag(new CylinderGeometry(0.3, 0.3, 0.05, 6).translate(0, y - 0.23, 0), PART.brass))
    p.push(tag(new CylinderGeometry(0.3, 0.3, 0.05, 6).translate(0, y + 0.23, 0), PART.brass))
    p.push(tag(new ConeGeometry(0.22, 0.16, 6).translate(0, y + 0.33, 0), PART.brass))
    p.push(ball(0.03, 0, y + 0.44, 0, PART.polished, 6))
    for (const [cx, cy] of [[0, 0], [0.105, 0.06], [-0.105, 0.06], [0.105, -0.06], [-0.105, -0.06], [0, 0.12], [0, -0.12]]) p.push(hexCell(0.058, 0.08, cx, y + cy, 0.19), hexCell(0.058, 0.08, cx, y + cy, -0.19))
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2
      p.push(tag(new CylinderGeometry(0.012, 0.012, 0.46, 4).translate(Math.cos(a) * 0.28, y, Math.sin(a) * 0.28), PART.brass))
    }
    p.push(glass(new CylinderGeometry(0.18, 0.18, 0.36, 6).translate(0, y, 0)))
    return done(p, { r: 0.18, kelp: 0.6, top: 1.9 })
  },
  // ── ACT 3: a clockwork counting house ─────────────────────────────────
  gearLamp() {
    // a big brass gear turning slowly on its axle over a carved plinth, a glass globe at its hub
    const p = []
    stoneFoot(p, 0.5, 0.3)
    for (const sx of [-1, 1]) p.push(box(0.06, 0.9, 0.08, sx * 0.12, 0.75, 0, PART.iron))
    const y = 1.15
    const g = []
    gear(g, 0, y, 0, 0.42, 18, 0.05, -1, PART.brass, 'z')
    for (let k = 0; k < 6; k++) g.push(tag(new CylinderGeometry(0.014, 0.014, 0.36, 4).rotateZ((k / 6) * Math.PI).translate(0, y, 0), PART.brass))
    for (const q of g) spin(q, MOVE.turn, 0, y, 0, 0, 0, 1)
    p.push(...g)
    p.push(glass(new SphereGeometry(0.11, 12, 8).translate(0, y, 0)))
    p.push(tag(new TorusGeometry(0.11, 0.014, 5, 14).translate(0, y, 0.0), PART.polished))
    gear(p, 0.38, 0.62, 0.03, 0.14, 9, 0.04, -1, PART.patina, 'z')
    return done(p, { r: 0.3, kelp: 0.6, top: 1.6 })
  },
  abacusLamp() {
    // a brass counting frame: three rods of glowing glass beads on carved feet
    const p = []
    for (const sx of [-1, 1]) {
      p.push(box(0.12, 0.12, 0.3, sx * 0.48, 0.06, 0, PART.stone))
      p.push(cyl(0.025, 0.03, 1.05, sx * 0.48, 0.62, 0, PART.brass, 8))
      p.push(ball(0.04, sx * 0.48, 1.17, 0, PART.polished, 8))
    }
    p.push(box(1.02, 0.05, 0.06, 0, 1.13, 0, PART.brass))
    p.push(box(1.02, 0.05, 0.06, 0, 0.32, 0, PART.brass))
    for (const [y, n] of [[0.95, 4], [0.75, 2], [0.55, 3]]) {
      p.push(tag(new CylinderGeometry(0.008, 0.008, 0.96, 5).rotateZ(Math.PI / 2).translate(0, y, 0), PART.polished))
      for (let k = 0; k < n; k++) p.push(glass(new SphereGeometry(0.05, 10, 6).scale(1.2, 0.85, 1.2).translate(-0.36 + k * 0.12, y, 0)))
      for (let k = n; k < 6; k++) p.push(tag(new SphereGeometry(0.05, 8, 5).scale(1.2, 0.85, 1.2).translate(0.38 - (5 - k) * 0.12, y, 0), PART.wood))
    }
    return done(p, { r: 0.45, kelp: 0.5, top: 1.3 })
  },
  // ── ACT 4: a glass and optics observatory ─────────────────────────────
  tripodLamp() {
    // a brass observatory lamp on a tripod: a lens tube tilted up, its lens glowing, a soft beam from it (SHAFTS)
    const p = []
    const top = V3(0, 1.05, 0)
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.3
      p.push(rod(V3(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5), top, 0.018, PART.wood, 6))
      p.push(ball(0.03, Math.cos(a) * 0.5, 0.02, Math.sin(a) * 0.5, PART.brass, 6))
    }
    p.push(ball(0.06, 0, 1.06, 0, PART.brass, 8))
    const tilt = 0.55
    const dir = V3(0, Math.sin(tilt), Math.cos(tilt))
    const a = V3(0, 1.1, 0).addScaledVector(dir, -0.35)
    const b = V3(0, 1.1, 0).addScaledVector(dir, 0.45)
    p.push(rod(a, b, 0.07, PART.brass, 14, 0.09))
    for (const t of [0.2, 0.55]) {
      const q = a.clone().lerp(b, t)
      p.push(tag(new TorusGeometry(0.085, 0.012, 5, 14).lookAt(dir).translate(q.x, q.y, q.z), PART.polished))
    }
    p.push(glass(new CylinderGeometry(0.085, 0.085, 0.02, 16).rotateX(Math.PI / 2 - tilt).translate(b.x, b.y, b.z)))
    return done(p, { r: 0.35, kelp: 0.6, top: 1.5 })
  },
  armillary() {
    // an armillary sphere of brass rings turning slowly round a glowing crystal heart, on a carved pedestal
    const p = []
    stoneFoot(p, 0.42, 0.25)
    p.push(cyl(0.05, 0.07, 0.7, 0, 0.62, 0, PART.brass, 10))
    const y = 1.32
    p.push(tag(new TorusGeometry(0.4, 0.016, 5, 28).rotateX(Math.PI / 2).translate(0, y, 0), PART.brass))
    p.push(tag(new CylinderGeometry(0.012, 0.012, 0.9, 5).rotateZ(0.41).translate(0, y, 0), PART.polished))
    const rings = []
    for (const [rx, rz] of [[0, 0], [Math.PI / 2, 0.4], [0.9, -0.5]]) rings.push(tag(new TorusGeometry(0.34, 0.012, 5, 26).rotateX(rx).rotateZ(rz).translate(0, y, 0), PART.brass))
    for (const g of rings) spin(g, MOVE.turn, 0, y, 0, Math.sin(0.41), Math.cos(0.41), 0)
    p.push(...rings)
    p.push(glass(new OctahedronGeometry(0.13, 0).scale(0.8, 1.3, 0.8).translate(0, y, 0)))
    p.push(tag(new TorusGeometry(0.42, 0.018, 5, 28).rotateX(Math.PI / 2).translate(0, 0.98, 0), PART.brass))
    return done(p, { r: 0.3, kelp: 0.7, top: 1.75 })
  },
  // ── ACT 5: an organ and engine hall ───────────────────────────────────
  organPipes() {
    // a cluster of brass organ pipes on a wooden wind chest, each pipe's mouth a glowing glass band
    const p = []
    p.push(box(0.8, 0.32, 0.42, 0, 0.16, 0, PART.wood))
    p.push(box(0.84, 0.05, 0.46, 0, 0.345, 0, PART.brass))
    for (const [x, h, r] of [[-0.3, 0.9, 0.05], [-0.15, 1.3, 0.06], [0, 1.65, 0.07], [0.15, 1.25, 0.06], [0.3, 0.85, 0.05]]) {
      p.push(cyl(r, r, h, x, 0.37 + h / 2, 0, PART.brass, 12))
      p.push(tag(new ConeGeometry(r, 0.12, 12).rotateX(Math.PI).translate(x, 0.37 - 0.0 + 0.06, 0), PART.brass))
      p.push(glass(new CylinderGeometry(r * 1.02, r * 1.02, 0.07, 12).translate(x, 0.37 + h * 0.22, 0)))
      p.push(tag(new TorusGeometry(r * 1.05, 0.008, 4, 12).rotateX(Math.PI / 2).translate(x, 0.37 + h, 0), PART.polished))
    }
    return done(p, { r: 0.4, kelp: 0.5, top: 2.1 })
  },
  steamLantern() {
    // a steam lantern held up on a small iron flywheel stand, the flywheel turning slowly
    const p = []
    p.push(box(0.6, 0.12, 0.4, 0, 0.06, 0, PART.stone))
    for (const sx of [-1, 1]) p.push(box(0.05, 0.6, 0.06, sx * 0.2, 0.42, 0, PART.iron))
    const fy = 0.55
    const fw = []
    fw.push(tag(new TorusGeometry(0.24, 0.03, 6, 22).rotateY(Math.PI / 2).translate(0, fy, 0), PART.iron))
    for (let k = 0; k < 6; k++) fw.push(tag(new CylinderGeometry(0.012, 0.012, 0.46, 4).rotateX((k / 6) * Math.PI).translate(0, fy, 0), PART.iron))
    for (const q of fw) spin(q, MOVE.turn, 0, fy, 0, 1, 0, 0)
    p.push(...fw)
    p.push(tag(new CylinderGeometry(0.03, 0.03, 0.46, 8).rotateZ(Math.PI / 2).translate(0, fy, 0), PART.brass))
    p.push(cyl(0.03, 0.035, 1.1, 0.24, 0.65, 0, PART.brass, 8))
    p.push(tube([V3(0.24, 1.2, 0), V3(0.24, 1.42, 0), V3(0.1, 1.5, 0)], 0.016, PART.brass, 10))
    lantern(p, 0.04, 1.36, 0, 0.09, 0.22)
    p.push(tube([V3(-0.2, 0.3, 0.12), V3(-0.3, 0.6, 0.2), V3(-0.25, 0.9, 0.15)], 0.02, PART.patina, 10))
    return done(p, { r: 0.3, kelp: 0.6, top: 1.6 })
  },
  // ── THE GATE ──────────────────────────────────────────────────────────
  crystalBrazier() {
    // a carved stone brazier on a fluted pedestal, pale gold crystals rising from it
    const p = []
    stoneFoot(p, 0.5, 0.2)
    p.push(cyl(0.12, 0.16, 0.7, 0, 0.6, 0, PART.stone, 12))
    p.push(tag(new LatheGeometry([[0.08, 0], [0.32, 0.06], [0.42, 0.22], [0.45, 0.28], [0.4, 0.3]].map(([a, b]) => new Vector2(a, b)), 16).translate(0, 0.95, 0), PART.stone))
    p.push(tag(new TorusGeometry(0.44, 0.02, 5, 22).rotateX(Math.PI / 2).translate(0, 1.23, 0), PART.brass))
    for (const [x, z, h, t] of [[0, 0, 0.55, 0], [0.16, 0.05, 0.38, 0.3], [-0.14, 0.1, 0.32, -0.35], [0.04, -0.17, 0.42, 0.2], [-0.1, -0.12, 0.28, -0.2]]) p.push(glass(new OctahedronGeometry(0.1, 0).scale(0.7, h / 0.2, 0.7).rotateZ(t).translate(x, 1.12 + h * 0.4, z)))
    return done(p, { r: 0.35, kelp: 0.6, top: 1.9 })
  },
}
export const installGeometry = (kind) => BUILD[kind]()
export const MOVES = MOVE
export const KIND_NAMES = Object.keys(BUILD)
export { LAMPS, SHAFTS } from './installLamps.js'
