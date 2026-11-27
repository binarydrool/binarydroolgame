import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, DoubleSide, IcosahedronGeometry, InstancedBufferAttribute, InstancedBufferGeometry, PlaneGeometry, ShaderMaterial, SphereGeometry, TorusGeometry, TubeGeometry, Vector3, BufferGeometry, Float32BufferAttribute } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import config from '../game.config.js'
import { note } from '../engine/busy.js'
import { PART, tag } from './switchboardParts.js'
import { PART_FRAG, panelMaterial } from './switchboardMaterials.js'
import { rockGeometry } from './Furniture.jsx'
import { LIGHTS, LIGHT_UNIFORMS } from './lights.js'
import { ASSET_UNIFORMS } from './assets.js'
import { WATER } from './shaders.js'
import { createProps, propPlan, stepProps } from './props.js'

// (Run 18) THE FOUR ELEMENTS' PROPS (placed in plain JS: props.js), ONE
// instanced draw a kind, each a fixed pool: the frame (stepProps) hands
// the GPU only those within elements.range of you, thinned by the
// quality's share (an instance count; the attributes are re-sent only
// after you have walked elements.repack meters). Three programs, all
// compiled under the black (propsWarmUp):
//  • the rigid props (shells, coral, boulders, fossils, roots, vents, hot
//    vents, charred rocks): the machine family's look (PART_FRAG: one
//    more part each, never a new shader), their glow (the embers) in uLit
//  • kelp: tall fronds swaying in the current (like the sea grass)
//  • jellyfish: soft glowing bells drifting and pulsing (added light)
// Near the range's edge each one shrinks away, so none pops.

const PROP_VERT = /* glsl */ `
attribute float aPart;
attribute vec4 aSpin;
attribute vec3 aAxis;
attribute vec4 aP;      // x, y (the sand), z, turn
attribute vec4 aS;      // size, height (meters), lean, seed
uniform float uRange;
uniform float uSink;
uniform float uGlowK;
uniform float uWorldTime;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vLocal;
varying vec3 vLocalN;
varying vec3 vSpinC;
varying vec3 vAxis;
varying float vPart;
varying float vLever;
varying float vGlow;
void main() {
  vPart = aPart;
  vLever = -10.0;
  vSpinC = vec3(0.0);
  vAxis = aAxis;
  vLocal = position * aS.x;
  vLocalN = normal;
  float d = distance(aP.xz, cameraPosition.xz);
  float k = 1.0 - smoothstep(uRange * 0.86, uRange, d);
  vGlow = uGlowK * (0.6 + 0.4 * sin(uWorldTime * 0.8378 + aS.w * 37.0));
  if (k <= 0.0) {
    gl_Position = vec4(0.0, 0.0, -2.0, 1.0);
    vWorld = vec3(0.0);
    vNormal = vec3(0.0, 1.0, 0.0);
    return;
  }
  vec3 sc = vec3(aS.x, aS.y, aS.x) * k;
  float cl = cos(aS.z);
  float sl = sin(aS.z);
  vec3 q = position * sc;
  q = vec3(q.x, q.y * cl - q.z * sl, q.y * sl + q.z * cl); // its lean
  vec3 n = normal / max(sc, vec3(1e-3));
  n = vec3(n.x, n.y * cl - n.z * sl, n.y * sl + n.z * cl);
  float c = cos(aP.w);
  float s = sin(aP.w);
  vec3 wp = vec3(c * q.x + s * q.z, q.y, -s * q.x + c * q.z) + aP.xyz - vec3(0.0, uSink * aS.x, 0.0);
  vNormal = normalize(vec3(c * n.x + s * n.z, n.y, -s * n.x + c * n.z));
  vWorld = wp;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}
`

