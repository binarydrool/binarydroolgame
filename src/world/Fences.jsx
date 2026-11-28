import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import config from '../game.config.js'
import { pace } from '../engine/loop.js'
import { note } from '../engine/busy.js'
import { live } from '../engine/live.js'
import { click } from '../engine/sound.js'
import { finalShot, shotOn } from '../levels/finale.js'
import { FENCED, fenceAt, fenceBlockers, fenceOpen, fenceUp, riseCheck } from '../levels/gates/fences.js'
import { createWallLook, nearLiveRing, stepWallLook, wallPlan, writeWalls } from '../levels/gates/walls.js'
import { newPieces } from '../levels/pieces.js'
import { groundContact, pieceMaterial } from './switchboardMaterials.js'
import { buildStuds, buildWalls, wallMaterial } from './wallParts.js'

// (Run 20) THE SECTOR GATES, in 3D. (Run 22) The walls of light: ONE
// additive draw for every wall's light and ONE pieces draw for every wall's
// studs (world/wallParts.js; the plan in levels/gates/walls.js); each
// wall's look (walls.js createWallLook) stands from the start (Run 25) and
// drains once its gate is solved, written into the light's uniforms and the
// studs' pieces each frame; a wall wholly past wall.range from you is not
// drawn (its near flag). Its keep out goes into
// live.blockers (you walking and flying, the rabbit, the big jester, the
// spider): a shut wall's whole wedge; an open one, nothing. Near a live
// wall a faint crackle (a tiny tick now and then).
// The gate machines themselves are FinaleScene.jsx kits (fenceKits.js).
// Nothing is made per frame.
export default function Fences({ progress, water }) {
  const items = useMemo(
    () =>
      FENCED.map((key) => {
        const fc = fenceAt(key)
        const look = createWallLook(fenceOpen(progress, key), fenceUp(progress, key))
        return { key, fc, look, near: { x: 0.5, z: 0.5, pad: config.fences.crackle.reach + 1, d: 0.5 } }
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )
  // (Run 22) THE WALLS: one draw of light, one of studs (every wall)
  const walls = useMemo(() => {
    const plan = wallPlan()
    const studMat = pieceMaterial(water)
    groundContact(studMat, -100, false) // (flush in the sand: no machine contact band)
    const piece = newPieces()
    studMat.uniforms.uPiece.value = piece
    const light = wallMaterial(water)
    return { plan, geo: buildWalls(plan), studs: buildStuds(plan), light, studMat, piece, u: light.uniforms.uWall.value, looks: items.map((it) => it.look) }
  }, [items, water])
  useEffect(
    () => () => {
      walls.geo.dispose()
      walls.studs.dispose()
      walls.light.dispose()
      walls.studMat.dispose()
    },
    [walls],
  )
  // the keep outs (a shut wall's wedge; an open one, none), as the progress has them
  const openKey = FENCED.map((k) => (fenceUp(progress, k) ? 1 : 0) + (fenceOpen(progress, k) ? 2 : 0)).join('')
  useEffect(() => {
    // (Run 21) a wall stands round you (Run 25: only after a reset of the progress): you are set outside its gate spot, facing it
    const r = riseCheck(progress, live.x, live.z)
    if (r) live.teleport = { x: r.x, z: r.z, yaw: r.yaw }
    const bs = fenceBlockers(progress).map((b) => ({ ...b, h: config.fences.top }))
    live.blockers.push(...bs)
    return () => {
      for (const b of bs) {
        const i = live.blockers.indexOf(b)
        if (i >= 0) live.blockers.splice(i, 1)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openKey])
  useEffect(() => {
    items.forEach((it) => {
      it.look.open = fenceOpen(progress, it.key) ? 1 : 0
      it.look.up = fenceUp(progress, it.key) ? 1 : 0
    })
  }, [items, progress])
  const light = useRef()
  const studs = useRef()
  const fx = useRef({ nextTick: 0 })
  useFrame((state) => {
    const t0 = performance.now()
    const now = state.clock.elapsedTime + pace.drift
    const shot = shotOn(finalShot)
    const F = config.fences
    let nearest = Infinity
    const bounds = walls.plan.bounds
    const range = F.wall.range
    for (let i = 0; i < items.length; i++) {
      const it = items[i]
      const fc = it.fc
      it.look.now = now
      // (Run 25) culled whole past its range (its bounding circle)
      const bd = bounds[i]
      const bx = live.x - bd.x
      const bz = live.z - bd.z
      const br = range + bd.r
      it.look.near = bx * bx + bz * bz < br * br ? 1 : 0
      stepWallLook(it.look)
      it.near.x = live.x
      it.near.z = live.z
      nearLiveRing(fc, it.look.open === 1 || it.look.up === 0, it.near)
      if (it.near.d < nearest) nearest = it.near.d
    }
    // (Run 22) the walls' light and studs: each wall's rise and drain into the uniforms, each stud slot's slide
    const on = writeWalls(walls.looks, walls.u, walls.piece, walls.plan.slots)
    if (light.current) light.current.visible = (on & 1) === 1
    if (studs.current) studs.current.visible = (on & 2) === 2
    // near a live wall, a faint crackle now and then
    const C = F.crackle
    if (nearest < C.reach && now >= fx.current.nextTick && !shot) {
      click(C.volume * (1 - nearest / C.reach))
      fx.current.nextTick = now + C.every[0] + (C.every[1] - C.every[0]) * (0.5 + 0.5 * Math.sin(now * 12.9898))
    }
    note('world: sector gates', performance.now() - t0)
  })
  return (
    <>
      <mesh ref={light} geometry={walls.geo} material={walls.light} frustumCulled={false} renderOrder={45} visible={false} />
      <mesh ref={studs} geometry={walls.studs} material={walls.studMat} frustumCulled={false} visible={false} />
    </>
  )
}
