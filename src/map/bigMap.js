import config from '../game.config.js'
import { DISC } from '../sectors/geometry.js'
import { isUnlocked, makeSectors } from '../sectors/sectors.js'
import { SPINE_IDS } from '../beam/spine.js'
import { BRANCH_IDS, LAST, STOPS, branchLayouts } from '../beam/branch.js'
import { pulleyLayout, switchboardLayout, turntableLayout } from '../levels/layout.js'
import { cradleLayout, processorLayout } from '../levels/gateLayout.js'
import { runStoneLayout, wingStoneLayout, workbenchLayout } from '../levels/powerLayout.js'
import { live } from '../engine/live.js'
import { machine } from '../levels/act1.js'
import { branchMachine } from '../levels/act2.js'
import { FENCED, fenceAt, fenceOpen, fenceUp } from '../levels/gates/fences.js'
import { installPlan } from '../world/installs.js'

// THE BIG MAP (Run 17): the full map (M, or a click on the corner map) as
// ONE canvas, north up, in plain JavaScript (no React, no three.js: the
// Node tests run its view math and its frame code). It shows the ring
// circles and slice lines, every sector's state color and name (locked
// ones "???"), every machine's real footprint at its real spot and turn
// (from the layout files: The Broken Program's, Take Away's, the Ring
// Locks' and The Clock's shifts are in them), the Gate column, the
// Workbench, the processor, the cradle, both relay masts, both stones, the
// prism, the held loop's and the branch's legs as they are live, and your
// dot with its facing arrow. The mouse wheel zooms (the whole disc down
// to map.big.zoomMax) round the point under the mouse; a drag pans (past
// map.big.dragPixels it is a pan, never a click). In dev a thin crosshair
// follows the mouse with the world x and z under it (0.1 m).
// It is redrawn only when something changes: a pan, a zoom, the
// crosshair (on the next frame), the progress, your dot and the pulse
// (map.big.hz). No 3D cost; no garbage in a redraw (fonts, labels and the
// sea's gradient are made again only when the view or the sectors change).

const B = () => config.map.big
const TAU = Math.PI * 2

// ── THE VIEW: screen (CSS pixels, from the canvas's top left) ⇄ world (meters) ──
// k = how many CSS pixels a meter is; zoom 1 fits the whole disc (and map.big.room).
export function createView(size = 600) {
  const v = { size: 1, cx: 0.5, cz: 0.5, zoom: 1, k: 1, ver: 0 }
  v.cx = 0
  v.cz = 0
  setSize(v, size)
  return v
}
const fitScale = (v) => v.size / (2 * (DISC.edge + B().room))
function rescale(v) {
  v.k = fitScale(v) * v.zoom
  v.ver++
}
export function setSize(v, size) {
  v.size = Math.max(1, size)
  rescale(v)
  clampPan(v)
}
// the world point under a screen point (written into out: { x, z })
export function toWorld(v, sx, sy, out) {
  out.x = v.cx + (sx - v.size / 2) / v.k
  out.z = v.cz + (sy - v.size / 2) / v.k
  return out
}
// the screen point of a world point (written into out: { x, y })
export function toScreen(v, x, z, out) {
  out.x = v.size / 2 + (x - v.cx) * v.k
  out.y = v.size / 2 + (z - v.cz) * v.k
  return out
}
// the view's middle never strays so far that the disc leaves it (at zoom 1 it stays on the Gate)
function clampPan(v) {
  const lim = (DISC.edge + B().room) * (1 - 1 / v.zoom)
  const r = Math.hypot(v.cx, v.cz)
  if (r > lim) {
    const s = lim > 0 ? lim / r : 0
    v.cx *= s
    v.cz *= s
  }
}
const scratch = { x: 0.5, z: 0.5 }
// Zoom to `zoom` (clamped 1..map.big.zoomMax) round the screen point (sx, sy): the world point under it stays under it.
export function zoomAt(v, sx, sy, zoom) {
  const z = Math.max(1, Math.min(B().zoomMax, zoom))
  if (z === v.zoom) return
  toWorld(v, sx, sy, scratch)
  v.zoom = z
  rescale(v)
  v.cx = scratch.x - (sx - v.size / 2) / v.k
  v.cz = scratch.z - (sy - v.size / 2) / v.k
  clampPan(v)
}
// A drag of (dx, dy) CSS pixels: the world moves with the mouse.
export function panBy(v, dx, dy) {
  v.cx -= dx / v.k
  v.cz -= dy / v.k
  clampPan(v)
  v.ver++
}

