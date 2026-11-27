import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Euler, Matrix4, Quaternion, Vector3 } from 'three'
import config from '../game.config.js'
import { DISC } from '../sectors/geometry.js'
import { live, setReading, setShotOn } from '../engine/live.js'
import { finalShot, shotOn, skipShot, stepShot } from '../levels/finale.js'
import { groundAt } from './ground.js'

// YOU, in first person: the camera is your eyes (player.eyeHeight up).
// You start at the landing spot (player.startDistance south of the Gate's
// middle), facing north at the Gate; the page is black while the world
// builds under it, then the black fades and you are already here
// (App.jsx). Click to lock the mouse; the mouse looks around; W A S D or
// the arrows walk (relative to where you look), Shift jogs. A close view
// (live.reading: a puzzle machine's close view): the camera eases in to its
// pose, and back out on E, Esc or a step; in it the mouse is free (free:
// true), so a click works the machine instead; E or a step back out locks
// the mouse again. The gate column, the machines' posts (live.blockers)
// and an invisible wall at the disc's edge stop you. While the full map is
// open (live.mapOpen) you slow to a stop.
// Where you are and which way you face go to `live` (maps, holograms,
// using things). Nothing is made per frame (every vector is kept).

const DEG = Math.PI / 180
const clamp01 = (v) => Math.max(0, Math.min(1, v))
const smoothstep = (a, b, v) => {
  const t = clamp01((v - a) / (b - a || 1e-6))
  return t * t * (3 - 2 * t)
}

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

// Ease in and out (k = 2: gentle at both ends).
function easeInOut(p, k = 2) {
  const x = Math.min(1, Math.max(0, p))
  const a = Math.pow(x, k)
  const b = Math.pow(1 - x, k)
  return a / Math.max(1e-6, a + b)
}

export default function Player({ onLock }) {
  const gl = useThree((s) => s.gl)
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
  const v = useMemo(() => ({ eye: new Vector3(), tmp: new Vector3(), at: new Vector3(), q0: new Quaternion(), q1: new Quaternion(), mat: new Matrix4(), up: new Vector3(0, 1, 0), down: new Quaternion().setFromEuler(new Euler(-Math.PI / 2, 0, 0, 'YXZ')) }), [])
  useEffect(() => {
    live.landing = { x: 0, z: P.startDistance }
  }, [P])
  const clearKeys = () => {
    const k = keys.current
    k.f = k.b = k.l = k.r = k.jog = false
  }

  // keys (only once you are in the world)
  useEffect(() => {
    const down = (e) => {
      if (!live.started || live.mapOpen || e.metaKey || e.ctrlKey || e.altKey) return
      if (shotOn(finalShot)) {
        // (Run 15) the final shot: walking or Esc skips it back down
        if (e.key === 'Escape' || (WALK_KEYS[e.code] && WALK_KEYS[e.code] !== 'jog')) skipShot(finalShot)
        return
      }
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
      if (!live.started || locked() || live.mapOpen || live.reading?.free) return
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
      if (!locked() || live.reading || live.shot) return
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
    // walking, in your eyes
    const m = me.current
    // ?dev: a jump from the map (App.jsx), facing north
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
    const flying = shotOn(finalShot) // (Run 15: the final shot flies the camera)
    if (live.mapOpen || live.reading || flying) clearKeys() // the map is open (or a close view, or the final shot): walking slows to a stop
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
    if (!flying) m.read = clamp01(m.read + (rd0 ? 1 : -1) * (dt / Math.max(0.05, m.readSeconds))) // (held while the final shot flies: it ends where it began)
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
    // (Run 15) THE FINAL SHOT: from where the camera was it rises to the top of the dome, turning to look straight down, and back
    let fov = P.fov
    if (flying) {
      stepShot(finalShot, dt)
      const s = finalShot
      cam.position.set(s.x, s.y, s.z)
      v.q0.copy(cam.quaternion)
      cam.quaternion.slerpQuaternions(v.q0, v.down, s.look)
      fov = P.fov + (config.shot.fov - P.fov) * s.k
    }
    if (shotOn(finalShot) !== live.shot) setShotOn(shotOn(finalShot))
    cam.updateMatrixWorld()
    live.x = m.x
    live.z = m.z
    live.yaw = m.yaw
    if (cam.fov !== fov) {
      cam.fov = fov
      cam.updateProjectionMatrix()
    }
  })

  return null
}