const KELP_VERT = /* glsl */ `
attribute vec4 aP;      // x, y, z, turn
attribute vec4 aS;      // width, height, lean, seed
uniform float uRange;
uniform float uWorldTime;
uniform float uSway;
uniform float uSwayRuns;
varying float vV;
varying vec3 vWorld;
varying float vSide;
void main() {
  vV = position.y;
  vSide = position.x;
  float d = distance(aP.xz, cameraPosition.xz);
  float k = 1.0 - smoothstep(uRange * 0.86, uRange, d);
  vWorld = vec3(0.0);
  if (k <= 0.0) {
    gl_Position = vec4(0.0, 0.0, -2.0, 1.0);
    return;
  }
  float v = position.y;
  float h = aS.y * k;
  float w = aS.x * k * (0.35 + 0.9 * sin(3.14159 * min(1.0, v * 1.15 + 0.08))); // a frond: narrow foot, wide middle, a tip
  float ph = uWorldTime * 6.2832 * uSwayRuns / 300.0 + aS.w * 40.0 + aP.x * 0.11 + aP.z * 0.07;
  float sw = sin(ph - v * 2.2) * uSway * v * v + aS.z * v;
  float twist = aP.w + sin(ph * 0.7 + v * 3.0) * 0.6;
  vec3 across = vec3(cos(twist), 0.0, sin(twist));
  vec3 p = aP.xyz + across * position.x * w + vec3(0.0, v * h - 0.05, 0.0) + vec3(0.8, 0.0, 0.6) * sw + vec3(-0.6, 0.0, 0.8) * sw * 0.4 * sin(ph * 1.3);
  vWorld = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`
const KELP_FRAG = /* glsl */ `
uniform vec3 uRoot;
uniform vec3 uTip;
varying float vV;
varying vec3 vWorld;
varying float vSide;
${WATER}
${LIGHTS}
void main() {
  vec3 col = mix(uRoot, uTip, vV) * (0.5 + 0.5 * vV);
  col *= 0.8 + 0.2 * (1.0 - abs(vSide) * 2.0); // its middle rib
  col += uTip * pow(vV, 2.0) * 0.12; // light through the fronds near the top
  vec3 sp = vec3(0.0);
  col += lanternLight(vWorld, vec3(0.0, 1.0, 0.0), normalize(cameraPosition - vWorld), 0.9, sp) * mix(uRoot, uTip, vV) * 0.8;
  gl_FragColor = vec4(applyFog(col, vWorld), 1.0);
}
`

