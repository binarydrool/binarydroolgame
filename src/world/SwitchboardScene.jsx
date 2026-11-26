import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Color, Raycaster, Vector2 } from 'three'
import config from '../game.config.js'
import { pace } from '../engine/loop.js'
import { live, onReading, setReading } from '../engine/live.js'
import { chime, clack, click, success } from '../engine/sound.js'
import { CODEX_ENTRY, createSwitchboard, flip, replayMaster, sequenceOf, signalAt } from '../levels/switchboard.js'
import { switchboardLayout } from '../levels/layout.js'
import { surgePath } from '../sectors/surge.js'
import { addCodex, addGems, finishLayer, nextInChain } from '../progress/progress.js'
import { unveil, updateProgress, veil } from '../progress/store.js'
import { beamMaterial, signMaterial, solidMaterial } from './materials.js'
import { cableMaterial, orbMaterial, panelMaterial, surgeMaterial } from './switchboardMaterials.js'
import { buildCables, buildHits, buildLevers, buildPanel, buildSmall, buildSurge } from './switchboardParts.js'
import { addUsable } from './usables.js'
import { groundAt } from './ground.js'

// LEVEL 1, THE SWITCHBOARD, in 3D (its rules: levels/switchboard.js; where
// its pieces stand: levels/layout.js; its shapes: switchboardParts.js; its
// shaders: switchboardMaterials.js).
// A tall dark stone and brass relay panel on the sector's sand pad. On top,
// the LANTERN: a glass orb of swirling light that is also the LIGHTHOUSE
// (its tall beam shows from the Gate). It shows a byte on the Gate's
// heartbeat: a green blink, then yellow (1) and blue (0) slots. Its light
// falls on the sand, the panel and the man.
// Before you walk into the sector's hologram only the orb and its beam are
// here; then the panel turns solid out of the hologram.
// Look at the panel and press E (or click): the camera glides in close, the
// mouse is freed, and a click flips a lever (a heavy clack). Esc, E or a
// step glides back out. The carved sign on the panel's side reads like
// Run 5's sign. When the levers match: a rising chime, a lamp at the top
// lights, the orb locks green. After Learn the levers clack down together
// and Prove's byte starts. After Prove a surge of light runs out of the
// cables, along the seams to the next sector, and its hologram rises where
// it lands (the store's veil holds it back until then). After Master a gem
// rises out of the panel and floats to you.

const ID = 1 // sector 1 = level 1
const LAYERS = ['learn', 'prove', 'master']
const layerOf = (done) => (!done.learn ? 'learn' : !done.prove ? 'prove' : !done.master ? 'master' : 'done')
const DEG = Math.PI / 180
const smooth = (v) => {
  const t = Math.max(0, Math.min(1, v))
  return t * t * (3 - 2 * t)
}
// the flame's wobble: a fixed sum of waves (−1..1), never random
const flame = (t) => 0.55 * Math.sin(t * 11.3) + 0.3 * Math.sin(t * 17.9 + 1.3) + 0.15 * Math.sin(t * 29.1 + 0.4)
const showFor = (layer) => (layer === 'learn' || layer === 'prove' ? { start: null, pending: true, notBefore: 0 } : { start: null, pending: false })

