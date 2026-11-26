// LAYER: the base picture, plus slow light shafts drifting down from the
// surface and moving caustic light on the sand. Settings: config.scene
// The picture never moves with the mouse (Portal.jsx pins this layer). Only
// the light rays slide (scene.raysDepth) and move a little up and down.
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending } from 'three'
import { usePortal, useLayer, color, introTime, beat, smooth, introLine, verticalShift, liveGate } from '../layout.js'
import { NOISE, useShader, VERT as LAYER_VERT } from '../glsl.js'

// The picture. During the opening it starts in the dark: the gate is shut
// (black) except for the part that has opened, and the gate's light spreads
// outward from it over the water and sand. Before the light reaches them,
// the gate, a margin around it and anything warm and bright (its painted
// glow on the water and sand) are fully black, not just dim, so nothing of
// the gate shows before the line. Once open, this is a plain copy.
const BASE_FRAG = /* glsl */ `
uniform sampler2D uImage;
uniform vec4 uGate;       // gate center (xy) and size (zw), in picture 0..1 coords (y up)
uniform float uAspect;    // picture width / height
uniform float uDark;      // brightness where the light hasn't reached yet (1 = no opening running)
uniform float uHalfW;     // how far the gate has opened from its middle (share of the gate's width)
uniform float uSpill;     // how far the gate's light has spread (picture heights)
uniform float uLineGlow;  // the gold thread's glow on its surroundings
uniform vec3 uLine;       // the thread: its lower tip, upper tip (picture 0..1, y up), and how close the lower tip is to the sand (1 = there)
uniform vec3 uGlowColor;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(uImage, vUv).rgb;
  if (uDark < 1.0) {
    vec2 g = (vUv - uGate.xy) / uGate.zw;
    float inGate = (1.0 - smoothstep(0.46, 0.56, abs(g.x))) * (1.0 - smoothstep(0.48, 0.6, abs(g.y)));
    float slit = 1.0 - smoothstep(uHalfW - 0.05, uHalfW + 0.02, abs(g.x));
    vec2 d = (vUv - uGate.xy) * vec2(uAspect, 1.0);
    float spill = 1.0 - smoothstep(uSpill - 0.5, uSpill, length(d));
    float light = mix(spill, slit, inGate);
    vec2 q = max(abs(g) - 0.5, 0.0) * uGate.zw * vec2(uAspect, 1.0);   // distance outside the gate box (picture heights)
    float nearGate = 1.0 - smoothstep(0.0, 0.14, length(q));
    float lum = dot(c, vec3(0.299, 0.587, 0.114));
    float warm = smoothstep(0.0, 0.12, c.r - c.b);
    float glowy = max(nearGate, smoothstep(0.1, 0.35, lum) * warm);
    c *= mix(uDark * (1.0 - glowy), 1.0, light);
    // the thread lights the water around it (where it has reached) and pools
    // on the sand at its foot once its lower tip gets there
    float column = exp(-d.x * d.x * 2500.0) * smoothstep(uLine.x - 0.02, uLine.x + 0.02, vUv.y) * (1.0 - smoothstep(uLine.y - 0.02, uLine.y + 0.02, vUv.y));
    vec2 pool = vec2(d.x / 0.13, (vUv.y - (uGate.y - uGate.w * 0.5)) / 0.035);
    c += uGlowColor * uLineGlow * (column * 0.3 + exp(-dot(pool, pool)) * 0.55 * uLine.z);
  }
  gl_FragColor = vec4(c, 1.0);
}
`

const RAYS_FRAG = /* glsl */ `
#define OCTAVES 1
uniform float uTime;
uniform float uStrength;
uniform float uAspect;
uniform vec3 uColor;
uniform vec4 uGate;      // gate center (xy) and size (zw), picture 0..1 (y up)
uniform float uShut;     // 1 = the gate hasn't opened yet: no rays over it
varying vec2 vUv;
${NOISE}
void main() {
  float depth = 1.0 - vUv.y;                  // 0 at the surface, 1 at the bottom
  vec2 d = vUv - vec2(0.5, 1.35);              // rays fan out from above the top edge
  d.x *= uAspect;
  float ang = atan(d.x, -d.y);
  float t = uTime * 0.05;
  float r = smoothstep(0.55, 1.0, vnoise(vec2(ang * 16.0 + t * 2.0, t * 0.6)));
  r += 0.7 * smoothstep(0.58, 1.0, vnoise(vec2(ang * 37.0 - t * 1.4, 7.0 + t)));
#if RAY_LAYERS > 2
  r += 0.35 * smoothstep(0.5, 1.0, vnoise(vec2(ang * 70.0 + t * 3.0, 3.0 - t * 0.8)));
#else
  r *= 1.12;
#endif
  float fall = smoothstep(0.0, 0.06, depth) * (1.0 - smoothstep(0.1, 0.78, depth));
  float side = 0.55 + 0.45 * smoothstep(0.05, 0.3, abs(vUv.x - 0.5)); // gate already glows; favor the dark water
  vec2 q = max(abs(vUv - uGate.xy) / uGate.zw - 0.5, 0.0) * uGate.zw * vec2(uAspect, 1.0);
  float shut = uShut * (1.0 - smoothstep(0.0, 0.12, length(q)));
  gl_FragColor = vec4(uColor * r * fall * side * uStrength * (1.0 - shut), 1.0);
}
`

