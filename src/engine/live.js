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
}
