// LAYER: depth on the gate's edges. Settings: config.gateEdges
//  a. a dense band of 0s and 1s scrolling down both edges, hugging the
//     frame: mixed sizes and speeds, brightest nearest the opening
//     (one instanced draw call, the same shader as the pillars)
//  b. soft glowing drips and little sparks sliding down the edges, with a
//     faint glow bleeding onto the water beside them (one instanced draw call)
//  c. the inner edge of the frame (broken light dripping down it) is drawn
//     by GateSky (it lives in the gate's own shader, so it costs nothing extra)
// Everything here hugs the line where the gate's LIGHT ends (layout →
// gateLight), not the gate box: painting the baked digits out of the
// picture takes its gate glow back a little from the box, which used to
// leave a thin dark strip between the glow and the edge binary.
// All counts are per edge and scaled by the quality level (qualityLevels →
// edges). In the opening they only come in once the opening has reached the
// frame (late in intro.open): nothing of the gate shows before the line.
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, InstancedBufferAttribute, InstancedBufferGeometry, PlaneGeometry } from 'three'
import { usePortal, useLayer, color, introTime, edgesOpen, clamp01, liveGate, gateLightEdges } from '../layout.js'
import { useShader } from '../glsl.js'
import { Columns, makeDigitAtlas, rand } from './BinaryColumns.jsx'

// a. the binary band on both edges (columns for the pillar shader)
function buildEdgeBinary(e, lay, layout, share, ic, top) {
  const n = Math.max(1, Math.round((e.binaryCount ?? 16) * share))
  const r = rand(77001)
  const O = ic?.open ?? { start: 0, length: 1 }
  const band = Math.max(0.05, e.binaryBand ?? 1.8)
  const inside = Math.max(0, e.binaryInside ?? 0.5)
  const dMin = e.digitMin ?? 0.45
  const dMax = Math.max(dMin, e.digitMax ?? 1.1)
  const g = lay.gate
  const L = gateLightEdges(lay)
  const rect = []
  const col = []
  const rain = []
  ;[
    [L.left, 1], // left edge: the opening is to its right
    [L.right, -1],
  ].forEach(([edge, dir]) => {
    for (let i = 0; i < n; i++) {
      const u = clamp01((i + 0.5 + (r() - 0.5) * 0.9) / n) // 0 = outer side of the band, 1 = deepest into the opening
      const off = -band + u * (band + inside) // percent of the picture width; + = into the opening
      const xp = edge + dir * off
      const size = dMin + (dMax - dMin) * Math.pow(r(), 1.6) // mostly small, a few big
      const cellH = (size / 100) * layout.H
      const [x, y0] = layout.pt(xp, top - 1 - r() * 2) // from past the top of the picture
      const [, y1] = layout.pt(xp, g.bottom - r() * 0.6)
      rect.push(x, y1, cellH * 0.78, y0 - y1)
      const near = off < 0 ? 1 + off / band : 1 - (0.35 * off) / Math.max(inside, 0.01) // brightest right at the edge
      const bright = (e.binaryBrightness ?? 1) * (0.3 + 0.7 * r()) * (0.2 + 0.8 * near)
      col.push((e.binarySpeed ?? 1.3) * (0.55 + 0.9 * r()), r() * 100, bright, cellH)
      rain.push(O.start + O.length * (0.68 + r() * 0.2), O.length * 0.3 * (0.8 + r() * 0.4))
    }
  })
  return { count: n * 2, cellH: (dMin / 100) * layout.H, rect: new Float32Array(rect), col: new Float32Array(col), rain: new Float32Array(rain) }
}

