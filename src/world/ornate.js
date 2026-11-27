import { BoxGeometry, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, LatheGeometry, Quaternion as Quat, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3 } from 'three'
import config from '../game.config.js'
import { PART, spin, tag } from './switchboardParts.js'

// THE ORNATE PARTS KIT (Run 9): steampunk meets Mozart meets industrial.
// Every helper pushes tagged pieces (switchboardParts.js tag: each vertex
// knows its part, and turning pieces their spin channel) into a parts list
// that the machine then merges into one draw. Scene space: x left to right
// as you face the machine, y up from the sand, z toward the Gate.
//  rod, rivets, scroll (curled brass filigree), lantern, plaque frame,
//  gauge (a pressure gauge with a live needle), gear (teeth, turning),
//  pipe (with flanges), valve (a valve wheel), chain (real links), organ
//  pipes, a carved stone base (stepped, with a molding).

const V = (x, y, z) => new Vector3(x, y, z)

// A box (tagged).
export const box = (w, h, d, x, y, z, part) => tag(new BoxGeometry(w, h, d).translate(x, y, z), part)
// An upright cylinder (tagged).
export const cyl = (r0, r1, h, x, y, z, part, seg = 16) => tag(new CylinderGeometry(r0, r1, h, seg).translate(x, y, z), part)
// A ball (tagged).
export const ball = (r, x, y, z, part, seg = 12) => tag(new SphereGeometry(r, seg, Math.max(6, seg >> 1)).translate(x, y, z), part)

// A round rod from a to b.
export function rod(a, b, r, part, seg = 10, r1 = r) {
  const d = new Vector3().subVectors(b, a)
  const len = d.length()
  const g = new CylinderGeometry(r1, r, len, seg).rotateX(Math.PI / 2)
  g.lookAt(d)
  return tag(g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), part)
}

// Rivets: `count` small domes from a to b on a face whose outward normal is `normal`.
export function rivets(parts, a, b, count, r, normal, part = PART.brass) {
  const q = new Quat().setFromUnitVectors(V(0, 1, 0), normal.clone().normalize())
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1)
    const dome = new SphereGeometry(r, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).applyQuaternion(q)
    parts.push(tag(dome.translate(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t), part))
  }
}

// CURLED BRASS FILIGREE: a scroll in the plane facing +z (at depth z): a
// spiral curling in from its tail, `size` meters across, `turns` turns,
// mirrored by flip (1 or −1), turned by rot (radians) in its plane.
export function scroll(parts, x, y, z, size, { turns = 1.6, flip = 1, rot = 0, tube = 0.008, part = PART.brass, tail = 0.6 } = {}) {
  const pts = []
  const n = 36
  const total = turns * Math.PI * 2
  // the tail: a gentle S leading into the curl
  for (let i = 0; i <= 8; i++) {
    const u = i / 8
    pts.push([size * (1.0 + tail * (1 - u)), size * 0.35 * Math.sin(u * Math.PI) * -0.6])
  }
  for (let i = 1; i <= n; i++) {
    const th = (i / n) * total
    const r = size * (1 - (0.82 * th) / total)
    pts.push([Math.cos(th) * r, Math.sin(th) * r])
  }
  const c = Math.cos(rot)
  const s = Math.sin(rot)
  const curve = new CatmullRomCurve3(pts.map(([px, py]) => V(x + flip * (px * c - py * s), y + (px * s + py * c), z)))
  parts.push(tag(new TubeGeometry(curve, 64, tube, 5, false), part))
  parts.push(ball(tube * 1.8, x + flip * (pts[pts.length - 1][0] * c - pts[pts.length - 1][1] * s), y + (pts[pts.length - 1][0] * s + pts[pts.length - 1][1] * c), z, part, 6))
}

// A PAIR OF SCROLLS mirrored about x (a crest).
export function crest(parts, x, y, z, size, opts = {}) {
  scroll(parts, x - size * 1.05, y, z, size, { ...opts, flip: -1 })
  scroll(parts, x + size * 1.05, y, z, size, { ...opts, flip: 1 })
  parts.push(ball(size * 0.22, x, y + size * 0.1, z, opts.part ?? PART.polished, 10))
}

