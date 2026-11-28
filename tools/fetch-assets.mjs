// THE ASSET TOOL (Run 9): downloads the game's CC0 textures and its one HDR
// (Poly Haven and ambientCG only), then packs and compresses them into
// public/assets/ with sharp (a dev dependency). Run by hand:
//   node tools/fetch-assets.mjs
// Downloads land in .cache/asset-src/ (ignored by git) and are reused.
//
// What it makes (every map sized down, WebP):
//  machine_color.webp   the machine family's albedo: a strip of square layers,
//  machine_normal.webp  ...its normal maps (OpenGL convention, +Y up)...
//  machine_orm.webp     ...and R = ambient occlusion, G = roughness, B = metalness.
//                       Each strip is LAYER px wide and LAYER × layers tall:
//                       its pixels are exactly a 2D array texture's layers in
//                       order (world/assets.js uploads them as one).
//  sand_color.webp, sand_normal.webp, sand_orm.webp   the sea floor (SAND px)
//  env.hdr              the reflections' HDR (prefiltered and tinted by the
//                       water in the browser, under the black)
//  LICENSES.md          every asset's source page and its CC0 license
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { unzipSync } from 'fflate'

const ROOT = path.resolve(import.meta.dirname, '..')
const SRC = path.join(ROOT, '.cache', 'asset-src')
const OUT = path.join(ROOT, 'public', 'assets')
const UA = { 'User-Agent': 'binarydroolgame-asset-tool' }
const LAYER = 512 // machine maps (px; small parts)
const SAND = 1024 // the sand's maps (px)

// The machine family's layers, in order (their index is the layer the shader reads: world/machineMaterial.js).
const MACHINE = [
  { key: 'brass', what: 'polished brass', src: 'acg', id: 'Metal048B' },
  { key: 'patina', what: 'aged brass with patina', src: 'acg', id: 'Metal058B' },
  { key: 'iron', what: 'dark iron', src: 'acg', id: 'Metal063' },
  { key: 'rust', what: 'rusty iron', src: 'ph', id: 'rusty_metal_02' },
  { key: 'stone', what: 'carved stone (tinted dark in the shader)', src: 'ph', id: 'rock_pitted_mossy' },
  { key: 'wood', what: 'old wood', src: 'ph', id: 'dark_wooden_planks' },
  { key: 'rock', what: 'sea rock', src: 'ph', id: 'dark_rock' },
]
const SAND_SET = { key: 'sand', what: 'sea floor sand', src: 'ph', id: 'coast_sand_01' }
const HDR = { what: 'reflections (industrial pipes and valves)', id: 'industrial_pipe_and_valve_01', res: '1k' }

fs.mkdirSync(SRC, { recursive: true })
fs.mkdirSync(OUT, { recursive: true })

async function fetchTo(url, file) {
  if (fs.existsSync(file) && fs.statSync(file).size > 0) return file
  const r = await fetch(url, { headers: UA })
  if (!r.ok) throw new Error(`${r.status} ${url}`)
  fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()))
  console.log('  downloaded', path.basename(file), `${Math.round(fs.statSync(file).size / 1024)} kB`)
  return file
}
const json = async (url) => {
  const r = await fetch(url, { headers: UA })
  if (!r.ok) throw new Error(`${r.status} ${url}`)
  return r.json()
}

// Poly Haven: the 1k JPG maps straight from its file list (diffuse, OpenGL normal, AO/rough/metal packed).
async function polyHaven(id) {
  const files = await json(`https://api.polyhaven.com/files/${id}`)
  const get = async (map, name) => fetchTo(files[map]['1k'].jpg.url, path.join(SRC, `${id}_${name}.jpg`))
  return {
    page: `https://polyhaven.com/a/${id}`,
    color: await get('Diffuse', 'color'),
    normal: await get('nor_gl', 'normal'),
    arm: await get('arm', 'arm'), // R = AO, G = roughness, B = metalness already
  }
}

// ambientCG: its 1K-JPG zip (Color, NormalGL, Roughness, Metalness, maybe AmbientOcclusion).
async function ambientCG(id) {
  const j = await json(`https://ambientcg.com/api/v2/full_json?type=Material&id=${id}&include=downloadData`)
  const dl = j.foundAssets[0].downloadFolders.default.downloadFiletypeCategories.zip.downloads.find((d) => d.attribute === '1K-JPG')
  const zip = await fetchTo(dl.fullDownloadPath ?? dl.downloadLink, path.join(SRC, `${id}_1K-JPG.zip`))
  const files = unzipSync(new Uint8Array(fs.readFileSync(zip)))
  const pick = (re) => {
    const name = Object.keys(files).find((n) => re.test(n))
    if (!name) return null
    const f = path.join(SRC, `${id}_${name}`)
    if (!fs.existsSync(f)) fs.writeFileSync(f, files[name])
    return f
  }
  return {
    page: `https://ambientcg.com/view?id=${id}`,
    color: pick(/_Color\.jpg$/),
    normal: pick(/_NormalGL\.jpg$/),
    rough: pick(/_Roughness\.jpg$/),
    metal: pick(/_Metalness\.jpg$/),
    ao: pick(/_AmbientOcclusion\.jpg$/),
  }
}

