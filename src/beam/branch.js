import config from '../game.config.js'
import { GATE_ID, sectorIdOf } from '../sectors/geometry.js'
import { makeSectors } from '../sectors/sectors.js'
import { TAU, createTrace, makeCube, makeShape, traceBeam } from './beam.js'
import { applySettings, makeSpine } from './spine.js'
import { AIMED } from '../levels/act1.js'
import { abacusLayout, darkRingLayout, honeycombLayout, liarLayout, lockLayout, multiplierLayout, overflowLayout, prismLayout, railsLayout, takeAwayLayout, vaultLayout, wordsLayout } from '../levels/act2Layout.js'
import { doorsLayout, fullAdderLayout, halfAdderLayout, oneCrystalLayout, poppyLayout, truthLayout } from '../levels/act4Layout.js'
import { addressesLayout, brokenLayout, choicesLayout, cipherLayout, clockLayout, gateReceiverLayout, instructionsLayout, jarsLayout, lockELayout, lockVLayout, loopsLayout, relayAt, relayLayout } from '../levels/act5Layout.js'

// ACT 2'S BEAM, THE BRANCH (Run 10), in plain JavaScript (no three.js): the
// Node tests trace it; the 3D side draws it (world/Laser.jsx) and the
// puzzles open it (levels/act2.js).
//
// When the Act 1 loop locks, a brass and glass PRISM rises beside the
// Switchboard, standing in the loop's last leg (C back home, a few meters
// before the Switchboard's face, on its east side), and splits a second
// beam off the held loop: the branch. It leaves the prism high (at
// branch.height, over every machine) toward Honeycomb, and runs from
// sector to sector along the beam map (GAME_DESIGN.md section 6):
//   prism → Honeycomb (R1 S2) → The Liar (R1 S3) → First Words (R1 S4)
//   → Ring Lock L (R1 S5) → The Abacus (R2 S5) → Mirror Rails (R2 S6)
//   → (Run 11, all of Ring 2) The Multiplier (R2 S7) → The Dark Ring (R2 S8)
//   → Take Away (R2 S1) → Overflow (R2 S2) → The Vault (R2 S3) → Ring
//   Lock O (R2 S4) → (Run 12, Act 4) inward to Doors (R3 S3) → Poppy Field
//   (R3 S4) → Truth Stones (R3 S5) → One Crystal (R3 S6) → Half Adder (R3
//   S7) → out across Ring 2 to Full Adder (R1 S6) → (Run 13) The Cipher
//   (R1 S7) → in across Rings 2 and 3 to Ring Lock V (R3 S1) → The Clock
//   (R4 S1) → Light Jars (R4 S2) → Addresses (R4 S3) → (Run 14)
//   Instructions (R4 S4) → a second fixed relay south of the Pulley →
//   Loops (R4 S6) → Choices (R4 S7) → out to The Broken Program (R1 S8,
//   turned round Ring 1 toward slice 7) → Ring Lock E (R4 S8) → the
//   Gate's receiver (a brass ring round its column: Run 15's finale)
// Each sector has one top mirror (a thin mirror plate in the beam engine:
// the legs round a ring turn only 45°, so the branch strikes it at a
// grazing 67°, which a cube would catch on its side): while
// the sector is unsolved it is turned away (closedTurn) and its back, the
// receiver, catches the branch; solving the sector turns it to its one
// right turn (0) and the branch reaches on to the next sector's receiver.
// The Liar's mirror never turns: its grid of shutters stands in front of it
// (a target) until solved, then slides down so the branch passes. The
// Vault's neither (Run 11): its great door stands in front of it until
// solved, then swings open; nor Doors' (Run 12: its glass doors swing
// open) or Truth Stones' (its round stone door rolls aside), nor The
// Clock's (Run 13: its shutter wheel lifts), nor Choices' (Run 14: its
// great iron shutter lifts). Take Away, Ring Lock V and
// The Clock stand off their sectors' middles (off the held loop's first
// leg, x = 0, which runs through those sectors), and the branch crosses
// over the loop's legs (2.9 m over 1.92 m) only where nothing stands
// (tested).

