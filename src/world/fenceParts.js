import { CatmullRomCurve3, CylinderGeometry, LatheGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3 } from 'three'
import { groundAt } from './ground.js'
import config from '../game.config.js'
import { PART, tag } from './switchboardParts.js'
import { ball, box, crest, cyl, scroll } from './ornate.js'
import { asPiece, finish, showIf } from './act2Parts.js'

// (Run 20) A SECTOR GATE'S FENCE, ONE draw (the pieces material: the
// machine family's look, its moving pieces in uPiece). (Run 21) It runs
// round its whole sector (levels/gates/fences.js): scene space is the
// world's, less its middle (fc.center: x, z; y is the world's own).
//  • brass posts about every 4 m on small carved stone feet (sunk a little
//    into the sand), each topped with a glass insulator (it glows while its
//    span is live) and a little brass finial: 1.6 m in all. Their fine
//    parts (the brass rings, the finial's ball, the strands' clips) are
//    drawn only within fences.fine (the pieces shader drops them post by
//    post past it: aShow −2, each its post's place in aPivot), so a far
//    post is a plain one and the fence stays under 45,000 vertices
//  • between the posts, 4 thin strands of soft light in the act's lamp
//    color (PART.strand), sagging a little; far off they swell a little
//    (uStrand) so they read as soft lines of light
//  • the brass gate arch with an ornate scrolled crest, its two barred
//    doors (they swing open inward once solved). No stool (Run 21: the
//    little jester sits on the sand).
// Pieces: 0 .. groups − 1 a fade group of spans (their strands and their
// posts' insulators: they fade from the arch round both ways), then the two
// doors (they turn about their hinges).
export const FENCE_PIECES = (groups) => ({ door: [groups, groups + 1] })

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
// fine parts of the post at (x, y, z): drawn only near it
const fineAt = (list, x, y, z) => showIf(asPiece(list, -1, { pivot: [x, y, z] }), -2, 0, 0)

