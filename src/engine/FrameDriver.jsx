import { useEffect, useRef } from 'react'
import { advance, useStore, useThree } from '@react-three/fiber'
import { addDriver, pace, wake } from './loop.js'
import { note } from './busy.js'
import { landGuard, lastProgramId, late, programsSince, stepGuard } from './warmup.js'

// Hooks one 3D canvas into the shared frame loop (loop.js), which decides
// when frames are drawn (evenly paced, 60 or 30 fps, nothing while the tab
// is hidden). This canvas draws only while `running` is on, plus `warmup`
// frames before that (so its shaders compile early). Each frame notes how
// long its drawing took, and whether it had to build a shader, upload a
// texture or make new geometry (gl.info), for the frame meter's long task causes.
export default function FrameDriver({ running, warmup = 0, name = 'canvas' }) {
  const get = useThree((s) => s.get)
  const store = useStore()
  const live = useRef(running)
  live.current = running

  useEffect(() => {
    let warm = warmup
    const guard = name === 'world'
    // the labels, made once (a new string every frame would be garbage)
    const label = { drawing: `${name}: drawing`, shaders: [], texture: `${name}: uploading a texture`, geometry: `${name}: new geometry` }
    const shaders = (n) => label.shaders[n] || (label.shaders[n] = `${name}: building ${n} shader${n > 1 ? 's' : ''}`)
    const seen = { id: -1 } // (Run 26) the newest program id seen before this frame (a number in an object's field)
    return addDriver({
      wants: () => live.current || warm > 0,
      tick: (t, dt) => {
        const s = get()
        const info = s.gl.info
        if (info.programs) seen.id = Math.max(seen.id, lastProgramId(info.programs))
        const t0 = info.memory.textures
        const g0 = info.memory.geometries
        const start = performance.now()
        // R3F hands useFrame (t − its last time) as the frame's dt: make that exactly ours
        s.clock.elapsedTime = t - dt
        advance(t, true, s)
        if (!live.current && warm > 0) warm--
        const ms = performance.now() - start
        const np = info.programs ? programsSince(info.programs, seen.id) : 0 // (Run 26: by id; a frame may release one and build another)
        // (Run 21) the late guard: from landing on, the world's programs and textures past the warm up's
        if (guard) {
          if (late.on === 0 && pace.landedAt > 0) landGuard(late, t0)
          stepGuard(late, np, info.memory.textures, info.programs)
        }
        note(np > 0 ? shaders(np) : info.memory.textures > t0 ? label.texture : info.memory.geometries > g0 ? label.geometry : label.drawing, ms)
      },
    })
  }, [get, warmup, name])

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
