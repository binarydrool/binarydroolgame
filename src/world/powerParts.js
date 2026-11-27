import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three'
import config from '../game.config.js'
import { PART, tag } from './switchboardParts.js'
import { ball, box, crest, cyl, lantern, rivets, scroll, stoneBase } from './ornate.js'
import { asPiece, at, carveText, finish, showIf } from './act2Parts.js'
import { BYTES, DOTS, holesOf } from '../levels/runStone.js'
import { EQUATION, STONES } from '../levels/wingStone.js'
import { Vector3 } from 'three'

// THE POWER UPS' STONES (Run 16), each ONE draw (the pieces material:
// switchboardMaterials.js pieceMaterial), built once. Scene space: x left
// to right as you face it, y up from the sand, z toward you.
//  the Run Stone   a carved slab with a brass punched strip (TURN as holes,
//                  8 across, high bit on top), 3 carved dots, a round brass
//                  plate on the sand in front (a carved turning arrow, its 3
//                  turn lamps, its rim lit while you stand on it)
//  the Wing Stone  a carved slab: x + 0011 = 1010, a row of 4 small stones
//                  (lit = 1), and folded wings of light that unfold once solved
// SELECTS: Run Stone 0 the turns so far (bit i: turn i done), 1 on the
// plate, 2 done; Wing Stone 0 the stones' value (bit 3 − i: stone i), 1 solved.

const V3 = (x, y, z) => new Vector3(x, y, z)
export const RUN_SEL = { turns: 0, on: 1, done: 2 }
export const WING_SEL = { value: 0, solved: 1 }
export const WING_PIECES = (side, k) => side * config.wingStone.wing.feathers + k // a feather's piece (side 0 the left)

function slab(parts, S, h0 = 0.18) {
  stoneBase(parts, 0, 0, S.width + 0.22, S.depth + 0.22, h0)
  parts.push(box(S.width, S.height, S.depth, 0, h0 + S.height / 2, 0, PART.stone))
  // a carved cornice and a brass crest on top
  parts.push(box(S.width + 0.08, 0.07, S.depth + 0.08, 0, h0 + S.height + 0.035, 0, PART.stone))
  crest(parts, 0, h0 + S.height + 0.1, S.depth / 2 - 0.04, 0.12, { tube: 0.008 })
  for (const sx of [-1, 1]) scroll(parts, sx * (S.width / 2 - 0.1), h0 + S.height - 0.12, S.depth / 2 + 0.01, 0.07, { flip: sx, tube: 0.007, rot: Math.PI * 0.5 })
  return h0
}

