import { BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, LatheGeometry, SphereGeometry, TorusGeometry, Vector2, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import config from '../game.config.js'
import { PART, box, disc, ring, spin, tag } from './switchboardParts.js'
import { ball, chain, crest, gauge, gear, lantern, organPipes, pipe, plaqueFrame, rivets, rod, scroll, stoneBase, valve } from './ornate.js'

// ACT 1'S SHAPES (the Pulley at A, the turntables at B and C, their 4
// lever dials), built once from plain boxes, cylinders and rings and merged
// (each machine is a handful of draws), in the Switchboard's dark stone and
// brass (switchboardMaterials.js; every vertex tagged with its part: stone,
// the brass frame that shows the usable glow, slots, a receiver's glass,
// carved grooves, other brass, levers). Scene space: x left to right as
// you face the machine, y up from the sand, z toward the Gate.

const merge = (parts) => {
  const geo = mergeGeometries(parts)
  for (const p of parts) p.dispose()
  return geo
}
const cyl = (r0, r1, h, x, y, z, part, seg = 16) => tag(new CylinderGeometry(r0, r1, h, seg).translate(x, y, z), part)

// A fluted column (radius r, h tall, `flutes` grooves round it), centered on y = 0.
export function fluted(r, h, flutes = 12, seg = 36) {
  const g = new CylinderGeometry(r, r, h, seg, 1)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    if (Math.hypot(x, z) < 1e-6) continue
    const f = 1 - 0.12 * Math.max(0, Math.cos(Math.atan2(z, x) * flutes)) ** 2
    pos.setXYZ(i, x * f, pos.getY(i), z * f)
  }
  g.computeVertexNormals()
  return g
}

// A turntable's ring gear (meters, on the drum's top), and where its organ
// pipes stand (the scene's own angle): away from its arrow, its dial and
// the player's side (the front), whichever of two choices is further back.
export const TURN_GEAR = 0.22
export function turntableBack(lay) {
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
  const a1 = wrap(lay.arrow.angle + (2 * Math.PI) / 3)
  const a2 = wrap(lay.arrow.angle - (2 * Math.PI) / 3)
  return Math.abs(a1) > Math.abs(a2) ? a1 : a2
}
// Where a turntable's steam relief nozzle puffs (scene space, meters).
export function turntableSteam(lay) {
  const a = turntableBack(lay) + 1.0
  return [Math.sin(a) * 0.86, 0.38, Math.cos(a) * 0.86]
}

// The Pulley's gear train radii (meters): the gear on the wheel's axle, and two meshing with it.
export const PULLEY_GEARS = [0.13, 0.1, 0.085]
// Where the Pulley's steam relief nozzle puffs (scene space, meters).
export const PULLEY_STEAM = [1.0, 0.36, -0.45]

// A box from (ax, ay) to (bx, by) in a plane, `w` wide and `d` deep (a stroke).
function stroke(ax, ay, bx, by, w, d, part) {
  const len = Math.hypot(bx - ax, by - ay)
  return tag(
    new BoxGeometry(len + w, w, d)
      .rotateZ(Math.atan2(by - ay, bx - ax))
      .translate((ax + bx) / 2, (ay + by) / 2, 0),
    part,
  )
}

