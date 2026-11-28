import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Raycaster, Vector2 } from 'three'
import config from '../game.config.js'
import { live, setReading } from '../engine/live.js'
import { nearestUsable, ringWidthString } from '../engine/hoverRing.js'
import { TOUCH, nearestPick } from '../engine/touch.js'
import { usables } from './usables.js'

// USING THINGS: what's under the tiny center dot, within reach of your
// eyes (config.interact.reach, first person: Run 20, 4.5 m; Run 19: or the
// usable's own reach, u.reach: the rabbit's 6 m), glows softly; E or a
// click (while looking around) uses it. Checked a few times a second, not
// every frame. The nearest hit along the dot's line wins, and only within
// its reach (hoverRing.js nearestUsable: a thing in front hides what is
// behind it). (Run 20) While the dot is on something usable a soft ring
// forms round it (App.jsx, styles.css), its width set here from how far
// that thing is (hoverRing.js ringSize, a fixed table of strings: no
// garbage). In a free-mouse close view the center dot rests: the mouse
// itself points. (Run 29) On a touch screen there is no dot: a tap uses what
// is under the tap (live.tapUse: within reach, as E does; the nearest within
// touch.tolerance pixels counts), the rabbit and the jar too.
const MAX = 256
export default function Interact() {
  const I = config.interact
  const ray = useMemo(() => new Raycaster(), [])
  const center = useMemo(() => new Vector2(0, 0), [])
  const hovered = useRef(null)
  const next = useRef(0)
  const hits = useMemo(() => [], []) // reused for every test (no garbage)
  const scratch = useMemo(() => ({ d: new Float64Array(MAX), r: new Float64Array(MAX), u: new Array(MAX).fill(null), el: null, width: '', bestD: 0.5 }), [])
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)
  // the nearest usable along the line through `at` (−1 .. 1 on the screen), within reach (null: none)
  const usableAt = (at, cam) => {
    ray.setFromCamera(at, cam)
    ray.far = Math.max(I.reach, config.jester.rabbit.useReach) // from your eyes (Run 19: a usable may reach farther: the rabbit, 6 m)
    let n = 0
    for (let i = 0; i < usables.length && n < MAX; i++) {
      const u = usables[i]
      if (!u.object || !u.enabled()) continue
      hits.length = 0
      ray.intersectObject(u.object, false, hits)
      if (!hits.length) continue
      scratch.d[n] = hits[0].distance
      scratch.r[n] = u.reach ?? NaN
      scratch.u[n] = u
      n++
    }
    const k = nearestUsable(scratch.d, scratch.r, n, I.reach)
    const best = k >= 0 ? scratch.u[k] : null
    scratch.bestD = k >= 0 ? scratch.d[k] : Infinity
    for (let i = 0; i < n; i++) scratch.u[i] = null
    return best
  }

  // (Run 29) a tap on a touch screen (Player.jsx): what is under it, else the nearest within the touch tolerance
  useEffect(() => {
    if (!TOUCH) return
    const at = new Vector2()
    live.tapUse = (x, y) => {
      if (!live.started || live.mapOpen || live.codexOpen || live.reading || !usables.length) return
      const r = gl.domElement.getBoundingClientRect()
      const u = nearestPick((px, py) => {
        at.set(((px - r.left) / r.width) * 2 - 1, -((py - r.top) / r.height) * 2 + 1)
        return usableAt(at, camera)
      }, x, y)
      if (u && u.enabled()) u.use()
    }
    return () => {
      live.tapUse = null
    }
  })

  useFrame((state) => {
    if (TOUCH) return // (no dot on a touch screen: a tap points)
    const t = state.clock.elapsedTime
    if (t < next.current && next.current - t < 1) return
    next.current = t + 1 / Math.max(1, I.hz)
    let best = null
    let bestD = Infinity
    if (live.started && !live.mapOpen && !live.codexOpen && !live.reading?.free && usables.length) {
      best = usableAt(center, state.camera)
      bestD = scratch.bestD
    }
    const el = scratch.el?.isConnected ? scratch.el : (scratch.el = document.querySelector('.crosshair'))
    if (best !== hovered.current) {
      hovered.current?.hover?.(false)
      best?.hover?.(true)
      hovered.current = best
      el?.classList.toggle('is-hot', !!best)
    }
    // (Run 20) the ring's width: how far the thing under the dot is
    if (best && el) {
      const w = ringWidthString(bestD, best.reach ?? I.reach)
      if (w !== scratch.width || !el.classList.contains('is-hot')) {
        scratch.width = w
        el.classList.add('is-hot')
        el.style.setProperty('--ring', w)
      }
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