// AN ORNATE LANTERN on the sand (its foot at x, y, z; s = size): a brass
// foot and cap, four posts, glass round a flame, curls on the cap and a
// ring to carry it by. Its light's height above its foot: lanternLightY(s).
export const lanternLightY = (s = config.lantern.size) => config.lantern.flameY * s
export function lantern(parts, x, y, z, s = config.lantern.size) {
  const k = s
  parts.push(tag(new LatheGeometry([new Vector2(0, 0), new Vector2(0.15, 0), new Vector2(0.15, 0.025), new Vector2(0.11, 0.05), new Vector2(0.12, 0.08), new Vector2(0.095, 0.11), new Vector2(0.0, 0.11)].map((p) => p.multiplyScalar(k)), 18).translate(x, y, z), PART.patina))
  parts.push(tag(new TorusGeometry(0.135 * k, 0.012 * k, 6, 20).rotateX(Math.PI / 2).translate(x, y + 0.03 * k, z), PART.polished))
  // the glass (an eight-sided chimney) and the flame
  parts.push(tag(new CylinderGeometry(0.075 * k, 0.085 * k, 0.46 * k, 8, 1, false).translate(x, y + 0.34 * k, z), PART.lanternGlass))
  parts.push(tag(new SphereGeometry(0.028 * k, 10, 8).scale(1, 1.9, 1).translate(x, y + lanternLightY(k), z), PART.flame))
  // four posts, with balls at their feet
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4
    const px = x + Math.cos(a) * 0.1 * k
    const pz = z + Math.sin(a) * 0.1 * k
    parts.push(cyl(0.008 * k, 0.008 * k, 0.5 * k, px, y + 0.36 * k, pz, PART.brass, 6))
    parts.push(ball(0.016 * k, px, y + 0.12 * k, pz, PART.polished, 8))
  }
  // the cap: a stepped brass dome, a finial and a carrying ring
  parts.push(tag(new LatheGeometry([new Vector2(0, 0), new Vector2(0.13, 0), new Vector2(0.13, 0.02), new Vector2(0.1, 0.05), new Vector2(0.05, 0.11), new Vector2(0.03, 0.13), new Vector2(0, 0.13)].map((p) => p.multiplyScalar(k)), 18).translate(x, y + 0.6 * k, z), PART.brass))
  parts.push(ball(0.025 * k, x, y + 0.76 * k, z, PART.polished, 10))
  parts.push(tag(new TorusGeometry(0.045 * k, 0.007 * k, 6, 16).translate(x, y + 0.83 * k, z), PART.brass))
  // (Run 18) the jester's small brass bells on its top: each hangs from a
  // little arm off the cap and swings a little (its own spin channel past
  // the machine's 8: the shader swings it on the world's clock)
  const J = config.jester.bells
  for (let i = 0; i < J.count; i++) {
    const a = (i / J.count) * Math.PI * 2 + 0.6
    const ax = x + Math.cos(a) * J.out * k
    const az = z + Math.sin(a) * J.out * k
    const hy = y + J.y * k
    parts.push(tag(new CylinderGeometry(0.004 * k, 0.004 * k, J.out * k, 4).rotateZ(Math.PI / 2).rotateY(-a).translate(x + Math.cos(a) * J.out * 0.5 * k, hy, z + Math.sin(a) * J.out * 0.5 * k), PART.brass))
    const bell = [
      tag(new LatheGeometry([new Vector2(0, 0), new Vector2(0.006, -0.002), new Vector2(0.012, -0.012), new Vector2(0.016, -0.026), new Vector2(0.022, -0.034), new Vector2(0.02, -0.036), new Vector2(0, -0.03)].map((p) => p.multiplyScalar(J.size * k)), 10).translate(ax, hy, az), PART.polished),
      ball(0.005 * J.size * k, ax, hy - 0.03 * J.size * k, az, PART.brass, 6),
    ]
    for (const g of bell) parts.push(spin(g, 8 + i, ax, hy, az, Math.sin(a), 0, -Math.cos(a)))
  }
  // curls round the cap
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2
    const g = []
    scroll(g, 0, 0, 0, 0.035 * k, { turns: 1.3, tube: 0.004 * k, tail: 0.3 })
    for (const p of g) {
      p.rotateY(-a + Math.PI / 2)
      p.translate(x + Math.cos(a) * 0.11 * k, y + 0.64 * k, z + Math.sin(a) * 0.11 * k)
      parts.push(p)
    }
  }
}

