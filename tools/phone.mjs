// (Run 29) PLAY ON A PHONE OR A TABLET on the home network: `npm run phone` builds the game, then this serves the
// build (vite preview, open to the network) and prints the address to open on the phone (on the same Wi-Fi).
// For the person playing, by hand only: the tests and the build never run it. Stop it with Ctrl+C.
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'

const PORT = 4173
const ROOT = path.join(import.meta.dirname, '..')

// this computer's addresses on the home network (IPv4, not the loopback)
export function lanAddresses(nets = os.networkInterfaces()) {
  const out = []
  for (const list of Object.values(nets)) for (const n of list ?? []) if ((n.family === 'IPv4' || n.family === 4) && !n.internal) out.push(n.address)
  return out
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const ips = lanAddresses()
  console.log('')
  if (ips.length) for (const ip of ips) console.log(`  On your phone or tablet (on the same Wi-Fi), open:  http://${ip}:${PORT}/`)
  else console.log('  No home network address found: is this computer on Wi-Fi?')
  console.log('  (Ctrl+C here stops it.)\n')
  const vite = path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js')
  const child = spawn(process.execPath, [vite, 'preview', '--host', '0.0.0.0', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'inherit' })
  child.on('exit', (code) => process.exit(code ?? 0))
}
