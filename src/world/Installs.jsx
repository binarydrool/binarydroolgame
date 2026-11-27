import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Color, CylinderGeometry, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, PlaneGeometry, ShaderMaterial } from 'three'
import config from '../game.config.js'
import { note } from '../engine/busy.js'
import { live } from '../engine/live.js'
import { finalShot } from '../levels/finale.js'
import { PART_FRAG, panelMaterial } from './switchboardMaterials.js'
import { LIGHT_UNIFORMS, addLights } from './lights.js'
import { ASSET_UNIFORMS } from './assets.js'
import { WATER } from './shaders.js'
import { KINDS, createInstalls, haloList, installBlockers, installLights, installPlan, shaftList, stepInstalls } from './installs.js'
import { installGeometry } from './installParts.js'

// (Run 20) THE LIGHT INSTALLATIONS in 3D (placed in plain JS: installs.js).
// (Run 21) Rebuilt in each act's machine language (installParts.js), and
// their light is real light, never a solid block:
//  • ONE instanced draw a kind (11), the machine family's look (PART_FRAG:
//    their glass is PART.glow, glowing softly in its act's lamp color),
//    only those within installs.range (re-sent after a repack walk),
//    thinned by the quality's share; near the range's edge each one
//    shrinks away. Their few slow turning parts (a gear, an armillary's
//    rings, a flywheel) and their breath (a seeded slow wave, ±7% at most:
//    never a flicker) are the vertex shader's, on the world's clock.
//  • ONE draw of soft additive halos, one at every lamp of every
//    installation, far or near: each fades smoothly to nothing at its edge,
//    sees the fog thinner, breathes with its lamp; from far away they read
//    as warm points in the dark (in the final shot they step back).
//  • ONE draw of soft light shafts (the observatory lamp's beam, the
//    insulator post's spill): an additive volume that fades along its
//    length and toward its silhouette (by the view angle), sees the fog,
//    carries a few slow drifting motes, never brighter than a soft haze.
//  • their light on the machines (one light each in the lanterns' list,
//    breathing with it: the nearest win the fixed slots); no sand pools
//  • their keep outs (you, the rabbit and the jesters walk round them)
// Three programs, all compiled under the black (installsWarmUp). Nothing
// is made per frame.

const TAU = Math.PI * 2
const loop = (r) => (TAU * Math.max(1, Math.round((300 * r) / TAU))) / 300 // (a rate in whole turns per 300 s: the clock's wrap never shows)
const M = config.installs.motion

const INSTALL_VERT = /* glsl */ `
attribute float aPart;
attribute vec4 aSpin;
attribute vec3 aAxis;
attribute float aElem;
attribute vec4 aP;      // x, y (the sand), z, turn
attribute vec4 aS;      // size, lean, seed, element (0..3; −1 the Gate's: none)
attribute vec4 aT;      // tint (0..5), glow, its breath (radians a second), its phase
uniform float uRange;
uniform float uSink;
uniform float uWorldTime;
uniform float uShotK;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vLocal;
varying vec3 vLocalN;
varying vec3 vSpinC;
varying vec3 vAxis;
varying float vPart;
varying float vLever;
varying float vGlow;
vec3 turnAbout(vec3 v, vec3 k, float a) {
  float c = cos(a);
  float s = sin(a);
  return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c);
}
void main() {
  vPart = aPart;
  vLever = 100.0 + aT.x;
  vSpinC = vec3(0.0);
  vAxis = aAxis;
  vLocal = position * aS.x;
  vLocalN = normal;
  float d = distance(aP.xz, cameraPosition.xz);
  float k = 1.0 - smoothstep(uRange * 0.86, uRange, d);
  float t = uWorldTime;
  float sd = aS.z;
  // (Run 21) its own slow breath (a whole number of breaths per 300 s): never a flicker
  vGlow = aT.y * (1.0 + ${config.installs.breath.amp.toFixed(3)} * sin(t * aT.z + aT.w)) * (1.0 - uShotK * ${(1 - config.installs.sprite.shotKeep).toFixed(3)});
  if (k <= 0.0 || (aElem > -0.5 && abs(aElem - aS.w) > 0.5)) {
    gl_Position = vec4(0.0, 0.0, -2.0, 1.0);
    vWorld = vec3(0.0);
    vNormal = vec3(0.0, 1.0, 0.0);
    return;
  }
  vec3 q = position;
  vec3 n = normal;
  if (aSpin.w > -0.5) {
    // a slow turn (a gear, an armillary's rings, a flywheel)
    float a = t * ${loop(M.turn).toFixed(5)} + sd * 6.2832;
    q = turnAbout(q - aSpin.xyz, aAxis, a) + aSpin.xyz;
    n = turnAbout(n, aAxis, a);
  }
  float s0 = aS.x * k;
  q *= s0;
  float cl = cos(aS.y);
  float sl = sin(aS.y);
  q = vec3(q.x, q.y * cl - q.z * sl, q.y * sl + q.z * cl); // its lean
  n = vec3(n.x, n.y * cl - n.z * sl, n.y * sl + n.z * cl);
  float c = cos(aP.w);
  float s = sin(aP.w);
  vec3 wp = vec3(c * q.x + s * q.z, q.y, -s * q.x + c * q.z) + aP.xyz - vec3(0.0, uSink * aS.x, 0.0);
  vNormal = normalize(vec3(c * n.x + s * n.z, n.y, -s * n.x + c * n.z));
  vWorld = wp;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}
`