export const BRANCH_IDS = {
  H: sectorIdOf(1, 2), L: sectorIdOf(1, 3), W: sectorIdOf(1, 4), R: sectorIdOf(1, 5), A: sectorIdOf(2, 5), M: sectorIdOf(2, 6),
  X: sectorIdOf(2, 7), D: sectorIdOf(2, 8), T: sectorIdOf(2, 1), O: sectorIdOf(2, 2), V: sectorIdOf(2, 3), K: sectorIdOf(2, 4),
  G: sectorIdOf(3, 3), P: sectorIdOf(3, 4), S: sectorIdOf(3, 5), N: sectorIdOf(3, 6), C: sectorIdOf(3, 7), F: sectorIdOf(1, 6),
  Q: sectorIdOf(1, 7), U: sectorIdOf(3, 1), B: sectorIdOf(4, 1), J: sectorIdOf(4, 2), Y: sectorIdOf(4, 3),
  I: sectorIdOf(4, 4), Lp: sectorIdOf(4, 6), Ch: sectorIdOf(4, 7), Bp: sectorIdOf(1, 8), E: sectorIdOf(4, 8),
  Z: GATE_ID,
}
export const STOPS = ['H', 'L', 'W', 'R', 'A', 'M', 'X', 'D', 'T', 'O', 'V', 'K', 'G', 'P', 'S', 'N', 'C', 'F', 'Q', 'U', 'B', 'J', 'Y', 'I', 'Lp', 'Ch', 'Bp', 'E', 'Z'] // in the branch's order
export const LAST = 'Z' // the last stop: only a receiver (Run 14: the Gate's, a brass ring round its column)
export const MIRRORS = STOPS.filter((k) => k !== LAST) // the stops with a mirror
export const RUN10 = ['H', 'L', 'W', 'R', 'A', 'M'] // lessons 5 to 10
export const RUN11 = ['X', 'D', 'T', 'O', 'V', 'K'] // lessons 11 to 16 (Ring 2)
export const RUN12 = ['G', 'P', 'S', 'N', 'C', 'F'] // lessons 17 to 22 (Act 4: Doors, Poppy Field, Truth Stones, One Crystal, Half Adder, Full Adder)
export const RUN13 = ['Q', 'U', 'B', 'J', 'Y'] // lessons 23 to 27 (The Cipher, Ring Lock V, The Clock, Light Jars, Addresses)
export const RUN14 = ['I', 'Lp', 'Ch', 'Bp', 'E'] // lessons 28 to 32 (Instructions, Loops, Choices, The Broken Program, Ring Lock E)
// The stops whose mirror never turns: something stands in front of it (a
// target while closed) until solved, then gets out of the way: the Liar's
// shutters, the Vault's door, Doors' glass doors, Truth Stones' stone door,
// The Clock's shutter wheel (Run 13), Choices' iron shutter (Run 14).
export const GATED = ['L', 'V', 'G', 'S', 'B', 'Ch']
// Fixed relay mirrors on the open sand between two stops (always turned
// right: no puzzle): Run 13's, after The Cipher, takes the branch round the
// West Mirror's far side to Ring Lock V (a straight leg would cross the
// held loop twice right beside it); Run 14's, after Instructions, on the
// open sand south of the Pulley's backstop, takes it round to Loops (a
// straight Ring 4 chord would pass 4 m outside the Gate area and cross the
// loop twice there).
export const RELAYS = [{ id: 'Q relay', after: 'Q', at: () => config.cipher.relay }, { id: 'I relay', after: 'I', at: () => config.relayI }]
export const OPEN_TURN = 0 // every branch mirror's right turn (its angle0 is solved for it)
// the mirrors whose leg in aims at their face, not their middle (Run 14's: see makeBranch)
const FACE_AIMED = new Set([...RUN14.map((k) => `${k} mirror`), 'I relay'])
const MAKERS = {
  H: honeycombLayout, L: liarLayout, W: wordsLayout, R: lockLayout, A: abacusLayout, M: railsLayout,
  X: multiplierLayout, D: darkRingLayout, T: takeAwayLayout, O: overflowLayout, V: vaultLayout, K: (c, f) => lockLayout(c, f, config.ringLockO.lanterns),
  G: doorsLayout, P: poppyLayout, S: truthLayout, N: oneCrystalLayout, C: halfAdderLayout, F: fullAdderLayout,
  Q: cipherLayout, U: lockVLayout, B: clockLayout, J: jarsLayout, Y: addressesLayout, // (it also takes Light Jars' layout: its glass rods run from there)
  I: instructionsLayout, Lp: loopsLayout, Ch: choicesLayout, Bp: brokenLayout, E: lockELayout,
  Z: (c, f) => gateReceiverLayout(f),
}

