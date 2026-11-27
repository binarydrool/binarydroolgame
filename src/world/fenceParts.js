import { CylinderGeometry, LatheGeometry, QuadraticBezierCurve3, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3 } from 'three'
import config from '../game.config.js'
import { PART, tag } from './switchboardParts.js'
import { ball, box, crest, cyl, scroll } from './ornate.js'
import { asPiece, finish } from './act2Parts.js'

// (Run 20) A SECTOR GATE'S FENCE, ONE draw (the pieces material: the
// machine family's look, its moving pieces in uPiece). Scene space: the
// fence's own frame (its sector machine's), its middle at the origin,
// +z toward the arch, y up from the sand at the middle.
//  • fluted brass posts about every 2.5 m on small carved stone feet (sunk
//    a little into the sand), each topped with a glass insulator (it glows
//    while its span is live) and a little brass finial
//  • between the posts, 4 thin strands of soft light in the act's lamp
//    color (PART.strand), sagging a little, clipped to the posts
//  • on the arch side: a brass gate arch with an ornate scrolled crest, its
//    two barred doors (they swing open inward once solved), and the little
//    jester's wooden stool beside it
// Pieces: 0 .. spans − 1 a span's strands and its posts' insulators (glow:
// they fade post by post), then the two doors (they turn about their hinges).
export const FENCE_PIECES = (spans) => ({ door: [spans, spans + 1] })

const V3 = (x, y, z) => new Vector3(x, y, z)
// a fluted brass column (its flutes cut in by `depth` of its radius)
function fluted(r, h, flutes, depth, x, y, z, part = PART.brass) {
  const g = new CylinderGeometry(r, r, h, flutes * 2, 3)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i)
    const pz = p.getZ(i)
    const a = Math.atan2(pz, px)
    const rr = Math.hypot(px, pz)
    if (rr < 1e-5) continue
    const k = 1 - depth * 0.5 * (1 + Math.cos(a * flutes))
    p.setX(i, (px / rr) * r * k)
    p.setZ(i, (pz / rr) * r * k)
  }
  g.computeVertexNormals()
  return tag(g.translate(x, y + h / 2, z), part)
}

