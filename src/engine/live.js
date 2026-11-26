// Live, per-frame game state shared outside React (no re-renders): where
// you are and which way you face (written by Player.jsx, read by the maps
// about 15 times a second), and whether the full map is open.
export const live = {
  x: 0, // meters (world x: east +)
  z: 10, // meters (world z: south +)
  yaw: 0, // radians (0 = facing north, + = turned left)
  mapOpen: false,
  lockMouse: null, // locks the mouse (set by Player.jsx; a click handler)
  near: null, // { full: [ids], cheap: [ids] }: the sectors near you (World → SectorLod, 4 times a second)
  landing: { x: 0, z: 10 }, // where the glide set you down (Player.jsx), for ?dev's jump to the Gate
  teleport: null, // ?dev: { x, z, yaw } — Player.jsx moves you there on its next frame
  // the man, for ManModel.jsx: where he stands (y = the sand), which way he
  // faces (yaw), how fast he goes (m/s) and how much of him shows (fade: 0 in first person)
  man: { x: 0, y: 0, z: 10, yaw: 0, speed: 0, fade: 1 },
  camToMan: 3, // about how far the camera is from him (meters), so using things reaches from him, not the camera
  blockers: [], // upright posts you and the camera can't pass through: { x, z, r, h } (meters)
  // a close view (set with setReading, eased in by Player.jsx): reading a
  // sign, or the Switchboard's close view. { x, y, z (camera), lookX, lookY,
  // lookZ, seconds (the glide), free (the mouse is freed: click what you
  // see), owner, since (performance.now() when it began) }
  reading: null,
}

// Starts or ends a close view (null ends it); App.jsx listens to show the right hint.
const readingSubs = new Set()
export function setReading(r) {
  if (live.reading === r) return
  live.reading = r
  for (const f of readingSubs) f(r)
}
export function onReading(f) {
  readingSubs.add(f)
  return () => readingSubs.delete(f)
}
