import { BufferAttribute, ConeGeometry, CylinderGeometry, LatheGeometry, SphereGeometry, TorusGeometry, Uint16BufferAttribute, Vector2 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import config from '../game.config.js'
import { PART, tag } from './switchboardParts.js'
import { asPiece, finish, stroke } from './act2Parts.js'
import { JB, JESTER_BONES } from './critters.js'

// (Run 18) THE RABBIT'S SHAPE: ONE draw (the machine family's pieces
// shader: its moving parts are pieces, turned and slid by critters.js
// rabbitPose). Facing +z, standing on y = 0. Soft white fur (Run 19: its
// own small brightness and a faint rim, PART.fur), pink inner ears and
// nose (PART.skin), dark eyes.
// (Run 19) THE CLOCKWORK JESTER: a real character, about 1.5 m with his
// cap: ONE SkinnedMesh on a small skeleton built in code (critters.js
// JESTER_BONES: hips, knees, ankles, shoulders, elbows, wrists, neck, head,
// his cap's three points, his wind up key, his wrench, three juggling
// balls). Every piece rides one bone (a clockwork body: polished brass ball
// joints at every joint). Brass body, worn red and black velvet motley, a
// painted porcelain face (half glad, half sad), a three pointed cap with a
// brass bell on each point, pointed shoes. Drawn by the machine family's
// look (switchboardMaterials.js skinnedMaterial).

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
  parts.push(...asPiece([sph(0.13, 16, 12, P, 1, 0.95, 1.35, 0, 0.13, -0.02)], 0, { pivot: [0, 0.06, -0.12], turn: [1, 0, 0] }))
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
  // the head (it looks round: piece 5; it rises when it sits up) and its ears (pieces 3, 4: they turn with it, flick, and go up)
  const head = [sph(0.075, 14, 10, P, 1, 0.95, 1.15, 0, 0.27, 0.1), sph(0.04, 10, 8, P, 1.2, 0.9, 1, 0, 0.245, 0.15)]
  for (const sx of [-1, 1]) head.push(sph(0.013, 8, 6, PART.lamp, 1, 1.1, 0.7, sx * 0.045, 0.29, 0.158)) // dark eyes
  head.push(sph(0.011, 8, 6, PART.skin, 1.3, 1, 1, 0, 0.262, 0.19)) // its pink nose
  const HP = { pivot: [0, 0.24, 0.08], turn: [0, 1, 0], slide: [0, 1, 0] }
  parts.push(...asPiece(head, 5, HP))
  for (const [i, sx] of [[3, -1], [4, 1]]) {
    const ear = [sph(0.026, 10, 8, P, 1, 4.2, 0.45, sx * 0.032, 0.41, 0.07), sph(0.017, 8, 6, PART.skin, 1, 4.4, 0.3, sx * 0.032, 0.41, 0.079)] // (the inner ear pink)
    for (const g of ear) g.rotateZ(sx * 0.16)
    parts.push(...asPiece(ear, i, HP))
  }
  parts.push(...asPiece([sph(0.04, 10, 8, P, 1, 1, 0.9, 0, 0.1, -0.2)], 6, { pivot: [0, 0.1, -0.18], turn: [0, 1, 0] }))
  return scaled(finish(parts), k)
}