export function buildFence(fc) {
  const C = config.fences
  const P = C.post
  const A = C.arch
  const parts = []
  const y0 = fc.center.y
  const local = fc.posts.map((p) => ({ x: p.lx, y: p.y - y0, z: p.lz, arch: p.arch }))
  const spanOf = (j) => Math.min(j, fc.spans - 1)
  // THE POSTS (the arch's own two are its tall posts: below)
  local.forEach((p, j) => {
    if (p.arch) return
    const fy = p.y - P.sink
    parts.push(box(P.foot * 2, P.footHeight, P.foot * 2, p.x, fy + P.footHeight / 2, p.z, PART.stone))
    parts.push(box(P.foot * 1.55, 0.05, P.foot * 1.55, p.x, fy + P.footHeight + 0.025, p.z, PART.stone))
    parts.push(tag(new TorusGeometry(P.radius * 1.35, 0.012, 5, 14).rotateX(Math.PI / 2).translate(p.x, fy + P.footHeight + 0.06, p.z), PART.polished))
    parts.push(fluted(P.radius, P.height - P.footHeight - 0.05 + P.sink, P.flutes, 0.22, p.x, fy + P.footHeight + 0.05, p.z))
    const top = p.y + P.height
    parts.push(tag(new TorusGeometry(P.radius * 1.25, 0.012, 5, 14).rotateX(Math.PI / 2).translate(p.x, top - 0.02, p.z), PART.polished))
    // the glass insulator: a little ribbed bell (it glows while its span is live), then the finial
    const bell = new LatheGeometry([[0.012, 0], [P.insulator, 0.012], [P.insulator * 0.9, 0.035], [P.insulator * 1.05, 0.05], [P.insulator * 0.7, 0.075], [0.014, 0.09]].map(([r, y]) => new Vector2(r, y)), 14).translate(p.x, top, p.z)
    parts.push(...asPiece([tag(bell, PART.lit)], spanOf(j), {}))
    parts.push(cyl(0.012, 0.016, 0.03, p.x, top + 0.1, p.z, PART.polished, 8))
    parts.push(ball(P.finial * 0.5, p.x, top + 0.13, p.z, PART.polished, 10))
    parts.push(tag(new CylinderGeometry(0, P.finial * 0.32, P.finial * 0.9, 8).translate(p.x, top + 0.13 + P.finial * 0.6, p.z), PART.polished))
  })
  // THE STRANDS: four between each pair of posts, sagging a little; a brass clip at each post
  for (let i = 0; i < fc.spans; i++) {
    const a = local[i]
    const b = local[i + 1]
    for (const h of C.strands) {
      const pa = V3(a.x, a.y + h, a.z)
      const pb = V3(b.x, b.y + h, b.z)
      const mid = pa.clone().add(pb).multiplyScalar(0.5)
      mid.y -= C.sag * 2
      const g = new TubeGeometry(new QuadraticBezierCurve3(pa, mid, pb), 8, C.strandRadius, 5, false)
      parts.push(...asPiece([tag(g, PART.strand)], i, {}))
      if (!a.arch) parts.push(ball(C.strandRadius * 2.4, a.x, a.y + h, a.z, PART.polished, 6))
    }
  }
  // THE ARCH: two tall fluted posts on carved stone, a curved top beam, the scrolled crest
  const first = local[0]
  const last = local[local.length - 1]
  const archZ = (first.z + last.z) / 2
  const hx = A.width / 2 + A.post
  for (const p of [first, last]) {
    const fy = p.y - P.sink
    parts.push(box(A.post * 4, P.footHeight + 0.08, A.post * 4, p.x, fy + (P.footHeight + 0.08) / 2, p.z, PART.stone))
    parts.push(box(A.post * 3, 0.05, A.post * 3, p.x, fy + P.footHeight + 0.105, p.z, PART.stone))
    parts.push(fluted(A.post, A.height - P.footHeight - 0.08 + P.sink, 10, 0.2, p.x, fy + P.footHeight + 0.13, p.z))
    parts.push(tag(new TorusGeometry(A.post * 1.3, 0.016, 6, 16).rotateX(Math.PI / 2).translate(p.x, p.y + A.height - 0.04, p.z), PART.polished))
    parts.push(ball(A.post * 1.25, p.x, p.y + A.height + 0.03, p.z, PART.polished, 12))
  }
  const ay = first.y
  // the top beam: a shallow brass arc between the posts, and a straight bar under it
  const arc = new TorusGeometry(hx * 1.02, 0.028, 6, 24, Math.PI * 0.8).rotateZ(Math.PI * 0.1).scale(1, 0.32, 1).translate(0, ay + A.height - 0.31, archZ)
  parts.push(tag(arc, PART.brass))
  parts.push(tag(new CylinderGeometry(0.02, 0.02, hx * 2, 10).rotateZ(Math.PI / 2).translate(0, ay + A.height - 0.08, archZ), PART.polished))
  // the scrolled crest (kept under fences.top)
  const cs = Math.min(A.crest * 0.42, (C.top - A.height - 0.06) * 0.75)
  crest(parts, 0, ay + A.height + cs * 0.55, archZ, cs, { tube: 0.009, part: PART.brass })
  for (const sx of [-1, 1]) scroll(parts, sx * hx * 0.52, ay + A.height - 0.02, archZ, cs * 0.7, { flip: sx, tube: 0.007, rot: Math.PI * 0.5 })
  // THE DOORS: barred brass leaves hung on the arch's posts, swinging inward (−z) once solved
  const D = FENCE_PIECES(fc.spans).door
  const leaf = A.width / 2 - 0.02
  ;[[-1, first.x < last.x ? first : last, D[0]], [1, first.x < last.x ? last : first, D[1]]].forEach(([sx, post, piece]) => {
    const hingeX = post.x - sx * A.post * 0.2
    const g = []
    const x0 = hingeX - sx * 0.03
    const x1 = hingeX - sx * leaf
    const y = ay + 0.12
    for (const ry of [y, y + A.doorHeight * 0.55, y + A.doorHeight]) g.push(tag(new CylinderGeometry(0.014, 0.014, Math.abs(x1 - x0), 8).rotateZ(Math.PI / 2).translate((x0 + x1) / 2, ry, archZ), PART.brass))
    for (let k = 0; k <= A.doorBars; k++) {
      const x = x0 + ((x1 - x0) * k) / A.doorBars
      g.push(tag(new CylinderGeometry(0.009, 0.009, A.doorHeight, 6).translate(x, y + A.doorHeight / 2, archZ), PART.polished))
      g.push(tag(new CylinderGeometry(0, 0.016, 0.06, 6).translate(x, y + A.doorHeight + 0.04, archZ), PART.polished))
    }
    g.push(tag(new TorusGeometry(leaf * 0.22, 0.008, 5, 18).translate((x0 + x1) / 2, y + A.doorHeight * 0.78, archZ), PART.brass))
    parts.push(...asPiece(g, piece, { pivot: [hingeX, 0, archZ], turn: [0, 1, 0] }))
  })
  // THE LITTLE JESTER'S STOOL (wood, three legs) beside the arch
  const S = C.stool
  const st = { x: fc.stool.lx, y: fc.stool.y - y0, z: fc.stool.lz }
  parts.push(tag(new CylinderGeometry(0.17, 0.16, 0.05, 16).translate(st.x, st.y + S.height - 0.025, st.z), PART.wood))
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2
    const g = new CylinderGeometry(0.018, 0.022, S.height, 6).translate(0, S.height / 2, 0).rotateZ(Math.cos(a) * 0.12).rotateX(-Math.sin(a) * 0.12)
    parts.push(tag(g.translate(st.x + Math.cos(a) * 0.11, st.y - 0.02, st.z + Math.sin(a) * 0.11), PART.wood))
  }
  return finish(parts)
}
// (the tests) the highest point of a built fence over the sand at its middle (meters)
export function fenceTop(geo) {
  geo.computeBoundingBox()
  return geo.boundingBox.max.y
}
void SphereGeometry