export function buildRunStone(lay) {
  const S = config.runStone
  const parts = []
  const h0 = slab(parts, S.slab)
  const T = S.strip
  const face = S.slab.depth / 2
  const top = T.y + 3.5 * T.pitch // bit 0's hole (the high bit, on top)
  const x0 = -(BYTES.length - 1) * T.gap * 0.5 - 0.13
  const w = (BYTES.length - 1) * T.gap + 0.16
  // the brass strip on its riveted frame
  parts.push(box(w, 8 * T.pitch + 0.06, 0.012, x0 + (BYTES.length - 1) * T.gap * 0.5, T.y, face + 0.006, PART.brass))
  for (const sy of [-1, 1]) parts.push(box(w + 0.04, 0.018, 0.02, x0 + (BYTES.length - 1) * T.gap * 0.5, T.y + sy * (4 * T.pitch + 0.035), face + 0.01, PART.polished))
  rivets(parts, V3(x0 - 0.06, T.y + 4 * T.pitch + 0.035, face + 0.02), V3(x0 + w - 0.1, T.y + 4 * T.pitch + 0.035, face + 0.02), 5, 0.007, V3(0, 0, 1))
  BYTES.forEach((b, j) => {
    const x = x0 + j * T.gap
    holesOf(b).forEach((hole, i) => {
      const y = top - i * T.pitch
      if (hole) {
        // a punched hole: dark, or lit from behind once done
        parts.push(...showIf([tag(new CylinderGeometry(T.hole, T.hole, 0.004, 14).rotateX(Math.PI / 2).translate(x, y, face + 0.013), PART.slot)], RUN_SEL.done, 0, 0))
        parts.push(...showIf([tag(new CylinderGeometry(T.hole, T.hole, 0.004, 14).rotateX(Math.PI / 2).translate(x, y, face + 0.013), PART.lamp)], RUN_SEL.done, 0, 1))
      } else parts.push(tag(new TorusGeometry(T.hole * 0.45, 0.002, 4, 10).translate(x, y, face + 0.013), PART.carve)) // (an unpunched spot: a faint mark)
    })
  })
  // the 3 carved dots after the word
  for (let d = 0; d < DOTS; d++) parts.push(ball(0.032, x0 + (BYTES.length - 1) * T.gap + 0.2 + d * 0.085, T.y, face + 0.004, PART.engrave, 12))
  // the round brass plate on the sand in front: a carved turning arrow, its 3 turn lamps, its rim lit while you stand on it
  const P = S.plate
  const pz = P.z
  parts.push(cyl(P.radius, P.radius + 0.02, 0.035, 0, 0.0175, pz, PART.brass, 40))
  parts.push(tag(new TorusGeometry(P.radius, 0.018, 6, 48).rotateX(Math.PI / 2).translate(0, 0.035, pz), PART.polished))
  parts.push(...showIf([tag(new TorusGeometry(P.radius - 0.05, 0.022, 6, 48).rotateX(Math.PI / 2).translate(0, 0.04, pz), PART.lamp)], RUN_SEL.on, 0, 1))
  parts.push(tag(new TorusGeometry(P.radius * 0.55, 0.018, 4, 36, Math.PI * 1.65).rotateX(Math.PI / 2).translate(0, 0.036, pz), PART.engrave))
  // the arrow's head at the arc's end
  const ea = Math.PI * 1.65
  const ex = Math.cos(ea) * P.radius * 0.55
  const ez = -Math.sin(ea) * P.radius * 0.55
  for (const s of carveText('>', 0.14, 0.022, PART.engrave, 0.01)) parts.push(s.rotateX(-Math.PI / 2).rotateY(ea + Math.PI / 2).translate(ex, 0.038, pz + ez))
  for (let d = 0; d < DOTS; d++) {
    const a = Math.PI * 0.5 + (d - 1) * 0.5
    const x = Math.cos(a) * P.radius * 0.78
    const z = pz + Math.sin(a) * P.radius * 0.78
    parts.push(...showIf([tag(new SphereGeometry(0.05, 12, 8).scale(1, 0.5, 1).translate(x, 0.04, z), PART.lamp)], RUN_SEL.turns, 1, d))
    parts.push(...showIf([tag(new SphereGeometry(0.05, 12, 8).scale(1, 0.5, 1).translate(x, 0.04, z), PART.lit)], RUN_SEL.turns, 2, d))
  }
  for (const l of lay.lanterns) lantern(parts, l.lx, l.y - lay.center.y, l.lz)
  void h0
  return finish(parts)
}

export function buildWingStone(lay) {
  const S = config.wingStone
  const parts = []
  const h0 = slab(parts, S.slab)
  const face = S.slab.depth / 2
  const top = h0 + S.slab.height
  // the carved equation
  parts.push(...at(carveText(EQUATION, S.text, S.text * 0.17), 0, top - 0.32, face + 0.002))
  // x = and its row of 4 small stones (lit = 1)
  const St = S.stones
  parts.push(...at(carveText('x=', S.text, S.text * 0.17), lay.stoneX(0) - 0.24, St.y, face + 0.002))
  for (let i = 0; i < STONES; i++) {
    const x = lay.stoneX(i)
    const bit = STONES - 1 - i
    parts.push(tag(new TorusGeometry(St.radius + 0.012, 0.009, 6, 20).translate(x, St.y, face + 0.008), PART.polished))
    parts.push(...showIf([tag(new SphereGeometry(St.radius, 16, 10).scale(1, 1, 0.55).translate(x, St.y, face + 0.01), PART.lamp)], WING_SEL.value, 1, bit))
    parts.push(...showIf([tag(new SphereGeometry(St.radius, 16, 10).scale(1, 1, 0.55).translate(x, St.y, face + 0.01), PART.stone)], WING_SEL.value, 2, bit))
  }
  // the wings of light: feathers folded up behind the slab's shoulders, shown and unfolding once solved
  const W = S.wing
  for (let side = 0; side < 2; side++) {
    const sx = side ? 1 : -1
    const px = sx * (S.slab.width / 2 - 0.08)
    const py = top - 0.2
    const pz = -face - 0.03
    for (let k = 0; k < W.feathers; k++) {
      const len = W.length * (1 - k * 0.12)
      const g = [tag(new SphereGeometry(0.5, 12, 6).scale(0.09 - k * 0.008, len, 0.012).translate(0, len / 2, 0).translate(px, py, pz - k * 0.004), PART.lit)]
      g.push(tag(new CylinderGeometry(0.008, 0.004, len * 0.9, 5).translate(0, len * 0.45, 0.004).translate(px, py, pz - k * 0.004), PART.polished))
      parts.push(...showIf(asPiece(g, WING_PIECES(side, k), { pivot: [px, py, pz], turn: [0, 0, 1] }), WING_SEL.solved, 0, 1))
    }
    parts.push(ball(0.045, px, py, pz, PART.polished, 12))
  }
  for (const l of lay.lanterns) lantern(parts, l.lx, l.y - lay.center.y, l.lz)
  return finish(parts)
}
