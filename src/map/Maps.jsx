import { useEffect, useMemo, useRef } from 'react'
import config from '../game.config.js'
import { onFrame } from '../engine/loop.js'
import { live } from '../engine/live.js'
import { DISC, MAP_R, mapArrowDegrees, mapPoint, mapScale, sectorIdAt, wedgePath, worldToMap } from '../sectors/geometry.js'
import { isUnlocked } from '../sectors/sectors.js'
import { mapToWorld } from '../sectors/jump.js'

// THE MAPS: a round UN-emblem style map of the disc, north up (north is
// straight ahead of where you land). The 33 sectors, the Gate in the middle,
// ring circles and slice lines, your dot and a facing arrow. Locked sectors
// are dark, new ones pulse gold, solved ones glow gold (1) or blue (0).
//  • LegendMap: small, bottom right, always on in the world.
//  • FullMap (M): large and centered, with sector names (locked ones read
//    "???"), gems and clues, and a layer kept for the beam path (M4).
//  • dev (locally): clicking either map drops you on the exact spot under
//    the click (onPick gets the world point; App.jsx pushes it to the
//    nearest free spot and faces you north).
//  • (Run 16) with the Fly power up, a click on an unlocked sector of the
//    full map flies you there (onPick gets the sector too); the full map
//    has a button that opens the Codex.
// Both are SVG drawn once; only your dot, the arrow and the pulse change,
// about 15 times a second (map.legendHz), on the frame loop's beat.
// All angle math comes from sectors/geometry.js (the same as the world's).

const VIEW = MAP_R + 7 // a little room around the disc for the rim and the N

function stateClass(s) {
  if (s.ring === 0) return 'sec is-gate'
  if (s.state === 'solved') return `sec is-solved bit-${s.bit}`
  return `sec is-${s.state}`
}

// Splits a name into at most two lines of similar length.
function twoLines(name) {
  const words = name.split(' ')
  if (words.length < 2 || name.length < 9) return [name]
  let best = [name]
  let score = Infinity
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ')
    const b = words.slice(i).join(' ')
    const sc = Math.max(a.length, b.length)
    if (sc < score) {
      score = sc
      best = [a, b]
    }
  }
  return best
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
    }
    update(performance.now())
    return onFrame(update)
  }, [svgRef, markerRef])
}

function Disc({ sectors, full, onPick }) {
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
  // dev: the exact world point under a click (the SVG's own transform turns the screen point into map units)
  const pickAt = onPick
    ? (e) => {
        const el = svg.current
        const ctm = el?.getScreenCTM()
        if (!ctm) return
        e.stopPropagation()
        const m = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse())
        const w = mapToWorld(m.x, m.y)
        const id = sectorIdAt(w.x, w.z)
        onPick(w, sectors.find((s) => s.id === id) ?? null) // (Run 16: the sector under it, for a map flight)
      }
    : undefined

  return (
    <svg ref={svg} className={`disc ${onPick ? 'is-dev' : ''}`} viewBox={`${-VIEW} ${-VIEW} ${VIEW * 2} ${VIEW * 2}`} aria-hidden="true" onClick={pickAt}>
      <defs>
        <radialGradient id={full ? 'sea-full' : 'sea-legend'} cx="0" cy="0" r={MAP_R} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#0d4a57" />
          <stop offset="0.6" stopColor="#06303d" />
          <stop offset="1" stopColor="#02141d" />
        </radialGradient>
        <radialGradient id={full ? 'gate-full' : 'gate-legend'} cx="0" cy="0" r={DISC.gateR * mapScale} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff1c4" />
          <stop offset="0.35" stopColor="#f2b84b" stopOpacity="0.85" />
          <stop offset="1" stopColor="#f2b84b" stopOpacity="0.12" />
        </radialGradient>
      </defs>
      <circle className="disc-rim-glow" r={MAP_R + 2.4} />
      <circle className="disc-sea" r={MAP_R} fill={`url(#${full ? 'sea-full' : 'sea-legend'})`} />
      {sectors.map((s) => (
        <path
          key={s.id}
          className={stateClass(s)}
          d={wedgePath(s)}
          fill={s.ring === 0 ? `url(#${full ? 'gate-full' : 'gate-legend'})` : undefined}
        />
      ))}
      {rings.map((r, i) => (
        <circle key={i} className={`disc-line ${i === DISC.rings ? 'is-edge' : ''}`} r={r} />
      ))}
      {spokes.map(([a, b], i) => (
        <line key={i} className="disc-line" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
      ))}
      <text className="disc-north" x={north.x} y={north.y}>
        N
      </text>
      {full && <SectorLabels sectors={sectors} />}
      {full && <g className="beam-path" /* the beam's path goes here when the beam is on (M4) */ />}
      <g ref={marker} className="you">
        <g transform={full ? 'scale(0.5)' : undefined}>
          <circle className="you-halo" r="6" />
          <path className="you-arrow" d="M 0 -8.5 L 4.6 3.6 L 0 1.4 L -4.6 3.6 Z" />
          <circle className="you-dot" r="1.6" />
        </g>
      </g>
    </svg>
  )
}