const JELLY_VERT = /* glsl */ `
attribute vec4 aP;      // x, y (the sand), z, turn
attribute vec4 aS;      // size, height over the sand, unused, seed
uniform float uRange;
uniform float uWorldTime;
uniform float uPulseRuns;
uniform float uDrift;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vTent;
varying float vPulse;
void main() {
  float d = distance(aP.xz, cameraPosition.xz);
  float k = 1.0 - smoothstep(uRange * 0.86, uRange, d);
  vWorld = vec3(0.0);
  vNormal = vec3(0.0, 1.0, 0.0);
  vTent = 0.0;
  vPulse = 0.0;
  if (k <= 0.0) {
    gl_Position = vec4(0.0, 0.0, -2.0, 1.0);
    return;
  }
  float t = uWorldTime;
  float ph = t * 6.2832 * uPulseRuns / 300.0 + aS.w * 30.0;
  float pulse = 0.5 + 0.5 * sin(ph);
  vPulse = pulse;
  // it drifts slowly round its spot, rising a little on each pulse
  float a = t * 6.2832 * 2.0 / 300.0 + aS.w * 6.2832;
  vec3 c = aP.xyz + vec3(cos(a) * uDrift, aS.y + sin(ph - 1.2) * 0.12 + sin(t * 0.21 + aS.w * 9.0) * 0.5, sin(a * 1.3) * uDrift);
  vec3 q = position;
  float tent = step(position.y, -0.01); // below the bell: a tentacle
  vTent = tent;
  if (tent < 0.5) {
    q.xz *= 1.0 + 0.16 * pulse;
    q.y *= 1.0 - 0.12 * pulse;
  } else {
    q.xz += vec2(sin(ph * 0.8 + q.y * 4.0 + aS.w * 20.0), cos(ph * 0.7 + q.y * 3.0)) * 0.12 * -q.y;
  }
  q *= aS.x * k;
  vec3 wp = c + q;
  vNormal = normalize(normal);
  vWorld = wp;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}
`
const JELLY_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uGlow;
uniform float uFogLeft;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vTent;
varying float vPulse;
${WATER}
void main() {
  vec3 V = normalize(cameraPosition - vWorld);
  float facing = abs(dot(normalize(vNormal), V));
  float rim = pow(1.0 - facing, 2.0);
  float k = vTent > 0.5 ? 0.35 : (0.18 + 0.82 * rim) * (0.7 + 0.5 * vPulse);
  float dist = length(vWorld - cameraPosition);
  float d = uFogDensity * uFogLeft * dist;
  gl_FragColor = vec4(uColor * uGlow * k * exp(-d * d) * smoothstep(0.3, 1.5, dist), 1.0);
}
`

// ── THE SHAPES (1 across; scaled per instance) ─────────────────────────
function shell() {
  // a scallop: a ribbed fan, a little domed
  const n = 12
  const pos = [0, 0.02, 0]
  for (let i = 0; i <= n; i++) {
    const a = Math.PI * (0.08 + (0.84 * i) / n)
    const r = 0.5 * (i % 2 ? 0.94 : 1)
    pos.push(Math.cos(a) * r, 0.05 + (i % 2 ? 0.015 : 0), Math.sin(a) * r - 0.25)
  }
  const idx = []
  for (let i = 1; i <= n; i++) idx.push(0, i + 1, i)
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return tag(g, PART.shell)
}
function coral() {
  const parts = [tag(new IcosahedronGeometry(0.45, 1).scale(1, 0.7, 1).translate(0, 0.2, 0), PART.coral)]
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3
    parts.push(tag(new CylinderGeometry(0.05, 0.09, 0.5, 6).rotateZ(0.5).rotateY(a).translate(Math.cos(a) * 0.22, 0.48, Math.sin(a) * 0.22), PART.coral))
    parts.push(tag(new SphereGeometry(0.08, 6, 4).translate(Math.cos(a) * 0.34, 0.7, Math.sin(a) * 0.34), PART.coral))
  }
  const g = mergeGeometries(parts.map((p) => p.toNonIndexed()))
  for (const p of parts) p.dispose()
  g.computeVertexNormals()
  return indexed(g)
}
function indexed(g) {
  if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
  return g
}
const rock = (part) => {
  const g = rockGeometry()
  const out = tag(g, part)
  return out
}
function fossil() {
  const disc = tag(new CylinderGeometry(0.5, 0.52, 0.12, 22).translate(0, 0.04, 0), PART.stone)
  const pts = []
  for (let i = 0; i <= 60; i++) {
    const t = i / 60
    const a = t * Math.PI * 2 * 3.2
    const r = 0.04 + 0.4 * t
    pts.push(new Vector3(Math.cos(a) * r, 0.105, Math.sin(a) * r))
  }
  const spiral = tag(new TubeGeometry(new CatmullRomCurve3(pts), 90, 0.022, 5, false), PART.carve)
  const g = mergeGeometries([disc, spiral])
  disc.dispose()
  spiral.dispose()
  return g
}
function root() {
  const curve = new CatmullRomCurve3([new Vector3(-0.55, -0.12, 0), new Vector3(-0.3, 0.12, 0.05), new Vector3(0.05, 0.18, -0.04), new Vector3(0.35, 0.08, 0.06), new Vector3(0.55, -0.12, 0)])
  const side = new CatmullRomCurve3([new Vector3(0.05, 0.16, -0.04), new Vector3(0.2, 0.1, -0.3), new Vector3(0.32, -0.1, -0.45)])
  const a = tag(new TubeGeometry(curve, 24, 0.07, 6, false), PART.wood)
  const b = tag(new TubeGeometry(side, 10, 0.035, 5, false), PART.wood)
  const g = mergeGeometries([a, b])
  a.dispose()
  b.dispose()
  return g
}
function vent() {
  const ring = tag(new TorusGeometry(0.4, 0.13, 6, 14).rotateX(Math.PI / 2).translate(0, 0.04, 0), PART.stone)
  const hole = tag(new CylinderGeometry(0.32, 0.32, 0.02, 14).translate(0, 0.02, 0), PART.slot)
  const g = mergeGeometries([ring, hole])
  ring.dispose()
  hole.dispose()
  return g
}
function hotVent() {
  const cone = tag(new ConeGeometry(0.55, 0.5, 9, 2, true).translate(0, 0.22, 0), PART.char)
  const mouth = tag(new CylinderGeometry(0.16, 0.16, 0.02, 9).translate(0, 0.42, 0), PART.lit)
  const g = mergeGeometries([cone, mouth])
  cone.dispose()
  mouth.dispose()
  return g
}
function kelpGeometry() {
  return new PlaneGeometry(1, 1, 1, 9).translate(0, 0.5, 0)
}
function jellyGeometry() {
  const bell = new SphereGeometry(0.5, 14, 7, 0, Math.PI * 2, 0, Math.PI * 0.55)
  const parts = [bell]
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    parts.push(new PlaneGeometry(0.04, 1.1, 1, 5).translate(0, -0.6, 0).rotateY(a).translate(Math.cos(a) * 0.28, 0, Math.sin(a) * 0.28))
  }
  const g = mergeGeometries(parts.map((p) => p.toNonIndexed()))
  for (const p of parts) p.dispose()
  return g
}
// every kind's shape and how far it sinks into the sand (share of its size)
export const PROP_SHAPES = {
  shell: { make: shell, sink: 0.02, side: true },
  coral: { make: coral, sink: 0.12 },
  boulder: { make: () => rock(PART.rock), sink: 0.25 },
  fossil: { make: fossil, sink: 0.05 },
  root: { make: root, sink: 0.02 },
  vent: { make: vent, sink: 0.03 },
  hotVent: { make: hotVent, sink: 0.04, glow: 1 },
  charred: { make: () => rock(PART.char), sink: 0.22, glow: 1 },
}

// ── THE MATERIALS ───────────────────────────────────────────────────────
export function propMaterial(water, glow = 0, side = false) {
  const m = panelMaterial(water)
  const uniforms = { ...m.uniforms, ...LIGHT_UNIFORMS, ...ASSET_UNIFORMS, uRed: { value: 0 }, uRange: { value: config.elements.range }, uSink: { value: 0 }, uGlowK: { value: glow } }
  uniforms.uLit = { value: new Color(config.elements.emberColor).multiplyScalar(config.elements.emberGlow) }
  m.dispose()
  return new ShaderMaterial({ uniforms, vertexShader: PROP_VERT, fragmentShader: PART_FRAG, side: side ? DoubleSide : 0 })
}
export function kelpMaterial(water) {
  const E = config.elements
  return new ShaderMaterial({
    uniforms: { ...water, ...LIGHT_UNIFORMS, uRange: { value: E.range }, uSway: { value: E.kelpSway }, uSwayRuns: { value: Math.max(1, Math.round(300 / E.kelpSwaySeconds)) }, uRoot: { value: new Color(E.kelpColor[0]) }, uTip: { value: new Color(E.kelpColor[1]) } },
    vertexShader: KELP_VERT,
    fragmentShader: KELP_FRAG,
    side: DoubleSide,
  })
}
export function jellyMaterial(water) {
  const E = config.elements
  return new ShaderMaterial({
    uniforms: { ...water, uWorldTime: LIGHT_UNIFORMS.uWorldTime, uRange: { value: E.range }, uPulseRuns: { value: Math.max(1, Math.round(300 / E.jellyPulseSeconds)) }, uDrift: { value: E.jellyDrift }, uColor: { value: new Color(E.jellyColor) }, uGlow: { value: E.jellyGlow }, uFogLeft: { value: 0.6 } },
    vertexShader: JELLY_VERT,
    fragmentShader: JELLY_FRAG,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
  })
}
// one of each program, for the warm-up under the black (World.jsx)
export const propsWarmUp = (water) => [propMaterial(water), kelpMaterial(water), jellyMaterial(water)]

function instanced(base, cap) {
  const g = new InstancedBufferGeometry()
  g.index = base.index
  for (const [k, a] of Object.entries(base.attributes)) g.setAttribute(k, a)
  const aP = new InstancedBufferAttribute(new Float32Array(Math.max(1, cap) * 4), 4)
  const aS = new InstancedBufferAttribute(new Float32Array(Math.max(1, cap) * 4), 4)
  aP.setUsage(35048) // DynamicDrawUsage: re-sent after a walk
  aS.setUsage(35048)
  g.setAttribute('aP', aP)
  g.setAttribute('aS', aS)
  g.instanceCount = 0
  return g
}

export default function Props({ quality, water, clusters }) {
  const st = useMemo(() => createProps(propPlan(clusters)), [clusters])
  const draws = useMemo(
    () =>
      st.packs.map((pk) => {
        let base
        let mat
        if (pk.name === 'kelp') {
          base = kelpGeometry()
          mat = kelpMaterial(water)
        } else if (pk.name === 'jelly') {
          base = jellyGeometry()
          mat = jellyMaterial(water)
        } else {
          const S = PROP_SHAPES[pk.name]
          base = S.make()
          mat = propMaterial(water, S.glow ?? 0, S.side)
          mat.uniforms.uSink.value = S.sink
        }
        if (!base.index) indexed(base)
        const geo = instanced(base, pk.cap)
        // the instance arrays ARE the pack's (no copy): re-sent when its version moves
        pk.aP = geo.attributes.aP.array
        pk.aS = geo.attributes.aS.array
        return { pk, geo, mat, base, seen: -1, ref: { current: null } }
      }),
    [st, water],
  )
  useEffect(
    () => () => {
      for (const d of draws) {
        d.geo.dispose()
        d.base.dispose()
        d.mat.dispose()
      }
    },
    [draws],
  )
  st.share = quality.props ?? 1
  useFrame((state) => {
    const t0 = performance.now()
    st.camX = state.camera.position.x
    st.camZ = state.camera.position.z
    if (stepProps(st)) {
      for (const d of draws) {
        if (d.seen === d.pk.version) continue
        d.seen = d.pk.version
        d.geo.instanceCount = d.pk.count
        const a = d.geo.attributes
        a.aP.clearUpdateRanges()
        a.aS.clearUpdateRanges()
        a.aP.addUpdateRange(0, Math.max(1, d.pk.count) * 4)
        a.aS.addUpdateRange(0, Math.max(1, d.pk.count) * 4)
        a.aP.needsUpdate = true
        a.aS.needsUpdate = true
        if (d.ref.current) d.ref.current.visible = d.pk.count > 0
      }
      note('world: props', performance.now() - t0)
    }
  })
  return draws.map((d) => <mesh key={d.pk.name} ref={d.ref} geometry={d.geo} material={d.mat} frustumCulled={false} visible={false} renderOrder={d.pk.name === 'jelly' ? 46 : 4} />)
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [
  { name: 'element props', vertexShader: PROP_VERT, fragmentShader: PART_FRAG },
  { name: 'kelp', vertexShader: KELP_VERT, fragmentShader: KELP_FRAG },
  { name: 'jellyfish', vertexShader: JELLY_VERT, fragmentShader: JELLY_FRAG },
]
