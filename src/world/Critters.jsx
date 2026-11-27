import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Vector3 } from 'three'
import config from '../game.config.js'
import { note } from '../engine/busy.js'
import { live } from '../engine/live.js'
import { click } from '../engine/sound.js'
import { finalShot, shotOn } from '../levels/finale.js'
import { pieceMaterial } from './switchboardMaterials.js'
import { buildJester, buildRabbit } from './critterParts.js'
import { createJester, createRabbit, crouchDrop, crouchLean, jesterPose, rabbitPose, stepJester, stepRabbit } from './critters.js'
import { KIND, addEmitters, makeEmitter } from './particles.js'

// (Run 18) THE WHITE RABBIT AND THE CLOCKWORK JESTER in 3D: ONE draw each
// (the machine family's pieces shader), moved by their plain-JS walkers
// (critters.js) every frame: their root placed, their pieces posed. No
// use, no save, nothing made per frame. The jester's wrench sparks come
// from one emitter of the particle pool (moved with him), its tick plays
// only near. Both are hidden while the final shot flies.

export default function Critters({ water }) {
  const geo = useMemo(() => ({ rabbit: buildRabbit(), jester: buildJester() }), [])
  const mats = useMemo(() => ({ rabbit: pieceMaterial(water), jester: pieceMaterial(water) }), [water])
  const st = useMemo(() => ({ rabbit: createRabbit(live.x, live.z), jester: createJester(), dir: new Vector3() }), [])
  useEffect(
    () => () => {
      geo.rabbit.dispose()
      geo.jester.dispose()
      mats.rabbit.dispose()
      mats.jester.dispose()
    },
    [geo, mats],
  )
  const spark = useMemo(() => makeEmitter({ kind: KIND.spark, x: 0, y: -50, z: 0, dx: 0, dy: 1, dz: 0, spread: 0.8, color: config.particles.spark.color, strength: 0.6, size: 0.6, on: false }), [])
  useEffect(() => addEmitters([spark]), [spark])
  const rabbit = useRef()
  const jester = useRef()
  useFrame((state, dt) => {
    const t0 = performance.now()
    const cam = state.camera
    const shot = shotOn(finalShot)
    const r = st.rabbit
    r.dt = dt
    r.now = state.clock.elapsedTime
    r.px = live.x
    r.pz = live.z
    r.pyaw = live.yaw ?? 0
    r.alt = live.alt
    // your sight line: from your eyes along the center dot (or a close view's camera to what it looks at)
    cam.getWorldDirection(st.dir)
    const RD = live.reading
    r.eyeX = cam.position.x
    r.eyeZ = cam.position.z
    if (RD) {
      r.lookX = RD.lookX
      r.lookZ = RD.lookZ
    } else {
      const h = Math.hypot(st.dir.x, st.dir.z) || 1
      r.lookX = cam.position.x + (st.dir.x / h) * config.jester.rabbit.sight
      r.lookZ = cam.position.z + (st.dir.z / h) * config.jester.rabbit.sight
    }
    stepRabbit(r, live.blockers)
    rabbitPose(r, mats.rabbit.uniforms.uPiece.value)
    rabbit.current.visible = !shot && r.shown === 1
    rabbit.current.position.set(r.x, r.y, r.z)
    rabbit.current.rotation.set(0, r.yaw, 0)

    const j = st.jester
    j.dt = dt
    j.now = r.now
    j.px = live.x
    j.pz = live.z
    stepJester(j, live.blockers)
    jesterPose(j, mats.jester.uniforms.uPiece.value)
    jester.current.visible = !shot && j.shown === 1
    jester.current.position.set(j.x, j.y - crouchDrop(j), j.z)
    jester.current.rotation.set(crouchLean(j), j.yaw, 0, 'YXZ')
    spark.on = j.sparkOn === 1 && !shot
    spark.x = j.sparkX
    spark.y = j.sparkY
    spark.z = j.sparkZ
    if (j.tick && !shot) {
      const d = Math.hypot(j.x - live.x, j.z - live.z)
      click(config.jester.walker.tickVolume * Math.max(0, 1 - d / config.jester.walker.hear))
    }
    note('world: critters', performance.now() - t0)
  })
  return (
    <>
      <mesh ref={rabbit} geometry={geo.rabbit} material={mats.rabbit} visible={false} />
      <mesh ref={jester} geometry={geo.jester} material={mats.jester} visible={false} />
    </>
  )
}
