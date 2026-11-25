// npm run cutout
// Cuts the man out of the desktop and phone pictures and saves him as
// src/assets/figure-desktop.png and src/assets/figure-phone.png
// (same size as the picture, everything except him see-through).
// Also saves a "clean plate" — the picture with him painted out
// (src/assets/clean-desktop.jpg / clean-phone.jpg) — so the live gate's
// clouds, which stir the picture, never smear a copy of him around. Below
// the gate's foot (his lower legs, shoes and shadow) the clean plate keeps
// the REAL picture: he never moves, so his real shadow touches his soles
// with no gap (painting that area out left a band of bright sand there).
//
// Runs automatically before dev/build/home, but only does work when the
// pictures or the figure settings have changed.
//
// How: inside the "figure" box from portal.config.js, start at "figureSeed"
// (a point on his back) and spread out over every connected dark pixel.
// Edges get a soft fade so he blends cleanly. The picture's bottom edge of
// the box fades out so his shoes melt into his shadow.
//
// Tuning: figure.cutoutDark and figure.cutoutSoft in portal.config.js
//
// It also (each with an on/off switch in portal.config.js):
//  • paints out the 0s and 1s baked into the picture (binaryColumns.paintOutBaked),
//    filling them with the surrounding dark water and gate glow, so only the
//    live columns show (areas: layout → bakedBinary)
//  • swaps the triangle in the hoodie logo for an upward pentagon
//    (figure.logoPentagon, spot: layout → logo)
//  • paints out the bright bar painted across the gate's top
//    (gateSky.paintOutTopBar, spot: layout → gate → top), so the live gate
//    runs up to the top of the picture as one gate with no horizontal line
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import jpeg from 'jpeg-js'
import { PNG } from 'pngjs'
import config from '../src/portal/portal.config.js'
// the two source pictures are written as paths relative to the config file
const configUrl = new URL('../src/portal/portal.config.js', import.meta.url)
const SOURCE = { desktop: new URL(config.images.desktop, configUrl), phone: new URL(config.images.phone, configUrl) }

const DARK = config.figure.cutoutDark ?? 72
const SOFT = config.figure.cutoutSoft ?? 118
const PAINT_OUT = config.binaryColumns.paintOutBaked !== false
const PAINT_THRESHOLD = config.binaryColumns.paintOutThreshold ?? 14
const PENTAGON = config.figure.logoPentagon !== false
const PENTAGON_SIZE = config.figure.pentagonSize ?? 0.72
const TOP_BAR = config.gateSky.paintOutTopBar !== false
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))

