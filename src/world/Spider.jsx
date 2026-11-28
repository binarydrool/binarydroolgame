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
import { laserGeometry, laserMaterial } from './Laser.jsx'
import { BONE, MODES, SPOSE, SPIDER_BONES, createDot, createSpider, spiderDot, spiderGait, stepSpider, viewHalf, warmSpider } from './spider.js'
import { buildSpider, spiderBones } from './spiderParts.js'

// (Run 22) THE SPIDER ROBOT in 3D, moved by its plain-JS walker (spider.js)
// every frame: ONE SkinnedMesh (the machine family's skinned look; drawn
// under the sand at the warm up, so its program and bone texture are made
// under the black). Its lenses' glint is a uniform (a little brighter while
// it watches you). (Run 24) A harmless spy: it keeps its distance, peeks at
// you from cover, goes still while you look at it and scuttles off as you
// come near (no map markers). It pauses only
// for the big map and the Codex, and is hidden in the final shot and when
// the dev panel switches it off. A soft servo whir at its steps near you.
// (Run 27) ITS HARMLESS RED LASER DOT (spider.dot; spider.js spiderDot): a
// thin faint red beam from its main lens, ONE fixed strip of the laser's own
// strip mesh and shader (its own instance of the laser material: the same
// program, warmed up; its own color, dimmer, its shaft in a fog bank soft) to
// a small soft red dot (the laser hit glow's sprite program) on the sand
// just ahead of your feet, all the time it is out and drawn; stopped by a
// machine, the column or a wall in between. No light slot, no sparks, no tone.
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
  // (Run 27) its laser dot: the beam (one strip) and the dot
  const dot = useMemo(() => {
    const D = config.spider.dot
    const Bm = D.beam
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
    u.uShaft.value[0] *= Bm.shaft
    u.uShaft.value[1] = Math.min(u.uShaft.value[1], 0.25)
    return { geo, mat, glowGeo: new PlaneGeometry(1, 1), glow: beamMaterial(water, 1, D.color, D.size, D.size, D.fogLeft), beam: null, spot: null, d: createDot() }
  }, [water])
  useEffect(
    () => () => {
      dot.geo.dispose()
      dot.mat.dispose()
      dot.glowGeo.dispose()
      dot.glow.dispose()
    },
    [dot],
  )
  const st = useMemo(() => ({ s: createSpider(), pose: new Float32Array(SPOSE.length), warmed: false, dir: new Vector3(), fov: 0, aspect: 0 }), [])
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
    if (dot.beam) dot.beam.visible = m.visible
    if (dot.spot) dot.spot.visible = m.visible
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
      // (Run 27) fading out toward the fog's far reach (spy.pop.fog of it: there it is wholly lost, pops allowed)
      const fg = s.fogGone
      const ft = Math.max(0, Math.min(1, (s.pd - fg * G.fade) / (fg * (1 - G.fade) || 1)))
      glow.mat.uniforms.uIntensity.value = G.strength * (1 + (G.watch - 1) * s.watchK) * (1 - ft * ft * (3 - 2 * ft))
      // (Run 27) its laser dot: from its main lens to the sand just ahead of your feet (or on what stands between)
      const d = dot.d
      d.px = live.x
      d.pz = live.z
      d.yaw = live.yaw
      spiderDot(s, d, live.blockers)
      const pos = dot.geo.attributes.position.array
      const b = dot.geo.attributes.aB.array
      for (let c = 0; c < 12; c += 3) {
        pos[c] = d.ax
        pos[c + 1] = d.ay
        pos[c + 2] = d.az
        b[c] = d.bx
        b[c + 1] = d.by
        b[c + 2] = d.bz
      }
      dot.geo.attributes.position.needsUpdate = true
      dot.geo.attributes.aB.needsUpdate = true
      dot.mat.uniforms.uPixel.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / Math.max(1, state.size.height * state.viewport.dpr)
      if (dot.spot) dot.spot.position.set(d.bx, d.by, d.bz)
      dot.glow.uniforms.uIntensity.value = config.spider.dot.strength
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
      <mesh ref={(o) => (dot.beam = o)} geometry={dot.geo} material={dot.mat} visible={false} frustumCulled={false} renderOrder={48} />
      <mesh ref={(o) => (dot.spot = o)} geometry={dot.glowGeo} material={dot.glow} visible={false} frustumCulled={false} renderOrder={49} />
    </>
  )
}
