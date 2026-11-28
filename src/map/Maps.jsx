import { useEffect, useMemo, useRef } from 'react'
import config from '../game.config.js'
import { onFrame } from '../engine/loop.js'
import { live } from '../engine/live.js'
import { DISC, MAP_R, mapArrowDegrees, mapPoint, mapScale, wedgePath, worldToMap } from '../sectors/geometry.js'
import BigMap from './BigMap.jsx'
import { inDisc } from './bigMap.js'
import { getProgress } from '../progress/store.js'
import { TOUCH } from '../engine/touch.js'
import { finaleCue, finaleMachine } from '../levels/finale.js'
import { FENCED, fenceAt, fenceOpen, fenceUp } from '../levels/gates/fences.js'

// THE MAPS: a round UN-emblem style map of the disc, north up (north is
// straight ahead of where you land). The 33 sectors, the Gate in the middle,
// ring circles and slice lines, your dot and a facing arrow. Locked sectors
// are dark, new ones pulse gold, solved ones glow gold (1) or blue (0).
//  • LegendMap: small, bottom right, always on in the world (SVG drawn
//    once; only your dot, the arrow and the pulse change, about 15 times a
//    second: map.legendHz, on the frame loop's beat). (Run 17) A click on
//    it opens the full map; it no longer jumps.
//  • FullMap (M, or that click): large and centered. (Run 17) Its disc is
//    THE BIG MAP (BigMap.jsx, bigMap.js: one canvas): sector names (locked
//    ones read "???"), every machine's footprint, the live beams, zoom and
//    pan, and with the dev switch on (Run 27: engine/env.js) a crosshair with
//    the world x and z; beside it the gems, the key and the Codex button.
//    (Run 27) Its title reads "Underboria"; a click anywhere outside the
//    disc's circle and the side panel closes it and locks the mouse to look.
//  • the dev switch: a click on the full map drops you on the exact spot
//    under it (onPick gets the world point; App.jsx pushes it to the
//    nearest free spot only if it must, and faces you north).
//  • (Run 16) with the Fly power up, a click on an unlocked sector of the
//    full map flies you there (in dev: a Shift click).
// All angle math comes from sectors/geometry.js (the same as the world's).

const VIEW = MAP_R + 7 // a little room around the disc for the rim and the N

function stateClass(s) {
  if (s.ring === 0) return 'sec is-gate'
  if (s.state === 'solved') return `sec is-solved bit-${s.bit}`
  return `sec is-${s.state}`
}

// Moves the dot and arrow (and the pulse) on the loop's beat, throttled.
function usePlayerMarker(svgRef, markerRef) {
  useEffect(() => {
    const every = 1000 / Math.max(1, config.map.legendHz)
    const pulseW = (Math.PI * 2) / Math.max(0.1, config.world.sectors.newPulseSeconds)
    let last = -Infinity
    const update = (now) => {
      if (now < 0 || now - last < every - 4) return
      last = now
      const p = worldToMap(live.x, live.z)
      markerRef.current?.setAttribute('transform', `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${mapArrowDegrees(live.yaw).toFixed(1)})`)
      const pulse = 0.5 + 0.5 * Math.sin((now / 1000) * pulseW)
      svgRef.current?.style.setProperty('--pulse', pulse.toFixed(3))
      // (Run 19) the finale's cue, no words: the Gate pulses once the processor is solved (until the cube opens), the jar's mark shows once it lands (until its note is read)
      const cue = finaleCue(getProgress().gate, finaleMachine)
      if (svgRef.current && svgRef.current.dataset.cue !== cue) svgRef.current.dataset.cue = cue
    }
    update(performance.now())
    return onFrame(update)
  }, [svgRef, markerRef])
}

// (Run 20) each fence on the map (Run 22: its wall's line on the seams, every 2 m of it; a short mark out of its gate spot)
function fenceMarks() {
  const M = config.map.fence
  return FENCED.map((key) => {
    const fc = fenceAt(key)
    const pts = fc.line.path.filter((_, i, all) => i % 8 === 0 || i === all.length - 1).map((p) => worldToMap(p.x, p.z))
    const d = `M ${pts.map((q) => `${q.x.toFixed(2)} ${q.y.toFixed(2)}`).join(' L ')}${fc.line.closed ? ' Z' : ''}`
    const a = fc.arch
    const a0 = worldToMap(a.x, a.z)
    const a1 = worldToMap(a.x + a.nx * M.arch * 2, a.z + a.nz * M.arch * 2)
    return { key, d, ax0: a0.x, ay0: a0.y, ax1: a1.x, ay1: a1.y, color: fc.lamp }
  })
}

