import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Vector2, Vector3 } from 'three'
import config from '../game.config.js'
import { easeInOut, glide, paintBox, paintToScreen, solveStart } from '../opening/align.js'
import { DISC, forwardOf, rightOf } from '../sectors/geometry.js'
import { live } from '../engine/live.js'

// YOU: the camera. Three jobs:
//  1. Before the click: it waits at the glide's start pose (lined up with
//     the painting) so the world is ready and compiled underneath it.
//  2. The glide (config.opening): forward and up into the man's eyes, the
//     field of view and the painting's horizon easing to normal, while it
//     zooms and melts the painted frame (glide.frameEl) so the two stay
//     lined up: the painting follows the 3D gate's foot and width.
//  3. Walking (config.player): click to lock the mouse and look around, Esc
//     frees it. W A S D or the arrow keys walk, Shift walks faster. The gate
//     column and an invisible wall at the disc's edge stop you. While the
//     full map is open (live.mapOpen) you slow to a stop.
// Where you are and which way you face go to `live` for the maps.

const DEG = Math.PI / 180
const clamp01 = (v) => Math.max(0, Math.min(1, v))
const smoothstep = (a, b, v) => {
  const t = clamp01((v - a) / (b - a || 1e-6))
  return t * t * (3 - 2 * t)
}
const lerp = (a, b, t) => a + (b - a) * t

const WALK_KEYS = {
  KeyW: 'f',
  ArrowUp: 'f',
  KeyS: 'b',
  ArrowDown: 'b',
  KeyA: 'l',
  ArrowLeft: 'l',
  KeyD: 'r',
  ArrowRight: 'r',
  ShiftLeft: 'run',
  ShiftRight: 'run',
}

export default function Player({ onGlideDone, onLock }) {
  const gl = useThree((s) => s.gl)
  const size = useThree((s) => s.size)
  const P = config.player
  const keys = useRef({})
  const me = useRef({ pos: new Vector3(0, P.eyeHeight, P.startDistance), vel: new Vector2(), yaw: 0, pitch: 0 })
  const tmp = useMemo(() => new Vector3(), [])

  // keys (only once you are in the world)
  useEffect(() => {
    const down = (e) => {
      const k = WALK_KEYS[e.code]
      if (!k || glide.phase !== 'world' || live.mapOpen) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      keys.current[k] = true
      if (e.code.startsWith('Arrow')) e.preventDefault()
    }
    const up = (e) => {
      const k = WALK_KEYS[e.code]
      if (k) keys.current[k] = false
    }
    const clear = () => (keys.current = {})
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
    }
  }, [])

  // mouse look: click locks the mouse, Esc frees it (the browser does that)
  useEffect(() => {
    const canvas = gl.domElement
    const locked = () => document.pointerLockElement === canvas
    const onClick = () => {
      if (glide.phase !== 'world' || locked() || live.mapOpen) return
      try {
        const r = canvas.requestPointerLock()
        r?.catch?.(() => {})
      } catch {
        // some browsers refuse right after Esc; the next click works
      }
    }
    const onChange = () => {
      onLock?.(locked())
      if (!locked()) keys.current = {}
    }
    const onMove = (e) => {
      if (!locked()) return
      // ignore the odd huge jump some browsers report right after locking
      const mx = Math.max(-200, Math.min(200, e.movementX || 0))
      const my = Math.max(-200, Math.min(200, e.movementY || 0))
      const m = me.current
      m.yaw -= mx * P.mouseSensitivity
      m.pitch = Math.max(-P.maxPitch * DEG, Math.min(P.maxPitch * DEG, m.pitch - my * P.mouseSensitivity))
    }
    live.lockMouse = onClick
    canvas.addEventListener('click', onClick)
    document.addEventListener('pointerlockchange', onChange)
    document.addEventListener('mousemove', onMove)
    return () => {
      live.lockMouse = null
      canvas.removeEventListener('click', onClick)
      document.removeEventListener('pointerlockchange', onChange)
      document.removeEventListener('mousemove', onMove)
      if (locked()) document.exitPointerLock?.()
    }
  }, [gl, onLock, P])

  useFrame((state, dt) => {
    const cam = state.camera
    const W = size.width
    const H = size.height

    // 1. waiting under the painting, lined up with it
    if (glide.phase === 'frame') {
      const st = solveStart(W, H)
      glide.pre = st // the man stands here meanwhile (hidden under the painting, but ready)
      cam.position.set(...st.position)
      cam.rotation.set(0, 0, 0, 'YXZ')
      cam.fov = st.fov
      cam.setViewOffset(W, H, st.offset[0], st.offset[1], W, H)
      return
    }

    // 2. the glide
    if (glide.phase === 'glide') {
      const o = config.opening
      // a new window size mid-glide: solve the line-up again (the painting
      // re-lays itself out too), so the two never drift apart
      if (!glide.start || glide.start.w !== W || glide.start.h !== H) glide.start = solveStart(W, H)
      const st = glide.start
      if (glide.t0 == null) glide.t0 = state.clock.elapsedTime
      const p = clamp01((state.clock.elapsedTime - glide.t0) / Math.max(0.1, o.glideSeconds))
      glide.p = p
      const e = easeInOut(p, o.glideCurve)
      cam.position.set(lerp(st.position[0], st.man.x, e), lerp(st.position[1], P.eyeHeight, e), lerp(st.position[2], st.man.z, e))
      cam.rotation.set(lerp(0, o.endPitch * DEG, e), 0, 0, 'YXZ')
      cam.fov = lerp(st.fov, o.endFov, e)
      cam.setViewOffset(W, H, st.offset[0] * (1 - e), st.offset[1] * (1 - e), W, H)
      cam.updateMatrixWorld()
      movePainting(cam, st, p, W, H, tmp)
      if (p >= 1) {
        cam.clearViewOffset()
        const m = me.current
        m.pos.set(st.man.x, P.eyeHeight, st.man.z)
        m.yaw = 0
        m.pitch = o.endPitch * DEG
        m.vel.set(0, 0)
        live.landing = { x: st.man.x, z: st.man.z }
        glide.phase = 'world'
        onGlideDone?.()
      }
      return
    }

    // 3. walking
    const m = me.current
    // ?dev: a jump from the map (App.jsx), facing the Gate
    if (live.teleport) {
      const j = live.teleport
      live.teleport = null
      m.pos.set(j.x, P.eyeHeight, j.z)
      m.yaw = j.yaw
      m.pitch = 0
      m.vel.set(0, 0)
    }
    if (live.mapOpen) keys.current = {} // the map is open: walking slows to a stop
    const k = keys.current
    const R = config.world.gate.radius
    const wall = DISC.edge - config.world.wallInset
    let fx = (k.f ? 1 : 0) - (k.b ? 1 : 0)
    let sx = (k.r ? 1 : 0) - (k.l ? 1 : 0)
    const len = Math.hypot(fx, sx)
    if (len > 0) {
      fx /= len
      sx /= len
    }
    const speed = k.run ? P.runSpeed : P.walkSpeed
    // forward is north (−z) at yaw 0; right is east (+x) — geometry.js
    const fw = forwardOf(m.yaw)
    const rt = rightOf(m.yaw)
    const tx = (fw.x * fx + rt.x * sx) * speed
    const tz = (fw.z * fx + rt.z * sx) * speed
    const a = 1 - Math.exp(-P.acceleration * dt)
    m.vel.x += (tx - m.vel.x) * a
    m.vel.y += (tz - m.vel.y) * a
    // near the wall, the outward part of your step slows to nothing
    let r = Math.hypot(m.pos.x, m.pos.z)
    if (r > 0.001) {
      const nx = m.pos.x / r
      const nz = m.pos.z / r
      const out = m.vel.x * nx + m.vel.y * nz
      if (out > 0) {
        const keep = smoothstep(wall, wall - Math.max(0.1, config.world.wallSoftness), r)
        m.vel.x -= nx * out * (1 - keep)
        m.vel.y -= nz * out * (1 - keep)
      }
    }
    m.pos.x += m.vel.x * dt
    m.pos.z += m.vel.y * dt
    // the gate column: slide around it, never into it
    r = Math.hypot(m.pos.x, m.pos.z)
    const min = R + P.gateClearance
    if (r < min) {
      const nx = r > 1e-4 ? m.pos.x / r : 0
      const nz = r > 1e-4 ? m.pos.z / r : 1
      m.pos.x = nx * min
      m.pos.z = nz * min
      const inward = m.vel.x * nx + m.vel.y * nz
      if (inward < 0) {
        m.vel.x -= nx * inward
        m.vel.y -= nz * inward
      }
    }
    // the invisible wall
    r = Math.hypot(m.pos.x, m.pos.z)
    if (r > wall) {
      m.pos.x *= wall / r
      m.pos.z *= wall / r
    }
    cam.position.set(m.pos.x, P.eyeHeight, m.pos.z)
    cam.rotation.set(m.pitch, m.yaw, 0, 'YXZ')
    live.x = m.pos.x
    live.z = m.pos.z
    live.yaw = m.yaw
    if (cam.fov !== config.opening.endFov) {
      cam.fov = config.opening.endFov
      cam.updateProjectionMatrix()
    }
  })

  return null
}

