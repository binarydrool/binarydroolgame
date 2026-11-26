import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color } from 'three'
import config from '../game.config.js'
import { note } from '../engine/busy.js'
import { live } from '../engine/live.js'
import { LAST, STOPS, branchLayouts } from '../beam/branch.js'
import { branchMachine, branchOn } from '../levels/act2.js'
import { pieceMaterial } from './switchboardMaterials.js'
import { buildPrism, buildReceiver } from './act2Parts.js'
import { useBlockers } from './useBlockers.js'

// THE BRANCH'S OWN PIECES (Run 10), one draw each:
//  Prism     the brass and glass prism beside the Switchboard, standing in
//            the loop's last leg: it rises out of the sand once the loop
//            locks (branch.prismSeconds), and its glass glows while it
//            splits the branch off the held loop
//  Receiver  the branch's last stop, a placeholder receiver (Run 10: The
//            Multiplier's; Run 11: Doors', sector 19, until Run 12): a
//            brass post with a glass eye at the branch's height, at its
//            pad's edge toward Ring Lock O; it glows red while the branch ends in it

const ease = (t) => t * t * (3 - 2 * t)
const LAST_STOP = STOPS.indexOf(LAST)

export function Prism({ progress, water }) {
  const P = config.prism
  const lays = branchLayouts()
  const lay = lays.prism
  const lit = progress.act1.loop === true
  const geo = useMemo(() => buildPrism(), [])
  const mat = useMemo(() => pieceMaterial(water, P.glass, P.glow), [water, P])
  const piece = useMemo(() => {
    const a = new Float32Array(mat.uniforms.uPiece.value.length)
    mat.uniforms.uPiece.value = a
    return a
  }, [mat])
  useEffect(
    () => () => {
      geo.dispose()
      mat.dispose()
    },
    [geo, mat],
  )
  useBlockers(lay.blockers, P.height, lit)
  const ref = useRef()
  useFrame(() => {
    const t0 = performance.now()
    const bm = branchMachine
    const near = Math.hypot(live.x - lay.center.x, live.z - lay.center.z)
    ref.current.visible = bm.lit && bm.prism > 0 && near < config.performance.cheapRange
    if (!ref.current.visible) return
    const e = ease(bm.prism)
    piece[1] = -(1 - e) * (P.height + 0.15) // it rises out of the sand
    piece[3] = branchOn(bm) ? 1 : 0.2 * e // its glass glows once it splits the beam
    note('world: act 2', performance.now() - t0)
  })
  return <mesh ref={ref} geometry={geo} material={mat} position={[lay.center.x, lay.center.y, lay.center.z]} rotation={[0, lay.turn, 0]} visible={false} />
}

export function Receiver({ sector, progress, veiled, water }) {
  const lay = branchLayouts().stops[LAST]
  const st = progress.sectors[sector.id]
  const unlocked = st.state !== 'locked' && !veiled.includes(sector.id)
  const geo = useMemo(() => buildReceiver(), [])
  const mat = useMemo(() => pieceMaterial(water), [water])
  useEffect(
    () => () => {
      geo.dispose()
      mat.dispose()
    },
    [geo, mat],
  )
  useBlockers(lay.blockers, config.branch.height, unlocked)
  const red = useMemo(() => new Color(config.beam.color), [])
  const black = useMemo(() => new Color(0, 0, 0), [])
  const ref = useRef()
  useFrame(() => {
    const bm = branchMachine
    const near = Math.hypot(live.x - lay.center.x, live.z - lay.center.z)
    ref.current.visible = unlocked && near < config.performance.cheapRange
    if (!ref.current.visible) return
    const hit = branchOn(bm) && bm.endStop === LAST_STOP && bm.shown >= bm.total - 1e-6
    mat.uniforms.uEmitter.value.copy(hit ? red : black).multiplyScalar(config.branch.receiverGlow)
  })
  return <mesh ref={ref} geometry={geo} material={mat} position={[lay.center.x, lay.center.y, lay.center.z]} rotation={[0, lay.turn, 0]} visible={false} />
}