// (Run 21) the soft halos: a glow facing you at every lamp of every installation, far or near
const GLOW_VERT = /* glsl */ `
attribute vec4 aP;      // the lamp: x, y, z, its halo's size (m)
attribute vec4 aC;      // its color (r, g, b), its breath's phase
attribute float aRate;  // its breath (radians a second)
uniform float uWorldTime;
uniform float uStrength;
uniform float uGrow;
uniform float uShotK;
varying vec2 vUv;
varying vec3 vColor;
varying float vK;
varying float vDist;
void main() {
  vec3 c = aP.xyz;
  vec3 toCam = cameraPosition - c;
  float dist = length(toCam);
  vec3 f = toCam / max(dist, 1e-3);
  vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), f) + vec3(1e-4, 0.0, 0.0));
  vec3 u = cross(f, r);
  float size = aP.w * (1.0 + dist * uGrow); // a little bigger far off, so it reads as a point of light
  vec3 wp = c + (r * position.x + u * position.y) * size + f * min(0.25, dist * 0.5); // (a hair toward you: never cut by its own glass)
  vUv = position.xy * 2.0;
  vColor = aC.rgb;
  float br = 1.0 + ${config.installs.breath.amp.toFixed(3)} * sin(uWorldTime * aRate + aC.w);
  vK = uStrength * br * smoothstep(0.3, 1.5, dist) * (1.0 - uShotK * ${(1 - config.installs.sprite.shotKeep).toFixed(3)});
  vDist = dist;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}
`
const GLOW_FRAG = /* glsl */ `
uniform float uFogLeft;
varying vec2 vUv;
varying vec3 vColor;
varying float vK;
varying float vDist;
${WATER}
void main() {
  float r2 = dot(vUv, vUv);
  if (r2 >= 1.0) discard;
  // a soft halo that fades smoothly to nothing at its edge (no rim, no disc)
  float edge = (1.0 - r2) * (1.0 - r2);
  float a = (exp(-r2 * 6.0) * 0.75 + 0.25 * exp(-r2 * 2.0)) * edge * vK;
  float d = uFogDensity * uFogLeft * vDist;
  gl_FragColor = vec4(vColor * a * exp(-d * d), 1.0);
}
`
// (Run 21) the soft light shafts: a cone of haze (along +y, apex at 0, radius 1 at y = 1), turned and sized by its instance
const SHAFT_VERT = /* glsl */ `
attribute vec4 aO;      // its origin (x, y, z), its length (m)
attribute vec4 aD;      // its direction (x, y, z), its radius at its end (m)
attribute vec4 aC;      // its color (r, g, b), its breath's phase
attribute vec2 aB;      // its breath (radians a second), its strength
uniform float uWorldTime;
uniform float uRange;
uniform float uShotK;
varying float vAlong;
varying float vAngle;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vColor;
varying float vK;
void main() {
  vec3 d = normalize(aD.xyz);
  vec3 side = normalize(abs(d.y) > 0.9 ? cross(d, vec3(1.0, 0.0, 0.0)) : cross(d, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(side, d);
  float along = position.y;
  vec2 ring = position.xz;
  float rad = aD.w * (0.12 + 0.88 * along); // it opens from a small mouth
  vec3 wp = aO.xyz + d * along * aO.w + (side * ring.x + up * ring.y) * rad;
  vWorld = wp;
  vNormal = normalize(side * ring.x + up * ring.y);
  vAlong = along;
  vAngle = atan(ring.y, ring.x);
  vColor = aC.rgb;
  float far = 1.0 - smoothstep(uRange * 0.8, uRange, distance(aO.xz, cameraPosition.xz));
  vK = aB.y * far * (1.0 + ${config.installs.breath.amp.toFixed(3)} * sin(uWorldTime * aB.x + aC.w)) * (1.0 - uShotK * 0.8);
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}
`
const SHAFT_FRAG = /* glsl */ `
uniform float uWorldTime;
uniform float uEdge;
uniform float uMotes;
uniform float uMoteSpeed;
uniform float uFogLeft;
varying float vAlong;
varying float vAngle;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vColor;
varying float vK;
${WATER}
float h12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
void main() {
  if (vK <= 0.0) discard;
  vec3 V = normalize(cameraPosition - vWorld);
  // softest at its silhouette (where you see along its skin), fading along its length and at its mouth: never a hard edge
  float facing = pow(abs(dot(normalize(vNormal), V)), uEdge);
  float len = smoothstep(0.0, 0.12, vAlong) * pow(1.0 - vAlong, 1.6);
  // a few slow motes drifting along it
  vec2 cell = vec2(floor(vAngle * 3.0), floor(vAlong * 9.0 - uWorldTime * uMoteSpeed));
  float m = smoothstep(0.94, 1.0, h12(cell)) * uMotes;
  float d = uFogDensity * uFogLeft * length(vWorld - cameraPosition);
  float a = vK * facing * len * (1.0 + m) * exp(-d * d);
  gl_FragColor = vec4(vColor * a, 1.0);
}
`

