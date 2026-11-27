import { useEffect, useMemo } from 'react'
import { BoxGeometry, Color, CylinderGeometry, DoubleSide, IcosahedronGeometry, InstancedBufferAttribute, InstancedBufferGeometry, PlaneGeometry, ShaderMaterial, TorusGeometry, Vector3 } from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import config from '../game.config.js'
import { live } from '../engine/live.js'
import { FURNITURE } from './furniture.js'
import { PART, tag } from './switchboardParts.js'
import { gear, pipe, valve } from './ornate.js'
import { PART_FRAG, panelMaterial } from './switchboardMaterials.js'
import { ASSET_UNIFORMS } from './assets.js'
import { LIGHT_UNIFORMS } from './lights.js'
import { SAND_HEIGHT } from './Sand.jsx'
import { shared } from './materials.js'
import { NOISE, WATER, rand } from './shaders.js'
import { DISC } from '../sectors/geometry.js'

// THE GATE'S FURNITURE AND THE SCATTER (Run 9), three draws:
//  • SEA GRASS: one instanced mesh of blades, swaying in the current in
//    the vertex shader (whole sways per 300 s). Clumps round the Gate
//    (placed in plain JS: furniture.js) and a thinner travelling scatter
//    across the disc: its blades wrap round you in a square like the light
//    rays, stand on the sand's real height (SAND_HEIGHT, the same as
//    ground.js), keep off the puzzle pads and the Gate's own ring.
//  • ROCKS: one instanced mesh of noise shaped rocks in the machine
//    family's look (the CC0 rock texture), the Gate's (some big, walked
//    round) and a small travelling scatter (under the beam's height).
//  • THE SUNKEN OLD WORLD: broken carved columns, fallen drums, half buried
//    brass pipes and gears, an old valve wheel: merged into one draw in the
//    machine family's look.
// The quality ladder draws a share of the grass and rocks (instance counts).

const GRASS_VERT = /* glsl */ `
attribute vec4 aBlade;  // x, z, turn, mode (0: round the Gate; 1: the travelling scatter)
attribute vec4 aShape;  // height, width (meters), sway phase, lean
uniform float uTime;
uniform float uRange;
uniform float uSway;
uniform float uSwayRuns;
uniform float uGateRing;
varying float vV;
varying vec3 vWorld;
varying float vSide;
${NOISE}
${SAND_HEIGHT}
void main() {
  vec2 xz = aBlade.xy;
  float k = 1.0;
  vV = position.y;
  vSide = position.x;
  vWorld = vec3(0.0);
  if (aBlade.w > 0.5) {
    vec2 hb = vec2(uRange * 0.5);
    vec2 rel = mod(xz - cameraPosition.xz + hb, vec2(uRange)) - hb;
    xz = cameraPosition.xz + rel;
    float r = length(xz);
    k = (1.0 - smoothstep(uRange * 0.32, uRange * 0.48, max(abs(rel.x), abs(rel.y))))
      * step(0.9, padAt(xz)) * step(uGateRing, r) * step(r, ${(DISC.edge - 2).toFixed(1)});
  }
  if (k <= 0.0) {
    gl_Position = vec4(0.0, 0.0, -2.0, 1.0);
    return;
  }
  float h = aShape.x * k;
  float v = position.y;
  float w = aShape.y * (1.0 - v * 0.85);
  float sw = sin(uTime * 6.2832 * uSwayRuns / 300.0 + aShape.z + xz.x * 0.31 + xz.y * 0.23);
  float bend = (sw * uSway + aShape.w) * v * v;
  vec3 across = vec3(cos(aBlade.z), 0.0, sin(aBlade.z));
  vec3 p = vec3(xz.x, duneAt(xz) - 0.02, xz.y) + across * position.x * w + vec3(0.0, v * h, 0.0) + vec3(0.7, -0.25 * abs(bend), 0.55) * bend;
  vWorld = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`

const GRASS_FRAG = /* glsl */ `
uniform vec3 uRoot;
uniform vec3 uTip;
varying float vV;
varying vec3 vWorld;
varying float vSide;
${WATER}
void main() {
  vec3 col = mix(uRoot, uTip, vV * vV) * (0.55 + 0.45 * vV);
  col *= 0.85 + 0.15 * (1.0 - abs(vSide) * 2.0); // a soft middle rib
  col += uTip * pow(vV, 3.0) * 0.12; // light through the tips
  col += lampLight(vWorld, vec3(0.0, 1.0, 0.0)) * mix(uRoot, uTip, vV) * 1.2;
  gl_FragColor = vec4(applyFog(col, vWorld), 1.0);
}
`

