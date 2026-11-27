// THE GATE'S DRAWS AND VERTICES (Run 18's speed pass; Run 21: Run 20 against Run 21), run by hand:
//   node tools/gate-counts.mjs
// Builds the Gate's pieces in Node (bundled with rolldown, as the shader
// check does), then counts, from the landing spot facing north, south and
// toward the Workbench (late game: every band, the processor, the cradle,
// the receiver shown), each draw the GPU is handed (frustum culled by its
// bounding sphere, like three.js) and its vertices (the vertex shader runs
// on all of a draw's vertices; instanced: × the instances). (Run 21)
// "before" is Run 20's (the processor's and the Workbench's fine parts in
// their one draw, every vertex shaded at any distance; the binary rain at
// its full count; the ring fences of Light Jars and Loops within 70 m, at
// Run 20's 22,176 vertices each), "after" this run's (the fine parts their
// own draw only within gateLod.fine, the rain at high's share, the wedge
// fences within 150 m of their wedge (every sector open: the late game),
// the Gate's 3 crystal braziers, the halos' and the shafts' draws).
// Nothing here is used by the game.
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const ROOT = path.resolve(import.meta.dirname, '..')
const OUT = path.join(ROOT, '.cache', 'gate-counts')
const entry = path.join(OUT, 'entry.mjs')
fs.mkdirSync(OUT, { recursive: true })
fs.writeFileSync(
  entry,
  `
export { makeGateKit } from '${ROOT}/src/world/gateKits.js'
export { buildGateRing } from '${ROOT}/src/world/act5Parts.js'
export { ruinsGeometry, rocksGeometry, grassGeometry } from '${ROOT}/src/world/Furniture.jsx'
export { obelisk } from '${ROOT}/src/world/Crystals.jsx'
export { PROP_SHAPES } from '${ROOT}/src/world/Props.jsx'
export { FENCED, fenceAt } from '${ROOT}/src/levels/gates/fences.js'
export { buildFence } from '${ROOT}/src/world/fenceParts.js'
export { installPlan, haloList, shaftList } from '${ROOT}/src/world/installs.js'
export { installGeometry } from '${ROOT}/src/world/installParts.js'
export { splitByPart, FINE_PARTS } from '${ROOT}/src/world/splitGeo.js'
export { buildRabbit, buildJester } from '${ROOT}/src/world/critterParts.js'
export { crystalPlan } from '${ROOT}/src/world/crystals.js'
export { FURNITURE } from '${ROOT}/src/world/furniture.js'
export { allBeamLegs } from '${ROOT}/src/beam/legs.js'
export { branchLayouts, LAST } from '${ROOT}/src/beam/branch.js'
export { makeSectors } from '${ROOT}/src/sectors/sectors.js'
export { workbenchLayout } from '${ROOT}/src/levels/powerLayout.js'
export { default as config } from '${ROOT}/src/game.config.js'
${fs.existsSync(path.join(ROOT, 'src/world/props.js')) ? `export { propPlan } from '${ROOT}/src/world/props.js'` : 'export const propPlan = null'}
`,
)
const FIBER_ESM = pathToFileURL(path.join(ROOT, 'node_modules/@react-three/fiber/dist/react-three-fiber.esm.js')).href
const { rolldown } = await import('rolldown')
const bundle = await rolldown({
  input: { entry },
  platform: 'node',
  logLevel: 'silent',
  resolve: { mainFields: ['module', 'main'], conditionNames: ['import', 'module', 'default'] },
  external: (id) => !id.startsWith('.') && !path.isAbsolute(id) && !id.startsWith('\0') && !/^(@react-three\/|maath|n8ao)/.test(id),
  plugins: [
    { name: 'fiber-esm', resolveId: (id) => (id === '@react-three/fiber' ? { id: FIBER_ESM, external: 'absolute' } : null) },
    { name: 'stub-files', load: (id) => (/\.(png|jpe?g|glb|gltf|css|svg|txt|woff2?)$/.test(id) ? 'export default "stub"' : null) },
  ],
})
await bundle.write({ dir: OUT, format: 'esm', entryFileNames: '[name].mjs', chunkFileNames: '[name]-[hash].mjs' })
await bundle.close()
globalThis.self ??= globalThis
const THREE = await import('three')
const M = await import(pathToFileURL(path.join(OUT, 'entry.mjs')).href)
const { config } = M
const { CylinderGeometry, TorusGeometry, BoxGeometry, SphereGeometry, PlaneGeometry, PerspectiveCamera, Frustum, Matrix4, Sphere, Vector3 } = THREE