// A PLAQUE'S ORNATE FRAME (facing +z, middle at x, y, z): a brass plate, a
// raised polished border, rosettes in the corners, rivets, and curls above
// and below. The plate's front is at z + d/2.
export function plaqueFrame(parts, x, y, z, w, h, d) {
  parts.push(box(w, h, d, x, y, z, PART.brass))
  const b = 0.028
  const f = z + d / 2 + 0.008
  parts.push(box(w + 0.02, b, 0.022, x, y + h / 2 - b / 2, f - 0.004, PART.polished))
  parts.push(box(w + 0.02, b, 0.022, x, y - h / 2 + b / 2, f - 0.004, PART.polished))
  parts.push(box(b, h, 0.022, x - w / 2 + b / 2, y, f - 0.004, PART.polished))
  parts.push(box(b, h, 0.022, x + w / 2 - b / 2, y, f - 0.004, PART.polished))
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) parts.push(ball(0.024, x + sx * (w / 2 - b / 2), y + sy * (h / 2 - b / 2), f + 0.004, PART.polished, 10))
  rivets(parts, V(x - w / 2 + 0.06, y + h / 2 - 0.05, f), V(x + w / 2 - 0.06, y + h / 2 - 0.05, f), 6, 0.008, V(0, 0, 1))
  rivets(parts, V(x - w / 2 + 0.06, y - h / 2 + 0.05, f), V(x + w / 2 - 0.06, y - h / 2 + 0.05, f), 6, 0.008, V(0, 0, 1))
  crest(parts, x, y + h / 2 + 0.06, f - 0.01, 0.06, { tube: 0.007 })
  crest(parts, x, y - h / 2 - 0.05, f - 0.01, 0.045, { tube: 0.006, rot: Math.PI })
}

// A PRESSURE GAUGE facing +z (middle x, y, z: its face; r: its radius):
// a brass case, a polished bezel, the face (ticks drawn by the shader:
// PART.gauge) and a needle on spin channel `channel` (0 = pointing up).
export function gauge(parts, x, y, z, r, channel) {
  parts.push(tag(new CylinderGeometry(r * 1.08, r * 1.12, r * 0.5, 24).rotateX(Math.PI / 2).translate(x, y, z - r * 0.25), PART.brass))
  parts.push(tag(new TorusGeometry(r * 1.02, r * 0.09, 8, 28).translate(x, y, z + 0.004), PART.polished))
  parts.push(tag(new CylinderGeometry(r * 0.97, r * 0.97, 0.006, 28).rotateX(Math.PI / 2).translate(x, y, z), PART.gauge, { aSpin: [4, [x, y, z, -1]], aAxis: [3, [0, 0, 1]] }))
  const needle = tag(new BoxGeometry(r * 0.06, r * 0.82, 0.006).translate(x, y + r * 0.3, z + 0.012), PART.iron)
  parts.push(spin(needle, channel, x, y, z, 0, 0, 1))
  parts.push(ball(r * 0.09, x, y, z + 0.014, PART.polished, 8))
  // a pipe stub out of its back, down into the machine
  parts.push(cyl(r * 0.18, r * 0.18, r * 0.9, x, y - r * 1.4, z - r * 0.3, PART.brass, 8))
}

// A GEAR: `teeth` teeth, outer radius r, `width` thick, facing +z at (x, y,
// z); spokes; on spin channel `channel` (turning about its own axis, z).
// axis: 'z' (facing +z), 'x' (facing +x) or 'y' (lying flat).
export function gear(parts, x, y, z, r, teeth, width, channel, part = PART.brass, axis = 'z') {
  const sh = new Shape()
  const root = r * 0.86
  const steps = teeth * 4
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2
    const q = i % 4
    const rr = q === 1 || q === 2 ? r : root
    if (i === 0) sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr)
    else sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr)
  }
  // lightening holes between spokes
  const holes = Math.max(3, Math.min(6, Math.round(teeth / 4)))
  for (let k = 0; k < holes; k++) {
    const a = ((k + 0.5) / holes) * Math.PI * 2
    const hr = r * 0.2
    const hc = r * 0.52
    const hole = new Shape()
    hole.absarc(Math.cos(a) * hc, Math.sin(a) * hc, hr, 0, Math.PI * 2, true)
    sh.holes.push(hole)
  }
  const g = new ExtrudeGeometry(sh, { depth: width, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -width / 2)
  const hub = new CylinderGeometry(r * 0.2, r * 0.2, width * 1.6, 12).rotateX(Math.PI / 2)
  const orient = (geo) => {
    if (axis === 'x') geo.rotateY(Math.PI / 2)
    else if (axis === 'y') geo.rotateX(Math.PI / 2)
    return geo.translate(x, y, z)
  }
  const ax = axis === 'x' ? [1, 0, 0] : axis === 'y' ? [0, 1, 0] : [0, 0, 1]
  parts.push(spin(tag(orient(g), part), channel, x, y, z, ...ax))
  parts.push(spin(tag(orient(hub), PART.iron), channel, x, y, z, ...ax))
}

// A PIPE through points (meters), radius r, with flanges at its joints and ends.
export function pipe(parts, pts, r, part = PART.patina, flanges = true) {
  const curve = new CatmullRomCurve3(pts.map((p) => V(...p)), false, 'catmullrom', 0.05)
  parts.push(tag(new TubeGeometry(curve, Math.max(8, pts.length * 10), r, 10, false), part))
  if (!flanges) return
  for (let i = 0; i < pts.length; i++) {
    if (i > 0 && i < pts.length - 1) continue
    const a = V(...pts[i])
    const b = V(...pts[i === 0 ? 1 : i - 1])
    const d = new Vector3().subVectors(b, a).normalize()
    const f = rod(a.clone().addScaledVector(d, 0.01), a.clone().addScaledVector(d, 0.045), r * 1.55, PART.brass, 12)
    parts.push(f)
  }
}

