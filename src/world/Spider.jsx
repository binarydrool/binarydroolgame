import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, PlaneGeometry, Skeleton, SkinnedMesh, Sphere, Vector3 } from 'three'
import config from '../game.config.js'
import { note } from '../engine/busy.js'
import { live } from '../engine/live.js'
import { finalShot, shotOn } from '../levels/finale.js'
import { skinnedMaterial } from './switchboardMaterials.js'
import { beamMaterial } from './materials.js'
import { beamLook, laserGeometry, laserMaterial } from './Laser.jsx'
import { FENCED, fenceBlockers, fenceShut } from '../levels/gates/fences.js'
import { BONE, MODES, SPOSE, SPIDER_BONES, buildSpiderPlan, createBeam, createSpider, createSpiderPlan, resetLead, spiderBeam, spiderGait, stepSpider, viewHalf, warmSpider } from './spider.js'
import { createWay } from './pockets.js'
import { buildSpider, spiderBones } from './spiderParts.js'

// (Run 22) THE SPIDER ROBOT in 3D, moved by its plain-JS walker (spider.js)
// every frame: ONE SkinnedMesh (the machine family's skinned look; drawn
// under the sand at the warm up, so its program and bone texture are made
// under the black). Its lenses' glint is a uniform (a little brighter while
// it watches you). (Run 24) A harmless spy: it keeps its distance, peeks at
// you from cover, goes still while you look at it and scuttles off as you
// come near (no map markers). It pauses only
// for the big map and the Codex, and is hidden in the final shot and when
// the dev panel switches it off. (Run 28) It is silent: it makes no sound at all.
// (Run 29) ITS HARMLESS SOFT RED BEAM (spider.beam; spider.js spiderBeam):
// only while it watches you, from its main lens toward your chest, ending
// short of you (never into your eyes); ONE fixed strip of the laser's own
// strip mesh and shader (its own instance of the laser material: the same
// program, warmed up; its own color, the main lasers' shaft at its share:
// Laser.jsx beamLook, one look); stopped by a machine, the column or a wall
// in between. No dot, no light slot, no sparks, no tone.
// The frame meter's spider line reads live.spider (its mode, how far from you).
// (Run 26) Its lenses' glow: one small soft sprite in front of its head
// (materials.js beamMaterial, the laser's hit glow's program: nothing new to
// build, no light slot), seeing the fog thinner so it reads in the dark from
// 40 m, brighter while it watches you; (Run 29) soft red, its lenses' glint
// too. It lurks beyond the big jester (live.jester, written by Critters.jsx).
// (Run 30) CHASED, IT LEADS YOU INTO A DEAD END (spider.js): its pocket plan
// (world/pockets.js) made once, built at load (under the black: the cold
// build; warmSpider builds it twice more) and again whenever the walls
// change (a gate solved: a drained wall's pockets are gone), and its way.
// Nothing made per frame.
export default function Spider({ water, progress }) {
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
  // (Run 29) its beam (one strip of the laser's mesh, the main lasers' look at its own share)
  const ray = useMemo(() => {
    const Bm = config.spider.beam
    const geo = laserGeometry(1)
    const mat = laserMaterial(water)
    const u = mat.uniforms
    u.uColor.value.set(Bm.color)
    u.uCoreColor.value.set(Bm.core)
    u.uCoreW.value = Bm.coreWidth
    u.uCoreMinPx.value = Bm.coreMinPixels
    u.uStrength.value = Bm.strength
    u.uGlowK.value = Bm.glow
    u.uFogLeft.value = Bm.fogLeft
    u.uWidth.value = Bm.width
    u.uMinPx.value = Bm.minPixels
    beamLook(u, Bm.shaft, Bm.shaftWidth)
    return { geo, mat, beam: null, d: createBeam() }
  }, [water])
  useEffect(
    () => () => {
      ray.geo.dispose()
      ray.mat.dispose()
    },
    [ray],
  )
  const st = useMemo(() => {
    const s = createSpider()
    s.plan = createSpiderPlan()
    s.way = createWay(s.plan)
    return { s, pose: new Float32Array(SPOSE.length), warmed: false, dir: new Vector3(), fov: 0, aspect: 0 }
  }, [])
  // (Run 30) its dead ends for the walls as they stand (built again only when one drains or stands again)
  const p = progress ?? {}
  const shut = FENCED.map((k) => (fenceShut(p, k) ? 1 : 0)).join('')
  useEffect(() => {
    const t0 = performance.now()
    buildSpiderPlan(st.s.plan, fenceBlockers(p))
    resetLead(st.s)
    note("world: the spider's dead ends", performance.now() - t0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shut, st])
  useFrame((state, dt) => {
    const t0 = performance.now()
    const s = st.s
    if (!st.warmed) {
      st.warmed = true
      warmSpider(live.blockers, s.plan, s.way) // (its rare branches once, under the black; Run 30: its dead end's too)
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
    // (Run 27) your view cone's half width on the sand (it never pops where you could see it)
    if (cam.fov !== st.fov || cam.aspect !== st.aspect) {
      st.fov = cam.fov
      st.aspect = cam.aspect
      s.vh = viewHalf(cam.fov, cam.aspect)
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
    if (!m.visible) ray.d.k = 0 // (hidden: its beam starts dark when it shows again)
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
      // (Run 27) fading out toward the fog's far reach (spy.pop.fog of it: there it is wholly lost, pops allowed)
      const fg = s.fogGone
      const ft = Math.max(0, Math.min(1, (s.pd - fg * G.fade) / (fg * (1 - G.fade) || 1)))
      glow.mat.uniforms.uIntensity.value = G.strength * (1 + (G.watch - 1) * s.watchK) * (1 - ft * ft * (3 - 2 * ft))
      // (Run 29) its beam: from its main lens toward your chest while it watches you (or on what stands between)
      const d = ray.d
      d.px = live.x
      d.pz = live.z
      d.alt = live.alt
      d.dt = dt
      spiderBeam(s, d, live.blockers)
      const pos = ray.geo.attributes.position.array
      const b = ray.geo.attributes.aB.array
      for (let c = 0; c < 12; c += 3) {
        pos[c] = d.ax
        pos[c + 1] = d.ay
        pos[c + 2] = d.az
        b[c] = d.bx
        b[c + 1] = d.by
        b[c + 2] = d.bz
      }
      ray.geo.attributes.position.needsUpdate = true
      ray.geo.attributes.aB.needsUpdate = true
      const u = ray.mat.uniforms
      const Bm = config.spider.beam
      u.uPixel.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / Math.max(1, state.size.height * state.viewport.dpr)
      u.uStrength.value = Bm.strength * d.k
      u.uShaft.value[0] = config.beam.shaft.strength * Bm.shaft * d.k
    }
    if (ray.beam) ray.beam.visible = m.visible && ray.d.k > 0.004
    // for the frame meter
    const sp = live.spider
    sp.state = s.on === 0 ? 'off' : s.frozen === 1 ? 'paused' : s.shown === 0 ? 'hidden' : s.still === 1 ? 'still' : MODES[s.mode]
    sp.dist = s.pd
    note('world: the spider', performance.now() - t0)
  })
  return (
    <>
      <primitive object={rig.mesh} />
      <mesh ref={(o) => (glow.mesh = o)} geometry={glow.geo} material={glow.mat} visible={false} frustumCulled={false} renderOrder={49} />
      <mesh ref={(o) => (ray.beam = o)} geometry={ray.geo} material={ray.mat} visible={false} frustumCulled={false} renderOrder={48} />
    </>
  )
}
