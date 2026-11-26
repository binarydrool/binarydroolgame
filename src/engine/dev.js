// ?dev in the address turns on the testing helpers: click any sector on
// either map to jump there, and a small panel (reset progress, solve the
// sector you stand in, unlock everything). Without ?dev none of it exists.
export const DEV = typeof location !== 'undefined' && /[?&]dev\b/.test(location.search)