// Where the prism stands: in the aimed loop's last leg (C → the
// Switchboard), branch.prismAlong meters back from where it meets the
// Switchboard. { x, z, loopY (the loop's height there) }.
export function prismPoint(spine = makeSpine(), along = config.branch.prismAlong) {
  applySettings(spine, AIMED)
  const tr = traceBeam(spine.world, spine.laser, createTrace(config.beam.maxBounces))
  const s = tr.segs[tr.n - 1]
  const len = Math.hypot(s.bx - s.ax, s.bz - s.az)
  const k = along / len
  return { x: s.bx + (s.ax - s.bx) * k, z: s.bz + (s.az - s.bz) * k, loopY: tr.y }
}

// Every stop's layout, in order (each faces the stop before it), and the
// prism's. Worked out once (the sectors never move).
let cached = null
// (Run 16: `along`, for the tests: the layouts with the prism that far along the loop's last leg, never cached)
export function branchLayouts(sectors = makeSectors(), along = null) {
  if (cached && along == null) return cached
  const at = (id) => sectors.find((s) => s.id === id).center
  const point = prismPoint(undefined, along ?? config.branch.prismAlong)
  // (Run 16) the prism moved farther from the Switchboard (branch.prismAlong), but Honeycomb still
  // faces where it stood (branch.prismFaceAlong), so the branch past Honeycomb's mirror is unchanged
  const stops = {}
  const relays = {}
  let from = prismPoint(undefined, config.branch.prismFaceAlong)
  for (const k of STOPS) {
    stops[k] = k === 'Y' ? addressesLayout(at(BRANCH_IDS[k]), from, stops.J) : MAKERS[k](at(BRANCH_IDS[k]), from)
    from = stops[k].mirror
    for (const r of RELAYS) {
      if (r.after !== k) continue
      relays[r.id] = r.id === 'Q relay' ? relayLayout(from) : relayAt(r.at(), from)
      from = relays[r.id].mirror
    }
  }
  const out = { point, prism: prismLayout(point, stops.H.mirror), stops, relays }
  if (along != null) return out
  cached = out
  return cached
}

const norm = (x, z) => {
  const l = Math.hypot(x, z) || 1
  return { x: x / l, z: z / l }
}

