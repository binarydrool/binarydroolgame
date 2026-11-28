import { classifyGpu } from './ladder.js'

// Asks the browser once, at start, whether 3D works and which GPU it gets
// (the strong one: powerPreference 'high-performance', so a Mac with a
// Radeon can switch it on). The test context is handed back right away.
// Firefox reports the real name in RENDERER; Chrome needs the debug
// extension (asked for only when the plain name is a generic one).
export const GL_OPTIONS = { powerPreference: 'high-performance', antialias: false, alpha: false, stencil: false }

export function probeGpu() {
  const out = { webgl: false, renderer: '', kind: 'unknown' }
  try {
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2', GL_OPTIONS) || c.getContext('webgl', GL_OPTIONS)
    if (!gl) return out
    out.webgl = true
    let name = String(gl.getParameter(gl.RENDERER) || '')
    if (!name || /^webkit webgl$|^webgl$|^mozilla$|^brave$/i.test(name.trim())) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      if (ext) name = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || name)
    }
    out.renderer = name
    out.kind = classifyGpu(name)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  } catch {
    // no 3D, or the browser refused to say: 'unknown'
  }
  return out
}

// (Run 19) The renderer string of a live WebGL context (the game's own,
// World.jsx): UNMASKED_RENDERER_WEBGL if the browser gives it (Brave and
// Safari may not), else what RENDERER says, marked. For the frame meter: is a Mac
// with two GPUs drawing on the Intel or the Radeon?
export function rendererOf(gl) {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const u = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : ''
    // (Run 20) Brave's fingerprint shield answers with only its own name: say so (the ladder judges by the frames anyway)
    if (/^\s*brave\s*$/i.test(u)) return 'hidden by Brave (its fingerprint shield; the quality ladder still judges by the frames)'
    if (u) return u
    return `not given (RENDERER says "${String(gl.getParameter(gl.RENDERER) || '')}")`
  } catch {
    return 'not given'
  }
}
