// (Run 20) A TINY DC CIRCUIT SOLVER for the gate machines, in plain
// JavaScript (no three.js): nodes joined by resistors (a lamp, a coil, a
// closed switch: a wire is a very small resistor), batteries (a voltage
// with a small inner resistance) and ideal diodes (one way only), solved
// by nodal analysis. Node 0 is the ground (a battery's minus side).
// Called on a click, never in a frame.
//
// circuit: { nodes, parts: [{ kind: 'r', a, b, ohms } | { kind: 'v', a (+), b (−), volts, ohms } | { kind: 'd', a (anode), b (cathode), ohms }] }
// solve(c) → { v: node voltages, i: each part's current from a to b (amps) }

export const WIRE = 0.001 // a closed switch or a bare wire (ohms)
export const INNER = 0.02 // a battery's inner resistance (ohms): a short draws hundreds of amps
const LEAK = 1e-9 // every node leaks this little to the ground (a floating node then reads 0)

function nodal(n, parts, on) {
  const G = Array.from({ length: n }, () => new Float64Array(n))
  const I = new Float64Array(n)
  const stamp = (a, b, g) => {
    G[a][a] += g
    G[b][b] += g
    G[a][b] -= g
    G[b][a] -= g
  }
  parts.forEach((p, k) => {
    if (p.kind === 'r') stamp(p.a, p.b, 1 / p.ohms)
    else if (p.kind === 'v') {
      const g = 1 / p.ohms
      stamp(p.a, p.b, g)
      I[p.a] += p.volts * g
      I[p.b] -= p.volts * g
    } else if (p.kind === 'd' && on[k]) stamp(p.a, p.b, 1 / p.ohms)
  })
  for (let i = 0; i < n; i++) G[i][i] += LEAK
  // ground node 0: v[0] = 0 (its row and column dropped)
  const m = n - 1
  const A = Array.from({ length: m }, (_, r) => Float64Array.from({ length: m + 1 }, (_, c) => (c < m ? G[r + 1][c + 1] : I[r + 1])))
  for (let c = 0; c < m; c++) {
    let piv = c
    for (let r = c + 1; r < m; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r
    ;[A[c], A[piv]] = [A[piv], A[c]]
    for (let r = 0; r < m; r++) {
      if (r === c || A[r][c] === 0) continue
      const f = A[r][c] / A[c][c]
      for (let k = c; k <= m; k++) A[r][k] -= f * A[c][k]
    }
  }
  const v = new Float64Array(n)
  for (let r = 0; r < m; r++) v[r + 1] = A[r][m] / A[r][r]
  const i = parts.map((p, k) => {
    if (p.kind === 'r') return (v[p.a] - v[p.b]) / p.ohms
    if (p.kind === 'v') return (p.volts - (v[p.a] - v[p.b])) / p.ohms // (out of its plus side, through the circuit, back into its minus)
    return on[k] ? (v[p.a] - v[p.b]) / p.ohms : 0
  })
  return { v, i }
}

export function solve(c) {
  const ds = c.parts.map((p, k) => (p.kind === 'd' ? k : -1)).filter((k) => k >= 0)
  // every diode either conducts (forward, current ≥ 0) or blocks (reverse biased): the one consistent guess
  for (let mask = (1 << ds.length) - 1; mask >= 0; mask--) {
    const on = c.parts.map(() => false)
    ds.forEach((k, j) => (on[k] = !!(mask & (1 << j))))
    const r = nodal(c.nodes, c.parts, on)
    const ok = ds.every((k) => (on[k] ? r.i[k] >= -1e-9 : r.v[c.parts[k].a] - r.v[c.parts[k].b] <= 1e-9))
    if (ok) return r
  }
  return nodal(c.nodes, c.parts, c.parts.map(() => false))
}

// A lamp's share of its full brightness: the power it gets over what it gets alone across `volts`.
export const lampShare = (amps, ohms, volts) => (amps * amps * ohms) / ((volts * volts) / ohms)

// A setting is a number in mixed radix: controls[i] states each (control 0 the lowest digit).
export const settingsOf = (controls) => controls.reduce((n, k) => n * k, 1)
export function decode(controls, v) {
  const out = []
  for (const k of controls) {
    out.push(v % k)
    v = Math.floor(v / k)
  }
  return out
}
export function encode(controls, vals) {
  let v = 0
  for (let i = controls.length - 1; i >= 0; i--) v = v * controls[i] + vals[i]
  return v
}
// A click on control i: its next state (dir −1: the one before), the others kept.
export function turnControl(controls, v, i, dir = 1) {
  const vals = decode(controls, v)
  const k = controls[i]
  vals[i] = (((vals[i] + dir) % k) + k) % k
  return encode(controls, vals)
}
