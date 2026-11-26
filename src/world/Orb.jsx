import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Color } from 'three'
import config from '../game.config.js'
import { NOISE, gatePulse, nearGate, useMaterial } from './shaders.js'

// THE ORB inside the Gate: the portal's orb shader (smoky amber glass, a
// bright ring, a white-hot core and a halo), on a card that always faces
// you, floating at about the height it had in the painting. The column is
// drawn after it and thins where the orb is, so its glow shows through.
// Settings: config.world.orb

const HALO = 2.6 // the card is this many times the orb's diameter (room for the glow)

const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  // a card that always faces the camera
  vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  float s = length(modelMatrix[0].xyz);
  mv.xy += position.xy * s;
  gl_Position = projectionMatrix * mv;
}
`

const FRAG = /* glsl */ `
uniform float uTime;
uniform float uOct;
uniform float uRing;
uniform float uRingSharp;
uniform float uGlow;
uniform float uFade;
uniform vec3 uColor;
uniform vec3 uCore;
varying vec2 vUv;
${NOISE}
float fbm(vec2 p) { return fbmN(p, int(uOct)); }
void main() {
  vec2 p = (vUv - 0.5) * ${HALO.toFixed(2)};
  float r = length(p);
  float body = smoothstep(1.0, 0.92, r);
  float t = uTime;
  float swirl = fbm(p * 2.2 + vec2(t * 0.13, -t * 0.09) + 1.5 * vec2(fbm(p * 1.7 - t * 0.05), fbm(p * 1.7 + 4.0 + t * 0.06)));
  float rim = pow(clamp(r, 0.0, 1.0), 4.0) * body;
  float rr = (r - 1.0) * uRingSharp;   // the ring at its edge: soft, not a hard line
  float ring = exp(-rr * rr);
  float core = exp(-r * r * 2.6);
  float halo = exp(-max(r - 1.0, 0.0) * 4.0) * (1.0 - body) * smoothstep(${(HALO / 2).toFixed(2)}, 1.02, r);
  vec3 glass = mix(vec3(0.11, 0.07, 0.02), uColor * 0.55, smoothstep(0.35, 0.85, swirl) * 0.7);
  vec3 col = glass * body * 0.6;
  col += uColor * (rim * 1.3 + ring * uRing) * uGlow;
  col += uCore * core * 0.45 * uGlow;
  col += uColor * halo * 0.55 * uGlow;
  gl_FragColor = vec4(col * uFade, 1.0);
}
`

export default function Orb({ quality }) {
  const o = config.world.orb
  const ref = useRef()
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uFade: { value: 1 },
      uOct: { value: 3 },
      uRing: { value: o.ring },
      uRingSharp: { value: o.ringSharpness },
      uGlow: { value: o.glow },
      uColor: { value: new Color(o.color) },
      uCore: { value: new Color(o.coreColor) },
    }),
    [o],
  )
  uniforms.uOct.value = quality.detail >= 2 ? 3 : 2 // a uniform, so a quality step never recompiles
  const material = useMaterial(
    { uniforms, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: AdditiveBlending },
    [uniforms],
  )
  useFrame((state) => {
    const t = state.clock.elapsedTime
    uniforms.uTime.value = t
    uniforms.uGlow.value = o.glow * gatePulse(t)
    ref.current.visible = nearGate(state.camera, o.size)
    // it glows (additive), so dim it by the fog between you and it (a glow carries, so half the fog)
    const k = 0.5 * config.world.fog.density * state.camera.position.distanceTo(ref.current.position)
    uniforms.uFade.value = Math.exp(-k * k)
    ref.current.position.y = o.height + Math.sin((t / o.floatSeconds) * Math.PI * 2) * o.floatAmount
  })
  return (
    <mesh ref={ref} position={[0, o.height, 0]} scale={o.size * HALO} material={material} renderOrder={10} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  )
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [{ name: 'orb', vertexShader: VERT, fragmentShader: FRAG }]
