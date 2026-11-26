import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import { AnimationMixer, Color, Frustum, Matrix4, ShaderMaterial, Sphere, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import config from '../game.config.js'
import { live } from '../engine/live.js'
import { glide } from '../opening/align.js'
import { WATER, gatePulse } from './shaders.js'

// YOUR MAN in 3D, in the opening only (Run 7: the game is first person).
// He stands where the painted man stands while the painting melts, and
// dissolves as the glide reaches his eyes. After landing he is not drawn
// and his bones are not moved at all (no cost); the file stays so he can
// come back later. Quaternius's CC0 "Animated Human"
// (public/models/man.glb, made by tools/build-man.mjs), dressed like the
// painting by this shader: dark hoodie with the hood up, dark cargo pants,
// boots, and the thin glowing pentagon in a circle on his back. The hood
// (Run 5) is a closed fabric solid: its inside is shaded dark and the rim
// light never reaches the face or the opening (COLOR_0.b says where it may). The Gate's
// gold light falls on him and wraps his edges (the painting's rim light),
// the lantern lights him when he's near, and the fog takes him like the world.
// Player.jsx says where he is and how fast he goes (live.man); this blends
// his Idle, Walk and Run so his steps match his speed (no sliding feet).
// Cheap: one skinned mesh, one material (one draw call), and his bones are
// only moved while he is on screen in the opening.

const MODEL_URL = `${import.meta.env?.BASE_URL ?? './'}${config.man.model}`

const VERT = /* glsl */ `
#include <skinning_pars_vertex>
varying vec3 vWorld;
varying vec3 vNormal;
flat varying float vPart; // which part (× 1/8): hoodie, pants, boots, skin, hood, hood inside, head inside (flat: a triangle never blends two parts)
varying vec3 vTag;    // facing backward (g: the badge), how much the rim light may touch it (b)
varying vec2 vBack;   // where on his back (meters: across, up from his soles)
void main() {
  #include <skinbase_vertex>
  #include <begin_vertex>
  #include <beginnormal_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec4 wp = modelMatrix * vec4(transformed, 1.0);
  vWorld = wp.xyz;
  vNormal = normalize(mat3(modelMatrix) * objectNormal);
  vPart = color.r;
  vTag = color.rgb;
  vBack = uv;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

const FRAG = /* glsl */ `
uniform vec3 uHoodie;
uniform vec3 uPants;
uniform vec3 uBoots;
uniform vec3 uSkin;
uniform vec3 uHood;       // the hood's fabric (outside)
uniform vec3 uHoodIn;     // inside the hood: dark
uniform float uHoodRim;   // how much of the rim light its outer edge gets (softly)
uniform float uAmbient;
uniform vec3 uGateC;
uniform vec2 uGateFall;   // reach (m), what's left far away (0 to 1)
uniform vec3 uRimColor;
uniform float uRim;
uniform vec4 uBadge;      // height (m), radius (m), line width (m), glow
uniform vec3 uBadgeColor;
uniform float uFade;      // 1 = all there; less dissolves him (first person)
varying vec3 vWorld;
varying vec3 vNormal;
flat varying float vPart;
varying vec3 vTag;
varying vec2 vBack;
${WATER}
void main() {
  if (uFade < 0.999 && fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453) > uFade) discard;
  float part = floor(vPart * 8.0 + 0.5);
  vec3 alb = part < 0.5 ? uHoodie : part < 1.5 ? uPants : part < 2.5 ? uBoots : part < 3.5 ? uSkin : part < 4.5 ? uHood : uHoodIn;
  vec3 N = normalize(vNormal);
  vec3 V = normalize(cameraPosition - vWorld);
  // the soft light from the surface above
  float sky = clamp(dot(N, normalize(vec3(0.25, 1.0, 0.35))), 0.0, 1.0) * 0.6 + 0.4 * (N.y * 0.5 + 0.5);
  vec3 col = alb * uAmbient * (0.35 + 0.9 * sky);
  // inside the hood (and the head under it): dark and soft, no gold, no rim
  if (part > 4.5) {
    col = alb * uAmbient * (0.3 + 0.4 * sky) + lampLight(vWorld, N) * alb * 0.6;
    gl_FragColor = vec4(applyFog(col, vWorld), 1.0);
    return;
  }
  // the Gate's gold light, from the column (strong near it, a little everywhere)
  vec3 toG = vec3(-vWorld.x, 5.0 - vWorld.y, -vWorld.z);
  vec3 L = normalize(toG);
  float gk = (uGateFall.y + exp(-max(0.0, length(vWorld.xz) - 3.0) / uGateFall.x)) * uPulse;
  col += alb * uGateC * gk * max(dot(N, L), 0.0);
  // ...and wrapping his edges when he stands between you and it (the rim)
  float rim = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0);
  float behind = smoothstep(-0.3, 0.7, dot(-V, L));
  // (never on the face or around the hood's opening: vTag.b is 0 there,
  // and the hood's outer edge gets only a soft share)
  col += uRimColor * rim * (0.25 + 0.75 * behind) * gk * uRim * vTag.b * (part > 3.5 ? uHoodRim : 1.0);
  // the lantern, when he's near it
  vec3 lamp = lampLight(vWorld, N);
  col += lamp * (alb * 1.5 + rim * 0.6);
  // the badge: a thin glowing circle with a pentagon (point up) inside
  if (part < 0.5 && vTag.y > 0.3) {
    vec2 q = vec2(vBack.x, vBack.y - uBadge.x);
    float r = length(q);
    float lw = max(uBadge.z, fwidth(r) * 1.2);
    float ring = 1.0 - smoothstep(lw * 0.5, lw * 1.5, abs(r - uBadge.y));
    float seg = 6.2831853 / 5.0;
    float aa = mod(atan(q.x, q.y), seg) - seg * 0.5;
    float pr = uBadge.y * 0.68 * cos(seg * 0.5) / cos(aa);
    float pent = 1.0 - smoothstep(lw * 0.5, lw * 1.5, abs(r - pr));
    col += uBadgeColor * max(ring, pent) * uBadge.w * smoothstep(0.3, 0.6, vTag.y);
  }
  gl_FragColor = vec4(applyFog(col, vWorld), 1.0);
}
`

export function manMaterial(water) {
  const M = config.man
  return new ShaderMaterial({
    uniforms: {
      ...water,
      uHoodie: { value: new Color(M.hoodie) },
      uPants: { value: new Color(M.pants) },
      uBoots: { value: new Color(M.boots) },
      uSkin: { value: new Color(M.skin) },
      uHood: { value: new Color(M.hood) },
      uHoodIn: { value: new Color(M.hoodInside) },
      uHoodRim: { value: M.hoodRim },
      uAmbient: { value: M.light },
      uGateC: { value: new Color(config.world.gate.colorGold).multiplyScalar(M.gateLight) },
      uGateFall: { value: [M.gateReach, M.gateFar] },
      uRimColor: { value: new Color(M.rimColor) },
      uRim: { value: M.rim },
      uBadge: { value: [M.badgeHeight, M.badgeRadius, M.badgeLine, M.badgeGlow] },
      uBadgeColor: { value: new Color(M.badgeColor) },
      uFade: { value: 1 },
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
    vertexColors: true,
  })
}

const smooth = (a, b, v) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export default function ManModel({ water }) {
  const M = config.man
  const gltf = useLoader(GLTFLoader, MODEL_URL, (loader) => loader.setMeshoptDecoder(MeshoptDecoder))
  const group = useRef()
  const material = useMemo(() => manMaterial(water), [water])
  const { root, mixer, act, clips } = useMemo(() => {
    const r = gltf.scene
    r.traverse((o) => {
      if (o.isSkinnedMesh || o.isMesh) {
        o.material = material
        o.frustumCulled = false // culled here, as a whole (below)
      }
    })
    const mx = new AnimationMixer(r)
    const get = (name) => gltf.animations.find((c) => c.name === name)
    const c = { idle: get('Idle'), walk: get('Walk'), run: get('Run') }
    const a = {}
    for (const [k, clip] of Object.entries(c)) {
      a[k] = mx.clipAction(clip)
      a[k].play()
      a[k].setEffectiveWeight(k === 'idle' ? 1 : 0)
      if (k !== 'idle') a[k].timeScale = 0 // walk and run are posed by hand, on one shared stride phase
    }
    return { root: r, mixer: mx, act: a, clips: c }
  }, [gltf, material])
  useEffect(() => () => material.dispose(), [material])

  const st = useRef({ phase: 0, w: { idle: 1, walk: 0, run: 0 } })
  const view = useMemo(() => ({ fr: new Frustum(), m: new Matrix4(), s: new Sphere(new Vector3(), 1.2) }), [])

  useFrame((state, dt) => {
    const man = live.man
    const g = group.current
    // after landing (first person): never drawn, never posed
    if (glide.phase === 'world' || man.fade <= 0.02) {
      if (g.visible) g.visible = false
      return
    }
    g.visible = true
    material.uniforms.uFade.value = man.fade
    g.position.set(man.x, man.y, man.z)
    g.rotation.set(0, man.yaw + Math.PI, 0) // the model faces +z; yaw 0 faces north (−z)
    // the Gate's breathing reaches him too
    material.uniforms.uRim.value = M.rim * gatePulse(state.clock.elapsedTime)
    // off screen: no bone work at all
    const cam = state.camera
    view.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    view.fr.setFromProjectionMatrix(view.m)
    view.s.center.set(man.x, man.y + 0.9, man.z)
    if (!view.fr.intersectsSphere(view.s)) return

    // the blend: idle → walk → run by speed, all on one stride phase so the
    // planted foot moves back exactly as fast as he moves forward
    const s = man.speed
    const move = smooth(0.05, 0.9, s)
    const t = Math.max(0, Math.min(1, (s - M.walkStride) / (M.runStride - M.walkStride)))
    const k = 1 - Math.exp(-M.blendSpeed * dt)
    const w = st.current.w // (no new objects each frame)
    w.idle += (1 - move - w.idle) * k
    w.walk += (move * (1 - t) - w.walk) * k
    w.run += (move * t - w.run) * k
    act.idle.setEffectiveWeight(w.idle)
    act.walk.setEffectiveWeight(w.walk)
    act.run.setEffectiveWeight(w.run)
    const cycle = M.walkStride * clips.walk.duration * (1 - t) + M.runStride * clips.run.duration * t // meters per stride cycle
    st.current.phase = (st.current.phase + (dt * s) / Math.max(0.1, cycle)) % 1
    act.walk.time = st.current.phase * clips.walk.duration
    act.run.time = st.current.phase * clips.run.duration
    mixer.update(dt)
  })

  return (
    <group ref={group} renderOrder={22}>
      <primitive object={root} />
    </group>
  )
}

// For the Node shader check (test/shaders.test.js).
export const SHADERS = [{ name: 'man', vertexShader: VERT, fragmentShader: FRAG, skinned: true, vertexColors: true }]
