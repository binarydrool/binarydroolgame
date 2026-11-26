import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Matrix4, Quaternion, Vector2, Vector3 } from 'three'
import config from '../game.config.js'
import { easeInOut, glide, paintBox, paintToScreen, solveStart } from '../opening/align.js'
import { DISC, forwardOf, rightOf } from '../sectors/geometry.js'
import { live, setReading } from '../engine/live.js'
import { usables } from './usables.js'
import { groundAt } from './ground.js'

// YOU: the man (ManModel.jsx draws him) and the camera. Three jobs:
//  1. Before the glide: the camera waits at the painting's own pose (lined
//     up with it, opening/align.js) and the 3D man stands exactly where the
//     painted man stands, so the world is ready and compiled underneath.
//  2. The glide (config.opening): the camera rises to just behind his
//     shoulder (third person), the field of view and the painting's horizon
//     easing to normal, while it zooms and melts the painted frame
//     (glide.frameEl) so the two stay lined up on the 3D gate.
//  3. Walking (config.player): click to lock the mouse; the mouse orbits
//     the camera around him; W A S D or the arrows walk him (relative to
//     the camera), Shift jogs. He turns smoothly to face where he goes.
//     The camera follows behind and above his shoulder, pulls in when the
//     Gate column, the Switchboard or the sand is in the way, and eases in
//     closer near things you can use. V switches to first person (his eyes)
//     and back. A close view (live.reading: reading a sign, or the
//     Switchboard's close view): the camera eases in to its pose, and back
//     out on E, a click (a sign), Esc or a step. In the Switchboard's view
//     the mouse is free (free: true), so a click flips a lever instead; E or
//     a step back out locks the mouse again. The gate column, posts and an invisible wall at the disc's
//     edge stop him. While the full map is open (live.mapOpen) he slows to a stop.
// Where he is and which way the camera faces go to `live` (maps, holograms,
// using things); live.man tells ManModel.jsx how to draw him.

const DEG = Math.PI / 180
const clamp01 = (v) => Math.max(0, Math.min(1, v))
const smoothstep = (a, b, v) => {
  const t = clamp01((v - a) / (b - a || 1e-6))
  return t * t * (3 - 2 * t)
}
const lerp = (a, b, t) => a + (b - a) * t
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a))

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

// The camera's look direction for a yaw and pitch (pitch + = up).
function lookDir(yaw, pitch, out) {
  const f = forwardOf(yaw)
  return out.set(f.x * Math.cos(pitch), Math.sin(pitch), f.z * Math.cos(pitch))
}

// Third person: the point it circles (above his right shoulder) and the
// camera `dist` meters back from it along the look direction.
function thirdPerson(x, z, yaw, pitch, dist, shoulder, pivot, cam, dir) {
  const C = config.player.camera
  const r = rightOf(yaw)
  pivot.set(x + r.x * shoulder, groundAt(x, z) + C.pivotHeight, z + r.z * shoulder)
  lookDir(yaw, pitch, dir)
  return cam.copy(pivot).addScaledVector(dir, -dist)
}

// How far back from the pivot the camera may go before it would enter the
// Gate column, a post (live.blockers) or the sand (meters, at most `want`).
function clearDistance(pivot, dir, want) {
  const C = config.player.camera
  let best = want
  const ox = pivot.x
  const oz = pivot.z
  const dx = -dir.x
  const dz = -dir.z
  // a ray (in x/z) from the pivot backward against an upright cylinder
  const cyl = (cx, cz, r, top) => {
    const px = ox - cx
    const pz = oz - cz
    const a = dx * dx + dz * dz
    if (a < 1e-9) return
    const b = 2 * (px * dx + pz * dz)
    const c = px * px + pz * pz - r * r
    const disc = b * b - 4 * a * c
    if (disc < 0) return
    const t = (-b - Math.sqrt(disc)) / (2 * a)
    if (c < 0) return // the pivot is already within the margin (he stands right by it): the camera ray starts outside the real thing
    if (t < 0 || t > best) return
    if (top !== undefined && pivot.y - dir.y * t > top) return // passes over it
    best = t
  }
  cyl(0, 0, config.world.gate.radius + C.clearance)
  for (const b of live.blockers) cyl(b.x, b.z, b.r + C.clearance, b.h + C.clearance)
  // the sand: walk out along the ray until it would dip below the sand
  const steps = 12
  for (let i = 1; i <= steps; i++) {
    const t = (best * i) / steps
    const x = ox + dx * t
    const z = oz + dz * t
    if (pivot.y - dir.y * t < groundAt(x, z) + C.clearance) {
      best = (best * (i - 1)) / steps
      break
    }
  }
  return Math.max(C.minDistance, best - 0.05)
}