const gray = async (file, size, fill) => (file ? sharp(file).resize(size, size).greyscale().raw().toBuffer() : Buffer.alloc(size * size, fill))
const rgb = (file, size) => sharp(file).resize(size, size).removeAlpha().raw().toBuffer()

// One layer: { color, normal, orm } raw RGB buffers (size × size).
async function layer(set, size) {
  const src = set.src === 'ph' ? await polyHaven(set.id) : await ambientCG(set.id)
  set.page = src.page
  const color = await rgb(src.color, size)
  const normal = await rgb(src.normal, size)
  let orm
  if (src.arm) orm = await rgb(src.arm, size)
  else {
    const ao = await gray(src.ao, size, 255)
    const ro = await gray(src.rough, size, 160)
    const me = await gray(src.metal, size, 255)
    orm = Buffer.alloc(size * size * 3)
    for (let i = 0; i < size * size; i++) {
      orm[i * 3] = ao[i]
      orm[i * 3 + 1] = ro[i]
      orm[i * 3 + 2] = me[i]
    }
  }
  return { color, normal, orm }
}

async function writeStrip(name, buffers, size, quality) {
  const raw = Buffer.concat(buffers)
  const file = path.join(OUT, name)
  await sharp(raw, { raw: { width: size, height: size * buffers.length, channels: 3 } })
    .webp({ quality, effort: 6, smartSubsample: true })
    .toFile(file)
  return file
}

async function main() {
  console.log('machine layers')
  const layers = []
  for (const set of MACHINE) {
    console.log(' ', set.key, set.id)
    layers.push(await layer(set, LAYER))
  }
  const made = []
  made.push(await writeStrip('machine_color.webp', layers.map((l) => l.color), LAYER, 82))
  made.push(await writeStrip('machine_normal.webp', layers.map((l) => l.normal), LAYER, 88))
  made.push(await writeStrip('machine_orm.webp', layers.map((l) => l.orm), LAYER, 84))
  console.log('sand')
  const sand = await layer(SAND_SET, SAND)
  made.push(await writeStrip('sand_color.webp', [sand.color], SAND, 82))
  made.push(await writeStrip('sand_normal.webp', [sand.normal], SAND, 88))
  made.push(await writeStrip('sand_orm.webp', [sand.orm], SAND, 84))
  console.log('hdr')
  const hf = await json(`https://api.polyhaven.com/files/${HDR.id}`)
  const hdrSrc = await fetchTo(hf.hdri[HDR.res].hdr.url, path.join(SRC, `${HDR.id}_${HDR.res}.hdr`))
  const hdrOut = path.join(OUT, 'env.hdr')
  fs.copyFileSync(hdrSrc, hdrOut)
  made.push(hdrOut)

  // the license list
  const row = (s, file) => `| ${file} | ${s.what} | ${s.src === 'ph' ? 'Poly Haven' : 'ambientCG'} \`${s.id}\` | ${s.page} | CC0 1.0 |`
  const lines = [
    '# Asset licenses',
    '',
    'Every texture and the HDR here is **CC0 1.0 Universal** (public domain dedication:',
    'https://creativecommons.org/publicdomain/zero/1.0/). Made by `tools/fetch-assets.mjs`',
    '(downloaded, sized down and packed; machine maps are strips of 512 px layers).',
    '',
    '| File (layer) | What | Source | Page | License |',
    '| --- | --- | --- | --- | --- |',
    ...MACHINE.map((s, i) => row(s, `machine_*.webp (layer ${i})`)),
    row(SAND_SET, 'sand_*.webp'),
    `| env.hdr | ${HDR.what} | Poly Haven \`${HDR.id}\` (${HDR.res}) | https://polyhaven.com/a/${HDR.id} | CC0 1.0 |`,
    '',
    'Poly Haven: https://polyhaven.com/license · ambientCG: https://docs.ambientcg.com/license/',
    '',
  ]
  // (Run 29) the hand written sections below the table (the fonts, the music) are kept as they are
  const file = path.join(OUT, 'LICENSES.md')
  const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : ''
  const keep = old.indexOf('## The fonts')
  fs.writeFileSync(file, lines.join('\n') + (keep >= 0 ? old.slice(keep) : ''))
  let total = 0
  for (const f of made) {
    const kb = fs.statSync(f).size / 1024
    total += kb
    console.log(`  ${path.basename(f).padEnd(22)} ${kb.toFixed(1)} kB`)
  }
  console.log(`  total ${(total / 1024).toFixed(2)} MB`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
