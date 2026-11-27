import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, InstancedBufferAttribute, InstancedBufferGeometry, PlaneGeometry, ShaderMaterial, Vector4 } from 'three'
import config from '../game.config.js'
import { note } from '../engine/busy.js'
import { PARTICLE_UNIFORMS, SLOTS, particleFx, stepEmitters } from './particles.js'
import { shared } from './materials.js'
import { WATER, rand } from './shaders.js'

// THE PARTICLE POOL (Run 9): ONE instanced draw, ONE shader, a fixed pool
// of particles (config.particles.pool; the quality ladder draws a share of
// it by instance count, never by changing the shader). Nothing is made or
// moved on the CPU: every particle loops on its own seeded timing (a whole
// number of loops per 300 s, so the clock's wrap never shows) round one of
// the emitter slots that particles.js fills each frame. Particle i belongs
// to slot i mod slots, so drawing fewer thins every slot evenly.
//  spark  a burst flying back out of what the laser hits, streaks that fall
//  steam  a puff out of a valve, slowing, rising and growing
//  bubble rising from a spot on the sand with a wobble (a ring and a glint)
//  wisp   a big soft patch of fog drifting low over the sand
//  mote   a tiny glow rising slowly over a crystal cluster
//  drift  (Run 18) a speck carried along its emitter's direction: the water's current motes, the earth's silt
// Additive light, fogged like the world, faded right in front of your eyes.

const VERT = /* glsl */ `
#define SLOTS ${SLOTS}
attribute vec4 aSeed;     // slot, three random numbers
uniform vec4 uEmitA[SLOTS];
uniform vec4 uEmitB[SLOTS];
uniform vec4 uEmitC[SLOTS];
uniform vec4 uKSpark;     // size (m), speed (m/s), seconds a loop, strength
uniform vec4 uKSteam;
uniform vec4 uKBubble;
uniform vec4 uKWisp;
uniform vec4 uKMote;
uniform float uSparkLen;
uniform float uTime;
varying vec2 vUv;
varying vec3 vColor;
varying float vKind;
varying float vFade;
varying vec3 vWorld;
vec3 h3(float n) { return fract(sin(vec3(n, n + 1.7, n + 3.3) * vec3(127.1, 269.5, 419.2)) * 43758.5453); }
void main() {
  int s = int(aSeed.x + 0.5);
  vec4 A = uEmitA[s];
  vec4 B = uEmitB[s];
  vec4 C = uEmitC[s];
  float kind = floor(A.w + 0.001);
  vUv = uv;
  vKind = kind;
  vColor = vec3(0.0);
  vFade = 0.0;
  vWorld = vec3(0.0);
  if (kind < 0.5 || C.w <= 0.0) {
    gl_Position = vec4(0.0, 0.0, -2.0, 1.0); // asleep: off screen, nothing drawn
    return;
  }
  float esize = max(fract(A.w + 0.001) * 10.0, 0.05);
  vec4 K = kind < 1.5 ? uKSpark : kind < 2.5 ? uKSteam : kind < 3.5 ? uKBubble : kind < 4.5 ? uKWisp : uKMote;
  float period = K.z;
  float run = uTime / period + aSeed.y;
  float cyc = floor(run);
  float age = fract(run);
  vec3 rnd = h3(aSeed.z * 91.7 + cyc * 13.37 + aSeed.x * 7.1 + aSeed.w * 3.9);
  float t = age * period;
  vec3 p = A.xyz;
  vec3 vel = vec3(0.0, 1.0, 0.0);
  float size = K.x * esize;
  float fade = 1.0;
  if (kind < 1.5) {
    // a spark: three staggered bursts a loop, out of the hit, falling a little
    vec3 dir = normalize(B.xyz + (rnd * 2.0 - 1.0) * B.w);
    float sp = K.y * (0.3 + 0.7 * rnd.x);
    vel = dir * sp + vec3(0.0, -3.0, 0.0) * t;
    p += dir * sp * t + vec3(0.0, -1.5, 0.0) * t * t;
    fade = (1.0 - age) * (1.0 - age);
  } else if (kind < 2.5) {
    // steam: out of the valve along its direction, slowing, rising, growing
    vec3 dir = normalize(B.xyz + (rnd - 0.5) * B.w);
    float sp = K.y * (0.6 + 0.4 * rnd.y);
    p += dir * sp * (1.0 - exp(-t * 1.5)) / 1.5 + vec3(0.0, 0.22 * t, 0.0) + (rnd - 0.5) * 0.12 * t;
    size *= 0.3 + 1.4 * age;
    fade = smoothstep(0.0, 0.12, age) * (1.0 - age);
  } else if (kind < 3.5) {
    // a bubble: from a spot in the emitter's circle, rising with a wobble
    float a = rnd.x * 6.2832;
    float r = sqrt(rnd.y) * B.w;
    p += vec3(cos(a) * r, 0.0, sin(a) * r);
    p.y += K.y * (0.7 + 0.6 * rnd.z) * t;
    p.x += sin(t * 3.0 + rnd.z * 9.0) * 0.05;
    p.z += cos(t * 2.6 + rnd.x * 7.0) * 0.05;
    size *= 0.5 + rnd.z;
    fade = smoothstep(0.0, 0.08, age) * (1.0 - smoothstep(0.8, 1.0, age));
  } else if (kind < 4.5) {
    // a wisp of fog low over the sand, drifting
    float a = rnd.x * 6.2832;
    float r = sqrt(rnd.y) * B.w;
    p += vec3(cos(a) * r, 0.3 + rnd.z * 0.6, sin(a) * r);
    p.xz += (B.xz + vec2(cos(rnd.z * 6.2832), sin(rnd.z * 6.2832))) * K.y * t;
    size *= 0.6 + 0.8 * rnd.z;
    fade = sin(age * 3.14159);
  } else if (kind > 5.5) {
    // (Run 18) a drifting speck: carried along the emitter's direction (meters a second) from a spot in its patch
    float a = rnd.x * 6.2832;
    float r = sqrt(rnd.y) * B.w;
    p += vec3(cos(a) * r, rnd.z * 2.0, sin(a) * r) + B.xyz * t;
    p.xz += vec2(sin(t * 0.9 + rnd.z * 8.0), cos(t * 0.7 + rnd.x * 5.0)) * 0.2;
    fade = sin(age * 3.14159);
  } else {
    // a mote rising slowly over a crystal cluster
    float a = rnd.x * 6.2832;
    float r = sqrt(rnd.y) * B.w;
    p += vec3(cos(a) * r, rnd.z * 0.8, sin(a) * r);
    p.y += K.y * t;
    p.xz += vec2(sin(t * 1.3 + rnd.z * 8.0), cos(t * 1.1 + rnd.x * 5.0)) * 0.12;
    fade = sin(age * 3.14159);
  }
  vColor = C.rgb * C.w * K.w;
  float dist = length(p - cameraPosition);
  vFade = fade * smoothstep(0.25, 1.2, dist); // never a big blob right in your eyes
  vec3 wp;
  if (kind < 1.5) {
    // a streak along its flight
    vec3 ax = normalize(vel + vec3(0.0, 1e-4, 0.0));
    vec3 sd = cross(ax, normalize(cameraPosition - p));
    float sl = length(sd);
    sd = sl > 1e-4 ? sd / sl : vec3(1.0, 0.0, 0.0);
    wp = p + ax * position.y * (size + uSparkLen * length(vel) * 0.25) + sd * position.x * size;
  } else {
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    wp = p + (right * position.x + up * position.y) * size;
  }
  vWorld = wp;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}
`

