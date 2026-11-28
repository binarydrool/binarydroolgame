import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BoxGeometry, Color, Mesh, Skeleton, SkinnedMesh, Sphere, Vector3 } from 'three'
import config from '../game.config.js'
import { note } from '../engine/busy.js'
import { lifeEvent, live } from '../engine/live.js'
import { lockTone, whir, zap } from '../engine/sound.js'
import { finalShot, shotOn } from '../levels/finale.js'
import { crewCount, loseLife, refillLives, rideSpider } from '../progress/progress.js'
import { registerCheat } from '../dev/cheats.js'
import { getProgress, updateProgress } from '../progress/store.js'
import { START } from '../sectors/start.js'
import { freeSpot } from '../sectors/jump.js'
import { skinnedMaterial } from './switchboardMaterials.js'
import { LIGHT_UNIFORMS } from './lights.js'
import { sandInto } from './drifts.js'
import { addUsable } from './usables.js'
import { BONE, SPOSE, SPIDER_BONES, createSpider, spiderAway, spiderGait, spiderToYou, stepSpider, warmSpider } from './spider.js'
import { buildSpider, laserGeometry, spiderBones, spiderLaserMaterial } from './spiderParts.js'

// (Run 22) THE SPIDER ROBOT in 3D, moved by its plain-JS walker (spider.js)
// every frame: ONE SkinnedMesh (the machine family's skinned look; drawn
// under the sand at the warm up, so its program and bone texture are made
// under the black) and ONE small additive draw for its laser. Its lenses'
// glint is a uniform. (Run 23) It never freezes in a close view or a hint
// card: it keeps hunting you; only the big map and the Codex pause it
// (laser and all); hidden in the final shot. Its laser lock takes a life
// (a zap, a short red flash at the screen's edge, one brass bulb dark:
// codex/Lives.jsx, the lock's red glow and rising tone before it) and it
// backs off far away; all 3 lost: the screen dims, you are set back at the
// start (your progress kept, the bulbs refilled). All 7 jesters: TAME (its
// lenses a calm white): the dot on it within spider.tame.reach, E or a
// click, and you ride it (live.ride; Player.jsx puts your eyes on it); E
// again sets you down beside it. Where it is goes to live.spider (the
// maps). A soft servo whir at its steps near you. Nothing made per frame.
const AIM_GEO = new BoxGeometry(2.2, 1.2, 2.2).translate(0, 0.6, 0) // (its aim box: never drawn)
const LOCK_STEPS = config.spider.lock.glow.steps

