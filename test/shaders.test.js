// THE SHADER CHECK: every GLSL program in the game is built exactly the way
// three.js builds it for WebGL 2 (its prefix, defines, #include chunks and
// GLSL ES 3.00 conversion), then compiled and linked by a real GLSL compiler,
// Khronos's glslangValidator (the reference compiler; npm package
// glslang-validator-prebuilt-predownloaded, a dev dependency, works offline).
// A broken shader (like Run 3's missing ripple()) fails npm test.
//
// How it gets the shaders: every file under src/ with GLSL in it exports
// SHADERS (each program it builds, with its defines). Those files are
// bundled for Node with rolldown (Vite's own bundler; JSX handled, packages
// left as imports, pictures and models stubbed), then imported. A real
// THREE.WebGLRenderer, handed a stand-in WebGL 2 context that records what
// it is given, compiles a mesh of each program, so the source we check is
// byte for byte the one three would hand the browser.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'

const ROOT = path.resolve(import.meta.dirname, '..')
const SRC = path.join(ROOT, 'src')
// files that only hold shared GLSL pieces (no whole program of their own)
const CHUNK_ONLY = new Set(['world/shaders.js', 'world/lights.js', 'world/sandHeight.js']) // (Run 18: the sand's height and the drifts, shared with the Node tests)

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : /\.jsx?$/.test(e.name) ? [path.join(dir, e.name)] : []))
const rel = (f) => path.relative(SRC, f).split(path.sep).join('/')
const glslFiles = walk(SRC).filter((f) => /\/\*\s*glsl\s*\*\//.test(fs.readFileSync(f, 'utf8')))
const programFiles = glslFiles.filter((f) => !CHUNK_ONLY.has(rel(f)))

function validatorPath() {
  const dir = path.dirname(createRequire(import.meta.url).resolve('glslang-validator-prebuilt-predownloaded'))
  const name = { darwin: 'glslangValidator.darwin', linux: 'glslangValidator.linux', win32: 'glslangValidator.exe' }[process.platform]
  const bin = path.join(dir, 'bin', name)
  // npm unpacks it without the "may run" bit
  if (process.platform !== 'win32' && !(fs.statSync(bin).mode & 0o111)) fs.chmodSync(bin, 0o755)
  return bin
}

// a scratch folder inside the project (.cache is ignored by git)
function scratchDir() {
  const d = path.join(ROOT, '.cache', 'shader-check', `glsl-${process.pid}-${Math.random().toString(36).slice(2)}`)
  fs.mkdirSync(d, { recursive: true })
  return d
}

// A stand-in WebGL 2 context: enough for three to build programs, and it
// keeps every shader source it is handed.
function fakeGL() {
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
    getProgramParameter: (prog, p) => (/ACTIVE_/.test(names.get(p)) ? 0 : true),
    getProgramInfoLog: () => '',
    getUniformLocation: () => ({}),
    getAttribLocation: () => 0,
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

const FIBER_ESM = pathToFileURL(path.join(ROOT, 'node_modules/@react-three/fiber/dist/react-three-fiber.esm.js')).href

async function loadShaderModules() {
  const { rolldown } = await import('rolldown')
  const out = path.join(ROOT, '.cache', 'shader-check')
  fs.rmSync(out, { recursive: true, force: true })
  const input = Object.fromEntries(programFiles.map((f) => [rel(f).replace(/[/.]/g, '_'), f]))
  const bundle = await rolldown({
    input,
    platform: 'node',
    logLevel: 'silent',
    resolve: { mainFields: ['module', 'main'], conditionNames: ['import', 'module', 'default'] }, // ES builds, as Vite picks them
    // packages stay plain imports, except @react-three/* and its helpers (maath, n8ao), which are
    // bundled so nothing loads three's deprecated CommonJS copy (and fiber gets its ES build below)
    external: (id) => !id.startsWith('.') && !path.isAbsolute(id) && !id.startsWith('\0') && !/^(@react-three\/|maath|n8ao)/.test(id),
    plugins: [
      {
        // React Three Fiber's package points Node at its CommonJS build (which
        // loads three's deprecated CommonJS copy, with a warning): use its ES module build
        name: 'fiber-esm',
        resolveId(id) {
          if (id === '@react-three/fiber') return { id: FIBER_ESM, external: 'absolute' }
        },
      },
      {
        name: 'stub-files',
        load(id) {
          if (/\.(png|jpe?g|glb|gltf|css|svg|txt)$/.test(id)) return 'export default "stub"'
        },
      },
    ],
  })
  await bundle.write({ dir: out, format: 'esm', entryFileNames: '[name].mjs', chunkFileNames: '[name]-[hash].mjs' })
  await bundle.close()
  const mods = {}
  for (const name of Object.keys(input)) mods[name] = await import(pathToFileURL(path.join(out, `${name}.mjs`)).href)
  return { mods, input }
}

test('every file with GLSL in it lists its shader programs (SHADERS)', () => {
  assert.ok(programFiles.length >= 11, `found ${programFiles.length} files with shaders`)
  for (const f of programFiles) assert.match(fs.readFileSync(f, 'utf8'), /export const SHADERS\b/, `${rel(f)} has GLSL but no SHADERS list`)
})

test('every shader compiles and links (three.js WebGL 2 build, checked by glslangValidator)', async () => {
  const bin = validatorPath()
  const probe = spawnSync(bin, ['--version'], { encoding: 'utf8' })
  assert.equal(probe.status, 0, `glslangValidator would not run: ${probe.error?.message ?? probe.stderr}`)

  globalThis.self ??= globalThis
  const THREE = await import('three')
  const { mods, input } = await loadShaderModules()
  const { gl, shaders } = fakeGL()
  const canvas = { width: 1, height: 1, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => gl }
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl })
  const camera = new THREE.PerspectiveCamera()
  const quad = new THREE.PlaneGeometry(1, 1)
  quad.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(12), 3))

  const tmp = scratchDir()
  const failures = []
  let count = 0
  try {
    for (const name of Object.keys(input)) {
      for (const entry of mods[name].SHADERS ?? []) {
        const material = new THREE.ShaderMaterial({ vertexShader: entry.vertexShader, fragmentShader: entry.fragmentShader, defines: entry.defines ?? {}, uniforms: {}, vertexColors: !!entry.vertexColors })
        let mesh
        if (entry.skinned) {
          const bone = new THREE.Bone()
          mesh = new THREE.SkinnedMesh(quad, material)
          mesh.add(bone)
          mesh.bind(new THREE.Skeleton([bone]))
        } else mesh = new THREE.Mesh(quad, material)
        const scene = new THREE.Scene()
        scene.add(mesh)
        shaders.length = 0
        renderer.compile(scene, camera)
        const vert = shaders.find((s) => s.type === 'VERTEX_SHADER')
        const frag = shaders.find((s) => s.type === 'FRAGMENT_SHADER')
        assert.ok(vert && frag, `three built no program for ${entry.name}`)
        const base = path.join(tmp, `${count++}`)
        fs.writeFileSync(`${base}.vert`, vert.src)
        fs.writeFileSync(`${base}.frag`, frag.src)
        // -l: compile both stages and link them (the varyings must match)
        const r = spawnSync(bin, ['-l', `${base}.vert`, `${base}.frag`], { encoding: 'utf8' })
        if (r.status !== 0) {
          const lines = { vert: vert.src.split('\n'), frag: frag.src.split('\n') }
          const msg = (r.stdout + r.stderr)
            .split('\n')
            .filter((l) => /ERROR|error/.test(l))
            .map((l) => {
              const m = /ERROR: .*\.(vert|frag):(\d+):/.exec(l)
              return m ? `${l.replace(/ERROR: \S*\.(vert|frag):/, 'ERROR: $1 line ').trim()}\n      → ${(lines[m[1]][Number(m[2]) - 1] ?? '').trim()}` : l.trim()
            })
            .join('\n    ')
          failures.push(`${entry.name} (${name}):\n    ${msg}`)
        }
        material.dispose()
      }
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
  assert.ok(count >= 17, `checked ${count} programs`)
  assert.deepEqual(failures, [], `shaders that do not compile:\n${failures.join('\n')}`)
})

test('the shader check really catches a broken shader', () => {
  const bin = validatorPath()
  const tmp = scratchDir()
  try {
    const f = path.join(tmp, 'bad.frag')
    fs.writeFileSync(f, '#version 300 es\nprecision highp float;\nout vec4 o;\nvoid main() { o = vec4(ripple(vec2(1.0))); }\n')
    const r = spawnSync(bin, [f], { encoding: 'utf8' })
    assert.notEqual(r.status, 0)
    assert.match(r.stdout, /'ripple' : no matching overloaded function found/)
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
})
