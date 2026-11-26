// LAYER: the orb, a glowing sphere floating in the gate above the man's
// head. Copied from the portal (artifacts/src/portal/layers/Orb.jsx) and cut
// down for the game's frame: no words, no button, no opening. It only glows
// and bobs. Settings: config.frame.orb
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { usePortal, useLayer, color } from '../layout.js'
import { NOISE, useShader, VERT as LAYER_VERT } from '../glsl.js'

const HALO = 2.6 // the drawn square is this many times the orb's diameter (room for the glow)

const FRAG = /* glsl */ `
uniform float uTime;
uniform float uHover;
uniform float uGlow;
uniform float uHoverGlow;
uniform vec3 uColor;
uniform vec3 uCore;
uniform float uFill;   // opening: how solid the orb is (0 = not there yet, 1 = fully formed)
uniform float uBloom;  // opening: extra brightness (the forming point of light)
varying vec2 vUv;
${NOISE}
void main() {
  vec2 p = (vUv - 0.5) * ${HALO.toFixed(2)};   // orb edge at radius 1
  float r = length(p);
  float body = smoothstep(1.0, 0.965, r);
  float t = uTime;
  float swirl = fbm(p * 2.2 + vec2(t * 0.13, -t * 0.09) + 1.5 * vec2(fbm(p * 1.7 - t * 0.05), fbm(p * 1.7 + 4.0 + t * 0.06)));
  float rim = pow(clamp(r, 0.0, 1.0), 4.0) * body;
  float rr = (r - 1.0) * 18.0;
  float ring = exp(-rr * rr);
  float core = exp(-r * r * 2.6);
  float halo = exp(-max(r - 1.0, 0.0) * 4.0) * (1.0 - body) * smoothstep(${(HALO / 2).toFixed(2)}, 1.02, r); // fades to nothing before the square's edge
  float g = mix(uGlow, uHoverGlow, uHover) * (1.0 + uBloom);

  // smoky amber glass inside, so the words read clearly
  vec3 glass = mix(vec3(0.11, 0.07, 0.02), uColor * 0.55, smoothstep(0.35, 0.85, swirl) * 0.7);
  glass = mix(glass, uCore * 0.9, clamp(uBloom * 0.45, 0.0, 0.85)); // the bloom floods it with light
  vec3 col = glass * body;
  col += uColor * (rim * 1.3 + ring * 1.1) * g;
  col += uCore * core * (0.28 + uBloom * 0.9) * g;
  col += uColor * halo * (0.55 + uBloom * 0.4) * g;
  col *= uFill;
  float a = clamp((body * 0.82 + halo * 0.6 * g + ring) * uFill, 0.0, 1.0);
  gl_FragColor = vec4(col / max(a, 0.001), a);
}
`

export default function Orb() {
  const { layout, lay, timeScale, quality } = usePortal()
  const { order, settings: s } = useLayer()
  const group = useRef()
  const [x, y] = layout.pt(lay.orb.x, lay.orb.y)
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uHover: { value: 0 },
      uGlow: { value: 1 },
      uHoverGlow: { value: 1 },
      uColor: { value: color(s.color) },
      uCore: { value: color(s.coreColor) },
      uFill: { value: 1 },
      uBloom: { value: 0 },
    }),
    [s.color, s.coreColor],
  )
  const material = useShader({ uniforms, fragmentShader: FRAG, defines: { OCTAVES: quality.detail >= 2 ? 3 : 2 } })
  const D = ((s.smallSize ?? 5) / 100) * layout.W
  useFrame((state) => {
    const t = state.clock.elapsedTime * timeScale
    const bob = Math.sin((t / s.floatSeconds) * Math.PI * 2) * (s.floatAmount / 100) * layout.H
    group.current.position.set(x, y + bob, 0)
    uniforms.uTime.value = t
    uniforms.uGlow.value = s.glow
  })
  return (
    <group ref={group} position={[x, y, 0]}>
      <mesh scale={D * HALO} renderOrder={order} material={material}>
        <planeGeometry args={[1, 1]} />
      </mesh>
    </group>
  )
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [2, 3].map((n) => ({ name: `frame orb ${n}`, vertexShader: LAYER_VERT, fragmentShader: FRAG, defines: { OCTAVES: n } }))
