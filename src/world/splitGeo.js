import { BufferAttribute, BufferGeometry } from 'three'

// (Run 21) A merged machine geometry split in two by its triangles' part
// (aPart): the triangles `keep(part)` picks, and the rest, each compacted to
// only the vertices it uses (every attribute copied). The Gate's processor
// and Workbench draw their body always (within gateLod.machine) and their
// fine parts (lamps, carved and engraved digits, lit glass) as a second
// draw only within gateLod.fine: far away the GPU is never handed them (the
// pieces shader's uFine only dropped them after their vertices were shaded).
export const FINE_PARTS = new Set([3, 5, 6, 19])
export function splitByPart(geo, keep) {
  const part = geo.attributes.aPart.array
  const idx = geo.index.array
  const a = []
  const b = []
  for (let i = 0; i < idx.length; i += 3) (keep(Math.round(part[idx[i]])) ? a : b).push(idx[i], idx[i + 1], idx[i + 2])
  return [compact(geo, a), compact(geo, b)]
}
function compact(geo, tris) {
  const map = new Int32Array(geo.attributes.position.count).fill(-1)
  let n = 0
  const index = new Uint32Array(tris.length)
  for (let i = 0; i < tris.length; i++) {
    const v = tris[i]
    if (map[v] < 0) map[v] = n++
    index[i] = map[v]
  }
  const out = new BufferGeometry()
  for (const [name, attr] of Object.entries(geo.attributes)) {
    const k = attr.itemSize
    const src = attr.array
    const dst = new src.constructor(Math.max(1, n) * k)
    for (let v = 0; v < map.length; v++) {
      const w = map[v]
      if (w < 0) continue
      for (let j = 0; j < k; j++) dst[w * k + j] = src[v * k + j]
    }
    out.setAttribute(name, new BufferAttribute(dst, k, attr.normalized))
  }
  out.setIndex(new BufferAttribute(n > 65535 ? index : new Uint16Array(index), 1))
  out.computeBoundingSphere()
  return out
}
