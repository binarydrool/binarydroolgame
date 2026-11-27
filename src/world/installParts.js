import { BufferAttribute, CatmullRomCurve3, ConeGeometry, CylinderGeometry, IcosahedronGeometry, LatheGeometry, OctahedronGeometry, PlaneGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { PART, spin, tag } from './switchboardParts.js'
import { ball, box, cyl, scroll } from './ornate.js'

// (Run 20) THE LIGHT INSTALLATIONS' SHAPES, one merged geometry a kind
// (drawn instanced: Installs.jsx), at size 1, standing on y = 0, facing
// +z. Their glass is PART.glow (lit by the shader in its installation's
// tint, flickering or breathing by its seed). A few have slow moving parts
// (the vertex shader: aSpin.w 0 a turn, 1 a swing, 2 a bob, 3 the
// dancer's quicker turn, about aSpin.xyz and aAxis). Every kind carries its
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

const BUILD = {
  streetLamp() {
    const p = [box(0.32, 0.18, 0.32, 0, 0.09, 0, PART.stone), cyl(0.1, 0.13, 0.12, 0, 0.24, 0, PART.iron, 10), cyl(0.04, 0.055, 2.1, 0, 1.33, 0, PART.iron, 10)]
    p.push(tag(new TorusGeometry(0.06, 0.012, 5, 12).rotateX(Math.PI / 2).translate(0, 0.42, 0), PART.polished))
    scroll(p, 0.08, 2.2, 0, 0.09, { tube: 0.012, part: PART.iron, rot: Math.PI })
    scroll(p, -0.08, 2.2, 0, 0.09, { tube: 0.012, part: PART.iron, rot: Math.PI, flip: -1 })
    lantern(p, 0, 2.38, 0, 0.11, 0.26)
    return done(p, { r: 0.18, kelp: 0.9, top: 2.5 })
  },
  globeTree() {
    const p = [tag(new CylinderGeometry(0.05, 0.12, 1.2, 9).translate(0, 0.6, 0), PART.brass)]
    for (let k = 0; k < 3; k++) p.push(tube([V3(0, 0.1, 0), V3(Math.cos(k * 2.1) * 0.2, 0.03, Math.sin(k * 2.1) * 0.2), V3(Math.cos(k * 2.1) * 0.36, -0.05, Math.sin(k * 2.1) * 0.36)], 0.03, PART.brass, 10))
    const tips = [[0.42, 1.55, 0.05], [-0.38, 1.4, 0.18], [0.1, 1.75, -0.3], [-0.12, 1.3, -0.42], [0.3, 1.25, 0.38]]
    for (const [x, y, z] of tips) {
      p.push(tube([V3(0, 1.05, 0), V3(x * 0.5, y - 0.15, z * 0.5), V3(x, y - 0.08, z)], 0.018, PART.brass, 12))
      p.push(glass(new SphereGeometry(0.1, 12, 9).translate(x, y + 0.02, z)))
      p.push(tag(new CylinderGeometry(0.035, 0.03, 0.05, 8).translate(x, y - 0.08, z), PART.polished))
    }
    return done(p, { r: 0.15, kelp: 0.8, top: 1.8 })
  },
  chandelier() {
    // tipped into the sand: its brass rings, crystal drops and candle cups
    const p = []
    const tilt = 0.55
    for (const [r, y] of [[0.55, 0.25], [0.35, 0.5]]) p.push(tag(new TorusGeometry(r, 0.025, 6, 28).rotateX(Math.PI / 2 + tilt).translate(0, y, 0), PART.brass))
    p.push(tag(new CylinderGeometry(0.03, 0.05, 0.9, 8).rotateX(tilt).translate(0, 0.45, -0.1), PART.polished))
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2
      const r = k % 2 ? 0.35 : 0.55
      const y = (k % 2 ? 0.5 : 0.25) + Math.sin(a) * r * Math.sin(tilt)
      const z = Math.cos(tilt) * Math.sin(a) * -r * 0
      const x = Math.cos(a) * r
      const zz = Math.sin(a) * r * Math.cos(tilt)
      p.push(glass(new OctahedronGeometry(0.05, 0).scale(1, 1.8, 1).translate(x, y - 0.08, zz + z)))
      p.push(tag(new CylinderGeometry(0.025, 0.02, 0.04, 6).translate(x, y + 0.02, zz), PART.brass))
      p.push(glass(new CylinderGeometry(0.012, 0.012, 0.07, 5).translate(x, y + 0.075, zz)))
    }
    return done(p, { r: 0.55, kelp: 0.4, top: 0.8 })
  },
  birdcage() {
    // a bent brass pole, a hook, and the cage swinging from it (an orb of light inside)
    const p = [box(0.3, 0.12, 0.3, 0, 0.06, 0, PART.stone), cyl(0.03, 0.045, 1.9, 0, 1.07, 0, PART.brass, 9)]
    p.push(tube([V3(0, 1.95, 0), V3(0.2, 2.1, 0), V3(0.42, 2.05, 0), V3(0.45, 1.95, 0)], 0.018, PART.brass, 12))
    const cage = []
    const cx = 0.45
    const top = 1.86
    const hk = [cx, 1.95, 0]
    cage.push(tag(new TorusGeometry(0.17, 0.008, 4, 18).rotateX(Math.PI / 2).translate(cx, top - 0.5, 0), PART.brass))
    cage.push(tag(new CylinderGeometry(0.17, 0.17, 0.02, 16).translate(cx, top - 0.52, 0), PART.brass))
    cage.push(tag(new SphereGeometry(0.17, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.6, 1).translate(cx, top - 0.12, 0), PART.brass))
    for (let k = 0; k < 10; k++) cage.push(tag(new CylinderGeometry(0.005, 0.005, 0.38, 4).translate(cx + Math.cos(k * 0.628) * 0.165, top - 0.31, Math.sin(k * 0.628) * 0.165), PART.polished))
    cage.push(glass(new SphereGeometry(0.075, 12, 9).translate(cx, top - 0.3, 0)))
    cage.push(tag(new TorusGeometry(0.025, 0.006, 4, 10).translate(cx, top - 0.03, 0), PART.brass))
    for (const g of cage) spin(g, MOVE.swing, hk[0], hk[1], hk[2], 1, 0, 0)
    p.push(...cage)
    return done(p, { r: 0.18, kelp: 0.9, top: 2.1 })
  },
  diveHelmet() {
    // copper, half sunk: three round portholes glowing from inside, bolts round its collar
    const p = [tag(new SphereGeometry(0.34, 18, 14).scale(1, 1.05, 1).translate(0, 0.3, 0), PART.copper), tag(new CylinderGeometry(0.3, 0.36, 0.14, 18).translate(0, 0.02, 0), PART.brass)]
    for (const [a, y, r] of [[0, 0.33, 0.12], [1.35, 0.3, 0.08], [-1.35, 0.3, 0.08]]) {
      const x = Math.sin(a) * 0.335
      const z = Math.cos(a) * 0.335
      p.push(tag(new TorusGeometry(r, 0.02, 6, 16).rotateY(a).translate(x, y, z), PART.brass))
      p.push(glass(new CylinderGeometry(r, r, 0.02, 14).rotateX(Math.PI / 2).rotateY(a).translate(x * 0.98, y, z * 0.98)))
    }
    for (let k = 0; k < 10; k++) p.push(ball(0.018, Math.cos(k * 0.628) * 0.34, 0.08, Math.sin(k * 0.628) * 0.34, PART.polished, 6))
    p.push(tag(new CylinderGeometry(0.06, 0.06, 0.1, 10).translate(0, 0.66, 0), PART.brass))
    return done(p, { r: 0.36, kelp: 0.5, top: 0.75 })
  },
  shipLantern() {
    // a broken mast leaning, its cross spar, a torn sail, the ship's lantern hanging from the spar
    const p = [tag(new CylinderGeometry(0.06, 0.09, 2.4, 9).translate(0, 1.2, 0), PART.wood), tag(new ConeGeometry(0.06, 0.25, 6).translate(0, 2.5, 0), PART.wood)]
    p.push(tag(new CylinderGeometry(0.035, 0.035, 1.3, 7).rotateZ(Math.PI / 2 + 0.12).translate(0.1, 2.1, 0.05), PART.wood))
    // the torn sail: two faces (front and back), its foot ragged
    const sail = new PlaneGeometry(0.9, 0.9, 6, 4)
    const sp = sail.attributes.position
    for (let i = 0; i < sp.count; i++) {
      const y = sp.getY(i)
      const x = sp.getX(i)
      if (y < -0.3) sp.setY(i, y + 0.18 * Math.abs(Math.sin(x * 11)))
      sp.setZ(i, 0.06 * Math.sin(y * 3 + x * 2))
    }
    sail.computeVertexNormals()
    const back = sail.clone().rotateY(Math.PI)
    p.push(tag(sail.translate(0.25, 1.62, 0.08), PART.paper), tag(back.translate(0.25, 1.62, 0.08), PART.paper))
    p.push(tag(new CylinderGeometry(0.004, 0.004, 0.18, 4).translate(0.62, 1.98, 0.05), PART.iron))
    lantern(p, 0.62, 1.8, 0.05, 0.08, 0.2)
    return done(p, { r: 0.1, kelp: 1.0, top: 2.5 })
  },
  mushrooms() {
    const p = []
    for (const [x, z, h, r] of [[0, 0, 0.42, 0.2], [0.32, 0.12, 0.26, 0.13], [-0.28, 0.2, 0.32, 0.15], [0.12, -0.32, 0.2, 0.1], [-0.18, -0.24, 0.16, 0.08]]) {
      p.push(tag(new CylinderGeometry(r * 0.25, r * 0.35, h, 8).translate(x, h / 2, z), PART.brass))
      p.push(glass(new SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.62, 1).translate(x, h, z)))
      p.push(tag(new TorusGeometry(r * 0.98, 0.008, 4, 16).rotateX(Math.PI / 2).translate(x, h, z), PART.polished))
    }
    return done(p, { r: 0.42, kelp: 0.35, top: 0.5 })
  },
  lighthouse() {
    // a stone stump, a brass gallery ring, the lens (rings of glass) turning slowly, its brass cap
    const p = [tag(new CylinderGeometry(0.42, 0.55, 0.85, 12).translate(0, 0.42, 0), PART.stone), tag(new TorusGeometry(0.44, 0.03, 6, 22).rotateX(Math.PI / 2).translate(0, 0.86, 0), PART.brass)]
    const lens = []
    for (let k = 0; k < 5; k++) lens.push(glass(new TorusGeometry(0.2 - Math.abs(k - 2) * 0.03, 0.035, 6, 16).rotateX(Math.PI / 2).translate(0, 0.98 + k * 0.07, 0)))
    for (let k = 0; k < 4; k++) lens.push(tag(new CylinderGeometry(0.008, 0.008, 0.36, 4).translate(Math.cos(k * 1.571) * 0.22, 1.12, Math.sin(k * 1.571) * 0.22), PART.brass))
    lens.push(glass(new SphereGeometry(0.1, 10, 8).translate(0, 1.12, 0)))
    for (const g of lens) spin(g, MOVE.turn, 0, 0, 0, 0, 1, 0)
    p.push(...lens)
    p.push(tag(new ConeGeometry(0.24, 0.16, 12).translate(0, 1.38, 0), PART.brass), ball(0.04, 0, 1.48, 0, PART.polished, 8))
    return done(p, { r: 0.55, kelp: 0.7, top: 1.5 })
  },
  buoys() {
    // a ring of little lamp buoys on chains to an iron anchor ring, each bobbing on its own beat
    const p = [tag(new TorusGeometry(0.2, 0.04, 6, 16).rotateX(Math.PI / 2).translate(0, 0.03, 0), PART.iron)]
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2
      const x = Math.cos(a) * 0.75
      const z = Math.sin(a) * 0.75
      const b = [tag(new SphereGeometry(0.13, 12, 8).scale(1, 0.8, 1).translate(x, 0.55, z), k % 2 ? PART.velvet : PART.paper), tag(new CylinderGeometry(0.03, 0.05, 0.14, 8).translate(x, 0.7, z), PART.brass), glass(new SphereGeometry(0.05, 10, 8).translate(x, 0.8, z))]
      for (const g of b) spin(g, MOVE.bob, x, 0.55, z, 0, 1, 0)
      p.push(...b)
      p.push(tag(new CylinderGeometry(0.006, 0.006, Math.hypot(0.55, 0.75), 4).translate(0, Math.hypot(0.55, 0.75) / 2, 0).rotateZ(-Math.atan2(0.75, 0.45)).rotateY(-a).translate(Math.cos(a) * 0.2, 0.03, Math.sin(a) * 0.2), PART.iron))
    }
    return done(p, { r: 0.25, kelp: 0.3, top: 0.9 })
  },
  jesterLantern() {
    // a crooked wooden pole, a harlequin pennant, jester's bells on its arm, a lantern hanging at its end
    const p = [tube([V3(0, 0, 0), V3(0.05, 0.6, 0.02), V3(-0.04, 1.2, 0), V3(0.06, 1.8, -0.03), V3(0.02, 2.15, 0)], 0.04, PART.wood, 20)]
    p.push(tube([V3(0.02, 2.1, 0), V3(0.25, 2.25, 0), V3(0.5, 2.2, 0)], 0.02, PART.wood, 10))
    for (let k = 0; k < 3; k++) p.push(ball(0.03, 0.15 + k * 0.13, 2.18 + (k % 2) * 0.03, 0.03, PART.polished, 8))
    const flag = new PlaneGeometry(0.3, 0.2, 2, 2).translate(0.15, 0, 0)
    const back = flag.clone().rotateY(Math.PI).translate(0.3, 0, 0)
    p.push(tag(flag.translate(0.05, 1.95, 0.01), PART.velvet), tag(back.translate(0.05, 1.95, 0.01), PART.velvetBlack))
    p.push(tag(new CylinderGeometry(0.004, 0.004, 0.16, 4).translate(0.5, 2.12, 0), PART.iron))
    lantern(p, 0.5, 1.92, 0, 0.075, 0.18)
    return done(p, { r: 0.08, kelp: 0.9, top: 2.25 })
  },
  musicBox() {
    // a wooden box with brass corners, its lid open, a glowing floor and a tiny dancer turning on it
    const p = [box(0.5, 0.26, 0.36, 0, 0.13, 0, PART.wood)]
    for (const [x, z] of [[-0.25, -0.18], [0.25, -0.18], [-0.25, 0.18], [0.25, 0.18]]) p.push(box(0.04, 0.27, 0.04, x, 0.135, z, PART.brass))
    p.push(tag(new PlaneGeometry(0.5, 0.36).rotateX(-0.5).translate(0, 0.42, -0.25), PART.wood), tag(new PlaneGeometry(0.5, 0.36).rotateX(-0.5).rotateY(Math.PI).translate(0, 0.42, -0.255), PART.wood))
    p.push(glass(new CylinderGeometry(0.15, 0.15, 0.02, 16).translate(0, 0.27, 0.02)))
    const d = [tag(new SphereGeometry(0.022, 8, 6).translate(0, 0.43, 0.02), PART.porcelain), tag(new ConeGeometry(0.06, 0.06, 10).translate(0, 0.35, 0.02), PART.velvet), tag(new CylinderGeometry(0.008, 0.008, 0.08, 4).translate(0, 0.3, 0.02), PART.porcelain), tag(new CylinderGeometry(0.004, 0.004, 0.09, 4).rotateZ(1.1).translate(0.03, 0.4, 0.02), PART.porcelain)]
    for (const g of d) spin(g, MOVE.dancer, 0, 0, 0.02, 0, 1, 0)
    p.push(...d)
    p.push(tag(new CylinderGeometry(0.012, 0.012, 0.06, 6).rotateZ(Math.PI / 2).translate(0.28, 0.12, 0), PART.brass), tag(new TorusGeometry(0.03, 0.008, 4, 10).translate(0.33, 0.12, 0), PART.brass))
    return done(p, { r: 0.3, kelp: 0.25, top: 0.55 })
  },
  telescope() {
    // a tipped over brass telescope on its broken tripod, light spilling from its lens
    const p = []
    const tilt = 0.18
    for (const [r0, r1, len, z] of [[0.07, 0.08, 0.45, 0.0], [0.09, 0.1, 0.4, 0.42], [0.11, 0.12, 0.3, 0.76]]) p.push(tag(new CylinderGeometry(r0, r1, len, 14).rotateX(Math.PI / 2 - tilt).translate(0, 0.14 + z * Math.sin(tilt), z), PART.brass))
    for (const z of [0.22, 0.62]) p.push(tag(new TorusGeometry(0.105, 0.012, 5, 16).rotateX(-tilt).translate(0, 0.14 + z * Math.sin(tilt), z), PART.polished))
    p.push(glass(new CylinderGeometry(0.11, 0.11, 0.02, 16).rotateX(Math.PI / 2 - tilt).translate(0, 0.14 + 0.92 * Math.sin(tilt), 0.92)))
    p.push(glass(new ConeGeometry(0.4, 0.9, 14, 1, true).rotateX(-Math.PI / 2 - tilt).translate(0, 0.14 + 1.35 * Math.sin(tilt) - 0.02, 1.37)))
    for (const [a, l] of [[0.5, 0.7], [2.6, 0.45], [4.4, 0.6]]) p.push(tag(new CylinderGeometry(0.015, 0.015, l, 5).rotateZ(Math.PI / 2 - 0.3).rotateY(a).translate(Math.cos(a) * 0.25, 0.08, -0.1 + Math.sin(a) * 0.25), PART.wood))
    return done(p, { r: 0.2, kelp: 0.3, top: 0.4 })
  },
}
export const installGeometry = (kind) => BUILD[kind]()
export const MOVES = MOVE
