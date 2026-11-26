import { useEffect, useRef } from 'react'
import { advance, useStore, useThree } from '@react-three/fiber'
import { addDriver, pace, wake } from './loop.js'

// Hooks one 3D canvas into the shared frame loop (loop.js), which decides
// when frames are drawn (evenly paced, 60 or 30 fps, nothing while the tab
// is hidden). This canvas draws only while `running` is on, plus `warmup`
// frames before that (so its shaders compile early).
export default function FrameDriver({ running, warmup = 0 }) {
  const get = useThree((s) => s.get)
  const store = useStore()
  const live = useRef(running)
  live.current = running

  useEffect(() => {
    let warm = warmup
    return addDriver({
      wants: () => live.current || warm > 0,
      tick: (t, dt) => {
        const s = get()
        // R3F hands useFrame (t − its last time) as the frame's dt: make that exactly ours
        s.clock.elapsedTime = t - dt
        advance(t, true, s)
        if (!live.current && warm > 0) warm--
      },
    })
  }, [get, warmup])

  useEffect(() => {
    if (running) wake()
  }, [running])

  // A new canvas size or sharpness wipes the canvas to black. Draw again
  // right away instead of waiting for the next beat.
  useEffect(
    () =>
      store.subscribe((s, prev) => {
        if (!prev || document.hidden || !live.current) return
        if (s.size.width === prev.size.width && s.size.height === prev.size.height && s.viewport.dpr === prev.viewport.dpr) return
        s.clock.elapsedTime = pace.time
        advance(pace.time, true, s)
      }),
    [store],
  )

  return null
}
