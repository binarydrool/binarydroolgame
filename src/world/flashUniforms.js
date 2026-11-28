import config from '../game.config.js'

// (Run 19) THE PROCESSOR'S FLASHES' UNIFORMS, shared by the Gate column's shader (GateBands.jsx spreads them in)
// and the processor's kit (gateKits.js writes them). (Run 23: in plain JS, so the kits load in Node.)
// x the top pulse's middle, y between pulses, z how bright; uFlashK: a pulse's soft height, a dark bit's share, where the train fades in and out
const PF = config.processor.flash
export const FLASH_UNIFORMS = { uFlash: { value: new Float32Array(4) }, uFlashBits: { value: new Float32Array(8) }, uFlashK: { value: [PF.soft, PF.dark, config.processor.flashFrom, config.processor.flashTo] } }