export default function Player({ onGlideDone, onLock }) {
  const gl = useThree((s) => s.gl)
  const size = useThree((s) => s.size)
  const P = config.player
  const C = P.camera
  const keys = useRef({})
  const me = useRef({
    pos: new Vector2(0, P.startDistance), // the man's spot (x, z)
    vel: new Vector2(),
    yaw: 0, // the camera's (and so walking's) heading
    pitch: C.startPitch * DEG,
    manYaw: 0, // which way he faces
    first: 0, // 0 = third person, 1 = first person (eased)
    wantFirst: false,
    close: 0, // 0..1: eased in close for aiming at something near
    dist: C.distance, // the camera's real distance (pulled in when blocked)
    pivot: new Vector3(),
    smoothPivot: null,
    read: 0, // 0..1: eased in to read a sign
    readPose: { x: 0, y: 0, z: 0, lookX: 0, lookY: 0, lookZ: -1 },
  })
  const v = useMemo(
    () => ({ pivot: new Vector3(), cam: new Vector3(), dir: new Vector3(), eye: new Vector3(), end: new Vector3(), tmp: new Vector3(), q0: new Quaternion(), q1: new Quaternion(), mat: new Matrix4(), up: new Vector3(0, 1, 0), at: new Vector3() }),
    [],
  )

  // keys (only once you are in the world)
  useEffect(() => {
    const down = (e) => {
      if (glide.phase !== 'world' || live.mapOpen || e.metaKey || e.ctrlKey || e.altKey) return
      if (!e.repeat && e.key.toLowerCase() === (C.firstPersonKey || 'v')) {
        me.current.wantFirst = !me.current.wantFirst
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
    const clear = () => (keys.current = {})
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
    }
  }, [C])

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
        keys.current = {}
        if (!live.reading?.free) setReading(null) // Esc while reading eases back out (a free close view freed the mouse itself)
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
    const man = live.man

    // 1. waiting under the painting, lined up with it; he stands where he's painted
    if (glide.phase === 'frame') {
      const st = solveStart(W, H)
      glide.pre = st
      cam.position.set(...st.position)
      cam.rotation.set(0, 0, 0, 'YXZ')
      cam.fov = st.fov
      cam.setViewOffset(W, H, st.offset[0], st.offset[1], W, H)
      cam.updateMatrixWorld()
      Object.assign(man, { x: st.man.x, z: st.man.z, y: groundAt(st.man.x, st.man.z), yaw: 0, speed: 0, fade: 1 })
      return
    }

    // 2. the glide, from the painting's pose to just behind his shoulder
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
      const pitch = C.startPitch * DEG
      thirdPerson(st.man.x, st.man.z, 0, pitch, C.distance, C.shoulder, v.pivot, v.end, v.dir)
      cam.position.set(lerp(st.position[0], v.end.x, e), lerp(st.position[1], v.end.y, e), lerp(st.position[2], v.end.z, e))
      cam.rotation.set(lerp(0, pitch, e), 0, 0, 'YXZ')
      cam.fov = lerp(st.fov, o.endFov, e)
      cam.setViewOffset(W, H, st.offset[0] * (1 - e), st.offset[1] * (1 - e), W, H)
      cam.updateMatrixWorld()
      Object.assign(man, { x: st.man.x, z: st.man.z, y: groundAt(st.man.x, st.man.z), yaw: 0, speed: 0, fade: 1 })
      movePainting(cam, st, p, W, H, v.tmp)
      if (p >= 1) {
        cam.clearViewOffset()
        const m = me.current
        m.pos.set(st.man.x, st.man.z)
        m.yaw = 0
        m.manYaw = 0
        m.pitch = pitch
        m.vel.set(0, 0)
        m.dist = C.distance
        m.smoothPivot = null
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
      m.pos.set(j.x, j.z)
      m.yaw = j.yaw
      m.manYaw = j.yaw
      m.pitch = C.startPitch * DEG
      m.vel.set(0, 0)
      m.smoothPivot = null
    }
    if (live.mapOpen || live.reading) keys.current = {} // the map is open (or reading a sign): walking slows to a stop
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
    // forward is north (−z) at yaw 0; right is east (+x) — geometry.js
    const fw = forwardOf(m.yaw)
    const rt = rightOf(m.yaw)
    const tx = (fw.x * fx + rt.x * sx) * speed
    const tz = (fw.z * fx + rt.z * sx) * speed
    const a = 1 - Math.exp(-P.acceleration * dt)
    m.vel.x += (tx - m.vel.x) * a
    m.vel.y += (tz - m.vel.y) * a
    // near the wall, the outward part of his step slows to nothing
    let r = Math.hypot(m.pos.x, m.pos.y)
    if (r > 0.001) {
      const nx = m.pos.x / r
      const nz = m.pos.y / r
      const out = m.vel.x * nx + m.vel.y * nz
      if (out > 0) {
        const keep = smoothstep(wall, wall - Math.max(0.1, config.world.wallSoftness), r)
        m.vel.x -= nx * out * (1 - keep)
        m.vel.y -= nz * out * (1 - keep)
      }
    }
    m.pos.x += m.vel.x * dt
    m.pos.y += m.vel.y * dt
    // round things he can't walk into: the gate column and the posts (slide around them)
    const pushOut = (cx, cz, min) => {
      const ddx = m.pos.x - cx
      const ddz = m.pos.y - cz
      const d = Math.hypot(ddx, ddz)
      if (d >= min) return
      const nx = d > 1e-4 ? ddx / d : 0
      const nz = d > 1e-4 ? ddz / d : 1
      m.pos.x = cx + nx * min
      m.pos.y = cz + nz * min
      const inward = m.vel.x * nx + m.vel.y * nz
      if (inward < 0) {
        m.vel.x -= nx * inward
        m.vel.y -= nz * inward
      }
    }
    pushOut(0, 0, R + P.gateClearance)
    for (const b of live.blockers) pushOut(b.x, b.z, b.r)
    // the invisible wall
    r = Math.hypot(m.pos.x, m.pos.y)
    if (r > wall) {
      m.pos.x *= wall / r
      m.pos.y *= wall / r
    }

    // first or third person (eased), and the pitch limits that go with it
    m.first = clamp01(m.first + (m.wantFirst ? 1 : -1) * (dt / Math.max(0.05, C.switchSeconds)))
    const fp = easeInOut(m.first, 2)
    const lo = lerp(C.minPitch, -P.maxPitch, fp) * DEG
    const hi = lerp(C.maxPitch, P.maxPitch, fp) * DEG
    m.pitch = Math.max(lo, Math.min(hi, m.pitch))

    // he turns to face where he walks (in first person: where you look)
    const sp = Math.hypot(m.vel.x, m.vel.y)
    if (fp > 0.5) m.manYaw = m.yaw
    else if (sp > 0.3) {
      const want = Math.atan2(-m.vel.x, -m.vel.y)
      m.manYaw = wrapAngle(m.manYaw + wrapAngle(want - m.manYaw) * (1 - Math.exp(-P.turnSpeed * dt)))
    }
    const gy = groundAt(m.pos.x, m.pos.y)
    // reading a sign: eased in (and he fades a little, so he's never in the way)
    if (live.reading) {
      Object.assign(m.readPose, live.reading)
      m.readSeconds = live.reading.seconds || config.switchboard.sign.readSeconds
    }
    m.read = clamp01(m.read + (live.reading ? 1 : -1) * (dt / Math.max(0.05, m.readSeconds || config.switchboard.sign.readSeconds)))
    const rd = easeInOut(m.read, 2)
    man.x = m.pos.x
    man.z = m.pos.y
    man.y = gy
    man.yaw = m.manYaw
    man.speed = sp
    man.fade = Math.min(1 - smoothstep(0.35, 0.85, fp), 1 - smoothstep(0.3, 0.8, rd))

    // near something you can use: ease in closer for easy aiming
    let near = false
    for (const u of usables) {
      if (!u.object || !u.enabled()) continue
      u.object.getWorldPosition(v.tmp)
      if (Math.hypot(v.tmp.x - m.pos.x, v.tmp.z - m.pos.y) < C.closeRange) {
        near = true
        break
      }
    }
    m.close = clamp01(m.close + (near ? 1 : -1) * dt * C.closeSpeed * 0.5)
    const ck = easeInOut(m.close, 2)
    const want = lerp(C.distance, C.closeDistance, ck)
    const shoulder = lerp(C.shoulder, C.closeShoulder, ck)

    // the camera: third person, pulled in when something's in the way...
    thirdPerson(m.pos.x, m.pos.y, m.yaw, m.pitch, want, shoulder, v.pivot, v.cam, v.dir)
    if (!m.smoothPivot) m.smoothPivot = v.pivot.clone()
    m.smoothPivot.lerp(v.pivot, 1 - Math.exp(-C.follow * dt))
    const clear = clearDistance(m.smoothPivot, v.dir, want)
    m.dist = clear < m.dist ? clear : m.dist + (clear - m.dist) * (1 - Math.exp(-C.releaseSpeed * dt))
    v.cam.copy(m.smoothPivot).addScaledVector(v.dir, -m.dist)
    // ...blended toward his eyes in first person
    v.eye.set(m.pos.x, gy + P.eyeHeight, m.pos.y)
    cam.position.lerpVectors(v.cam, v.eye, fp)
    cam.rotation.set(m.pitch, m.yaw, 0, 'YXZ')
    // ...and toward the sign while reading it
    if (rd > 0) {
      const r = m.readPose
      v.q0.copy(cam.quaternion)
      v.tmp.set(r.x, r.y, r.z)
      v.at.set(r.lookX, r.lookY, r.lookZ)
      v.q1.setFromRotationMatrix(v.mat.lookAt(v.tmp, v.at, v.up))
      cam.position.lerp(v.tmp, rd)
      cam.quaternion.slerpQuaternions(v.q0, v.q1, rd)
    }
    cam.updateMatrixWorld()
    live.x = m.pos.x
    live.z = m.pos.y
    live.yaw = m.yaw
    live.camToMan = Math.hypot(cam.position.x - m.pos.x, cam.position.z - m.pos.y) + Math.abs(cam.position.y - gy - 1.2)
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
