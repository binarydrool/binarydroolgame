import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, PlaneGeometry, Skeleton, SkinnedMesh, Sphere, Vector3 } from 'three'
import config from '../game.config.js'
import { note } from '../engine/busy.js'
import { live } from '../engine/live.js'
import { whir } from '../engine/sound.js'
import { finalShot, shotOn } from '../levels/finale.js'
import { skinnedMaterial } from './switchboardMaterials.js'
import { beamMaterial } from './materials.js'
import { BONE, MODES, SPOSE, SPIDER_BONES, createSpider, spiderGait, stepSpider, warmSpider } from './spider.js'
import { buildSpider, spiderBones } from './spiderParts.js'

// (Run 22) THE SPIDER ROBOT in 3D, moved by its plain-JS walker (spider.js)
// every frame: ONE SkinnedMesh (the machine family's skinned look; drawn
// under the sand at the warm up, so its program and bone texture are made
// under the black). Its lenses' glint is a uniform (a little brighter while
// it watches you). (Run 24) A harmless spy: it keeps its distance, peeks at
// you from cover, goes still while you look at it and scuttles off as you
// come near (no laser, no lives, no riding, no map markers). It pauses only
// for the big map and the Codex, and is hidden in the final shot and when
// the dev panel switches it off. A soft servo whir at its steps near you.
// ?perf's spider line reads live.spider (its mode, how far from you).
// (Run 26) Its lenses' glow: one small soft cold blue sprite in front of its
// head (materials.js beamMaterial, the laser's hit glow's program: nothing
// new to build, no light slot), seeing the fog thinner so it reads in the
// dark from 40 m, brighter while it watches you. It lurks beyond the big
// jester (live.jester, written by Critters.jsx).
// Nothing made per frame.
export default function Spider({ water }) {
  const rig = useMemo(() => {
    const bones = spiderBones()
    const mat = skinnedMaterial(water)
    const L = config.spider.look
    mat.uniforms.uEye.value.set(L.eye).multiplyScalar(L.eyeGlow)
    const mesh = new SkinnedMesh(buildSpider(bones), mat)
    mesh.add(bones[BONE.root])
    mesh.updateMatrixWorld(true)
    mesh.bind(new Skeleton(bones))
    mesh.boundingSphere = new Sphere(new Vector3(0, 0.6, 0), 1.9)
    mesh.position.set(0, -50, 0) // (drawn under the sand at the warm up)
    return { bones, mat, mesh, eye: new Color(L.eye).multiplyScalar(L.eyeGlow) }
  }, [water])
  useEffect(
    () => () => {
      rig.mesh.geometry.dispose()
      rig.mesh.skeleton.dispose()
      rig.mat.dispose()
    },
    [rig],
  )
  // (Run 26) its lenses' glow
  const glow = useMemo(() => {
    const G = config.spider.lensGlow
    return { geo: new PlaneGeometry(1, 1), mat: beamMaterial(water, 1, G.color, G.size, G.size, G.fogLeft), mesh: null }
  }, [water])
  useEffect(
    () => () => {
      glow.geo.dispose()
      glow.mat.dispose()
    },
    [glow],
  )
  const st = useMemo(() => ({ s: createSpider(), pose: new Float32Array(SPOSE.length), warmed: false, dir: new Vector3() }), [])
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
    // where you look (the camera: a close view's too), on the sand
    const cam = state.camera
    cam.getWorldDirection(st.dir)
    const h = Math.hypot(st.dir.x, st.dir.z)
    if (h > 1e-4) {
      s.lx = st.dir.x / h
      s.lz = st.dir.z / h
    }
    s.on = live.spiderOn ? 1 : 0
    s.jx = live.jester.x // (Run 26) the big jester: it lurks beyond him
    s.jz = live.jester.z
    s.jOn = live.jester.on
    s.frozen = live.mapOpen || live.codexOpen || shot ? 1 : 0 // (a pause only)
    stepSpider(s, live.blockers)
    const m = rig.mesh
    const near = s.shown === 1 && s.pd < config.spider.drawRange
    m.visible = near && !shot
    if (glow.mesh) glow.mesh.visible = m.visible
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
      rig.mat.uniforms.uEye.value.copy(rig.eye).multiplyScalar(P[SPOSE.glow])
      // (Run 26) its lenses' soft glow, in front of its head (brighter while it watches you)
      const G = config.spider.lensGlow
      if (glow.mesh) glow.mesh.position.set(s.eyeX, s.eyeY, s.eyeZ)
      glow.mat.uniforms.uIntensity.value = G.strength * (1 + (G.watch - 1) * s.watchK)
      // its servo whir at each step, near you
      const W = config.spider.whir
      if (s.step === 1 && s.frozen === 0 && s.pd < W.reach) whir(W.volume * (1 - s.pd / W.reach))
    }
    // for ?perf
    const sp = live.spider
    sp.state = s.on === 0 ? 'off' : s.frozen === 1 ? 'paused' : s.shown === 0 ? 'hidden' : s.still === 1 ? 'still' : MODES[s.mode]
    sp.dist = s.pd
    note('world: the spider', performance.now() - t0)
  })
  return (
    <>
      <primitive object={rig.mesh} />
      <mesh ref={(o) => (glow.mesh = o)} geometry={glow.geo} material={glow.mat} visible={false} frustumCulled={false} renderOrder={49} />
    </>
  )
}
