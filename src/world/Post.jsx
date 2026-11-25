import { useCallback } from 'react'
import { useThree } from '@react-three/fiber'
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing'
import { BlendFunction } from 'postprocessing'
import { Vector2 } from 'three'
import config from '../game.config.js'

// The final pass over the 3D world (the portal's Finish, without its flat
// haze plane: the fog does that job here): bloom so bright things glow, a
// soft vignette and a whisper of film grain. Settings: config.world.finish
export default function Post({ quality }) {
  const s = config.world.finish
  const gl = useThree((st) => st.gl)
  const scale = config.performance.effectsResolution ?? 0.5

  // the glow is worked out at a fraction of the screen size (4x fewer pixels
  // at half size; glow is blurry anyway, so it looks the same)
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

  return (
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
  )
}
