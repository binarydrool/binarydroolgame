// (Run 21) the shader check's stand-in WebGL 2 context, shared with run21.test.js's warm up check.
// A stand-in WebGL 2 context: enough for three to build programs, and it
// keeps every shader source it is handed.
export function fakeGL({ uniforms = false } = {}) {
  const names = new Map()
  const ids = new Map()
  const constant = (name) => {
    if (!ids.has(name)) {
      const id = 0x8000 + ids.size
      ids.set(name, id)
      names.set(id, name)
    }
    return ids.get(name)
  }
  const shaders = []
  const impl = {
    canvas: null,
    drawingBufferWidth: 1,
    drawingBufferHeight: 1,
    getContextAttributes: () => ({ alpha: false, antialias: false, depth: true, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'default' }),
    getExtension: () => ({}),
    getSupportedExtensions: () => [],
    isContextLost: () => false,
    getParameter: (p) => {
      const n = names.get(p)
      if (n === 'VERSION') return 'WebGL 2.0'
      if (n === 'SHADING_LANGUAGE_VERSION') return 'WebGL GLSL ES 3.00'
      if (n === 'VIEWPORT' || n === 'SCISSOR_BOX') return [0, 0, 1, 1]
      if (n === 'RENDERER' || n === 'VENDOR') return 'node'
      return 16
    },
    getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }),
    createShader: (type) => ({ type: names.get(type) }),
    shaderSource: (s, src) => {
      s.src = src
      shaders.push(s)
    },
    getShaderSource: (s) => s.src,
    getShaderParameter: () => true,
    getShaderInfoLog: () => '',
    getProgramParameter: (prog, p) => (names.get(p) === 'ACTIVE_UNIFORMS' && uniforms ? activeOf(prog).length : /ACTIVE_/.test(names.get(p)) ? 0 : true),
    attachShader: (prog, sh) => {
      ;(prog.shaders ??= []).push(sh)
    },
    getActiveUniform: (prog, i) => activeOf(prog)[i] ?? null,
    getProgramInfoLog: () => '',
    getUniformLocation: () => ({}),
    getAttribLocation: () => 0,
  }
  // (Run 21, opt in) the uniforms a program declares, as WebGL would list them (every #ifdef taken: harmless extras)
  const TYPES = { float: 0x1406, int: 0x1404, bool: 0x8b56, vec2: 0x8b50, vec3: 0x8b51, vec4: 0x8b52, mat3: 0x8b5b, mat4: 0x8b5c, sampler2D: 0x8b5e, sampler2DArray: 0x8dc1, samplerCube: 0x8b60, sampler3D: 0x8b5f } // (WebGL's own type numbers: three picks a setter by them)
  function activeOf(prog) {
    if (prog.active) return prog.active
    const seen = new Map()
    for (const sh of prog.shaders ?? []) {
      for (const m of (sh.src ?? '').matchAll(/uniform\s+(?:(?:highp|mediump|lowp)\s+)?(\w+)\s+(\w+)\s*(?:\[\s*(\d+)\s*\])?\s*;/g)) {
        const [, type, name, n] = m
        if (!TYPES[type] || seen.has(name)) continue
        seen.set(name, { name: n ? `${name}[0]` : name, size: n ? Number(n) : 1, type: TYPES[type] })
      }
    }
    prog.active = [...seen.values()]
    return prog.active
  }
  const gl = new Proxy(impl, {
    get(t, k) {
      if (k in t) return t[k]
      if (typeof k === 'string' && /^[A-Z0-9_]+$/.test(k)) return constant(k)
      if (typeof k === 'string' && k.startsWith('create')) return () => ({})
      return () => undefined
    },
  })
  return { gl, shaders }
}

