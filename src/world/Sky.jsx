import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import config from '../game.config.js'
import { note } from '../engine/busy.js'
import { finalShot, shotOn } from '../levels/finale.js'
import { setSky } from '../progress/progress.js'
import { getProgress, updateProgress } from '../progress/store.js'
import { LIGHT_UNIFORMS } from './lights.js'
import { createSky, stepSky } from './sky.js'
import { buildSky, skyMaterial } from './skyParts.js'

// (Run 25) THE SUN AND THE MOON, in 3D (their clock and places: sky.js; the
// draw: skyParts.js, ONE additive draw for both). Dimmed to nothing in the
// final shot. Their light on the world: lights.js's two sky
// slots (sky.js writes them). The clock is saved (quietly) every
// sky.saveEvery seconds of play and when the page hides; a reset of the
// progress puts them back where a fresh game has them.

export default function Sky({ water }) {
  const sky = useMemo(() => createSky(getProgress().sky?.t ?? 0), [])
  const geo = useMemo(() => buildSky(), [])
  const mat = useMemo(() => skyMaterial(water), [water])
  const kept = useRef({ t: sky.t, at: sky.t })
  useEffect(
    () => () => {
      geo.dispose()
      mat.dispose()
    },
    [geo, mat],
  )
  // the clock saved (quietly: nothing redraws) every sky.saveEvery seconds of play, and when the page hides
  useEffect(() => {
    const save = () => {
      kept.current.t = sky.t
      kept.current.at = sky.t
      updateProgress((p) => setSky(p, sky.t), true)
    }
    kept.current.save = save
    const hide = () => {
      if (document.visibilityState === 'hidden') save()
    }
    window.addEventListener('pagehide', save)
    document.addEventListener('visibilitychange', hide)
    return () => {
      window.removeEventListener('pagehide', save)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [sky])
  useFrame((_, dt) => {
    const t0 = performance.now()
    // a reset of the progress (or a load) from outside: the clock follows it
    const ps = getProgress().sky
    if (ps && ps.t !== kept.current.t) {
      sky.t = ps.t
      kept.current.t = ps.t
      kept.current.at = ps.t
    }
    sky.dt = dt
    sky.shot = shotOn(finalShot) ? 1 : 0
    stepSky(sky, mat.uniforms.uOrb.value, LIGHT_UNIFORMS)
    if (sky.t - kept.current.at >= config.sky.saveEvery) kept.current.save?.()
    note('world: sun and moon', performance.now() - t0)
  })
  return <mesh geometry={geo} material={mat} frustumCulled={false} renderOrder={44} />
}