export function installMaterial(water) {
  const m = panelMaterial(water)
  const uniforms = { ...m.uniforms, ...LIGHT_UNIFORMS, ...ASSET_UNIFORMS, uRed: { value: 0 }, uRange: { value: config.installs.range }, uSink: { value: config.installs.sink }, uShotK: { value: 0 } }
  uniforms.uLit = { value: new Color(config.installs.ember).multiplyScalar(1.4) } // (the Fire ring's braziers' embers)
  m.dispose()
  return new ShaderMaterial({ uniforms, vertexShader: INSTALL_VERT, fragmentShader: PART_FRAG })
}
export function glowMaterial(water) {
  const S = config.installs.sprite
  return new ShaderMaterial({
    uniforms: { ...water, uWorldTime: LIGHT_UNIFORMS.uWorldTime, uStrength: { value: S.strength }, uGrow: { value: S.grow }, uShotK: { value: 0 }, uFogLeft: { value: config.installs.fogLeft } },
    vertexShader: GLOW_VERT,
    fragmentShader: GLOW_FRAG,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  })
}
export function shaftMaterial(water) {
  const S = config.installs.shaft
  return new ShaderMaterial({
    uniforms: { ...water, uWorldTime: LIGHT_UNIFORMS.uWorldTime, uRange: { value: config.installs.range }, uShotK: { value: 0 }, uEdge: { value: S.edge }, uMotes: { value: S.motes }, uMoteSpeed: { value: S.moteSpeed }, uFogLeft: { value: S.fogLeft } },
    vertexShader: SHAFT_VERT,
    fragmentShader: SHAFT_FRAG,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
  })
}
export const installsWarmUp = (water) => [installMaterial(water), glowMaterial(water), shaftMaterial(water)]

const hex = (h) => new Color(h)
function instanced(base, cap) {
  const g = new InstancedBufferGeometry()
  g.index = base.index
  for (const [k, a] of Object.entries(base.attributes)) g.setAttribute(k, a)
  for (const name of ['aP', 'aS', 'aT']) {
    const a = new InstancedBufferAttribute(new Float32Array(Math.max(1, cap) * 4), 4)
    a.setUsage(35048) // DynamicDrawUsage: re-sent after a walk
    g.setAttribute(name, a)
  }
  g.instanceCount = 0
  return g
}

