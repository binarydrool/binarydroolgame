import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Bone, BoxGeometry, Skeleton, SkinnedMesh, Sphere, Vector3 } from 'three'
import config from '../game.config.js'
import { note } from '../engine/busy.js'
import { live } from '../engine/live.js'
import { chime, click } from '../engine/sound.js'
import { finalShot, shotOn } from '../levels/finale.js'
import { getProgress } from '../progress/store.js'
import { hintFor } from '../progress/hints.js'
import { getCard, hideCard, showCard } from '../progress/hintCard.js'
import { pieceMaterial, skinnedMaterial } from './switchboardMaterials.js'
import { buildJester, buildRabbit, jesterScale } from './critterParts.js'
import { JB, JESTER_BONES, POSE, createJester, createRabbit, jesterPose, rabbitAlert, rabbitPose, stepJester, stepRabbit } from './critters.js'
import { KIND, addEmitters, makeEmitter } from './particles.js'
import { addUsable } from './usables.js'
import { buildLeadField, createLeadField } from './leadPath.js'
import { nextStep } from '../dev/walkthrough.js'
import { FENCED, fenceShut } from '../levels/gates/fences.js'

// (Run 18) THE WHITE RABBIT AND THE CLOCKWORK JESTER in 3D, moved by their
// plain-JS walkers (critters.js) every frame. Nothing made per frame.
//  THE RABBIT: ONE draw (the machine family's pieces shader), its pieces
//    posed; (Run 24) rolled and twisted as one (its mesh's turn) as it
//    plays, its dig's puff of sand and the bubble it chases two emitters of
//    the particle pool, moved with it. (Run 19) Click it (the center dot on it within 6 m, E or a
//    click): it sits up, its ears up, and its hint card shows at the
//    bottom middle of the screen (progress/hints.js, codex/HintCard.jsx)
//    for 8 s, or until you move or click again. Hidden in a close view.
//  THE JESTER (Run 19): ONE SkinnedMesh on a small skeleton built in code
//    (critterParts.js, critters.js JESTER_BONES): the frame turns its
//    joints (jesterPose); his material (the machine family's look,
//    skinned) is compiled under the black (he is drawn, under the sand, at
//    the warm-up). His wrench sparks come from one emitter of the particle
//    pool, its tick plays only near.
// Both are hidden while the final shot flies.
const RABBIT_OWNER = 'the rabbit'