export default function SwitchboardScene({ sector, sectors, progress, water }) {
  const B = config.switchboard
  const LH = config.lighthouse
  const P = B.panel
  const V = B.levers
  const O = B.orb
  const st = progress.sectors[ID]
  const solid = st.solid || st.state === 'solved'
  const solidRef = useRef(solid)
  solidRef.current = solid
  const doneRef = useRef(st.layers)
  doneRef.current = st.layers
  const gl = useThree((s) => s.gl)
  const camera = useThree((s) => s.camera)
  const timing = useMemo(() => ({ slot: { learn: B.learnBeats, prove: B.proveBeats, master: B.masterBeats }, pulse: B.pulseShare }), [B])

  // the puzzle, its sequence, and the current showing (seconds on the never-wrapping clock)
  const game = useRef(null)
  const seqRef = useRef(null)
  const show = useRef(null)
  const setGame = (g) => {
    game.current = g
    seqRef.current = sequenceOf(g, timing)
  }
  if (!game.current) {
    setGame(createSwitchboard(st.layers))
    show.current = showFor(game.current.layer)
  }

  const layout = useMemo(() => switchboardLayout(sector.center), [sector])
  // the next sector in the chain (where the surge runs); its place never changes
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const next = useMemo(() => sectors.find((s) => s.id === nextInChain(ID)), [])
  const path = useMemo(() => surgePath(layout.panel, sector, next, B.surge.step), [layout, sector, next, B])
  const geo = useMemo(() => ({ panel: buildPanel(layout), levers: buildLevers(layout), cables: buildCables(layout), surge: buildSurge(path), hits: buildHits(), ...buildSmall() }), [layout, path])
  const mats = useMemo(
    () => ({
      panel: panelMaterial(water),
      levers: panelMaterial(water, true),
      orb: orbMaterial(water),
      cable: cableMaterial(water),
      surge: surgeMaterial(water),
      sign: signMaterial(water),
      beam: beamMaterial(water, 0, LH.color, LH.width, LH.height, LH.fogLeft),
      halo: beamMaterial(water, 1, LH.color, B.haloSize, B.haloSize, LH.fogLeft),
      head: beamMaterial(water, 1, B.surge.color, 2.2, 2.2, B.surge.fogLeft),
      gem: solidMaterial(water, B.gem.color),
    }),
    [water, LH, B],
  )
  useEffect(
    () => () => {
      for (const g of Object.values(geo)) if (g.dispose) g.dispose()
      geo.hits.lever.dispose()
      geo.hits.button.dispose()
      for (const m of Object.values(mats)) m.dispose()
    },
    [geo, mats],
  )

  // the panel: you and the camera walk around it, not through it (four circles along it)
  useEffect(() => {
    const bs = layout.blockers.map((b) => ({ x: b.x, z: b.z, r: b.r, h: P.pillarHeight + 0.4 }))
    live.blockers.push(...bs)
    return () => {
      for (const b of bs) {
        const i = live.blockers.indexOf(b)
        if (i >= 0) live.blockers.splice(i, 1)
      }
    }
  }, [layout, P])

  const body = useRef()
  const panelRef = useRef()
  const cablesRef = useRef()
  const signRef = useRef()
  const hitRefs = useRef([])
  const buttonHit = useRef()
  const surgeRef = useRef()
  const headRef = useRef()
  const gemRef = useRef()
  const up = V.angle * DEG
  const fx = useRef({
    now: 0,
    level: 0,
    color: 'one',
    dissolve: solid ? 1 : 0,
    target: Array(8).fill(false), // what each lever shows (it can lag the rules a moment: they clack down together)
    anim: Array.from({ length: 8 }, () => ({ from: -up, to: -up, t0: -1e9 })),
    ang: Array(8).fill(-up),
    downAt: null,
    holdUntil: -1e9,
    lampAt: [-1e9, -1e9, -1e9],
    buttonAt: 0,
    stepBackAt: null,
    surge: null,
    gem: null,
    hoverPanel: false,
    hoverSign: false,
    hoverLever: -1,
    hoverButton: false,
  })

  // the save changed from outside (?dev reset or solve): start again from it
  useEffect(() => {
    if (layerOf(st.layers) === game.current.layer) return
    setGame(createSwitchboard(st.layers))
    show.current = showFor(game.current.layer)
    const f = fx.current
    f.target.fill(false)
    f.anim.forEach((a) => Object.assign(a, { from: -up, to: -up, t0: -1e9 }))
    f.downAt = null
    f.holdUntil = -1e9
    f.buttonAt = 0
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [st.layers])

  // the levers, the button, the panel's close view and the sign
  useEffect(() => {
    const f = fx.current
    const beat = B.beatSeconds
    const swing = (k, isUp, t0) => {
      f.anim[k] = { from: f.ang[k], to: isUp ? up : -up, t0 }
      f.target[k] = isUp
    }
    const flipLever = (k) => {
      const before = game.current
      const r = flip(before, k)
      if (r.state === before) return
      const now = f.now
      swing(k, !before.switches[k], now)
      clack(V.clackVolume, V.flipSeconds)
      setGame(r.state)
      if (!r.events.includes('match')) return
      // a layer is done: it lands, the chime rises, a lamp lights, the orb locks green
      const layer = r.events[r.events.length - 1]
      const landed = now + V.flipSeconds
      f.holdUntil = landed + B.holdBeats * beat
      f.lampAt[LAYERS.indexOf(layer)] = landed
      success(B.chime, V.flipSeconds)
      if (layer === 'learn') {
        f.downAt = landed + B.downDelay
        show.current = { start: null, pending: true, notBefore: f.holdUntil + B.nextAfterBeats * beat }
      } else if (layer === 'prove') {
        f.downAt = landed + B.downDelay
        show.current = { start: null, pending: false } // Master waits for its button
        f.buttonAt = Infinity // ...which glows once the surge has landed
        f.surge = { t0: landed + B.surge.delay, landed: false }
        if (B.stepBackAfterProve > 0) f.stepBackAt = now + B.stepBackAfterProve
        if (next) veil(next.id) // the next sector looks locked until the surge reaches it
      } else if (layer === 'master') {
        show.current = { start: null, pending: false }
        f.gem = { t0: landed + 0.3 }
      }
      updateProgress((p) => {
        let q = finishLayer(p, ID, layer)
        if (layer === 'prove') q = addCodex(q, CODEX_ENTRY)
        if (layer === 'master') q = addGems(q, 1)
        return q
      })
    }
    const pressButton = () => {
      if (game.current.layer !== 'master' || f.now < f.buttonAt) return
      setGame(replayMaster(game.current))
      show.current = { start: Math.ceil((f.now + 0.35) / beat) * beat, pending: false }
      click(0.25)
    }

    const offs = []
    // the panel: E or a click glides the camera in close and frees the mouse
    offs.push(
      addUsable({
        object: panelRef.current,
        enabled: () => solidRef.current && f.dissolve >= 1 && !live.reading,
        use: () => {
          const face = P.depth / 2
          const cam = layout.toWorld(0, face + B.view.distance)
          const at = layout.toWorld(0, face)
          const y0 = layout.panel.y
          setReading({ x: cam.x, y: y0 + B.view.height, z: cam.z, lookX: at.x, lookY: y0 + B.view.lookHeight, lookZ: at.z, free: true, owner: 'switchboard', seconds: B.view.seconds, since: performance.now() })
          if (document.pointerLockElement) document.exitPointerLock?.()
        },
        hover: (on) => (f.hoverPanel = on),
      }),
    )
    // the sign: E or a click eases the camera in to read it; E, a click or Esc eases back
    offs.push(
      addUsable({
        object: signRef.current,
        enabled: () => solidRef.current && f.dissolve >= 1,
        use: () => {
          if (live.reading) {
            setReading(null)
            return
          }
          const S = B.sign
          const out = layout.toWorld(P.width / 2 + S.depth + S.readDistance, 0)
          const at = layout.toWorld(P.width / 2 + S.depth, 0)
          const y = layout.panel.y + S.height
          setReading({ x: out.x, y: y + 0.03, z: out.z, lookX: at.x, lookY: y, lookZ: at.z, owner: 'sign', seconds: S.readSeconds, since: performance.now() })
        },
        hover: (on) => (f.hoverSign = on),
      }),
    )

    // the close view: the mouse points; a click flips the lever under it
    const el = gl.domElement
    const ray = new Raycaster()
    const ndc = new Vector2()
    const inView = () => live.reading?.owner === 'switchboard' && !document.pointerLockElement
    const pick = (e) => {
      const r = el.getBoundingClientRect()
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
      ray.setFromCamera(ndc, camera)
      let best = null
      let bd = Infinity
      hitRefs.current.forEach((m, k) => {
        const h = m && ray.intersectObject(m, false)[0]
        if (h && h.distance < bd) {
          bd = h.distance
          best = k
        }
      })
      if (game.current.layer === 'master' && f.now >= f.buttonAt) {
        const h = ray.intersectObject(buttonHit.current, false)[0]
        if (h && h.distance < bd) best = 'button'
      }
      return best
    }
    const onMove = (e) => {
      if (!inView()) return
      const b = pick(e)
      f.hoverLever = typeof b === 'number' ? b : -1
      f.hoverButton = b === 'button'
      el.style.cursor = b == null ? '' : 'pointer'
    }
    const onDown = (e) => {
      if (e.button !== 0 || !inView()) return
      if (performance.now() - live.reading.since < B.view.clickDelay * 1000) return // the click that brought you here
      const b = pick(e)
      if (b === 'button') pressButton()
      else if (b != null) flipLever(b)
    }
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerdown', onDown)
    offs.push(
      onReading((r) => {
        if (r?.owner === 'switchboard') return
        f.hoverLever = -1
        f.hoverButton = false
        el.style.cursor = ''
      }),
    )
    return () => {
      offs.forEach((off) => off())
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerdown', onDown)
      el.style.cursor = ''
      if (live.reading?.owner === 'switchboard' || live.reading?.owner === 'sign') setReading(null)
      unveil()
    }
  }, [B, P, V, gl, camera, layout, next, up])

  const colors = useMemo(() => ({ one: new Color(B.oneColor), zero: new Color(B.zeroColor), start: new Color(B.startColor), rest: new Color(B.restColor) }), [B])
  const lampC = useMemo(() => new Color(B.lamps.color), [B])
  const buttonC = useMemo(() => new Color(B.button.color), [B])
  const tmp = useMemo(() => new Color(), [])
  const orbAt = useMemo(() => {
    const w = layout.toWorld(0, O.out)
    return { x: w.x, y: layout.panel.y + O.height, z: w.z }
  }, [layout, O])
  mats.orb.uniforms.uCenter.value = [orbAt.x, orbAt.y, orbAt.z]
  mats.gem.uniforms.uEmissive.value.set(B.gem.color).multiplyScalar(1.4)
  // where the gem starts (the panel's top) and where it hangs before it flies
  const gemFrom = useMemo(() => ({ ...layout.toWorld(0, P.depth / 2 + 0.05), y: layout.panel.y + P.height - 0.1 }), [layout, P])
  const gemUp = useMemo(() => ({ ...layout.toWorld(0, P.depth / 2 + 0.6), y: layout.panel.y + P.height + 0.7 }), [layout, P])

  useFrame((state, dt) => {
    const f = fx.current
    const now = state.clock.elapsedTime + pace.drift // never wraps (so a showing can't jump)
    f.now = now
    const g = game.current
    const seq = seqRef.current
    const beat = B.beatSeconds
    const near = Math.hypot(live.x - sector.center.x, live.z - sector.center.z)

    // the orb's light: locked green after a match, a showing, a dark wait, or rest
    const sh = show.current
    if (sh.pending && now >= sh.notBefore) {
      sh.start = Math.ceil(now / beat) * beat
      sh.pending = false
    }
    let light
    if (now < f.holdUntil) light = 'start'
    else if (sh.start != null && now >= sh.start) light = signalAt(seq, (now - sh.start) / beat).light
    else if (sh.start != null || sh.pending) light = 'dark'
    else light = 'rest'
    const lit = light === 'start' || light === 'one' || light === 'zero'
    // the color changes only when a new one lights (never inside a slot)
    if (lit || light === 'rest') f.color = light
    const k = 1 - Math.exp((-3 * dt) / Math.max(0.01, B.edgeSeconds))
    f.level += ((lit ? 1 : light === 'rest' ? B.restLevel : 0) - f.level) * k
    const boost = f.color === 'zero' ? B.zeroBoost : f.color === 'start' ? B.startBoost : 1
    const wob = 1 + O.flicker * flame(now * O.flickerSpeed)
    tmp.copy(colors[f.color])
    mats.orb.uniforms.uColor.value.copy(tmp)
    mats.orb.uniforms.uLevel.value = f.level * boost * wob
    mats.beam.uniforms.uColor.value.copy(tmp)
    mats.beam.uniforms.uIntensity.value = LH.strength * (LH.darkGlow + (1 - LH.darkGlow) * f.level * boost) * wob
    mats.halo.uniforms.uColor.value.copy(tmp)
    mats.halo.uniforms.uIntensity.value = (0.1 + 1.1 * f.level * boost) * wob
    // its light on the sand, the panel and you
    water.uLampPos.value.set(orbAt.x, orbAt.y, orbAt.z)
    water.uLampColor.value.copy(tmp).multiplyScalar((B.darkLight + (B.lampLight * boost - B.darkLight) * f.level) * wob)

    // turning solid out of the hologram; the machine is drawn only near
    f.dissolve = solid ? Math.min(1, f.dissolve + dt / Math.max(0.1, config.hologram.solidSeconds)) : 0
    body.current.visible = f.dissolve > 0 && near < config.performance.cheapRange
    mats.panel.uniforms.uDissolve.value = f.dissolve * 1.05
    mats.levers.uniforms.uDissolve.value = f.dissolve * 1.05
    cablesRef.current.visible = f.dissolve >= 1
    signRef.current.visible = f.dissolve >= 1

    if (body.current.visible) {
      // the levers: they start slow (heavy), snap over and rebound a little
      if (f.downAt != null && now >= f.downAt) {
        let n = 0
        for (let i = 0; i < 8; i++) {
          if (!f.target[i]) continue
          f.anim[i] = { from: f.ang[i], to: -up, t0: now }
          f.target[i] = false
          n++
        }
        if (n) clack(V.clackVolume, V.flipSeconds, n)
        f.downAt = null
      }
      const angles = mats.levers.uniforms.uAngle.value
      for (let i = 0; i < 8; i++) {
        const a = f.anim[i]
        const p = (now - a.t0) / Math.max(0.01, V.flipSeconds)
        let ang
        if (p <= 0) ang = a.from
        else if (p < 1) ang = a.from + (a.to - a.from) * Math.pow(p, 2.2)
        else {
          const t = (p - 1) * V.flipSeconds
          const bs = Math.max(0.01, V.bounceSeconds)
          ang = t < bs * 1.5 ? a.to - (a.to - a.from) * V.bounce * Math.sin((t / bs) * Math.PI * 2) * Math.exp((-4 * t) / bs) : a.to
        }
        f.ang[i] = ang
        angles[i] = ang
      }
      mats.levers.uniforms.uHoverLever.value = live.reading?.owner === 'switchboard' ? f.hoverLever : -1
      mats.panel.uniforms.uHover.value = f.hoverPanel && !live.reading ? config.interact.hoverGlow : 0
      mats.sign.uniforms.uHover.value = f.hoverSign && !live.reading ? config.interact.hoverGlow : 0
      // the three lamps: one lights for each layer done (flaring as it lights)
      const done = doneRef.current
      for (let i = 0; i < 3; i++) {
        const on = !!done[LAYERS[i]] && now >= f.lampAt[i]
        const flare = Math.max(0, 1 - (now - f.lampAt[i]) / Math.max(0.1, B.lamps.flareSeconds))
        mats.panel.uniforms.uLamps.value[i].copy(lampC).multiplyScalar(on ? B.lamps.glow * (1 + 1.5 * flare) : 0)
      }
      // Master's button: a soft breathing glow while it waits for you
      const ready = g.layer === 'master' && now >= f.buttonAt
      const breath = 0.5 + 0.5 * Math.sin((now / Math.max(0.1, B.button.breathSeconds)) * Math.PI * 2)
      mats.panel.uniforms.uButton.value.copy(buttonC).multiplyScalar(ready ? B.button.glow * (0.35 + 0.65 * breath) * (f.hoverButton ? 1.6 : 1) : 0)
    }

    // after Prove, glide back out of the close view so you see the surge
    if (f.stepBackAt != null && now >= f.stepBackAt) {
      f.stepBackAt = null
      if (live.reading?.owner === 'switchboard') {
        setReading(null)
        live.lockMouse?.()
      }
    }

    // the surge: out of the cables, along the seams, to the next sector
    const su = f.surge
    if (su) {
      const U = B.surge
      const t = now - su.t0
      const head = t * U.speed
      const fade = head < path.length ? 1 : Math.max(0, 1 - (t - path.length / U.speed) / Math.max(0.1, U.fade))
      mats.cable.uniforms.uSurge.value = t >= 0 && head < config.switchboard.cables.length + U.tail ? head : -1
      surgeRef.current.visible = t >= 0 && fade > 0
      headRef.current.visible = t >= 0 && head < path.length
      mats.surge.uniforms.uHead.value = head
      mats.surge.uniforms.uFade.value = fade
      if (headRef.current.visible) {
        const p = pointAlong(path, head)
        headRef.current.position.set(p.x, p.y + 0.45, p.z)
        mats.head.uniforms.uIntensity.value = 1.3
      }
      if (!su.landed && head >= path.length) {
        su.landed = true
        unveil() // the next sector's hologram rises right here, and it pulses on the map
        f.buttonAt = now + B.buttonAfterSeconds
        chime(B.chime * 0.5)
      }
      if (su.landed && fade <= 0) {
        f.surge = null
        mats.cable.uniforms.uSurge.value = -1
      }
    }

    // the gem from Master: up out of the panel, then to you
    const gm = f.gem
    if (gm) {
      const G = B.gem
      const t = now - gm.t0
      const m = gemRef.current
      m.visible = t >= 0
      if (t >= G.riseSeconds + G.flySeconds) {
        m.visible = false
        f.gem = null
        chime(B.chime * 0.4)
      } else if (t >= 0) {
        let x, y, z, s
        if (t < G.riseSeconds) {
          const e = smooth(t / G.riseSeconds)
          x = gemFrom.x + (gemUp.x - gemFrom.x) * e
          y = gemFrom.y + (gemUp.y - gemFrom.y) * e
          z = gemFrom.z + (gemUp.z - gemFrom.z) * e
          s = 0.3 + 0.7 * e
        } else {
          const e = smooth((t - G.riseSeconds) / G.flySeconds)
          const man = live.man
          x = gemUp.x + (man.x - gemUp.x) * e
          y = gemUp.y + (man.y + 1.25 - gemUp.y) * e + Math.sin(e * Math.PI) * 0.5
          z = gemUp.z + (man.z - gemUp.z) * e
          s = 1 - smooth((e - 0.7) / 0.3)
        }
        m.position.set(x, y, z)
        m.rotation.y = now * 3
        m.scale.setScalar(Math.max(0.001, s))
      }
    }
  })

  // the scene faces the Gate (+z toward it); it stands on the sand pad (layout.js)
  const y0 = layout.panel.y
  const face = P.depth / 2
  return (
    <>
      <group position={[sector.center.x, y0, sector.center.z]} rotation={[0, layout.turn, 0]}>
        <group ref={body} visible={solid}>
          <mesh ref={panelRef} geometry={geo.panel} material={mats.panel} />
          <mesh geometry={geo.levers} material={mats.levers} />
          <mesh ref={cablesRef} geometry={geo.cables} material={mats.cable} />
          <mesh ref={signRef} geometry={geo.sign} material={mats.sign} position={[layout.sign.lx, layout.sign.ly, layout.sign.lz]} rotation={[0, Math.PI / 2, 0]} />
          {layout.levers.map((lv, k) => (
            <mesh key={k} ref={(m) => (hitRefs.current[k] = m)} geometry={geo.hits.lever} position={[lv.lx, V.height, face + 0.03]} visible={false} />
          ))}
          <mesh ref={buttonHit} geometry={geo.hits.button} position={[0, B.button.height, face]} visible={false} />
        </group>
        <mesh geometry={geo.orb} material={mats.orb} position={[0, O.height, O.out]} />
        <mesh geometry={geo.plane} material={mats.halo} position={[0, O.height, O.out]} renderOrder={44} frustumCulled={false} />
        {/* drawn before the Gate column (20) so a little of it shows through the clouds */}
        <mesh geometry={geo.plane} material={mats.beam} position={[0, O.height + O.radius * 0.6, O.out]} renderOrder={15} frustumCulled={false} />
      </group>
      <mesh ref={surgeRef} geometry={geo.surge} material={mats.surge} visible={false} frustumCulled={false} renderOrder={46} />
      <mesh ref={headRef} geometry={geo.plane} material={mats.head} visible={false} frustumCulled={false} renderOrder={47} />
      <mesh ref={gemRef} geometry={geo.gem} material={mats.gem} visible={false} />
    </>
  )
}

// The point `d` meters along the surge's path (on the sand).
function pointAlong(path, d) {
  const pts = path.points
  let lo = 0
  let hi = pts.length - 1
  if (d <= 0) return withY(pts[0])
  if (d >= pts[hi].s) return withY(pts[hi])
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (pts[mid].s < d) lo = mid
    else hi = mid
  }
  const a = pts[lo]
  const b = pts[hi]
  const u = (d - a.s) / Math.max(1e-6, b.s - a.s)
  return withY({ x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u })
}
const withY = (p) => ({ x: p.x, z: p.z, y: groundAt(p.x, p.z) })
