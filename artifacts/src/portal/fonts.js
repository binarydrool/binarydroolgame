// Which font each orb word uses. The "font" name in the orb's word list
// (portal.config.js) must be one of the keys below.
//
// LATIN_FONTS are loaded whole (any English text works).
// SCRIPT_FONTS are trimmed to just the letters in the word list by
// scripts/build-fonts.mjs — so new words in these scripts just work after
// a restart of  npm run dev  (or  npm run home).
// To add a new script: npm i -D @fontsource/<noto-font-name>, then add a line.
// An entry with  text  is also trimmed to those letters, for type used
// outside the orb (the store tagline's "unknown").

export const LATIN_FONTS = {
  display: "'Noto Serif Display', Georgia, serif",
  mono: "'Noto Sans Mono', ui-monospace, monospace",
  sans: "'Noto Sans', system-ui, sans-serif",
}

export const SCRIPT_FONTS = {
  // the orb's "enter": Outfit 400, trimmed to e n t r, under its own family
  // name so it can't change any other text
  enter: { family: 'Outfit Enter', pkg: 'outfit', weight: 400 },
  cuneiform: { family: 'Noto Sans Cuneiform', pkg: 'noto-sans-cuneiform' },
  aramaic: { family: 'Noto Sans Imperial Aramaic', pkg: 'noto-sans-imperial-aramaic' },
  devanagari: { family: 'Noto Sans Devanagari', pkg: 'noto-sans-devanagari' },
  chinese: { family: 'Noto Sans SC', pkg: 'noto-sans-sc' },
  hebrew: { family: 'Noto Sans Hebrew', pkg: 'noto-sans-hebrew' },
  tamil: { family: 'Noto Sans Tamil', pkg: 'noto-sans-tamil' },
  arabic: { family: 'Noto Sans Arabic', pkg: 'noto-sans-arabic' },
  // the store tagline's "unknown": bold mono capitals, set as small caps in store.css
  tagline: { family: 'Noto Sans Mono Tagline', pkg: 'noto-sans-mono', weight: 700, text: 'UNKOW', fallback: "'Noto Sans Mono', ui-monospace, monospace" },
}

export function fontStack(key) {
  if (LATIN_FONTS[key]) return LATIN_FONTS[key]
  const f = SCRIPT_FONTS[key]
  return f ? `'${f.family}', ${f.fallback ?? LATIN_FONTS.sans}` : LATIN_FONTS.sans
}

export function fontWeight(key) {
  return SCRIPT_FONTS[key]?.weight
}