// The rocks: instances of one noise shaped rock, in the machine family's
// fragment shader (PART_FRAG, the rock layer).
const ROCK_VERT = /* glsl */ `
attribute vec4 aRock;   // x, z, turn, mode (0: round the Gate; 1: the travelling scatter)
attribute vec4 aSize;   // half sizes x, y, z (meters), how deep it sinks
uniform float uRange;
uniform float uGateRing;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vLocal;
varying vec3 vLocalN;
varying vec3 vSpinC;
varying vec3 vAxis;
varying float vPart;
varying float vLever;
varying float vGlow;
${NOISE}
${SAND_HEIGHT}
void main() {
  vec2 xz = aRock.xy;
  float k = 1.0;
  vGlow = 0.0;
  vPart = 18.0;
  vLever = -10.0;
  vSpinC = vec3(0.0);
  vAxis = vec3(0.0, 0.0, 1.0);
  vLocal = position * aSize.xyz;
  vLocalN = normal;
  vWorld = vec3(0.0);
  vNormal = normal;
  if (aRock.w > 0.5) {
    vec2 hb = vec2(uRange * 0.5);
    vec2 rel = mod(xz - cameraPosition.xz + hb, vec2(uRange)) - hb;
    xz = cameraPosition.xz + rel;
    float r = length(xz);
    k = (1.0 - smoothstep(uRange * 0.36, uRange * 0.48, max(abs(rel.x), abs(rel.y))))
      * step(0.9, padAt(xz)) * step(uGateRing, r) * step(r, ${(DISC.edge - 2).toFixed(1)});
  }
  if (k <= 0.0) {
    gl_Position = vec4(0.0, 0.0, -2.0, 1.0);
    return;
  }
  vec3 s = aSize.xyz * k;
  float c = cos(aRock.z);
  float sn = sin(aRock.z);
  vec3 lp = position * s;
  vec3 rp = vec3(c * lp.x + sn * lp.z, lp.y, -sn * lp.x + c * lp.z);
  vec3 n0 = normal / max(s, vec3(1e-3));
  vNormal = normalize(vec3(c * n0.x + sn * n0.z, n0.y, -sn * n0.x + c * n0.z));
  vec3 wp = vec3(xz.x, duneAt(xz) - aSize.w * k, xz.y) + rp;
  vWorld = wp;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}
`

// One rock: an icosphere pushed about by seeded noise, its foot flattened.
export function rockGeometry() {
  let g = new IcosahedronGeometry(1, 2)
  g.deleteAttribute('normal')
  g.deleteAttribute('uv')
  g = mergeVertices(g)
  const p = g.attributes.position
  const r = rand(51)
  const bumps = Array.from({ length: 9 }, () => ({ d: new Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), k: 0.12 + r() * 0.25, w: 2 + r() * 5 }))
  const v = new Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    let s = 1
    for (const b of bumps) s += b.k * Math.max(0, v.dot(b.d)) ** b.w - b.k * 0.15
    s += 0.04 * Math.sin(v.x * 9.1 + v.y * 5.3) * Math.sin(v.z * 7.7)
    v.multiplyScalar(s)
    v.y = Math.max(v.y, -0.45) // a flat foot
    p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return g
}