// Caustics: the classic "tileable water caustic" trick, laid onto the
// seafloor with a fake perspective so it shrinks toward the horizon.
const CAUSTIC_FRAG = /* glsl */ `
uniform float uTime;
uniform float uStrength;
uniform float uAspect;
uniform vec3 uColor;
uniform sampler2D uImage;
uniform vec4 uUvRect;
uniform vec4 uFeet;      // his soles: center x, y and half width, height (this plane's 0..1)
varying vec2 vUv;
#define TAU 6.28318530718
float caustic(vec2 uv, float time) {
  vec2 p = mod(uv * TAU, TAU) - 250.0;
  vec2 i = p;
  float c = 1.0;
  float inten = 0.005;
  for (int n = 0; n < ITER; n++) {
    float t = time * (1.0 - (3.5 / float(n + 1)));
    i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + t) / inten), p.y / (cos(i.y + t) / inten)));
  }
  c /= float(ITER);
  c = 1.17 - pow(c, 1.4);
  return pow(abs(c), 8.0);
}
void main() {
  float s = (1.0 - vUv.y) + 0.12;               // distance below the horizon
  vec2 ground = vec2((vUv.x - 0.5) * uAspect / s, 1.0 / s);
  float t = uTime * 0.5 + 23.0;
#if CAUSTIC_LAYERS > 1
  float c = caustic(ground * 0.55, t) * 0.65 + caustic(ground * 0.9 + 3.1, t * 0.8) * 0.45;
#else
  float c = caustic(ground * 0.55, t) * 1.0;
#endif
  vec3 base = texture2D(uImage, uUvRect.xy + vUv * uUvRect.zw).rgb;
  float lum = dot(base, vec3(0.299, 0.587, 0.114));
  float fade = smoothstep(1.0, 0.72, vUv.y) * smoothstep(0.0, 0.25, vUv.y + 0.1);
  float a = clamp(c, 0.0, 1.5) * fade * (0.25 + 1.4 * lum) * uStrength;
  // right around his feet and down his shadow, caustics only light bright
  // sand, never the dark shadow, so no light line opens under his soles
  vec2 f = (vUv - uFeet.xy) / uFeet.zw;
  float feet = 1.0 - smoothstep(0.6, 1.0, length(vec2(f.x, f.y > 0.0 ? f.y * 2.5 : f.y)));
  a *= mix(1.0, smoothstep(0.05, 0.3, lum), feet);
  gl_FragColor = vec4(uColor * a, 1.0);
}
`