// Builds the branch's world, its laser, its mirrors and receivers (fresh
// objects: make once, then open and close stops in place: setOpen).
export function makeBranch(lays = branchLayouts(), spine = makeSpine()) {
  const K = config.beam.cube
  const BY = config.branch.height
  const cubes = {}
  for (const k of MIRRORS) {
    const m = lays.stops[k].mirror
    cubes[k] = makeCube({ id: `${k} mirror`, sector: BRANCH_IDS[k], x: m.x, z: m.z, y: m.y, size: K.size, depth: config.branch.mirrorDepth, mirror: K.mirror, step: K.step, base: BY - K.size / 2, turnSteps: K.turnSteps })
  }
  for (const r of RELAYS) {
    const m = lays.relays[r.id].mirror
    cubes[r.id] = makeCube({ id: r.id, sector: BRANCH_IDS[r.after], x: m.x, z: m.z, y: m.y, size: K.size, depth: config.branch.mirrorDepth, mirror: K.mirror, step: K.step, base: BY - K.size / 2, turnSteps: K.turnSteps })
    cubes[r.id].turn = OPEN_TURN
  }
  // every mirror the branch meets, in order (the stops' and the relays after them)
  const chain = []
  for (const k of MIRRORS) {
    chain.push(cubes[k])
    for (const r of RELAYS) if (r.after === k) chain.push(cubes[r.id])
  }
  // the Liar's shutters and the Vault's door (targets while they stand), and Doors' receiver
  const lz = lays.stops.L
  const gp = lz.toWorld(0, lz.grid.z - 0.1) // (its front is the stones' faces)
  const shutters = makeShape({ id: 'L shutters', kind: 'box', x: gp.x, z: gp.z, hx: lz.grid.hx, hz: 0.1, angle: lz.turn, y0: lz.grid.bottom, y1: lz.grid.top })
  const vs = lays.stops.V
  const Vd = config.vault.door
  const dp = vs.toWorld(0, Vd.z + Vd.depth / 2 - 0.06)
  const door = makeShape({ id: 'V door', kind: 'box', x: dp.x, z: dp.z, hx: Vd.radius * 0.75, hz: 0.06, angle: vs.turn, y0: Vd.y - Vd.radius, y1: Vd.y + Vd.radius })
  // Run 12: Doors' glass doors (across the doorway, between the sill and their top) and Truth Stones' round stone door
  const gs = lays.stops.G
  const Dd = config.doors
  const gp2 = gs.toWorld(0, Dd.frameZ + Dd.depth / 2)
  const doors = makeShape({ id: 'G doors', kind: 'box', x: gp2.x, z: gp2.z, hx: Dd.width / 2, hz: Dd.depth / 2, angle: gs.turn, y0: Dd.sill, y1: Dd.height })
  const ss = lays.stops.S
  const Td = config.truth.door
  const sp = ss.toWorld(0, Td.z + Td.depth / 2 - 0.06)
  const stone = makeShape({ id: 'S door', kind: 'box', x: sp.x, z: sp.z, hx: Td.radius * 0.75, hz: 0.06, angle: ss.turn, y0: Td.y - Td.radius, y1: Td.y + Td.radius })
  // Run 13: The Clock's great shutter wheel (closed, its glass eye catches the branch; open, its hub lets it through)
  const bs = lays.stops.B
  const Cw = config.clock.wheel
  const wp = bs.toWorld(0, Cw.z + Cw.depth / 2)
  const wheel = makeShape({ id: 'B wheel', kind: 'box', x: wp.x, z: wp.z, hx: Cw.radius * 0.75, hz: Cw.depth / 2, angle: bs.turn, y0: BY - Cw.lift - Cw.radius, y1: BY - Cw.lift + Cw.radius })
  // Run 14: Choices' great iron shutter (closed, its glass eye catches the branch; lifted, the branch passes under it)
  const cs = lays.stops.Ch
  const Cs = config.choices.shutter
  const sp2 = cs.toWorld(0, Cs.z + Cs.depth / 2)
  const shutter = makeShape({ id: 'Ch shutter', kind: 'box', x: sp2.x, z: sp2.z, hx: (Cs.width / 2) * 0.75, hz: Cs.depth / 2, angle: cs.turn, y0: BY - Cs.height / 2, y1: BY + Cs.height / 2 })
  // the last receiver (Run 14: the Gate's ring, the side of it facing Ring Lock E)
  const xs = lays.stops[LAST]
  const rh = xs.hit ?? { hx: 0.24, hz: 0.12 }
  const receiver = makeShape({ id: `${LAST} receiver`, kind: 'box', x: xs.mirror.x, z: xs.mirror.z, hx: rh.hx, hz: rh.hz, angle: xs.turn, y0: BY - 0.45, y1: BY + 0.45 })
  // the laser: out of the prism toward Honeycomb's crystal, at the branch's height
  const p = lays.point
  const d0 = norm(cubes.H.x - p.x, cubes.H.z - p.z)
  const laser = { x: p.x, z: p.z, y: BY, dx: d0.x, dz: d0.z }
  // each mirror's turn 0 so that OPEN_TURN aims it at the next stop (a
  // fixed-point solve: the beam reflects where it meets the mirror's face,
  // half a cube in front of its middle; see beam/spine.js). Each leg aims
  // at the next mirror's middle; Run 14's legs aim at its face instead
  // (FACE_AIMED: their mirrors turn the branch only about 20°, so it
  // strikes them at a grazing 10°, and a ray through the middle would meet
  // the plate's edge first). Their faces depend on their own turns, so the
  // whole chain is solved three times over.
  const aims = chain.map((c) => ({ x: c.x, z: c.z }))
  const solve = () => {
    let din = d0
    let ox = p.x
    let oz = p.z
    chain.forEach((c, i) => {
      const next = i + 1 < chain.length ? aims[i + 1] : { x: receiver.x, z: receiver.z }
      let n = norm(next.x - c.x - din.x, next.z - c.z - din.z)
      let px = c.x
      let pz = c.z
      for (let it = 0; it < 8; it++) {
        const qx = c.x + n.x * (c.depth / 2)
        const qz = c.z + n.z * (c.depth / 2)
        const t = ((qx - ox) * n.x + (qz - oz) * n.z) / (din.x * n.x + din.z * n.z)
        px = ox + din.x * t
        pz = oz + din.z * t
        const dout = norm(next.x - px, next.z - pz)
        n = norm(dout.x - din.x, dout.z - din.z)
      }
      c.angle0 = Math.atan2(n.x, n.z) - (OPEN_TURN * TAU) / K.turnSteps
      if (FACE_AIMED.has(c.id)) aims[i] = { x: c.x + n.x * (c.depth / 2), z: c.z + n.z * (c.depth / 2) }
      din = norm(next.x - px, next.z - pz)
      ox = px
      oz = pz
    })
  }
  for (let pass = 0; pass < 3; pass++) solve()
  // what stands in its way: Act 1's machines and the Switchboard, and the
  // new machines' tall bodies (all of them under the branch: it passes over)
  const blockers = [...spine.world.blockers, spine.board]
  const A = config.abacus
  const box = (id, lay, lx, lz, hx, hz, y1) => {
    const w = lay.toWorld(lx, lz)
    return makeShape({ id, kind: 'box', x: w.x, z: w.z, hx, hz, angle: lay.turn, y0: 0, y1 })
  }
  const S = lays.stops
  blockers.push(box('H comb', S.H, 0, config.honeycomb.wallZ - 0.12, S.H.wall.hw + 0.2, 0.3, S.H.wall.top + 0.08))
  blockers.push(box('L mast', S.L, 0, config.liar.mirrorZ, 0.08, 0.08, BY - K.size / 2))
  blockers.push(box('W desk', S.W, 0, config.firstWords.desk.z, config.firstWords.desk.width / 2, config.firstWords.desk.depth / 2, config.firstWords.tapeY[0] + 0.25))
  blockers.push(box('R ring', S.R, 0, 0, config.ringLock.radius + 0.1, 0.12, config.ringLock.y + config.ringLock.radius + 0.1))
  blockers.push(box('A frame', S.A, 0, 0, A.width / 2 + 0.15, 0.12, A.rowY[0] + A.rod / 2 + 0.2))
  blockers.push(box('M gantry', S.M, 0, 0, 1.25, 0.15, BY - K.size / 2 - 0.05))
  // Run 11's: The Multiplier's frame, the Dark Ring, Take Away's frame, Overflow's odometer, the Vault's base and lecterns, Ring Lock O
  blockers.push(box('X frame', S.X, 0, 0, S.X.hw + 0.15, 0.15, S.X.top + 0.05))
  blockers.push(box('D ring', S.D, 0, S.D.ringZ, config.darkRing.radius + 0.05, 0.12, config.darkRing.y + config.darkRing.radius + 0.05))
  blockers.push(box('T frame', S.T, 0, 0, config.takeAway.width / 2 + 0.15, 0.12, S.T.top + 0.05))
  blockers.push(box('O odometer', S.O, 0, 0, S.O.hw + 0.1, 0.2, S.O.top + 0.05))
  blockers.push(box('V base', S.V, 0, 0, config.vault.frame + 0.1, 0.3, Vd.y - Vd.radius))
  for (const [x, z] of config.vault.lecterns) blockers.push(box('V lectern', S.V, x, z, 0.42, 0.22, config.vault.plaqueY + 0.25))
  blockers.push(box('K ring', S.K, 0, 0, config.ringLock.radius + 0.1, 0.12, config.ringLock.y + config.ringLock.radius + 0.1))
  // Run 12's (Act 4): Doors' frame posts and Truth Stones' pillars reach over the branch's height (it passes
  // between them: tested); the rest stand under it: the consoles, benches, beds, boards and stations
  for (const st of ['G', 'S']) for (const q of S[st].posts) blockers.push(makeShape({ id: `${st} post`, kind: 'box', x: q.x, z: q.z, hx: q.hx, hz: q.hz, angle: S[st].turn, y0: 0, y1: q.y1 }))
  const Dc = config.doors.console
  blockers.push(box('G console', S.G, Dc.x, Dc.z, Dc.width / 2, Dc.depth / 2, S.G.top))
  for (const [x, z] of config.doors.demos) blockers.push(box('G demo', S.G, x, z, 0.26, 0.22, config.doors.demoY + 0.45))
  const Pb = config.poppy
  blockers.push(box('P bed', S.P, 0, Pb.bed.z, S.P.bed.hx, S.P.bed.hz, Pb.bed.y + Pb.stem + Pb.bloom + 0.05))
  const Tb = config.truth.bench
  blockers.push(box('S bench', S.S, 0, Tb.z, Tb.width / 2, Tb.depth / 2, Tb.height + 0.35))
  const Ob = config.oneCrystal.board
  for (const [x, z] of config.oneCrystal.boards) blockers.push(box('N board', S.N, x, z, Ob.width / 2, 0.2, Ob.y + Ob.height / 2 + 0.3))
  const Hb = config.halfAdder.board
  blockers.push(box('C board', S.C, 0, 0, Hb.width / 2 + 0.1, 0.15, Hb.y + Hb.height / 2 + 0.25))
  blockers.push(box('F stations', S.F, 0, 0, S.F.hw, 0.3, config.fullAdder.stoneY + 0.25))
  // Run 13's: The Cipher's tablet and engine, Ring Lock V, The Clock's frame posts (over the branch's
  // height: it passes between them, tested) and its pieces, Light Jars' bench and rail, Addresses' wall and console
  const Ct = config.cipher.tablet
  blockers.push(box('Q tablet', S.Q, 0, Ct.z, Ct.width / 2, Ct.depth / 2, Ct.y + Ct.height / 2))
  blockers.push(box('Q engine', S.Q, config.cipher.console.x, config.cipher.console.z, config.cipher.console.width / 2, config.cipher.console.depth / 2, config.cipher.console.height + 0.2))
  blockers.push(box('U ring', S.U, 0, 0, config.ringLock.radius + 0.1, 0.12, config.ringLock.y + config.ringLock.radius + 0.1))
  for (const q of S.B.posts) blockers.push(makeShape({ id: 'B post', kind: 'box', x: q.x, z: q.z, hx: q.hx, hz: q.hz, angle: S.B.turn, y0: 0, y1: q.y1 }))
  const Ck = config.clock.console
  blockers.push(box('B console', S.B, Ck.x, Ck.z, Ck.width / 2, Ck.depth / 2, Ck.height + 0.3))
  blockers.push(box('B lamp', S.B, config.clock.beatLamp.x, config.clock.beatLamp.z, 0.2, 0.2, config.clock.beatLamp.y + 0.35))
  const Jb = config.lightJars
  blockers.push(box('J bench', S.J, 0, Jb.bench.z, S.J.hw, Jb.bench.depth / 2, Jb.railY + 0.15))
  const Aw = config.addresses.wall
  blockers.push(box('Y wall', S.Y, 0, Aw.z, Aw.width / 2 + 0.1, Aw.depth / 2, Aw.top))
  blockers.push(box('Y console', S.Y, 0, config.addresses.console.z, config.addresses.console.width / 2, config.addresses.console.depth / 2, config.addresses.console.height + 0.5))
  // Run 14's: the four program machines' rolls and boards (and Choices' frame posts, over the branch's
  // height: it passes between them, tested), Ring Lock E
  for (const k of ['I', 'Lp', 'Ch', 'Bp']) {
    const lay = S[k]
    const R = lay.roll
    blockers.push(box(`${k} roll`, lay, R.cx, R.z - 0.08, R.hw, 0.14, R.top + R.pitch * 0.6 + 0.12))
    blockers.push(box(`${k} board`, lay, lay.board.x, lay.board.z - 0.1, 0.36, 0.26, lay.board.y + 0.45))
    if (lay.target) blockers.push(box(`${k} target`, lay, lay.target.x, lay.target.z, 0.3, 0.2, lay.target.y + 0.3))
    if (lay.demo) blockers.push(box(`${k} demo`, lay, lay.demo.x, lay.demo.z, 0.36, 0.26, lay.demo.y + 0.3))
  }
  for (const q of S.Ch.posts) blockers.push(makeShape({ id: 'Ch post', kind: 'box', x: q.x, z: q.z, hx: q.hx, hz: q.hz, angle: S.Ch.turn, y0: 0, y1: q.y1 }))
  blockers.push(box('E ring', S.E, 0, 0, config.ringLock.radius + 0.1, 0.12, config.ringLock.y + config.ringLock.radius + 0.1))
  const world = {
    edge: spine.world.edge,
    passes: spine.world.passes,
    blockers,
    targets: [shutters, door, doors, stone, wheel, shutter, receiver],
    cubes: chain,
  }
  const branch = { world, laser, cubes, chain, shutters, door, doors, stone, wheel, shutter, receiver, lays, receivers: null }
  // each stop's receiver (what the branch ends in while that stop is closed)
  const gate = { L: shutters, V: door, G: doors, S: stone, B: wheel, Ch: shutter }
  branch.receivers = STOPS.map((k) => gate[k] ?? (k === LAST ? receiver : cubes[k]))
  for (const k of MIRRORS) setOpen(branch, STOPS.indexOf(k), false)
  return branch
}

