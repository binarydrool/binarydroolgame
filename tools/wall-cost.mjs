// (Run 22) WHAT A SHUT SECTOR GATE COSTS TO DRAW, run by hand:
//   node tools/wall-cost.mjs
// From two spots (late game, every sector open, every gate still shut, so
// every fence stands): beside a shut wall (Doors', 1.5 m out from the middle
// of its first slice line, facing it) and at a gate machine (where the
// "next step" button stands you for Doors' gate, facing it), at 1280 × 800
// with the game's 68° view, it counts the fence draws the GPU is handed,
// their vertices, and the pixels their triangles cover (and the fragments,
// overdraw counted), by a small CPU rasterizer (no browser). Run 21's
// fences are opaque pieces draws (the machine family's full per-pixel
// look: textures, normals, lights); Run 22's walls are one additive draw
// of a cheap light shader plus one pieces draw of the flush studs.
// The measure goes through whichever draws the code has: Run 21's
// buildFence per fence, or Run 22's buildWalls and buildStuds.
// Nothing here is used by the game.
globalThis.self ??= globalThis
const THREE = await import('three')
const config = (await import('../src/game.config.js')).default
const F = await import('../src/levels/gates/fences.js')
const { freshProgress, unlockAll } = await import('../src/progress/progress.js')
const { STEPS, standFor } = await import('../src/dev/walkthrough.js')
const { allObstacles } = await import('../src/sectors/obstacles.js')
const { sandAt } = await import('../src/world/drifts.js')
const { pointAt } = await import('../src/sectors/geometry.js')

const W = 1280
const H = 800
const p = unlockAll(freshProgress())

// the draws: [{ name, geo (world space positions, after ox/oz), ox, oz, kind: 'opaque' | 'additive' }]
async function draws(camX, camZ) {
  const out = []
  let fp = null
  try {
    fp = await import('../src/world/fenceParts.js')
  } catch {
    fp = null
  }
  if (fp?.buildFence) {
    for (const k of F.FENCED) {
      const fc = F.fenceAt(k)
      const b = fc.closed
      const rr = Math.hypot(camX, camZ)
      const outD = Math.max(0, b.lo - (camX * b.c0 + camZ * b.s0), b.lo + (camX * b.c1 + camZ * b.s1), b.rIn - rr, rr - b.rOut)
      if (outD >= config.fences.range) continue
      out.push({ name: `fence ${k}`, geo: fp.buildFence(fc), ox: fc.center.x, oz: fc.center.z, kind: 'opaque (the pieces look)' })
    }
    return out
  }
  const wp = await import('../src/world/wallParts.js')
  out.push({ name: 'the walls of light', geo: wp.buildWalls(), ox: 0, oz: 0, kind: 'additive (the wall light)' })
  out.push({ name: 'the emitter studs', geo: wp.buildStuds(), ox: 0, oz: 0, kind: 'opaque (the pieces look)' })
  return out
}

function measure(label, x, z, yaw) {
  const cam = new THREE.PerspectiveCamera(config.player.fov, W / H, 0.05, 400)
  cam.position.set(x, sandAt(x, z) + config.player.eyeHeight, z)
  cam.rotation.set(0, yaw, 0, 'YXZ')
  cam.updateMatrixWorld()
  cam.updateProjectionMatrix()
  const vp = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
  return { label, cam, vp, x, z }
}

// clip a triangle (clip space, vec4s) against the near plane (z > -w) and rasterize it into cov
function raster(cov, tri) {
  let poly = tri
  const inside = (v) => v[2] > -v[3]
  const next = []
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    const ia = inside(a)
    const ib = inside(b)
    if (ia) next.push(a)
    if (ia !== ib) {
      const da = a[2] + a[3]
      const db = b[2] + b[3]
      const t = da / (da - db)
      next.push(a.map((c, k) => c + (b[k] - c) * t))
    }
  }
  poly = next
  if (poly.length < 3) return 0
  const pts = poly.map((v) => [((v[0] / v[3]) * 0.5 + 0.5) * W, (0.5 - (v[1] / v[3]) * 0.5) * H])
  let frags = 0
  for (let i = 1; i + 1 < pts.length; i++) {
    const [a, b, c] = [pts[0], pts[i], pts[i + 1]]
    const minX = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0])))
    const maxX = Math.min(W - 1, Math.ceil(Math.max(a[0], b[0], c[0])))
    const minY = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1])))
    const maxY = Math.min(H - 1, Math.ceil(Math.max(a[1], b[1], c[1])))
    if (minX > maxX || minY > maxY) continue
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    if (Math.abs(area) < 1e-9) continue
    const s = area > 0 ? 1 : -1
    for (let py = minY; py <= maxY; py++) {
      for (let px = minX; px <= maxX; px++) {
        const qx = px + 0.5
        const qy = py + 0.5
        const w0 = ((b[0] - a[0]) * (qy - a[1]) - (b[1] - a[1]) * (qx - a[0])) * s
        const w1 = ((c[0] - b[0]) * (qy - b[1]) - (c[1] - b[1]) * (qx - b[0])) * s
        const w2 = ((a[0] - c[0]) * (qy - c[1]) - (a[1] - c[1]) * (qx - c[0])) * s
        if (w0 >= 0 && w1 >= 0 && w2 >= 0) {
          cov[py * W + px]++
          frags++
        }
      }
    }
  }
  return frags
}