// ── THE PLAN: every footprint, worked out once (nothing moves) ──────────
// Each item: { kind ('machine' a lesson's machine, 'extra' the Gate's own
// pieces, the relays, the stones, the prism), name, hull (Float64Array of
// x, z pairs: the outline of its pieces on the sand, world), front (its
// front tick: x0, z0, x1, z1) }.
function hull(pts) {
  const p = [...pts].sort((a, b) => a.x - b.x || a.z - b.z)
  if (p.length < 3) return p
  const cross = (o, a, b) => (a.x - o.x) * (b.z - o.z) - (a.z - o.z) * (b.x - o.x)
  const lower = []
  for (const q of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop()
    lower.push(q)
  }
  const upper = []
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i]
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop()
    upper.push(q)
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1))
}
// a circle's outline (blockers that stand for a thin piece: a relay's mast)
const ring = (b, n = 10) => Array.from({ length: n }, (_, i) => ({ x: b.x + Math.cos((i / n) * TAU) * b.r, z: b.z + Math.sin((i / n) * TAU) * b.r }))
function item(kind, name, lay, foot) {
  const reach = B().footReach
  const c = lay.center
  let pts = foot.filter((q) => Math.hypot(q.x - c.x, q.z - c.z) <= reach) // (Addresses' rods and the processor's run far off: the machine itself)
  if (pts.length < 3) pts = (lay.blockers ?? []).flatMap((b) => ring(b))
  const h = hull(pts)
  const hullXZ = new Float64Array(h.length * 2)
  h.forEach((q, i) => {
    hullXZ[i * 2] = q.x
    hullXZ[i * 2 + 1] = q.z
  })
  // its front: the outline's farthest point along its local +z, and a short tick out from there
  const dx = Math.sin(lay.turn)
  const dz = Math.cos(lay.turn)
  let out = 0
  for (const q of h) out = Math.max(out, (q.x - c.x) * dx + (q.z - c.z) * dz)
  const t = B().frontTick
  const front = new Float64Array([c.x + dx * out, c.z + dz * out, c.x + dx * (out + t), c.z + dz * (out + t)])
  return { kind, name, hull: hullXZ, front }
}
let plan = null
// (built once; later calls hand back the same plan, making nothing: the
// builder is its own function, since one holding closures makes its
// context on every call, even one that returns at once)
export function mapPlan() {
  return plan ?? (plan = buildPlan())
}
function buildPlan() {
  const sectors = makeSectors()
  const at = (id) => sectors.find((s) => s.id === id)
  const lays = branchLayouts(sectors)
  const sb = switchboardLayout(at(SPINE_IDS.switchboard).center)
  const pa = pulleyLayout(at(SPINE_IDS.A).center)
  const tb = turntableLayout(at(SPINE_IDS.B).center)
  const tc = turntableLayout(at(SPINE_IDS.C).center)
  const items = [
    item('machine', 'The Switchboard', { ...sb, center: sb.panel }, sb.panel.foot),
    item('machine', 'The Pulley', pa, [...pa.plinth.foot, ...pa.shelf.foot, ...pa.back.foot, ...pa.dial.pedestal.foot]),
    item('machine', 'The West Mirror', tb, [...tb.drum.foot, ...tb.dial.pedestal.foot]),
    item('machine', 'The East Mirror', tc, [...tc.drum.foot, ...tc.dial.pedestal.foot]),
    ...STOPS.filter((k) => k !== LAST).map((k) => item('machine', at(BRANCH_IDS[k]).name, lays.stops[k], lays.stops[k].foot)),
    item('extra', 'the prism', lays.prism, lays.prism.foot),
    ...Object.entries(lays.relays).map(([id, r]) => item('extra', id, r, r.foot ?? [])),
    item('extra', 'the processor', processorLayout(), processorLayout().foot),
    item('extra', 'the gem cradle', cradleLayout(), cradleLayout().foot),
    item('extra', 'the Workbench', workbenchLayout(), workbenchLayout().foot),
    item('extra', 'the Run Stone', runStoneLayout(lays), runStoneLayout(lays).foot),
    item('extra', 'the Wing Stone', wingStoneLayout(lays), wingStoneLayout(lays).foot),
  ]
  return { items }
}

