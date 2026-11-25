import { useEffect, useMemo } from 'react'
import { ShaderMaterial } from 'three'
// Shared shader snippets (noise functions) used by several layers.

export const NOISE = /* glsl */ `
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
             mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}
// Layered noise with n layers ("octaves", at most 6). Fewer layers = cheaper.
// Divided by the total weight so 2 layers and 5 layers have the same
// overall brightness (the look holds when quality drops).
float fbmN(vec2 p, int n) {
  float v = 0.0;
  float a = 0.5;
  mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 6; i++) {
    if (i >= n) break;
    v += a * vnoise(p);
    p = r * p * 2.03 + 17.1;
    a *= 0.5;
  }
  return v / (1.0 - 2.0 * a);
}
#ifdef OCTAVES
float fbm(vec2 p) { return fbmN(p, OCTAVES); }
#endif
`

// Every portal material is see-through, ignores depth and draws in list order.
export const layerMaterialProps = { transparent: true, depthTest: false, depthWrite: false }

// Plain pass-through vertex shader for flat layer planes.
export const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

// Builds a shader material that keeps OUR uniforms object (so per-frame
// updates in useFrame reach the GPU) and cleans it up when the layer goes.
export function useShader({ uniforms, fragmentShader, vertexShader = VERT, defines, blending, opaque = false }) {
  const key = JSON.stringify(defines ?? {})
  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms,
        vertexShader,
        fragmentShader,
        defines: defines ?? {},
        ...layerMaterialProps,
        transparent: !opaque,
        ...(blending !== undefined ? { blending } : {}),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [uniforms, fragmentShader, vertexShader, key, blending, opaque],
  )
  useEffect(() => () => material.dispose(), [material])
  return material
}