// CARVED DIGITS: each digit a few straight strokes in a cell 0.6 wide and 1 tall.
const STROKES = {
  0: [[0, 0, 0.6, 0], [0.6, 0, 0.6, 1], [0.6, 1, 0, 1], [0, 1, 0, 0]],
  1: [[0.3, 0, 0.3, 1], [0.3, 1, 0.08, 0.8], [0.08, 0, 0.52, 0]],
  2: [[0, 1, 0.6, 1], [0.6, 1, 0.6, 0.5], [0.6, 0.5, 0, 0.5], [0, 0.5, 0, 0], [0, 0, 0.6, 0]],
  3: [[0, 1, 0.6, 1], [0.6, 1, 0.6, 0], [0.6, 0, 0, 0], [0.15, 0.5, 0.6, 0.5]],
  4: [[0, 1, 0, 0.45], [0, 0.45, 0.6, 0.45], [0.45, 1, 0.45, 0]],
  5: [[0.6, 1, 0, 1], [0, 1, 0, 0.5], [0, 0.5, 0.6, 0.5], [0.6, 0.5, 0.6, 0], [0.6, 0, 0, 0]],
  6: [[0.6, 1, 0, 1], [0, 1, 0, 0], [0, 0, 0.6, 0], [0.6, 0, 0.6, 0.5], [0.6, 0.5, 0, 0.5]],
  7: [[0, 1, 0.6, 1], [0.6, 1, 0.2, 0]],
  8: [[0, 0, 0.6, 0], [0.6, 0, 0.6, 1], [0.6, 1, 0, 1], [0, 1, 0, 0], [0, 0.5, 0.6, 0.5]],
  9: [[0.6, 0.5, 0, 0.5], [0, 0.5, 0, 1], [0, 1, 0.6, 1], [0.6, 1, 0.6, 0], [0.6, 0, 0, 0]],
}
// A carved number, centered on (0, 0) in the x-y plane, facing +z.
export function carvedNumber(text, D, part = PART.carve) {
  const h = D.height
  const cell = 0.6 * h
  const width = text.length * cell + (text.length - 1) * D.gap
  const parts = []
  ;[...text].forEach((ch, i) => {
    const x0 = -width / 2 + i * (cell + D.gap)
    for (const [ax, ay, bx, by] of STROKES[ch] ?? []) parts.push(stroke(x0 + ax * h, ay * h - h / 2, x0 + bx * h, by * h - h / 2, D.stroke, 0.012, part))
  })
  return parts
}

// THE 4 LEVER DIAL'S PEDESTAL (static): a small stone block with a brass
// frame round its face (the usable glow), 4 carved slots with brass edges
// and the levers' pivot cheeks.
function dialPedestal(dl, parts) {
  const D = config.dial
  const x = dl.pedestal.lx
  const z = dl.pedestal.lz
  const f = z + D.depth / 2
  parts.push(box(D.width, D.height, D.depth, x, D.height / 2, z, PART.stone))
  parts.push(box(D.width + 0.08, 0.06, D.depth + 0.08, x, D.height + 0.03, z, PART.stone))
  const fw = 0.035
  parts.push(box(D.width - 0.06, fw, 0.03, x, D.height - 0.06, f + 0.01, PART.frame))
  parts.push(box(D.width - 0.06, fw, 0.03, x, D.lever - D.slotTall / 2 - 0.08, f + 0.01, PART.frame))
  for (const sx of [-1, 1]) parts.push(box(fw, D.height - 0.06 - (D.lever - D.slotTall / 2 - 0.08), 0.03, x + sx * (D.width / 2 - 0.03 - fw / 2), (D.height - 0.06 + D.lever - D.slotTall / 2 - 0.08) / 2, f + 0.01, PART.frame))
  for (const lv of dl.levers) {
    parts.push(box(D.slotWide, D.slotTall, 0.008, lv.lx, D.lever, f + 0.004, PART.slot))
    const bw = 0.012
    parts.push(box(D.slotWide + 2 * bw, bw, 0.016, lv.lx, D.lever + D.slotTall / 2 + bw / 2, f + 0.008, PART.brass))
    parts.push(box(D.slotWide + 2 * bw, bw, 0.016, lv.lx, D.lever - D.slotTall / 2 - bw / 2, f + 0.008, PART.brass))
    for (const sx of [-1, 1]) parts.push(disc(0.02, 0.03, lv.lx + sx * (D.slotWide / 2 - 0.008), D.lever, f + 0.018, PART.brass, 12))
  }
}

// The dial's 4 levers (one geometry; the lever shader turns each by its angle).
export function buildDialLevers(dl) {
  const D = config.dial
  const f = dl.face
  const parts = []
  dl.levers.forEach((lv, k) => {
    const pivot = [lv.lx, D.lever, f + 0.02]
    const extra = { aLever: [1, [k]], aPivot: [3, pivot] }
    const at = (g) => tag(g.translate(pivot[0], pivot[1], pivot[2]), PART.lever, extra)
    parts.push(at(new CylinderGeometry(0.022, 0.022, D.slotWide - 0.016, 12).rotateZ(Math.PI / 2)))
    parts.push(at(new CylinderGeometry(0.011, 0.016, D.length, 10).rotateX(Math.PI / 2).translate(0, 0, D.length / 2)))
    parts.push(at(new SphereGeometry(D.knob, 14, 10).scale(1, 1, 1.15).translate(0, 0, D.length)))
  })
  return merge(parts)
}

