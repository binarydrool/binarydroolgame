import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, Skeleton, SkinnedMesh, Sphere, Vector3 } from 'three'
import config from '../game.config.js'
import { note } from '../engine/busy.js'
import { lifeEvent, live } from '../engine/live.js'
import { whir, zap } from '../engine/sound.js'
import { finalShot, shotOn } from '../levels/finale.js'
import { crewCount, loseLife, refillLives } from '../progress/progress.js'
import { getProgress, updateProgress } from '../progress/store.js'
import { getCard } from '../progress/hintCard.js'
import { START } from '../sectors/start.js'
import { skinnedMaterial } from './switchboardMaterials.js'
import { LIGHT_UNIFORMS } from './lights.js'
import { BONE, LEGS, SPOSE, SPIDER_BONES, createSpider, spiderAway, spiderGait, stepSpider, warmSpider } from './spider.js'
import { buildSpider, laserGeometry, spiderBones, spiderLaserMaterial } from './spiderParts.js'

// (Run 22) THE SPIDER ROBOT in 3D, moved by its plain-JS walker (spider.js)
// every frame: ONE SkinnedMesh (the machine family's skinned look; drawn
// under the sand at the warm up, so its program and bone texture are made
// under the black) and ONE small additive draw for its laser. Its lenses'
// glint is a uniform (dark as it powers down). It freezes (laser and all)
// while you are in a close view, the map, the Codex or a hint card; hidden
// in the final shot and once gone. It catches you: a zap, a short red flash
// at the screen's edge, one brass bulb dark (codex/Lives.jsx), and it backs
// off far away; all 3 lost: the screen dims, you are set back at the start
// (your progress kept, the bulbs refilled), the spider far away. A soft
// servo whir at its steps near you. Nothing made per frame.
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
    return { bones, mat, mesh, laser, laserGeo: laserGeometry(), eye: new Color(L.eye).multiplyScalar(L.eyeGlow) }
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
    s.gone = getProgress().spider?.gone ? 1 : 0
    return { s, pose: new Float32Array(SPOSE.length), resetT: 0, warmed: false }
  }, [])
  // the little jesters collected: its strength (and all 7: it powers down)
  useEffect(() => {
    const s = st.s
    s.dwarfs = crewCount(progress)
    // a fresh game (a reset): it is about again, far from you
    if (!progress.spider?.gone && s.gone === 1) {
      s.gone = 0
      s.down = 0
      s.downT = 0
      s.px = live.x
      s.pz = live.z
      s.pyaw = live.yaw
      spiderAway(s, live.blockers)
    }
  }, [progress, st])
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
    s.on = live.spiderOn ? 1 : 0
    s.frozen = live.reading || live.mapOpen || live.codexOpen || getCard() || shot || st.resetT > 0 ? 1 : 0
    if (live.spiderAway) {
      live.spiderAway = false
      s.px = START.x
      s.pz = START.z
      s.pyaw = START.yaw
      spiderAway(s, live.blockers)
    }
    stepSpider(s, live.blockers)
    // it caught you: a life lost (all 3: the screen dims, then back at the start)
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
    const m = rig.mesh
    const near = s.shown === 1 && s.pd < config.spider.drawRange
    m.visible = near && !shot
    if (laserMesh.current) laserMesh.current.visible = m.visible
    rig.laser.uniforms.uOn.value = m.visible && s.down === 0 ? 1 : 0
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
        if (i >= 3) {
          // the legs: only their own angles (their rest places stay)
          B[i].rotation.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])
        } else B[i].rotation.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])
      }
      rig.mat.uniforms.uEye.value.copy(rig.eye).multiplyScalar(P[SPOSE.glow])
      const u = rig.laser.uniforms
      u.uA.value.set(s.laserX, s.laserY, s.laserZ)
      u.uB.value.set(s.dotX, s.dotY, s.dotZ)
      // its servo whir at each step, near you
      const W = config.spider.whir
      if (s.step === 1 && s.frozen === 0 && s.pd < W.reach) whir(W.volume * (1 - s.pd / W.reach))
    }
    // for ?perf
    const sp = live.spider
    sp.state = s.on === 0 ? 'off' : s.gone === 1 ? 'gone' : s.down === 1 ? 'powering down' : s.frozen === 1 ? 'frozen' : s.mode === 1 ? 'hunting' : 'roaming'
    sp.speed = s.v[0]
    sp.dist = s.pd
    sp.sight = s.sight
    sp.catches = s.catches
    note('world: the spider', performance.now() - t0)
  })
  return (
    <>
      <primitive object={rig.mesh} />
      <mesh ref={laserMesh} geometry={rig.laserGeo} material={rig.laser} frustumCulled={false} renderOrder={47} />
    </>
  )
}
void LEGS
