import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Matrix4, Quaternion, Vector3 } from 'three'
import config from '../game.config.js'
import { easeInOut, glide, paintBox, paintToScreen, solveStart } from '../opening/align.js'
import { DISC } from '../sectors/geometry.js'
import { live, setReading } from '../engine/live.js'
import { groundAt } from './ground.js'

// YOU, in first person: the camera is your eyes (player.eyeHeight up).
// Three jobs:
//  1. Before the glide: the camera waits at the painting's own pose (lined
//     up with it, opening/align.js) and the 3D man stands exactly where the
//     painted man stands, so the world is ready and compiled underneath.
//  2. The glide (config.opening): the camera moves forward and up into his
//     eyes, the field of view and the painting's horizon easing to normal,
//     while it zooms and melts the painted frame (glide.frameEl) so the two
//     stay lined up on the 3D gate. He dissolves as the camera reaches him
//     (opening.manFadeFrom → manFadeTo); after landing he is never drawn.
//  3. Walking (config.player): click to lock the mouse; the mouse looks
//     around; W A S D or the arrows walk (relative to where you look), Shift
//     jogs. A close view (live.reading: the Switchboard's close view): the
//     camera eases in to its pose, and back out on E, Esc or a step; in it
//     the mouse is free (free: true), so a click flips a lever instead; E or
//     a step back out locks the mouse again. The gate column, the panel's
//     posts (live.blockers) and an invisible wall at the disc's edge stop
//     you. While the full map is open (live.mapOpen) you slow to a stop.
// Where you are and which way you face go to `live` (maps, holograms,
// using things). Nothing is made per frame (every vector is kept).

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
  ShiftLeft: 'jog',
  ShiftRight: 'jog',
}

// round things you can't walk into (the gate column, the panel's posts): slide around them
function pushOut(m, cx, cz, min) {
  const ddx = m.x - cx
  const ddz = m.z - cz
  const d = Math.hypot(ddx, ddz)
  if (d >= min) return
  const nx = d > 1e-4 ? ddx / d : 0
  const nz = d > 1e-4 ? ddz / d : 1
  m.x = cx + nx * min
  m.z = cz + nz * min
  const inward = m.vx * nx + m.vz * nz
  if (inward < 0) {
    m.vx -= nx * inward
    m.vz -= nz * inward
  }
}

// the 3D man stands where the painted man stands (only in the opening)
function placeMan(st, fade) {
  const man = live.man
  man.x = st.man.x
  man.z = st.man.z
  man.y = groundAt(st.man.x, st.man.z)
  man.yaw = 0
  man.speed = 0
  man.fade = fade
}

