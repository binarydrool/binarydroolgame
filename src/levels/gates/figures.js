// (Run 20) THE SECTOR GATES' CODEX DRAWINGS: a small circuit drawing each,
// as it stands solved (codex/Codex.jsx CircuitFigure draws them in ink).
// Plain data: { kind: 'circuit', w, h, items }, each item [kind, ...]:
//  ['w', x0, y0, x1, y1, ...]  a wire        ['bat', x, y]           a battery (plus up)
//  ['lamp', x, y, lit]         a lamp        ['sw', x, y, closed]     a knife switch (across)
//  ['res', x, y, up]           a resistor    ['diode', x, y, deg]     a diode (0: pointing right)
//  ['coil', x, y]              a coil        ['cap', x, y]            a capacitor (across)
//  ['meter', x, y, letter]     a meter       ['tr', x, y]             a transistor
//  ['txt', x, y, text]         a label       ['dot', x, y]            a joint
const fig = (w, h, ...items) => ({ kind: 'circuit', w, h, items })
export const FIGURES = {
  // the closed loop: three switches closed round the lamp, the shortcut across it open
  H: fig(150, 64, ['bat', 14, 32], ['w', 14, 18, 14, 8, 36, 8], ['sw', 44, 8, true], ['w', 52, 8, 70, 8], ['sw', 78, 8, true], ['w', 86, 8, 110, 8, 110, 22], ['lamp', 110, 32, true], ['w', 110, 42, 110, 56, 86, 56], ['sw', 78, 56, true], ['w', 70, 56, 14, 56, 14, 46], ['dot', 110, 14], ['dot', 110, 50], ['w', 110, 14, 134, 14, 134, 24], ['sw', 134, 32, false, true], ['w', 134, 40, 134, 50, 110, 50], ['txt', 136, 62, 'short: open']),
  // two lamps side by side (in parallel): both bright
  W: fig(150, 64, ['bat', 14, 32], ['w', 14, 18, 14, 8, 120, 8], ['dot', 64, 8], ['w', 64, 8, 64, 22], ['lamp', 64, 32, true], ['w', 64, 42, 64, 56], ['w', 120, 8, 120, 22], ['lamp', 120, 32, true], ['w', 120, 42, 120, 56, 14, 56, 14, 46], ['dot', 64, 56], ['txt', 92, 36, 'side by side']),
  // Ohm's law: 12 V through 4 + 2 ohms: 2 A
  A: fig(150, 64, ['bat', 14, 32], ['txt', 30, 36, '12 V'], ['w', 14, 18, 14, 8, 48, 8], ['res', 60, 8], ['txt', 60, 22, '4 Ω'], ['w', 72, 8, 88, 8], ['res', 100, 8], ['txt', 100, 22, '2 Ω'], ['w', 112, 8, 132, 8, 132, 24], ['meter', 132, 32, 'A'], ['w', 132, 40, 132, 56, 14, 56, 14, 46], ['txt', 104, 50, 'I = V ÷ R = 2 A']),
  // a divider: 4 and 8 ohms split 12 V: 8 V across the lower
  V: fig(150, 64, ['bat', 14, 32], ['txt', 30, 36, '12 V'], ['w', 14, 18, 14, 6, 80, 6, 80, 10], ['res', 80, 20, true], ['txt', 98, 22, '4 Ω'], ['w', 80, 30, 80, 34], ['dot', 80, 32], ['res', 80, 44, true], ['txt', 98, 46, '8 Ω'], ['w', 80, 54, 80, 60, 14, 60, 14, 46], ['w', 80, 32, 130, 32, 130, 38], ['meter', 130, 46, 'V'], ['w', 130, 54, 130, 60, 80, 60], ['txt', 132, 26, '8 V']),
  // the diodes: the left lamp's feed blocked, the right lamp fed
  G: fig(150, 64, ['bat', 14, 32], ['w', 14, 18, 14, 8, 36, 8], ['diode', 46, 8, 180], ['w', 56, 8, 70, 8, 70, 24], ['lamp', 70, 34, false], ['w', 70, 44, 70, 58], ['w', 70, 16, 90, 16], ['diode', 100, 16, 0], ['w', 110, 16, 124, 16, 124, 24], ['lamp', 124, 34, true], ['w', 124, 44, 124, 58, 14, 58, 14, 46], ['w', 14, 8, 14, 2, 124, 2, 124, 6], ['diode', 124, 9, 90], ['dot', 70, 16], ['dot', 70, 58]),
  // the electromagnet: 11 turns × 2 cells = 22
  N: fig(150, 64, ['bat', 14, 24], ['bat', 14, 44], ['w', 14, 10, 14, 4, 60, 4, 60, 14], ['coil', 60, 30], ['w', 60, 46, 60, 60, 14, 60, 14, 58], ['txt', 84, 18, '11 turns'], ['txt', 84, 32, '× 2 cells'], ['txt', 84, 46, '= 22 pull'], ['w', 50, 2, 70, 2]),
  // the transistor as a switch: a tiny base current lets the big current through the lamp
  J: fig(150, 64, ['bat', 14, 40], ['txt', 6, 62, 'tiny'], ['w', 14, 26, 14, 20, 30, 20], ['sw', 38, 20, true], ['w', 46, 20, 64, 20, 64, 34, 78, 34], ['tr', 90, 34], ['w', 96, 44, 96, 58, 14, 58, 14, 54], ['bat', 136, 32], ['w', 136, 18, 136, 6, 96, 6, 96, 14], ['lamp', 96, 18, true], ['w', 96, 24, 96, 24], ['w', 136, 46, 136, 58, 96, 58], ['txt', 122, 62, 'big']),
  // the capacitor: R × C = 3 × 3 = 9 beats a blink
  Lp: fig(150, 64, ['bat', 14, 32], ['w', 14, 18, 14, 8, 40, 8], ['res', 52, 8], ['txt', 52, 22, '3'], ['w', 64, 8, 90, 8, 90, 24], ['cap', 90, 32], ['txt', 104, 36, '3'], ['w', 90, 40, 90, 56, 14, 56, 14, 46], ['dot', 90, 16], ['w', 90, 16, 124, 16, 124, 24], ['lamp', 124, 32, true], ['w', 124, 42, 124, 56, 90, 56], ['txt', 60, 50, 'R × C = 9 beats']),
}
