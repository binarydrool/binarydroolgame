import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color } from 'three'
import config from '../game.config.js'
import { landing, pulseOf } from '../levels/landing.js'
import { note } from '../engine/busy.js'
import { live } from '../engine/live.js'
import { BRANCH_IDS, LAST, RELAYS, STOPS, branchLayouts } from '../beam/branch.js'
import { branchMachine, branchOn } from '../levels/act2.js'
import { pieceMaterial } from './switchboardMaterials.js'
import { buildPrism } from './act2Parts.js'
import { buildGateRing, buildRelay } from './act5Parts.js'
import { useBlockers } from './useBlockers.js'
import { footGroup, groupOn } from './drifts.js'

// THE BRANCH'S OWN PIECES (Run 10), one draw each:
//  Prism     the brass and glass prism beside the Switchboard, standing in
//            the loop's last leg: it rises out of the sand once the loop
//            locks (branch.prismSeconds), and its glass glows while it
//            splits the branch off the held loop
//  Receiver  the branch's last stop (Runs 10 to 13: a placeholder post at
//            the next machine's pad; Run 14: THE GATE'S RECEIVER, a brass
//            ring with a glass band round the Gate column at the branch's
//            height): shown once Ring Lock E's sector is open, its glass
//            glowing red while the branch ends in it (Run 15's finale)
//  Relay     a fixed relay mirror on the open sand: (Run 13) The Cipher's,
//            past the West Mirror (it takes the branch round to Ring Lock
//            V), and (Run 14) Instructions', south of the Pulley's backstop
//            (round to Loops): a brass mast, its fixed mirror at the
//            branch's height; shown once the sector before it is open, its
//            rim glowing while the branch passes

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
  const foot = useMemo(() => footGroup('prism'), [])
  useFrame(() => {
    const t0 = performance.now()
    const bm = branchMachine
    const near = Math.hypot(live.x - lay.center.x, live.z - lay.center.z)
    ref.current.visible = bm.lit && bm.prism > 0 && near < config.performance.cheapRange
    groupOn(foot, ref.current.visible && bm.prism >= 1) // (Run 18) its drift and contact shadow once it has risen
    if (!ref.current.visible) return
    const e = ease(bm.prism)
    piece[1] = -(1 - e) * (P.height + 0.15) // it rises out of the sand
    piece[3] = branchOn(bm) ? 1 : 0.2 * e // its glass glows once it splits the beam
    note('world: act 2', performance.now() - t0)
  })
  return <mesh ref={ref} geometry={geo} material={mat} position={[lay.center.x, lay.center.y, lay.center.z]} rotation={[0, lay.turn, 0]} visible={false} />
}

export function Receiver({ progress, veiled, water }) {
  const lay = branchLayouts().stops[LAST]
  const id = BRANCH_IDS.E // (shown once Ring Lock E's sector is open)
  const unlocked = progress.sectors[id].state !== 'locked' && !veiled.includes(id)
  const geo = useMemo(() => buildGateRing(lay), [lay])
  const mat = useMemo(() => {
    const m = pieceMaterial(water)
    // (Run 18) its glass strip glows only round where the branch lands (its mirror point: the side facing Ring Lock E)
    m.uniforms.uEmitAt.value.set(lay.mirror.x, lay.center.y + config.branch.height, lay.mirror.z, config.gateReceiver.glowReach)
    return m
  }, [water, lay])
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
  const gold = useMemo(() => new Color(config.landing.color), [])
  const ref = useRef()
  useFrame(() => {
    const bm = branchMachine
    const near = Math.hypot(live.x - lay.center.x, live.z - lay.center.z)
    ref.current.visible = unlocked && near < config.performance.cheapRange
    if (!ref.current.visible) return
    const hit = branchOn(bm) && bm.endStop === LAST_STOP && bm.shown >= bm.total - 1e-6
    mat.uniforms.uEmitter.value.copy(hit ? red : black).multiplyScalar(config.gateReceiver.glow)
    const gp = hit ? pulseOf(landing, LAST_STOP) : 0 // (Run 16) newly landed: its rim pulses gold until you look at it
    if (gp > 0) mat.uniforms.uEmitter.value.lerp(gold, gp).multiplyScalar(1 + gp * (config.landing.rim / config.gateReceiver.glow - 1))
  })
  return <mesh ref={ref} geometry={geo} material={mat} position={[lay.center.x, lay.center.y, lay.center.z]} rotation={[0, lay.turn, 0]} visible={false} />
}

export function Relay({ relay, progress, veiled, water }) {
  const lay = branchLayouts().relays[relay.id]
  const id = BRANCH_IDS[relay.after]
  const before = STOPS.indexOf(relay.after) // (the branch passes once that stop is open)
  const unlocked = progress.sectors[id].state !== 'locked' && !veiled.includes(id)
  const lit = relay.after === 'Q' ? config.act4 : config.act5
  const geo = useMemo(() => buildRelay(lay, branchMachine.branch.cubes[relay.id].angle0 - lay.turn), [lay, relay])
  const mat = useMemo(() => pieceMaterial(water, lit.lit, lit.litGlow), [water, lit])
  useEffect(
    () => () => {
      geo.dispose()
      mat.dispose()
    },
    [geo, mat],
  )
  useBlockers(lay.blockers, config.branch.height, unlocked)
  const glow = useMemo(() => new Color(lit.lit), [lit])
  const black = useMemo(() => new Color(0, 0, 0), [])
  const ref = useRef()
  const foot = useMemo(() => footGroup(relay.id), [relay])
  useFrame(() => {
    const bm = branchMachine
    const near = Math.hypot(live.x - lay.center.x, live.z - lay.center.z)
    ref.current.visible = unlocked && near < config.performance.cheapRange
    groupOn(foot, ref.current.visible) // (Run 18) its mast's drift and contact shadow
    if (!ref.current.visible) return
    const passing = branchOn(bm) && bm.open[before] === 1
    mat.uniforms.uEmitter.value.copy(passing ? glow : black).multiplyScalar(config.cipher.relayGlow)
  })
  return <mesh ref={ref} geometry={geo} material={mat} position={[lay.center.x, lay.center.y, lay.center.z]} rotation={[0, lay.turn, 0]} visible={false} />
}
