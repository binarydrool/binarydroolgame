import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Euler, Matrix4, Quaternion, Vector3 } from 'three'
import config from '../game.config.js'
import { live, setReading, setShotOn } from '../engine/live.js'
import { finalShot, shotOn, skipShot, stepShot } from '../levels/finale.js'
import { sandInto } from './drifts.js'
import { createWalker, stepFlight, stepWalker } from '../engine/fly.js'
import { START } from '../sectors/start.js'
import { backOutSpot } from '../engine/backOut.js'
import { TAP, TOUCH, TWO_TAP, stepTouch, touch, touchCancel, touchClear, touchEnd, touchMove, touchStart } from '../engine/touch.js'

// YOU, in first person: the camera is your eyes (player.eyeHeight up).
// You start (Run 22) near the disc's far south wall (sectors/start.js
// START), facing north toward the Gate; the page is black while the world
// builds under it, then the black fades and you are already here
// (App.jsx). Click to lock the mouse; the mouse looks around; W A S D or
// the arrows walk (relative to where you look), Shift jogs. A close view
// (live.reading: a puzzle machine's close view): the camera eases in to its
// pose, and back out on E, Esc or a step (Run 28: straight back out along the
// view's line to a free spot a little in front of the machine, facing it:
// engine/backOut.js; the glide in is as before); in it the mouse is free (free:
// true), so a click works the machine instead; E or a step back out locks
// the mouse again. The gate column, the machines' posts (live.blockers)
// and an invisible wall at the disc's edge stop you. While the full map is
// open (live.mapOpen) you slow to a stop.
// Where you are and which way you face go to `live` (maps, holograms,
// using things). Nothing is made per frame (every vector is kept).
// (Run 29) ON A TOUCH SCREEN (engine/touch.js TOUCH; a desktop is unchanged): no
// mouse lock; the left thumb's move ring walks you (its way and speed into the
// walker), a drag anywhere else looks (smoothed), a tap uses what is under it
// (Interact.jsx live.tapUse) or, in a close view that is not free, backs out; a
// two finger tap opens the map; the rise button (TouchControls.jsx) is Space; a
// close view narrower than touch.fitAspect pulls back so its machine still fits.