const BY_ = () => config.branch.height
// Opens or closes stop i (its mirror turns; the Liar's shutters slide; the
// Vault's door and Doors' doors swing; Truth Stones' door rolls aside;
// The Clock's shutter wheel lifts; Choices' iron shutter lifts).
export function setOpen(branch, i, open) {
  const k = STOPS[i]
  if (k === 'L') {
    const g = branch.lays.stops.L.grid
    branch.shutters.y1 = open ? g.top - config.liar.slide : g.top
    branch.cubes.L.turn = OPEN_TURN
  } else if (k === 'V') {
    const d = config.vault.door
    branch.door.y1 = open ? 0 : d.y + d.radius // (swung open: out of the way)
    branch.cubes.V.turn = OPEN_TURN
  } else if (k === 'G') {
    branch.doors.y1 = open ? 0 : config.doors.height // (swung open: out of the way)
    branch.cubes.G.turn = OPEN_TURN
  } else if (k === 'S') {
    const d = config.truth.door
    branch.stone.y1 = open ? 0 : d.y + d.radius // (rolled aside: out of the way)
    branch.cubes.S.turn = OPEN_TURN
  } else if (k === 'B') {
    branch.wheel.y1 = open ? 0 : BY_() - config.clock.wheel.lift + config.clock.wheel.radius // (lifted: its open hub lets the branch through)
    branch.cubes.B.turn = OPEN_TURN
  } else if (k === 'Ch') {
    branch.shutter.y1 = open ? 0 : BY_() + config.choices.shutter.height / 2 // (lifted: out of the way)
    branch.cubes.Ch.turn = OPEN_TURN
  } else if (k !== LAST) branch.cubes[k].turn = open ? OPEN_TURN : (OPEN_TURN + config.branch.closedTurn) % config.beam.cube.turnSteps
}

