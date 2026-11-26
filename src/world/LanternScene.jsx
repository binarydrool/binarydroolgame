import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BoxGeometry, Color, ConeGeometry, CylinderGeometry, PlaneGeometry, SphereGeometry, Vector3 } from 'three'
import config from '../game.config.js'
import { pace } from '../engine/loop.js'
import { live } from '../engine/live.js'
import { click, success } from '../engine/sound.js'
import { CODEX_ENTRY, activeStones, createLantern, press, replayMaster, sequenceOf, shimmerAt, signalAt } from '../levels/lantern.js'
import { lanternLayout } from '../levels/layout.js'
import { addCodex, addGems, finishLayer } from '../progress/progress.js'
import { updateProgress } from '../progress/store.js'
import { beamMaterial, signMaterial, solidMaterial } from './materials.js'
import { addUsable } from './usables.js'

// LEVEL 1, THE LANTERN, in 3D (its rules: levels/lantern.js; where its
// pieces stand: levels/layout.js). The lantern on its post is also the
// LIGHTHOUSE: always there, its tall soft beam pulsing the current pattern
// on the Gate's heartbeat (config.lantern.beatSeconds), seen from the Gate
// through most of the fog (config.lighthouse).
// Run 5, made easy: one steady pulse per slot, always the same even rhythm,
// YELLOW = 1 and BLUE = 0, after a short dark pause (no double flash). While
// a slot shows, its stone shimmers faintly (its place, never its answer).
// A carved picture sign on the post (no words) shows the rule: look at it
// and press E (or click) to read it up close. The 8 flat stones lie in an
// arc in front of it, on the Gate's side, once you have walked into the
// sector's hologram; each sits on the sand (the puzzle stands on a flat
// sand pad). Look at a stone and press E (or click) to light it. When the
// stones match, a clear chime plays, every stone flashes gold together, the
// lantern glows steady for a moment and a notch lights on the post (one
// for each layer done: Learn, Prove, Master).

const ID = 1 // sector 1 = level 1
const layerOf = (done) => (!done.learn ? 'learn' : !done.prove ? 'prove' : !done.master ? 'master' : 'done')
const LAYERS = ['learn', 'prove', 'master']
const freshShow = (notBefore = 0) => ({ start: null, pending: true, notBefore })

