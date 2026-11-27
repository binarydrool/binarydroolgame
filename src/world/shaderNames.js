// (Run 21) Every program's name, from the SHADERS lists (the shader check's
// own), so the warm up names each material after its program and ?perf's
// late guard can say which program was ever built late. Browser side only
// (it imports the scenes' modules).
import { SHADERS as backdrop } from './Backdrop.jsx'
import { SHADERS as binary } from './BinaryRain.jsx'
import { SHADERS as bits } from './Bits.jsx'
import { SHADERS as crystals } from './Crystals.jsx'
import { SHADERS as furniture } from './Furniture.jsx'
import { SHADERS as column } from './GateColumn.jsx'
import { SHADERS as installs } from './Installs.jsx'
import { SHADERS as laser } from './Laser.jsx'
import { SHADERS as materials } from './materials.js'
import { SHADERS as mirror } from './mirrorMaterial.js'
import { SHADERS as note } from './note.js'
import { SHADERS as orb } from './Orb.jsx'
import { SHADERS as particles } from './Particles.jsx'
import { SHADERS as props } from './Props.jsx'
import { SHADERS as rays } from './Rays.jsx'
import { SHADERS as sand } from './Sand.jsx'
import { SHADERS as machines } from './switchboardMaterials.js'
import { SHADERS as walls } from './wallParts.js'
import { SHADERS as spider } from './spiderParts.js'

const NAMES = new Map()
for (const list of [backdrop, binary, bits, crystals, furniture, column, installs, laser, materials, mirror, note, orb, particles, props, rays, sand, machines, walls, spider]) {
  for (const s of list) if (!NAMES.has(s.vertexShader + '\0' + s.fragmentShader)) NAMES.set(s.vertexShader + '\0' + s.fragmentShader, s.name)
}
const SIDES = ['', ' (back faces)', ' (both sides)']
export function shaderName(m) {
  const n = m.vertexShader ? NAMES.get(m.vertexShader + '\0' + m.fragmentShader) : null
  return n ? n + (SIDES[m.side] ?? '') : m.type
}
