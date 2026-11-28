import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, ShaderMaterial, SphereGeometry } from 'three'
import config from '../game.config.js'
import { WATER } from './shaders.js'

// (Run 25) THE SUN AND THE MOON's draw (plain JS, so the Node tests build it:
// world/Sky.jsx mounts it). ONE additive draw for both: each a small glowing
// sphere and a soft halo facing you, placed by the shader from one fixed
// uniform array (uOrb, written by sky.js stepSky: no matrix, nothing made
// per frame). The sun: a warm yellow face, a little darker at its rim. The
// moon: pale blue white, its lit side facing the sun with its phase from
// the angle between them round the Gate, dark at new moon (additive: its
// dark side is simply not there), its halo × its phase. Their glow sees the
// fog (fogTau, thinner: sky.fogLeft). Dimmed to nothing in the final shot
// (uOrb's dimming).

const VERT = /* glsl */ `
attribute float aWho;    // 0 the sun, 1 the moon
attribute float aKind;   // 0 its sphere, 1 its halo
attribute vec2 aCorner;  // a halo's corner (−1..1)
uniform vec4 uOrb[3];    // the sun: x, y, z, its dimming; the moon: x, y, z, its lit share; cos and sin of the angle between them, the dimming, unused
uniform vec4 uSize;      // the sun's radius, the moon's, the sun's halo radius, the moon's (meters)
varying vec3 vWorld;
varying vec3 vN;
varying vec2 vUV;
varying float vWho;
varying float vKind;
void main() {
  vWho = aWho;
  vKind = aKind;
  vUV = aCorner;
  vN = normal;
  vec3 c = aWho < 0.5 ? uOrb[0].xyz : uOrb[1].xyz;
  float on = uOrb[2].z * (aWho < 0.5 ? 1.0 : step(0.002, uOrb[1].w));
  if (on < 0.002) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // dimmed (the final shot) or a new moon: no pixels
    vWorld = vec3(0.0);
    return;
  }
  vec3 wp;
  if (aKind < 0.5) {
    wp = c + position * (aWho < 0.5 ? uSize.x : uSize.y);
  } else {
    vec3 toCam = normalize(cameraPosition - c);
    vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), toCam) + vec3(1e-5, 0.0, 0.0));
    vec3 up = cross(toCam, right);
    wp = c + (right * aCorner.x + up * aCorner.y) * (aWho < 0.5 ? uSize.z : uSize.w);
  }
  vWorld = wp;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}
`
const FRAG = /* glsl */ `
uniform vec4 uOrb[3];
uniform vec3 uSunC;
uniform vec3 uMoonC;
uniform vec4 uGlow;      // the sun's face, the moon's lit face, the sun's halo, the moon's halo
uniform float uTerm;     // the moon's terminator's softness
uniform float uFogLeft;
varying vec3 vWorld;
varying vec3 vN;
varying vec2 vUV;
varying float vWho;
varying float vKind;
${WATER}
void main() {
  vec3 V = normalize(cameraPosition - vWorld);
  vec3 col;
  float lit = uOrb[1].w;
  if (vKind < 0.5) {
    vec3 N = normalize(vN);
    float facing = max(dot(N, V), 0.0);
    if (vWho < 0.5) {
      col = uSunC * uGlow.x * (0.7 + 0.3 * facing); // a warm face, a little darker at its rim
    } else {
      // its lit side faces the sun; its phase from the angle between them (the light turned from you toward the sun)
      vec3 m = uOrb[1].xyz;
      vec3 Vm = normalize(cameraPosition - m);
      vec3 toSun = normalize(uOrb[0].xyz - m);
      vec3 side = toSun - dot(toSun, Vm) * Vm;
      side = length(side) > 1e-4 ? normalize(side) : vec3(0.0, 1.0, 0.0);
      vec3 L = -uOrb[2].x * Vm + uOrb[2].y * side;
      float day = smoothstep(-uTerm, uTerm, dot(N, L));
      col = uMoonC * uGlow.y * day * (0.82 + 0.18 * facing);
    }
  } else {
    float r = length(vUV);
    float a = exp(-r * r * 4.5) * (1.0 - smoothstep(0.7, 1.0, r));
    col = vWho < 0.5 ? uSunC * uGlow.z * a : uMoonC * uGlow.w * a * lit;
  }
  float dist = length(vWorld - cameraPosition);
  gl_FragColor = vec4(col * uOrb[2].z * exp(-fogTau(dist, fogB(vWorld), uFogLeft)), 1.0);
}
`

export function skyMaterial(water) {
  const S = config.sky
  return new ShaderMaterial({
    name: 'the sun and the moon',
    uniforms: {
      ...water,
      uOrb: { value: new Float32Array(12) },
      uSize: { value: new Float32Array([S.sun.size / 2, S.moon.size / 2, (S.sun.size / 2) * S.sun.halo.size, (S.moon.size / 2) * S.moon.halo.size]) },
      uSunC: { value: new Color(S.sun.color) },
      uMoonC: { value: new Color(S.moon.color) },
      uGlow: { value: new Float32Array([S.sun.glow, S.moon.glow, S.sun.halo.strength, S.moon.halo.strength]) },
      uTerm: { value: S.moon.terminator },
      uFogLeft: { value: S.fogLeft },
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  })
}

// both orbs: a unit sphere and a halo quad each (the shader places and sizes them)
export function buildSky() {
  const ball = new SphereGeometry(1, 32, 18)
  const bp = ball.attributes.position.array
  const bn = ball.attributes.normal.array
  const bi = ball.index.array
  const nv = bp.length / 3
  const total = (nv + 4) * 2
  const pos = new Float32Array(total * 3)
  const nrm = new Float32Array(total * 3)
  const who = new Float32Array(total)
  const kind = new Float32Array(total)
  const corner = new Float32Array(total * 2)
  const index = []
  let v = 0
  for (let w = 0; w < 2; w++) {
    const v0 = v
    pos.set(bp, v * 3)
    nrm.set(bn, v * 3)
    who.fill(w, v, v + nv)
    v += nv
    for (const i of bi) index.push(v0 + i)
    const h0 = v
    for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      corner.set([cx, cy], v * 2)
      nrm.set([0, 0, 1], v * 3)
      who[v] = w
      kind[v] = 1
      v++
    }
    index.push(h0, h0 + 1, h0 + 2, h0, h0 + 2, h0 + 3)
  }
  ball.dispose()
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(pos, 3))
  g.setAttribute('normal', new BufferAttribute(nrm, 3))
  g.setAttribute('aWho', new BufferAttribute(who, 1))
  g.setAttribute('aKind', new BufferAttribute(kind, 1))
  g.setAttribute('aCorner', new BufferAttribute(corner, 2))
  g.setIndex(index)
  return g
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [{ name: 'the sun and the moon', vertexShader: VERT, fragmentShader: FRAG }]