// ── THE MAP'S STATE (one per open map; every number a redraw changes lives here) ──
export function createMapState(size = 600) {
  const st = {
    view: createView(size),
    dpr: 1,
    dev: false, // the crosshair and its readout
    mouseOn: false, // the mouse is over the map
    mx: 0.5, // where (CSS pixels)
    my: 0.5,
    readout: '', // "x 12.3   z −45.6" (made again only when it changes)
    rx: 0.5, // ...the tenths it shows
    rz: 0.5,
    labels: [], // the sectors' names: { x, z, lines, locked, bit } (made again when the sectors change)
    wedges: [], // the sectors: { ring, from, to, inner, outer, state, bit }
    anyNew: false, // a new sector pulses: redraw at map.big.hz
    pulse: 0.5,
    dirty: true, // redraw on the next frame (a pan, a zoom, the mouse, the sectors)
    now: 0.5, // this frame's time (ms): set it, then tickMap(st)
    left: 0.5, // (drawing a beam: the meters of it still to draw)
    lastAt: -1e9, // when it last redrew (ms)
    spX: 0.5, // (Run 23) what it last drew of the spider (its place, heading, shown, tame)
    spZ: 0.5,
    spYaw: 0.5,
    spLook: 0,
    youX: 0.5, // what it last drew of you and the beams
    youZ: 0.5,
    yaw: 0.5,
    loopSeen: -1,
    loopOn: false,
    branchSeen: -1,
    branchShown: -1,
    branchOn: false,
    loop: machine, // the live beams it draws (Act 1's machine and the branch: levels/act1.js, act2.js)
    branch: branchMachine,
    font: '', // its fonts and the sea, for the zoom and view they were made for
    fontLocked: '',
    fontBit: '',
    fontZoom: -1,
    sea: null,
    seaVer: -1,
    fenceOpen: new Uint8Array(FENCED.length), // (Run 20) each sector gate's fence open (dashed on the map)
    p: { x: 0.5, y: 0.5 }, // scratch
    w: { x: 0.5, z: 0.5 },
  }
  st.mx = st.my = 0
  st.rx = st.rz = NaN
  st.pulse = 0
  st.youX = st.youZ = st.yaw = NaN
  st.spX = st.spZ = st.spYaw = NaN
  st.spLook = -1
  return st
}

// Splits a name into at most two lines of similar length.
export function twoLines(name) {
  const words = name.split(' ')
  if (words.length < 2 || name.length < 9) return [name]
  let best = [name]
  let score = Infinity
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ')
    const b = words.slice(i).join(' ')
    const sc = Math.max(a.length, b.length)
    if (sc < score) {
      score = sc
      best = [a, b]
    }
  }
  return best
}

