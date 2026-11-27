import config from '../../game.config.js'
import * as Ohm from './ohm.js'
import * as Divider from './divider.js'
import * as Magnet from './magnet.js'
import * as Cap from './capacitor.js'

// (Run 20) THE GATE MACHINES' BOARDS, in plain JavaScript: where each
// piece of a circuit sits on its machine's upright board (meters, in the
// machine's frame: x left to right as you face it, y up from the sand;
// every piece stands on the board's face), which control and which piece
// (levels/pieces.js slot) each is, and the wires that join them. The 3D
// builder (world/circuitParts.js), the plain-JS look (look.js) and the
// kit's hit boxes all read these, so they always agree.
// Pieces: a control's piece is its index; lamps 10..12; wire groups 16..;
// a coil's bypass bar 24..27; One Crystal's latch 28; Loops' jar 29 and
// its beat lamp 30; Light Jars' fuse 31.
export const PIECE = { lamp: 10, wire: 16, bypass: 24, latch: 28, jar: 29, beat: 30, fuse: 31 }
const L = (piece, x, y) => ({ type: 'lamp', piece: PIECE.lamp + piece, x, y })
const W = (group, ...pts) => ({ group, pts })

export function boardOf(key) {
  const B = config.circuit.board
  const y0 = B.y
  const y1 = B.y + B.height
  const top = y1 - 0.1
  const bot = y0 + 0.12
  switch (key) {
    // the closed loop: the battery on the left, three switches in the loop, the lamp on the right, the shortcut across it
    case 'H':
      return {
        els: [{ type: 'battery', x: -0.5, y: (top + bot) / 2, cells: 6, vertical: true }, { type: 'knife', control: 0, x: -0.22, y: top, dir: 'h' }, { type: 'knife', control: 1, x: 0.08, y: top, dir: 'h' }, { type: 'knife', control: 2, x: -0.07, y: bot, dir: 'h' }, L(0, 0.32, (top + bot) / 2), { type: 'knife', control: 3, x: 0.5, y: (top + bot) / 2, dir: 'v' }],
        wires: [W(0, [-0.5, (top + bot) / 2 + 0.2], [-0.5, top], [-0.3, top]), W(1, [-0.14, top], [0.0, top]), W(1, [0.16, top], [0.32, top], [0.32, (top + bot) / 2 + 0.07]), W(2, [0.32, (top + bot) / 2 - 0.07], [0.32, bot], [0.01, bot]), W(3, [-0.15, bot], [-0.5, bot], [-0.5, (top + bot) / 2 - 0.2]), W(4, [0.32, top], [0.5, top], [0.5, (top + bot) / 2 + 0.08]), W(4, [0.5, (top + bot) / 2 - 0.08], [0.5, bot], [0.32, bot])],
      }
    // two lamps: their fixed wires, and three plug links (end to end, lamp one's foot to minus, lamp two's top to plus); a carved picture of two bright lamps
    case 'W': {
      const ya = top - 0.04
      const yb = bot + 0.06
      return {
        els: [{ type: 'battery', x: -0.5, y: (ya + yb) / 2, cells: 6, vertical: true }, L(0, -0.16, (ya + yb) / 2 + 0.06), L(1, 0.3, (ya + yb) / 2 + 0.06), { type: 'plug', control: 0, x: 0.07, y: yb + 0.08, dir: 'h' }, { type: 'plug', control: 1, x: -0.16, y: yb - 0.02, dir: 'v' }, { type: 'plug', control: 2, x: 0.3, y: ya - 0.05, dir: 'v' }, { type: 'picture', x: 0, y: y1 + 0.12, lamps: [1, 1] }],
        wires: [W(3, [-0.5, (ya + yb) / 2 + 0.2], [-0.5, ya + 0.06], [-0.16, ya + 0.06], [-0.16, (ya + yb) / 2 + 0.13]), W(3, [-0.16, (ya + yb) / 2 - 0.01], [-0.16, yb + 0.08], [-0.02, yb + 0.08]), W(4, [0.3, (ya + yb) / 2 - 0.01], [0.3, yb - 0.08], [-0.5, yb - 0.08], [-0.5, (ya + yb) / 2 - 0.2]), W(0, [0.16, yb + 0.08], [0.3, yb + 0.08]), W(2, [0.3, ya + 0.06], [0.3, ya + 0.04]), W(2, [-0.16, ya + 0.06], [0.3, ya + 0.06])],
      }
    }
    // Ohm's law: 12 studs (cells), four coils with their levers and bypass bars, the ammeter with its target
    case 'A': {
      const yc = (top + bot) / 2 + 0.04
      return {
        els: [{ type: 'battery', x: -0.47, y: bot + 0.02, cells: 12, studs: true }, ...Ohm.COILS.map((ohms, i) => ({ type: 'coil', x: -0.33 + i * 0.22, y: yc, turns: ohms, piece: PIECE.wire + 1 + i, bypass: PIECE.bypass + i })), ...Ohm.COILS.map((_, i) => ({ type: 'lever', control: i, x: -0.33 + i * 0.22, y: yc - 0.2 })), { type: 'meter', x: 0.46, y: top - 0.08, r: 0.1, channel: 0, marks: [{ f: Ohm.TARGET / Ohm.SCALE, kind: 'target' }], scale: ['0', String(Ohm.SCALE)], label: String(Ohm.TARGET) }],
        wires: [W(0, [-0.6, bot + 0.02], [-0.6, top], [-0.44, top], [-0.44, yc]), W(0, [0.33, yc], [0.46, yc], [0.46, top - 0.2]), W(0, [0.46, top + 0.04], [0.58, top + 0.04], [0.58, bot + 0.02], [0.22, bot + 0.02])],
      }
    }
    // a divider: two drums in a row, the voltmeter across the lower one (its target), the ammeter (its limit)
    case 'V':
      return {
        els: [{ type: 'battery', x: -0.5, y: (top + bot) / 2, cells: 12, vertical: true, studs: true }, { type: 'drum', control: 0, x: 0.0, y: top - 0.12, labels: 8 }, { type: 'drum', control: 1, x: 0.0, y: bot + 0.16, labels: 8 }, { type: 'meter', x: 0.38, y: bot + 0.18, r: 0.1, channel: 0, marks: [{ f: Divider.TARGET / Divider.VOLTS, kind: 'target' }], scale: ['0', String(Divider.VOLTS)], label: String(Divider.TARGET) }, { type: 'meter', x: 0.38, y: top - 0.1, r: 0.08, channel: 1, marks: [{ f: Divider.LIMIT / Divider.AMP_SCALE, kind: 'limit' }], scale: ['0', String(Divider.AMP_SCALE)], label: String(Divider.LIMIT) }],
        wires: [W(0, [-0.5, (top + bot) / 2 + 0.2], [-0.5, top + 0.04], [0.0, top + 0.04], [0.0, top - 0.04]), W(0, [0.08, top + 0.04], [0.38, top + 0.04], [0.38, top - 0.02]), W(1, [0.0, top - 0.2], [0.0, bot + 0.24]), W(1, [0.0, (top + bot) / 2 - 0.02], [0.38, (top + bot) / 2 - 0.02], [0.38, bot + 0.29]), W(2, [0.0, bot + 0.08], [0.0, bot - 0.03], [-0.5, bot - 0.03], [-0.5, (top + bot) / 2 - 0.2]), W(2, [0.38, bot + 0.07], [0.38, bot - 0.03], [0.0, bot - 0.03])],
      }
    // the diodes: three flippable glass diodes, two lamps; a carved picture of the left lamp dark, the right lit
    case 'G': {
      const yt = top
      const ym = (top + bot) / 2 + 0.06
      return {
        els: [{ type: 'battery', x: -0.52, y: ym - 0.05, cells: 6, vertical: true }, { type: 'diode', control: 0, x: -0.24, y: yt - 0.12, angle: 0 }, { type: 'diode', control: 1, x: 0.06, y: ym, angle: 0 }, { type: 'diode', control: 2, x: 0.18, y: yt, angle: 0 }, L(0, -0.06, bot + 0.12), L(1, 0.42, bot + 0.12), { type: 'picture', x: 0, y: y1 + 0.12, lamps: [0, 1] }],
        wires: [W(0, [-0.52, ym + 0.15], [-0.52, yt - 0.12], [-0.33, yt - 0.12]), W(0, [-0.15, yt - 0.12], [-0.06, yt - 0.12], [-0.06, ym]), W(1, [-0.06, ym], [-0.03, ym]), W(1, [0.15, ym], [0.42, ym]), W(3, [-0.06, ym], [-0.06, bot + 0.19]), W(2, [-0.52, yt - 0.12], [-0.52, yt], [0.09, yt]), W(2, [0.27, yt], [0.42, yt], [0.42, ym]), W(4, [0.42, ym], [0.42, bot + 0.19]), W(3, [-0.06, bot + 0.05], [-0.06, bot - 0.03], [-0.52, bot - 0.03], [-0.52, ym - 0.25]), W(4, [0.42, bot + 0.05], [0.42, bot - 0.03], [-0.06, bot - 0.03])],
      }
    }
    // the electromagnet: four turn levers into one coil, the cell lever (1 or 2 cells), the iron latch carved 22 with its limit, the pull meter
    case 'N': {
      const yc = (top + bot) / 2
      return {
        els: [{ type: 'battery', x: -0.52, y: yc + 0.12, cells: 1, vertical: true }, { type: 'battery', x: -0.52, y: yc - 0.18, cells: 1, vertical: true }, ...Magnet.TURNS.map((t, i) => ({ type: 'lever', control: i, x: -0.2 + i * 0.13, y: bot + 0.06 })), { type: 'lever', control: 4, x: -0.36, y: yc - 0.03 }, ...Magnet.TURNS.map((t, i) => ({ type: 'coil', x: -0.2 + i * 0.13, y: yc + 0.06, turns: t, vertical: true, piece: PIECE.wire + 1 })), { type: 'latch', x: 0.0, y: top + 0.02, label: String(Magnet.STRENGTH), limit: String(Magnet.LIMIT) }, { type: 'meter', x: 0.46, y: yc, r: 0.1, channel: 0, marks: [{ f: Magnet.STRENGTH / Magnet.SCALE, kind: 'target' }, { f: Magnet.LIMIT / Magnet.SCALE, kind: 'limit' }], scale: ['0', String(Magnet.SCALE)], label: '' }],
        wires: [W(0, [-0.52, yc + 0.27], [-0.52, top - 0.06], [-0.27, top - 0.06], [-0.27, yc + 0.16]), W(2, [0.24, yc + 0.06], [0.34, yc + 0.06], [0.34, bot - 0.02], [-0.52, bot - 0.02], [-0.52, yc - 0.33])],
      }
    }
    // the transistor: the tiny base lever and its small lamp, the big battery, the main switch, the big lamp and its plug (out, the collector or the base), the fuse; a carved picture of both lamps lit
    case 'J': {
      const yt = top - 0.02
      const yb = bot + 0.04
      const tr = { x: 0.06, y: (yt + yb) / 2 }
      return {
        tr,
        els: [{ type: 'battery', x: -0.52, y: yb + 0.1, cells: 1, vertical: true }, { type: 'tiny', control: 0, x: -0.34, y: yb + 0.12 }, L(0, -0.2, yb + 0.22), { type: 'fuse', x: -0.08, y: tr.y - 0.06 }, { type: 'transistor', x: tr.x, y: tr.y }, { type: 'battery', x: 0.52, y: (yt + yb) / 2 + 0.06, cells: 4, vertical: true }, { type: 'knife', control: 2, x: 0.36, y: yt, dir: 'h' }, L(1, 0.18, yt - 0.06), { type: 'plug3', control: 1, x: 0.18, y: tr.y + 0.2, to: [[0, 0], [-0.12, -0.11], [-0.32, -0.27]] }, { type: 'picture', x: 0, y: y1 + 0.12, lamps: [1, 1] }],
        wires: [W(0, [-0.52, yb + 0.25], [-0.52, yb + 0.32], [-0.34, yb + 0.32], [-0.34, yb + 0.22]), W(0, [-0.2, yb + 0.29], [-0.2, tr.y - 0.06], [-0.13, tr.y - 0.06]), W(0, [-0.03, tr.y - 0.06], [tr.x - 0.05, tr.y - 0.06]), W(1, [0.18, yt - 0.13], [0.18, tr.y + 0.14]), W(1, [tr.x, tr.y + 0.06], [tr.x, tr.y + 0.09]), W(2, [0.52, (yt + yb) / 2 + 0.22], [0.52, yt], [0.44, yt]), W(2, [0.28, yt], [0.18, yt], [0.18, yt + 0.01]), W(0, [tr.x, tr.y - 0.06], [tr.x, yb - 0.03], [-0.52, yb - 0.03], [-0.52, yb - 0.05]), W(2, [tr.x, yb - 0.03], [0.52, yb - 0.03], [0.52, (yt + yb) / 2 - 0.1])],
      }
    }
    // the capacitor: the resistor drum, the capacitor drum, the glass jar of light that fills and dumps, the Gate's beat lamp
    case 'Lp': {
      const yc = (top + bot) / 2
      return {
        els: [{ type: 'battery', x: -0.52, y: yc, cells: 6, vertical: true }, { type: 'drum', control: 0, x: -0.24, y: top - 0.08, labels: 8 }, { type: 'drum', control: 1, x: 0.06, y: yc - 0.02, labels: 8, cap: true }, { type: 'jar', x: 0.34, y: yc - 0.04 }, { type: 'beat', x: 0.48, y: top - 0.02, label: String(Cap.BEAT) }],
        wires: [W(0, [-0.52, yc + 0.2], [-0.52, top - 0.08], [-0.33, top - 0.08]), W(0, [-0.15, top - 0.08], [0.06, top - 0.08], [0.06, yc + 0.07]), W(0, [0.06, top - 0.08], [0.34, top - 0.08], [0.34, yc + 0.1]), W(1, [0.06, yc - 0.11], [0.06, bot], [-0.52, bot], [-0.52, yc - 0.2]), W(1, [0.34, yc - 0.17], [0.34, bot], [0.06, bot])],
      }
    }
  }
  return null
}
