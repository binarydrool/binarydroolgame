import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Raycaster, Vector2 } from 'three'
import config from '../game.config.js'
import { live, setReading } from '../engine/live.js'
import { usables } from './usables.js'

// USING THINGS: what's under the tiny center dot, within reach of your
// eyes (config.interact.reach, first person; Run 19: or the usable's own
// reach, u.reach: the rabbit's 6 m), glows softly; E or a click (while looking
// around) uses it. Checked a few times a second, not every frame. In a
// free-mouse close view (the Switchboard) the center dot rests: the mouse
// itself points.
export default function Interact() {
  const I = config.interact
  const ray = useMemo(() => new Raycaster(), [])
  const center = useMemo(() => new Vector2(0, 0), [])
  const hovered = useRef(null)
  const next = useRef(0)
  const hits = useMemo(() => [], []) // reused for every test (no garbage)

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (t < next.current && next.current - t < 1) return
    next.current = t + 1 / Math.max(1, I.hz)
    let best = null
    if (live.started && !live.mapOpen && !live.codexOpen && !live.reading?.free && usables.length) {
      ray.setFromCamera(center, state.camera)
      ray.far = Math.max(I.reach, config.jester.rabbit.useReach) // from your eyes (Run 19: a usable may reach farther: the rabbit, 6 m)
      let bestD = Infinity
      for (let i = 0; i < usables.length; i++) {
        const u = usables[i]
        if (!u.object || !u.enabled()) continue
        hits.length = 0
        ray.intersectObject(u.object, false, hits)
        if (hits.length && hits[0].distance < bestD && hits[0].distance <= (u.reach ?? I.reach)) {
          bestD = hits[0].distance
          best = u
        }
      }
    }
    if (best !== hovered.current) {
      hovered.current?.hover?.(false)
      best?.hover?.(true)
      hovered.current = best
      document.querySelector('.crosshair')?.classList.toggle('is-hot', !!best)
    }
  })

  useEffect(() => {
    const use = () => {
      // a close view: E (or a click, reading a sign) eases back out; after
      // the Switchboard's free-mouse view, the mouse locks again
      if (live.reading) {
        const free = live.reading.free
        setReading(null)
        if (free) live.lockMouse?.()
        return
      }
      const u = hovered.current
      if (u && u.enabled()) u.use()
    }
    const onKey = (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || live.mapOpen || live.codexOpen || !live.started) return
      if (e.key.toLowerCase() === (I.key || 'e').toLowerCase()) use()
    }
    // a click uses things only while you're already looking around (the
    // first click just locks the mouse)
    const onDown = (e) => {
      if (e.button === 0 && document.pointerLockElement && !live.mapOpen && !live.codexOpen) use()
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onDown)
    }
  }, [I.key])

  return null
}