// A VALVE WHEEL facing direction (nx, ny, nz) at (x, y, z), radius r:
// a rim, spokes and a hub (on spin channel `channel`, or still: −1).
export function valve(parts, x, y, z, r, normal = V(0, 0, 1), channel = -1, part = PART.brass) {
  const g = []
  g.push(tag(new TorusGeometry(r, r * 0.12, 6, 24), part))
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2
    g.push(rod(V(0, 0, 0), V(Math.cos(a) * r, Math.sin(a) * r, 0), r * 0.07, part, 6))
  }
  g.push(tag(new CylinderGeometry(r * 0.2, r * 0.2, r * 0.35, 10).rotateX(Math.PI / 2), PART.iron))
  for (let i = 0; i < 4; i++) {
    const a = (i / 4 + 0.125) * Math.PI * 2
    g.push(ball(r * 0.13, Math.cos(a) * r, Math.sin(a) * r, 0, PART.polished, 6))
  }
  const q = new Quat().setFromUnitVectors(V(0, 0, 1), normal.clone().normalize())
  for (const p of g) {
    p.applyQuaternion(q).translate(x, y, z)
    if (channel >= 0) spin(p, channel, x, y, z, normal.x, normal.y, normal.z)
    parts.push(p)
  }
}

// A CHAIN of real links hanging from a to b (alternating links turned 90°).
export function chain(parts, a, b, link = 0.05, wire = 0.007, part = PART.iron) {
  const d = new Vector3().subVectors(b, a)
  const len = d.length()
  const n = Math.max(1, Math.floor(len / (link * 0.78)))
  const dir = d.clone().normalize()
  const q = new Quat().setFromUnitVectors(V(0, 1, 0), dir)
  for (let i = 0; i < n; i++) {
    const g = new TorusGeometry(link * 0.32, wire, 5, 10).scale(1, 1.6, 1)
    if (i % 2) g.rotateY(Math.PI / 2)
    g.applyQuaternion(q)
    const p = a.clone().addScaledVector(dir, (i + 0.5) * (len / n))
    parts.push(tag(g.translate(p.x, p.y, p.z), part))
  }
}

// ORGAN PIPES: a row of n pipes standing at y0, from x0 to x1 at depth z,
// tallest in the middle (up to h), each with a mouth (a dark slot) and a foot.
export function organPipes(parts, x0, x1, y0, z, n, h, r) {
  for (let i = 0; i < n; i++) {
    const u = n === 1 ? 0.5 : i / (n - 1)
    const x = x0 + (x1 - x0) * u
    const hh = h * (0.55 + 0.45 * Math.sin(u * Math.PI))
    parts.push(cyl(r, r, hh, x, y0 + 0.08 + hh / 2, z, PART.polished, 14))
    parts.push(cyl(r * 0.35, r, 0.1, x, y0 + 0.04, z, PART.brass, 10))
    parts.push(tag(new TorusGeometry(r * 1.02, r * 0.12, 5, 14).rotateX(Math.PI / 2).translate(x, y0 + 0.08 + hh, z), PART.brass))
    parts.push(box(r * 1.1, r * 1.2, 0.01, x, y0 + 0.08 + hh * 0.22, z + r * 0.96, PART.slot))
  }
}

// A CARVED STONE BASE (a stepped plinth with a molding): w × d at the
// foot, h tall, its top at y0 + h; centered on (x, z).
export function stoneBase(parts, x, z, w, d, h, y0 = 0) {
  parts.push(box(w, h * 0.5, d, x, y0 + h * 0.25, z, PART.stone))
  parts.push(box(w - 0.06, h * 0.12, d - 0.06, x, y0 + h * 0.56, z, PART.stone))
  parts.push(box(w - 0.12, h * 0.38, d - 0.12, x, y0 + h * 0.81, z, PART.stone))
  // a rounded molding round the step
  for (const [sx, sz, len, rot] of [[0, 1, w - 0.04, 0], [0, -1, w - 0.04, 0], [1, 0, d - 0.04, 1], [-1, 0, d - 0.04, 1]]) {
    const g = new CylinderGeometry(0.03, 0.03, len, 8).rotateZ(Math.PI / 2)
    if (rot) g.rotateY(Math.PI / 2)
    parts.push(tag(g.translate(x + sx * (w / 2 - 0.03), y0 + h * 0.5, z + sz * (d / 2 - 0.03)), PART.stone))
  }
}