export default function Player({ onGlideDone, onLock }) {
  const gl = useThree((s) => s.gl)
  const size = useThree((s) => s.size)
  const P = config.player
  const keys = useRef({ f: false, b: false, l: false, r: false, jog: false })
  const me = useRef({
    x: 0, // where you stand (meters)
    z: P.startDistance,
    vx: 0,
    vz: 0,
    yaw: 0, // which way you look (0 = north, + = turned left)
    pitch: (P.startPitch ?? 0) * DEG,
    read: 0, // 0..1: eased into a close view
    readSeconds: config.switchboard.view.seconds,
    readPose: { x: 0, y: 0, z: 0, lookX: 0, lookY: 0, lookZ: -1 },
  })
  const v = useMemo(() => ({ eye: new Vector3(), tmp: new Vector3(), at: new Vector3(), q0: new Quaternion(), q1: new Quaternion(), mat: new Matrix4(), up: new Vector3(0, 1, 0) }), [])
  const clearKeys = () => {
    const k = keys.current
    k.f = k.b = k.l = k.r = k.jog = false
  }

  // keys (only once you are in the world)
  useEffect(() => {
    const down = (e) => {
      if (glide.phase !== 'world' || live.mapOpen || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'Escape' && live.reading) {
        setReading(null) // Esc eases back out (the mouse stays free)
        return
      }
      const k = WALK_KEYS[e.code]
      if (!k) return
      if (live.reading && k !== 'jog') {
        // a step ends a close view (and locks the mouse again after a free one)
        const free = live.reading.free
        setReading(null)
        if (free) live.lockMouse?.()
      }
      keys.current[k] = true
      if (e.code.startsWith('Arrow')) e.preventDefault()
    }
    const up = (e) => {
      const k = WALK_KEYS[e.code]
      if (k) keys.current[k] = false
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clearKeys)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clearKeys)
    }
  }, [])

  // mouse look: click locks the mouse, Esc frees it (the browser does that)
  useEffect(() => {
    const canvas = gl.domElement
    const locked = () => document.pointerLockElement === canvas
    const onClick = () => {
      if (glide.phase !== 'world' || locked() || live.mapOpen || live.reading?.free) return
      try {
        const r = canvas.requestPointerLock()
        r?.catch?.(() => {})
      } catch {
        // some browsers refuse right after Esc; the next click works
      }
    }
    const onChange = () => {
      onLock?.(locked())
      if (!locked()) {
        clearKeys()
        if (!live.reading?.free) setReading(null) // Esc while in a close view eases back out (a free one freed the mouse itself)
      }
    }
    const onMove = (e) => {
      if (!locked() || live.reading) return
      // ignore the odd huge jump some browsers report right after locking
      const mx = Math.max(-200, Math.min(200, e.movementX || 0))
      const my = Math.max(-200, Math.min(200, e.movementY || 0))
      const m = me.current
      m.yaw -= mx * P.mouseSensitivity
      m.pitch -= my * P.mouseSensitivity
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

    // 1. waiting under the painting, lined up with it; he stands where he's painted
    if (glide.phase === 'frame') {
      if (!glide.pre || glide.pre.w !== W || glide.pre.h !== H) glide.pre = solveStart(W, H)
      const st = glide.pre
      cam.position.set(st.position[0], st.position[1], st.position[2])
      cam.rotation.set(0, 0, 0, 'YXZ')
      cam.fov = st.fov
      cam.setViewOffset(W, H, st.offset[0], st.offset[1], W, H)
      cam.updateMatrixWorld()
      placeMan(st, 1)
      return
    }

    // 2. the glide, from the painting's pose forward and up into his eyes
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
      const pitch = o.endPitch * DEG
      const eyeY = groundAt(st.man.x, st.man.z) + P.eyeHeight
      cam.position.set(lerp(st.position[0], st.man.x, e), lerp(st.position[1], eyeY, e), lerp(st.position[2], st.man.z, e))
      cam.rotation.set(lerp(0, pitch, e), 0, 0, 'YXZ')
      cam.fov = lerp(st.fov, o.endFov, e)
      cam.setViewOffset(W, H, st.offset[0] * (1 - e), st.offset[1] * (1 - e), W, H)
      cam.updateMatrixWorld()
      // he dissolves as the camera reaches him
      placeMan(st, 1 - smoothstep(o.manFadeFrom, o.manFadeTo, e))
      movePainting(cam, st, p, W, H, v.tmp)
      if (p >= 1) {
        cam.clearViewOffset()
        const m = me.current
        m.x = st.man.x
        m.z = st.man.z
        m.yaw = 0
        m.pitch = pitch
        m.vx = 0
        m.vz = 0
        live.man.fade = 0
        live.landing = { x: st.man.x, z: st.man.z }
        glide.phase = 'world'
        onGlideDone?.()
      }
      return
    }

    // 3. walking, in his eyes
    const m = me.current
    // ?dev: a jump from the map (App.jsx), facing the Gate
    if (live.teleport) {
      const j = live.teleport
      live.teleport = null
      m.x = j.x
      m.z = j.z
      m.yaw = j.yaw
      m.pitch = (P.startPitch ?? 0) * DEG
      m.vx = 0
      m.vz = 0
    }
    if (live.mapOpen || live.reading) clearKeys() // the map is open (or a close view): walking slows to a stop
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
    const speed = k.jog ? P.jogSpeed : P.walkSpeed
    // forward is north (−z) at yaw 0; right is east (+x) (geometry.js forwardOf / rightOf)
    const sy = Math.sin(m.yaw)
    const cy = Math.cos(m.yaw)
    const tx = (-sy * fx + cy * sx) * speed
    const tz = (-cy * fx - sy * sx) * speed
    const a = 1 - Math.exp(-P.acceleration * dt)
    m.vx += (tx - m.vx) * a
    m.vz += (tz - m.vz) * a
    // near the wall, the outward part of the step slows to nothing
    let r = Math.hypot(m.x, m.z)
    if (r > 0.001) {
      const nx = m.x / r
      const nz = m.z / r
      const out = m.vx * nx + m.vz * nz
      if (out > 0) {
        const keep = smoothstep(wall, wall - Math.max(0.1, config.world.wallSoftness), r)
        m.vx -= nx * out * (1 - keep)
        m.vz -= nz * out * (1 - keep)
      }
    }
    m.x += m.vx * dt
    m.z += m.vz * dt
    pushOut(m, 0, 0, R + P.gateClearance)
    const bl = live.blockers
    for (let i = 0; i < bl.length; i++) pushOut(m, bl[i].x, bl[i].z, bl[i].r)
    // the invisible wall
    r = Math.hypot(m.x, m.z)
    if (r > wall) {
      m.x *= wall / r
      m.z *= wall / r
    }
    m.pitch = Math.max(-P.maxPitch * DEG, Math.min(P.maxPitch * DEG, m.pitch))

    // the camera: your eyes...
    const gy = groundAt(m.x, m.z)
    cam.position.set(m.x, gy + P.eyeHeight, m.z)
    cam.rotation.set(m.pitch, m.yaw, 0, 'YXZ')
    // ...eased toward a close view's pose while in one
    const rd0 = live.reading
    if (rd0) {
      const rp = m.readPose
      rp.x = rd0.x
      rp.y = rd0.y
      rp.z = rd0.z
      rp.lookX = rd0.lookX
      rp.lookY = rd0.lookY
      rp.lookZ = rd0.lookZ
      m.readSeconds = rd0.seconds || config.switchboard.view.seconds
    }
    m.read = clamp01(m.read + (rd0 ? 1 : -1) * (dt / Math.max(0.05, m.readSeconds)))
    const rd = easeInOut(m.read, 2)
    if (rd > 0) {
      const rp = m.readPose
      v.q0.copy(cam.quaternion)
      v.tmp.set(rp.x, rp.y, rp.z)
      v.at.set(rp.lookX, rp.lookY, rp.lookZ)
      v.q1.setFromRotationMatrix(v.mat.lookAt(v.tmp, v.at, v.up))
      cam.position.lerp(v.tmp, rd)
      cam.quaternion.slerpQuaternions(v.q0, v.q1, rd)
    }
    cam.updateMatrixWorld()
    live.x = m.x
    live.z = m.z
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
  const q = smoothstep(m.start, m.end, p)
  const r = -F + (diag + F) * q
  // a soft edge with a long smooth tail (several stops), so no ring shows
  const stop = (k, a) => `rgba(0,0,0,${a}) ${(r + F * k).toFixed(1)}px`
  const mask = `radial-gradient(circle at ${cx.toFixed(1)}px ${cy.toFixed(1)}px, ${stop(0, 0)}, ${stop(0.25, 0.1)}, ${stop(0.5, 0.42)}, ${stop(0.75, 0.82)}, ${stop(1, 1)})`
  el.style.webkitMaskImage = mask
  el.style.maskImage = mask
  const fade = smoothstep(m.fadeFrom, m.fadeTo, p)
  el.style.opacity = String(1 - fade * fade * (3 - 2 * fade))
}
