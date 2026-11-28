// (Run 21) THE WARM UP'S ONE PASS, in plain JavaScript (the Node tests run
// it against a real three.js renderer on a stand-in WebGL context). Under
// the black, before the first frame anyone sees, EVERYTHING mounted in the
// scene is made ready on the GPU:
//  • every program: three's compile (compileAsync) builds every mounted
//    material's program, hidden or not.
//  • every texture: three uploads a texture only at its first draw, so a
//    texture held by something hidden or out of view waited until you met
//    it. Now every texture the materials' uniforms hold (the assets, the
//    note, the digits, the painted clouds) and every skeleton's bone
//    texture (three makes one on a skinned mesh's first draw: the big
//    jester's, the 7 dwarves') is made and uploaded here.
//  • one hidden draw of all of it, with every drawable shown and frustum
//    culling off (only bare helpers stay hidden: an aim or hit box with
//    three's default basic material, never drawn), so every geometry's
//    buffers, every program variant a draw picks (a skinned mesh, both
//    sides) and every pipeline the driver builds at a first draw are done
//    too (the black still hides the canvas).
// Then everything is put back as it was (visibility, culling).
// warmScene(gl, scene, camera, nameOf?) → { promise (the compile is done),
// draw() (the one hidden draw), restore() }. nameOf(material) gives an
// unnamed material its program's name (the SHADERS lists), so a program
// that is ever built late is named in the frame meter.

const isHelper = (o) => !o.visible && !!o.material && !Array.isArray(o.material) && o.material.isMeshBasicMaterial === true

export function materialsOf(o) {
  if (!o.material) return []
  return Array.isArray(o.material) ? o.material : [o.material]
}

// every texture a material reads (its uniforms, and three's own maps)
export function texturesOf(m, out = new Set()) {
  if (m.uniforms) {
    for (const k in m.uniforms) {
      const v = m.uniforms[k]?.value
      if (v && v.isTexture) out.add(v)
      else if (Array.isArray(v)) for (const t of v) if (t && t.isTexture) out.add(t)
    }
  }
  for (const k of ['map', 'alphaMap', 'normalMap', 'envMap', 'emissiveMap', 'aoMap', 'roughnessMap', 'metalnessMap']) if (m[k] && m[k].isTexture) out.add(m[k])
  return out
}

export function warmScene(gl, scene, camera, nameOf = null) {
  const shown = []
  const culled = []
  const textures = new Set()
  scene.traverse((o) => {
    if (o.frustumCulled) {
      o.frustumCulled = false
      culled.push(o)
    }
    if (!o.material) return
    if (isHelper(o)) {
      // (Run 26) three's compile builds a program for hidden things too: name it ("unnamed" in the frame meter was these and
      // what was built after the warm up)
      if (nameOf && !o.material.name) o.material.name = 'an aim or hit box (never drawn)'
      return
    }
    for (let p = o; p; p = p.parent) {
      if (!p.visible) {
        p.visible = true
        shown.push(p)
      }
    }
    for (const m of materialsOf(o)) {
      if (nameOf && !m.name) m.name = nameOf(m) || ''
      texturesOf(m, textures)
    }
    if (o.isSkinnedMesh && o.skeleton) {
      if (!o.skeleton.boneTexture) o.skeleton.computeBoneTexture()
      textures.add(o.skeleton.boneTexture)
    }
  })
  for (const t of textures) gl.initTexture?.(t)
  let promise
  try {
    promise = gl.compileAsync ? gl.compileAsync(scene, camera) : (gl.compile(scene, camera), Promise.resolve())
  } catch (e) {
    promise = Promise.reject(e)
  }
  let restored = false
  return {
    promise,
    textures: textures.size,
    shown: shown.length,
    draw: () => {
      if (!restored) gl.render(scene, camera)
    },
    restore: () => {
      if (restored) return
      restored = true
      for (const o of shown) o.visible = false
      for (const o of culled) o.frustumCulled = true
    },
  }
}

// THE LATE GUARD (for the frame meter): from landing on, every program three builds
// and every new texture it uploads is counted (renderer.info: its programs
// against the warm up's, its textures over the most there have been since
// landing, so a resize that drops and remakes a render target is not one).
// It should stay 0. Set by the world's FrameDriver each frame.
// (Run 26) A program is new when its id is past every id seen before (three
// numbers them in order): counting by the list's length missed a frame that
// released one program and built another (Run 25's props did that). A late
// one is named by nameOf(program) (World.jsx: the material drawing with it,
// by its SHADERS name), so the frame meter never says just "unnamed".
export const late = { on: 0, compiles: 0, uploads: 0, texHigh: 0, names: [], nameOf: null }
export function landGuard(L, textures) {
  L.on = 1
  L.texHigh = textures
}
// the newest program's id (−1: none; the list is in the order they were built)
export const lastProgramId = (programs) => (programs.length > 0 ? programs[programs.length - 1].id : -1)
// how many programs in the list are newer than id
export function programsSince(programs, id) {
  let n = 0
  for (let i = programs.length - 1; i >= 0; i--) {
    if (programs[i].id <= id) break
    n++
  }
  return n
}
// one frame: np programs built in it (the newest np of programs), `textures` the count after it
export function stepGuard(L, np, textures, programs) {
  if (L.on !== 1) return
  if (np > 0) {
    L.compiles += np
    for (let i = Math.max(0, programs.length - np); i < programs.length; i++) if (L.names.length < 8) L.names.push(L.nameOf?.(programs[i]) || programs[i].name || 'unnamed')
  }
  if (textures > L.texHigh) {
    L.uploads += textures - L.texHigh
    L.texHigh = textures
  }
}
