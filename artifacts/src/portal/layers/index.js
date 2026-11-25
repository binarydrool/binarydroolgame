// ═══════════════════════════════════════════════════════════════════
//  THE LAYER LIST — drawn top of list = furthest back, bottom = in front.
//
//  To add a layer:
//    1. Make a new file in this folder, e.g. Bubbles.jsx
//       (copy _Template.jsx to start — it explains itself).
//    2. Add its name to this list, in the spot you want it drawn.
//  Its settings go in portal.config.js under the same name with a small
//  first letter (Bubbles → bubbles: { on: true, depth: 0.8, ... }).
//  To hide a layer, set  on: false  in its settings instead of removing it.
// ═══════════════════════════════════════════════════════════════════

const order = [
  'Scene', //         the picture + light rays from the surface + caustics on the sand
  'GateSky', //       live swirling golden clouds inside the gate
  'GateEdges', //     binary, drips and sparks running down the gate's edges
  'BinaryColumns', // streaming 0s and 1s on both sides of the gate
  'Orb', //           the glowing ENTER button
  'Figure', //        the man, cut out, with the gate light rimming him
  'Sparkles', //      floating motes in the water, in front of everything
  'Finish', //        final glow (bloom) and underwater haze
]

// ── nothing to change below this line ──────────────────────────────
// (files starting with _, like _Template.jsx, are left out of the site)
const files = import.meta.glob(['./*.jsx', '!./_*.jsx'], { eager: true })

export const layers = order.map((name) => {
  const file = files[`./${name}.jsx`]
  if (!file) throw new Error(`Layer "${name}" is in the list but src/portal/layers/${name}.jsx doesn't exist.`)
  return { name, settingsKey: name[0].toLowerCase() + name.slice(1), Component: file.default }
})
