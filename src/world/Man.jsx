import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color } from 'three'
import config from '../game.config.js'
import { glide } from '../opening/align.js'
import { WATER, gatePulse, useMaterial } from './shaders.js'

// THE MAN, in 3D, for the glide only: his cutout from the painting stood up
// on the sand exactly where he is painted (the glide's start pose is worked
// out so it lines up), with the gate's light on his edges. The painting melts
// away from him outward, so for a moment you see this one; then the camera
// glides up into his eyes, he fades as it reaches him, and you are him.

const BOX = config.frame.layout.figure // his box in the picture (percent)

const FRAG = /* glsl */ `
uniform sampler2D uFigure;
uniform vec4 uUvRect;
uniform vec2 uTexel;
uniform float uRim;
uniform vec3 uRimColor;
uniform float uManZ;
varying vec2 vUv;
varying vec3 vWorld;
${WATER}
void main() {
  vec2 uv = uUvRect.xy + vUv * uUvRect.zw;
  vec4 f = texture2D(uFigure, uv);
  if (f.a < 0.01) discard;
  float minA = 1.0;
  for (int i = 0; i < 10; i++) {
    float an = float(i) * 0.6283;
    minA = min(minA, texture2D(uFigure, uv + vec2(cos(an), sin(an)) * uTexel * 2.5).a);
  }
  float edge = f.a * (1.0 - minA) * smoothstep(0.06, 0.16, vUv.y);
  vec3 col = f.rgb + uRimColor * edge * uRim + uRimColor * 0.035 * uRim;
  // he fades as the camera reaches him (it glides into his eyes)
  float near = abs(cameraPosition.z - uManZ);
  float a = f.a * smoothstep(0.35, 2.2, near);
  gl_FragColor = vec4(applyFog(col, vWorld), a);
}
`

const VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorld;
void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

export default function Man({ water, figure }) {
  const ref = useRef()
  const fig = config.frame.figure
  const uniforms = useMemo(
    () => ({
      ...water,
      uFigure: { value: figure },
      uUvRect: { value: [BOX.left / 100, 1 - BOX.bottom / 100, (BOX.right - BOX.left) / 100, (BOX.bottom - BOX.top) / 100] },
      uTexel: { value: [1 / figure.image.width, 1 / figure.image.height] },
      uRim: { value: fig.rimStrength },
      uRimColor: { value: new Color(fig.rimColor) },
      uManZ: { value: 0 },
    }),
    [water, figure, fig],
  )
  const material = useMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false }, [uniforms])

  useFrame((state) => {
    const st = glide.start ?? glide.pre
    const m = ref.current
    m.visible = !!st && glide.phase !== 'world'
    if (!m.visible) return
    const k = st.manScale // meters per percent of the picture
    const eyes = config.opening.paint.eyes
    const soles = config.opening.paint.soles
    m.scale.set((BOX.right - BOX.left) * k, (BOX.bottom - BOX.top) * k, 1)
    m.position.set(st.man.x + ((BOX.left + BOX.right) / 2 - eyes.x) * k, (soles - (BOX.top + BOX.bottom) / 2) * k, st.man.z)
    uniforms.uManZ.value = st.man.z
    uniforms.uRim.value = fig.rimStrength * gatePulse(state.clock.elapsedTime)
  })

  return (
    <mesh ref={ref} material={material} renderOrder={25} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  )
}