export default function Critters({ water, progress }) {
  const rabbitGeo = useMemo(() => buildRabbit(), [])
  const aimGeo = useMemo(() => new BoxGeometry(0.42, 0.55, 0.5).translate(0, 0.27, 0), [])
  const mats = useMemo(() => ({ rabbit: pieceMaterial(water), jester: skinnedMaterial(water) }), [water])
  const st = useMemo(() => ({ rabbit: createRabbit(live.x, live.z), jester: createJester(), dir: new Vector3(), pose: new Float32Array(POSE.length), seen: new Map() }), [])
  // (Run 26) THE JESTER'S WAY to the next step's machine (its gate machine while its wall stands: the walkthrough's
  // next step is the gate first), round every shut wall (leadPath.js): worked out again only when the goal or the walls
  // change (a click's work); once everything is done he has none and never leads
  const way = useMemo(() => createLeadField(), [])
  useEffect(() => {
    const t0 = performance.now()
    const step = progress ? nextStep(progress) : null
    const lay = step ? step.machine() : null
    if (!lay) {
      way.ready = 0
      way.key = ''
      st.jester.field = null
      return
    }
    const c = lay.center ?? lay
    const key = `${c.x.toFixed(1)} ${c.z.toFixed(1)} ${FENCED.map((k) => (fenceShut(progress, k) ? 1 : 0)).join('')}`
    if (key !== way.key) {
      buildLeadField(way, c.x, c.z, progress)
      way.key = key
      note("world: the jester's way", performance.now() - t0)
    }
    st.jester.field = way
  }, [progress, way, st])
  // THE JESTER'S RIG: his bones (their places scaled with him), bound once at rest
  const rig = useMemo(() => {
    const k = jesterScale()
    const bones = JESTER_BONES.map(() => new Bone())
    JESTER_BONES.forEach(([, parent, x, y, z], i) => {
      const p = parent >= 0 ? JESTER_BONES[parent] : null
      bones[i].position.set((x - (p ? p[2] : 0)) * k, (y - (p ? p[3] : 0)) * k, (z - (p ? p[4] : 0)) * k)
      if (p) bones[parent].add(bones[i])
    })
    const mesh = new SkinnedMesh(buildJester(), mats.jester)
    mesh.add(bones[0])
    mesh.updateMatrixWorld(true)
    mesh.bind(new Skeleton(bones))
    mesh.boundingSphere = new Sphere(new Vector3(0, 0.8 * k, 0), 1.3 * k) // (posed, he stays inside it)
    mesh.position.set(0, -50, 0) // (drawn under the sand at the warm-up, so his shader is built under the black)
    return { mesh, bones, k }
  }, [mats])
  useEffect(
    () => () => {
      rabbitGeo.dispose()
      aimGeo.dispose()
      rig.mesh.geometry.dispose()
      rig.mesh.skeleton.dispose()
      mats.rabbit.dispose()
      mats.jester.dispose()
    },
    [rabbitGeo, aimGeo, rig, mats],
  )
  const spark = useMemo(() => makeEmitter({ kind: KIND.spark, x: 0, y: -50, z: 0, dx: 0, dy: 1, dz: 0, spread: 0.8, color: config.particles.spark.color, strength: 0.6, size: 0.6, on: false }), [])
  // (Run 24) the rabbit's plays: a puff of sand as it digs, the bubble it chases
  const play = useMemo(() => {
    const Q = config.jester.rabbit.play
    return {
      puff: makeEmitter({ kind: KIND.steam, x: 0, y: -50, z: 0, dx: 0, dy: 1, dz: 0, spread: 0.9, color: Q.puff.color, strength: Q.puff.strength, size: Q.puff.size, on: false }),
      bubble: makeEmitter({ kind: KIND.bubble, x: 0, y: -50, z: 0, dx: 0, dy: 1, dz: 0, spread: 0.15, color: config.particles.bubble.color, strength: Q.bubble.strength, size: Q.bubble.size, on: false }),
    }
  }, [])
  useEffect(() => addEmitters([spark, play.puff, play.bubble]), [spark, play])
  const rabbit = useRef()
  const rabbitAim = useRef()
  // THE RABBIT'S USE: within 6 m, the center dot on it; it sits up and its card shows (the next hint)
  useEffect(() => {
    const R = config.jester.rabbit
    return addUsable({
      object: rabbitAim.current,
      reach: R.useReach,
      enabled: () => rabbit.current.visible && !live.reading,
      use: () => {
        const r = st.rabbit
        rabbitAlert(r)
        const h = hintFor(getProgress(), live.x, live.z, st.seen)
        showCard({ ...h, at: r.now, x: live.x, z: live.z, owner: RABBIT_OWNER })
        chime(config.jester.rabbit.cardChime)
      },
      hover: () => {},
    })
  }, [st])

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
    rabbit.current.visible = !shot && r.shown === 1 && !RD // (never in a close view)
    rabbit.current.position.set(r.mx, r.my, r.mz) // (Run 24: rolled round its middle, twisted in a binky)
    rabbit.current.rotation.set(0, r.myaw, r.mroll)
    const seen = rabbit.current.visible
    play.puff.on = seen && r.puff === 1
    play.puff.x = r.puffX
    play.puff.y = r.puffY
    play.puff.z = r.puffZ
    play.bubble.on = seen && r.mote === 1
    play.bubble.x = r.tgx
    play.bubble.y = r.tgy
    play.bubble.z = r.tgz
    // its card goes away after a while, or once you move (Run 31: the "not yet" card too, by its own seconds and move)
    const card = getCard()
    if (card) {
      const R = config.jester.rabbit
      const secs = card.owner === RABBIT_OWNER ? R.cardSeconds : card.seconds
      const move = card.owner === RABBIT_OWNER ? R.cardMove : card.move
      const mx = live.x - card.x
      const mz = live.z - card.z
      if (r.now - card.at > secs || r.now < card.at || mx * mx + mz * mz > move * move || shot) hideCard()
    }

    const j = st.jester
    j.dt = dt
    j.now = r.now
    j.px = live.x
    j.pz = live.z
    j.pyaw = live.yaw ?? 0
    stepJester(j, live.blockers)
    const P = st.pose
    jesterPose(j, P)
    const m = rig.mesh
    m.visible = !shot && j.shown === 1
    // (Run 26) where he is, for the spider (it lurks beyond him)
    const lj = live.jester
    lj.x = j.x
    lj.z = j.z
    lj.on = m.visible ? 1 : 0
    if (m.visible) {
      m.position.set(j.x, j.y, j.z)
      m.rotation.set(0, j.yaw, 0)
      const B = rig.bones
      const k = rig.k
      for (let i = 0; i < B.length; i++) B[i].rotation.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])
      B[0].position.y = P[POSE.rootY] * k
      for (let b = 0; b < 3; b++) {
        const q = POSE.balls + b * 3
        B[JB.ball0 + b].position.set(P[q] * k, P[q + 1] * k, P[q + 2] * k) // (his own space: the root's)
        B[JB.ball0 + b].scale.setScalar(P[POSE.ballsOn] > 0 ? P[POSE.ballsOn] : 1e-4)
      }
      B[JB.wrench].scale.setScalar(P[POSE.wrenchOn] > 0 ? 1 : 1e-4)
    }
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
      <mesh ref={rabbit} geometry={rabbitGeo} material={mats.rabbit} visible={false}>
        <mesh ref={rabbitAim} geometry={aimGeo} visible={false} />
      </mesh>
      <primitive object={rig.mesh} />
    </>
  )
}
