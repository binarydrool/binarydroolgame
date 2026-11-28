import { Raycaster, Vector2 } from 'three'
import { live, onReading, setReading } from '../engine/live.js'
import { LONG, NONE, TAP, nearestPick, pressOf } from '../engine/touch.js'

// A PUZZLE MACHINE'S CLOSE VIEW (Act 1's Pulley and turntables; the
// Switchboard has its own): E or a click on the machine glides the camera
// in (Player.jsx eases it) and frees the mouse; the mouse points and a
// click works the part under it; Esc, E or a step glides back out.
// Plain helpers, made once per machine (never per frame).

// Starts the close view: the camera at local (x, height, distance) in front
// of the machine, looking at local (x, lookHeight, 0).
export function enterView(lay, y0, V, owner, hint) {
  const cam = lay.toWorld(V.x, V.distance)
  const at = lay.toWorld(V.x, 0)
  setReading({ x: cam.x, y: y0 + V.height, z: cam.z, lookX: at.x, lookY: y0 + V.lookHeight, lookZ: at.z, free: true, owner, hint, seconds: V.seconds, since: performance.now() })
  if (document.pointerLockElement) document.exitPointerLock?.()
}

// While in `owner`'s close view: the pointer's hover and click over the
// meshes `targets()` gives (each with userData.pick, any value), nearest
// first. hover(pick | null) on moves, use(pick, dir, right) on clicks (not
// the click that brought you in: clickDelay seconds). Run 15: a right
// click or a Shift click is dir −1 (a wheel turns back a face); a right
// click is used only if `backs` (the machine has wheels that turn back),
// and a close view never shows the browser's menu on a right click.
// Returns the cleanup.
// (Run 29) On a touch screen a press is worked at its lift (engine/touch.js pressOf): a tap works the part under it,
// or the nearest within touch.tolerance pixels (nearestPick); a long press (touch.longMs) is the right click (a wheel
// turned back, if `backs`); a drag does nothing. A mouse is exactly as before.
export function bindPicking({ gl, camera, owner, targets, hover, use, clickDelay = 0.35, backs = false }) {
  const el = gl.domElement
  const ray = new Raycaster()
  const ndc = new Vector2()
  const hits = []
  const press = { id: -1, x: 0, y: 0, t: 0, far: 0 }
  const inView = () => live.reading?.owner === owner && !document.pointerLockElement
  const pick = (e) => pickXY(e.clientX, e.clientY)
  const pickXY = (x, y) => {
    const r = el.getBoundingClientRect()
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(ndc, camera)
    let best = null
    let bd = Infinity
    const list = targets()
    for (let k = 0; k < list.length; k++) {
      const m = list[k]
      if (!m) continue
      hits.length = 0
      ray.intersectObject(m, false, hits)
      if (hits.length && hits[0].distance < bd) {
        bd = hits[0].distance
        best = m.userData.pick
      }
    }
    return best
  }
  let last = null
  const onMove = (e) => {
    if (!inView() || e.pointerType === 'touch') return // (a finger never hovers: no part left lit after a tap)
    const b = pick(e)
    if (b !== last) {
      last = b
      hover(b)
    }
    el.style.cursor = b == null ? '' : 'pointer'
  }
  const onDown = (e) => {
    if (e.pointerType === 'touch') {
      // (Run 29) a finger: worked at its lift
      if (!inView() || performance.now() - live.reading.since < clickDelay * 1000) return
      press.id = e.pointerId
      press.x = e.clientX
      press.y = e.clientY
      press.t = performance.now()
      press.far = 0
      return
    }
    const right = e.button === 2
    if ((e.button !== 0 && !right) || !inView()) return
    if (right && !backs) return
    if (performance.now() - live.reading.since < clickDelay * 1000) return // the click that brought you here
    const b = pick(e)
    if (b != null) use(b, right || e.shiftKey ? -1 : 1, right)
  }
  const onTouchMove = (e) => {
    if (e.pointerId === press.id) press.far = Math.max(press.far, Math.hypot(e.clientX - press.x, e.clientY - press.y))
  }
  const onUp = (e) => {
    if (e.pointerId !== press.id) return
    press.id = -1
    if (!inView()) return
    const kind = pressOf(performance.now() - press.t, press.far)
    if (kind === NONE || (kind === LONG && !backs)) return
    const b = nearestPick(pickXY, press.x, press.y)
    if (b == null) return
    if (kind === TAP) use(b, 1, false)
    else use(b, -1, true)
  }
  const onCancel = (e) => {
    if (e.pointerId === press.id) press.id = -1
  }
  const onMenu = (e) => {
    if (live.reading?.free) e.preventDefault() // (no menu in a close view: a right click turns a wheel back; a long press on a phone neither)
  }
  el.addEventListener('pointermove', onMove)
  el.addEventListener('pointermove', onTouchMove)
  el.addEventListener('pointerdown', onDown)
  el.addEventListener('pointerup', onUp)
  el.addEventListener('pointercancel', onCancel)
  el.addEventListener('contextmenu', onMenu)
  const off = onReading((r) => {
    if (r?.owner === owner) return
    last = null
    hover(null)
    el.style.cursor = ''
  })
  return () => {
    off()
    el.removeEventListener('pointermove', onMove)
    el.removeEventListener('pointermove', onTouchMove)
    el.removeEventListener('pointerdown', onDown)
    el.removeEventListener('pointerup', onUp)
    el.removeEventListener('pointercancel', onCancel)
    el.removeEventListener('contextmenu', onMenu)
    el.style.cursor = ''
    if (live.reading?.owner === owner) setReading(null)
  }
}
