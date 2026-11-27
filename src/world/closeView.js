import { Raycaster, Vector2 } from 'three'
import { live, onReading, setReading } from '../engine/live.js'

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
export function bindPicking({ gl, camera, owner, targets, hover, use, clickDelay = 0.35, backs = false }) {
  const el = gl.domElement
  const ray = new Raycaster()
  const ndc = new Vector2()
  const hits = []
  const inView = () => live.reading?.owner === owner && !document.pointerLockElement
  const pick = (e) => {
    const r = el.getBoundingClientRect()
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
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
    if (!inView()) return
    const b = pick(e)
    if (b !== last) {
      last = b
      hover(b)
    }
    el.style.cursor = b == null ? '' : 'pointer'
  }
  const onDown = (e) => {
    const right = e.button === 2
    if ((e.button !== 0 && !right) || !inView()) return
    if (right && !backs) return
    if (performance.now() - live.reading.since < clickDelay * 1000) return // the click that brought you here
    const b = pick(e)
    if (b != null) use(b, right || e.shiftKey ? -1 : 1, right)
  }
  const onMenu = (e) => {
    if (live.reading?.free) e.preventDefault() // (no menu in a close view: a right click turns a wheel back)
  }
  el.addEventListener('pointermove', onMove)
  el.addEventListener('pointerdown', onDown)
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
    el.removeEventListener('pointerdown', onDown)
    el.removeEventListener('contextmenu', onMenu)
    el.style.cursor = ''
    if (live.reading?.owner === owner) setReading(null)
  }
}