// THE SUNKEN OLD WORLD (world coordinates), merged into one geometry.
export function ruinsGeometry(ruins) {
  const parts = []
  // a fluted carved column: its drums' flutes cut round it (radius r0..r1, h tall)
  const fluted = (r0, r1, h) => {
    const g = new CylinderGeometry(r1, r0, h, 32, 8)
    const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      const a = Math.atan2(z, x)
      const f = 1 - 0.06 * Math.max(0, Math.cos(a * 16)) ** 2
      pos.setXYZ(i, x * f, pos.getY(i), z * f)
    }
    g.computeVertexNormals()
    return g
  }
  for (const c of ruins.columns) {
    parts.push(tag(new BoxGeometry(1.3, 0.35, 1.3).translate(c.x, c.y + 0.1, c.z), PART.stone))
    parts.push(tag(new BoxGeometry(1.1, 0.18, 1.1).translate(c.x, c.y + 0.36, c.z), PART.stone))
    const shaft = tag(fluted(0.46, 0.42, c.h).translate(0, c.h / 2 + 0.45, 0), PART.stone)
    // broken at a slant: the top is a tilted, cracked cut
    const top = shaft.attributes.position
    for (let i = 0; i < top.count; i++) {
      const y = top.getY(i)
      const cut = c.h + 0.45 - 0.35 - top.getX(i) * 0.35 + Math.sin(top.getZ(i) * 13) * 0.05
      if (y > cut) top.setY(i, cut)
    }
    shaft.computeVertexNormals()
    parts.push(shaft.translate(c.x, c.y, c.z))
    // a fallen piece of its capital beside it
    parts.push(tag(new BoxGeometry(0.7, 0.25, 0.5).rotateY(0.6).rotateZ(0.2).translate(c.x + 0.9, c.y + 0.08, c.z + 0.4), PART.stone))
  }
  ruins.fallen.forEach((f, i) => {
    const g = tag(fluted(0.44, 0.44, f.len).rotateZ(Math.PI / 2).rotateY(f.yaw).translate(f.x, f.y + 0.3, f.z), PART.stone)
    parts.push(g)
    if (i > 0) return
    // two old wooden planks half sunk beside the first one
    for (const [dx, dz, a] of [[0.9, 0.6, 0.3], [1.3, -0.2, -0.2]]) {
      const px = f.x + Math.cos(f.yaw) * dx + Math.sin(f.yaw) * dz
      const pz = f.z - Math.sin(f.yaw) * dx + Math.cos(f.yaw) * dz
      parts.push(tag(new BoxGeometry(2.2, 0.09, 0.3).rotateZ(a * 0.25).rotateY(f.yaw + a).translate(px, f.y + 0.02, pz), PART.wood))
    }
  })
  for (const p of ruins.pipes) {
    // a brass pipe arching out of the sand and back in (green with patina), flanged where it meets the sand
    const g = new TorusGeometry(p.rad, 0.13, 10, 28, Math.PI).rotateY(p.yaw).translate(p.x, p.y - 0.15, p.z)
    parts.push(tag(g, PART.patina))
    for (const sx of [-1, 1]) {
      const fx = p.x + Math.cos(p.yaw) * p.rad * sx
      const fz = p.z - Math.sin(p.yaw) * p.rad * sx
      parts.push(tag(new CylinderGeometry(0.2, 0.2, 0.07, 16).translate(fx, p.y + 0.02, fz), PART.brass))
    }
  }
  for (const g of ruins.gears) {
    // a big rusty gear standing half buried
    const list = []
    gear(list, 0, 0, 0, g.rad, Math.round(g.rad * 18), 0.14, -1, PART.rust)
    for (const q of list) parts.push(q.rotateY(g.yaw).translate(g.x, g.y + g.rad * 0.15, g.z))
  }
  {
    // an old valve wheel on a pipe stub
    const v = ruins.valve
    const list = []
    pipe(list, [[0, -0.3, 0], [0, 0.35, 0], [0, 0.62, 0.02]], 0.09, PART.rust)
    valve(list, 0, 0.66, 0.02, v.rad, new Vector3(0.15, 1, 0.1), -1, PART.patina)
    for (const q of list) parts.push(q.rotateY(v.yaw).translate(v.x, v.y, v.z))
  }
  const geo = mergeGeometries(parts)
  for (const p of parts) p.dispose()
  return geo
}

export function grassMaterial(water) {
  const G = config.furniture.grass
  return new ShaderMaterial({
    uniforms: {
      ...water,
      uTime: shared.uTime,
      uDunes: { value: config.world.sand.dunes },
      uRange: { value: G.scatterRange },
      uSway: { value: G.sway },
      uSwayRuns: { value: Math.max(1, Math.round(300 / G.swaySeconds)) },
      uGateRing: { value: G.gateRing[1] + 1 },
      uRoot: { value: new Color(G.root) },
      uTip: { value: new Color(G.tip) },
    },
    vertexShader: GRASS_VERT,
    fragmentShader: GRASS_FRAG,
    side: DoubleSide,
  })
}

export function rockMaterial(water) {
  const m = panelMaterial(water) // (only for its uniforms: the machine family's look)
  const uniforms = { ...m.uniforms, ...LIGHT_UNIFORMS, ...ASSET_UNIFORMS, uRed: { value: 0 }, uDunes: { value: config.world.sand.dunes }, uRange: { value: config.furniture.rocks.scatterRange }, uGateRing: { value: config.furniture.rocks.gateRing[1] + 1 } }
  m.dispose()
  return new ShaderMaterial({ uniforms, vertexShader: ROCK_VERT, fragmentShader: PART_FRAG })
}

// (Run 18) The sunken old world's material: the machine family's look, but
// its own uRed (never the Act 1 machines' shared one: the held loop turned
// the Gate's brass pipes and stones red, a glossy red plastic coat).
export function ruinsMaterial(water) {
  const m = panelMaterial(water)
  m.uniforms.uRed = { value: 0 }
  return m
}