// One plain box per dial lever, never drawn: what a click is tested against.
export function buildDialHit() {
  const D = config.dial
  return new BoxGeometry(D.spacing * 0.9, D.slotTall + 0.12, D.length + 0.1).translate(0, 0, (D.length + 0.1) / 2)
}

// THE PULLEY'S STATIC BODY: the plinth, the two posts and top beam (the
// brass frame: it glows when you look at it), the wheel, the notch marks on
// the left post (every 5th longer), the weight bar and its 4 hooks, the
// shelf, the goal's brass plaque, the brass and iron backstop behind, the
// lanterns, the work lamp, the dial.
export function buildPulleyBody(lay, goal) {
  const U = config.pulley
  const K = config.beam.cube
  const Bm = config.beam
  const parts = []
  const P = U.plinth
  // a carved stone base (stepped, with a molding) and its brass trim
  stoneBase(parts, 0, 0, P.width, P.depth, P.height)
  parts.push(box(P.width + 0.06, 0.05, P.depth + 0.06, 0, P.height + 0.025, 0, PART.brass))
  rivets(parts, new Vector3(-P.width / 2, P.height + 0.03, P.depth / 2 + 0.03), new Vector3(P.width / 2, P.height + 0.03, P.depth / 2 + 0.03), 9, 0.009, new Vector3(0, 0, 1))
  // the frame (posts and top beam): the usable glow. Fluted brass posts with a base and a capital
  for (const sx of [-1, 1]) {
    parts.push(tag(fluted(U.post, U.height - P.height, 12).translate(sx * U.postX, P.height + (U.height - P.height) / 2, 0), PART.frame))
    parts.push(cyl(U.post * 1.6, U.post * 1.9, 0.12, sx * U.postX, P.height + 0.11, 0, PART.brass, 14))
    parts.push(tag(new TorusGeometry(U.post * 1.5, 0.012, 6, 16).rotateX(Math.PI / 2).translate(sx * U.postX, P.height + 0.2, 0), PART.polished))
    parts.push(cyl(U.post * 1.9, U.post * 1.3, 0.1, sx * U.postX, U.height - 0.12, 0, PART.brass, 14))
  }
  // the top beam: a riveted iron girder with a brass face (the usable glow), brass end caps, a crest
  const bw = 2 * U.postX + 0.24
  parts.push(box(bw, 0.1, 0.05, 0, U.height + 0.02, 0, PART.iron))
  parts.push(box(bw, 0.025, 0.16, 0, U.height + 0.08, 0, PART.iron))
  parts.push(box(bw, 0.025, 0.16, 0, U.height - 0.04, 0, PART.iron))
  parts.push(box(bw - 0.04, 0.06, 0.012, 0, U.height + 0.02, 0.08, PART.frame))
  rivets(parts, new Vector3(-bw / 2 + 0.04, U.height + 0.08, 0.081), new Vector3(bw / 2 - 0.04, U.height + 0.08, 0.081), 8, 0.008, new Vector3(0, 1, 0))
  for (const sx of [-1, 1]) parts.push(tag(new SphereGeometry(0.07, 12, 8).translate(sx * (U.postX + 0.12), U.height + 0.02, 0), PART.polished))
  crest(parts, 0, U.height + 0.2, 0.0, 0.1, { tube: 0.01 })
  // curled brass braces in the frame's top corners
  for (const sx of [-1, 1]) scroll(parts, sx * (U.postX - 0.12), U.height - 0.17, 0.0, 0.07, { flip: -sx, tube: 0.008, rot: Math.PI * 0.25 })
  // the wheel under the top beam (it turns as the chain moves: spin channel 0), its axle, and a gear train beside it
  const wy = U.height - 0.07 - U.wheel
  const wheel = [tag(new TorusGeometry(U.wheel, 0.028, 8, 28).translate(0, wy, 0), PART.brass), disc(0.05, 0.12, 0, wy, 0, PART.iron, 14)]
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI
    wheel.push(stroke(-Math.cos(a) * U.wheel, wy - Math.sin(a) * U.wheel, Math.cos(a) * U.wheel, wy + Math.sin(a) * U.wheel, 0.016, 0.016, PART.brass))
  }
  for (const g of wheel) parts.push(spin(g, 0, 0, wy, 0, 0, 0, 1))
  const G = PULLEY_GEARS
  gear(parts, 0, wy, 0.1, G[0], 16, 0.025, 0, PART.polished)
  gear(parts, 0.235, wy - 0.03, 0.1, G[1], 12, 0.025, 1, PART.brass)
  gear(parts, -0.215, wy + 0.04, 0.1, G[2], 10, 0.025, 2, PART.patina)
  // a pressure gauge on the right post (its needle: the weights hung, spin channel 3)
  gauge(parts, U.postX, 1.3, 0.12, 0.085, 3)
  // a steam valve behind the shelf (its relief nozzle puffs: PULLEY_STEAM)
  pipe(parts, [[0.45, 0.2, -0.38], [0.95, 0.2, -0.45], [1.25, 0.12, -0.45], [1.3, -0.25, -0.45]], 0.045, PART.patina)
  parts.push(rod(new Vector3(0.82, 0.2, -0.45), new Vector3(0.82, 0.33, -0.45), 0.014, PART.brass, 8))
  valve(parts, 0.82, 0.35, -0.45, 0.085, new Vector3(0, 1, 0))
  parts.push(cyl(0.022, 0.03, 0.12, PULLEY_STEAM[0], PULLEY_STEAM[1] - 0.06, PULLEY_STEAM[2], PART.brass, 10))
  // a rank of small organ pipes on the left, under the plaque
  parts.push(box(0.95, 0.08, 0.22, -1.45, 0.04, -0.32, PART.stone))
  organPipes(parts, -1.85, -1.05, 0.08, -0.32, 5, 1.2, 0.042)
  // iron rails from the plinth to the backstop (it is part of the Pulley)
  for (const sx of [-1, 1]) {
    parts.push(box(0.1, 0.07, Bm.receiverBack - 0.45, sx * 0.3, 0.035, -(Bm.receiverBack + 0.45) / 2 - 0.02, PART.iron))
    rivets(parts, new Vector3(sx * 0.3, 0.071, -0.5), new Vector3(sx * 0.3, 0.071, -Bm.receiverBack + 0.2), 4, 0.01, new Vector3(0, 1, 0))
  }
  // the notch marks on the left post's outside: one per notch, at the cube's middle there
  for (let n = 0; n <= 15; n++) {
    const y = K.base + n * K.step + K.size / 2
    const long = n % 5 === 0
    const len = long ? U.tickLong : U.tick
    parts.push(box(len, long ? 0.022 : 0.014, 0.03, -U.postX - U.post - len / 2, y, 0.02, PART.brass))
  }
  // the weight bar from the right post, with its 4 hooks (8, 4, 2, 1)
  const bx0 = U.postX
  parts.push(box(U.barTo - bx0, 0.06, 0.07, (U.barTo + bx0) / 2, U.barHeight, 0, PART.brass))
  parts.push(tag(new SphereGeometry(0.05, 10, 8).translate(U.barTo, U.barHeight, 0), PART.brass))
  // a brace from the post down to the bar's end (it carries the weights)
  parts.push(stroke(bx0, U.barHeight + 0.55, U.barTo - 0.05, U.barHeight + 0.02, 0.03, 0.03, PART.brass).translate(0, 0, 0))
  for (const hx of U.hooks) {
    parts.push(cyl(0.008, 0.008, U.hookDrop - 0.03, hx, U.barHeight - (U.hookDrop - 0.03) / 2 - 0.03, 0, PART.brass, 8))
    parts.push(tag(new TorusGeometry(0.03, 0.007, 6, 14, Math.PI * 1.4).rotateZ(Math.PI * 0.8).translate(hx, U.barHeight - U.hookDrop + 0.01, 0), PART.brass))
  }
  // the shelf the lifted weights rest on (an old wooden plank on two stone legs)
  const sx0 = lay.shelf.x0
  const sx1 = lay.shelf.x1
  parts.push(box(sx1 - sx0, 0.08, U.shelfDepth, (sx0 + sx1) / 2, U.shelf - 0.04, 0, PART.wood)) // (Run 9: an old oak plank)
  for (const lx of [sx0 + 0.12, sx1 - 0.12]) parts.push(box(0.16, U.shelf - 0.08, U.shelfDepth - 0.1, lx, (U.shelf - 0.08) / 2, 0, PART.stone))
  // the goal on an ornate brass plaque at eye level, on a bracket off the left post, facing you
  plaque(lay, goal, parts)
  // the backstop behind (brass and iron, part of the Pulley): the beam strikes its plate while the cube is out of it
  backstop(lay, parts)
  // the lanterns on the sand, and a brass work lamp under the top beam shining down
  for (const l of lay.lanterns) lantern(parts, l.lx, l.y - lay.center.y, l.lz)
  workLamp(parts)
  dialPedestal(lay.dial, parts)
  return merge(parts)
}