// Zooms and melts the painted frame so it stays on the 3D gate: its scale
// follows the gate's width on screen and its position follows the gate's
// foot, while a soft round hole opens from the man outward and the whole
// painting fades. (At the very start this is no change at all: the 3D world
// was posed to match the painting.)
function movePainting(cam, st, p, W, H, v) {
  const el = glide.frameEl
  if (!el) return
  const R = config.world.gate.radius
  const o = config.opening
  const m = o.melt
  const f0 = H / 2 / Math.tan((st.fov * DEG) / 2)
  const ft = H / 2 / Math.tan((cam.fov * DEG) / 2)
  const d0 = Math.hypot(st.position[0], st.position[2])
  const dt = Math.hypot(cam.position.x, cam.position.z)
  const s = ft / Math.sqrt(Math.max(1e-3, dt * dt - R * R)) / (f0 / Math.sqrt(Math.max(1e-3, d0 * d0 - R * R)))
  v.set(0, 0, R).project(cam)
  const X = (v.x * 0.5 + 0.5) * W
  const Y = (-v.y * 0.5 + 0.5) * H
  const tx = X - s * st.paint.gateX
  const ty = Y - s * st.paint.gateFoot
  el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${s.toFixed(5)})`

  const [cx, cy] = paintToScreen(paintBox(W, H), m.center.x, m.center.y)
  const diag = Math.hypot(W, H)
  const F = m.feather * diag
  const q = clamp01((p - m.start) / Math.max(0.01, m.end - m.start))
  const grow = 1 - (1 - q) * (1 - q)
  const r = -F + (diag + F) * grow
  const mask = `radial-gradient(circle at ${cx.toFixed(1)}px ${cy.toFixed(1)}px, transparent ${r.toFixed(1)}px, #000 ${(r + F).toFixed(1)}px)`
  el.style.webkitMaskImage = mask
  el.style.maskImage = mask
  el.style.opacity = String(1 - smoothstep(m.fadeFrom, m.fadeTo, p))
}
