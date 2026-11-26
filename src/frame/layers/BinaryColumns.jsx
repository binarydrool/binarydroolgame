// LAYER: live streaming glowing gold 0s and 1s on both sides of the gate,
// in three depth rows: back (many small, dim, soft columns), middle, and
// front (the big bright digits). Each row is ONE instanced draw call that
// covers both sides. Every column has its own speed; each row has its own
// parallax depth. During the opening they rain in from above, back row
// first, then middle, then front. Each column's bright heads (heads) have a
// short smooth trail, fully gone trailLength digits behind them. Between
// the streams, single 1s and 0s pop up here and there, drift up while they fade in, hold and fade out, brightest
// beside the gate (Pops: one more draw call for
// all three rows). Columns and pops crowd toward the gate's edges, thinning
// further out (cluster). Settings: config.binaryColumns
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, CanvasTexture, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, PlaneGeometry } from 'three'
import { usePortal, useLayer, color, introTime, verticalShift, gateLightEdges, beat, smooth, INTRO_DONE } from '../layout.js'
import { NOISE, useShader } from '../glsl.js'

export const ROWS = ['back', 'middle', 'front']

// A tiny picture with "0" on the left half and "1" on the right half.
// It has mipmaps, so far rows can sample it blurred for free.
export function makeDigitAtlas() {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 128
  const tex = new CanvasTexture(c)
  tex.minFilter = LinearMipmapLinearFilter
  tex.magFilter = LinearFilter
  tex.generateMipmaps = true
  const draw = () => {
    const g = c.getContext('2d')
    g.clearRect(0, 0, 256, 128)
    g.fillStyle = '#fff'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = '600 104px "Noto Sans Mono", ui-monospace, Menlo, monospace'
    g.fillText('0', 64, 68)
    g.fillText('1', 192, 68)
    tex.needsUpdate = true
  }
  draw()
  document.fonts?.load('600 104px "Noto Sans Mono"').then(draw).catch(() => {})
  return tex
}

export function rand(seed) {
  let s = seed >>> 0
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296
}

const VERT = /* glsl */ `
attribute vec4 aRect;   // center x, bottom y, width, height (3D units)
attribute vec4 aCol;    // speed, seed, brightness, digit height (0 = the row's uCellH)
attribute vec2 aRain;   // opening: when this column starts raining in, and how long its fall takes (seconds)
uniform float uCellH;
varying vec2 vUv;
varying vec4 vCol;
varying vec2 vRain;
varying float vRows;
varying float vAspect;
void main() {
  vUv = uv;
  vCol = aCol;
  vRain = aRain;
  float cellH = aCol.w > 0.0 ? aCol.w : uCellH;
  vRows = aRect.w / cellH;
  vAspect = aRect.z / cellH;
  vec3 p = vec3(aRect.x + position.x * aRect.z, aRect.y + (position.y + 0.5) * aRect.w, 0.0);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`

