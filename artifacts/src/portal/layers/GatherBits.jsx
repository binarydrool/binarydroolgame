// Part of the Orb layer, used only in the opening ("bits" beat). While the
// gate is opening, glowing bits pull off the pillars (all three depth
// rows, both sides) and stream IN to the orb's spot, each landing at its
// own spot inside the orb's glow and melting into it with a soft flare: the
// orb forms from them (Orb.jsx). They land in step with the gather curve
// (gatherAt, intro.gather): the share of bits landed follows it, and the
// LAST one lands exactly when it ends, which is when the gate finishes
// opening and the orb has formed. Each starts as a pillar digit (that row's
// size, brightness and parallax slide) and brightens as it pulls off.
// One point per bit, one draw call.
// Settings: config.intro (gather, bits, open, pillars)
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { AdditiveBlending, BufferAttribute, BufferGeometry } from 'three'
import { usePortal, color, introTime, introPlan, orbRingAt, easeInOutInverse, verticalShift, INTRO_DONE } from '../layout.js'
import { useShader } from '../glsl.js'
import { ROWS, makeDigitAtlas, rand, clusterOf, clusterShare } from './BinaryColumns.jsx'
import { toBytes } from '../OrbLabel.jsx'

const VERT = /* glsl */ `
attribute vec2 aGrid;   // spot in the orb it lands on (orb diameters from its middle)
attribute vec2 aFrom;   // where it pulls off its pillar (3D units, before the pillar's slide)
attribute vec4 aInfo;   // leave time, flight time, bit (0/1), random
attribute vec3 aRow;    // pillar row (0 back, 1 middle, 2 front), its digit size (3D units), its brightness
uniform float uIntro;
uniform vec2 uCenter;
uniform vec2 uBlock;    // the orb's diameter right now (3D units), both ways
uniform float uToSize;
uniform float uPx;      // pixels per 3D unit
uniform vec3 uShiftX;   // each pillar row's sideways slide right now
uniform float uBackY;   // the back row's up/down slide
varying float vAlpha;
varying float vBit;
varying float vHot;
varying float vBright;
void main() {
  float p = (uIntro - aInfo.x) / aInfo.y;
  float q = clamp(p, 0.0, 1.0);
  float e = q * q * (3.0 - 2.0 * q);                  // pulled off slowly, rushes in, settles
  vec2 shift = vec2(aRow.x < 0.5 ? uShiftX.x : aRow.x < 1.5 ? uShiftX.y : uShiftX.z, aRow.x < 0.5 ? uBackY : 0.0);
  vec2 from = aFrom + shift;
  vec2 to = uCenter + aGrid * uBlock;
  vec2 d = to - from;
  vec2 mid = mix(from, to, 0.5) + vec2(-d.y, d.x) * (aInfo.w - 0.5) * 0.55;
  vec2 pos = (1.0 - e) * (1.0 - e) * from + 2.0 * (1.0 - e) * e * mid + e * e * to;
  vAlpha = smoothstep(0.0, 0.1, p) * (1.0 - smoothstep(0.86, 1.0, p));
  vHot = smoothstep(0.0, 0.25, p) * 0.35 + exp(-(p - 0.9) * (p - 0.9) * 90.0);   // brightens as it pulls off, flares as it lands
  vBit = aInfo.z;
  vBright = mix(aRow.z, 1.4, e);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 0.0, 1.0);
  gl_PointSize = (p <= 0.0 || p >= 1.0) ? 0.0 : mix(aRow.y, uToSize, e) * (1.0 + 0.35 * sin(e * 3.14159)) * uPx;
}
`

const FRAG = /* glsl */ `
uniform sampler2D uAtlas;
uniform vec3 uColor;
uniform vec3 uHot;
varying float vAlpha;
varying float vBit;
varying float vHot;
varying float vBright;
void main() {
  vec2 pc = gl_PointCoord;
  float glyph = texture2D(uAtlas, vec2((pc.x + vBit) * 0.5, 1.0 - pc.y)).r;
  vec2 q = pc - 0.5;
  float halo = exp(-dot(q, q) * 14.0) * 0.3;
  float hot = clamp(vHot, 0.0, 1.0);
  vec3 c = mix(uColor, uHot, hot) * (glyph * (vBright + hot * 1.6) + halo * (0.5 + hot));
  gl_FragColor = vec4(c * vAlpha, 1.0);
}
`

// share of the bits that come from each pillar row (back, middle, front)
const ROW_SHARE = [0.4, 0.35, 0.25]