export default function Installs({ quality, water }) {
  const st = useMemo(() => createInstalls(installPlan()), [])
  const mat = useMemo(() => installMaterial(water), [water])
  const draws = useMemo(
    () =>
      st.packs.map((pk) => {
        const base = installGeometry(pk.name)
        const geo = instanced(base, pk.cap)
        pk.aP = geo.attributes.aP.array
        pk.aS = geo.attributes.aS.array
        pk.aT = geo.attributes.aT.array
        return { pk, geo, base, seen: -1, ref: { current: null } }
      }),
    [st],
  )
  // every lamp's soft halo (one draw, static) and every beam's soft shaft (one draw, static)
  const glow = useMemo(() => {
    const H = haloList(installPlan())
    const base = new PlaneGeometry(1, 1)
    const g = new InstancedBufferGeometry()
    g.index = base.index
    g.setAttribute('position', base.attributes.position)
    g.setAttribute('aP', new InstancedBufferAttribute(H.aP, 4))
    g.setAttribute('aC', new InstancedBufferAttribute(H.aC, 4))
    g.setAttribute('aRate', new InstancedBufferAttribute(H.aRate, 1))
    g.instanceCount = H.n
    return { geo: g, base, mat: glowMaterial(water) }
  }, [water])
  const shafts = useMemo(() => {
    const H = shaftList(installPlan())
    const base = new CylinderGeometry(1, 1, 1, 18, 6, true).translate(0, 0.5, 0)
    const g = new InstancedBufferGeometry()
    g.index = base.index
    g.setAttribute('position', base.attributes.position)
    g.setAttribute('aO', new InstancedBufferAttribute(H.aO, 4))
    g.setAttribute('aD', new InstancedBufferAttribute(H.aD, 4))
    g.setAttribute('aC', new InstancedBufferAttribute(H.aC, 4))
    g.setAttribute('aB', new InstancedBufferAttribute(H.aB, 2))
    g.instanceCount = H.n
    return { geo: g, base, mat: shaftMaterial(water) }
  }, [water])
  useEffect(
    () => () => {
      for (const d of draws) {
        d.geo.dispose()
        d.base.dispose()
      }
      mat.dispose()
      glow.geo.dispose()
      glow.base.dispose()
      glow.mat.dispose()
      shafts.geo.dispose()
      shafts.base.dispose()
      shafts.mat.dispose()
    },
    [draws, mat, glow, shafts],
  )
  // their light (one each, registered once: the nearest lights win the fixed slots) and their keep outs
  useEffect(() => addLights(installLights(installPlan())), [])
  useEffect(() => {
    const bs = installBlockers().map((b) => ({ ...b, h: 1.5 })) // (soft: 1 kept)
    live.blockers.push(...bs)
    return () => {
      for (const b of bs) {
        const i = live.blockers.indexOf(b)
        if (i >= 0) live.blockers.splice(i, 1)
      }
    }
  }, [])
  st.share = quality.installs ?? 1
  useFrame((state) => {
    const t0 = performance.now()
    st.camX = state.camera.position.x
    st.camZ = state.camera.position.z
    if (stepInstalls(st)) {
      for (const d of draws) {
        if (d.seen === d.pk.version) continue
        d.seen = d.pk.version
        d.geo.instanceCount = d.pk.count
        const a = d.geo.attributes
        for (const at of [a.aP, a.aS, a.aT]) {
          at.clearUpdateRanges()
          at.addUpdateRange(0, Math.max(1, d.pk.count) * 4)
          at.needsUpdate = true
        }
        if (d.ref.current) d.ref.current.visible = d.pk.count > 0
      }
    }
    const k = finalShot.k
    mat.uniforms.uShotK.value = k
    glow.mat.uniforms.uShotK.value = k
    shafts.mat.uniforms.uShotK.value = k
    note('world: light installations', performance.now() - t0)
  })
  return (
    <>
      {draws.map((d) => (
        <mesh key={d.pk.name} ref={d.ref} geometry={d.geo} material={mat} frustumCulled={false} visible={false} renderOrder={4} />
      ))}
      <mesh geometry={glow.geo} material={glow.mat} frustumCulled={false} renderOrder={47} />
      <mesh geometry={shafts.geo} material={shafts.mat} frustumCulled={false} renderOrder={46} />
    </>
  )
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [
  { name: 'light installations', vertexShader: INSTALL_VERT, fragmentShader: PART_FRAG },
  { name: 'light installations: their halos', vertexShader: GLOW_VERT, fragmentShader: GLOW_FRAG },
  { name: 'light installations: their soft shafts', vertexShader: SHAFT_VERT, fragmentShader: SHAFT_FRAG },
]
void KINDS
