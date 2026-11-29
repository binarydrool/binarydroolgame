import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import gameConfig from './src/game.config.js'
import { injectLoader } from './src/engine/loader.js'

const here = (p) => fileURLToPath(new URL(p, import.meta.url))

// @react-three/postprocessing pulls in n8ao and maath for effects the game
// never uses. Saying they're free of side effects lets the build leave them
// out (the same trick as the portal's vite.config.js).
const unusedHelpers = (id) => !/[\\/]node_modules[\\/](n8ao|maath)[\\/]/.test(id)

// (Run 22) the loading animation (src/engine/loader.js): its markup and
// style straight into index.html, so it shows from the page's first byte
// (Run 34: with the start guard's script and note: the start can never hang on the ring)
const loader = () => ({ name: 'game-loader', transformIndexHtml: (html) => injectLoader(html, gameConfig.start.loader, gameConfig.start.guard) })

export default defineConfig({
  plugins: [react(), loader()],
  base: './',
  resolve: {
    alias: [
      // every 'three' import (ours and the libraries') goes through
      // src/engine/three.js, which swaps the deprecated THREE.Clock that
      // React Three Fiber makes for a quiet one run by our frame loop
      { find: /^three$/, replacement: here('./src/engine/three.js') },
      { find: /^three-original$/, replacement: here('./node_modules/three/build/three.module.js') },
    ],
  },
  // never look inside the reference shelf
  server: { watch: { ignored: ['**/artifacts/**'] } },
  optimizeDeps: { entries: ['index.html'] },
  build: {
    chunkSizeWarningLimit: 2200, // (Run 22: the one chunk passed 2,000 kB with the spider, the walls and the parade; one chunk on purpose: everything loads under the black)
    rolldownOptions: { treeshake: { moduleSideEffects: unusedHelpers } },
  },
  preview: { port: 4173, strictPort: true },
})