function cut(srcUrl, outUrl, cleanUrl, lay) {
  const src = fileURLToPath(srcUrl)
  const buf = fs.readFileSync(src)
  const isPng = buf[0] === 0x89
  const img = isPng ? PNG.sync.read(buf) : jpeg.decode(buf, { useTArray: true, formatAsRGBA: true })
  const { width: W, height: H, data } = img
  if (PAINT_OUT && lay.bakedBinary) for (const r of lay.bakedBinary) paintOutBinary(data, W, H, r)
  if (TOP_BAR) paintOutTopBar(data, W, H, lay.gate)
  const lum = (i) => 0.2126 * data[i * 4] + 0.7152 * data[i * 4 + 1] + 0.0722 * data[i * 4 + 2]

  const bx0 = Math.floor((lay.figure.left / 100) * W)
  const bx1 = Math.ceil((lay.figure.right / 100) * W)
  const by0 = Math.floor((lay.figure.top / 100) * H)
  const by1 = Math.ceil((lay.figure.bottom / 100) * H)
  const inBox = (x, y) => x >= bx0 && x < bx1 && y >= by0 && y < by1

  // 1. flood fill the connected "soft-dark" region from the seed
  const region = new Uint8Array(W * H)
  const sx = Math.round((lay.figureSeed.x / 100) * W)
  const sy = Math.round((lay.figureSeed.y / 100) * H)
  const stack = [sy * W + sx]
  let count = 0
  if (lum(stack[0]) > SOFT) throw new Error(`Seed point (${sx},${sy}) is not dark — move figureSeed onto the man.`)
  while (stack.length) {
    const p = stack.pop()
    if (region[p]) continue
    const x = p % W
    const y = (p / W) | 0
    if (!inBox(x, y) || lum(p) > SOFT) continue
    region[p] = 1
    count++
    stack.push(p - 1, p + 1, p - W, p + W)
  }

  // 2. alpha: solid where dark, soft ramp toward the background threshold
  const alpha = new Float32Array(W * H)
  for (let p = 0; p < W * H; p++) {
    if (!region[p]) continue
    const l = lum(p)
    alpha[p] = l <= DARK ? 1 : 1 - (l - DARK) / (SOFT - DARK)
  }

  // 3. fill pinholes: a hole pixel surrounded by solid pixels becomes solid
  for (let pass = 0; pass < 2; pass++) {
    for (let y = by0 + 1; y < by1 - 1; y++)
      for (let x = bx0 + 1; x < bx1 - 1; x++) {
        const p = y * W + x
        if (alpha[p] > 0.6) continue
        const n = (alpha[p - 1] > 0.6) + (alpha[p + 1] > 0.6) + (alpha[p - W] > 0.6) + (alpha[p + W] > 0.6)
        if (n >= 3) alpha[p] = Math.max(alpha[p], 0.85)
      }
  }

  // 4. light 3x3 blur on the edge for a clean anti-aliased outline
  const out = new Float32Array(alpha)
  for (let y = by0 + 1; y < by1 - 1; y++)
    for (let x = bx0 + 1; x < bx1 - 1; x++) {
      const p = y * W + x
      let s = 0
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += alpha[p + dy * W + dx]
      if (alpha[p] > 0 || s > 0) out[p] = alpha[p] * 0.6 + (s / 9) * 0.4
    }

  // 5. soften just the last couple of rows: a clean sole line on the sand
  const fadeRows = Math.max(2, Math.round(H * 0.0024))
  for (let y = by1 - fadeRows; y < by1; y++) {
    const k = (by1 - y) / fadeRows
    for (let x = bx0; x < bx1; x++) out[y * W + x] *= k
  }

  if (PENTAGON && lay.logo) swapLogo(data, W, H, lay.logo)

  const png = new PNG({ width: W, height: H })
  let solid = 0
  for (let p = 0; p < W * H; p++) {
    const a = Math.max(0, Math.min(1, out[p]))
    if (a > 0.5) solid++
    const keep = a > 0 ? 1 : 0 // blank out invisible pixels so the file stays tiny
    png.data[p * 4] = data[p * 4] * keep
    png.data[p * 4 + 1] = data[p * 4 + 1] * keep
    png.data[p * 4 + 2] = data[p * 4 + 2] * keep
    png.data[p * 4 + 3] = Math.round(a * 255)
  }
  const outPath = fileURLToPath(outUrl)
  fs.writeFileSync(outPath, PNG.sync.write(png, { colorType: 6 }))
  // keep the real picture from just below the gate's foot down (nothing
  // samples the clean plate there, and he never moves)
  const keepFrom = Math.round(((lay.gate.bottom + 1.5) / 100) * H)
  writeCleanPlate(data, W, H, out, [bx0, by0, bx1, by1], fileURLToPath(cleanUrl), keepFrom)
  const boxArea = (bx1 - bx0) * (by1 - by0)
  console.log(`${path.relative(root, outPath)}: ${solid} solid pixels (${((solid / boxArea) * 100).toFixed(1)}% of the box), flood ${count}`)
}

