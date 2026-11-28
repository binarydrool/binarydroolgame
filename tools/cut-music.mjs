// THE MUSIC'S PIECES (Run 29), run by hand when the music changes:
//   node tools/cut-music.mjs
// Cuts media/original/audio.m4a (the one long file, kept out of git and out of public/, so the build never copies
// it) into pieces of about config.sound.music.cut.seconds (20 minutes), AAC at cut.kbps (80 kb/s) stereo, in
// public/audio/ (underboria-01.m4a ...; their moov atom first, so a browser starts playing before the rest arrives).
// Each piece runs config.sound.music.crossfade seconds into the next (they overlap: the player cross fades there, so
// a join is never heard). Writes src/engine/musicList.js, the list the game reads (each piece's file and length).
// ffmpeg comes from the ffmpeg-static dev package (no system ffmpeg needed).
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import ffmpeg from 'ffmpeg-static'
import config from '../src/game.config.js'

const ROOT = path.join(import.meta.dirname, '..')
const SRC = path.join(ROOT, 'media/original/audio.m4a')
const OUT = path.join(ROOT, 'public/audio')
const LIST = path.join(ROOT, 'src/engine/musicList.js')

// the file's length (seconds), read from ffmpeg's own report
export function lengthOf(file) {
  const r = spawnSync(ffmpeg, ['-hide_banner', '-i', file], { encoding: 'utf8' })
  const m = /Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/.exec(r.stderr)
  if (!m) throw new Error(`no duration for ${file}`)
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3])
}
// the plan: n pieces of equal length (about cut.seconds), each `overlap` seconds longer (the last ends with the file)
export function planPieces(total, target, overlap) {
  const n = Math.max(1, Math.round(total / target))
  const len = total / n
  return Array.from({ length: n }, (_, i) => ({ start: i * len, seconds: Math.min(len + overlap, total - i * len) }))
}
export const pieceName = (name, i) => `${name}-${String(i + 1).padStart(2, '0')}.m4a`

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const M = config.sound.music
  const C = M.cut
  if (!fs.existsSync(SRC)) throw new Error(`the original is not at ${path.relative(ROOT, SRC)}`)
  const total = lengthOf(SRC)
  const plan = planPieces(total, C.seconds, M.crossfade)
  fs.mkdirSync(OUT, { recursive: true })
  for (const f of fs.readdirSync(OUT)) if (/\.m4a$/.test(f)) fs.rmSync(path.join(OUT, f))
  const pieces = []
  plan.forEach((p, i) => {
    const file = pieceName(C.name, i)
    const args = ['-hide_banner', '-loglevel', 'error', '-y', '-ss', p.start.toFixed(3), '-i', SRC, '-t', p.seconds.toFixed(3), '-vn', '-map_metadata', '-1', '-c:a', 'aac', '-b:a', `${C.kbps}k`, '-ac', String(C.channels), '-movflags', '+faststart', path.join(OUT, file)]
    const r = spawnSync(ffmpeg, args, { encoding: 'utf8' })
    if (r.status !== 0) throw new Error(`ffmpeg failed on ${file}: ${r.stderr}`)
    const seconds = Math.round(lengthOf(path.join(OUT, file)) * 1000) / 1000
    const bytes = fs.statSync(path.join(OUT, file)).size
    pieces.push({ src: `audio/${file}`, seconds })
    console.log(`${file}: ${(seconds / 60).toFixed(1)} min, ${(bytes / 1e6).toFixed(1)} MB`)
  })
  const out = `// THE MUSIC'S PIECES (Run 29): made by tools/cut-music.mjs (do not edit by hand; run it again when the music
// changes). In order: each piece's file (from the page, public/audio/) and its length (seconds). Each runs
// config.sound.music.crossfade seconds into the next (the player, engine/music.js, cross fades there).
export const PIECES = [
${pieces.map((p) => `  { src: '${p.src}', seconds: ${p.seconds} },`).join('\n')}
]
`
  fs.writeFileSync(LIST, out)
  console.log(`${pieces.length} pieces of ${(total / 60).toFixed(1)} minutes in all; ${path.relative(ROOT, LIST)} written`)
}