// b. drips and sparks: one quad each, moved entirely on the GPU
const DRIP_VERT = /* glsl */ `
attribute vec4 aA;   // x, top y, how far it falls, phase
attribute vec4 aB;   // speed (trips per second), size, kind (0 drip, 1 spark), brightness
attribute vec2 aC;   // outward direction (-1/+1), random
uniform float uTime;
uniform float uTail;  // drip tail length (3D units)
uniform float uW;     // drip glow width (3D units)
uniform float uSparkW;
varying vec2 vQ;
varying float vT;
varying float vRatio;
varying float vKind;
varying float vLife;
void main() {
  float f = fract(uTime * aB.x + aA.w);
  float yHead = aA.y - f * aA.z;
  float life = smoothstep(0.0, 0.08, f) * (1.0 - smoothstep(0.8, 1.0, f)) * aB.w;
  vec2 pos;
  vKind = aB.z;
  if (aB.z < 0.5) {
    float w = uW * aB.y;
    float h = uTail * aB.y * (0.6 + 0.8 * aC.y);
    float pad = w * 0.25;
    pos = vec2(aA.x + position.x * w, yHead - pad + (position.y + 0.5) * (h + pad));
    vT = (pos.y - yHead) / h;   // 0 at the head, 1 at the end of the tail
    vRatio = h / w;
  } else {
    float w = uSparkW * aB.y;
    pos = vec2(aA.x + aC.x * f * w * 2.5 + position.x * w, yHead + position.y * w);
    life *= 0.25 + 0.75 * pow(0.5 + 0.5 * sin(uTime * (7.0 + 9.0 * aC.y) + aC.y * 40.0), 6.0);
    vT = 0.0;
    vRatio = 1.0;
  }
  vQ = position.xy * 2.0;
  vLife = life;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 0.0, 1.0);
}
`
const DRIP_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uHot;
uniform float uGlow;
uniform float uWater;
uniform float uIn;
varying vec2 vQ;
varying float vT;
varying float vRatio;
varying float vKind;
varying float vLife;
void main() {
  vec3 c;
  if (vKind < 0.5) {
    float u = vQ.x;
    float core = exp(-u * u * 90.0);
    float halo = exp(-u * u * 3.5);
    float hd = vT * vRatio / 0.09;                // distance from the head, in head sizes
    float head = exp(-hd * hd) * exp(-u * u * 28.0);  // a round bright bead
    float tail = vT > 0.0 ? pow(1.0 - clamp(vT, 0.0, 1.0), 2.2) : 0.0;
    c = uHot * head * 2.4 + uColor * core * tail * 0.85;
    c += uColor * halo * (tail * 0.22 + exp(-hd * hd * 0.08) * 0.35) * uWater;
  } else {
    float d2 = dot(vQ, vQ);
    c = mix(uColor, uHot, 0.7) * (exp(-d2 * 22.0) * 2.2 + exp(-d2 * 4.0) * 0.3 * uWater);
  }
  gl_FragColor = vec4(c * vLife * uGlow * uIn, 1.0);
}
`

function buildDrips(e, lay, layout, share, liveTop) {
  const nd = Math.round((e.drips ?? 12) * share)
  const ns = Math.round((e.sparks ?? 10) * share)
  const r = rand(5150)
  const g = lay.gate
  const L = gateLightEdges(lay)
  const A = []
  const B = []
  const C = []
  ;[
    [L.left, -1], // outward = away from the opening
    [L.right, 1],
  ].forEach(([edge, out]) => {
    for (let i = 0; i < nd + ns; i++) {
      const spark = i >= nd
      const xp = edge + out * (spark ? (r() - 0.35) * 1.4 : (r() - 0.4) * 0.6)
      const top = liveTop + r() * (g.top + 6 - liveTop) // anywhere from the top of the picture down the frame
      const [x, y0] = layout.pt(xp, top)
      const [, y1] = layout.pt(xp, g.bottom - 0.5)
      A.push(x, y0, y0 - y1, r())
      const trip = spark ? 1.4 + r() * 1.8 : 3 + r() * 3.5 // seconds for one trip down
      const speed = (spark ? (e.sparkSpeed ?? 1) : (e.dripSpeed ?? 1)) / trip
      B.push(speed, spark ? 0.6 + r() * 0.8 : 0.7 + r() * 0.6, spark ? 1 : 0, 0.5 + r() * 0.5)
      C.push(out, r())
    }
  })
  return { count: (nd + ns) * 2, A: new Float32Array(A), B: new Float32Array(B), C: new Float32Array(C) }
}

function Drips({ e, order }) {
  const { layout, lay, quality, intro, config, timeScale } = usePortal()
  const share = quality.edges ?? 1
  const liveTop = liveGate(lay, config).top
  const built = useMemo(() => buildDrips(e, lay, layout, share, liveTop), [e, lay, layout, share, liveTop])
  const geometry = useMemo(() => {
    const plane = new PlaneGeometry(1, 1)
    const g = new InstancedBufferGeometry()
    g.index = plane.index
    g.setAttribute('position', plane.attributes.position)
    g.setAttribute('aA', new InstancedBufferAttribute(built.A, 4))
    g.setAttribute('aB', new InstancedBufferAttribute(built.B, 4))
    g.setAttribute('aC', new InstancedBufferAttribute(built.C, 2))
    g.instanceCount = built.count
    return g
  }, [built])
  useEffect(() => () => geometry.dispose(), [geometry])
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uTail: { value: 1 },
      uW: { value: 0.1 },
      uSparkW: { value: 0.05 },
      uColor: { value: color(e.color ?? '#ffc861') },
      uHot: { value: color(e.hotColor ?? '#fff6d8') },
      uGlow: { value: 1 },
      uWater: { value: 0.6 },
      uIn: { value: 1 },
    }),
    [e.color, e.hotColor],
  )
  const material = useShader({ uniforms, vertexShader: DRIP_VERT, fragmentShader: DRIP_FRAG, blending: AdditiveBlending })
  const mesh = useRef()
  useFrame((state) => {
    const it = introTime(intro, state.clock.elapsedTime)
    const inK = edgesOpen(it, config.intro)
    mesh.current.visible = inK > 0 && built.count > 0
    uniforms.uTime.value = state.clock.elapsedTime * timeScale
    uniforms.uTail.value = ((e.dripLength ?? 8) / 100) * layout.H
    uniforms.uW.value = 0.014 * layout.W
    uniforms.uSparkW.value = 0.0042 * layout.W
    uniforms.uGlow.value = e.glow ?? 1
    uniforms.uWater.value = e.waterGlow ?? 0.6
    uniforms.uIn.value = inK
  })
  return <mesh ref={mesh} geometry={geometry} material={material} renderOrder={order} frustumCulled={false} visible={false} />
}

export default function GateEdges() {
  const { layout, lay, quality, config } = usePortal()
  const { order, settings: e } = useLayer()
  const share = quality.edges ?? 1
  const atlas = useMemo(makeDigitAtlas, [])
  useEffect(() => () => atlas.dispose(), [atlas])
  const bc = config.binaryColumns
  const liveTop = liveGate(lay, config).top
  const built = useMemo(() => buildEdgeBinary(e, lay, layout, share, config.intro, liveTop), [e, lay, layout, share, config.intro, liveTop])
  const cs = useMemo(
    () => ({
      speed: 1,
      density: e.binaryDensity ?? 0.8,
      flicker: bc.flicker ?? 0.35,
      glow: bc.glow ?? 1.3,
      opacity: bc.opacity ?? 0.9,
      bottomFade: 8,
      color: e.color ?? bc.color,
      headColor: e.hotColor ?? bc.headColor,
    }),
    [e, bc],
  )
  return (
    <group>
      {(e.binaryCount ?? 16) > 0 && <Columns built={built} atlas={atlas} order={order} s={cs} topFade={0.07} trail={Math.max(0.5, bc.trailLength ?? 3)} rest={bc.restBrightness ?? 0} heads={e.binaryHeads ?? 4} />}
      {(e.drips ?? 12) + (e.sparks ?? 10) > 0 && <Drips e={e} order={order + 1} />}
    </group>
  )
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [{ name: 'frame drips', vertexShader: DRIP_VERT, fragmentShader: DRIP_FRAG }]