async function run(spot) {
  const list = await draws(spot.x, spot.z)
  const rows = []
  let drawsN = 0
  let verts = 0
  const sphere = new THREE.Sphere()
  const frustum = new THREE.Frustum().setFromProjectionMatrix(spot.vp)
  for (const d of list) {
    const pos = d.geo.attributes.position
    d.geo.computeBoundingSphere()
    sphere.copy(d.geo.boundingSphere)
    sphere.center.x += d.ox
    sphere.center.z += d.oz
    if (!frustum.intersectsSphere(sphere)) continue
    drawsN++
    verts += pos.count
    const cov = new Uint16Array(W * H)
    const idx = d.geo.index ? d.geo.index.array : null
    const n = idx ? idx.length : pos.count
    const v = new THREE.Vector4()
    // (Run 22) the walls' light: where its vertex shader puts each vertex with every wall shut and risen (a ray gone up close, spread far off, none past its range)
    const A = config.fences.wall
    const shaded = !!d.geo.attributes.aRay
    const gone = (i) => {
      if (!shaded) return false
      const g = d.geo.attributes
      const dd = Math.hypot(spot.cam.position.x - g.aBase.getX(i), spot.cam.position.z - g.aBase.getZ(i))
      const ss = (a, b, x) => Math.max(0, Math.min(1, (x - a) / (b - a))) ** 2 * (3 - 2 * Math.max(0, Math.min(1, (x - a) / (b - a))))
      const far = 1 - ss(A.range * 0.85, A.range, dd)
      return far * (g.aKind.getX(i) > 0.5 ? 1 : ss(A.near[0], A.near[1], dd)) < 0.002
    }
    const clip = (i) => {
      if (shaded && d.geo.attributes.aKind.getX(i) < 0.5) {
        const g = d.geo.attributes
        const bx = g.aBase.getX(i)
        const bz = g.aBase.getZ(i)
        const dd = Math.hypot(spot.cam.position.x - bx, spot.cam.position.z - bz)
        const w = Math.max(g.aRay.getW(i), dd * A.farPixels * A.pixelAngle)
        const c = g.aCorner.getX(i)
        v.set(bx + g.aDir.getX(i) * c * w, g.aBase.getY(i) - 0.03 + g.aCorner.getY(i) * (g.aRay.getZ(i) + 0.03), bz + g.aDir.getY(i) * c * w, 1).applyMatrix4(spot.vp)
        return [v.x, v.y, v.z, v.w]
      }
      v.set(pos.getX(i) + d.ox, pos.getY(i), pos.getZ(i) + d.oz, 1).applyMatrix4(spot.vp)
      return [v.x, v.y, v.z, v.w]
    }
    let frags = 0
    for (let t = 0; t + 2 < n; t += 3) {
      const a = idx ? idx[t] : t
      const b = idx ? idx[t + 1] : t + 1
      const c = idx ? idx[t + 2] : t + 2
      if (gone(a)) continue
      frags += raster(cov, [clip(a), clip(b), clip(c)])
    }
    let px = 0
    for (let i = 0; i < cov.length; i++) if (cov[i]) px++
    rows.push({ draw: d.name, kind: d.kind, vertices: pos.count, pixels: px, fragments: frags })
  }
  return { spot: spot.label, draws: drawsN, vertices: verts, rows }
}

const fc = F.fenceAt('G')
const w = F.wedgeOf(fc.id)
const rm = (w.r0 + w.r1) / 2
const seam = pointAt(w.a0, rm)
const inX = Math.cos(w.a0)
const inZ = Math.sin(w.a0)
const beside = measure('beside a shut wall (Doors\' first slice line, 1.5 m out, facing it)', seam.x - inX * 1.5, seam.z - inZ * 1.5, Math.atan2(-inX, -inZ))
const gate = STEPS.find((s) => s.fence === 'G')
const st = standFor(gate, allObstacles(), p)
const at = measure("at a gate machine (Doors' gate, where the next step button stands you)", st.x, st.z, st.yaw)
for (const s of [beside, at]) {
  const r = await run(s)
  console.log(`\n${r.spot}: ${r.draws} fence draws, ${r.vertices.toLocaleString()} vertices`)
  for (const row of r.rows) console.log(`  ${row.draw.padEnd(20)} ${row.kind.padEnd(28)} ${String(row.vertices).padStart(7)} vertices  ${String(row.pixels).padStart(8)} pixels covered (${((row.pixels / (W * H)) * 100).toFixed(1)}% of ${W} × ${H})  ${String(row.fragments).padStart(8)} fragments`)
}
