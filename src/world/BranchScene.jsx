import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { BoxGeometry, Color } from 'three'
import config from '../game.config.js'
import { pace } from '../engine/loop.js'
import { note } from '../engine/busy.js'
import { live, setReading } from '../engine/live.js'
import { deepTone, success } from '../engine/sound.js'
import { branchMachine, branchOn, solveLevel } from '../levels/act2.js'
import { landing, pulseOf } from '../levels/landing.js'
import { opensOf } from '../progress/progress.js'
import { getProgress, updateProgress, veil } from '../progress/store.js'
import { ASLEEP, notYetFor } from '../progress/hints.js'
import { kitCheat, registerCheat } from '../dev/cheats.js'
import { groundContact, pieceMaterial } from './switchboardMaterials.js'
import { actOf } from '../sectors/sectors.js'
import { makeKit } from './act2Kits.js'
import { buildAim } from './act1Parts.js'
import { createMotion, stepMotion } from './motion.js'
import { KIND, addEmitters, makeEmitter, particleFx, setGroup } from './particles.js'
import { addUsable } from './usables.js'
import { bindPicking, enterView } from './closeView.js'
import { useBlockers } from './useBlockers.js'
import { lightsOn, useLanterns } from './useLanterns.js'

// ONE ACT 2 OR ACT 3 MACHINE, in 3D (Run 10): Honeycomb, The Liar, First
// Words, Ring Lock L, The Abacus or Mirror Rails, and (Run 11, Ring 2) The
// Multiplier, The Dark Ring, Take Away, Overflow, The Vault or Ring Lock O,
// (Run 12) Act 4's six, (Run 13) The Cipher, Ring Lock V, The Clock, Light
// Jars or Addresses, (Run 14) Instructions, Loops, Choices, The Broken
// Program or Ring Lock E (`stop`: its key in beam/branch.js STOPS). Its kit (act2Kits.js) holds where it stands, its
// one merged geometry and its puzzle; this mounts it:
//  • ONE draw (the pieces material: body and moving pieces together), shown
//    only while its sector is unlocked, unveiled and near (cheapRange);
//    it turns solid out of its hologram when you walk in
//  • its two lanterns (the fixed light slots), its steam (the particle
//    pool), its gears and gauge (spin channels), the circles you walk round
//  • its close view: E or a click glides in, the mouse is freed, the note
//    says what to click; Esc, E or a step glides back out
//  • its top mirror: it turns once solved (the branch machine eases it,
//    levels/act2.js), and its receiver's glass glows red while the branch
//    ends in it
//  • the solve: a chime (Ring Lock: a deep tone and a gem too), the Codex,
//    the progress saved; the next sector is veiled until the branch,
//    reaching on from the turned mirror, lands on its receiver.
// Nothing is made per frame: the kit's plain-JS look writes the pieces.

const CLOSED = (config.branch.closedTurn * Math.PI * 2) / config.beam.cube.turnSteps // a closed mirror's turn (radians)