// One weight (a stack of n brass discs with a ring on top to hang it by);
// its origin is its base's middle.
export function buildWeight(n) {
  const U = config.pulley
  const parts = []
  for (let i = 0; i < n; i++) {
    parts.push(cyl(U.discRadius, U.discRadius, U.disc * 0.86, 0, U.disc * (i + 0.5), 0, PART.frame, 20))
    parts.push(cyl(U.discRadius * 0.9, U.discRadius * 0.9, U.disc * 0.16, 0, U.disc * (i + 1) - U.disc * 0.05, 0, PART.brass, 20))
    parts.push(tag(new TorusGeometry(U.discRadius, 0.006, 4, 24).rotateX(Math.PI / 2).translate(0, U.disc * (i + 0.5), 0), PART.polished))
  }
  parts.push(cyl(0.016, 0.016, n * U.disc + 0.04, 0, (n * U.disc + 0.04) / 2, 0, PART.iron, 8))
  parts.push(tag(new TorusGeometry(0.03, 0.008, 6, 16).translate(0, n * U.disc + 0.065, 0), PART.polished))
  return merge(parts)
}
// The weight's height (meters), base to the top of its ring.
export const weightHeight = (n) => n * config.pulley.disc + 0.095

// THE CHAIN (Run 9: real links): from the cube's top (y = 0) up to the
// longest it can be; the scene moves it with the cube and clips it where
// it winds onto the wheel (uClipY), so its links ride up and down.
export function buildChain() {
  const U = config.pulley
  const K = config.beam.cube
  const longest = U.height - 0.07 - U.wheel - (K.base + K.size) + 0.1
  const parts = []
  chain(parts, new Vector3(0, 0.02, 0), new Vector3(0, longest, 0), U.chainLink, U.chain * 0.32, PART.iron)
  return merge(parts)
}
export function buildYoke() {
  const K = config.beam.cube
  const parts = [box(K.size * 0.5, 0.025, 0.05, 0, 0.0125, 0, PART.brass), tag(new TorusGeometry(0.025, 0.006, 6, 12).translate(0, 0.05, 0), PART.brass)]
  return merge(parts)
}