export function buildFence(fc) {
  const C = config.fences
  const P = C.post
  const A = C.arch
  const parts = []
  const ox = fc.center.x
  const oz = fc.center.z
  const local = fc.posts.map((p) => ({ x: p.x - ox, y: p.y, z: p.z - oz, arch: p.arch }))
  // each post's fade group: the nearer to the arch of its spans'
  const groupOf = new Array(local.length).fill(-1)
  for (const sp of fc.spans) for (const k of [sp.a, sp.b]) groupOf[k] = groupOf[k] < 0 ? sp.group : Math.min(groupOf[k], sp.group)
  // THE POSTS (the arch's own two are its tall posts: below)
  local.forEach((p, j) => {
    if (p.arch) return
    const fy = p.y - P.sink
    parts.push(box(P.foot * 2, P.footHeight, P.foot * 2, p.x, fy + P.footHeight / 2, p.z, PART.stone))
    parts.push(tag(new CylinderGeometry(P.radius, P.radius * 1.15, P.height - P.footHeight + P.sink, 8, 1, true).translate(p.x, fy + P.footHeight + (P.height - P.footHeight + P.sink) / 2, p.z), PART.brass))
    const top = p.y + P.height
    // the glass insulator: a little ribbed bell (it glows while its span is live), then the finial
    const bell = new LatheGeometry([[0.012, 0], [P.insulator, 0.012], [P.insulator * 0.92, 0.04], [P.insulator * 0.7, 0.07], [0.014, 0.085]].map(([r, y]) => new Vector2(r, y)), 8).translate(p.x, top, p.z)
    parts.push(...asPiece([tag(bell, PART.lit)], Math.max(0, groupOf[j]), {}))
    parts.push(tag(new CylinderGeometry(0, P.finial * 0.32, P.finial * 0.9, 8, 1, true).translate(p.x, top + 0.085 + P.finial * 0.45, p.z), PART.polished))
    // near only: its brass rings and the finial's ball
    parts.push(
      ...fineAt(
        [
          tag(new TorusGeometry(P.radius * 1.35, 0.011, 3, 8).rotateX(Math.PI / 2).translate(p.x, fy + P.footHeight + 0.04, p.z), PART.polished),
          tag(new TorusGeometry(P.radius * 1.25, 0.011, 3, 8).rotateX(Math.PI / 2).translate(p.x, top - 0.02, p.z), PART.polished),
          ball(P.finial * 0.42, p.x, top + 0.09, p.z, PART.polished, 6),
        ],
        p.x,
        p.y,
        p.z,
      ),
    )
  })
  // THE STRANDS: four between each pair of posts, sagging a little; a brass clip at each post (near only)
  for (const sp of fc.spans) {
    const a = local[sp.a]
    const b = local[sp.b]
    // (Run 21) each strand follows the sand between its posts (its height over the sand, sagging a little): under a beam the sand is capped low, so the beam passes over
    const along = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => {
      const x = a.x + (b.x - a.x) * t
      const z = a.z + (b.z - a.z) * t
      return { x, z, g: Math.min(a.y + (b.y - a.y) * t, groundAt(x + ox, z + oz)), sag: C.sag * 4 * t * (1 - t) }
    })
    for (const h of C.strands) {
      const g = new TubeGeometry(new CatmullRomCurve3(along.map((q) => V3(q.x, q.g + h - q.sag, q.z))), 6, C.strandRadius, 3, false)
      parts.push(...asPiece([tag(g, PART.strand)], sp.group, {}))
      if (!a.arch && (h === C.strands[0] || h === C.strands[C.strands.length - 1])) parts.push(...fineAt([ball(C.strandRadius * 2.4, a.x, along[0].g + h, a.z, PART.polished, 4)], a.x, a.y, a.z)) // (its top and bottom strands' clips)
    }
  }
  // THE ARCH: two tall fluted posts on carved stone, a curved top beam, the scrolled crest
  const ap = local.filter((p) => p.arch)
  const first = ap[0]
  const last = ap[1]
  const mx = (first.x + last.x) / 2
  const mz = (first.z + last.z) / 2
  const hx = A.width / 2 + A.post
  for (const p of [first, last]) {
    const fy = p.y - P.sink
    parts.push(box(A.post * 4, P.footHeight + 0.08, A.post * 4, p.x, fy + (P.footHeight + 0.08) / 2, p.z, PART.stone))
    parts.push(box(A.post * 3, 0.05, A.post * 3, p.x, fy + P.footHeight + 0.105, p.z, PART.stone))
    parts.push(fluted(A.post, A.height - P.footHeight - 0.08 + P.sink, 10, 0.2, p.x, fy + P.footHeight + 0.13, p.z))
    parts.push(tag(new TorusGeometry(A.post * 1.3, 0.016, 6, 16).rotateX(Math.PI / 2).translate(p.x, p.y + A.height - 0.04, p.z), PART.polished))
    parts.push(ball(A.post * 1.25, p.x, p.y + A.height + 0.03, p.z, PART.polished, 12))
  }
  // the arch's own pieces are built about its middle, its width along x, then turned into the line
  const turn = Math.atan2(last.z - first.z, last.x - first.x)
  const ay = Math.min(first.y, last.y)
  const archParts = []
  const arc = new TorusGeometry(hx * 1.02, 0.028, 6, 24, Math.PI * 0.8).rotateZ(Math.PI * 0.1).scale(1, 0.32, 1).translate(0, ay + A.height - 0.31, 0)
  archParts.push(tag(arc, PART.brass))
  archParts.push(tag(new CylinderGeometry(0.02, 0.02, hx * 2, 10).rotateZ(Math.PI / 2).translate(0, ay + A.height - 0.08, 0), PART.polished))
  const cs = Math.min(A.crest * 0.42, (C.top - A.height - 0.06) * 0.75)
  crest(archParts, 0, ay + A.height + cs * 0.55, 0, cs, { tube: 0.009, part: PART.brass })
  for (const sx of [-1, 1]) scroll(archParts, sx * hx * 0.52, ay + A.height - 0.02, 0, cs * 0.7, { flip: sx, tube: 0.007, rot: Math.PI * 0.5 })
  // which way is into the sector (local −z, once turned): the doors swing that way
  const inX = -fc.arch.nx
  const inZ = -fc.arch.nz
  const into = -(inX * -Math.sin(turn) + inZ * Math.cos(turn)) >= 0 ? -1 : 1 // (its local z toward the inside)
  for (const g of archParts) parts.push(g.rotateY(-turn).translate(mx, 0, mz))
  // THE DOORS: barred brass leaves hung on the arch's posts, swinging into the sector once solved
  const D = FENCE_PIECES(fc.groups).door
  const leaf = A.width / 2 - 0.02
  const c = Math.cos(turn)
  const s = Math.sin(turn)
  ;[[-1, D[0]], [1, D[1]]].forEach(([sx, piece]) => {
    const hingeL = sx * (hx - A.post * 1.2) // along the arch (its local x)
    const g = []
    const x0 = hingeL - sx * 0.03
    const x1 = hingeL - sx * leaf
    const y = ay + 0.12
    for (const ry of [y, y + A.doorHeight * 0.55, y + A.doorHeight]) g.push(tag(new CylinderGeometry(0.014, 0.014, Math.abs(x1 - x0), 8).rotateZ(Math.PI / 2).translate((x0 + x1) / 2, ry, 0), PART.brass))
    for (let k = 0; k <= A.doorBars; k++) {
      const x = x0 + ((x1 - x0) * k) / A.doorBars
      g.push(tag(new CylinderGeometry(0.009, 0.009, A.doorHeight, 6).translate(x, y + A.doorHeight / 2, 0), PART.polished))
      g.push(tag(new CylinderGeometry(0, 0.016, 0.06, 6).translate(x, y + A.doorHeight + 0.04, 0), PART.polished))
    }
    g.push(tag(new TorusGeometry(leaf * 0.22, 0.008, 5, 18).translate((x0 + x1) / 2, y + A.doorHeight * 0.78, 0), PART.brass))
    for (const q of g) q.rotateY(-turn).translate(mx, 0, mz)
    const hx2 = mx + hingeL * c
    const hz2 = mz + hingeL * s
    parts.push(...asPiece(g, piece, { pivot: [hx2, 0, hz2], turn: [0, -into, 0] })) // (both leaves swing into the sector: the look turns them by +a and −a)
  })
  return finish(parts)
}
// (the tests) the highest point of a built fence over the sand at its middle (meters)
export function fenceTop(geo) {
  geo.computeBoundingBox()
  return geo.boundingBox.max.y
}
void SphereGeometry