export default function GatherBits({ center, order }) {
  const { layout, lay, intro, config, camZoom, parallax } = usePortal()
  const height = useThree((st) => st.size.height)
  const dpr = useThree((st) => st.viewport.dpr)
  const points = useRef()
  const ic = config.intro
  const bc = config.binaryColumns
  const word = config.orb.words.find((w) => w.binary)
  const atlas = useMemo(makeDigitAtlas, [])
  useEffect(() => () => atlas.dispose(), [atlas])
  const off = !ic.bits || ic.bits.on === false || bc.on === false // bits: { on: false } = no flying bits
  // no bit leaves before the block is gone; they fly while the gate opens
  const plan = introPlan(ic)
  const first = plan.gatherStart
  const last = plan.landed // the last bit lands here (the orb has formed)
  const flightK = Math.max(0.2, ic.bits?.flight ?? 0.9)
  const curveK = ic.gather?.curve ?? 2.2

  const geometry = useMemo(() => {
    // as many bits as the opening's block has (96 for "Binary Drool")
    const nBits = word ? toBytes(word.binary).length * 8 : 96
    const r = rand(4242)
    // when each bit lands: shares of the bits spread evenly, put on the
    // gather curve, so they land in step with the orb forming; the last at the end
    const landShare = Array.from({ length: nBits }, (_, j) => (j + 1) / nBits).sort(() => r() - 0.5)
    const P = ic.pillars ?? { start: 0, length: 0.001 }
    // roughly how far down the pillar rain has reached at time t (percent of
    // the picture height), so a bit only leaves from where its pillar already is
    const rainFront = (t) => -6 + 85 * Math.max(0, Math.min(1, (t - P.start - P.length * 0.11) / (P.length * 0.45)))
    const grid = []
    const from = []
    const info = []
    const rowInfo = []
    for (let j = 0; j < nBits; j++) {
      // its landing spot: anywhere inside the orb's glow, inside the ring
      const ang = r() * Math.PI * 2
      const rad = 0.4 * Math.sqrt(r())
      const gx = Math.cos(ang) * rad
      grid.push(gx, Math.sin(ang) * rad)
      // which pillar row it comes from
      const u = r()
      const ri = u < ROW_SHARE[0] ? 0 : u < ROW_SHARE[0] + ROW_SHARE[1] ? 1 : 2
      const pr = bc.rows?.[ROWS[ri]] ?? {}
      // bits landing on the left half of the orb mostly come from the left pillars
      const leftSide = r() < 0.5 + (gx < 0 ? 0.3 : -0.3)
      const strip = leftSide ? lay.binaryLeft : lay.binaryRight
      const reach = pr.reach ?? 0
      const x0 = leftSide ? strip.left - reach : strip.left
      const x1 = leftSide ? strip.right : strip.right + reach
      // it lands when the gather curve reaches its share, so the share of
      // bits landed IS the orb forming. It never leaves before the gather
      // starts (early landers just fly a shorter, quicker hop, at least minFlight).
      const span = Math.max(0.05, last - first)
      const minFlight = Math.min(span, 0.3)
      const land = Math.max(first + minFlight, first + span * easeInOutInverse(landShare[j], curveK))
      const flight = Math.min(land - first, flightK * (0.8 + r() * 0.4))
      const leave = land - flight
      const yMax = Math.max(12, Math.min(78, rainFront(leave) - 3))
      // from where the columns are (crowded toward the gate, binaryColumns.cluster)
      const out = clusterShare(r(), clusterOf(bc))
      const [fx, fy] = layout.pt(leftSide ? x1 - out * (x1 - x0) : x0 + out * (x1 - x0), 8 + r() * (yMax - 8))
      from.push(fx, fy)
      info.push(leave, flight, r() < 0.5 ? 1 : 0, r())
      rowInfo.push(ri, ((pr.digitSize ?? 1.3) / 100) * layout.H * 1.1, Math.min(1.2, pr.brightness ?? 1))
    }
    const g = new BufferGeometry()
    const n = grid.length / 2
    g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3))
    g.setAttribute('aGrid', new BufferAttribute(new Float32Array(grid), 2))
    g.setAttribute('aFrom', new BufferAttribute(new Float32Array(from), 2))
    g.setAttribute('aInfo', new BufferAttribute(new Float32Array(info), 4))
    g.setAttribute('aRow', new BufferAttribute(new Float32Array(rowInfo), 3))
    return g
  }, [word, lay, layout, first, last, flightK, curveK, ic.pillars, bc.rows])
  useEffect(() => () => geometry.dispose(), [geometry])

  const uniforms = useMemo(
    () => ({
      uAtlas: { value: atlas },
      uIntro: { value: 0 },
      uCenter: { value: [0, 0] },
      uBlock: { value: [1, 1] },
      uToSize: { value: 0.1 },
      uPx: { value: 1 },
      uShiftX: { value: [0, 0, 0] },
      uBackY: { value: 0 },
      uColor: { value: color(bc.color) },
      uHot: { value: color(bc.headColor) },
    }),
    [atlas, bc.color, bc.headColor],
  )
  const material = useShader({ uniforms, vertexShader: VERT, fragmentShader: FRAG, blending: AdditiveBlending })

  useFrame((state) => {
    const it = introTime(intro, state.clock.elapsedTime)
    const on = !off && it >= first && it < INTRO_DONE && it < last + 0.05
    points.current.visible = on
    if (!on) return
    const c = center.current?.position
    // the orb as it forms (same size and curve as Orb.jsx), in the scene
    const zoom = Math.max(1, camZoom?.current ?? 1)
    const D = ((config.orb.smallSize ?? 5) / 100) * layout.W * orbRingAt(it, ic)
    uniforms.uIntro.value = it
    uniforms.uCenter.value = c ? [c.x, c.y] : layout.pt(lay.orb.x, lay.orb.y)
    uniforms.uBlock.value = [D, D]
    uniforms.uToSize.value = D * 0.15 // small as it melts into the glow
    uniforms.uPx.value = (height / layout.vh) * dpr * zoom
    // each pillar row's current slide, so a bit leaves from where its digit is
    const slide = (config.parallax.amount / 100) * layout.W * parallax.current.x
    const depth = (name) => bc.rows?.[name]?.depth ?? bc.depth ?? 0.5
    uniforms.uShiftX.value = ROWS.map((name) => slide * depth(name))
    uniforms.uBackY.value = verticalShift(config, parallax, layout, depth('back'))
  })

  return <points ref={points} geometry={geometry} material={material} renderOrder={order} frustumCulled={false} visible={false} />
}