// THE TURNTABLE'S STATIC BODY (B and C): the stone drum with a brass rim
// (the usable glow), the receiver's glass band round it, the 16 turn marks
// on its top (step 0 longer), the spindle up to the cube, the carved arrow
// in the sand, the dial.
export function buildTurntableBody(lay, cubeBottom) {
  const T = config.turntable
  const parts = []
  // a round carved stone foot with a molding
  parts.push(cyl(T.drum * 1.32, T.drum * 1.38, 0.12, 0, 0.06, 0, PART.stone, 40))
  parts.push(tag(new TorusGeometry(T.drum * 1.3, 0.035, 8, 40).rotateX(Math.PI / 2).translate(0, 0.12, 0), PART.stone))
  parts.push(cyl(T.drum, T.drum * 1.08, T.drumHeight, 0, T.drumHeight / 2, 0, PART.stone, 32))
  parts.push(tag(new TorusGeometry(T.drum + 0.005, 0.03, 8, 40).rotateX(Math.PI / 2).translate(0, T.drumHeight, 0), PART.frame))
  // brass bands round the drum, riveted
  const rAt = (y) => T.drum * (1.08 - (0.08 * y) / T.drumHeight)
  for (const y of [0.2, 0.55]) {
    parts.push(tag(new TorusGeometry(rAt(y) + 0.008, 0.018, 6, 40).rotateX(Math.PI / 2).translate(0, y, 0), PART.brass))
    for (let k = 0; k < 16; k++) {
      const a = ((k + 0.5) / 16) * Math.PI * 2
      parts.push(ball(0.011, Math.sin(a) * (rAt(y) + 0.024), y, Math.cos(a) * (rAt(y) + 0.024), PART.polished, 6))
    }
  }
  parts.push(cyl(T.drum + 0.012, T.drum + 0.012, T.band, 0, T.drumHeight - 0.09, 0, PART.emitter, 40))
  // the ring gear on top turns with the cube (spin channel 0); a collar on the spindle with it
  gear(parts, 0, T.drumHeight + 0.02, 0, TURN_GEAR, 28, 0.03, 0, PART.polished, 'y')
  for (let k = 0; k < 16; k++) {
    const a = lay.angle0 + (k / 16) * Math.PI * 2
    const len = k === 0 ? T.tickZero : T.tick
    const r0 = T.drum - 0.04 - len
    const g = box(k === 0 ? 0.03 : 0.018, 0.012, len, 0, T.drumHeight + 0.006, r0 + len / 2, k === 0 ? PART.carve : PART.brass)
    parts.push(g.rotateY(a))
  }
  parts.push(cyl(T.spindle, T.spindle * 1.4, cubeBottom - T.drumHeight, 0, T.drumHeight + (cubeBottom - T.drumHeight) / 2, 0, PART.brass, 14))
  for (const y of [T.drumHeight + 0.18, cubeBottom - 0.12]) parts.push(spin(tag(new TorusGeometry(T.spindle * 1.5, 0.012, 6, 16).rotateX(Math.PI / 2).translate(0, y, 0), PART.polished), 0, 0, 0, 0, 0, 1, 0))
  parts.push(cyl(0.12, 0.12, 0.03, 0, cubeBottom - 0.015, 0, PART.brass, 18))
  // a gauge on the drum's front: how much light reaches the cube (spin channel 2)
  gauge(parts, 0, 0.42, rAt(0.42) + 0.035, 0.075, 2)
  // small organ pipes hugging the drum, and a steam valve beside them, both away from the arrow and the dial
  const back = turntableBack(lay)
  for (let i = 0; i < 4; i++) {
    const a = back + (i - 1.5) * 0.3
    const list = []
    organPipes(list, 0, 0, 0.1, 0, 1, 0.75 + 0.35 * Math.sin(((i + 0.5) / 4) * Math.PI), 0.04)
    for (const g of list) parts.push(g.rotateY(a).translate(Math.sin(a) * 0.78, 0, Math.cos(a) * 0.78))
    parts.push(cyl(0.07, 0.08, 0.1, Math.sin(a) * 0.78, 0.05, Math.cos(a) * 0.78, PART.stone, 10))
  }
  const st = turntableSteam(lay)
  const va = back + 1.0
  pipe(parts, [[Math.sin(va) * 0.5, 0.3, Math.cos(va) * 0.5], [Math.sin(va) * 0.8, 0.3, Math.cos(va) * 0.8], [Math.sin(va) * 0.95, 0.15, Math.cos(va) * 0.95], [Math.sin(va) * 1.0, -0.25, Math.cos(va) * 1.0]], 0.04, PART.patina)
  valve(parts, Math.sin(va) * 0.68, 0.42, Math.cos(va) * 0.68, 0.07, new Vector3(0, 1, 0))
  parts.push(rod(new Vector3(Math.sin(va) * 0.68, 0.3, Math.cos(va) * 0.68), new Vector3(Math.sin(va) * 0.68, 0.4, Math.cos(va) * 0.68), 0.012, PART.brass, 8))
  parts.push(cyl(0.02, 0.028, 0.12, st[0], st[1] - 0.06, st[2], PART.brass, 10))
  // the arrow carved in the sand, pointing out from the drum: an engraved
  // groove that glows (Run 9: brighter, config.turntable.arrow.glow) with a
  // brass inlay round its edge, so it reads from a distance
  const A = T.arrow
  const shaft = A.length - A.headLength
  const rim = A.rim
  const arrow = [
    box(A.width, 0.02, shaft, 0, 0.004, A.from + shaft / 2, PART.engrave),
    tag(arrowHead(A.head, A.headLength).translate(0, 0.004, A.from + shaft), PART.engrave),
    // the brass inlay: along the shaft, across its tail, and round the head
    box(rim, 0.03, shaft + rim, -A.width / 2 - rim / 2, 0.006, A.from + shaft / 2, PART.polished),
    box(rim, 0.03, shaft + rim, A.width / 2 + rim / 2, 0.006, A.from + shaft / 2, PART.polished),
    box(A.width + 2 * rim, 0.03, rim, 0, 0.006, A.from - rim / 2, PART.polished),
    flat(-A.head / 2 - rim, A.from + shaft, 0, A.from + A.length + rim, rim),
    flat(A.head / 2 + rim, A.from + shaft, 0, A.from + A.length + rim, rim),
    box(A.head + 2 * rim, 0.03, rim, 0, 0.006, A.from + shaft - rim / 2, PART.polished),
  ]
  for (const g of arrow) parts.push(g.rotateY(lay.arrow.angle))
  for (const l of lay.lanterns) lantern(parts, l.lx, l.y - lay.center.y, l.lz)
  dialPedestal(lay.dial, parts)
  return merge(parts)
}