const FRAG = /* glsl */ `
uniform sampler2D uAtlas;
uniform float uTime;
uniform float uIntro;
uniform float uDensity;
uniform float uFlicker;
uniform float uGlow;
uniform float uBias;
uniform float uBottomFade;
uniform float uTopFade;
uniform float uTrail;   // the head's trail length in digits: fully gone this many digits behind it (0 = the old long trail down the whole column)
uniform float uRest;    // brightness of the digits away from any head (0 = fully see-through)
uniform float uHeads;   // bright leading digits per column, evenly spaced (1 = one)
uniform vec3 uColor;
uniform vec3 uHead;
varying vec2 vUv;
varying vec4 vCol;
varying vec2 vRain;
varying float vRows;
varying float vAspect;
${NOISE}
void main() {
  float speed = vCol.x;
  float seed = vCol.y;
  float down = 1.0 - vUv.y;                       // 0 at the top

  // the opening: the column's front falls from the top to the sand
  float front = (uIntro - vRain.x) / max(vRain.y, 0.001) * 1.15;
  if (front <= down) discard;

  float yy = down * vRows - uTime * speed * 2.2;
  float row = floor(yy);
  vec2 cell = vec2(vUv.x, fract(yy));
  float present = step(hash12(vec2(seed * 1.37, row)), uDensity);
  float flick = floor(uTime * (0.3 + 2.5 * hash12(vec2(row, seed))) * uFlicker);
  float bit = step(0.5, hash12(vec2(seed + flick * 7.13, row * 1.71)));

  // fit the square glyph into the (narrower) cell; uBias blurs far rows
  vec2 g = vec2((cell.x - 0.5) * vAspect / 0.92 + 0.5, (cell.y - 0.5) / 0.92 + 0.5);
  // soft cell edges (no hard lines between digits, even on blurred rows)
  float inside = smoothstep(-0.03, 0.05, g.y) * (1.0 - smoothstep(0.95, 1.03, g.y)) * smoothstep(-0.03, 0.05, g.x) * (1.0 - smoothstep(0.95, 1.03, g.x));
  float glyph = texture2D(uAtlas, vec2((clamp(g.x, 0.0, 1.0) + bit) * 0.5, 1.0 - clamp(g.y, 0.0, 1.0)), uBias).r * inside;

  // bright "head" running down each column with a fading tail
  // (the heads move at the same speed as always; only the trail is short)
  float head = fract(uTime * speed * 0.07 + seed * 7.0);
  float nH = max(1.0, uHeads);
  float behind = fract((head - down) * nH) / nH;   // column share behind the nearest head
  float trail;
  float isHead;
  if (uTrail > 0.0) {
    // short and smooth, measured in digits and fading continuously down the
    // pixels (no steps): drops fast right behind the head (the next digit or
    // two gold), and reaches exactly zero uTrail digits behind it, landing
    // softly (no hard cut). A soft front edge so the head has no hard cut.
    float db = behind * vRows;             // digits behind the head
    float da = (1.0 / nH - behind) * vRows; // digits ahead of it (to the next head below)
    float soft = 1.0 - smoothstep(0.0, 0.7, da);
    float x = clamp(db / uTrail, 0.0, 1.0);
    trail = max(pow(1.0 - x, 1.8), soft);
    isHead = max(1.0 - smoothstep(0.2, 1.1, db), soft);
  } else {
    trail = pow(1.0 - behind, 2.6);
    isHead = 1.0 - smoothstep(0.0, 1.6 / vRows, behind);
  }
  float b = (uRest + 0.95 * trail) * vCol.z;
  // the bright leading edge while it rains in
  float ld = (front - down) * vRows * 0.6;
  float lead = front < 1.2 ? exp(-ld * ld) : 0.0;

  float fade = smoothstep(0.0, max(uBottomFade, 0.001), vUv.y) * (uTopFade > 0.0 ? smoothstep(0.0, uTopFade, down) : 1.0);
  float hot = max(isHead, lead);
  vec3 c = mix(uColor, uHead, hot) * (b + isHead * 1.2 * vCol.z + lead * 1.6);
  gl_FragColor = vec4(c * glyph * max(present, lead) * fade * uGlow, 1.0);
}
`

// Places one row's columns on both sides of the gate.
// Crowding toward the gate (binaryColumns.cluster): d is a share of the
// strip's width measured from its GATE side (0 = right at the gate, 1 = the
// outer edge). Evenly spread shares come out packed toward the gate and
// thinning outward: (1 + c) / (1 - c) times as dense at the gate as at the
// outer edge, a smooth straight-line change in between, never stacking up.
// Same number of columns and pops, just placed differently. c = 0: even.
export const clusterOf = (s) => Math.min(0.9, Math.max(0, s?.cluster ?? 0))
export const clusterShare = (d, c) => d * (1 - c) + c * d * d

