import { useCallback, useEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing'
import { BlendFunction } from 'postprocessing'
import { Vector2 } from 'three'
import config from '../game.config.js'

// The final pass over the 3D world (the portal's Finish, without its flat
// haze plane: the fog does that job here): bloom so bright things glow, a
// soft vignette and a whisper of film grain. Settings: config.world.finish
// Run 5: a quality step never rebuilds this. The passes are made once (the
// glow's softness, bloomLevels, is the one the game started with: changing
// it would rebuild the effect, and its shader compile froze the frame), and
// at "low" the glow is only switched off: its strength goes to 0 and its
// blur passes are skipped. (Run 4 remounted the whole composer at "low" and
// the glow at "medium", which compiled new shaders mid-game.)
export default function Post({ quality }) {
  const s = config.world.finish
  const gl = useThree((st) => st.gl)
  const scale = config.performance.effectsResolution ?? 0.5
  const levels = useRef(quality.bloomLevels).current // fixed at the start
  const fx = useRef(null)
  const on = useRef(quality.bloom)
  on.current = quality.bloom

  // the glow is worked out at a fraction of the screen size (4x fewer pixels
  // at half size; glow is blurry anyway, so it looks the same), and its
  // update can be skipped while it's off
  const bloomRef = useCallback(
    (e) => {
      fx.current = e
      if (!e) return
      e.__on = on.current
      e.intensity = on.current ? s.bloom : 0
      if (e.__scaled === scale) return
      const original = e.__origSetSize ?? e.setSize.bind(e)
      e.__origSetSize = original
      e.setSize = (w, h) => original(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)))
      e.__scaled = scale
      const update = e.update.bind(e)
      // (Run 29: its three arguments by name: a rest parameter made an array every frame)
      e.update = (renderer, input, dt) => {
        if (e.__on !== false) update(renderer, input, dt)
      }
      const v = gl.getDrawingBufferSize(new Vector2())
      e.setSize(v.x, v.y)
    },
    [gl, scale, s.bloom],
  )
  // the glow's strength and whether its blur runs: set on the effect (no rebuild)
  useEffect(() => {
    const e = fx.current
    if (!e) return
    e.__on = quality.bloom
    e.intensity = quality.bloom ? s.bloom : 0
  }, [quality.bloom, s.bloom])

  return (
    <EffectComposer multisampling={0}>
      {s.bloom > 0 ? (
        <Bloom
          ref={bloomRef}
          mipmapBlur
          intensity={s.bloom}
          luminanceThreshold={s.bloomThreshold}
          luminanceSmoothing={s.bloomSoftness}
          levels={levels}
        />
      ) : (
        <></>
      )}
      <Vignette darkness={s.vignette} offset={0.32} />
      <Noise opacity={s.grain} blendFunction={BlendFunction.SOFT_LIGHT} />
    </EffectComposer>
  )
}