// A flat brass strip on the sand from (ax, az) to (bx, bz), w wide (the arrow head's inlay).
function flat(ax, az, bx, bz, w) {
  const len = Math.hypot(bx - ax, bz - az)
  return box(w, 0.03, len + w, 0, 0, 0, PART.polished)
    .rotateY(Math.atan2(bx - ax, bz - az))
    .translate((ax + bx) / 2, 0.006, (az + bz) / 2)
}

// A flat triangle (the arrow's head), base `w` wide at z = 0, tip at z = len, 2 cm thick.
function arrowHead(w, len) {
  const t = 0.02
  const p = [
    [-w / 2, -t / 2, 0], [w / 2, -t / 2, 0], [0, -t / 2, len],
    [-w / 2, t / 2, 0], [w / 2, t / 2, 0], [0, t / 2, len],
  ]
  const tri = (a, b, c) => [...p[a], ...p[b], ...p[c]]
  const pos = new Float32Array([...tri(3, 4, 5), ...tri(0, 2, 1), ...tri(0, 1, 4), ...tri(0, 4, 3), ...tri(1, 2, 5), ...tri(1, 5, 4), ...tri(2, 0, 3), ...tri(2, 3, 5)])
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(pos, 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array((pos.length / 3) * 2), 2))
  g.computeVertexNormals()
  const idx = Array.from({ length: pos.length / 3 }, (_, i) => i)
  g.setIndex(idx)
  return g
}

