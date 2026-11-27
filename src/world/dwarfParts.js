import { BufferAttribute, ConeGeometry, CylinderGeometry, LatheGeometry, SphereGeometry, TorusGeometry, Uint16BufferAttribute, Vector2 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import config from '../game.config.js'
import { PART, tag } from './switchboardParts.js'
import { stroke } from './act2Parts.js'
import { JB } from './critters.js'
import { DWARF_BONES } from './dwarves.js'

// (Run 20) A LITTLE DWARF JESTER's shape: ONE SkinnedMesh on the big
// jester's bones (dwarves.js DWARF_BONES: his proportions), each piece
// riding one bone. His motley is his material's two velvets (uVelvetA, B:
// config.dwarves.styles), his cap one of four (three points, two points, a
// floppy single point, a crown of bells), and his prop one of eight (a
// little drum and sticks, a lute, a hand bell, a lantern (its glass lit by
// his material's lamp light), a big brass key ring, three juggling balls,
// nothing (he naps), a tiny book). Facing +z, standing on y = 0.

function onBone(list, bone) {
  for (const g of list) {
    const n = g.attributes.position.count
    const idx = new Uint16Array(n * 4)
    const w = new Float32Array(n * 4)
    for (let i = 0; i < n; i++) {
      idx[i * 4] = bone
      w[i * 4] = 1
    }
    g.setAttribute('skinIndex', new Uint16BufferAttribute(idx, 4))
    g.setAttribute('skinWeight', new BufferAttribute(w, 4))
    if (g.attributes.uv) g.deleteAttribute('uv')
  }
  return list
}
const B = (name) => DWARF_BONES[JB[name]]
const sph = (r, part, sx = 1, sy = 1, sz = 1, x = 0, y = 0, z = 0, w = 12, h = 9) => tag(new SphereGeometry(r, w, h).scale(sx, sy, sz).translate(x, y, z), part)
const rodY = (r0, r1, len, part, x, yTop, z, segs = 9) => tag(new CylinderGeometry(r0, r1, len, segs).translate(x, yTop - len / 2, z), part)

export function buildDwarf(style) {
  const parts = []
  const add = (bone, ...list) => parts.push(...onBone(list, JB[bone]))
  const A = PART.velvet
  const K = PART.velvetBlack
  const joint = (bone, r) => {
    const b = B(bone)
    add(bone, sph(r, PART.polished, 1, 1, 1, b[2], b[3], b[4], 8, 6))
  }
  // legs: short and stout, harlequin (one A over B, the other B over A); big pointed shoes with bells
  for (const [side, top, low] of [['L', A, K], ['R', K, A]]) {
    const hip = B(`hip${side}`)
    const knee = B(`knee${side}`)
    const ankle = B(`ankle${side}`)
    const x = hip[2]
    add(`hip${side}`, rodY(0.042, 0.036, hip[3] - knee[3] - 0.01, top, x, hip[3], 0))
    joint(`knee${side}`, 0.032)
    add(`knee${side}`, rodY(0.034, 0.028, knee[3] - ankle[3] - 0.01, low, x, knee[3] - 0.01, 0))
    add(`ankle${side}`, sph(0.036, top, 1, 0.7, 1.4, x, 0.03, 0.01), tag(new ConeGeometry(0.03, 0.13, 9).rotateX(Math.PI / 2).scale(1, 0.6, 1).translate(x, 0.03, 0.08), top), tag(new ConeGeometry(0.012, 0.05, 6).rotateX(-Math.PI * 0.25).translate(x, 0.06, 0.15), top), sph(0.012, PART.polished, 1, 1, 1, x, 0.08, 0.165, 6, 5))
  }
  // the body: a round belly in motley panels, a brass belt, a ruff
  add('pelvis', tag(new LatheGeometry([[0, 0.25], [0.1, 0.26], [0.125, 0.31], [0.12, 0.36], [0, 0.37]].map(([r, y]) => new Vector2(r, y)), 14), A))
  add('pelvis', tag(new TorusGeometry(0.122, 0.012, 5, 18).rotateX(Math.PI / 2).translate(0, 0.33, 0), PART.polished))
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    add('chest', tag(new CylinderGeometry(0.128, 0.12, 0.16, 4, 1, true, a, Math.PI / 3).translate(0, 0.43, 0), i % 2 ? K : A))
  }
  add('chest', tag(new LatheGeometry([[0, 0.35], [0.12, 0.36], [0.115, 0.48], [0.08, 0.52], [0, 0.53]].map(([r, y]) => new Vector2(r, y)), 14), PART.brass))
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    add('chest', sph(0.03, PART.paper, 1, 0.5, 1, Math.sin(a) * 0.075, 0.525, Math.cos(a) * 0.075, 7, 5))
  }
  for (let i = 0; i < 2; i++) add('chest', sph(0.012, PART.polished, 1, 1, 1, 0, 0.4 + i * 0.05, 0.125, 6, 5))
  // his little wind up key
  const key = B('key')
  add('key', tag(new CylinderGeometry(0.008, 0.008, 0.06, 6).rotateX(Math.PI / 2).translate(0, key[3], key[4] + 0.02), PART.polished))
  for (const sx of [-1, 1]) add('key', tag(new TorusGeometry(0.025, 0.007, 5, 12).translate(sx * 0.028, key[3], key[4] - 0.012), PART.brass))
  // arms: short sleeves in motley, ball joints, brass mitten hands
  for (const [side, top, low] of [['L', K, A], ['R', A, K]]) {
    const sh = B(`shoulder${side}`)
    const el = B(`elbow${side}`)
    const wr = B(`wrist${side}`)
    const x = sh[2]
    joint(`shoulder${side}`, 0.036)
    add(`shoulder${side}`, rodY(0.032, 0.028, sh[3] - el[3], top, x, sh[3], 0))
    joint(`elbow${side}`, 0.027)
    add(`elbow${side}`, rodY(0.027, 0.024, el[3] - wr[3], low, x, el[3], 0), tag(new TorusGeometry(0.026, 0.008, 5, 12).rotateX(Math.PI / 2).translate(x, wr[3] + 0.018, 0), PART.polished))
    add(`wrist${side}`, sph(0.028, PART.brass, 1, 1.1, 0.8, x, wr[3] - 0.03, 0.006, 9, 7))
  }
  // the head: a big porcelain face, half glad half sad, rosy cheeks, a nose
  joint('neck', 0.03)
  const hy = 0.63
  const head = [sph(0.088, PART.porcelain, 0.95, 1.0, 0.95, 0, hy, 0.01, 16, 12), sph(0.016, PART.coral, 1, 1, 1, 0, hy - 0.005, 0.094, 8, 6)]
  const f = 0.09
  const line = (pts, part) => {
    for (let i = 0; i + 1 < pts.length; i++) head.push(stroke(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 0.007, 0.006, part).translate(0, hy, f - Math.abs(pts[i][0]) * 0.3))
  }
  line([[-0.045, 0.02], [-0.03, 0.028], [-0.015, 0.02]], K)
  line([[0.015, 0.02], [0.03, 0.013], [0.045, 0.02]], K)
  const mouth = []
  for (let i = 0; i <= 6; i++) {
    const u = -0.035 + (0.07 * i) / 6
    const q = (u / 0.035) ** 2
    mouth.push([u, -0.038 + (u < 0 ? 0.014 * q : -0.012 * q)])
  }
  line(mouth, A)
  for (const sx of [-1, 1]) head.push(sph(0.013, PART.coral, 1, 0.7, 0.4, sx * 0.05, hy - 0.02, 0.08, 7, 5))
  head.push(tag(new SphereGeometry(0.092, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.5, 1).translate(0, hy + 0.035, 0), K))
  head.push(tag(new TorusGeometry(0.086, 0.014, 6, 20).rotateX(Math.PI / 2).translate(0, hy + 0.04, 0.004), PART.polished))
  add('head', ...head)
  // THE CAP
  const bell = (bone, x, y, z) => add(bone, sph(0.018, PART.polished, 1, 1, 1, x, y, z, 8, 6), sph(0.005, PART.brass, 1, 1, 1, x, y - 0.02, z, 5, 4))
  const point = (bone, tilt, len, cloth, droop = 0) => {
    const b = B(bone)
    add(bone, tag(new ConeGeometry(0.045, len, 10).translate(0, len / 2, 0).scale(1, 1, 0.75).rotateX(droop).rotateZ(-tilt).translate(b[2], b[3], b[4]), cloth))
    const tx = b[2] + Math.sin(tilt) * len * Math.cos(droop)
    const ty = b[3] + Math.cos(tilt) * len * Math.cos(droop)
    const tz = b[4] + Math.sin(droop) * len
    bell(bone, tx, ty - 0.012, tz)
  }
  if (style.cap === 'three') {
    point('capL', -0.85, 0.15, A)
    point('capC', 0, 0.16, K)
    point('capR', 0.85, 0.15, A)
  } else if (style.cap === 'two') {
    point('capL', -0.7, 0.17, A)
    point('capR', 0.7, 0.17, K)
  } else if (style.cap === 'floppy') {
    point('capC', 0.15, 0.24, A, 1.1)
  } else {
    // a crown of bells: a brass band with six little points, a bell on each
    const b = B('head')
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      const x = Math.sin(a) * 0.075
      const z = Math.cos(a) * 0.075
      add('head', tag(new ConeGeometry(0.018, 0.06, 6).translate(x, hy + 0.09, z), i % 2 ? A : K))
      bell('head', x, hy + 0.13, z)
    }
    add('head', tag(new TorusGeometry(0.08, 0.012, 5, 18).rotateX(Math.PI / 2).translate(0, hy + 0.065, 0), PART.polished))
    void b
  }
  // THE PROP
  const wl = B('wristL')
  const wr = B('wristR')
  const ch = B('chest')
  if (style.prop === 'drum') {
    add('chest', tag(new CylinderGeometry(0.075, 0.075, 0.07, 16).rotateX(Math.PI / 2).translate(0, 0.37, 0.15), PART.wood), tag(new TorusGeometry(0.075, 0.008, 5, 16).translate(0, 0.37, 0.188), PART.polished), tag(new CylinderGeometry(0.073, 0.073, 0.004, 16).rotateX(Math.PI / 2).translate(0, 0.37, 0.189), PART.paper))
    for (const [side, w] of [['L', wl], ['R', wr]]) add(`wrist${side}`, tag(new CylinderGeometry(0.005, 0.006, 0.12, 5).rotateX(Math.PI * 0.4).translate(w[2], w[3] - 0.04, 0.05), PART.wood), sph(0.01, PART.wood, 1, 1, 1, w[2], w[3] - 0.02, 0.105, 6, 5))
  } else if (style.prop === 'lute') {
    add('chest', sph(0.07, PART.wood, 1, 1.2, 0.5, 0.03, 0.36, 0.12, 12, 9), tag(new CylinderGeometry(0.02, 0.02, 0.003, 12).rotateX(Math.PI / 2).translate(0.03, 0.37, 0.158), PART.slot), tag(new CylinderGeometry(0.012, 0.014, 0.2, 6).rotateZ(1.1).translate(-0.07, 0.42, 0.13), PART.wood))
  } else if (style.prop === 'bell') {
    add('wristR', tag(new LatheGeometry([[0.0, 0], [0.035, 0], [0.03, 0.02], [0.018, 0.05], [0.0, 0.055]].map(([r, y]) => new Vector2(r, y)), 14).rotateX(Math.PI).translate(wr[2], wr[3] - 0.07, 0.01), PART.polished), tag(new CylinderGeometry(0.008, 0.008, 0.05, 6).translate(wr[2], wr[3] - 0.04, 0.01), PART.wood))
  } else if (style.prop === 'lantern') {
    add('wristL', tag(new CylinderGeometry(0.022, 0.026, 0.01, 10).translate(wl[2], wl[3] - 0.04, 0.0), PART.brass), sph(0.025, PART.lamp, 1, 1.3, 1, wl[2], wl[3] - 0.075, 0.0, 10, 8), tag(new CylinderGeometry(0.026, 0.02, 0.012, 10).translate(wl[2], wl[3] - 0.11, 0.0), PART.brass), tag(new TorusGeometry(0.012, 0.003, 4, 8).translate(wl[2], wl[3] - 0.028, 0.0), PART.brass))
  } else if (style.prop === 'keys') {
    add('wristR', tag(new TorusGeometry(0.05, 0.006, 5, 18).translate(wr[2], wr[3] - 0.08, 0.02), PART.polished))
    for (let k = 0; k < 4; k++) {
      const a = -0.6 + k * 0.4
      add('wristR', tag(new CylinderGeometry(0.004, 0.004, 0.07, 5).rotateZ(a).translate(wr[2] + Math.sin(a) * 0.08, wr[3] - 0.13 + Math.cos(a) * 0.01, 0.02), PART.brass), tag(new TorusGeometry(0.012, 0.004, 4, 8).translate(wr[2] + Math.sin(a) * 0.05, wr[3] - 0.1, 0.02), PART.brass))
    }
  } else if (style.prop === 'book') {
    add('wristL', tag(new CylinderGeometry(0.05, 0.05, 0.075, 3, 1).rotateZ(Math.PI / 2).scale(1, 0.12, 1).rotateX(-0.6).translate(wl[2] + 0.06, wl[3] - 0.02, 0.07), PART.paper), tag(new CylinderGeometry(0.056, 0.056, 0.08, 3, 1, true).rotateZ(Math.PI / 2).scale(1, 0.16, 1).rotateX(-0.6).translate(wl[2] + 0.06, wl[3] - 0.03, 0.065), PART.velvet))
  }
  // three juggling balls (shown only while he juggles: their bones scale them away)
  for (let k = 0; k < 3; k++) {
    const b = B(`ball${k}`)
    add(`ball${k}`, sph(0.026, k === 1 ? PART.velvet : PART.polished, 1, 1, 1, b[2], b[3], b[4], 10, 8))
  }
  void ch
  const geo = mergeGeometries(parts)
  for (const p of parts) p.dispose()
  const k = config.dwarves.height / 0.9
  if (k !== 1) geo.scale(k, k, k)
  return geo
}
export const dwarfScale = () => config.dwarves.height / 0.9
