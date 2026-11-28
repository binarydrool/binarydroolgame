import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color } from 'three'
import config from '../game.config.js'
import { makeDigitAtlas } from './digits.js'
import { WATER, rand, useMaterial } from './shaders.js'

// FLOATING BITS: gold motes and faint specks drifting slowly in the water,
// plus small 0s and 1s, like the portal's sparkles. They fill a box that
// travels with you (each one wraps around inside it), so there are always
// some nearby and the count never grows. One draw call for all of them.
// Settings: config.world.bits

const VERT = /* glsl */ `
attribute vec4 aSeed;   // seed, size, kind (0 mote, 1 digit), which digit
uniform float uTime;
uniform float uRange;
uniform float uScale;
uniform float uSpeed;
varying float vKind;
varying float vBit;
varying float vAlpha;
varying float vGold;
varying float vDist;
float fogAmount(float dist);
void main() {
  vec3 p = position;
  float s = aSeed.x;
  float t = uTime * uSpeed;
  // a slow drift up and sideways, each at its own pace
  p.y += t * (0.04 + 0.08 * fract(s * 7.31));
  p.x += sin(t * 0.21 + s * 21.0) * 0.4 + t * 0.03 * (fract(s * 3.7) - 0.5);
  p.z += cos(t * 0.17 + s * 13.0) * 0.4;
  // wrap into the box around the camera (x and z), and between the sand and 12 m up
  vec2 hb = vec2(uRange * 0.5);
  p.xz = cameraPosition.xz + mod(p.xz - cameraPosition.xz + hb, vec2(uRange)) - hb;
  p.y = 0.15 + mod(p.y, 12.0);
  vec4 mv = viewMatrix * vec4(p, 1.0);
  float dist = -mv.z;
  vDist = length(p - cameraPosition);
  vKind = aSeed.z;
  vBit = aSeed.w;
  vGold = exp(-length(p.xz) * 0.09);           // gold near the gate, pale specks further out
  float tw = 0.55 + 0.45 * sin(uTime * (0.8 + 1.6 * fract(s * 5.1)) + s * 40.0);
  vAlpha = tw * smoothstep(0.4, 1.5, vDist) * (1.0 - smoothstep(uRange * 0.38, uRange * 0.5, length(p.xz - cameraPosition.xz)));
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSeed.y * uScale / max(dist, 0.1);
}
`

// the vertex shader needs fogAmount too (declared there, defined in WATER)
const BITS_VERT = `${WATER}\n${VERT.replace('float fogAmount(float dist);\n', '')}`

const FRAG = /* glsl */ `
uniform sampler2D uAtlas;
uniform vec3 uGold;
uniform vec3 uSpeck;
uniform vec3 uDigit;
uniform float uBright;
varying float vKind;
varying float vBit;
varying float vAlpha;
varying float vGold;
varying float vDist;
${WATER}
void main() {
  vec2 pc = gl_PointCoord;
  vec3 c;
  if (vKind < 0.5) {
    float d = length(pc - 0.5) * 2.0;
    if (d > 1.0) discard;
    float a = exp(-d * d * 7.0) + 0.35 * exp(-d * d * 1.8);
    vec3 gold = mix(uGold, vec3(1.0, 0.98, 0.9), exp(-d * d * 18.0));
    c = mix(uSpeck * 0.55, gold, vGold) * a;
  } else {
    float g = texture2D(uAtlas, vec2((pc.x + vBit) * 0.5, 1.0 - pc.y)).r;
    c = uDigit * g * (0.45 + 0.55 * vGold);
  }
  c *= vAlpha * uBright * (1.0 - fogAmount(vDist));
  gl_FragColor = vec4(c, 1.0);
}
`

export default function Bits({ quality, water }) {
  const s = config.world.bits
  const size = useThree((st) => st.size)
  const dpr = useThree((st) => st.viewport.dpr)
  const atlas = useMemo(() => makeDigitAtlas(), [])
  useEffect(() => () => atlas.dispose(), [atlas])

  // (Run 29) how many, fixed at the starting quality: a quality step never rebuilds or re-uploads them mid-game
  const share = useRef(quality.bits).current
  const geometry = useMemo(() => {
    const motes = Math.round(s.motes * share)
    const digits = Math.round(s.digits * share)
    const n = motes + digits
    const r = rand(777)
    const pos = new Float32Array(n * 3)
    const seed = new Float32Array(n * 4)
    for (let i = 0; i < n; i++) {
      const digit = i >= motes
      pos[i * 3] = (r() - 0.5) * s.range
      pos[i * 3 + 1] = r() * 12
      pos[i * 3 + 2] = (r() - 0.5) * s.range
      seed[i * 4] = r() * 100
      seed[i * 4 + 1] = (digit ? 0.09 + r() * 0.08 : 0.025 + r() * r() * 0.07) * s.size
      seed[i * 4 + 2] = digit ? 1 : 0
      seed[i * 4 + 3] = r() < 0.5 ? 0 : 1
    }
    const geo = new BufferGeometry()
    geo.setAttribute('position', new BufferAttribute(pos, 3))
    geo.setAttribute('aSeed', new BufferAttribute(seed, 4))
    return geo
  }, [s, share])
  useEffect(() => () => geometry.dispose(), [geometry])

  const uniforms = useMemo(
    () => ({
      ...water,
      uAtlas: { value: atlas },
      uTime: { value: 0 },
      uRange: { value: s.range },
      uScale: { value: 1 },
      uSpeed: { value: s.speed },
      uGold: { value: new Color(s.goldColor) },
      uSpeck: { value: new Color(s.speckColor) },
      uDigit: { value: new Color(s.digitColor) },
      uBright: { value: s.brightness },
    }),
    [water, atlas, s],
  )
  const material = useMaterial(
    { uniforms, vertexShader: BITS_VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: AdditiveBlending },
    [uniforms],
  )
  useFrame((state) => {
    uniforms.uTime.value = state.clock.elapsedTime
    // a point's size in pixels = its size in meters × this ÷ its distance
    const cam = state.camera
    uniforms.uScale.value = (size.height * dpr) / (2 * Math.tan((cam.fov * Math.PI) / 360))
  })
  return <points geometry={geometry} material={material} renderOrder={40} frustumCulled={false} />
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [{ name: 'bits', vertexShader: BITS_VERT, fragmentShader: FRAG }]