// What the center dot aims at (a plain box over the machine, never drawn).
export const buildAim = (w, h, d, y = h / 2, z = 0) => new BoxGeometry(w, h, d).translate(0, y, z)

// THE GOAL'S PLAQUE (Run 9): an ornate brass plaque at eye level on two
// brackets off the left post, the goal engraved big and glowing softly.
function plaque(lay, goal, parts) {
  const U = config.pulley
  const Q = U.plaque
  const x = Q.x
  const y = Q.y
  const z = Q.z
  plaqueFrame(parts, x, y, z, Q.width, Q.height, Q.depth)
  for (const g of carvedNumber(String(goal), U.digit, PART.engrave)) parts.push(g.translate(x, y, z + Q.depth / 2 + 0.004))
  // the two brackets back to the post, with a curl under each
  const postX = -U.postX
  for (const dy of [-Q.height * 0.3, Q.height * 0.3]) {
    parts.push(rod(new Vector3(postX - U.post * 0.6, y + dy, 0), new Vector3(x + Q.width / 2 - 0.02, y + dy, z - Q.depth / 2), 0.012, PART.brass, 8))
    parts.push(tag(new TorusGeometry(U.post * 1.25, 0.012, 6, 16).rotateX(Math.PI / 2).translate(postX, y + dy, 0), PART.polished))
  }
  scroll(parts, x + Q.width / 2 + 0.02, y - Q.height / 2 - 0.03, z - 0.01, 0.05, { flip: 1, tube: 0.006, rot: Math.PI * 0.6 })
}

