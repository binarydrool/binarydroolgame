// THE GATE'S DRAWS AND VERTICES (Run 18's speed pass), run by hand:
//   node tools/gate-counts.mjs
// Builds the Gate's pieces in Node (bundled with rolldown, as the shader
// check does), then counts, from the landing spot facing north, south and
// toward the Workbench (late game: every band, the processor, the cradle,
// the receiver shown), each draw the GPU is handed (frustum culled by its
// bounding sphere, like three.js) and its vertices (the vertex shader runs
// on all of a draw's vertices; instanced: × the instances). "before" is
// Run 17's rules (the bands' shell, the Workbench and processor to 70 m
// with every part, the binary rain never culled, the old receiver ring),
// "after" this run's. Nothing here is used by the game.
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
const ringLay = lays.stops[M.LAST]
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
const props = M.propPlan ? M.propPlan() : null

// the draws at the Gate (late game): { name, v (vertices handed over), t (triangles), sphere (null: never culled), near (drawn within m of `at`), at, fine }
function draws(after) {
  const L = config.gateLod
  const list = []
  const add = (name, v, t, sphere, extra = {}) => list.push({ name, v, t, sphere, ...extra })
  add('sand', 201 * 201, 200 * 200 * 2, null)
  add('the Gate column', verts(column), tris(column), sphereOf(column))
  if (!after) add("the bands' shell", verts(bandsShell), tris(bandsShell), null)
  add('binary rain', 4 * binaryN, 2 * binaryN, after ? new Sphere(new Vector3(0, config.world.binary.height / 2, 0), Math.hypot(G.radius + 6.4, config.world.binary.height / 2 + 1)) : null)
  add('crystals (all instances)', verts(ob) * plan.crystals.length, tris(ob) * plan.crystals.length, null)
  add('grass (the Gate and the scatter)', 10 * grass.userData.total, 8 * grass.userData.total, null)
  add('rocks (the Gate and the scatter)', verts(rocks) * rocks.userData.total, tris(rocks) * rocks.userData.total, null)
  add('the sunken ruins', verts(ruins), tris(ruins), sphereOf(ruins))
  for (const [k, kit] of Object.entries(kits)) {
    const o = kit.origin
    const lod = after && (k === 'processor' || k === 'workbench')
    add(`the ${k}`, verts(kit.geo), tris(kit.geo), sphereOf(kit.geo, o.x, o.y, o.z, kit.lay.turn), { near: lod ? L.machine : config.performance.cheapRange, at: kit.near ?? o, fine: lod ? { m: L.fine, t: fineTris(kit.geo), at: o } : null })
  }
  add("the Gate's receiver ring", after ? verts(newRing) : oldRing.v, after ? tris(newRing) : Math.round(oldRing.v * 1.9), sphereOf(newRing))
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
    for (const x of draws(after)) {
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
console.log('THE GATE, from the landing spot (late game), its own draws plus the sand:')
const views = [view('facing north', 0), view('facing south', 180), view('facing the Workbench', 232)]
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
