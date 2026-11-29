import { use } from 'react'
import { ClampToEdgeWrapping, DataArrayTexture, DataTexture, FloatType, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, RepeatWrapping, UnsignedByteType } from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import config from '../game.config.js'
import { prefilterEnv } from './envPrefilter.js'
import { fetchBody, limitMs, startStep } from '../engine/startGuard.js'

// THE GAME'S TEXTURES AND ITS HDR (Run 9): CC0 maps from Poly Haven and
// ambientCG (public/assets/, LICENSES.md; made by tools/fetch-assets.mjs).
// Everything is loaded, decoded and uploaded to the GPU under the black,
// before the warm-up (World.jsx suspends until it is here; its warm-up
// calls uploadAssets), so nothing uploads or compiles once you are in.
//  • THE MACHINE FAMILY: three 2D array textures (one draw reads any of
//    their layers): albedo, normal (OpenGL +Y), and occlusion / roughness /
//    metalness, one layer each for brass, patina, dark iron, rusty iron,
//    stone, wood and rock (LAYERS). Each file is a strip of square layers,
//    whose pixels are exactly the array's layers in order.
//  • THE SAND: albedo, normal and occlusion / roughness (one tile each).
//  • THE ENVIRONMENT: the HDR, sized down, tinted by the water and
//    prefiltered once into a small mipmapped picture (rougher metal reads
//    blurrier mips) for the brass and glass to reflect a sea world.
// If anything fails to load, plain stand-ins keep the game running.

export const LAYERS = { brass: 0, patina: 1, iron: 2, rust: 3, stone: 4, wood: 5, rock: 6 }
const N_LAYERS = 7
const BASE = `${import.meta.env?.BASE_URL ?? './'}assets/`

// Shared by every material that reads them (spread into its uniforms).
export const ASSET_UNIFORMS = {
  uMatColor: { value: null },
  uMatNormal: { value: null },
  uMatOrm: { value: null },
  uSandColor: { value: null },
  uSandNormal: { value: null },
  uSandOrm: { value: null },
  uEnv: { value: null },
  uEnvInfo: { value: new Float32Array([8, config.materials.envMax, config.materials.envStrength, 0]) }, // its top mip, the range its values are stored in, how strong, unused
  uTexBias: { value: 0 }, // texture detail (the quality ladder: 0 = full, higher = blurrier mips)
}
export const textures = [] // every texture made (uploaded in the warm-up)

// One picture → its RGBA pixels (no color conversion, no premultiplying).
// (Run 34: every download within config.start.guard.fetchSeconds, startGuard.js fetchBody; past it, the stand-ins)
async function pixels(url) {
  const blob = await fetchBody(url, limitMs('fetchSeconds'), 'blob')
  const bmp = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
  const c = document.createElement('canvas')
  c.width = bmp.width
  c.height = bmp.height
  const ctx = c.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(bmp, 0, 0)
  const data = ctx.getImageData(0, 0, bmp.width, bmp.height).data
  bmp.close?.()
  return { data: new Uint8Array(data.buffer), width: c.width, height: c.height }
}

function arrayTexture(px) {
  const size = px.width
  const layers = Math.round(px.height / size)
  const t = new DataArrayTexture(px.data, size, size, layers)
  t.format = RGBAFormat
  t.type = UnsignedByteType
  t.wrapS = t.wrapT = RepeatWrapping
  t.magFilter = LinearFilter
  t.minFilter = LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.anisotropy = config.materials.anisotropy
  t.needsUpdate = true
  textures.push(t)
  return t
}
function tileTexture(px) {
  const t = new DataTexture(px.data, px.width, px.height, RGBAFormat, UnsignedByteType)
  t.wrapS = t.wrapT = RepeatWrapping
  t.magFilter = LinearFilter
  t.minFilter = LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.anisotropy = config.materials.sandAnisotropy
  t.needsUpdate = true
  textures.push(t)
  return t
}
function envTexture(env) {
  const t = new DataTexture(env.data, env.width, env.height, RGBAFormat, UnsignedByteType)
  t.wrapS = RepeatWrapping
  t.wrapT = ClampToEdgeWrapping
  t.magFilter = LinearFilter
  t.minFilter = LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.needsUpdate = true
  textures.push(t)
  ASSET_UNIFORMS.uEnvInfo.value[0] = Math.log2(Math.max(env.width, env.height))
  return t
}

// Plain stand-ins (a 4 px tile per layer): grey, flat, half rough.
function standIns() {
  const fill = (rgba, layers) => {
    const d = new Uint8Array(4 * 4 * 4 * layers)
    for (let i = 0; i < d.length; i += 4) d.set(rgba, i)
    return { data: d, width: 4, height: 4 * layers }
  }
  return {
    color: fill([150, 140, 120, 255], N_LAYERS),
    normal: fill([128, 128, 255, 255], N_LAYERS),
    orm: fill([255, 140, 128, 255], N_LAYERS),
    sand: { color: fill([150, 140, 115, 255], 1), normal: fill([128, 128, 255, 255], 1), orm: fill([255, 200, 0, 255], 1) },
    env: { data: fill([90, 120, 125, 255], 2).data, width: 4, height: 8 },
  }
}

async function loadHdr(url) {
  const buf = await fetchBody(url, limitMs('fetchSeconds'), 'buffer')
  const loader = new HDRLoader().setDataType(FloatType)
  return loader.parse(buf)
}

let promise = null
// Loads everything once (a promise; useAssets suspends on it).
export function loadAssets() {
  if (promise) return promise
  promise = (async () => {
    const M = config.materials
    let got
    try {
      const [color, normal, orm, sColor, sNormal, sOrm, hdr] = await Promise.all([
        pixels(`${BASE}machine_color.webp`),
        pixels(`${BASE}machine_normal.webp`),
        pixels(`${BASE}machine_orm.webp`),
        pixels(`${BASE}sand_color.webp`),
        pixels(`${BASE}sand_normal.webp`),
        pixels(`${BASE}sand_orm.webp`),
        loadHdr(`${BASE}env.hdr`),
      ])
      got = { color, normal, orm, sand: { color: sColor, normal: sNormal, orm: sOrm }, env: prefilterEnv(hdr.data, hdr.width, hdr.height, M.envSize, M.envSize / 2, M.envTint, M.envTintShare, M.envMax) }
    } catch (e) {
      console.warn('textures not loaded, plain stand-ins used:', e?.message ?? e)
      got = standIns()
    }
    const U = ASSET_UNIFORMS
    U.uMatColor.value = arrayTexture(got.color)
    U.uMatNormal.value = arrayTexture(got.normal)
    U.uMatOrm.value = arrayTexture(got.orm)
    U.uSandColor.value = tileTexture(got.sand.color)
    U.uSandNormal.value = tileTexture(got.sand.normal)
    U.uSandOrm.value = tileTexture(got.sand.orm)
    U.uEnv.value = envTexture(got.env)
    return U
  })()
  return startStep('the textures', promise)
}

// Suspends the scene until the textures are here.
export function useAssets() {
  return use(loadAssets())
}

// Uploads every texture to the GPU now (the warm-up, under the black).
export function uploadAssets(gl) {
  for (const t of textures) gl.initTexture?.(t)
}

// The quality ladder's texture detail: a mip bias (a uniform: no recompile).
export function setTextureDetail(bias) {
  ASSET_UNIFORMS.uTexBias.value = bias
}
