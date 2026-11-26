import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BoxGeometry, Color, ConeGeometry, CylinderGeometry, PlaneGeometry, SphereGeometry } from 'three'
import config from '../game.config.js'
import { pace } from '../engine/loop.js'
import { live } from '../engine/live.js'
import { chime } from '../engine/sound.js'
import { CODEX_ENTRY, activeStones, createLantern, press, replayMaster, sequenceOf, signalAt } from '../levels/lantern.js'
import { addCodex, addGems, finishLayer } from '../progress/progress.js'
import { updateProgress } from '../progress/store.js'
import { beamMaterial, solidMaterial } from './materials.js'
import { addUsable } from './usables.js'

// LEVEL 1, THE LANTERN, in 3D (its rules: levels/lantern.js). The lantern
// on its post is also the LIGHTHOUSE: always there, its tall soft beam
// blinking the current pattern on the Gate's heartbeat (config.lantern.
// beatSeconds: 8 beats = one 6 s breath of the Gate), seen from the Gate
// through most of the fog (config.lighthouse). Light = 1, dark = 0, and a
// pale blue double flash marks each pattern's start. The 8 flat stones lie
// in an arc in front of it, on the Gate's side, once you have walked into
// the sector's hologram. Look at a stone and press E (or click) to light it.

const ID = 1 // sector 1 = level 1
const DEG = Math.PI / 180
const layerOf = (done) => (!done.learn ? 'learn' : !done.prove ? 'prove' : !done.master ? 'master' : 'done')

