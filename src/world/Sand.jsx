import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, PlaneGeometry } from 'three'
import config from '../game.config.js'
import { NOISE, WATER, useMaterial } from './shaders.js'

// THE SEA FLOOR: a big sheet of sand with slow rolling mounds (moved in the
// vertex shader) and fine ripples (shaded per pixel), soft moving
// caustic light, and the gate's gold light pooled around its foot.
// Settings: config.world.sand

const VERT = /* glsl */ `
uniform float uDunes;
varying vec3 vWorld;
${NOISE}
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  // the slow rolling mounds, flattened right at the gate's foot so the column stands cleanly
  float r = length(wp.xz);
  float dunes = (fbmN(wp.xz * 0.045, 3) - 0.5) * 2.0 * uDunes;
  wp.y += dunes * smoothstep(${config.world.gate.radius.toFixed(2)}, ${(config.world.gate.radius + 2.5).toFixed(2)}, r);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

const FRAG = /* glsl */ `
uniform float uTime;
uniform float uRipple;
uniform float uRippleSize;
uniform vec3 uSand;
uniform vec3 uDark;
uniform float uCaustics;
uniform float uCausticSize;
uniform vec3 uCausticColor;
uniform vec3 uGateColor;
uniform float uGateLight;
uniform float uGateReach;
uniform float uGateR;
varying vec3 vWorld;
${NOISE}
${WATER}
#define TAU 6.28318530718
// the portal's caustic (the classic tileable water caustic)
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
// the fine ripples: long wavy ridges whose direction drifts across the floor
// (worked out per pixel, so they stay crisp near you and never shimmer far away)
float ripple(vec2 p) {
  float warp = fbmN(p * 0.12 + 3.0, 2) * 6.0;
  float r = sin(dot(p, vec2(0.83, 0.56)) * (6.2832 / uRippleSize) + warp);
  r = 1.0 - abs(r);                       // sharper crests, rounder troughs
  return (r - 0.5) * uRipple * (0.6 + 0.4 * vnoise(p * 0.2));
}
void main() {
  // the mounds' slope, from how the surface changes across the screen
  vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  if (n.y < 0.0) n = -n;
  float dist = length(vWorld - cameraPosition);
  vec2 p = vWorld.xz;
  // tilt it by the ripples (fading them out with distance)
  float rk = (1.0 - smoothstep(14.0, 40.0, dist)) * smoothstep(${config.world.gate.radius.toFixed(2)}, ${(config.world.gate.radius + 2.5).toFixed(2)}, length(p));
  if (rk > 0.0) {
    float e = 0.04;
    float h0 = ripple(p);
    vec2 grad = vec2(ripple(p + vec2(e, 0.0)) - h0, ripple(p + vec2(0.0, e)) - h0) / e;
    n = normalize(n + vec3(-grad.x, 0.0, -grad.y) * rk * 1.6);
  }

  // sand: brighter on the ridges, a fine grain, darker patches
  float grain = hash12(floor(p * 60.0)) * 0.18 + vnoise(p * 7.0) * 0.12;
  float patches = smoothstep(0.25, 0.8, fbmN(p * 0.09 + 11.0, 2));
  vec3 base = mix(uDark, uSand, clamp(0.25 + 0.5 * patches + grain, 0.0, 1.0));
  // light from the surface above: ridges facing up are lit, slopes are shaded
  float sky = clamp(dot(n, normalize(vec3(0.25, 1.0, 0.35))), 0.0, 1.0);
  vec3 col = base * (0.10 + 0.30 * sky * sky);

  // the moving caustic light
  float t = uTime * 0.5 + 23.0;
  vec2 cuv = p / uCausticSize;
#if CAUSTIC_LAYERS > 1
  float c = caustic(cuv * 0.55, t) * 0.65 + caustic(cuv * 0.9 + 3.1, t * 0.8) * 0.45;
#else
  float c = caustic(cuv * 0.55, t);
#endif
  float near = 1.0 - smoothstep(8.0, 30.0, dist);          // far away it would only shimmer
  col += uCausticColor * clamp(c, 0.0, 1.5) * uCaustics * (0.15 + 0.85 * sky) * 0.35 * near;

  // the gate's light pooled on the sand: brightest at its foot, catching the
  // ripple faces turned toward it
  float r = length(p);
  vec3 toGate = normalize(vec3(-p.x, 2.5, -p.y));
  float face = clamp(dot(n, toGate), 0.0, 1.0);
  float pool = exp(-(r - uGateR) / max(0.5, uGateReach)) * uGateLight * uPulse;
  float sparkle = smoothstep(0.82, 1.0, hash12(floor(p * 25.0) + floor(uTime * 2.0))) * exp(-(r - uGateR) * 0.4);
  col += uGateColor * pool * (0.25 + 0.9 * face) * base * 2.2;
  col += uGateColor * sparkle * 0.5 * uPulse;
  col += uGateColor * exp(-(r - uGateR) * 1.6) * 0.5 * uPulse;   // the bright seam where the column meets the sand

  gl_FragColor = vec4(applyFog(col, vWorld), 1.0);
}
`

export default function Sand({ quality, water }) {
  const s = config.world.sand
  const g = config.world.gate
  const geometry = useMemo(() => {
    const geo = new PlaneGeometry(s.size, s.size, quality.sand, quality.sand)
    geo.rotateX(-Math.PI / 2)
    return geo
  }, [s.size, quality.sand])
  useEffect(() => () => geometry.dispose(), [geometry])

  const uniforms = useMemo(
    () => ({
      ...water,
      uTime: { value: 0 },
      uRipple: { value: s.rippleHeight },
      uRippleSize: { value: s.rippleSize },
      uDunes: { value: s.dunes },
      uSand: { value: new Color(s.color) },
      uDark: { value: new Color(s.darkColor) },
      uCaustics: { value: s.caustics },
      uCausticSize: { value: s.causticsSize },
      uCausticColor: { value: new Color(s.causticsColor) },
      uGateColor: { value: new Color(g.colorGold) },
      uGateLight: { value: s.gateLight },
      uGateReach: { value: s.gateLightReach },
      uGateR: { value: g.radius },
    }),
    [water, s, g],
  )
  const material = useMaterial(
    { uniforms, vertexShader: VERT, fragmentShader: FRAG, defines: { ITER: quality.detail >= 2 ? 4 : 3, CAUSTIC_LAYERS: quality.detail >= 1 ? 2 : 1 } },
    [uniforms, quality.detail],
  )
  useFrame((state) => {
    uniforms.uTime.value = state.clock.elapsedTime * s.causticsSpeed
  })
  return <mesh geometry={geometry} material={material} renderOrder={0} frustumCulled={false} />
}