// The sectors changed (their states, a veil): their wedges and labels again.
export function setSectors(st, sectors) {
  const L = B().labelOut
  st.wedges = sectors.filter((s) => s.ring > 0).map((s) => ({ ...s.bounds, state: s.state, bit: s.bit }))
  st.labels = sectors.map((s) => {
    if (s.ring === 0) return { x: 0, z: DISC.gateR * B().gateLabelOut, lines: [s.name], locked: false, bit: '' } // (south of the column, over the landing spot's side)
    const r = s.bounds.inner + (s.bounds.outer - s.bounds.inner) * L
    const b = (s.bounds.from + s.bounds.to) / 2
    const open = isUnlocked(s)
    return { x: Math.sin(b) * r, z: -Math.cos(b) * r, lines: open ? twoLines(s.name) : ['???'], locked: !open, bit: s.state === 'solved' ? String(s.bit) : '' }
  })
  st.anyNew = sectors.some((s) => s.state === 'new')
  st.dirty = true
}

// The mouse moved to (sx, sy) (CSS pixels), or left (on false): the crosshair's readout.
export function setMouse(st, on, sx = 0, sy = 0) {
  st.mouseOn = on
  st.mx = sx
  st.my = sy
  st.dirty = true
  if (!on || !st.dev) return
  toWorld(st.view, sx, sy, st.w)
  const rx = Math.round(st.w.x * 10)
  const rz = Math.round(st.w.z * 10)
  if (rx === st.rx && rz === st.rz) return
  st.rx = rx
  st.rz = rz
  st.readout = `x ${(rx / 10).toFixed(1)}   z ${(rz / 10).toFixed(1)}`
}

// ONE FRAME (the loop's beat, while the map is open): should it redraw now?
// Set st.now (ms) first. A pan, a zoom, the mouse or the sectors: at once;
// your dot, the beams and the pulse: at most map.big.hz times a second, and
// only if they changed. No garbage (the time is read from its field: a
// number handed to a function would be boxed).
export function tickMap(st) {
  const now = st.now
  let due = st.dirty
  if (now - st.lastAt >= 1000 / Math.max(1, B().hz) - 4) {
    if (live.x !== st.youX || live.z !== st.youZ || live.yaw !== st.yaw) due = true
    const sp = live.spider
    if (sp.x !== st.spX || sp.z !== st.spZ || sp.yaw !== st.spYaw || sp.shown + sp.tame * 2 !== st.spLook) due = true
    if (st.anyNew) due = true
    const m = st.loop
    const b = st.branch
    if (m.on !== st.loopOn || (m.on && m.traced !== st.loopSeen)) due = true
    const bon = b.lit && b.prism >= 1
    if (bon !== st.branchOn || (bon && (b.traced !== st.branchSeen || b.shown !== st.branchShown))) due = true
  }
  if (!due) return false
  st.dirty = false
  st.lastAt = now
  st.youX = live.x
  st.youZ = live.z
  st.yaw = live.yaw
  st.spX = live.spider.x
  st.spZ = live.spider.z
  st.spYaw = live.spider.yaw
  st.spLook = live.spider.shown + live.spider.tame * 2
  st.loopOn = st.loop.on
  st.loopSeen = st.loop.traced
  st.branchOn = st.branch.lit && st.branch.prism >= 1
  st.branchSeen = st.branch.traced
  st.branchShown = st.branch.shown
  st.pulse = 0.5 + 0.5 * Math.sin((now / 1000) * (TAU / Math.max(0.1, config.world.sectors.newPulseSeconds)))
  return true
}

// ── RUN 18'S HOOKS ──────────────────────────────────────────────────────
// Run 18 (the world upgrade) adds two layers here, drawn in this order:
//  hills     the sand's hills, shaded (world/ground.js's heights), drawn
//            over the sea and under the sectors' colors
//  elements  the four element rings (Ring 1 Water, Ring 2 Earth, Ring 3
//            Air, Ring 4 Fire), drawn over the sectors' colors and under
//            the ring circles, the machines and the names
// Each is a function (ctx, st) drawing in world meters: drawMap has set the
// canvas so that (x, z) in meters lands on the screen (ctx.setTransform),
// and st.view.k is how many CSS pixels a meter is. Keep each garbage free
// (no new objects in a redraw).
export const RUN18_LAYERS = { hills: null, elements: null }

