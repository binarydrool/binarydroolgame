// THE PIECES' FIXED SIZES (Run 10), shared by the levels' plain-JS looks
// and the machine family's pieces shader (world/switchboardMaterials.js):
// every Act 2 and 3 machine writes its moving pieces into one array of
// PIECES vec4s (angle, slide, slide2, glow) and its selects into SELECTS
// floats. Fixed: changing them recompiles (never at runtime).
export const PIECES = 40
export const SELECTS = 16
export const newPieces = () => new Float32Array(PIECES * 4)
export const newSelects = () => new Float32Array(SELECTS)