const DEG = Math.PI / 180
const clamp01 = (v) => Math.max(0, Math.min(1, v))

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
  Space: 'fly', // (Run 16) with the Fly power up: jump; held, hover and glide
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
  const keys = useRef({ f: false, b: false, l: false, r: false, jog: false, fly: false, tf: 0, ts: 0, tk: 0 }) // (Run 29: tf, ts, tk the touch ring's way and speed; 0 on a desktop)
  const walker = useMemo(() => createWalker(START.x, START.z), []) // (Run 16: walking, running and flying: engine/fly.js)
  const me = useRef({
    x: START.x, // where you stand (meters)
    z: START.z,
    yaw: START.yaw, // which way you look (0 = north, + = turned left)
    pitch: (P.startPitch ?? 0) * DEG,
    read: 0, // 0..1: eased into a close view
    readSeconds: config.switchboard.view.seconds,
    readPose: { x: 0, y: 0, z: 0, lookX: 0, lookY: 0, lookZ: -1 },
    was: 0, // (Run 28) 1 while a close view is open (its end: you back straight out of it)
    tj: 0, // (Run 29) 1 while the touch ring sets the jog...
    tr: 0, // ...and while the rise button sets Space
    foot: { x: 0.5, z: 0.5, y: 0.5 }, // (Run 18) the sand under you (drifts.js sandInto writes y)
  })
  const v = useMemo(() => ({ eye: new Vector3(), tmp: new Vector3(), at: new Vector3(), q0: new Quaternion(), q1: new Quaternion(), mat: new Matrix4(), up: new Vector3(0, 1, 0), down: new Quaternion().setFromEuler(new Euler(-Math.PI / 2, 0, 0, 'YXZ')) }), [])
  useEffect(() => {
    live.landing = { x: START.x, z: START.z }
    // (Run 23) the walkthrough steps you onto a plate (the Run Stone's cheat): out of any close view first
    live.standOn = (x, z) => {
      if (live.reading) setReading(null)
      live.teleport = { x, z, yaw: me.current.yaw, pitch: (me.current.pitch * 180) / Math.PI }
    }
    return () => {
      live.standOn = null
    }
  }, [])
  const clearKeys = () => {
    const k = keys.current
    k.f = k.b = k.l = k.r = k.jog = k.fly = false
    k.tf = k.ts = k.tk = 0
  }

  // keys (only once you are in the world)
  useEffect(() => {
    const down = (e) => {
      if (!live.started || live.mapOpen || live.codexOpen || e.metaKey || e.ctrlKey || e.altKey) return
      if (shotOn(finalShot)) {
        // (Run 15) the final shot: walking or Esc skips it back down
        if (e.key === 'Escape' || (WALK_KEYS[e.code] && WALK_KEYS[e.code] !== 'jog' && WALK_KEYS[e.code] !== 'fly')) skipShot(finalShot)
        return
      }
      if (e.key === 'Escape' && live.reading) {
        setReading(null) // Esc eases back out (the mouse stays free)
        return
      }
      const k = WALK_KEYS[e.code]
      if (!k) return
      if (k === 'fly') {
        e.preventDefault() // (Space never scrolls the page)
        if (!live.power.fly || live.reading || live.flight || e.repeat) return
        walker.jump = 1
        keys.current.fly = true
        return
      }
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
  }, [walker])

  // mouse look: click locks the mouse, Esc frees it (the browser does that)
  useEffect(() => {
    const canvas = gl.domElement
    const locked = () => document.pointerLockElement === canvas
    const onClick = () => {
      if (TOUCH || !live.started || locked() || live.mapOpen || live.reading?.free) return // (Run 29: never a mouse lock on touch)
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
    live.lockMouse = TOUCH ? null : onClick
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

  // (Run 29) THE TOUCH SCREEN: fingers on the world (only touch pointers: a mouse or a pen is the desktop's)
  useEffect(() => {
    if (!TOUCH) return
    const canvas = gl.domElement
    const isTouch = (e) => e.pointerType === 'touch'
    const canMove = () => live.started && !live.reading && !live.mapOpen && !live.codexOpen && !live.flight && !live.shot
    const down = (e) => {
      if (!isTouch(e) || !live.started) return
      touch.w = window.innerWidth
      touch.h = window.innerHeight
      touchStart(touch, e.pointerId, e.clientX, e.clientY, performance.now(), canMove())
      touch.view?.()
    }
    const move = (e) => {
      if (!isTouch(e)) return
      touchMove(touch, e.pointerId, e.clientX, e.clientY)
      touch.view?.()
    }
    const up = (e) => {
      if (!isTouch(e)) return
      const ev = touchEnd(touch, e.pointerId, e.clientX, e.clientY, performance.now())
      touch.view?.()
      if (!live.started || live.mapOpen || live.codexOpen) return
      if (shotOn(finalShot)) {
        if (ev === TAP) skipShot(finalShot) // (a tap skips the final shot back down, as walking does)
        return
      }
      if (ev === TWO_TAP && !live.reading) live.openMap?.()
      else if (ev === TAP) {
        if (live.reading && !live.reading.free) setReading(null) // (a close view with nothing to work: a tap backs out)
        else if (!live.reading) live.tapUse?.(touch.ex, touch.ey)
      } // (a long press in the world does nothing; in a close view it turns a wheel back: closeView.js)
    }
    const cancel = (e) => {
      if (!isTouch(e)) return
      touchCancel(touch, e.pointerId) // (never a tap)
      touch.view?.()
    }
    const gone = () => {
      touchClear(touch)
      touch.view?.()
    }
    const hide = () => {
      if (document.hidden) gone() // (the page hidden mid touch: no finger left walking you on return)
    }
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', up)
    canvas.addEventListener('pointercancel', cancel)
    window.addEventListener('blur', gone)
    document.addEventListener('visibilitychange', hide)
    return () => {
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', cancel)
      window.removeEventListener('blur', gone)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [gl])

  useFrame((state, dt) => {
    const cam = state.camera
    // walking, in your eyes
    const m = me.current
    // the dev tools: a jump from the map (App.jsx), facing north; (Run 17) the "next step" button's, facing its machine (its own pitch, degrees)
    let jumped = 0
    if (live.teleport) {
      jumped = 1
      const j = live.teleport
      live.teleport = null
      m.x = j.x
      m.z = j.z
      m.yaw = j.yaw
      m.pitch = (j.pitch ?? P.startPitch ?? 0) * DEG
      walker.x = j.x
      walker.z = j.z
      walker.vx = 0
      walker.vz = 0
      walker.alt = 0
      walker.vy = 0
      live.flight = null
    }
    // (Run 28) A CLOSE VIEW JUST ENDED (Esc, E or a step): you stand straight back out along its line, a little in front
    // of the machine, facing it (engine/backOut.js; its camera then eases back along that line to your eyes). Not when a
    // jump or a flight took you somewhere this frame (the dev tools' next step, play the whole game).
    if (m.was === 1 && !live.reading && jumped === 0 && !live.flight) {
      const s = backOutSpot(m.readPose, live.blockers)
      m.x = s.x
      m.z = s.z
      m.yaw = s.yaw
      m.pitch = s.pitch
      walker.x = s.x
      walker.z = s.z
      walker.vx = 0
      walker.vz = 0
      walker.alt = 0
      walker.vy = 0
    }
    m.was = live.reading ? 1 : 0
    const flying = shotOn(finalShot) // (Run 15: the final shot flies the camera)
    // (Run 29) a touch screen: the look drags (smoothed), the move ring, the rise button (before the stop below)
    if (TOUCH) {
      stepTouch(touch, dt)
      const k = keys.current
      if (!live.reading && !flying && !live.mapOpen && !live.codexOpen) {
        m.yaw -= touch.dYaw
        m.pitch -= touch.dPitch
      }
      k.tf = touch.mf
      k.ts = touch.ms
      k.tk = touch.mk
      // (the ring's jog and the rise button only while they are in use, and once as they let go: a keyboard's
      // Shift and Space, on a tablet with one, keep working)
      if (touch.ring >= 0 || m.tj === 1) {
        k.jog = touch.jog === 1
        m.tj = touch.ring >= 0 ? 1 : 0
      }
      if (touch.rise === 1 || m.tr === 1) {
        k.fly = touch.rise === 1
        m.tr = touch.rise === 1 ? 1 : 0
      }
      if (touch.jump === 1) {
        touch.jump = 0
        if (live.power.fly && !live.reading && !live.flight) walker.jump = 1
      }
    }
    if (live.mapOpen || live.codexOpen || live.reading || flying || live.flight) clearKeys() // the map or the Codex is open (or a close view, the final shot, a map flight): walking slows to a stop
    // (Run 16) walking, running and flying (engine/fly.js); a map flight flies you
    const w = walker
    // (Run 23) the walkthrough's camera: a turn (the Run Stone's cheat), the light it follows
    if (live.turnBy !== 0) {
      m.yaw += live.turnBy
      live.turnBy = 0
    }
    const LA = live.lookAt
    if (LA.on === 1) {
      const ex = LA.x - m.x
      const ez = LA.z - m.z
      const want = Math.atan2(-ex, -ez)
      let a = want - m.yaw
      a -= Math.round(a / (Math.PI * 2)) * Math.PI * 2
      const k = 1 - Math.exp(-3 * dt)
      m.yaw += a * k
      const pw = Math.atan2(LA.y - P.eyeHeight, Math.hypot(ex, ez) || 1)
      m.pitch += (Math.max(-P.maxPitch * DEG, Math.min(P.maxPitch * DEG, pw)) - m.pitch) * k
    }
    if (live.flight) {
      const fl = live.flight
      fl.dt = dt
      stepFlight(fl)
      w.x = fl.x
      w.z = fl.z
      w.alt = fl.alt
      w.vx = 0
      w.vz = 0
      w.vy = 0
      // (Run 23) the walkthrough's glide turns you to face the machine as you go
      if (fl.turn === 1) {
        const e = fl.t * fl.t * (3 - 2 * fl.t)
        let a = fl.yaw1 - fl.yaw0
        a -= Math.round(a / (Math.PI * 2)) * Math.PI * 2
        m.yaw = fl.yaw0 + a * e
        m.pitch = fl.pitch0 + (fl.pitch1 - fl.pitch0) * e
      }
      if (fl.done) live.flight = null
    } else {
      w.dt = dt
      w.yaw = m.yaw
      w.run = live.power.run ? 1 : 0
      w.fly = live.power.fly ? 1 : 0
      w.hold = keys.current.fly ? 1 : 0
      stepWalker(w, keys.current, live.blockers)
    }
    m.x = w.x
    m.z = w.z
    live.alt = w.alt
    m.pitch = Math.max(-P.maxPitch * DEG, Math.min(P.maxPitch * DEG, m.pitch))

    // the camera: your eyes...
    // (Run 18: the hills and the drifts against the machines; garbage free)
    const foot = m.foot
    foot.x = m.x
    foot.z = m.z
    sandInto(foot)
    cam.position.set(m.x, foot.y + w.alt + P.eyeHeight, m.z)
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
      // (Run 29) a touch screen held upright (narrower than touch.fitAspect): back along the view's line, so the machine still fits across
      if (TOUCH && cam.aspect < config.touch.fitAspect) v.tmp.sub(v.at).multiplyScalar(config.touch.fitAspect / Math.max(0.2, cam.aspect)).add(v.at)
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