function buildRow(name, idx, row, s, lay, layout, share, ic) {
  const n = Math.max(1, Math.round((row.count ?? 8) * share))
  const r = rand(1000 + idx * 7919)
  const cellH = ((row.digitSize ?? 1.4) / 100) * layout.H
  const w = cellH * 0.78
  const variety = s.speedVariety ?? 1
  const reach = row.reach ?? 0
  const lift = row.lift ?? 0
  const P = ic?.pillars ?? { start: 0, length: 1 }
  const c = clusterOf(s)
  const rect = []
  const col = []
  const rain = []
  ;[
    [lay.binaryLeft, true],
    [lay.binaryRight, false],
  ].forEach(([strip, gateOnRight]) => {
    const left = gateOnRight ? strip.left - reach : strip.left
    const right = gateOnRight ? strip.right : strip.right + reach
    for (let i = 0; i < n; i++) {
      const even = Math.min(1, Math.max(0, (i + 0.5 + (r() - 0.5) * 0.7) / n))
      // crowd toward the gate (the left strip's gate side is its right edge)
      const d = clusterShare(gateOnRight ? 1 - even : even, c)
      const u = gateOnRight ? 1 - d : d
      const xp = left + u * (right - left)
      const top = strip.top - r() * 3
      const bottom = strip.bottom - lift - r() * lift * 0.4
      const [x, y0] = layout.pt(xp, top)
      const [, y1] = layout.pt(xp, bottom)
      rect.push(x, y1, w, y0 - y1)
      const nearGate = gateOnRight ? u : 1 - u
      const bright = (row.brightness ?? 1) * (0.35 + 0.65 * r()) * (0.55 + 0.45 * nearGate)
      col.push((row.speed ?? 1) * (1 + (r() - 0.5) * variety), r() * 100, bright, 0)
      rain.push(P.start + P.length * (idx * 0.18 + r() * 0.22), P.length * 0.45 * (0.8 + r() * 0.4))
    }
  })
  return { count: n * 2, cellH, rect: new Float32Array(rect), col: new Float32Array(col), rain: new Float32Array(rain), name }
}

function Row({ name, idx, atlas }) {
  const { layout, lay, quality, config, parallax } = usePortal()
  const { order, settings: s } = useLayer()
  const row = s.rows?.[name] ?? {}
  const group = useRef()
  const share = quality.columns ?? 1

  const built = useMemo(() => buildRow(name, idx, row, s, lay, layout, share, config.intro), [name, idx, row, s, lay, layout, share, config.intro])

  useFrame(() => {
    // this row's own sideways parallax (the layer around it already slides by
    // s.depth). Only the far back row also moves up and down, a little.
    const k = (config.parallax.amount / 100) * layout.W * ((row.depth ?? s.depth) - (s.depth ?? 0))
    const y = name === 'back' ? verticalShift(config, parallax, layout, row.depth ?? s.depth ?? 0.35) : 0
    group.current.position.set(parallax.current.x * k, y, 0)
  })

  return (
    <group ref={group}>
      <Columns built={built} atlas={atlas} order={order + idx} blur={row.blur ?? 0} s={s} trail={Math.max(0.5, s.trailLength ?? 3)} rest={s.restBrightness ?? 0} heads={s.heads ?? 3} />
    </group>
  )
}

