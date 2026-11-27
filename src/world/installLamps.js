// (Run 21) THE LIGHT INSTALLATIONS' LAMPS AND BEAMS, plain data (no three.js: the plan,
// installs.js, and the Node tests read it; installParts.js builds the shapes round them).
// each kind's lamps (size 1, its own frame): [x, y, z, halo size (m)] (soft additive halos: Installs.jsx)
export const LAMPS = {
  insulatorPost: [[-0.42, 2.31, 0, 0.5], [0, 2.31, 0, 0.5], [0.42, 2.31, 0, 0.5]],
  cableDrum: [[0, 0.58, 0, 0.9]],
  telegraphPole: [[-0.38, 2.13, 0, 0.42], [0.38, 2.13, 0, 0.42], [-0.28, 1.83, 0, 0.38], [0.28, 1.83, 0, 0.38]],
  honeycombLantern: [[0, 1.42, 0, 0.95]],
  gearLamp: [[0, 1.15, 0, 0.75]],
  abacusLamp: [[-0.3, 0.95, 0, 0.45], [0.1, 0.75, 0, 0.45], [-0.1, 0.55, 0, 0.45]],
  tripodLamp: [[0, 1.1 + 0.45 * Math.sin(0.55), 0.45 * Math.cos(0.55), 0.55]],
  armillary: [[0, 1.32, 0, 0.85]],
  organPipes: [[-0.15, 0.66, 0, 0.5], [0, 0.73, 0, 0.55], [0.15, 0.65, 0, 0.5]],
  steamLantern: [[0.04, 1.36, 0, 0.75]],
  crystalBrazier: [[0, 1.4, 0, 1.0]],
}
// a kind's soft beam of light (size 1, its own frame): from (x, y, z) along (dx, dy, dz) this long, opening to this radius (m)
export const SHAFTS = {
  tripodLamp: { x: 0, y: 1.1 + 0.46 * Math.sin(0.55), z: 0.46 * Math.cos(0.55), dx: 0, dy: Math.sin(0.55), dz: Math.cos(0.55), length: 4.2, radius: 0.9 },
  insulatorPost: { x: 0, y: 2.2, z: 0, dx: 0, dy: -1, dz: 0, length: 2.1, radius: 1.1 },
}