// Which stop's receiver the branch ends in (its index in STOPS), or −1.
export function endStop(branch, trace) {
  const r = branch.receivers
  for (let i = 0; i < r.length; i++) if (trace.end === r[i]) return i
  return -1
}

// The branch's legs with every stop open (for keeping furniture and
// crystals out of its way): { ax, az, bx, bz, y }.
export function branchLegs(branch = makeBranch()) {
  for (let i = 0; i < STOPS.length; i++) setOpen(branch, i, true)
  const tr = traceBeam(branch.world, branch.laser, createTrace(config.branch.maxLegs))
  const legs = []
  for (let i = 0; i < tr.n; i++) {
    const g = tr.segs[i]
    legs.push({ ax: g.ax, az: g.az, bx: g.bx, bz: g.bz, y: tr.y })
  }
  for (let i = 0; i < STOPS.length; i++) setOpen(branch, i, false)
  return legs
}

// The turn (three.js rotation.y) of the machine standing in sector `id`, if
// it is on the branch (its hologram faces the same way), else null.
export function turnOfSector(id) {
  const k = STOPS.find((s) => BRANCH_IDS[s] === id)
  return k && k !== LAST ? branchLayouts().stops[k].turn : null
}
// Where the machine standing in sector `id` has its middle, if it is on
// the branch (its hologram rises there, and you walk into it there: Take
// Away stands off its sector's middle), else null.
export function middleOfSector(id) {
  const k = STOPS.find((s) => BRANCH_IDS[s] === id)
  return k && k !== LAST ? branchLayouts().stops[k].center : null
}