export default function LanternScene({ sector, progress, water }) {
  const L = config.lantern
  const LH = config.lighthouse
  const st = progress.sectors[ID]
  const solid = st.solid || st.state === 'solved'
  const solidRef = useRef(solid)
  solidRef.current = solid

  // the puzzle, and Master's one showing (absolute seconds on the clock)
  const game = useRef(null)
  const show = useRef(null)
  if (!game.current) {
    game.current = createLantern(st.layers)
    show.current = { start: null, pending: game.current.layer === 'master', notBefore: 0 }
  }
  // the save changed from outside (?dev reset or solve): start again from it
  useEffect(() => {
    if (layerOf(st.layers) === game.current.layer) return
    game.current = createLantern(st.layers)
    show.current = { start: null, pending: game.current.layer === 'master', notBefore: 0 }
  }, [st.layers])

  const parts = useMemo(() => {
    const h = L.postHeight
    return {
      post: new CylinderGeometry(0.09, 0.13, h, 10).translate(0, h / 2, 0),
      base: new CylinderGeometry(0.3, 0.32, 0.07, 6).translate(0, h + 0.03, 0),
      cap: new ConeGeometry(0.38, 0.32, 6).translate(0, h + 0.62, 0),
      bars: new BoxGeometry(0.04, 0.46, 0.04),
      flame: new SphereGeometry(0.15, 16, 12).translate(0, h + 0.27, 0),
      stone: new CylinderGeometry(L.stoneRadius, L.stoneRadius * 1.08, 0.16, 22),
      button: new CylinderGeometry(0.22, 0.26, 0.14, 18),
      plane: new PlaneGeometry(1, 1),
    }
  }, [L])
  const mats = useMemo(
    () => ({
      post: solidMaterial(water, '#3b3934'),
      flame: solidMaterial(water, '#1a1408'),
      button: solidMaterial(water, '#5a5546'),
      stones: Array.from({ length: 8 }, () => solidMaterial(water, L.stoneColor)),
      beam: beamMaterial(water, 0, LH.color, LH.width, LH.height, LH.fogLeft),
      glow: beamMaterial(water, 1, LH.color, 2.6, 2.6, LH.fogLeft),
    }),
    [water, L, LH],
  )
  useEffect(
    () => () => {
      for (const g of Object.values(parts)) g.dispose()
      for (const m of [mats.post, mats.flame, mats.button, mats.beam, mats.glow, ...mats.stones]) m.dispose()
    },
    [parts, mats],
  )

  const stoneAt = useMemo(
    () =>
      Array.from({ length: 8 }, (_, k) => {
        const a = (-L.arcDegrees / 2 + (L.arcDegrees * k) / 7) * DEG
        return [Math.sin(a) * L.arcRadius, Math.cos(a) * L.arcRadius]
      }),
    [L],
  )
  const stoneRefs = useRef([])
  const buttonRef = useRef()
  const stonesGroup = useRef()
  const fx = useRef({ level: 0, blue: 0, flashUntil: -1, flashMask: null, hover: Array(8).fill(false), hoverButton: false, now: 0 })

  // press a stone: the rules decide; a match chimes, flashes and saves
  useEffect(() => {
    const pressStone = (k) => {
      const before = game.current
      const r = press(before, k)
      if (r.state === before) return
      game.current = r.state
      if (!r.events.includes('match')) return
      const layer = r.events[r.events.length - 1]
      const lit = before.stones.slice()
      lit[k] = !lit[k]
      fx.current.flashMask = lit
      fx.current.flashUntil = fx.current.now + L.flashSeconds
      chime(L.chime)
      updateProgress((p) => {
        let q = finishLayer(p, ID, layer)
        if (layer === 'prove') q = addCodex(q, CODEX_ENTRY)
        if (layer === 'master') q = addGems(q, 1)
        return q
      })
      if (layer === 'prove') show.current = { start: null, pending: true, notBefore: fx.current.now + L.masterPauseSeconds }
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
          game.current = replayMaster(game.current)
          show.current = { start: null, pending: true, notBefore: fx.current.now + 0.5 }
        },
        hover: (on) => (fx.current.hoverButton = on),
      }),
    )
    return () => offs.forEach((off) => off())
  }, [L])

  const gold = useMemo(() => new Color(LH.color), [LH])
  const blue = useMemo(() => new Color(LH.startColor), [LH])
  const lit = useMemo(() => new Color(L.litColor), [L])
  const tmp = useMemo(() => new Color(), [])

  useFrame((state, dt) => {
    const f = fx.current
    const now = state.clock.elapsedTime + pace.drift // never wraps (so a showing can't jump)
    f.now = now
    const g = game.current
    const seq = sequenceOf(g, { learn: L.learnBeats, prove: L.proveBeats, master: L.masterBeats })
    const slot = L.beatSeconds * seq.beatsPerSlot
    const near = Math.hypot(live.x - sector.center.x, live.z - sector.center.z)
    // Master shows its pattern once, when you're there to see it, on a beat
    const sh = show.current
    if (!seq.loop && sh.pending && near < 30 && now >= sh.notBefore) {
      sh.start = (Math.ceil(now / L.beatSeconds) + 1) * L.beatSeconds
      sh.pending = false
    }
    const sig = seq.loop ? signalAt(seq, now / slot) : sh.start == null ? { light: 'off' } : signalAt(seq, (now - sh.start) / slot)
    const ease = 1 - Math.exp(-dt * 28)
    f.level += ((sig.light === 'off' ? 0 : 1) - f.level) * ease
    f.blue += ((sig.light === 'start' ? 1 : 0) - f.blue) * ease
    tmp.copy(gold).lerp(blue, f.blue)
    mats.beam.uniforms.uColor.value.copy(tmp)
    mats.beam.uniforms.uIntensity.value = LH.strength * (LH.darkGlow + (1 - LH.darkGlow) * f.level)
    mats.glow.uniforms.uColor.value.copy(tmp)
    mats.glow.uniforms.uIntensity.value = 0.08 + 0.7 * f.level
    mats.flame.uniforms.uEmissive.value.copy(tmp).multiplyScalar(0.12 + 1.5 * f.level)

    // the stones: only once the sector is solid, and only drawn near
    stonesGroup.current.visible = solid && near < config.performance.cheapRange
    if (!stonesGroup.current.visible) return
    const active = activeStones(g.layer)
    const flash = now < f.flashUntil ? (f.flashUntil - now) / L.flashSeconds : 0
    for (let k = 0; k < 8; k++) {
      const mesh = stoneRefs.current[k]
      const m = mats.stones[k]
      const awake = g.layer === 'done' || active.includes(k)
      const on = g.stones[k] ? 0.55 : 0
      const fl = flash > 0 && f.flashMask?.[k] ? flash * (0.6 + 0.4 * Math.sin(flash * 30)) : 0
      m.uniforms.uEmissive.value.copy(lit).multiplyScalar(on + fl * 1.2)
      m.uniforms.uHover.value = f.hover[k] && awake ? config.interact.hoverGlow : 0
      mesh.position.y = awake ? 0.08 : 0.0
    }
    buttonRef.current.visible = g.layer === 'master'
    mats.button.uniforms.uHover.value = f.hoverButton ? config.interact.hoverGlow : 0
    mats.button.uniforms.uEmissive.value.copy(blue).multiplyScalar(0.06 + 0.05 * Math.sin(now * 2.0943951)) // a faint pale glow, 3 s a breath
  })

  // the scene faces the Gate (+z toward it)
  const turn = Math.atan2(-sector.center.x, -sector.center.z)
  const h = L.postHeight
  return (
    <group position={[sector.center.x, 0, sector.center.z]} rotation={[0, turn, 0]}>
      <mesh geometry={parts.post} material={mats.post} />
      <mesh geometry={parts.base} material={mats.post} />
      <mesh geometry={parts.cap} material={mats.post} />
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} geometry={parts.bars} material={mats.post} position={[Math.cos(i * 1.5708 + 0.785) * 0.24, h + 0.29, Math.sin(i * 1.5708 + 0.785) * 0.24]} />
      ))}
      <mesh geometry={parts.flame} material={mats.flame} />
      <mesh geometry={parts.plane} material={mats.glow} position={[0, h + 0.27, 0]} renderOrder={44} frustumCulled={false} />
      {/* drawn before the Gate column (20) so a little of it shows through the clouds */}
      <mesh geometry={parts.plane} material={mats.beam} position={[0, h + 0.1, 0]} renderOrder={15} frustumCulled={false} />
      <group ref={stonesGroup} visible={solid}>
        {stoneAt.map(([x, z], k) => (
          <mesh key={k} ref={(m) => (stoneRefs.current[k] = m)} geometry={parts.stone} material={mats.stones[k]} position={[x, 0.08, z]} />
        ))}
        <mesh ref={buttonRef} geometry={parts.button} material={mats.button} position={[0.9, 0.07, 0.7]} />
      </group>
    </group>
  )
}