export default function Spider({ progress, water }) {
  const rig = useMemo(() => {
    const bones = spiderBones()
    const mat = skinnedMaterial(water)
    const L = config.spider.look
    mat.uniforms.uEye.value.set(L.eye).multiplyScalar(L.eyeGlow)
    mat.uniforms.uEmitter.value = new Color(config.spider.laser.color).multiplyScalar(1.6)
    const mesh = new SkinnedMesh(buildSpider(bones), mat)
    mesh.add(bones[BONE.root])
    mesh.updateMatrixWorld(true)
    mesh.bind(new Skeleton(bones))
    mesh.boundingSphere = new Sphere(new Vector3(0, 0.6, 0), 1.9)
    mesh.position.set(0, -50, 0) // (drawn under the sand at the warm up)
    const laser = spiderLaserMaterial(water, LIGHT_UNIFORMS.uWorldTime)
    const aim = new Mesh(AIM_GEO)
    aim.visible = false
    const T = config.spider.tame
    return { bones, mat, mesh, laser, laserGeo: laserGeometry(), aim, eye: new Color(L.eye).multiplyScalar(L.eyeGlow), calm: new Color(T.eye).multiplyScalar(T.eyeGlow) }
  }, [water])
  useEffect(
    () => () => {
      rig.mesh.geometry.dispose()
      rig.mesh.skeleton.dispose()
      rig.mat.dispose()
      rig.laser.dispose()
      rig.laserGeo.dispose()
    },
    [rig],
  )
  const st = useMemo(() => {
    const s = createSpider()
    s.dwarfs = crewCount(getProgress())
    return { s, pose: new Float32Array(SPOSE.length), resetT: 0, warmed: false, you: { x: 0.5, z: 0.5, y: 0.5 }, lockStep: 0 }
  }, [])
  // the little jesters collected: its sensors (all 7: tame)
  const crew = crewCount(progress)
  useEffect(() => {
    st.s.dwarfs = crew
    if (crew < 7 && live.ride.on) {
      // (a reset while riding: you are on foot again)
      live.ride.on = false
      st.s.ridden = 0
    }
  }, [crew, st])
  // (Run 23) TAME: you climb on (the dot on it within spider.tame.reach, E or a click)
  useEffect(() => {
    const mount = () => {
      live.ride.on = true
      live.ride.off = false
      live.ride.x = st.s.x
      live.ride.z = st.s.z
      live.ride.y = st.s.y
      st.s.ridden = 1
      st.s.v[0] = 0
      updateProgress(rideSpider) // (only that you once rode it: the walkthrough's last step; the ride itself is never saved)
    }
    const offs = [
      addUsable({
        object: rig.aim,
        reach: config.spider.tame.reach,
        enabled: () => st.s.tame === 1 && rig.mesh.visible && !live.ride.on && !live.reading && !live.flight && live.alt < 0.05,
        use: mount,
        hover: () => {},
      }),
      // (Run 23) the walkthrough climbs on as you would
      registerCheat('spider', { use: () => st.s.tame === 1 && !live.ride.on && mount(), plan: () => [{ pick: 0 }], solved: () => live.ride.on }),
    ]
    return () => offs.forEach((f) => f())
  }, [rig, st])
  const laserMesh = useRef()
  useFrame((state, dt) => {
    const t0 = performance.now()
    const s = st.s
    if (!st.warmed) {
      st.warmed = true
      warmSpider(live.blockers) // (its rare branches once, under the black)
    }
    const shot = shotOn(finalShot)
    s.dt = dt
    s.now = state.clock.elapsedTime
    s.px = live.x
    s.pz = live.z
    s.pyaw = live.yaw
    const you = st.you
    you.x = live.x
    you.z = live.z
    sandInto(you)
    s.py = you.y + live.alt
    s.on = live.spiderOn && !live.walkthrough ? 1 : 0
    // (Run 23) a pause only: the big map, the Codex, the final shot, the dim after the last life (never a close view or a hint card)
    s.frozen = live.mapOpen || live.codexOpen || shot || st.resetT > 0 ? 1 : 0
    if (live.spiderAway) {
      live.spiderAway = false
      s.px = START.x
      s.pz = START.z
      s.pyaw = START.yaw
      spiderAway(s, live.blockers)
    }
    if (live.spiderTo) {
      // (Run 23) the walkthrough's ride: it waits there for you
      s.x = live.spiderTo.x
      s.z = live.spiderTo.z
      s.ox = s.x
      s.oz = s.z
      s.tx = s.x
      s.tz = s.z
      s.feetOk = 0
      s.v[0] = 0
      live.spiderTo = null
    }
    if (live.spiderToMe) {
      live.spiderToMe = false
      live.spiderOn = true
      s.on = 1
      spiderToYou(s, live.blockers)
    }
    // riding: your keys steer it
    const R = live.ride
    s.ridden = R.on && s.tame === 1 ? 1 : 0
    s.inF = R.f
    s.inB = R.b
    s.inL = R.l
    s.inR = R.r
    s.inFast = R.fast
    if (s.ridden === 1) s.pyaw = R.yaw
    stepSpider(s, live.blockers)
    if (R.on) {
      R.x = s.x
      R.z = s.z
      R.y = s.y
      R.moving = s.v[0] > config.spider.ride.stopped ? 1 : 0
      if (R.off || s.ridden === 0) {
        // E: you get off beside it (a free spot to its side)
        const C = config.spider.ride
        const side = Math.cos(s.yaw) * C.offSide
        const q = freeSpot(s.x - side, s.z + Math.sin(s.yaw) * C.offSide, live.blockers)
        R.on = false
        R.off = false
        R.moving = 0
        s.ridden = 0
        live.teleport = { x: q.x, z: q.z, yaw: live.yaw }
      }
    }
    // its lock took a life (all 3: the screen dims, then back at the start)
    if (s.caught === 1) {
      zap(config.lives.zapVolume)
      updateProgress(loseLife)
      if (getProgress().lives <= 0) {
        st.resetT = config.lives.dimSeconds
        lifeEvent('dim')
      } else lifeEvent('hit')
    }
    if (st.resetT > 0) {
      st.resetT -= dt
      if (st.resetT <= 0) {
        st.resetT = 0
        live.teleport = { x: START.x, z: START.z, yaw: START.yaw }
        updateProgress(refillLives)
        s.px = START.x
        s.pz = START.z
        s.pyaw = START.yaw
        spiderAway(s, live.blockers)
        lifeEvent('back')
      }
    }
    // the lock's glow and tone (only when it changes a step)
    const K = config.spider.lock
    const lk = s.on === 1 && !shot ? s.lk[0] / K.seconds : 0
    const step = Math.round(lk * LOCK_STEPS)
    if (step !== st.lockStep) {
      st.lockStep = step
      lockTone(step / LOCK_STEPS, K.tone.from, K.tone.to, K.tone.volume)
    }
    const m = rig.mesh
    const near = s.shown === 1 && s.pd < config.spider.drawRange
    m.visible = near && !shot
    if (laserMesh.current) laserMesh.current.visible = m.visible
    rig.laser.uniforms.uOn.value = m.visible ? 1 : 0
    rig.aim.position.set(s.x, s.y, s.z)
    rig.aim.rotation.set(0, s.yaw, 0)
    rig.aim.updateMatrixWorld()
    if (!near) s.feetOk = 0
    if (m.visible) {
      spiderGait(s, st.pose)
      const P = st.pose
      m.position.set(s.x, s.y, s.z)
      m.rotation.set(0, s.yaw, 0)
      const B = rig.bones
      B[BONE.body].position.y = P[SPOSE.bodyY]
      for (let i = 0; i < SPIDER_BONES; i++) {
        if (i === BONE.root) continue
        B[i].rotation.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]) // (the legs: only their own angles; their rest places stay)
      }
      rig.mat.uniforms.uEye.value.copy(s.tame === 1 ? rig.calm : rig.eye).multiplyScalar(P[SPOSE.glow])
      const u = rig.laser.uniforms
      u.uA.value.set(s.laserX, s.laserY, s.laserZ)
      u.uB.value.set(s.dotX, s.dotY, s.dotZ)
      // its servo whir at each step, near you (riding: softer, it is under you)
      const W = config.spider.whir
      if (s.step === 1 && s.frozen === 0 && s.pd < W.reach) whir(W.volume * (1 - s.pd / W.reach) * (s.ridden === 1 ? 0.4 : 1))
    }
    // for ?perf and the maps
    const sp = live.spider
    sp.state = s.on === 0 ? 'off' : s.frozen === 1 ? 'paused' : MODES[s.mode]
    sp.speed = s.v[0]
    sp.dist = s.pd
    sp.sight = s.sight
    sp.catches = s.catches
    sp.x = s.x
    sp.z = s.z
    sp.yaw = s.yaw
    sp.shown = s.on === 1 && !shot ? 1 : 0
    sp.tame = s.tame
    sp.lock = lk
    sp.lockSeconds = s.lk[0]
    note('world: the spider', performance.now() - t0)
  })
  return (
    <>
      <primitive object={rig.mesh} />
      <primitive object={rig.aim} />
      <mesh ref={laserMesh} geometry={rig.laserGeo} material={rig.laser} frustumCulled={false} renderOrder={47} />
    </>
  )
}
// its modes (spider.js) for ?perf
const MODES = ['roaming', 'hunting', 'searching', 'aiming', 'tame', 'ridden']