// ── THE DRAWING (no garbage) ────────────────────────────────────────────
function fonts(st) {
  if (st.fontZoom === st.view.zoom) return
  const C = B()
  st.fontZoom = st.view.zoom
  const px = C.labelPx * (1 + C.labelGrow * (st.view.zoom - 1))
  st.font = `${px.toFixed(1)}px ${C.labelFamily}`
  st.fontLocked = `${(px * 0.9).toFixed(1)}px ${C.lockedFamily}`
  st.fontBit = `${(px * 0.85).toFixed(1)}px ${C.lockedFamily}`
}
// the canvas in world meters (x right, z down: north up)
function worldSpace(ctx, st) {
  const v = st.view
  const d = st.dpr
  ctx.setTransform(d * v.k, 0, 0, d * v.k, d * (v.size / 2 - v.cx * v.k), d * (v.size / 2 - v.cz * v.k))
}
function screenSpace(ctx, st) {
  ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0)
}
const SECTOR_LOOK = { locked: 0, open: 1, new: 2, solved: 3 }
function wedgePath(ctx, w) {
  ctx.beginPath()
  ctx.arc(0, 0, w.outer, w.from - Math.PI / 2, w.to - Math.PI / 2, false)
  ctx.arc(0, 0, w.inner, w.to - Math.PI / 2, w.from - Math.PI / 2, true)
  ctx.closePath()
}
function drawSectors(ctx, st) {
  const C = B()
  const S = config.world.sectors
  for (let i = 0; i < st.wedges.length; i++) {
    const w = st.wedges[i]
    const look = SECTOR_LOOK[w.state]
    if (look === 0) {
      ctx.fillStyle = C.lockedFill
      ctx.globalAlpha = C.lockedAlpha
    } else if (look === 1) {
      ctx.fillStyle = S.openColor
      ctx.globalAlpha = C.openAlpha
    } else if (look === 2) {
      ctx.fillStyle = S.oneColor
      ctx.globalAlpha = C.newAlpha[0] + (C.newAlpha[1] - C.newAlpha[0]) * st.pulse
    } else {
      ctx.fillStyle = w.bit === 1 ? S.oneColor : S.zeroColor
      ctx.globalAlpha = w.bit === 1 ? C.oneAlpha : C.zeroAlpha
    }
    wedgePath(ctx, w)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}
function drawLines(ctx, st) {
  const C = B()
  const px = 1 / st.view.k // one CSS pixel in meters
  ctx.strokeStyle = C.line
  ctx.lineWidth = C.lineWidth * px
  for (let r = 0; r < DISC.rings; r++) {
    ctx.beginPath()
    ctx.arc(0, 0, DISC.gateR + r * DISC.ringW, 0, TAU)
    ctx.stroke()
  }
  for (let i = 0; i < DISC.slices; i++) {
    const b = (i + 0.5) * DISC.sliceAngle
    const s = Math.sin(b)
    const c = -Math.cos(b)
    ctx.beginPath()
    ctx.moveTo(s * DISC.gateR, c * DISC.gateR)
    ctx.lineTo(s * DISC.edge, c * DISC.edge)
    ctx.stroke()
  }
  ctx.strokeStyle = C.edgeLine
  ctx.lineWidth = C.lineWidth * 1.6 * px
  ctx.beginPath()
  ctx.arc(0, 0, DISC.edge, 0, TAU)
  ctx.stroke()
}
function drawPlan(ctx, st) {
  const C = B()
  const px = 1 / st.view.k
  const items = mapPlan().items
  for (let i = 0; i < items.length; i++) {
    const it = items[i]
    const h = it.hull
    if (h.length < 6) continue
    ctx.beginPath()
    ctx.moveTo(h[0], h[1])
    for (let j = 2; j < h.length; j += 2) ctx.lineTo(h[j], h[j + 1])
    ctx.closePath()
    const machineKind = it.kind === 'machine'
    ctx.fillStyle = machineKind ? C.machineFill : C.extraFill
    ctx.fill()
    ctx.strokeStyle = machineKind ? C.machineEdge : C.extraEdge
    ctx.lineWidth = px
    ctx.stroke()
    const f = it.front
    ctx.strokeStyle = C.machineFront
    ctx.lineWidth = 1.5 * px
    ctx.beginPath()
    ctx.moveTo(f[0], f[1])
    ctx.lineTo(f[2], f[3])
    ctx.stroke()
  }
  // the Gate column
  ctx.fillStyle = C.columnFill
  ctx.beginPath()
  ctx.arc(0, 0, config.world.gate.radius, 0, TAU)
  ctx.fill()
}
// (Run 20) the sector gates' walls: (Run 21) a thin line round its sector in the act's lamp color, its gate spot marked; (Run 22) gone once open; not drawn before it rises
function drawFences(ctx, st) {
  const C = B()
  const px = 1 / st.view.k
  const list = FENCE_MARKS()
  for (let i = 0; i < list.length; i++) {
    const f = list[i]
    if (st.fenceOpen[i] !== 0) continue // (2: not risen yet; 1: open, Run 22: gone)
    const P = f.pts
    const n = P.length / 2
    ctx.strokeStyle = f.color
    ctx.lineWidth = C.fenceWidth * px
    ctx.beginPath()
    for (let k = 0; k + 1 < n + f.closed; k++) {
      const j = (k + 1) % n
      ctx.moveTo(P[k * 2], P[k * 2 + 1])
      ctx.lineTo(P[j * 2], P[j * 2 + 1])
    }
    ctx.stroke()
    ctx.lineWidth = C.archWidth * px
    ctx.beginPath()
    ctx.moveTo(f.ax0, f.az0)
    ctx.lineTo(f.ax1, f.az1)
    ctx.stroke()
  }
}
// (Run 20) the light installations: small warm dots
function drawInstalls(ctx, st) {
  const C = B()
  const px = 1 / st.view.k
  const list = INSTALL_DOTS()
  for (let i = 0; i < list.length; i++) {
    const q = list[i]
    ctx.fillStyle = q.color
    ctx.beginPath()
    ctx.arc(q.x, q.z, C.installDot * px, 0, TAU)
    ctx.fill()
  }
}
let DOTS = null
const INSTALL_DOTS = () => DOTS ?? (DOTS = installPlan().list.map((q) => ({ x: q.x, z: q.z, color: config.installs.tints[q.tint] })))
let MARKS = null
const FENCE_MARKS = () =>
  MARKS ??
  (MARKS = FENCED.map((key) => {
    const fc = fenceAt(key)
    const k = config.map.fence.arch * 2
    // (Run 22) its wall's line on the seams, every 2 m (x, z pairs, a plain typed array: no garbage in a redraw), its gate spot's mark out of it
    const line = fc.line.path.filter((_, i, all) => i % 8 === 0 || i === all.length - 1)
    const pts = new Float64Array(line.length * 2)
    line.forEach((p, i) => {
      pts[i * 2] = p.x
      pts[i * 2 + 1] = p.z
    })
    return { key, pts, closed: fc.line.closed ? 1 : 0, color: fc.lamp, ax0: fc.arch.x, az0: fc.arch.z, ax1: fc.arch.x + fc.arch.nx * k, az1: fc.arch.z + fc.arch.nz * k }
  }))
// (Run 20) the fences as the progress has them (Run 22: open ones are gone)
export function setFences(st, p) {
  for (let i = 0; i < FENCED.length; i++) st.fenceOpen[i] = !fenceUp(p, FENCED[i]) ? 2 : fenceOpen(p, FENCED[i]) ? 1 : 0 // (Run 21: 2 = not risen yet: not drawn)
  st.dirty = true
}
function drawTrace(ctx, tr, st) {
  let left = st.left
  ctx.beginPath()
  for (let i = 0; i < tr.n && left > 0; i++) {
    const s = tr.segs[i]
    const dx = s.bx - s.ax
    const dz = s.bz - s.az
    const len = Math.sqrt(dx * dx + dz * dz) || 1
    const k = left >= len ? 1 : left / len
    ctx.moveTo(s.ax, s.az)
    ctx.lineTo(s.ax + dx * k, s.az + dz * k)
    left -= len
  }
  ctx.stroke()
}
function drawBeams(ctx, st) {
  const C = B()
  ctx.lineWidth = C.beamWidth / st.view.k
  ctx.lineCap = 'round'
  if (st.loopOn) {
    ctx.strokeStyle = C.loopColor
    st.left = Infinity
    drawTrace(ctx, st.loop.trace, st)
  }
  if (st.branchOn) {
    ctx.strokeStyle = C.branchColor
    st.left = st.branch.shown
    drawTrace(ctx, st.branch.trace, st)
  }
  ctx.lineCap = 'butt'
}
// the names, in screen space (their size in pixels), at their world spots
function drawLabels(ctx, st) {
  const C = B()
  fonts(st)
  const v = st.view
  const half = v.size / 2
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.lineWidth = 3
  ctx.strokeStyle = C.labelHalo
  const lh = C.labelPx * (1 + C.labelGrow * (v.zoom - 1)) * 1.15
  for (let i = 0; i < st.labels.length; i++) {
    const l = st.labels[i]
    const px = half + (l.x - v.cx) * v.k // (worked out here: a number handed to a function is boxed)
    const py = half + (l.z - v.cz) * v.k
    if (px < -80 || py < -80 || px > v.size + 80 || py > v.size + 80) continue
    ctx.font = l.locked ? st.fontLocked : st.font
    ctx.fillStyle = l.locked ? C.lockedLabel : C.label
    const n = l.lines.length
    const y0 = py - ((n - 1) * lh) / 2 - (l.bit ? lh * 0.35 : 0)
    for (let j = 0; j < n; j++) {
      ctx.strokeText(l.lines[j], px, y0 + j * lh)
      ctx.fillText(l.lines[j], px, y0 + j * lh)
    }
    if (l.bit) {
      ctx.font = st.fontBit
      ctx.strokeText(l.bit, px, y0 + n * lh)
      ctx.fillText(l.bit, px, y0 + n * lh)
    }
  }
  // N, just past the rim
  ctx.font = st.font
  ctx.fillStyle = C.label
  ctx.fillText('N', half - v.cx * v.k, half + (-(DISC.edge + B().room * 0.55) - v.cz) * v.k)
}
function drawYou(ctx, st) {
  const C = B()
  const v = st.view
  const p = st.p
  p.x = v.size / 2 + (st.youX - v.cx) * v.k
  p.y = v.size / 2 + (st.youZ - v.cz) * v.k
  const s = C.youSize
  const fx = -Math.sin(st.yaw) // where you face, on the screen (x right, y down: z)
  const fy = -Math.cos(st.yaw)
  ctx.fillStyle = C.youHalo
  ctx.beginPath()
  ctx.arc(p.x, p.y, s * 0.9, 0, TAU)
  ctx.fill()
  ctx.fillStyle = C.youArrow
  ctx.strokeStyle = C.labelHalo
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(p.x + fx * s, p.y + fy * s)
  ctx.lineTo(p.x - fx * s * 0.45 - fy * s * 0.55, p.y - fy * s * 0.45 + fx * s * 0.55)
  ctx.lineTo(p.x - fx * s * 0.2, p.y - fy * s * 0.2)
  ctx.lineTo(p.x - fx * s * 0.45 + fy * s * 0.55, p.y - fy * s * 0.45 - fx * s * 0.55)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = C.youDot
  ctx.beginPath()
  ctx.arc(p.x, p.y, 2, 0, TAU)
  ctx.fill()
}
// (Run 23) the spider: a small red marker with its heading (grey once tame; none when it is switched off)
function drawSpider(ctx, st) {
  if ((st.spLook & 1) === 0) return
  const C = B().spider
  const v = st.view
  const p = st.p
  p.x = v.size / 2 + (st.spX - v.cx) * v.k
  p.y = v.size / 2 + (st.spZ - v.cz) * v.k
  const s = C.size
  const fx = Math.sin(st.spYaw) // its heading on the screen (x right, y down: z)
  const fy = Math.cos(st.spYaw)
  ctx.fillStyle = (st.spLook & 2) === 2 ? C.tame : C.color
  ctx.strokeStyle = C.edge
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(p.x + fx * s, p.y + fy * s)
  ctx.lineTo(p.x - fx * s * 0.6 - fy * s * 0.7, p.y - fy * s * 0.6 + fx * s * 0.7)
  ctx.lineTo(p.x - fx * s * 0.3, p.y - fy * s * 0.3)
  ctx.lineTo(p.x - fx * s * 0.6 + fy * s * 0.7, p.y - fy * s * 0.6 - fx * s * 0.7)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
}
function drawCrosshair(ctx, st) {
  const C = B()
  const v = st.view
  ctx.strokeStyle = C.crosshair
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, st.my)
  ctx.lineTo(v.size, st.my)
  ctx.moveTo(st.mx, 0)
  ctx.lineTo(st.mx, v.size)
  ctx.stroke()
  ctx.font = C.readoutFont
  ctx.textAlign = st.mx > v.size * 0.6 ? 'right' : 'left'
  ctx.textBaseline = 'bottom'
  const dx = st.mx > v.size * 0.6 ? -10 : 10
  ctx.lineWidth = 3
  ctx.strokeStyle = C.labelHalo
  ctx.strokeText(st.readout, st.mx + dx, st.my - 8)
  ctx.fillStyle = C.readout
  ctx.fillText(st.readout, st.mx + dx, st.my - 8)
}
// The whole map, into a 2D context (the canvas is size × dpr device pixels).
export function drawMap(ctx, st) {
  const C = B()
  const v = st.view
  screenSpace(ctx, st)
  ctx.clearRect(0, 0, v.size, v.size)
  worldSpace(ctx, st)
  // the sea (its gradient made again only when the view changed)
  if (st.seaVer !== v.ver || !st.sea) {
    st.seaVer = v.ver
    st.sea = ctx.createRadialGradient(0, 0, 0, 0, 0, DISC.edge)
    st.sea.addColorStop(0, C.sea[0])
    st.sea.addColorStop(0.6, C.sea[1])
    st.sea.addColorStop(1, C.sea[2])
  }
  ctx.fillStyle = st.sea
  ctx.beginPath()
  ctx.arc(0, 0, DISC.edge, 0, TAU)
  ctx.fill()
  if (RUN18_LAYERS.hills) RUN18_LAYERS.hills(ctx, st)
  drawSectors(ctx, st)
  // the Gate area
  ctx.fillStyle = C.gateFill
  ctx.beginPath()
  ctx.arc(0, 0, DISC.gateR, 0, TAU)
  ctx.fill()
  if (RUN18_LAYERS.elements) RUN18_LAYERS.elements(ctx, st)
  drawLines(ctx, st)
  drawPlan(ctx, st)
  drawFences(ctx, st)
  drawInstalls(ctx, st)
  drawBeams(ctx, st)
  screenSpace(ctx, st)
  drawLabels(ctx, st)
  drawSpider(ctx, st)
  drawYou(ctx, st)
  if (st.dev && st.mouseOn) drawCrosshair(ctx, st)
}