// Paint the man out: grow the hole a little, then fill it from the edges
// inward with the average of the surrounding colors, then smooth it.
function writeCleanPlate(data, W, H, alpha, [bx0, by0, bx1, by1], outPath, keepFrom = H) {
  const pad = 6
  const x0 = Math.max(1, bx0 - pad), x1 = Math.min(W - 1, bx1 + pad)
  const y0 = Math.max(1, by0 - pad), y1 = Math.min(H - 1, by1 + pad)
  const img = new Float32Array(W * H * 3)
  for (let p = 0; p < W * H; p++) for (let c = 0; c < 3; c++) img[p * 3 + c] = data[p * 4 + c]
  let hole = new Uint8Array(W * H)
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (alpha[y * W + x] > 0.02) hole[y * W + x] = 1
  for (let i = 0; i < 3; i++) {
    const grown = new Uint8Array(hole)
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const p = y * W + x
        if (hole[p - 1] || hole[p + 1] || hole[p - W] || hole[p + W]) grown[p] = 1
      }
    hole = grown
  }
  for (let y = Math.max(y0, keepFrom); y < y1; y++) for (let x = x0; x < x1; x++) hole[y * W + x] = 0
  // Fill each row's gap by mirroring the picture from both sides of the gap
  // and cross-fading in the middle. Sand keeps its grain and the gate glow
  // keeps its texture (Run 1 averaged and blurred here: a smear).
  const region = new Uint8Array(hole)
  for (let y = y0; y < y1; y++) {
    let x = x0
    while (x < x1) {
      if (!hole[y * W + x]) {
        x++
        continue
      }
      const a = x
      while (x < x1 && hole[y * W + x]) x++
      const b = x - 1
      const L = a - 1
      const R = b + 1
      for (let xi = a; xi <= b; xi++) {
        const dl = xi - a + 1
        const dr = b - xi + 1
        let lx = L - (xi - a)
        let rx = R + (b - xi)
        if (lx < 0 || hole[y * W + lx]) lx = L
        if (rx >= W || hole[y * W + rx]) rx = R
        const wl = dr / (dl + dr)
        const p = y * W + xi
        for (let c = 0; c < 3; c++) img[p * 3 + c] = wl * img[(y * W + lx) * 3 + c] + (1 - wl) * img[(y * W + rx) * 3 + c]
      }
    }
  }
  // one light pass to hide the seams (keeps the grain)
  const copy = new Float32Array(img)
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const p = y * W + x
      if (!region[p]) continue
      for (let c = 0; c < 3; c++)
        img[p * 3 + c] = copy[p * 3 + c] * 0.5 + (copy[(p - 1) * 3 + c] + copy[(p + 1) * 3 + c] + copy[(p - W) * 3 + c] + copy[(p + W) * 3 + c]) / 8
    }
  const rgba = Buffer.alloc(W * H * 4)
  for (let p = 0; p < W * H; p++) {
    for (let c = 0; c < 3; c++) rgba[p * 4 + c] = Math.max(0, Math.min(255, Math.round(img[p * 3 + c])))
    rgba[p * 4 + 3] = 255
  }
  fs.writeFileSync(outPath, jpeg.encode({ data: rgba, width: W, height: H }, 90).data)
  console.log(`${path.relative(root, outPath)}: clean plate written`)
}