export default function LanternScene({ sector, progress, water }) {
  const L = config.lantern
  const LH = config.lighthouse
  const S = L.sign
  const st = progress.sectors[ID]
  const solid = st.solid || st.state === 'solved'
  const solidRef = useRef(solid)
  solidRef.current = solid
  const doneRef = useRef(st.layers)
  doneRef.current = st.layers
  const timing = useMemo(
    () => ({
      slot: { learn: L.learnBeats, prove: L.proveBeats, master: L.masterBeats },
      pause: { learn: L.learnPauseBeats, prove: L.pauseBeats, master: L.masterPauseBeats },
      pulse: L.pulseShare,
    }),
    [L],
  )

  // the puzzle, its sequence, and the current showing (absolute seconds on the clock)
  const game = useRef(null)
  const seqRef = useRef(null)
  const show = useRef(null)
  const setGame = (g) => {
    game.current = g
    seqRef.current = sequenceOf(g, timing)
  }
  if (!game.current) {
    setGame(createLantern(st.layers))
    show.current = freshShow()
  }
  // the save changed from outside (?dev reset or solve): start again from it
  useEffect(() => {
    if (layerOf(st.layers) === game.current.layer) return
    setGame(createLantern(st.layers))
    show.current = freshShow()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [st.layers])

  const layout = useMemo(() => lanternLayout(sector.center), [sector])
  const parts = useMemo(() => {
    const h = L.postHeight
    return {
      post: new CylinderGeometry(0.09, 0.13, h, 10).translate(0, h / 2, 0),
      base: new CylinderGeometry(0.3, 0.32, 0.07, 6).translate(0, h + 0.03, 0),
      cap: new ConeGeometry(0.38, 0.32, 6).translate(0, h + 0.62, 0),
      bars: new BoxGeometry(0.04, 0.46, 0.04),
      notch: new BoxGeometry(0.09, 0.035, 0.05),
      flame: new SphereGeometry(0.15, 16, 12).translate(0, h + 0.27, 0),
      stone: new CylinderGeometry(L.stoneRadius, L.stoneRadius * 1.08, 0.16, 22),
      button: new CylinderGeometry(0.22, 0.26, 0.14, 18),
      sign: new BoxGeometry(S.width, S.tall, S.depth),
      plane: new PlaneGeometry(1, 1),
    }
  }, [L, S])
  const mats = useMemo(
    () => ({
      post: solidMaterial(water, '#3b3934'),
      flame: solidMaterial(water, '#1a1408'),
      button: solidMaterial(water, '#5a5546'),
      notches: LAYERS.map(() => solidMaterial(water, '#1a1712')),
      stones: Array.from({ length: 8 }, () => solidMaterial(water, L.stoneColor)),
      sign: signMaterial(water),
      beam: beamMaterial(water, 0, LH.color, LH.width, LH.height, LH.fogLeft),
      glow: beamMaterial(water, 1, LH.color, 2.6, 2.6, LH.fogLeft),
    }),
    [water, L, LH],
  )
  useEffect(
    () => () => {
      for (const g of Object.values(parts)) g.dispose()
      for (const m of [mats.post, mats.flame, mats.button, mats.sign, mats.beam, mats.glow, ...mats.notches, ...mats.stones]) m.dispose()
    },
    [parts, mats],
  )

  // the post: you and the camera walk around it, not through it
  useEffect(() => {
    const b = { x: sector.center.x, z: sector.center.z, r: L.postRadius, h: L.postHeight + 0.7 }
    live.blockers.push(b)
    return () => {
      const i = live.blockers.indexOf(b)
      if (i >= 0) live.blockers.splice(i, 1)
    }
  }, [sector, L])
  const stoneRefs = useRef([])
  const notchRefs = useRef([])
  const buttonRef = useRef()
  const signRef = useRef()
  const stonesGroup = useRef()
  const fx = useRef({
    level: 0,
    zero: false, // the color now showing is blue
    shim: Array(8).fill(0),
    hover: Array(8).fill(false),
    hoverButton: false,
    hoverSign: false,
    now: 0,
    // the moment a layer is done
    cel: { at: -1e9, flashUntil: -1e9, steadyUntil: -1e9, mask: Array(8).fill(false), notch: -1 },
  })

  // press a stone: the rules decide; a match chimes, flashes, glows and saves
  useEffect(() => {
    const pressStone = (k) => {
      const before = game.current
      const r = press(before, k)
      if (r.state === before) return
      setGame(r.state)
      click(L.clickVolume)
      if (!r.events.includes('match')) return
      const layer = r.events[r.events.length - 1]
      const f = fx.current
      const now = f.now
      const awake = activeStones(layer)
      f.cel = {
        at: now,
        flashUntil: now + L.flashSeconds,
        steadyUntil: now + L.steadyBeats * L.beatSeconds,
        mask: Array.from({ length: 8 }, (_, i) => awake.includes(i)),
        notch: LAYERS.indexOf(layer),
      }
      success(L.chime)
      updateProgress((p) => {
        let q = finishLayer(p, ID, layer)
        if (layer === 'prove') q = addCodex(q, CODEX_ENTRY)
        if (layer === 'master') q = addGems(q, 1)
        return q
      })
      show.current = freshShow(now + L.nextAfterSeconds + (layer === 'prove' ? L.masterPauseSeconds : 0))
    }
    const offs = stoneRefs.current.map((mesh, k) =>
      addUsable({
        object: mesh,
        enabled: () => solidRef.current && (game.current.layer === 'done' || activeStones(game.current.layer).includes(k)),
        use: () => pressStone(k),
        hover: (on) => (fx.current.hover[k] = on),
      }),
    )
    offs.push(
      addUsable({
        object: buttonRef.current,
        enabled: () => solidRef.current && game.current.layer === 'master',
        use: () => {
          setGame(replayMaster(game.current))
          show.current = freshShow(fx.current.now + 0.5)
        },
        hover: (on) => (fx.current.hoverButton = on),
      }),
    )
    // the sign: E or a click eases the camera in to read it (Player.jsx);
    // E, a click or Esc eases it back
    const at = new Vector3()
    const out = new Vector3()
    offs.push(
      addUsable({
        object: signRef.current,
        enabled: () => true,
        use: () => {
          if (live.reading) {
            live.reading = null
            return
          }
          const m = signRef.current
          m.updateWorldMatrix(true, false)
          at.setFromMatrixPosition(m.matrixWorld)
          out.set(0, 0, 1).transformDirection(m.matrixWorld)
          live.reading = {
            x: at.x + out.x * S.readDistance,
            y: at.y + 0.03,
            z: at.z + out.z * S.readDistance,
            lookX: at.x,
            lookY: at.y,
            lookZ: at.z,
          }
        },
        hover: (on) => (fx.current.hoverSign = on),
      }),
    )
    return () => {
      offs.forEach((off) => off())
      live.reading = null
    }
  }, [L, S])

  const lit = useMemo(() => new Color(L.litColor), [L])
  const one = useMemo(() => new Color(L.oneColor), [L])
  const zero = useMemo(() => new Color(L.zeroColor), [L])
  const stoneC = useMemo(() => new Color(L.stoneColor), [L])
  const notchC = useMemo(() => new Color(L.notchColor), [L])
  const tmp = useMemo(() => new Color(), [])

  useFrame((state, dt) => {
    const f = fx.current
    const now = state.clock.elapsedTime + pace.drift // never wraps (so a showing can't jump)
    f.now = now
    const g = game.current
    const seq = seqRef.current
    const beat = L.beatSeconds
    const near = Math.hypot(live.x - sector.center.x, live.z - sector.center.z)
    // a showing starts on a beat: a looping one at once, Master's one only
    // when you're there to see it
    const sh = show.current
    if (sh.pending && now >= sh.notBefore && (seq.loop || near < 30)) {
      sh.start = Math.ceil(now / beat) * beat
      sh.pending = false
    }
    const cel = f.cel
    const steady = now < cel.steadyUntil
    const beatNow = sh.start == null ? -1 : (now - sh.start) / beat
    const sig = steady ? null : signalAt(seq, beatNow)
    const on = steady || sig.light !== 'dark'
    // the color switches only while the light is off (between slots), so a slot never flickers
    if (steady) f.zero = false
    else if (on) f.zero = sig.light === 'zero'
    const k = 1 - Math.exp((-3 * dt) / Math.max(0.01, L.edgeSeconds))
    f.level += ((on ? 1 : 0) - f.level) * k
    const boost = f.zero ? L.zeroBoost : 1
    tmp.copy(f.zero ? zero : one)
    mats.beam.uniforms.uColor.value.copy(tmp)
    mats.beam.uniforms.uIntensity.value = LH.strength * (LH.darkGlow + (1 - LH.darkGlow) * f.level * boost)
    mats.glow.uniforms.uColor.value.copy(tmp)
    mats.glow.uniforms.uIntensity.value = 0.1 + 1.1 * f.level * boost
    mats.flame.uniforms.uEmissive.value.copy(tmp).multiplyScalar(0.12 + L.flameGlow * f.level)
    // its light on the sand, the post, the stones and you
    water.uLampPos.value.set(sector.center.x, layout.post.y + L.postHeight + 0.27, sector.center.z)
    water.uLampColor.value.copy(tmp).multiplyScalar(L.darkLight + (L.lampLight * boost - L.darkLight) * f.level)
    // the notches: one lights for each layer done (the newest flares as it lights)
    const done = doneRef.current
    for (let i = 0; i < 3; i++) {
      const lightUp = !!done[LAYERS[i]]
      const flare = cel.notch === i ? Math.max(0, 1 - (now - cel.at) / 2) : 0
      mats.notches[i].uniforms.uEmissive.value.copy(notchC).multiplyScalar(lightUp ? 0.9 + 2 * flare : L.notchDim)
    }
    mats.sign.uniforms.uHover.value = f.hoverSign && !live.reading ? config.interact.hoverGlow : 0

    // the stones: only once the sector is solid, and only drawn near
    stonesGroup.current.visible = solid && near < config.performance.cheapRange
    if (!stonesGroup.current.visible) {
      for (const s of water.uStoneLight.value) s.z = 0
      return
    }
    const shimmer = steady ? -1 : shimmerAt(seq, beatNow, g.layer)
    const ks = 1 - Math.exp(-dt * 12)
    const fl = now < cel.flashUntil ? 0.5 - 0.5 * Math.cos(((now - cel.at) / L.flashSeconds) * L.flashes * Math.PI * 2) : 0
    const active = activeStones(g.layer)
    for (let i = 0; i < 8; i++) {
      const m = mats.stones[i]
      const awake = g.layer === 'done' || active.includes(i)
      f.shim[i] += ((i === shimmer ? 1 : 0) - f.shim[i]) * ks
      // lit or dark at once (no easing), so a flip is instant and obvious
      const flash = cel.mask[i] ? fl * 1.8 : 0
      m.uniforms.uEmissive.value.copy(lit).multiplyScalar((g.stones[i] ? L.litGlow : 0) + flash)
      m.uniforms.uColor.value.copy(stoneC).multiplyScalar(awake ? 1 : L.asleepDim)
      m.uniforms.uEdge.value = g.stones[i] || !awake ? 0 : L.stoneEdge
      m.uniforms.uShimmer.value = awake ? L.shimmer * f.shim[i] : 0
      m.uniforms.uHover.value = f.hover[i] && awake ? config.interact.hoverGlow : 0
      const sl = water.uStoneLight.value[i]
      sl.set(layout.stones[i].x, layout.stones[i].z, g.stones[i] || flash > 0.5 ? 1 : 0, L.stoneGlowRadius * L.stoneGlowRadius)
    }
    buttonRef.current.visible = g.layer === 'master'
    mats.button.uniforms.uHover.value = f.hoverButton ? config.interact.hoverGlow : 0
    mats.button.uniforms.uEmissive.value.copy(zero).multiplyScalar(0.05 + 0.04 * Math.sin(now * 2.0943951)) // a faint pale glow, 3 s a breath
  })

  // the scene faces the Gate (+z toward it); every piece sits on the sand
  // at its own spot (the pad makes it flat; layout.js)
  const h = L.postHeight
  const y0 = layout.post.y
  return (
    <group position={[sector.center.x, y0, sector.center.z]} rotation={[0, layout.turn, 0]}>
      <mesh geometry={parts.post} material={mats.post} />
      <mesh geometry={parts.base} material={mats.post} />
      <mesh geometry={parts.cap} material={mats.post} />
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} geometry={parts.bars} material={mats.post} position={[Math.cos(i * 1.5708 + 0.785) * 0.24, h + 0.29, Math.sin(i * 1.5708 + 0.785) * 0.24]} />
      ))}
      <mesh geometry={parts.flame} material={mats.flame} />
      {/* one notch per layer done, Learn lowest; above the sign */}
      {LAYERS.map((name, i) => (
        <mesh key={name} ref={(n) => (notchRefs.current[i] = n)} geometry={parts.notch} material={mats.notches[i]} position={[0, S.height + S.tall / 2 + 0.1 + i * 0.1, 0.11]} />
      ))}
      <mesh ref={signRef} geometry={parts.sign} material={mats.sign} position={[0, layout.sign.ly, layout.sign.lz]} />
      <mesh geometry={parts.plane} material={mats.glow} position={[0, h + 0.27, 0]} renderOrder={44} frustumCulled={false} />
      {/* drawn before the Gate column (20) so a little of it shows through the clouds */}
      <mesh geometry={parts.plane} material={mats.beam} position={[0, h + 0.1, 0]} renderOrder={15} frustumCulled={false} />
      <group ref={stonesGroup} visible={solid}>
        {layout.stones.map((s, k) => (
          <mesh key={k} ref={(m) => (stoneRefs.current[k] = m)} geometry={parts.stone} material={mats.stones[k]} position={[s.lx, s.y - y0 + 0.08, s.lz]} />
        ))}
        <mesh ref={buttonRef} geometry={parts.button} material={mats.button} position={[layout.button.lx, layout.button.y - y0 + 0.07, layout.button.lz]} />
      </group>
    </group>
  )
}