const verts = (g) => g.attributes.position.count
const tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3
const sphereOf = (g, x = 0, y = 0, z = 0, yaw = 0) => {
  g.computeBoundingSphere()
  const s = g.boundingSphere.clone()
  const c = s.center
  const cx = Math.cos(yaw) * c.x + Math.sin(yaw) * c.z
  const cz = -Math.sin(yaw) * c.x + Math.cos(yaw) * c.z
  return new Sphere(new Vector3(cx + x, c.y + y, cz + z), s.radius)
}
// the fine parts the pieces shader drops past gateLod.fine (lamps 3, carved 5, engraved 6, lit glass 19)
const fineTris = (g) => {
  const part = g.attributes.aPart.array
  const idx = g.index.array
  let n = 0
  for (let i = 0; i < idx.length; i += 3) {
    const p = Math.round(part[idx[i]])
    if (p === 3 || p === 5 || p === 6 || p === 19) n++
  }
  return n
}

// what stands at the Gate
const sectors = M.makeSectors()
const legs = M.allBeamLegs()
const plan = M.crystalPlan(sectors, legs)
const gateCrystals = plan.crystals.filter((c) => Math.hypot(c.x, c.z) < 40)
const ob = M.obelisk()
const kits = Object.fromEntries(['processor', 'workbench', 'cradle'].map((k) => [k, M.makeGateKit(k)]))
const lays = M.branchLayouts(sectors)
const ringLay = lays.stops[M.LAST] // (and lays: the machines' places)
const newRing = M.buildGateRing(ringLay)
// Run 17's ring: two brass tori, an open glass band, a polished torus, 12 posts and 12 balls
const R = config.gateReceiver
const oldRing = { v: 2 * verts(new TorusGeometry(R.radius, 0.035, 8, 96)) + verts(new CylinderGeometry(R.radius, R.radius, 0.16, 96, 1, true)) + verts(new TorusGeometry(R.radius + 0.01, 0.01, 6, 96)) + 12 * (verts(new BoxGeometry(1, 1, 1)) + verts(new SphereGeometry(1, 8, 6))) }
const ruins = M.ruinsGeometry(M.FURNITURE.ruins)
const grass = M.grassGeometry()
const rocks = M.rocksGeometry()
const G = config.world.gate
const column = new CylinderGeometry(G.radius, G.radius, G.height, 96, 24, true).translate(0, G.height / 2, 0)
const bandsShell = new CylinderGeometry(config.gateBands.radius, config.gateBands.radius, 106 - 0.5, 48, 1, true).translate(0, 53, 0)
const binaryN = config.world.binary.columns
const props = M.propPlan ? M.propPlan(plan.clusters) : null // (Run 21: with the crystal clusters, as the game plans them: the plan keeps its first call)

