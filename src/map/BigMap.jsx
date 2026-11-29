import { useEffect, useMemo, useRef } from 'react'
import config from '../game.config.js'
import { onFrame } from '../engine/loop.js'
import { note } from '../engine/busy.js'
import { createMapState, drawMap, panBy, setFences, setMouse, setSectors, setSize, tickMap, toScreen, toWorld, zoomAt } from './bigMap.js'
import { live } from '../engine/live.js'
import { mapArrowDegrees } from '../sectors/geometry.js'
import { YouMark } from './Maps.jsx'
import { getProgress } from '../progress/store.js'
import { createPinch, pinchDown, pinchMove, pinchUp } from '../engine/touch.js'
import './mapLayers.js' // (Run 18) the hills and the elements layers

// THE BIG MAP's canvas (Run 17; its math and drawing: bigMap.js). ONE
// canvas, drawn on the frame loop's beat only when something changed.
//  • the mouse wheel zooms (1 to map.big.zoomMax) round the point under it
//  • a drag pans; past map.big.dragPixels it is a pan, never a click
//  • a click (no drag) calls onPick({ x, z } world meters, shiftKey); with
//    no onPick it does nothing (a player without Fly)
//  • dev: a thin crosshair follows the mouse with the world x and z under it
//  • (Run 29) a touch screen: one finger pans, two pinch to zoom round their
//    middle (engine/touch.js createPinch), a tap picks (with Fly: a flight)
export default function BigMap({ sectors, dev = false, onPick = null }) {
  const wrap = useRef(null)
  const canvas = useRef(null)
  const you = useRef(null)
  const st = useMemo(() => createMapState(), [])
  st.dev = dev
  const pick = useRef(onPick)
  pick.current = onPick
  useEffect(() => {
    setSectors(st, sectors)
    setFences(st, getProgress()) // (Run 20: the sectors change with the progress: so do the fences)
  }, [st, sectors])

  // its size: the box it sits in (CSS pixels), drawn at the screen's own pixels (at most 2 a CSS pixel)
  useEffect(() => {
    const c = canvas.current
    const fit = () => {
      const r = wrap.current.getBoundingClientRect()
      const size = Math.max(1, Math.round(Math.min(r.width, r.height)))
      st.dpr = Math.min(2, window.devicePixelRatio || 1)
      setSize(st.view, size)
      c.width = Math.round(size * st.dpr)
      c.height = Math.round(size * st.dpr)
      c.style.width = `${size}px`
      c.style.height = `${size}px`
      // (Run 25) your mark's layer: exactly over the canvas
      const y = you.current?.ownerSVGElement
      if (y) {
        y.style.left = `${c.offsetLeft}px`
        y.style.top = `${c.offsetTop}px`
        y.style.width = `${size}px`
        y.style.height = `${size}px`
      }
      st.dirty = true
    }
    fit()
    document.fonts?.ready.then(() => (st.dirty = true)) // (the names again once the page's fonts have loaded)
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [st])

  // drawn on the loop's beat, only when it changed (tickMap)
  // (Run 25) you: an SVG mark over the canvas (on top of everything), moved on the beat (its pulse is CSS: no redraw)
  useEffect(() => {
    const ctx = canvas.current.getContext('2d')
    const p = { x: 0.5, y: 0.5, lx: NaN, ly: NaN, la: NaN }
    return onFrame((now) => {
      st.now = now
      if (you.current) {
        toScreen(st.view, live.x, live.z, p)
        const a = mapArrowDegrees(live.yaw)
        // (Run 29 scan) its transform string only when it moved or turned (the map open, you stand still: no garbage)
        if (Math.abs(p.x - p.lx) > 0.05 || Math.abs(p.y - p.ly) > 0.05 || Math.abs(a - p.la) > 0.05) {
          p.lx = p.x
          p.ly = p.y
          p.la = a
          you.current.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${a.toFixed(1)})`)
        }
      }
      if (!tickMap(st)) return
      const t0 = performance.now()
      drawMap(ctx, st)
      note('map: redraw', performance.now() - t0)
    })
  }, [st])

  // the mouse: wheel zooms, a drag pans, a click picks
  useEffect(() => {
    const c = canvas.current
    const M = config.map.big
    const d = { on: false, moved: false, x0: 0, y0: 0, lx: 0, ly: 0, mx: 0, my: 0, z0: 1, pinched: false }
    const pinch = createPinch() // (Run 29) two fingers: a pinch zooms round their middle
    const at = (e) => {
      const r = c.getBoundingClientRect()
      d.mx = e.clientX - r.left
      d.my = e.clientY - r.top
    }
    const down = (e) => {
      if (e.button !== 0) return
      at(e)
      const fingers = e.pointerType === 'touch' ? pinchDown(pinch, e.pointerId, d.mx, d.my) : 1
      if (fingers < 0) return // (a third finger)
      if (fingers === 2) {
        d.z0 = st.view.zoom
        d.pinched = true // (no pan, no pick until every finger is up)
        c.setPointerCapture?.(e.pointerId)
        return
      }
      d.on = true
      d.moved = false
      d.pinched = false
      d.x0 = d.lx = d.mx
      d.y0 = d.ly = d.my
      c.setPointerCapture?.(e.pointerId)
    }
    const move = (e) => {
      at(e)
      if (e.pointerType === 'touch' && pinchMove(pinch, e.pointerId, d.mx, d.my) === 2) {
        zoomAt(st.view, pinch.mx, pinch.my, d.z0 * pinch.scale)
        return
      }
      if (d.pinched) return
      if (d.on) {
        if (!d.moved && Math.hypot(d.mx - d.x0, d.my - d.y0) > M.dragPixels) {
          d.moved = true
          c.classList.add('is-dragging')
        }
        if (d.moved) panBy(st.view, d.mx - d.lx, d.my - d.ly)
        d.lx = d.mx
        d.ly = d.my
      }
      setMouse(st, true, d.mx, d.my)
    }
    const up = (e) => {
      if (e.pointerType === 'touch' && pinchUp(pinch, e.pointerId) === 0 && d.pinched) {
        d.pinched = false
        d.on = false
        c.releasePointerCapture?.(e.pointerId)
        return
      }
      if (!d.on || d.pinched) return
      at(e)
      d.on = false
      c.releasePointerCapture?.(e.pointerId)
      c.classList.remove('is-dragging')
      if (d.moved || !pick.current) return
      const w = toWorld(st.view, d.mx, d.my, { x: 0, z: 0 })
      pick.current(w, e.shiftKey)
    }
    const cancel = (e) => {
      if (e?.pointerType === 'touch' && pinchUp(pinch, e.pointerId) > 0) return // (Run 33: another finger still down goes on)
      d.on = false
      d.pinched = false
      c.classList.remove('is-dragging')
    }
    const leave = () => {
      if (!d.on) setMouse(st, false)
    }
    const wheel = (e) => {
      e.preventDefault()
      at(e)
      const px = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * st.view.size : e.deltaY
      zoomAt(st.view, d.mx, d.my, st.view.zoom * Math.exp(-px * M.wheelZoom))
      setMouse(st, true, d.mx, d.my)
    }
    c.addEventListener('pointerdown', down)
    c.addEventListener('pointermove', move)
    c.addEventListener('pointerup', up)
    c.addEventListener('pointercancel', cancel)
    c.addEventListener('pointerleave', leave)
    c.addEventListener('wheel', wheel, { passive: false })
    return () => {
      c.removeEventListener('pointerdown', down)
      c.removeEventListener('pointermove', move)
      c.removeEventListener('pointerup', up)
      c.removeEventListener('pointercancel', cancel)
      c.removeEventListener('pointerleave', leave)
      c.removeEventListener('wheel', wheel)
    }
  }, [st])

  return (
    <div ref={wrap} className="big-map-wrap">
      <canvas ref={canvas} className={`big-map ${dev ? 'is-dev' : ''} ${onPick ? 'can-pick' : ''}`} aria-hidden="true" />
      <svg className="big-map-you" aria-hidden="true">
        <g ref={you} className="you">
          <YouMark k={config.map.you.bigScale} />
        </g>
      </svg>
    </div>
  )
}
