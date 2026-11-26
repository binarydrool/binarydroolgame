// LAYER: the final pass — underwater haze over everything, then bloom
// (bright things glow), a soft vignette and a whisper of film grain.
// Settings: config.finish
import { useCallback, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing'
import { BlendFunction } from 'postprocessing'
import { Vector2 } from 'three'
import { usePortal, useLayer, color, introTime, beat, smooth } from '../layout.js'
import { useShader, VERT as LAYER_VERT } from '../glsl.js'

const HAZE_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uHaze;
uniform vec2 uGate;     // gate center in this plane's 0..1 coords
uniform float uOpen;    // opening: until the gate opens the haze is even (no clear patch shaping the gate)
varying vec2 vUv;
void main() {
  float band = 1.0 - abs(vUv.y - 0.42) * 1.6;            // thickest mid-water
  float g = length((vUv - uGate) * vec2(2.2, 1.0));
  float keepGateClear = mix(1.0, smoothstep(0.08, 0.45, g), uOpen);
  float a = uHaze * clamp(0.35 + 0.65 * band, 0.0, 1.0) * (0.35 + 0.65 * keepGateClear);
  gl_FragColor = vec4(uColor, a);
}
`

export default function Finish() {
  const { layout, lay, quality, config, intro } = usePortal()
  const gl = useThree((st) => st.gl)
  const scale = config.performance.effectsResolution ?? 0.5

  // Bloom normally works at full screen size. This makes it work at a
  // fraction (half by default): 4x fewer pixels for the glow, and since
  // glow is blurry anyway it looks the same.
  const bloomRef = useCallback(
    (fx) => {
      if (!fx || fx.__scaled === scale) return
      const original = fx.__origSetSize ?? fx.setSize.bind(fx)
      fx.__origSetSize = original
      fx.setSize = (w, h) => original(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)))
      fx.__scaled = scale
      const v = gl.getDrawingBufferSize(new Vector2())
      fx.setSize(v.x, v.y)
    },
    [gl, scale],
  )
  const { order, settings: s } = useLayer()
  const W = layout.W * 1.15
  const H = layout.H * 1.15
  const [gx, gy] = layout.pt(lay.orb.x, lay.orb.y)
  const uniforms = useMemo(
    () => ({
      uColor: { value: color(s.hazeColor) },
      uHaze: { value: s.haze },
      uGate: { value: [(gx - layout.cx) / W + 0.5, (gy - layout.cy) / H + 0.5] },
      uOpen: { value: 1 },
    }),
    [s.hazeColor, s.haze, gx, gy, layout, W, H],
  )

  const material = useShader({ uniforms, fragmentShader: HAZE_FRAG })
  useFrame((state) => {
    uniforms.uOpen.value = smooth(beat(introTime(intro, state.clock.elapsedTime), config.intro.open))
  })

  return (
    <>
      {s.haze > 0 && (
        <mesh position={[layout.cx, layout.cy, 0]} renderOrder={order} material={material}>
          <planeGeometry args={[W, H]} />
        </mesh>
      )}
      <EffectComposer multisampling={0} key={quality.bloom ? 'bloom' : 'plain'}>
        {quality.bloom && s.bloom > 0 ? (
          <Bloom
            ref={bloomRef}
            key={quality.bloomLevels}
            mipmapBlur
            intensity={s.bloom}
            luminanceThreshold={s.bloomThreshold}
            luminanceSmoothing={s.bloomSoftness}
            levels={quality.bloomLevels}
          />
        ) : (
          <></>
        )}
        <Vignette darkness={s.vignette} offset={0.32} />
        <Noise opacity={s.grain} blendFunction={BlendFunction.SOFT_LIGHT} />
      </EffectComposer>
    </>
  )
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [{ name: 'frame haze', vertexShader: LAYER_VERT, fragmentShader: HAZE_FRAG }]