function SectorLabels({ sectors }) {
  return (
    <g className="labels">
      {sectors.map((s) => {
        if (s.ring === 0) {
          return (
            <text key={s.id} className="label is-gate" x="0" y="0">
              {s.name}
            </text>
          )
        }
        const mid = ((s.bounds.inner + s.bounds.outer) / 2) * mapScale
        const c = mapPoint((s.bounds.from + s.bounds.to) / 2, mid)
        const open = isUnlocked(s)
        const lines = open ? twoLines(s.name) : ['???']
        const size = 2.6 + (DISC.rings - s.ring) * 0.2 // map units: a little bigger in the roomier outer rings
        const lh = size * 1.15
        const y0 = c.y - ((lines.length - 1) * lh) / 2 - (s.state === 'solved' ? lh * 0.35 : 0)
        return (
          <text key={s.id} className={`label ${open ? '' : 'is-locked'}`} x={c.x} y={y0} style={{ fontSize: size }}>
            {lines.map((l, i) => (
              <tspan key={i} x={c.x} dy={i === 0 ? 0 : lh}>
                {l}
              </tspan>
            ))}
            {s.state === 'solved' && (
              <tspan className="label-bit" x={c.x} dy={lh * 1.05}>
                {s.bit}
              </tspan>
            )}
          </text>
        )
      })}
    </g>
  )
}

export function LegendMap({ sectors, hidden, onPick }) {
  const M = config.map
  return (
    <div
      className={`legend-map ${hidden ? 'is-hidden' : ''} ${onPick ? 'is-dev' : ''}`}
      style={{ width: M.legendSize, height: M.legendSize, right: M.legendMargin, bottom: M.legendMargin }}
    >
      <Disc sectors={sectors} full={false} onPick={onPick} />
    </div>
  )
}

export function FullMap({ sectors, gems = 0, onClose, onLook, onPick, canFly = false, onCodex }) {
  const M = config.map
  const size = `min(${M.fullSize * 100}vh, ${M.fullMaxSize}px)`
  const solved = sectors.filter((s) => s.ring > 0 && s.state === 'solved').length
  return (
    <div className="full-map" onClick={onLook} role="dialog" aria-label="The map of the disc">
      <div className="full-map-inner" onClick={(e) => e.stopPropagation()}>
        <div className="full-map-disc" style={{ width: size, height: size }}>
          <Disc sectors={sectors} full onPick={onPick} />
        </div>
        <aside className="full-map-side">
          <h2>The Disc</h2>
          <dl>
            <div>
              <dt>gems</dt>
              <dd>
                {gems} / {M.gems}
              </dd>
            </div>
            <div>
              <dt>clues</dt>
              <dd>0</dd>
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
          <p className="full-map-help">
            {canFly && (
              <>
                click a sector you have opened to fly there
                <br />
              </>
            )}
            M or Esc closes the map
            <br />
            click outside it to look around
          </p>
          <button type="button" className="full-map-close" onClick={onClose}>
            close
          </button>
          {onCodex && (
            <button type="button" className="full-map-codex" onClick={onCodex}>
              the Codex (C)
            </button>
          )}
        </aside>
      </div>
    </div>
  )
}