// The instanced grass: the Gate's blades (mode 0) and the scatter's (mode 1), shuffled together.
export function grassGeometry() {
  const G = config.furniture.grass
  const blade = new PlaneGeometry(1, 1, 1, 4).translate(0, 0.5, 0)
  const g = new InstancedBufferGeometry()
  g.index = blade.index
  g.setAttribute('position', blade.attributes.position)
  g.setAttribute('normal', blade.attributes.normal)
  const r = rand(31)
  const list = FURNITURE.grass.map((b) => [b.x, b.z, b.yaw, 0, b.h, G.width * (0.7 + 0.6 * r()), b.phase, (r() - 0.5) * 0.15])
  const clumps = Math.round(G.scatterBlades / 12)
  for (let c = 0; c < clumps; c++) {
    const cx = r() * G.scatterRange
    const cz = r() * G.scatterRange
    for (let k = 0; k < 12; k++) {
      const a = r() * Math.PI * 2
      const d = Math.sqrt(r()) * 0.6
      list.push([cx + Math.cos(a) * d, cz + Math.sin(a) * d, r() * Math.PI * 2, 1, G.height[0] + (G.height[1] - G.height[0]) * r() * 0.8, G.width * (0.7 + 0.6 * r()), r() * 6.28, (r() - 0.5) * 0.15])
    }
  }
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    const t = list[i]
    list[i] = list[j]
    list[j] = t
  }
  const a = new Float32Array(list.length * 4)
  const s = new Float32Array(list.length * 4)
  list.forEach((b, i) => {
    a.set(b.slice(0, 4), i * 4)
    s.set(b.slice(4, 8), i * 4)
  })
  g.setAttribute('aBlade', new InstancedBufferAttribute(a, 4))
  g.setAttribute('aShape', new InstancedBufferAttribute(s, 4))
  g.instanceCount = list.length
  g.userData.total = list.length
  return g
}

export function rocksGeometry() {
  const K = config.furniture.rocks
  const base = rockGeometry()
  const g = new InstancedBufferGeometry()
  g.index = base.index
  g.setAttribute('position', base.attributes.position)
  g.setAttribute('normal', base.attributes.normal)
  const r = rand(87)
  const list = FURNITURE.rocks.map((k) => [k.x, k.z, k.yaw, 0, k.sx, k.sy, k.sz, Math.max(k.sy * 0.35, 0.05)])
  for (let i = 0; i < K.scatter; i++) {
    const size = K.scatterSize[0] + (K.scatterSize[1] - K.scatterSize[0]) * r() * r()
    const sy = size * (0.25 + 0.2 * r())
    list.push([r() * K.scatterRange, r() * K.scatterRange, r() * 6.28, 1, size * (0.4 + 0.2 * r()), sy, size * (0.35 + 0.2 * r()), Math.max(sy * 0.35, 0.03)])
  }
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    const t = list[i]
    list[i] = list[j]
    list[j] = t
  }
  const a = new Float32Array(list.length * 4)
  const s = new Float32Array(list.length * 4)
  list.forEach((b, i) => {
    a.set(b.slice(0, 4), i * 4)
    s.set(b.slice(4, 8), i * 4)
  })
  g.setAttribute('aRock', new InstancedBufferAttribute(a, 4))
  g.setAttribute('aSize', new InstancedBufferAttribute(s, 4))
  g.instanceCount = list.length
  g.userData.total = list.length
  return g
}

export default function Furniture({ quality, water }) {
  const geo = useMemo(() => ({ grass: grassGeometry(), rocks: rocksGeometry(), ruins: ruinsGeometry(FURNITURE.ruins) }), [])
  const mats = useMemo(() => ({ grass: grassMaterial(water), rocks: rockMaterial(water), ruins: ruinsMaterial(water) }), [water])
  useEffect(
    () => () => {
      for (const g of Object.values(geo)) g.dispose()
      for (const m of Object.values(mats)) m.dispose()
    },
    [geo, mats],
  )
  // the big pieces are walked round
  useEffect(() => {
    const bs = FURNITURE.blockers.map((b) => ({ x: b.x, z: b.z, r: b.r, h: 2 }))
    live.blockers.push(...bs)
    return () => {
      for (const b of bs) {
        const i = live.blockers.indexOf(b)
        if (i >= 0) live.blockers.splice(i, 1)
      }
    }
  }, [])
  // the quality ladder: a share of the grass and rocks (instance counts only)
  geo.grass.instanceCount = Math.max(1, Math.round(geo.grass.userData.total * quality.grass))
  geo.rocks.instanceCount = Math.max(1, Math.round(geo.rocks.userData.total * quality.scatter))
  return (
    <>
      <mesh geometry={geo.grass} material={mats.grass} frustumCulled={false} renderOrder={4} />
      <mesh geometry={geo.rocks} material={mats.rocks} frustumCulled={false} renderOrder={3} />
      <mesh geometry={geo.ruins} material={mats.ruins} renderOrder={3} />
    </>
  )
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [
  { name: 'sea grass', vertexShader: GRASS_VERT, fragmentShader: GRASS_FRAG },
  { name: 'rocks', vertexShader: ROCK_VERT, fragmentShader: PART_FRAG },
]