// the draws at the Gate (late game): { name, v (vertices handed over), t (triangles), sphere (null: never culled), near (drawn within m of `at`), at, fine }
const split = Object.fromEntries(['processor', 'workbench'].map((k) => [k, M.splitByPart(kits[k].geo, (p) => M.FINE_PARTS.has(p))]))
const fences = M.FENCED.map((k) => {
  const fc = M.fenceAt(k)
  const g = M.buildFence(fc)
  g.computeBoundingSphere()
  return { k, fc, v: verts(g), t: tris(g), sphere: new Sphere(new Vector3(g.boundingSphere.center.x + fc.center.x, g.boundingSphere.center.y, g.boundingSphere.center.z + fc.center.z), g.boundingSphere.radius) }
})
const wedgeDist = (b, x, z) => Math.max(0, b.lo - (x * b.c0 + z * b.s0), b.lo + (x * b.c1 + z * b.s1), b.rIn - Math.hypot(x, z), Math.hypot(x, z) - b.rOut)
const inst = M.installPlan().list
const halos = M.haloList()
const shafts = M.shaftList()
function draws(after, cam) {
  const L = config.gateLod
  const list = []
  const add = (name, v, t, sphere, extra = {}) => list.push({ name, v, t, sphere, ...extra })
  add('sand', 201 * 201, 200 * 200 * 2, null)
  add('the Gate column', verts(column), tris(column), sphereOf(column))
  const bn = Math.round(binaryN * (after ? config.qualityLevels.high.binary : 1))
  add('binary rain', 4 * bn, 2 * bn, new Sphere(new Vector3(0, config.world.binary.height / 2, 0), Math.hypot(G.radius + 6.4, config.world.binary.height / 2 + 1)))
  add('crystals (all instances)', verts(ob) * plan.crystals.length, tris(ob) * plan.crystals.length, null)
  add('grass (the Gate and the scatter)', 10 * grass.userData.total, 8 * grass.userData.total, null)
  add('rocks (the Gate and the scatter)', verts(rocks) * rocks.userData.total, tris(rocks) * rocks.userData.total, null)
  add('the sunken ruins', verts(ruins), tris(ruins), sphereOf(ruins))
  for (const [k, kit] of Object.entries(kits)) {
    const o = kit.origin
    const lod = k === 'processor' || k === 'workbench'
    if (after && lod) {
      add(`the ${k}`, verts(split[k][1]), tris(split[k][1]), sphereOf(split[k][1], o.x, o.y, o.z, kit.lay.turn), { near: L.machine, at: kit.near ?? o })
      add(`the ${k}'s fine parts`, verts(split[k][0]), tris(split[k][0]), sphereOf(split[k][0], o.x, o.y, o.z, kit.lay.turn), { near: L.fine, at: o })
    } else add(`the ${k}`, verts(kit.geo), tris(kit.geo), sphereOf(kit.geo, o.x, o.y, o.z, kit.lay.turn), { near: lod ? L.machine : config.performance.cheapRange, at: kit.near ?? o, fine: lod ? { m: L.fine, t: fineTris(kit.geo), at: o } : null })
  }
  add("the Gate's receiver ring", verts(newRing), tris(newRing), sphereOf(newRing))
  if (!after) {
    // Run 20's ring fences: 22,176 vertices each, drawn within 70 m of the machine's middle (Light Jars and Loops at the Gate)
    for (const f of fences) if (['J', 'Lp'].includes(f.k)) add(`the ${f.k} ring fence (Run 20)`, 22176, 22176 * 1.6, new Sphere(new Vector3(lays.stops[f.k].center.x, 1, lays.stops[f.k].center.z), 8), { near: 70, at: lays.stops[f.k].center })
  } else {
    for (const f of fences) if (wedgeDist(f.fc.closed, cam.position.x, cam.position.z) < config.fences.openRange) add(`the ${f.k} wedge fence (open: the late game)`, f.v, f.t, f.sphere)
    const R2 = config.installs.range ** 2
    const byKind = {}
    for (const q of inst) if ((q.x - cam.position.x) ** 2 + (q.z - cam.position.z) ** 2 < R2) byKind[q.kind] = (byKind[q.kind] ?? 0) + 1
    for (const [k, n] of Object.entries(byKind)) {
      const g = M.installGeometry(k)
      add(`installations: ${k} × ${n}`, verts(g) * n, tris(g) * n, null)
    }
    add(`installations' halos (${halos.n})`, 4 * halos.n, 2 * halos.n, null)
    add(`installations' shafts (${shafts.n})`, 19 * 7 * shafts.n, 18 * 6 * 2 * shafts.n, null)
  }
  return list
}