export default function Scene() {
  const { layout, lay, textures, timeScale, quality, intro, config, parallax } = usePortal()
  const { order, settings: s } = useLayer()
  const raysRef = useRef()

  const base = useMemo(
    () => ({
      uImage: { value: textures.image },
      uGate: { value: [0.5, 0.5, 0.2, 0.5] },
      uAspect: { value: 1 },
      uDark: { value: 1 },
      uHalfW: { value: 1 },
      uSpill: { value: 9 },
      uLineGlow: { value: 0 },
      uLine: { value: [0, 0, 0] },
      uGlowColor: { value: color(config.gateSky.colorBright) },
    }),
    [textures.image, config],
  )
  const rays = useMemo(
    () => ({ uTime: { value: 0 }, uStrength: { value: 0 }, uAspect: { value: 1 }, uColor: { value: color(s.raysColor) }, uGate: { value: [0.5, 0.5, 0.2, 0.5] }, uShut: { value: 0 } }),
    [s.raysColor],
  )
  const caus = useMemo(
    () => ({
      uTime: { value: 0 },
      uStrength: { value: 0 },
      uAspect: { value: 1 },
      uColor: { value: color(s.causticsColor) },
      uImage: { value: textures.image },
      uUvRect: { value: [0, 0, 1, 1] },
      uFeet: { value: [0.5, 0.5, 0.1, 0.1] },
    }),
    [s.causticsColor, textures.image],
  )

  const baseMat = useShader({ uniforms: base, fragmentShader: BASE_FRAG, opaque: true })
  // Cost: caustics were 2 layers x 5 steps (10) in Run 1; now 2 x 3 (6),
  // or 1 x 3 on low quality. Rays: 3 noise lookups, 2 below high quality.
  const raysMat = useShader({ uniforms: rays, fragmentShader: RAYS_FRAG, defines: { RAY_LAYERS: quality.detail >= 2 ? 3 : 2 }, blending: AdditiveBlending })
  const causMat = useShader({
    uniforms: caus,
    fragmentShader: CAUSTIC_FRAG,
    defines: { ITER: 3, CAUSTIC_LAYERS: quality.detail >= 1 ? 2 : 1 },
    blending: AdditiveBlending,
  })

  const floorRect = { left: 0, right: 100, top: lay.seafloorTop, bottom: 100 }
  const floor = layout.rect(floorRect)

  useFrame((state) => {
    const t = state.clock.elapsedTime * timeScale
    // the opening: darkness → light rays come on → the gate opens and its light spreads
    const ic = config.intro
    const it = introTime(intro, state.clock.elapsedTime)
    const dark = smooth(beat(it, ic.darkness))
    const open = smooth(beat(it, ic.open))
    const g = liveGate(lay, config) // the gate runs up past the top of the picture: it's all dark until it opens
    base.uGate.value = [(g.left + g.right) / 200, 1 - (g.top + g.bottom) / 200, (g.right - g.left) / 100, (g.bottom - g.top) / 100]
    base.uAspect.value = layout.W / layout.H
    base.uDark.value = open >= 1 ? 1 : Math.min(0.999, (ic.darkLevel ?? 0.14) * dark)
    base.uHalfW.value = -0.06 + 0.68 * open
    base.uSpill.value = open * 1.9
    const line = introLine(it, ic)
    base.uLineGlow.value = line.glow
    // the thread starts at the orb's spot and reaches the sand and the top together
    const oy = 1 - lay.orb.y / 100
    const foot = 1 - lay.gate.bottom / 100
    base.uLine.value = [oy - line.grow * (oy - foot), oy + line.grow * (1.3 - oy), smooth(Math.max(0, (line.grow - 0.85) / 0.15))]
    rays.uTime.value = t * s.raysSpeed
    rays.uStrength.value = s.raysStrength * dark
    rays.uAspect.value = layout.W / layout.H
    rays.uGate.value = base.uGate.value
    rays.uShut.value = 1 - open
    // the light rays are far away: the only part of this layer that moves
    // with the mouse (sideways, and a little up and down)
    if (raysRef.current) {
      const rd = s.raysDepth ?? 0.35
      raysRef.current.position.x = layout.cx + parallax.current.x * (config.parallax.amount / 100) * layout.W * rd
      raysRef.current.position.y = layout.cy + verticalShift(config, parallax, layout, rd)
    }
    caus.uTime.value = t * s.causticsSpeed
    caus.uStrength.value = s.causticsStrength * open
    caus.uAspect.value = floor.w / floor.h / 4
    const r = layout.uvRect(floorRect)
    caus.uUvRect.value = r
    // his soles, in the sand plane's 0..1 (the pool under them reaches a bit
    // past his feet sideways and down his shadow)
    const fb = lay.figure
    const fh = 100 - lay.seafloorTop
    caus.uFeet.value = [(fb.left + fb.right) / 200, (100 - fb.bottom) / fh, ((fb.right - fb.left) / 100) * 0.5, 5 / fh]
  })

  return (
    <group>
      <mesh position={[layout.cx, layout.cy, 0]} renderOrder={order} material={baseMat}>
        <planeGeometry args={[layout.W, layout.H]} />
      </mesh>
      {s.caustics && (
        <mesh position={[floor.x, floor.y, 0]} renderOrder={order + 1} material={causMat}>
          <planeGeometry args={[floor.w, floor.h]} />
        </mesh>
      )}
      {s.rays && (
        <mesh ref={raysRef} position={[layout.cx, layout.cy, 0]} renderOrder={order + 2} material={raysMat}>
          <planeGeometry args={[layout.W, layout.H]} />
        </mesh>
      )}
    </group>
  )
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [
  { name: 'frame base', vertexShader: LAYER_VERT, fragmentShader: BASE_FRAG },
  ...[2, 3].map((n) => ({ name: `frame rays ${n}`, vertexShader: LAYER_VERT, fragmentShader: RAYS_FRAG, defines: { RAY_LAYERS: n } })),
  ...[1, 2].map((n) => ({ name: `frame caustics ${n}`, vertexShader: LAYER_VERT, fragmentShader: CAUSTIC_FRAG, defines: { ITER: 3, CAUSTIC_LAYERS: n } })),
]
