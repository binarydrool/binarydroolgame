import { CanvasTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, ShaderMaterial } from 'three'
import config from '../game.config.js'
import { WATER } from './shaders.js'
import { textures } from './assets.js'

// THE NOTE IN THE JAR (Run 15): (Run 25) it reads only "♥": a heart drawn
// by hand in warm ink on old paper (Run 15 to 24: "you won ♥" in Caveat; no
// words now, so no font to wait for). The note is drawn ONCE into a texture
// under the black (loadNote: World.jsx's assets wait for it), uploaded in
// the warm-up with the other textures; its small material is compiled
// there too. It never changes after.

export const NOTE_UNIFORMS = { uNote: { value: null } }

let promise = null
export function loadNote() {
  if (promise) return promise
  promise = (async () => {
    const N = config.finale.note
    const w = N.px
    const h = Math.round((w * N.height) / N.width)
    let tex
    try {
      const c = document.createElement('canvas')
      c.width = w
      c.height = h
      drawNote(c.getContext('2d'), w, h, N)
      tex = new CanvasTexture(c)
      tex.generateMipmaps = true
      tex.minFilter = LinearMipmapLinearFilter
    } catch (e) {
      console.warn('the note was not drawn:', e?.message ?? e)
      tex = new DataTexture(new Uint8Array([233, 217, 176, 255]), 1, 1, RGBAFormat)
      tex.minFilter = LinearFilter
      tex.needsUpdate = true
    }
    textures.push(tex)
    NOTE_UNIFORMS.uNote.value = tex
    return tex
  })()
  return promise
}

// old paper (blotches, fibers, darker edges, a soft fold), the words in warm ink, a hand drawn heart
function drawNote(g, w, h, N) {
  let s = 1234567
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296
  g.fillStyle = N.paper
  g.fillRect(0, 0, w, h)
  for (let i = 0; i < 180; i++) {
    const x = rnd() * w
    const y = rnd() * h
    const r = 8 + rnd() * 60
    const grad = g.createRadialGradient(x, y, 0, x, y, r)
    const a = 0.03 + rnd() * 0.06
    grad.addColorStop(0, `rgba(120, 84, 40, ${a})`)
    grad.addColorStop(1, 'rgba(120, 84, 40, 0)')
    g.fillStyle = grad
    g.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  g.strokeStyle = 'rgba(110, 80, 45, 0.08)'
  g.lineWidth = 1
  for (let i = 0; i < 260; i++) {
    const x = rnd() * w
    const y = rnd() * h
    g.beginPath()
    g.moveTo(x, y)
    g.quadraticCurveTo(x + rnd() * 18 - 9, y + rnd() * 6 - 3, x + rnd() * 30 - 15, y + rnd() * 8 - 4)
    g.stroke()
  }
  const edge = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.62)
  edge.addColorStop(0, 'rgba(90, 60, 25, 0)')
  edge.addColorStop(1, 'rgba(90, 60, 25, 0.45)')
  g.fillStyle = edge
  g.fillRect(0, 0, w, h)
  g.fillStyle = 'rgba(80, 55, 25, 0.06)'
  g.fillRect(w * 0.49, 0, w * 0.02, h)
  // (Run 25) only a heart, drawn by hand in the middle, a little tilted, in warm ink
  g.save()
  g.translate(w * 0.5, h * 0.5)
  g.rotate(N.heart.tilt)
  g.fillStyle = N.ink
  g.globalAlpha = 0.92
  const hs = h * N.heart.size
  g.beginPath()
  g.moveTo(0, hs * 0.75)
  g.bezierCurveTo(-hs * 1.25, -hs * 0.05, -hs * 0.65, -hs * 1.05, 0, -hs * 0.35)
  g.bezierCurveTo(hs * 0.65, -hs * 1.05, hs * 1.25, -hs * 0.05, 0, hs * 0.75)
  g.closePath()
  g.fill()
  g.restore()
}

const VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorld;
void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`
const FRAG = /* glsl */ `
uniform sampler2D uNote;
uniform float uOpen;   // how far it has unrolled (0 rolled up .. 1 open)
uniform float uLight;  // the jar's soft light on it
varying vec2 vUv;
varying vec3 vWorld;
${WATER}
void main() {
  // it unrolls from its middle out to both ends
  if (abs(vUv.y - 0.5) > 0.5 * uOpen + 0.002) discard;
  vec3 c = texture2D(uNote, vUv).rgb;
  float curl = 1.0 - 0.25 * smoothstep(0.42, 0.5, abs(vUv.y - 0.5) / max(uOpen, 0.02) * 0.5);
  gl_FragColor = vec4(applyFog(c * uLight * curl, vWorld), 1.0);
}
`
export function noteMaterial(water) {
  return new ShaderMaterial({ uniforms: { ...water, ...NOTE_UNIFORMS, uOpen: { value: 0 }, uLight: { value: 1 } }, vertexShader: VERT, fragmentShader: FRAG })
}

// Every shader program this file builds, for the Node shader check (test/shaders.test.js).
export const SHADERS = [{ name: 'the note', vertexShader: VERT, fragmentShader: FRAG }]