// ── Paint out the baked-in 0s and 1s ──────────────────────────────────
// 1. Find the digits: gold pixels clearly brighter than their surroundings
//    (surroundings = the picture with everything thinner than a digit
//    column erased). Grow that into a soft "digits nearby" mask.
// 2. Rebuild the strip from the real water just outside it (mirrored in,
//    so ripples, light rays and sand carry on with no seam), plus the
//    gate's glow fading out from the gate side.
// 3. Use the rebuilt picture only where digits were; leave the rest alone.
function paintOutBinary(data, W, H, rect) {
  const rx0 = Math.max(0, Math.floor((rect.left / 100) * W)), rx1 = Math.min(W, Math.ceil((rect.right / 100) * W))
  const ry0 = Math.max(0, Math.floor((rect.top / 100) * H)), ry1 = Math.min(H, Math.ceil((rect.bottom / 100) * H))
  const gateOnRight = (rect.left + rect.right) / 2 < 50
  const pad = Math.max(6, Math.round(W * 0.01))
  const x0 = Math.max(0, rx0 - pad), x1 = Math.min(W, rx1 + pad) // work area
  const y0 = ry0, y1 = ry1
  const w = x1 - x0, h = y1 - y0
  const at = (x, y, c) => data[((y + y0) * W + x + x0) * 4 + c]
  const filt = (src, rad, pick, horizontal) => {
    const out = new Float32Array(w * h)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let v = pick === 'min' ? 1e9 : pick === 'max' ? -1e9 : 0
        let n = 0
        for (let k = -rad; k <= rad; k++) {
          const xx = horizontal ? x + k : x
          const yy = horizontal ? y : y + k
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue
          const s = src[yy * w + xx]
          if (pick === 'min') v = Math.min(v, s)
          else if (pick === 'max') v = Math.max(v, s)
          else (v += s), n++
        }
        out[y * w + x] = pick === 'avg' ? v / n : v
      }
    return out
  }
  const blur2d = (a, rad) => filt(filt(a, rad, 'avg', true), rad, 'avg', false)
  const grow2d = (a, rad) => filt(filt(a, rad, 'max', true), rad, 'max', false)
  const ss = (e0, e1, v) => {
    const t = Math.max(0, Math.min(1, (v - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)
  }
  const chans = [0, 1, 2].map((c) => {
    const a = new Float32Array(w * h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) a[y * w + x] = at(x, y, c)
    return a
  })
  const lum = new Float32Array(w * h)
  for (let i = 0; i < w * h; i++) lum[i] = 0.2126 * chans[0][i] + 0.7152 * chans[1][i] + 0.0722 * chans[2][i]

  // 1. digits
  const r = Math.max(3, Math.round(W * 0.0068)) // ~8px: a bit wider than one digit
  const opened = grow2d(filt(filt(lum, r, 'min', true), r, 'min', false), r)
  let digits = new Float32Array(w * h)
  for (let i = 0; i < w * h; i++) {
    const gold = ss(-12, 16, chans[0][i] - chans[2][i]) // water ripples are blue (left alone), digits are gold
    digits[i] = ss(PAINT_THRESHOLD * 0.5, PAINT_THRESHOLD * 1.5, lum[i] - opened[i]) * gold
  }
  const near = blur2d(grow2d(digits, Math.round(W * 0.01)), Math.round(W * 0.007)) // digits + their glow halo

  // 2. rebuild: per-row water (outside) and gate (inside) colors, smoothed down the strip
  const band = Math.max(4, Math.round(pad * 0.8))
  const edgeColor = (fromX, toX) => {
    const out = [0, 1, 2].map(() => new Float32Array(h))
    for (let y = 0; y < h; y++)
      for (let c = 0; c < 3; c++) {
        let sum = 0, n = 0
        for (let x = fromX; x < toX; x++) if (x >= 0 && x < w) (sum += chans[c][y * w + x]), n++
        out[c][y] = n ? sum / n : 0
      }
    const rad = Math.round(H * 0.012)
    return out.map((col) => col.map((_, y) => {
      let sum = 0, n = 0
      for (let k = -rad; k <= rad; k++) if (y + k >= 0 && y + k < h) (sum += col[y + k]), n++
      return sum / n
    }))
  }
  const L0 = rx0 - x0, L1 = rx1 - x0 // rect edges in work coords
  const gate = gateOnRight ? edgeColor(L1, L1 + band) : edgeColor(L0 - band, L0)
  const sigma = W * 0.012 // how far the gate's glow reaches into the water (~15px)
  const feather = Math.max(3, Math.round(W * 0.005))
  let changed = 0
  for (let y = ry0; y < ry1; y++)
    for (let x = rx0; x < rx1; x++) {
      const wx = x - x0, wy = y - y0, i = wy * w + wx
      const edge = Math.min(1, (x - rx0) / feather, (rx1 - 1 - x) / feather, ry0 === 0 ? 1 : (y - ry0) / feather, (ry1 - 1 - y) / (feather * 4))
      const k = Math.min(1, near[i] * 1.6) * ss(0, 1, edge)
      if (k <= 0.002) continue
      changed++
      const fromGate = gateOnRight ? rx1 - 1 - x : x - rx0
      const glow = Math.exp(-fromGate / sigma)
      // the water mirrored in from outside the strip (never touched by this loop)
      const xm = gateOnRight ? Math.max(0, 2 * rx0 - 1 - x) : Math.min(W - 1, 2 * rx1 - 1 - x)
      for (let c = 0; c < 3; c++) {
        const wv = data[(y * W + xm) * 4 + c]
        const v = wv + (gate[c][wy] - wv) * glow
        const p = (y * W + x) * 4 + c
        data[p] = Math.max(0, Math.min(255, Math.round(data[p] * (1 - k) + v * k)))
      }
    }
  console.log(`  painted out baked digits: ${changed} pixels in ${rect.left}–${rect.right}%`)
}

// ── Paint out the bar across the gate's top ───────────────────────────
// Finds the brightest thin horizontal line near layout → gate → top inside
// the gate, then rebuilds a thin band around it from the picture just above
// and just below (mirrored in and cross-faded), so cloud texture carries on
// and the gate's side edges stay unbroken.
function paintOutTopBar(data, W, H, gate) {
  const lum = (x, y) => { const i = (y * W + x) * 4; return 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2] }
  const gx0 = Math.round(((gate.left + 2) / 100) * W), gx1 = Math.round(((gate.right - 2) / 100) * W)
  const rowLum = (y) => { let s = 0; for (let x = gx0; x < gx1; x++) s += lum(x, y); return s / (gx1 - gx0) }
  const yc = Math.round((gate.top / 100) * H)
  const look = Math.round(H * 0.015)
  const gap = Math.max(4, Math.round(H * 0.005))
  let best = yc, bestV = -1e9
  for (let y = Math.max(gap, yc - look); y <= Math.min(H - gap - 1, yc + look); y++) {
    const v = rowLum(y) - (rowLum(y - gap) + rowLum(y + gap)) / 2
    if (v > bestV) (bestV = v), (best = y)
  }
  const hb = Math.max(3, Math.round(H * 0.0045)) // half the band's height
  const a = best - hb - 1, b = best + hb + 1 // the clean rows just above and below
  const x0 = Math.max(0, Math.round(((gate.left - 0.6) / 100) * W)), x1 = Math.min(W, Math.round(((gate.right + 0.6) / 100) * W))
  const feather = Math.max(3, Math.round(W * 0.006))
  const src = Uint8ClampedArray.from(data)
  for (let y = a + 1; y < b; y++) {
    const dl = y - a, dr = b - y
    const ya = Math.max(0, a - dl + 1), yb = Math.min(H - 1, b + dr - 1)
    const wa = dr / (dl + dr)
    for (let x = x0; x < x1; x++) {
      const k = Math.min(1, (x - x0) / feather, (x1 - 1 - x) / feather)
      const p = (y * W + x) * 4
      for (let c = 0; c < 3; c++) {
        const v = wa * src[(ya * W + x) * 4 + c] + (1 - wa) * src[(yb * W + x) * 4 + c]
        data[p + c] = Math.round(src[p + c] * (1 - k) + v * k)
      }
    }
  }
  console.log(`  gate top bar painted out: row ${best} (±${hb}px, ${bestV.toFixed(1)} brighter than around it)`)
}

