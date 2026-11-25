import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// @react-three/postprocessing pulls in n8ao and maath for effects the game
// never uses. Saying they're free of side effects lets the build leave them
// out (the same trick as the portal's vite.config.js).
const unusedHelpers = (id) => !/[\\/]node_modules[\\/](n8ao|maath)[\\/]/.test(id)

export default defineConfig({
  plugins: [react()],
  base: './',
  // never look inside the reference shelf
  server: { watch: { ignored: ['**/artifacts/**'] } },
  optimizeDeps: { entries: ['index.html'] },
  build: {
    chunkSizeWarningLimit: 2000,
    rolldownOptions: { treeshake: { moduleSideEffects: unusedHelpers } },
  },
  preview: { port: 4173, strictPort: true },
})