// (Run 25) YOU ON A MAP (the corner map and the big map alike), drawn on top
// of everything: a bright pulsing gold dot with a dark rim, a ring pulsing
// out from it and your heading arrow. The pulse and the ring are CSS
// animations (no redraw, no frame work: map.you); k scales it (map units).
export function YouMark({ k = 1 }) {
  const Y = config.map.you
  return (
    <g style={{ '--you-pulse': `${Y.pulseSeconds}s`, '--you-ring': `${Y.ringSeconds}s`, '--you-grow': Y.ringGrow }}>
      <circle className="you-ring" r={Y.dot * k} />
      <circle className="you-halo" r={Y.halo * k} />
      <path className="you-arrow" d={`M 0 ${-Y.arrow * k} L ${Y.arrow * 0.54 * k} ${Y.arrow * 0.42 * k} L 0 ${Y.arrow * 0.16 * k} L ${-Y.arrow * 0.54 * k} ${Y.arrow * 0.42 * k} Z`} />
      <circle className="you-dot" r={Y.dot * k} />
    </g>
  )
}

function Disc({ sectors }) {
  const svg = useRef(null)
  const marker = useRef(null)
  usePlayerMarker(svg, marker)
  const rings = useMemo(() => {
    const r = []
    for (let k = 0; k <= DISC.rings; k++) r.push((DISC.gateR + k * DISC.ringW) * mapScale)
    return r
  }, [])
  const spokes = useMemo(() => {
    const out = []
    for (let i = 0; i < DISC.slices; i++) {
      const b = (i + 0.5) * DISC.sliceAngle
      out.push([mapPoint(b, DISC.gateR * mapScale), mapPoint(b, MAP_R)])
    }
    return out
  }, [])
  const north = mapPoint(0, MAP_R + 4.2)
  // (Run 20) the sector gates' walls: a thin line in the act's lamp color round its sector (Run 21), its gate spot marked; (Run 22) gone once open; shown once it has risen
  const fences = useMemo(() => fenceMarks(), [])
  const progress = getProgress()
  const jar = worldToMap(config.finale.jar.at[0], config.finale.jar.at[1])
  const js = config.finale.cue.mapJar

  return (
    <svg ref={svg} className="disc" viewBox={`${-VIEW} ${-VIEW} ${VIEW * 2} ${VIEW * 2}`} aria-hidden="true">
      <defs>
        <radialGradient id="sea-legend" cx="0" cy="0" r={MAP_R} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#0d4a57" />
          <stop offset="0.6" stopColor="#06303d" />
          <stop offset="1" stopColor="#02141d" />
        </radialGradient>
        <radialGradient id="gate-legend" cx="0" cy="0" r={DISC.gateR * mapScale} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff1c4" />
          <stop offset="0.35" stopColor="#f2b84b" stopOpacity="0.85" />
          <stop offset="1" stopColor="#f2b84b" stopOpacity="0.12" />
        </radialGradient>
      </defs>
      <circle className="disc-rim-glow" r={MAP_R + 2.4} />
      <circle className="disc-sea" r={MAP_R} fill="url(#sea-legend)" />
      {sectors.map((s) => (
        <path
          key={s.id}
          className={stateClass(s)}
          d={wedgePath(s)}
          fill={s.ring === 0 ? 'url(#gate-legend)' : undefined}
        />
      ))}
      {rings.map((r, i) => (
        <circle key={i} className={`disc-line ${i === DISC.rings ? 'is-edge' : ''}`} r={r} />
      ))}
      {spokes.map(([a, b], i) => (
        <line key={i} className="disc-line" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
      ))}
      {fences.map((f) => fenceUp(progress, f.key) && !fenceOpen(progress, f.key) && (
        <g key={f.key} className="fence-mark">
          <path d={f.d} fill="none" stroke={f.color} />
          <line x1={f.ax0} y1={f.ay0} x2={f.ax1} y2={f.ay1} stroke={f.color} />
        </g>
      ))}
      <circle className="gate-cue" r={DISC.gateR * mapScale + 1.2} />
      <g className="jar-mark" transform={`translate(${jar.x.toFixed(2)} ${jar.y.toFixed(2)})`}>
        <circle className="jar-glow" r={js * 1.1} />
        <path className="jar-body" d={`M ${-js * 0.34} ${-js * 0.5} h ${js * 0.68} v ${js * 0.12} h ${-js * 0.08} c ${js * 0.26} ${js * 0.1} ${js * 0.26} ${js * 0.2} ${js * 0.2} ${js * 0.5} v ${js * 0.32} h ${-js * 0.92} v ${-js * 0.32} c ${-js * 0.06} ${-js * 0.3} ${-js * 0.06} ${-js * 0.4} ${js * 0.2} ${-js * 0.5} h ${-js * 0.08} Z`} />
      </g>
      <text className="disc-north" x={north.x} y={north.y}>
        N
      </text>
      <g ref={marker} className="you">
        <YouMark k={1} />
      </g>
    </svg>
  )
}

