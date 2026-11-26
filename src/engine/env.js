// ONE LINK: where the game runs decides which helpers exist.
//  • On this computer (localhost or 127.0.0.1, as `npm run local` serves it)
//    the dev tools and the full ?perf meter are ON by default: click a
//    sector on either map to jump there, the dev panel (reset, solve this
//    sector, unlock everything), ?states previews. F hides or shows the meter.
//  • ?play turns all of that off there, to test as a player.
//  • On any other host (the public site) none of the dev tools exist, and
//    the meter stays hidden unless the address has ?perf (F still toggles
//    the small one).
const loc = typeof location !== 'undefined' ? location : { hostname: '', search: '' }
const has = (name) => new RegExp(`[?&]${name}\\b`).test(loc.search)

export const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\]|::1)$/.test(loc.hostname)
export const PLAY = has('play')
export const DEV = LOCAL && !PLAY
export const PERF = DEV || has('perf')