// THE BACKSTOP (Run 9): an iron plate in a riveted brass frame on two iron
// posts, on a carved stone footing, a brass target ring where the beam
// strikes (the plate is scorched there: PART.scorch, burnt round uScorch).
function backstop(lay, parts) {
  const Bm = config.beam
  const y = config.switchboard.emitter.height
  const z = -Bm.receiverBack
  const w = Bm.receiverSize
  const front = lay.backFace // the beam engine's box front
  stoneBase(parts, 0, z, w + 0.2, 0.5, 0.28)
  for (const sx of [-1, 1]) {
    parts.push(box(0.07, Bm.receiverHeight - 0.28, 0.07, sx * (w / 2 - 0.035), 0.28 + (Bm.receiverHeight - 0.28) / 2, z - 0.02, PART.iron))
    parts.push(ball(0.05, sx * (w / 2 - 0.035), Bm.receiverHeight + 0.03, z - 0.02, PART.polished, 10))
    parts.push(cyl(0.055, 0.055, 0.05, sx * (w / 2 - 0.035), Bm.receiverHeight - 0.02, z - 0.02, PART.brass, 10))
  }
  // the plate (its front exactly where the beam engine stops the beam)
  const ph = 1.2
  parts.push(box(w - 0.02, ph, 0.06, 0, y, front - 0.03, PART.scorch))
  // its brass frame and rivets
  const fz = front + 0.008
  parts.push(box(w + 0.04, 0.05, 0.03, 0, y + ph / 2, fz - 0.01, PART.brass))
  parts.push(box(w + 0.04, 0.05, 0.03, 0, y - ph / 2, fz - 0.01, PART.brass))
  for (const sx of [-1, 1]) parts.push(box(0.05, ph + 0.04, 0.03, sx * (w / 2), y, fz - 0.01, PART.brass))
  rivets(parts, new Vector3(-w / 2 + 0.06, y + ph / 2 - 0.06, front), new Vector3(w / 2 - 0.06, y + ph / 2 - 0.06, front), 6, 0.011, new Vector3(0, 0, 1))
  rivets(parts, new Vector3(-w / 2 + 0.06, y - ph / 2 + 0.06, front), new Vector3(w / 2 - 0.06, y - ph / 2 + 0.06, front), 6, 0.011, new Vector3(0, 0, 1))
  // a brass target ring round the point the beam strikes
  parts.push(tag(new TorusGeometry(0.16, 0.012, 6, 32).translate(0, y, front + 0.006), PART.polished))
  parts.push(tag(new TorusGeometry(0.28, 0.009, 6, 40).translate(0, y, front + 0.005), PART.brass))
  // iron braces behind
  for (const sx of [-1, 1]) parts.push(rod(new Vector3(sx * (w / 2 - 0.04), 0.3, z - 0.45), new Vector3(sx * (w / 2 - 0.04), y + 0.3, z - 0.06), 0.022, PART.iron, 8))
  parts.push(box(w, 0.05, 0.4, 0, 0.3, z - 0.25, PART.iron))
  crest(parts, 0, Bm.receiverHeight - 0.05, z + 0.02, 0.09, { tube: 0.009 })
}

// THE WORK LAMP (Run 9): a brass hood on a bracket in front of the top
// beam, its bulb glowing (its light: config.pulley.workLamp, lights.js).
function workLamp(parts) {
  const U = config.pulley
  const y = U.workLamp.y
  const z = U.workLamp.z
  parts.push(rod(new Vector3(0, U.height - 0.02, 0.06), new Vector3(0, y + 0.16, z), 0.012, PART.brass, 8))
  parts.push(tag(new LatheGeometry([new Vector2(0.02, 0.16), new Vector2(0.05, 0.14), new Vector2(0.13, 0.03), new Vector2(0.15, 0), new Vector2(0.14, -0.005)], 20).translate(0, y, z), PART.brass))
  parts.push(tag(new SphereGeometry(0.05, 12, 8).translate(0, y - 0.01, z), PART.flame))
}