export function LegendMap({ sectors, hidden, onOpen }) {
  const M = config.map
  return (
    <div
      className={`legend-map ${hidden ? 'is-hidden' : ''}`}
      style={{ width: M.legendSize, height: M.legendSize, right: M.legendMargin, bottom: M.legendMargin }}
      onClick={hidden ? undefined : onOpen}
      title={TOUCH ? 'the map' : 'the map (M)'}
    >
      <Disc sectors={sectors} />
    </div>
  )
}

export function FullMap({ sectors, gems = 0, onClose, onLook, onPick, canFly = false, dev = false, onCodex }) {
  const M = config.map
  const size = `min(${M.fullSize * 100}vh, ${M.fullWidth * 100}vw, ${M.fullMaxSize}px)` // (Run 29: and never wider than the screen: a phone held upright)
  const solved = sectors.filter((s) => s.ring > 0 && s.state === 'solved').length
  // (Run 27) a click anywhere outside the disc's circle and the side panel (the backdrop, the gap between them, the
  // square corners round the round disc) closes the map and locks the mouse to look; it must also have been pressed
  // there (a pan that starts on the map and ends outside it never closes it). Inside the circle BigMap handles it all.
  const disc = useRef(null)
  const downOut = useRef(false)
  const outside = (e) => {
    if (e.target?.closest?.('.full-map-side')) return false
    const r = disc.current?.getBoundingClientRect()
    return !r || !inDisc(r, e.clientX, e.clientY)
  }
  return (
    <div className="full-map" onPointerDown={(e) => (downOut.current = outside(e))} onClick={(e) => downOut.current && outside(e) && onLook()} role="dialog" aria-label="The map of the disc">
      <div className="full-map-inner">
        <div ref={disc} className="full-map-disc" style={{ width: size, height: size }}>
          <BigMap sectors={sectors} dev={dev} onPick={onPick} />
        </div>
        <aside className="full-map-side brass-panel">
          {['tl', 'tr', 'bl', 'br'].map((c) => (
            <span key={c} className={`hint-corner is-${c}`} aria-hidden="true" />
          ))}
          <h2>Underboria</h2>
          <dl>
            <div>
              <dt>gems</dt>
              <dd>
                {gems} / {M.gems}
              </dd>
            </div>
            <div>
              <dt>sectors lit</dt>
              <dd>
                {solved} / {DISC.rings * DISC.slices}
              </dd>
            </div>
          </dl>
          <ul className="full-map-key">
            <li>
              <i className="chip is-locked" /> locked
            </li>
            <li>
              <i className="chip is-new" /> new
            </li>
            <li>
              <i className="chip is-open" /> open
            </li>
            <li>
              <i className="chip bit-1" /> solved 1
            </li>
            <li>
              <i className="chip bit-0" /> solved 0
            </li>
          </ul>
          {TOUCH ? (
            // (Run 29) a touch screen's own words
            <p className="full-map-help">
              pinch to zoom · drag to pan
              <br />
              {canFly && (
                <>
                  tap a sector you have opened to fly there
                  <br />
                </>
              )}
              the back arrow or a tap outside closes it
            </p>
          ) : (
            <p className="full-map-help">
              scroll to zoom · drag to pan
              <br />
              {dev && (
                <>
                  click: jump to that spot
                  <br />
                </>
              )}
              {canFly && (
                <>
                  {dev ? 'Shift click' : 'click'} a sector you have opened to fly there
                  <br />
                </>
              )}
              M or Esc closes the map
              <br />
              click outside it to look around
            </p>
          )}
          <button type="button" className="full-map-close brass-button" onClick={onClose}>
            close
          </button>
          {onCodex && (
            <button type="button" className="full-map-codex brass-button" onClick={onCodex}>
              {TOUCH ? 'the Codex' : 'the Codex (C)'}
            </button>
          )}
        </aside>
      </div>
    </div>
  )
}
