import { useEffect, useMemo } from 'react'
import config from '../game.config.js'
import { addLights, makeLight } from './lights.js'
import { footGroupAt, groupOn } from './drifts.js'

// A machine's lanterns as lights (lights.js): one per lantern in its layout
// (its flame lightY above its foot), plus any extra lights (the Pulley's
// work lamp). Registered while the machine exists; the scene sets each
// light's `on` every frame (lit only while the machine is shown). Made once
// per layout, never per frame.
export function useLanterns(layout, extra = null) {
  const lights = useMemo(() => {
    const list = layout.lanterns.map((l, i) => makeLight({ x: l.x, y: l.y + l.lightY, z: l.z, phase: (l.x * 0.37 + l.z * 0.61 + i * 2.3) % (Math.PI * 2) }))
    if (extra) list.push(...extra.map((e) => makeLight(e)))
    list.foot = footGroupAt(layout.lanterns[0]) // (Run 18) its footprints (drifts.js): shown with its lanterns
    return list
  }, [layout, extra])
  useEffect(() => addLights(lights), [lights])
  return lights
}

// Lights `on` while the machine shows (an indexed loop: no garbage); (Run 18) its footprints too (the drifts, the contact shadows).
export function lightsOn(lights, on) {
  for (let i = 0; i < lights.length; i++) lights[i].on = on
  if (lights.foot) groupOn(lights.foot, on)
}

// The Pulley's work lamp (under its top beam, shining down), as an extra light.
export function workLampLight(layout) {
  const W = config.pulley.workLamp
  const p = layout.toWorld(0, W.z)
  return [{ x: p.x, y: layout.center.y + W.y - 0.02, z: p.z, strength: W.strength, reach: W.reach, phase: 1.7 }]
}