// One instanced draw call of falling digit columns (used by the pillar rows
// here and by the gate edges). s: speed, density, flicker, glow, opacity,
// bottomFade, color, headColor. topFade: soft fade at the top (share of the
// column). trail: the heads' trail in digits, fully gone that far behind
// (0 = the old trail down the whole column; nothing uses it now). rest:
// brightness away from the heads (0 = see-through). heads: per column.
export function Columns({ built, atlas, order, blur = 0, s, topFade = 0, trail = 3, rest = 0, heads = 1 }) {
  const { timeScale, intro } = usePortal()
  const geometry = useMemo(() => {
    const plane = new PlaneGeometry(1, 1)
    const g = new InstancedBufferGeometry()
    g.index = plane.index
    g.setAttribute('position', plane.attributes.position)
    g.setAttribute('uv', plane.attributes.uv)
    g.setAttribute('aRect', new InstancedBufferAttribute(built.rect, 4))
    g.setAttribute('aCol', new InstancedBufferAttribute(built.col, 4))
    g.setAttribute('aRain', new InstancedBufferAttribute(built.rain, 2))
    g.instanceCount = built.count
    return g
  }, [built])
  useEffect(() => () => geometry.dispose(), [geometry])

  const uniforms = useMemo(
    () => ({
      uAtlas: { value: atlas },
      uTime: { value: 0 },
      uIntro: { value: 0 },
      uCellH: { value: built.cellH },
      uDensity: { value: 1 },
      uFlicker: { value: 0 },
      uGlow: { value: 1 },
      uBias: { value: 0 },
      uBottomFade: { value: 0.1 },
      uTopFade: { value: 0 },
      uTrail: { value: 0 },
      uRest: { value: 0 },
      uHeads: { value: 1 },
      uColor: { value: color(s.color) },
      uHead: { value: color(s.headColor) },
    }),
    [atlas, built, s.color, s.headColor],
  )
  const material = useShader({ uniforms, vertexShader: VERT, fragmentShader: FRAG, blending: AdditiveBlending })

  useFrame((state) => {
    uniforms.uTime.value = state.clock.elapsedTime * timeScale * s.speed
    uniforms.uIntro.value = introTime(intro, state.clock.elapsedTime)
    uniforms.uDensity.value = s.density
    uniforms.uFlicker.value = s.flicker
    uniforms.uGlow.value = s.glow * s.opacity
    uniforms.uBias.value = blur * 1.5
    uniforms.uBottomFade.value = (s.bottomFade ?? 10) / 100
    uniforms.uTopFade.value = topFade
    uniforms.uTrail.value = trail
    uniforms.uRest.value = rest
    uniforms.uHeads.value = Math.max(1, Math.round(heads))
  })

  return <mesh geometry={geometry} material={material} renderOrder={order} frustumCulled={false} />
}

export default function BinaryColumns() {
  const atlas = useMemo(makeDigitAtlas, [])
  useEffect(() => () => atlas.dispose(), [atlas])
  return (
    <group>
      {ROWS.map((name, i) => (
        <Row key={name} name={name} idx={i} atlas={atlas} />
      ))}
      <Pops atlas={atlas} />
    </group>
  )
}

// ── pops: single 1s and 0s that appear between the falling streams ─────
// Each one lives a lifetime (fades in, holds, fades out), then waits a
// random while and comes back somewhere else in its row's strip, as a new
// digit with a new size and brightness. It drifts upward the whole time
// (pops.rise; bigger ones a bit faster) and is brightest right beside the
// gate's light, dimming further out (pops.falloff). All of them, in all three rows and
// both sides, are one instanced draw call. Settings: binaryColumns.pops
const POP_SHARE = [0.45, 0.35, 0.2] // back, middle, front

