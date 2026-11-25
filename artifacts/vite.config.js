// Normal website build (npm run dev / npm run build → dist/).
// The live build (npm run build:live → dist/, what Vercel runs) is the same,
// with the placeholder drawings left out (see dropPlaceholders below).
import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// @react-three/postprocessing pulls in n8ao (an ambient-occlusion effect)
// and maath (easing helpers) for effects the portal never uses (N8AO,
// Autofocus). Neither package says it's free of side effects, so they used
// to ship anyway (~45 KB). Saying so here lets the build leave them out.
const unusedHelpers = (id) => !/[\\/]node_modules[\\/](n8ao|maath)[\\/]/.test(id)

// The push guard (live build only). npm run gallery writes
// src/store/gallery/placeholders.json: every saved slideshow WebP that was made
// from a placeholder drawing, plus real ones held back for now (HOLD in
// scripts/build-gallery.mjs: Cooter's Claude drawings). Here each of those becomes "no picture" (its
// file isn't even copied into dist/), so those items fall back to their gold
// icon panel. It prints which items were dropped, and stops the build if a
// placeholder still ended up in it. The local build and home.html are untouched.
function dropPlaceholders() {
  const dir = path.resolve('src/store/gallery')
  const listFile = path.join(dir, 'placeholders.json')
  let list = {}
  let drop = new Set()
  return {
    name: 'drop-placeholders',
    enforce: 'pre',
    buildStart() {
      list = fs.existsSync(listFile) ? JSON.parse(fs.readFileSync(listFile, 'utf8')) : {}
      drop = new Set(Object.entries(list).flatMap(([id, { files }]) => files.map((f) => path.join(dir, id, f))))
      const items = Object.values(list).filter((v) => v.files.length)
      console.log(
        items.length
          ? `live: left out ${drop.size} drawing(s) from ${items.length} item(s): ${items.map((v) => `${v.name} ${v.files.length}${v.why && v.why !== 'placeholder' ? ` (${v.why})` : ''}`).join(', ')}`
          : 'live: no placeholder drawings to leave out',
      )
    },
    load(id) {
      if (drop.has(path.resolve(id.split('?')[0]))) return 'export default null'
    },
    generateBundle(_, bundle) {
      const names = [...drop].map((f) => path.basename(f, '.webp'))
      const leaked = Object.keys(bundle).filter((f) => names.some((n) => path.basename(f).startsWith(`${n}-`) && f.endsWith('.webp')))
      if (leaked.length) this.error(`live: placeholder drawings still in the build: ${leaked.join(', ')}`)
    },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), mode === 'live' && dropPlaceholders()],
  base: './',
  // Card pictures in public/cards are imported by the code (so they can also be
  // packed into home.html), so Vite doesn't need to copy the folder separately.
  publicDir: false,
  build: {
    chunkSizeWarningLimit: 2000,
    rolldownOptions: { treeshake: { moduleSideEffects: unusedHelpers } },
  },
}))
