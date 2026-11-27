import config from '../game.config.js'
import { DISC } from '../sectors/geometry.js'
import { groundAt } from '../world/ground.js'
import { RUN18_LAYERS } from './bigMap.js'

// (Run 18) THE BIG MAP'S TWO NEW LAYERS (bigMap.js RUN18_LAYERS), in plain
// JavaScript (no garbage in a redraw):
//  hills     the sand's hills softly shaded (lit from the north west), under
//            the sectors' colors: worked out once from the height function
//            (map.big.hillsSize samples a side) into a small picture the
//            first time the map is drawn in a browser, then only drawn
//  elements  the four element rings' tints (water, earth, air, fire), over
//            the colors and under the lines and the machines
const TAU = Math.PI * 2
let picture = null
let tried = false
// the shaded hills as a canvas (null in Node, or before it is made)
export function hillsPicture() {
  if (picture || tried || typeof document === 'undefined') return picture
  tried = true
  const H = config.map.big.hills
  const n = H.size
  const c = document.createElement('canvas')
  c.width = n
  c.height = n
  const ctx = c.getContext('2d')
  if (!ctx) return null
  const img = ctx.createImageData(n, n)
  const span = DISC.edge * 2
  const step = span / n
  const lx = -0.6
  const lz = -0.6 // the light comes from the north west
  // the heights once (one sample a cell), then the slopes from the neighbours
  const hs = new Float32Array(n * n)
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) hs[j * n + i] = groundAt(-DISC.edge + (i + 0.5) * step, -DISC.edge + (j + 0.5) * step)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = -DISC.edge + (i + 0.5) * step
      const z = -DISC.edge + (j + 0.5) * step
      const o = (j * n + i) * 4
      if (Math.hypot(x, z) > DISC.edge) continue
      const h = hs[j * n + i]
      const gx = (hs[j * n + Math.min(n - 1, i + 1)] - hs[j * n + Math.max(0, i - 1)]) / (2 * step)
      const gz = (hs[Math.min(n - 1, j + 1) * n + i] - hs[Math.max(0, j - 1) * n + i]) / (2 * step)
      const lit = -(gx * lx + gz * lz) // > 0: facing the light
      const a = Math.min(1, Math.abs(lit) * H.slope + Math.max(0, h) * H.height)
      const light = lit >= 0
      img.data[o] = light ? 255 : 0
      img.data[o + 1] = light ? 241 : 12
      img.data[o + 2] = light ? 207 : 18
      img.data[o + 3] = Math.round(a * 255 * (light ? H.lightAlpha : H.darkAlpha))
    }
  ctx.putImageData(img, 0, 0)
  picture = c
  return picture
}

function hills(ctx) {
  const p = hillsPicture()
  if (!p) return
  ctx.drawImage(p, -DISC.edge, -DISC.edge, DISC.edge * 2, DISC.edge * 2)
}

function elements(ctx) {
  const E = config.map.big.elements
  for (let ring = 1; ring <= DISC.rings; ring++) {
    const k = DISC.rings - ring
    const inner = DISC.gateR + k * DISC.ringW
    ctx.fillStyle = E[config.elements.rings[ring - 1]]
    ctx.beginPath()
    ctx.arc(0, 0, inner + DISC.ringW, 0, TAU)
    ctx.arc(0, 0, inner, 0, TAU, true)
    ctx.fill()
  }
}

RUN18_LAYERS.hills = hills
RUN18_LAYERS.elements = elements