const POP_VERT = /* glsl */ `
attribute vec4 aRect;   // the strip it lives in: left x, bottom y, width, height (3D units)
attribute vec4 aA;      // row (0 back, 1 middle, 2 front), phase, seed, its row's digit size (3D units)
attribute vec2 aB;      // its row's brightness, blur
uniform float uTime;
uniform float uLife;
uniform vec2 uSize;     // size range (x its row's digit size)
uniform vec2 uBright;   // brightness range (x its row's brightness)
uniform vec3 uShiftX;   // each row's extra sideways slide
uniform float uBackY;
uniform float uRise;    // how far it drifts up per second (3D units), for an average-size one
uniform vec3 uGateX;    // the gate light's left x, right x (3D units), falloff distance (3D units, 0 = none)
uniform float uCluster; // how strongly they crowd toward the gate (binaryColumns.cluster)
varying vec2 vUv;
varying float vBit;
varying float vAlpha;
varying float vBias;
${NOISE}
void main() {
  vUv = uv;
  float seed = aA.z;
  float period = uLife * (1.6 + 2.4 * fract(seed * 7.31));
  float tt = uTime / period + aA.y;
  float cyc = floor(tt);
  float u = fract(tt) * period / uLife;           // time in this life, in lifetimes (over 1 = waiting)
  float env = u < 1.0 ? smoothstep(0.0, 0.3, u) * (1.0 - smoothstep(0.62, 1.0, u)) : 0.0;
  vec2 h = vec2(hash12(vec2(seed * 91.7, cyc)), hash12(vec2(cyc * 1.31, seed * 57.3)));
  float hs = hash12(vec2(cyc * 0.73 + seed * 13.1, 4.2));
  float hb = hash12(vec2(seed * 7.7, cyc * 2.9 + 1.3));
  vBit = step(0.5, hash12(vec2(cyc * 5.1, seed * 3.3)));
  // aRect starts at the strip's GATE side (its width is negative on the
  // left strip), so h.x is the share out from the gate: crowd it there
  float hx = h.x * (1.0 - uCluster) + uCluster * h.x * h.x;
  vec2 spot = aRect.xy + vec2(hx, h.y) * aRect.zw;
  // brightest right beside the gate, half as bright every falloff further out
  float away = spot.x < 0.5 * (uGateX.x + uGateX.y) ? uGateX.x - spot.x : spot.x - uGateX.y;
  float fall = uGateX.z > 0.0 ? exp2(-max(away, 0.0) / uGateX.z) : 1.0;
  vAlpha = env * aB.x * mix(uBright.x, uBright.y, hb) * fall;
  vBias = aB.y * 1.5;
  float rel = hs * hs;                                   // 0 = smallest, 1 = biggest (more small ones than big)
  float size = aA.w * mix(uSize.x, uSize.y, rel) * step(0.001, env);
  // it drifts up over its life; bigger ones (and nearer rows) rise a bit faster
  float rise = uRise * (0.6 + 0.8 * rel) * (0.85 + 0.15 * aA.x) * min(u, 1.0) * uLife;
  vec2 shift = vec2(aA.x < 0.5 ? uShiftX.x : aA.x < 1.5 ? uShiftX.y : uShiftX.z, aA.x < 0.5 ? uBackY : 0.0);
  vec2 c = spot + vec2(0.0, rise) + shift;
  vec3 p = vec3(c + position.xy * size, 0.0);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`

const POP_FRAG = /* glsl */ `
uniform sampler2D uAtlas;
uniform vec3 uColor;
uniform vec3 uHead;
uniform float uGlow;
varying vec2 vUv;
varying float vBit;
varying float vAlpha;
varying float vBias;
void main() {
  if (vAlpha <= 0.002) discard;
  float glyph = texture2D(uAtlas, vec2((vUv.x + vBit) * 0.5, vUv.y), vBias).r;
  vec3 c = mix(uColor, uHead, clamp(vAlpha - 0.7, 0.0, 1.0) * 0.6);
  gl_FragColor = vec4(c * glyph * vAlpha * uGlow, 1.0);
}
`

function buildPops(p, s, lay, layout, share) {
  const n = Math.max(0, Math.round((p.count ?? 70) * share))
  const r = rand(777)
  const rect = []
  const A = []
  const B = []
  for (let i = 0; i < n; i++) {
    const u = r()
    const ri = u < POP_SHARE[0] ? 0 : u < POP_SHARE[0] + POP_SHARE[1] ? 1 : 2
    const row = s.rows?.[ROWS[ri]] ?? {}
    const leftSide = i % 2 === 0
    const strip = leftSide ? lay.binaryLeft : lay.binaryRight
    const reach = row.reach ?? 0
    const x0 = leftSide ? strip.left - reach : strip.left
    const x1 = leftSide ? strip.right : strip.right + reach
    const [ax, ay] = layout.pt(x0, Math.max(2, strip.top + 4))
    const [bx, by] = layout.pt(x1, strip.bottom - (row.lift ?? 0) - 6)
    // from the gate side out: on the left strip it starts at its right edge
    if (leftSide) rect.push(bx, by, ax - bx, ay - by)
    else rect.push(ax, by, bx - ax, ay - by)
    A.push(ri, r(), r(), ((row.digitSize ?? 1.3) / 100) * layout.H)
    B.push(row.brightness ?? 1, row.blur ?? 0)
  }
  return { n, rect: new Float32Array(rect), A: new Float32Array(A), B: new Float32Array(B) }
}