const FRAG = /* glsl */ `
varying vec2 vUv;
varying vec3 vColor;
varying float vKind;
varying float vFade;
varying vec3 vWorld;
${WATER}
void main() {
  vec2 q = vUv * 2.0 - 1.0;
  float r2 = dot(q, q);
  float a;
  if (vKind < 1.5) a = exp(-q.x * q.x * 5.0) * exp(-q.y * q.y * 1.2);
  else if (vKind < 2.5) a = exp(-r2 * 2.5) * (1.0 - smoothstep(0.7, 1.0, sqrt(r2)));
  else if (vKind < 3.5) {
    float r = sqrt(r2);
    vec2 g = q - vec2(-0.35, 0.35);
    a = (1.0 - smoothstep(0.82, 1.0, r)) * (0.12 + 0.88 * smoothstep(0.5, 0.92, r)) + 0.9 * exp(-dot(g, g) * 40.0);
  } else if (vKind < 4.5) a = exp(-r2 * 3.0) * (1.0 - smoothstep(0.75, 1.0, sqrt(r2)));
  else a = exp(-r2 * 6.0);
  float fog = fogAmount(length(vWorld - cameraPosition));
  gl_FragColor = vec4(vColor * a * vFade * (1.0 - fog), 1.0);
}
`

const k4 = (k) => new Vector4(k.size, k.speed, k.seconds, k.strength)

export function particleMaterial(water) {
  const P = config.particles
  return new ShaderMaterial({
    uniforms: {
      ...water,
      ...PARTICLE_UNIFORMS,
      uKSpark: { value: k4(P.spark) },
      uKSteam: { value: k4(P.steam) },
      uKBubble: { value: k4(P.bubble) },
      uKWisp: { value: k4(P.wisp) },
      uKMote: { value: k4(P.mote) },
      uSparkLen: { value: P.spark.length },
      uTime: shared.uTime,
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  })
}

// The pool: a quad per particle, each with its slot and three random numbers.
function poolGeometry(n) {
  const quad = new PlaneGeometry(1, 1)
  const geo = new InstancedBufferGeometry()
  geo.index = quad.index
  geo.setAttribute('position', quad.attributes.position)
  geo.setAttribute('uv', quad.attributes.uv)
  const seed = new Float32Array(n * 4)
  const r = rand(9091)
  for (let i = 0; i < n; i++) {
    seed[i * 4] = i % SLOTS
    seed[i * 4 + 1] = r()
    seed[i * 4 + 2] = r()
    seed[i * 4 + 3] = r()
  }
  geo.setAttribute('aSeed', new InstancedBufferAttribute(seed, 4))
  geo.instanceCount = n
  return geo
}

export default function Particles({ quality, water }) {
  const P = config.particles
  const geo = useMemo(() => poolGeometry(P.pool), [P.pool])
  const mat = useMemo(() => particleMaterial(water), [water])
  useEffect(
    () => () => {
      geo.dispose()
      mat.dispose()
    },
    [geo, mat],
  )
  // the quality ladder draws a share of the pool (instance count only: no recompile)
  geo.instanceCount = Math.max(SLOTS, Math.round(P.pool * quality.particles))
  const ref = useRef()
  useFrame((state) => {
    const t0 = performance.now()
    const f = particleFx
    f.now = state.clock.elapsedTime
    f.camX = state.camera.position.x
    f.camZ = state.camera.position.z
    stepEmitters(f)
    note('world: particles', performance.now() - t0)
  })
  return <mesh ref={ref} geometry={geo} material={mat} frustumCulled={false} renderOrder={50} />
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [{ name: 'particles', vertexShader: VERT, fragmentShader: FRAG }]