const W = 2100
const H = 1313
function view(name, yawDeg) {
  const cam = new PerspectiveCamera(config.player.fov, W / H, 0.05, 400)
  cam.position.set(0, config.player.eyeHeight, config.player.startDistance)
  cam.rotation.order = 'YXZ'
  cam.rotation.y = (-yawDeg * Math.PI) / 180 // bearing clockwise from north
  cam.updateMatrixWorld()
  const f = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
  const out = {}
  for (const after of [false, true]) {
    let d = 0
    let v = 0
    let t = 0
    const rows = []
    for (const x of draws(after, cam)) {
      if (x.near && Math.hypot(cam.position.x - x.at.x, cam.position.z - x.at.z) > x.near) continue
      if (x.sphere && !f.intersectsSphere(x.sphere)) continue
      let tt = x.t
      if (x.fine && Math.hypot(cam.position.x - x.fine.at.x, cam.position.z - x.fine.at.z) > x.fine.m) tt -= x.fine.t
      d++
      v += x.v
      t += tt
      rows.push(`${x.name}: ${x.v} v`)
    }
    out[after ? 'after' : 'before'] = { draws: d, vertices: v, triangles: Math.round(t), rows }
  }
  console.log(`\n${name}`)
  for (const k of ['before', 'after']) console.log(`  ${k}: ${out[k].draws} draws, ${out[k].vertices.toLocaleString()} vertices, ${out[k].triangles.toLocaleString()} triangles that can reach the screen`)
  return out
}
console.log('THE GATE, from the landing spot (late game, every sector open), its own draws plus the sand: Run 20 (before) and Run 21 (after)')
const O = config.world.gate.octaves
const calls = (o) => 2 * Math.ceil(o[0]) + 2 * Math.ceil(o[1]) + Math.ceil(o[2])
console.log(`the column's clouds per pixel at high: before ${calls([3, 3, 4])} noise calls, after ${calls(O.high)} (medium ${calls(O.medium)}, low ${calls(O.low)}); twice that in the seam's blend at its back`)
const views = [view('facing north', 0), view('facing south', 180), view('facing the Workbench', 232)]
console.log('\nper draw (facing north, before):\n  ' + views[0].before.rows.join('\n  '))
console.log('\nper draw (facing north, after):\n  ' + views[0].after.rows.join('\n  '))
const fineAll = ['processor', 'workbench'].map((k) => `${k}: ${verts(kits[k].geo)} v, ${fineTris(kits[k].geo)} of ${tris(kits[k].geo)} triangles fine`)
console.log('\nthe fine parts (dropped past ' + config.gateLod.fine + ' m):\n  ' + fineAll.join('\n  '))
if (props) {
  console.log('\nprops within 70 m of the landing spot: ' + props.counts(0, config.player.startDistance))
  // Run 18's new draws at the landing spot: the props there (each kind one draw), the rabbit, the jester
  const R2 = config.elements.range ** 2
  const near = Object.values(props.kinds).map((k) => ({ name: k.name, n: k.list.filter((p) => p.x * p.x + (p.z - config.player.startDistance) ** 2 < R2).length })).filter((k) => k.n > 0)
  let v = 0
  const rows = []
  for (const k of near) {
    const S = M.PROP_SHAPES[k.name]
    const per = S ? verts(S.make()) : 18
    v += per * k.n
    rows.push(`${k.name}: ${k.n} × ${per} v`)
  }
  const rv = verts(M.buildRabbit())
  const jv = verts(M.buildJester())
  console.log(`Run 18's new draws there: ${near.length + 2} (${rows.join(', ')}; the rabbit ${rv} v; the jester ${jv} v): ${(v + rv + jv).toLocaleString()} vertices`)
}
fs.rmSync(OUT, { recursive: true, force: true })