export default function BranchScene({ stop, sector, progress, veiled, water }) {
  const id = sector.id
  const st = progress.sectors[id]
  const unlocked = st.state !== 'locked' && !veiled.includes(id)
  const solvedNow = st.state === 'solved'
  const solid = st.solid || solvedNow
  const solidRef = useRef(solid)
  solidRef.current = solid
  const unlockedRef = useRef(unlocked) // (Run 31: its hologram is up)
  unlockedRef.current = unlocked
  const gl = useThree((s) => s.gl)
  const camera = useThree((s) => s.camera)

  const kit = useMemo(() => makeKit(stop), [stop])
  const lay = kit.lay
  // the puzzle starts from the save once; later the save only changes it from outside (the dev panel)
  const started = useRef(false)
  if (!started.current) {
    started.current = true
    kit.start(progress)
  }
  useEffect(() => kit.sync(progress), [kit, progress])

  const geo = useMemo(() => ({ body: kit.geo, aim: buildAim(...kit.aim), hits: kit.picks.map((p) => new BoxGeometry(p.w, p.h, p.d)) }), [kit])
  const mat = useMemo(() => {
    const m = pieceMaterial(water, kit.lit[0], kit.lit[1])
    m.uniforms.uLamp.value.set(kit.lit[0]).multiplyScalar(kit.lit[1]) // the always-lit lamps and stones
    m.uniforms.uEngrave.value.set(config.carve).multiplyScalar(config.machine.engraveGlow)
    // (Run 18) its contact with the sand, and the jester's band round its stone base (Acts 4 and 5: in their lamps' colour)
    groundContact(m, lay.center.y, true, actOf(sector.level) >= 4 ? kit.lit[0] : config.jester.inlay.red)
    return m
  }, [water, kit, lay, sector.level]) // (Run 26: the level, not the sector object: a new one at every progress change remade all 28 machines' materials)
  useEffect(
    () => () => {
      geo.body.dispose()
      geo.aim.dispose()
      for (const g of geo.hits) g.dispose()
      mat.dispose()
    },
    [geo, mat],
  )
  useBlockers(lay.blockers, kit.height, unlocked)
  const lights = useLanterns(lay)
  const motion = useMemo(() => {
    const m = createMotion()
    kit.motion(m)
    return m
  }, [kit])
  // the material reads the look's arrays straight (no copies per frame)
  useEffect(() => {
    mat.uniforms.uSpin.value = motion.spin
  }, [mat, motion])
  // its steam valves puff while it shows (the particle pool)
  useEffect(() => {
    const P = config.particles.steam
    return addEmitters(
      lay.steam.map(([x, y, z]) => {
        const w = lay.toWorld(x, z)
        return makeEmitter({ kind: KIND.steam, x: w.x, y: lay.center.y + y, z: w.z, dy: 1, spread: 0.45, color: P.color, group: kit.owner, on: false })
      }),
    )
  }, [lay, kit])

  const root = useRef()
  const aimRef = useRef()
  const hitRefs = useRef([])
  const fx = useRef({ dissolve: solid ? 1 : 0, hover: false, hoverPick: -1, stepBackAt: -1, now: 0, shown: false, solve: null })

  useEffect(() => {
    const f = fx.current
    // solved: the chime, the codex and the progress; the next sector waits for the branch
    const solve = () => {
      success(config.switchboard.chime, 0.2)
      if (kit.key === 'R' || kit.key === 'K' || kit.key === 'U' || kit.key === 'E') deepTone(config.ringLock.tone, config.loop.toneSeconds) // a Ring Lock opens
      f.stepBackAt = f.now + config.act2.stepBack
      if (branchOn(branchMachine)) veil(opensOf(id))
      updateProgress((q) => solveLevel(q, kit.key))
    }
    f.solve = solve
    // (Run 15: dir −1, a right click or a Shift click, turns a wheel back a face; only machines with wheels take a right click)
    const use = (p, dir = 1) => {
      if (kit.click(p, f.now, kit.backs ? dir : 1) === 'match') solve()
    }
    const offs = [
      registerCheat(kit.owner, { ...kitCheat(kit, use, () => getProgress().sectors[id].state === 'solved'), open: () => enterView(lay, lay.center.y, lay.view, kit.owner, kit.hint), ready: () => solidRef.current && f.dissolve >= 1 }), // (Run 23) its cheat (dev): its plan through this same click; the walkthrough opens its view as a click on it does
      addUsable({
        object: aimRef.current,
        enabled: () => solidRef.current && f.dissolve >= 1 && !live.reading,
        use: () => enterView(lay, lay.center.y, lay.view, kit.owner, kit.hint),
        waiting: () => unlockedRef.current && !solidRef.current && !live.reading, // (Run 31) its hologram, not yet walked into: the "not yet" card
        notYet: () => notYetFor(getProgress(), live.x, live.z, ASLEEP),
        hover: (on) => (f.hover = on),
      }),
      bindPicking({
        gl,
        camera,
        owner: kit.owner,
        targets: () => hitRefs.current,
        hover: (p) => (f.hoverPick = p == null ? -1 : p),
        use,
        clickDelay: config.switchboard.view.clickDelay,
        backs: !!kit.backs,
      }),
    ]
    return () => {
      f.solve = null
      offs.forEach((off) => off())
    }
  }, [gl, camera, kit, lay, id])

  const red = useMemo(() => new Color(config.beam.color), [])
  const black = useMemo(() => new Color(0, 0, 0), [])
  const gold = useMemo(() => new Color(config.landing.color), []) // (Run 16) the landing cue's pulse
  const piecesSet = useRef(false)
  useFrame((state, dt) => {
    const f = fx.current
    const t0 = performance.now()
    const now = state.clock.elapsedTime + pace.drift
    f.now = now
    const near = Math.hypot(live.x - lay.center.x, live.z - lay.center.z)
    f.dissolve = solid ? Math.min(1, f.dissolve + dt / Math.max(0.1, config.hologram.solidSeconds)) : 0
    root.current.visible = unlocked && f.dissolve > 0 && near < config.performance.cheapRange
    // (Run 14) its clock work runs every frame, drawn or not: a Light Jars write lands, a program's run
    // completes, by the Gate's beat wherever you are; then a completion is read (once)
    if (kit.tick) {
      kit.t[0] = now // (the time in a typed array: a double handed to a function would be boxed)
      kit.tick()
    }
    if (kit.poll && kit.poll() === 'match') f.solve?.()
    lightsOn(lights, root.current.visible)
    if (root.current.visible !== f.shown) {
      f.shown = root.current.visible
      setGroup(particleFx, kit.owner, f.shown)
    }
    if (!root.current.visible) return
    const u = mat.uniforms
    if (!piecesSet.current || u.uPiece.value !== kit.piece) {
      // (the look's arrays: set again only when the kit restarts its look)
      piecesSet.current = true
      u.uPiece.value = kit.piece
      if (kit.sel) u.uSel.value = kit.sel
    }
    // the top mirror: closed (turned away) until solved, then it turns as
    // the branch machine eases it (the Liar's never turns: its shutters slide)
    const bm = branchMachine
    const t = bm.turn[kit.stop]
    const e = t * t * (3 - 2 * t)
    if (kit.mirrorFixed) kit.open(e)
    kit.piece[kit.mirrorPiece * 4] = kit.mirrorFixed ? 0 : (1 - e) * CLOSED
    kit.piece[kit.mirrorPiece * 4 + 3] = 0.55 // the hex crystal's own soft glow (lit glass)
    motion.now = now
    motion.dt = dt
    kit.frame(now, dt, motion)
    stepMotion(motion)
    u.uRed.value = kit.red ? kit.red() : 0 // (Run 14: a hornet's sting flushes the machine red)
    // its receiver glows red while the branch ends in it
    const hit = branchOn(bm) && bm.endStop === kit.stop && bm.shown >= bm.total - 1e-6
    u.uEmitter.value.copy(hit ? red : black).multiplyScalar(config.branch.receiverGlow)
    const gp = hit ? pulseOf(landing, kit.stop) : 0 // (Run 16) newly landed: the rim pulses gold until you look at it
    if (gp > 0) u.uEmitter.value.lerp(gold, gp).multiplyScalar(1 + gp * (config.landing.rim / config.branch.receiverGlow - 1))
    const k = f.dissolve * 1.05
    u.uDissolve.value = k
    const inView = live.reading?.owner === kit.owner
    u.uHover.value = f.hover && !live.reading ? config.interact.hoverGlow : 0
    u.uHoverLever.value = inView && f.hoverPick >= 0 ? kit.picks[f.hoverPick]?.piece ?? -1 : -1
    if (f.stepBackAt >= 0 && now >= f.stepBackAt) {
      f.stepBackAt = -1
      if (live.reading?.owner === kit.owner) {
        setReading(null)
        live.lockMouse?.()
      }
    }
    note('world: act 2', performance.now() - t0)
  })

  return (
    <group ref={root} position={[lay.center.x, lay.center.y, lay.center.z]} rotation={[0, lay.turn, 0]} visible={false}>
      <mesh geometry={geo.body} material={mat} />
      <mesh ref={aimRef} geometry={geo.aim} visible={false} />
      {kit.picks.map((p, i) => (
        <mesh key={i} ref={(m) => (hitRefs.current[i] = m)} geometry={geo.hits[i]} position={[p.x, p.y, p.z]} visible={false} userData={{ pick: p.pick }} />
      ))}
    </group>
  )
}