function Pops({ atlas }) {
  const { layout, lay, quality, config, parallax, timeScale, intro } = usePortal()
  const { order, settings: s } = useLayer()
  const p = s.pops ?? {}
  const mesh = useRef()
  const share = quality.columns ?? 1
  const built = useMemo(() => buildPops(p, s, lay, layout, share), [p, s, lay, layout, share])
  const geometry = useMemo(() => {
    const plane = new PlaneGeometry(1, 1)
    const g = new InstancedBufferGeometry()
    g.index = plane.index
    g.setAttribute('position', plane.attributes.position)
    g.setAttribute('uv', plane.attributes.uv)
    g.setAttribute('aRect', new InstancedBufferAttribute(built.rect, 4))
    g.setAttribute('aA', new InstancedBufferAttribute(built.A, 4))
    g.setAttribute('aB', new InstancedBufferAttribute(built.B, 2))
    g.instanceCount = built.n
    return g
  }, [built])
  useEffect(() => () => geometry.dispose(), [geometry])
  const uniforms = useMemo(
    () => ({
      uAtlas: { value: atlas },
      uTime: { value: 0 },
      uLife: { value: 1.8 },
      uSize: { value: [0.7, 1.8] },
      uBright: { value: [0.25, 1.3] },
      uShiftX: { value: [0, 0, 0] },
      uBackY: { value: 0 },
      uRise: { value: 0 },
      uGateX: { value: [0, 0, 0] },
      uCluster: { value: 0 },
      uGlow: { value: 1 },
      uColor: { value: color(s.color) },
      uHead: { value: color(s.headColor) },
    }),
    [atlas, s.color, s.headColor],
  )
  const material = useShader({ uniforms, vertexShader: POP_VERT, fragmentShader: POP_FRAG, blending: AdditiveBlending })

  useFrame((state) => {
    // they show up as the pillars finish raining in
    if (!mesh.current) return
    const it = introTime(intro, state.clock.elapsedTime)
    const on = it >= INTRO_DONE ? 1 : smooth(beat(it, config.intro?.pillars))
    mesh.current.visible = on > 0 && built.n > 0
    if (!mesh.current.visible) return
    uniforms.uTime.value = state.clock.elapsedTime * timeScale
    uniforms.uLife.value = Math.max(0.2, p.lifetime ?? 1.8)
    uniforms.uSize.value = [p.sizeMin ?? 0.7, p.sizeMax ?? 1.8]
    uniforms.uBright.value = [p.brightnessMin ?? 0.25, p.brightnessMax ?? 1.3]
    uniforms.uGlow.value = s.glow * s.opacity * on
    uniforms.uRise.value = ((p.rise ?? 1.2) / 100) * layout.H
    uniforms.uCluster.value = clusterOf(s)
    const gl = gateLightEdges(lay)
    uniforms.uGateX.value = [layout.pt(gl.left, 50)[0], layout.pt(gl.right, 50)[0], ((p.falloff ?? 5) / 100) * layout.W]
    // each row's own slide on top of the layer's (same as the rows)
    const slide = (config.parallax.amount / 100) * layout.W * parallax.current.x
    const depth = (name) => s.rows?.[name]?.depth ?? s.depth
    uniforms.uShiftX.value = ROWS.map((name) => slide * (depth(name) - (s.depth ?? 0)))
    uniforms.uBackY.value = verticalShift(config, parallax, layout, depth('back') ?? 0.35)
  })

  if (p.on === false) return null
  return <mesh ref={mesh} geometry={geometry} material={material} renderOrder={order + 3} frustumCulled={false} />
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [
  { name: 'frame binary', vertexShader: VERT, fragmentShader: FRAG },
  { name: 'frame binary pops', vertexShader: POP_VERT, fragmentShader: POP_FRAG },
]
