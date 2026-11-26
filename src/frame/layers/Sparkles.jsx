// LAYER: floating particles in the water, in front of everything.
// Gold motes near the gate, faint specks in the dark water, and a few big
// blurry out-of-focus ones far away. Settings: config.sparkles
import { useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { AdditiveBlending, BufferAttribute, BufferGeometry } from 'three'
import { usePortal, useLayer, color, introTime, beat, smooth } from '../layout.js'
import { useShader } from '../glsl.js'

const VERT = /* glsl */ `
attribute float aSeed;
attribute float aSize;
attribute float aKind;   // 0 gold, 1 speck, 2 far/blurry
uniform float uTime;
uniform float uScale;
uniform vec4 uGoldBox;   // x, y, w, h
uniform vec4 uAllBox;
uniform vec2 uGate;      // gate center
uniform vec2 uGateHalf;  // gate half size
uniform float uGateIn;   // opening: the gold motes and big blurry specks belong to the gate's light, so they wait for it
varying float vKind;
varying float vAlpha;
void main() {
  vec3 p = position;
  float t = uTime;
  float slow = aKind == 2.0 ? 0.35 : 1.0;
  p.y += t * (0.025 + 0.05 * fract(aSeed * 7.31)) * slow;
  p.x += sin(t * 0.21 + aSeed * 21.0) * 0.06 + t * 0.004 * (fract(aSeed * 3.7) - 0.5);
  vec4 box = aKind == 0.0 ? uGoldBox : uAllBox;
  p.xy = box.xy + mod(p.xy - box.xy, box.zw);

  float tw = 0.55 + 0.45 * sin(t * (0.8 + 1.6 * fract(aSeed * 5.1)) + aSeed * 40.0);
  vec2 dg = (p.xy - uGate) / (uGateHalf * 1.6);
  float nearGate = exp(-dot(dg, dg) * 1.1);
  vAlpha = aKind == 0.0 ? tw * (0.15 + 0.85 * nearGate)
         : aKind == 1.0 ? tw * (0.35 + 0.25 * (1.0 - nearGate))
         : 0.55 + 0.45 * sin(t * 0.15 + aSeed * 9.0);
  if (aKind != 1.0) vAlpha *= uGateIn;
  vKind = aKind;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = aSize * uScale;
}
`

const FRAG = /* glsl */ `
uniform vec3 uGold;
uniform vec3 uSpeck;
uniform float uBright;
varying float vKind;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  if (d > 1.0) discard;
  vec3 c;
  float a;
  if (vKind == 0.0) {        // gold: hot core + soft glow
    a = exp(-d * d * 7.0) + 0.35 * exp(-d * d * 1.8);
    c = mix(uGold, vec3(1.0, 0.98, 0.9), exp(-d * d * 18.0));
  } else if (vKind == 1.0) { // faint speck
    a = exp(-d * d * 6.0) * 0.6;
    c = uSpeck;
  } else {                   // far away, out of focus: soft disc with a faint edge
    a = (smoothstep(1.0, 0.7, d) * 0.6 + smoothstep(1.0, 0.85, d) * smoothstep(0.7, 0.9, d) * 0.25) * 0.16;
    c = mix(uSpeck, uGold, 0.35);
  }
  gl_FragColor = vec4(c * a * vAlpha * uBright, 1.0);
}
`

function rand(seed) {
  let s = seed >>> 0
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
}

export default function Sparkles() {
  const { layout, lay, timeScale, quality, intro, config, camZoom } = usePortal()
  const { order, settings: s } = useLayer()
  const height = useThree((st) => st.size.height)
  const dpr = useThree((st) => st.viewport.dpr)

  const share = quality.particles // the quality level decides how many
  const counts = [s.goldCount, s.speckCount, s.farCount].map((n) => Math.round(n * share))
  const gate = layout.rect(lay.gate)
  const goldBox = [gate.x - gate.w * 1.1, gate.y - gate.h * 0.7, gate.w * 2.2, gate.h * 1.45]
  const allBox = [layout.cx - layout.W / 2, layout.cy - layout.H / 2, layout.W, layout.H]

  const geometry = useMemo(() => {
    const r = rand(1234)
    const total = counts[0] + counts[1] + counts[2]
    const pos = new Float32Array(total * 3)
    const seed = new Float32Array(total)
    const sz = new Float32Array(total)
    const kind = new Float32Array(total)
    let i = 0
    counts.forEach((n, k) => {
      const box = k === 0 ? goldBox : allBox
      for (let j = 0; j < n; j++, i++) {
        pos[i * 3] = box[0] + r() * box[2]
        pos[i * 3 + 1] = box[1] + r() * box[3]
        seed[i] = r() * 100
        kind[i] = k
        // sizes are in percent of the picture width
        sz[i] = k === 0 ? 0.14 + Math.pow(r(), 3) * 0.4 : k === 1 ? 0.07 + r() * 0.12 : 1.6 + r() * 2.6
      }
    })
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(pos, 3))
    g.setAttribute('aSeed', new BufferAttribute(seed, 1))
    g.setAttribute('aSize', new BufferAttribute(sz, 1))
    g.setAttribute('aKind', new BufferAttribute(kind, 1))
    return g
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [counts.join(','), layout])

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uScale: { value: 1 },
      uGoldBox: { value: goldBox },
      uAllBox: { value: allBox },
      uGate: { value: [gate.x, gate.y] },
      uGateHalf: { value: [gate.w / 2, gate.h / 2] },
      uGold: { value: color(s.goldColor) },
      uSpeck: { value: color(s.speckColor) },
      uBright: { value: 1 },
      uGateIn: { value: 1 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [layout, s.goldColor, s.speckColor],
  )

  const material = useShader({ uniforms, vertexShader: VERT, fragmentShader: FRAG, blending: AdditiveBlending })

  useFrame((state) => {
    uniforms.uTime.value = state.clock.elapsedTime * timeScale * s.speed
    // percent-of-picture → screen pixels
    uniforms.uScale.value = (layout.W / 100) * (height / layout.vh) * dpr * s.size * (camZoom?.current ?? 1) // bigger while the opening's camera is close
    // the opening: they drift in out of the dark
    // the opening: the faint specks drift in out of the dark; the gold motes
    // and big blurry specks come in with the gate's light as it opens
    const it = introTime(intro, state.clock.elapsedTime)
    uniforms.uBright.value = s.brightness * smooth(beat(it, config.intro.darkness))
    uniforms.uGateIn.value = smooth(beat(it, config.intro.open))
  })

  return (
    <points geometry={geometry} material={material} renderOrder={order} frustumCulled={false} />
  )
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [{ name: 'frame sparkles', vertexShader: VERT, fragmentShader: FRAG }]