// ── Hoodie logo: triangle → upward pentagon ──────────────────────────────
// Measures the circle's faint gray line (color and thickness) and the
// hoodie's color, erases what's inside the circle, then draws an upward
// pentagon with the same line.
function swapLogo(data, W, H, logo) {
  const cx = (logo.x / 100) * W
  const cy = (logo.y / 100) * H
  const R = (logo.r / 100) * W
  const lumAt = (p) => 0.2126 * data[p * 4] + 0.7152 * data[p * 4 + 1] + 0.0722 * data[p * 4 + 2]
  const ring = []
  const inner = []
  const x0 = Math.floor(cx - R * 1.4), x1 = Math.ceil(cx + R * 1.4)
  const y0 = Math.floor(cy - R * 1.4), y1 = Math.ceil(cy + R * 1.4)
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy)
      const p = y * W + x
      if (d > R * 0.8 && d < R * 1.2) ring.push(p)
      else if (d < R * 0.75) inner.push(p)
    }
  const byLum = (a) => [...a].sort((p, q) => lumAt(p) - lumAt(q))
  const ringSorted = byLum(ring)
  const top = ringSorted.slice(Math.floor(ringSorted.length * 0.88))
  const lineColor = [0, 1, 2].map((c) => top.reduce((s, p) => s + data[p * 4 + c], 0) / top.length)
  const innerSorted = byLum(inner)
  const darkHalf = innerSorted.slice(0, Math.floor(innerSorted.length * 0.5))
  const cloth = [0, 1, 2].map((c) => darkHalf.reduce((s, p) => s + data[p * 4 + c], 0) / darkHalf.length)
  const clothLum = 0.2126 * cloth[0] + 0.7152 * cloth[1] + 0.0722 * cloth[2]
  const lineLum = 0.2126 * lineColor[0] + 0.7152 * lineColor[1] + 0.0722 * lineColor[2]
  const mid = (clothLum + lineLum) / 2
  const lineWidth = Math.max(0.8, Math.min(3, ring.filter((p) => lumAt(p) > mid).length / (2 * Math.PI * R)))

  // erase the inside of the circle (keep the fabric's shading, drop the bright lines)
  const clear = R - lineWidth * 1.2
  for (const p of inner.concat(ring)) {
    const x = (p % W) + 0.5, y = Math.floor(p / W) + 0.5
    const d = Math.hypot(x - cx, y - cy)
    const k = 1 - Math.max(0, Math.min(1, d - clear + 0.5))
    if (k <= 0) continue
    const over = Math.max(0, lumAt(p) - clothLum)
    const t = k * Math.min(1, over / Math.max(1, lineLum - clothLum) * 1.6)
    for (let c = 0; c < 3; c++) data[p * 4 + c] = Math.round(data[p * 4 + c] * (1 - t) + cloth[c] * t)
  }

  // draw the pentagon (point up), anti-aliased, same line
  const P = PENTAGON_SIZE * (R - lineWidth / 2)
  const pts = [0, 1, 2, 3, 4].map((k) => {
    const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5
    return [cx + Math.cos(a) * P, cy + Math.sin(a) * P]
  })
  const segDist = (px, py, [ax, ay], [bx, by]) => {
    const vx = bx - ax, vy = by - ay
    const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy)))
    return Math.hypot(px - ax - t * vx, py - ay - t * vy)
  }
  for (const p of inner.concat(ring)) {
    const x = (p % W) + 0.5, y = Math.floor(p / W) + 0.5
    let d = 1e9
    for (let k = 0; k < 5; k++) d = Math.min(d, segDist(x, y, pts[k], pts[(k + 1) % 5]))
    const cov = Math.max(0, Math.min(1, lineWidth / 2 + 0.5 - d))
    if (cov <= 0) continue
    for (let c = 0; c < 3; c++) data[p * 4 + c] = Math.round(data[p * 4 + c] * (1 - cov) + lineColor[c] * cov)
  }
  console.log(`  logo: pentagon drawn (line ${lineWidth.toFixed(2)}px, gray ${lineColor.map(Math.round).join(',')}, cloth ${cloth.map(Math.round).join(',')})`)
}

// Skip the work when nothing changed since last time.
const stampFile = path.join(root, 'src/assets/.cutout-stamp')
const stamp = crypto
  .createHash('md5')
  .update(fs.readFileSync(fileURLToPath(SOURCE.desktop)))
  .update(fs.readFileSync(fileURLToPath(SOURCE.phone)))
  .update(JSON.stringify([config.layout.desktop, config.layout.phone, DARK, SOFT, PAINT_OUT, PAINT_THRESHOLD, PENTAGON, PENTAGON_SIZE, TOP_BAR, 4]))
  .digest('hex')
const outputs = [config.images.figureDesktop, config.images.figurePhone, config.images.cleanDesktop, config.images.cleanPhone].map((u) => fileURLToPath(u))
if (process.argv.includes('--if-changed') && outputs.every((f) => fs.existsSync(f)) && fs.existsSync(stampFile) && fs.readFileSync(stampFile, 'utf8') === stamp) {
  console.log('cutout: up to date')
} else {
  cut(SOURCE.desktop, config.images.figureDesktop, config.images.cleanDesktop, config.layout.desktop)
  cut(SOURCE.phone, config.images.figurePhone, config.images.cleanPhone, config.layout.phone)
  fs.writeFileSync(stampFile, stamp)
}