// ── THE JESTER (Run 19) ─────────────────────────────────────────────────
// Each piece rides one bone: its skinIndex is that bone, weight 1.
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
    g.deleteAttribute('uv')
  }
  return list
}
const at = (name) => JESTER_BONES[JB[name]]
export function buildJester() {
  const parts = []
  const add = (bone, ...list) => parts.push(...onBone(list, JB[bone]))
  const R = PART.velvet
  const K = PART.velvetBlack
  const joint = (bone, r) => {
    const b = at(bone)
    add(bone, sph(r, 10, 8, PART.polished, 1, 1, 1, b[2], b[3], b[4]))
  }
  // THE LEGS: thigh and shin in harlequin velvet (one leg red over black, the other black over red), ball joints, pointed shoes with a bell
  for (const [side, cloth, other] of [['L', R, K], ['R', K, R]]) {
    const hip = at(`hip${side}`)
    const knee = at(`knee${side}`)
    const ankle = at(`ankle${side}`)
    const x = hip[2]
    add(`hip${side}`, rodY(0.058, 0.047, hip[3] - knee[3] - 0.02, cloth, x, hip[3] - 0.01, 0, 12), tag(new TorusGeometry(0.056, 0.008, 5, 16).rotateX(Math.PI / 2).translate(x, hip[3] - 0.07, 0), PART.polished))
    joint(`knee${side}`, 0.045)
    add(`knee${side}`, rodY(0.044, 0.035, knee[3] - ankle[3] - 0.03, other, x, knee[3] - 0.02, 0, 12))
    joint(`ankle${side}`, 0.034)
    add(
      `ankle${side}`,
      sph(0.044, 10, 8, cloth, 1, 0.75, 1.35, x, 0.04, 0.0),
      tag(new ConeGeometry(0.042, 0.2, 10).rotateX(Math.PI / 2).scale(1, 0.62, 1).translate(x, 0.04, 0.1), cloth),
      tag(new ConeGeometry(0.016, 0.07, 8).rotateX(-Math.PI * 0.2).translate(x, 0.075, 0.21), cloth),
      sph(0.016, 8, 6, PART.polished, 1, 1, 1, x, 0.1, 0.23),
    )
  }
  // THE BODY: brass hips; a riveted brass barrel chest; the velvet tunic over it in harlequin panels; a belt, buttons, a ruff
  joint('hipL', 0.04)
  joint('hipR', 0.04)
  add('pelvis', tag(new LatheGeometry([[0, 0.53], [0.115, 0.54], [0.14, 0.6], [0.145, 0.68], [0, 0.69]].map(([r, y]) => new Vector2(r, y)), 18), PART.brass))
  add('pelvis', tag(new TorusGeometry(0.146, 0.014, 6, 24).rotateX(Math.PI / 2).translate(0, 0.64, 0), PART.polished))
  add('chest', tag(new LatheGeometry([[0, 0.67], [0.14, 0.68], [0.16, 0.8], [0.165, 0.9], [0.15, 1.02], [0.1, 1.08], [0, 1.09]].map(([r, y]) => new Vector2(r, y)), 18), PART.brass))
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    add('chest', tag(new CylinderGeometry(0.172, 0.15, 0.3, 4, 1, true, a, Math.PI / 4).translate(0, 0.84, 0), i % 2 ? K : R))
  }
  add('chest', tag(new TorusGeometry(0.16, 0.01, 6, 24).rotateX(Math.PI / 2).translate(0, 0.98, 0), PART.polished))
  for (let i = 0; i < 3; i++) add('chest', sph(0.018, 8, 6, PART.polished, 1, 1, 1, 0, 0.76 + i * 0.09, 0.172))
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    add('chest', sph(0.007, 5, 4, PART.polished, 1, 1, 1, Math.sin(a) * 0.163, 1.01, Math.cos(a) * 0.163))
  }
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2
    add('chest', sph(0.038, 8, 6, PART.paper, 1, 0.55, 1, Math.sin(a) * 0.105, 1.08, Math.cos(a) * 0.105))
  }
  // his wind up key in his back (it turns)
  const key = at('key')
  add('key', tag(new CylinderGeometry(0.012, 0.012, 0.12, 8).rotateX(Math.PI / 2).translate(0, key[3], key[4] - 0.03), PART.polished))
  for (const sx of [-1, 1]) add('key', tag(new TorusGeometry(0.045, 0.011, 6, 16).translate(sx * 0.05, key[3], key[4] - 0.09), PART.brass))
  // THE ARMS: velvet sleeves with cuffs, ball joints, brass hands with fingers; a little wrench in his right (+x) hand
  for (const [side, cloth, other] of [['L', K, R], ['R', R, K]]) {
    const sh = at(`shoulder${side}`)
    const el = at(`elbow${side}`)
    const wr = at(`wrist${side}`)
    const x = sh[2]
    joint(`shoulder${side}`, 0.048)
    add(`shoulder${side}`, rodY(0.042, 0.035, sh[3] - el[3] - 0.02, cloth, x, sh[3] - 0.01, 0, 10))
    joint(`elbow${side}`, 0.036)
    add(`elbow${side}`, rodY(0.034, 0.029, el[3] - wr[3] - 0.02, other, x, el[3] - 0.01, 0, 10), tag(new TorusGeometry(0.033, 0.01, 5, 14).rotateX(Math.PI / 2).translate(x, wr[3] + 0.025, 0), PART.polished))
    joint(`wrist${side}`, 0.026)
    add(`wrist${side}`, sph(0.034, 10, 8, PART.brass, 0.9, 1.1, 0.75, x, wr[3] - 0.04, 0.005))
    for (let f = 0; f < 3; f++) add(`wrist${side}`, rodY(0.008, 0.007, 0.045, PART.brass, x + (f - 1) * 0.016, wr[3] - 0.06, 0.018, 6))
  }
  const wn = at('wrench')
  add('wrench', tag(new CylinderGeometry(0.008, 0.008, 0.16, 6).rotateX(Math.PI / 2).translate(wn[2], wn[3], wn[4] + 0.06), PART.polished), tag(new TorusGeometry(0.02, 0.007, 5, 10, Math.PI * 1.5).translate(wn[2], wn[3], wn[4] + 0.15), PART.polished))
  // THE HEAD: a painted porcelain face, half glad, half sad; a velvet cap with three points, a brass bell on each
  joint('neck', 0.04)
  add('neck', rodY(0.035, 0.04, 0.08, PART.polished, 0, 1.17, 0, 10))
  const hy = 1.25
  const head = [sph(0.095, 16, 12, PART.porcelain, 0.92, 1.05, 0.95, 0, hy, 0.01)]
  const f = 0.1
  const line = (pts, part) => {
    for (let i = 0; i + 1 < pts.length; i++) head.push(stroke(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 0.007, 0.006, part).translate(0, hy, f - Math.abs(pts[i][0]) * 0.25))
  }
  line([[-0.045, 0.02], [-0.03, 0.027], [-0.015, 0.02]], K) // the glad eye
  line([[0.015, 0.02], [0.03, 0.014], [0.045, 0.02]], K) // the sad eye
  line([[-0.048, 0.042], [-0.03, 0.052], [-0.012, 0.045]], K)
  line([[0.012, 0.052], [0.03, 0.045], [0.048, 0.036]], K)
  const mouth = []
  for (let i = 0; i <= 6; i++) {
    const u = -0.04 + (0.08 * i) / 6
    const q = (u / 0.04) ** 2
    mouth.push([u, -0.04 + (u < 0 ? 0.016 * q : -0.014 * q)])
  }
  line(mouth, R)
  head.push(sph(0.012, 8, 6, PART.coral, 1, 0.7, 0.4, -0.05, hy - 0.015, 0.086)) // a painted cheek
  head.push(sph(0.005, 6, 4, PART.lit, 1, 1.6, 0.6, 0.033, hy - 0.003, 0.096)) // a tear on the sad side
  head.push(tag(new SphereGeometry(0.1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1).translate(0, hy + 0.05, 0), K)) // the cap's crown
  head.push(tag(new TorusGeometry(0.088, 0.016, 6, 22).rotateX(Math.PI / 2).translate(0, hy + 0.055, 0.005), PART.polished))
  add('head', ...head)
  const B = config.jester.bells
  for (const [name, tilt, cloth] of [['capL', -0.85, R], ['capC', 0, K], ['capR', 0.85, R]]) {
    const b = at(name)
    const len = 0.22
    // the point: a curling cone from its bone, its brass bell at the tip
    add(name, tag(new ConeGeometry(0.055, len, 10).translate(0, len / 2, 0).scale(1, 1, 0.75).rotateZ(-tilt).translate(b[2], b[3], b[4]), cloth))
    const tx = b[2] + Math.sin(tilt) * len
    const ty = b[3] + Math.cos(tilt) * len
    add(name, sph(0.024 * B.size, 8, 6, PART.polished, 1, 1, 1, tx, ty - 0.018, 0), sph(0.007, 5, 4, PART.brass, 1, 1, 1, tx, ty - 0.042, 0), tag(new TorusGeometry(0.008, 0.003, 4, 8).translate(tx, ty + 0.004, 0), PART.brass))
  }
  // THE JUGGLING BALLS (shown only while he juggles: their bones scale them away)
  const J = config.jester.walker.juggle
  for (let k = 0; k < 3; k++) {
    const b = at(`ball${k}`)
    add(`ball${k}`, sph(J.ball, 12, 8, PART.polished, 1, 1, 1, b[2], b[3], b[4]))
  }
  const k = config.jester.walker.height / 1.5
  const geo = mergeGeometries(parts)
  for (const p of parts) p.dispose()
  if (k !== 1) geo.scale(k, k, k)
  return geo
}
// (the bones' places scale with him too: Critters.jsx reads them through this)
export const jesterScale = () => config.jester.walker.height / 1.5
