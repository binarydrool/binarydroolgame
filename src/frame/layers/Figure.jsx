// (Copied from the portal: artifacts/src/portal/layers/Figure.jsx.)
// LAYER: the man, cut out of the picture (src/assets/figure-*.png, made by
// npm run cutout), redrawn on top with the gate's light rimming his edges
// and breathing with the gate. Settings: config.figure
// He NEVER moves: no parallax, no lean, no sway (Portal.jsx pins this
// layer, and the picture he stands on). Under his feet the clean plate keeps
// the real picture (npm run cutout), so his real shadow touches his soles.
import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { usePortal, useLayer, color, gatePulse, introTime, beat, smooth } from '../layout.js'
import { useShader, VERT as LAYER_VERT } from '../glsl.js'

const FRAG = /* glsl */ `
uniform sampler2D uFigure;
uniform vec4 uUvRect;
uniform vec2 uTexel;
uniform float uRimWidth;
uniform float uRim;
uniform float uLight;   // opening: 1 = lit normally, low = a dark silhouette
uniform float uShut;    // opening: 1 = the gate is still shut (its painted glow on his edges stays black)
uniform vec3 uRimColor;
varying vec2 vUv;
void main() {
  vec2 uv = uUvRect.xy + vUv * uUvRect.zw;
  vec4 f = texture2D(uFigure, uv);
  if (f.a < 0.002) discard;
  // rim = how much of the surrounding ring is empty (background)
  float minA = 1.0;
  float sumA = 0.0;
  for (int i = 0; i < RIM_TAPS; i++) {
    float an = float(i) * 6.2832 / float(RIM_TAPS);
    vec2 o = vec2(cos(an), sin(an)) * uTexel * uRimWidth;
    float a = texture2D(uFigure, uv + o).a;
    minA = min(minA, a);
    sumA += a;
  }
  float edge = f.a * (1.0 - minA) * (0.55 + 0.45 * (1.0 - sumA / float(RIM_TAPS)));
  float feetFade = smoothstep(0.06, 0.16, vUv.y);        // no rim on his shoes or soles, where he meets the sand
  float topBias = 0.75 + 0.25 * vUv.y;                    // a touch stronger up top
  // before the gate opens, any of its warm painted glow caught in his cutout stays black
  float lum = dot(f.rgb, vec3(0.299, 0.587, 0.114));
  float warm = smoothstep(0.0, 0.12, f.r - f.b);
  vec3 base = f.rgb * (1.0 - uShut * smoothstep(0.08, 0.3, lum) * warm);
  vec3 col = base * uLight + uRimColor * edge * uRim * feetFade * topBias;
  col += uRimColor * 0.035 * uRim * f.a;                  // faint gold spill across his back
  gl_FragColor = vec4(col, f.a);
}
`

// A soft dark contact right where his soles meet the sand, on top of his
// real shadow (kept in the picture under him): darkest in a thin band at the
// sole line, fading a little up his shoes and further down the shadow.
const SHADOW_FRAG = /* glsl */ `
uniform float uStrength;
varying vec2 vUv;
void main() {
  float x = (vUv.x - 0.5) * 2.0;
  float y = vUv.y - 0.6;                                   // 0 = the sole line
  float across = exp(-x * x * 2.2);
  float down = y > 0.0 ? exp(-y * y * 60.0) : exp(-y * y * 9.0);
  gl_FragColor = vec4(vec3(0.01, 0.012, 0.016), clamp(across * down, 0.0, 1.0) * uStrength);
}
`

export default function Figure() {
  const { layout, lay, textures, timeScale, quality, intro, config } = usePortal()
  const { order, settings: s } = useLayer()
  const box = layout.rect(lay.figure)
  const gs = usePortal().config.gateSky

  const uniforms = useMemo(
    () => ({
      uFigure: { value: textures.figure },
      uUvRect: { value: [0, 0, 1, 1] },
      uTexel: { value: [1 / textures.figure.image.width, 1 / textures.figure.image.height] },
      uRimWidth: { value: 2.5 },
      uRim: { value: 1 },
      uLight: { value: 1 },
      uShut: { value: 0 },
      uRimColor: { value: color(s.rimColor) },
    }),
    [textures.figure, s.rimColor],
  )

  const material = useShader({ uniforms, fragmentShader: FRAG, defines: { RIM_TAPS: quality.detail >= 2 ? 12 : 8 } })
  const shadowUniforms = useMemo(() => ({ uStrength: { value: s.shadow ?? 0.55 } }), [s.shadow])
  const shadowMat = useShader({ uniforms: shadowUniforms, fragmentShader: SHADOW_FRAG })
  // the contact sits across his soles: a little narrower than the box, a sliver tall
  const sw = box.w * 0.85
  const sh = box.h * 0.12
  const soleY = layout.pt(50, lay.figure.bottom - 0.5)[1] // his soles, just above the box's bottom

  useFrame((state) => {
    const t = state.clock.elapsedTime * timeScale
    const pulse = s.pulse ? gatePulse(t, gs.pulseSeconds, gs.pulseAmount * 2.2) : 1
    // the opening: a dark silhouette until the gate light reaches him
    const ic = config.intro
    const it = introTime(intro, state.clock.elapsedTime)
    const open = beat(it, ic.open)
    const lit = smooth(Math.min(1, Math.max(0, (open - 0.15) / 0.75)))
    uniforms.uLight.value = (ic.darkLevel ?? 0.14) * 0.5 + (1 - (ic.darkLevel ?? 0.14) * 0.5) * lit
    uniforms.uShut.value = 1 - lit
    uniforms.uRim.value = s.rimStrength * pulse * lit
    uniforms.uRimWidth.value = s.rimWidth
    uniforms.uUvRect.value = layout.uvRect(lay.figure)
  })

  return (
    <group>
      {(s.shadow ?? 0) > 0 && (
        <mesh position={[box.x, soleY - sh * 0.1, 0]} renderOrder={order - 1} material={shadowMat}>
          <planeGeometry args={[sw, sh]} />
        </mesh>
      )}
      <mesh position={[box.x, box.y, 0]} renderOrder={order} material={material}>
        <planeGeometry args={[box.w, box.h]} />
      </mesh>
    </group>
  )
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [
  ...[8, 12].map((n) => ({ name: `frame figure ${n}`, vertexShader: LAYER_VERT, fragmentShader: FRAG, defines: { RIM_TAPS: n } })),
  { name: 'frame figure shadow', vertexShader: LAYER_VERT, fragmentShader: SHADOW_FRAG },
]
