// Things That Go — scene module. Big curve-based machines with real parts
// (wheel hubs, ladder rungs, window rows) standing on roads and grounds.

import {
  W, H, makeCtx, add, sky, hills, ground, ri, rf, pick, chance,
  C, E, R, P, POLY, LN, OPEN, TRI, DOT, BLOB, CURVE, pmap, blobD, curveD,
  halfDiscRow, triRow, starEl, moonEl, sunEl, cloudEl, spiralD, grassTuft, rockEl, fenceRun, flowerEl, wavyLine,
} from '../lib.mjs'

const M = Math.round

// ---------------- shared parts ----------------

/** tire + hub + spokes; r = tire radius */
function wheel(x, y, r, d) {
  let e = C(x, y, r) + C(x, y, r * 0.52)
  if (d >= 2) {
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6
      e += LN(x + Math.cos(a) * r * 0.52, y + Math.sin(a) * r * 0.52, x + Math.cos(a) * r * 0.94, y + Math.sin(a) * r * 0.94)
    }
  }
  if (d === 3) e += C(x, y, r * 0.18)
  return e
}

/** closed road band with dashed centerline */
function road(ctx, rng, ry, rh = 240) {
  add(ctx, P(`M 0 ${M(ry)} L ${W} ${M(ry)} L ${W} ${M(ry + rh)} L 0 ${M(ry + rh)} Z`), [0, ry, W, rh])
  for (let i = 0; i < 7; i++) add(ctx, R(90 + i * 300, ry + rh / 2 - 9, 150, 18, 9), null)
  add(ctx, P(`M 0 ${M(ry + rh)} L ${W} ${M(ry + rh)} L ${W} ${H} L 0 ${H} Z`), [0, ry + rh, W, H - ry - rh])
}

/** distant building row across the horizon */
function skyline(ctx, rng, hy, n = 4) {
  const xs = [220, 700, 1200, 1700].slice(0, n)
  for (const bx of xs) {
    const bw = ri(rng, 240, 330)
    const bh = ri(rng, 260, 430)
    add(ctx, R(bx - bw / 2, hy - bh, bw, bh), [bx - bw / 2, hy - bh, bw, bh])
    const rows = Math.min(3, Math.floor(bh / 130))
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < 2; c++) add(ctx, R(bx - bw * 0.32 + c * bw * 0.38, hy - bh + 50 + r * 120, bw * 0.26, 70, 8), null)
  }
}

function fireTruck(x, by, s, d, flip = 1) {
  const u = (ux, uy) => [x + ux * s * flip, by + uy * s]
  const [bx0] = u(-1.12, 0)
  let e = ''
  // body + cab
  e += R(Math.min(bx0, u(0.42, 0)[0]), by - 0.82 * s, 1.54 * s, 0.6 * s, 12)
  e += P(
    `M ${M(u(0.42, -0.82)[0])} ${M(by - 0.82 * s)} L ${M(u(0.95, -0.82)[0])} ${M(by - 0.82 * s)} ` +
      `Q ${M(u(1.18, -0.8)[0])} ${M(by - 0.78 * s)} ${M(u(1.22, -0.52)[0])} ${M(by - 0.52 * s)} ` +
      `L ${M(u(1.22, -0.22)[0])} ${M(by - 0.22 * s)} L ${M(u(0.42, -0.22)[0])} ${M(by - 0.22 * s)} Z`,
  )
  // windshield + side window
  e += P(
    `M ${M(u(0.88, -0.74)[0])} ${M(by - 0.74 * s)} Q ${M(u(1.06, -0.72)[0])} ${M(by - 0.7 * s)} ${M(u(1.1, -0.5)[0])} ${M(by - 0.5 * s)} L ${M(u(0.88, -0.5)[0])} ${M(by - 0.5 * s)} Z`,
  )
  e += R(Math.min(u(0.5, 0)[0], u(0.78, 0)[0]), by - 0.74 * s, 0.28 * s, 0.24 * s, 8)
  // ladder on the roof: rails + rungs
  const ry = by - 0.95 * s
  e += OPEN(`M ${M(u(-1.05, 0)[0])} ${M(ry)} L ${M(u(0.32, 0)[0])} ${M(ry)}`)
  e += OPEN(`M ${M(u(-1.05, 0)[0])} ${M(ry - 0.13 * s)} L ${M(u(0.32, 0)[0])} ${M(ry - 0.13 * s)}`)
  const rungs = d === 1 ? 5 : d === 2 ? 7 : 9
  for (let i = 0; i <= rungs; i++) {
    const rx = u(-1.05 + (1.37 * i) / rungs, 0)[0]
    e += LN(rx, ry, rx, ry - 0.13 * s)
  }
  // light bar + bumper + panels
  e += R(Math.min(u(0.55, 0)[0], u(0.85, 0)[0]), by - 0.95 * s, 0.3 * s, 0.11 * s, 8)
  e += R(Math.min(u(1.18, 0)[0], u(1.3, 0)[0]), by - 0.3 * s, 0.12 * s, 0.14 * s, 6)
  if (d >= 2) {
    e += R(Math.min(u(-1.0, 0)[0], u(-0.62, 0)[0]), by - 0.72 * s, 0.38 * s, 0.4 * s, 8)
    e += R(Math.min(u(-0.52, 0)[0], u(-0.14, 0)[0]), by - 0.72 * s, 0.38 * s, 0.4 * s, 8)
  }
  if (d === 3) {
    e += C(u(-0.81, 0)[0], by - 0.52 * s, 0.1 * s) + C(u(-0.81, 0)[0], by - 0.52 * s, 0.05 * s) // hose reel
    e += LN(u(-0.33, 0)[0], by - 0.66 * s, u(-0.33, 0)[0], by - 0.38 * s)
  }
  e += wheel(u(-0.72, 0)[0], by - 0.2 * s, 0.24 * s, d) + wheel(u(0.68, 0)[0], by - 0.2 * s, 0.24 * s, d)
  return e
}

function hydrant(x, by, s) {
  return (
    R(x - 0.3 * s, by - 0.08 * s, 0.6 * s, 0.08 * s, 6) +
    R(x - 0.2 * s, by - 0.56 * s, 0.4 * s, 0.48 * s, 14) +
    P(`M ${M(x - 0.22 * s)} ${M(by - 0.56 * s)} a ${M(0.22 * s)} ${M(0.2 * s)} 0 0 1 ${M(0.44 * s)} 0 Z`) +
    C(x - 0.26 * s, by - 0.34 * s, 0.07 * s) +
    C(x + 0.26 * s, by - 0.34 * s, 0.07 * s) +
    C(x, by - 0.62 * s, 0.05 * s)
  )
}

/** tabby cat; sits anywhere */
function cat(x, y, s, d, flip = 1) {
  let e = BLOB(pmap([[-0.45, 0], [-0.48, -0.42], [-0.12, -0.6], [0.28, -0.46], [0.36, 0]], x, y, s, flip))
  e += C(x + 0.28 * s * flip, y - 0.62 * s, 0.22 * s)
  e += TRI(x + 0.12 * s * flip, y - 0.76 * s, x + 0.24 * s * flip, y - 0.92 * s, x + 0.3 * s * flip, y - 0.76 * s)
  e += TRI(x + 0.34 * s * flip, y - 0.76 * s, x + 0.42 * s * flip, y - 0.9 * s, x + 0.46 * s * flip, y - 0.74 * s)
  e += DOT(x + 0.2 * s * flip, y - 0.64 * s, 0.025 * s) + DOT(x + 0.36 * s * flip, y - 0.64 * s, 0.025 * s)
  e += CURVE([[x - 0.42 * s * flip, y - 0.1 * s], [x - 0.62 * s * flip, y - 0.3 * s], [x - 0.55 * s * flip, y - 0.52 * s]])
  if (d >= 2) e += CURVE([[x - 0.05 * s * flip, y - 0.56 * s], [x + 0.05 * s * flip, y - 0.46 * s]]) + CURVE([[x - 0.18 * s * flip, y - 0.5 * s], [x - 0.08 * s * flip, y - 0.4 * s]])
  return e
}

/** simple two-story townhouse with an open upper window */
function townhouse(x, by, s, d) {
  const w = 1.15 * s
  const h = 1.5 * s
  let e = R(x - w / 2, by - h, w, h)
  e += POLY([[x - w * 0.6, by - h], [x + w * 0.6, by - h], [x + w * 0.38, by - h - 0.42 * s], [x - w * 0.38, by - h - 0.42 * s]])
  if (d >= 2) e += halfDiscRow(x - w * 0.52, by - h - 0.05 * s, w * 1.04, 6, -1)
  e += R(x - 0.16 * s, by - 0.5 * s, 0.32 * s, 0.5 * s, 10) + DOT(x + 0.08 * s, by - 0.25 * s, 0.025 * s)
  // upper window (the kitten window)
  e += R(x - 0.2 * s, by - h + 0.18 * s, 0.4 * s, 0.36 * s, 8)
  if (d >= 2) e += R(x - w * 0.42, by - 0.78 * s, 0.3 * s, 0.3 * s, 6) + LN(x - w * 0.42 + 0.15 * s, by - 0.78 * s, x - w * 0.42 + 0.15 * s, by - 0.48 * s)
  if (d === 3) for (let i = 1; i < 3; i++) e += LN(x - w / 2, by - (h * i) / 3, x - w * 0.3, by - (h * i) / 3)
  return e
}

function digger(x, by, s, d, flip = 1) {
  const u = (ux, uy) => [x + ux * s * flip, by + uy * s]
  let e = ''
  // boom + bucket first (body covers base)
  e += POLY([u(0.5, -0.62), u(1.2, -1.05), u(1.32, -0.95), u(0.62, -0.5)])
  e += POLY([u(1.2, -1.05), u(1.62, -0.6), u(1.5, -0.52), u(1.1, -0.92)])
  e += P(
    `M ${M(u(1.44, -0.62)[0])} ${M(by - 0.62 * s)} Q ${M(u(1.78, -0.6)[0])} ${M(by - 0.56 * s)} ${M(u(1.72, -0.28)[0])} ${M(by - 0.28 * s)} L ${M(u(1.44, -0.34)[0])} ${M(by - 0.34 * s)} Z`,
  )
  if (d >= 2) e += triRow(Math.min(u(1.48, 0)[0], u(1.72, 0)[0]), by - 0.29 * s, 0.24 * s, 0.08 * s, 3, 1)
  // tracks
  e += R(Math.min(u(-0.75, 0)[0], u(0.65, 0)[0]), by - 0.34 * s, 1.4 * s, 0.34 * s, 0.17 * s)
  const nw = d === 1 ? 3 : 4
  for (let i = 0; i < nw; i++) e += C(u(-0.52 + (1.1 * i) / (nw - 1), 0)[0], by - 0.17 * s, 0.1 * s)
  // body + cab
  e += R(Math.min(u(-0.72, 0)[0], u(0.4, 0)[0]), by - 0.72 * s, 1.12 * s, 0.38 * s, 12)
  e += R(Math.min(u(-0.12, 0)[0], u(0.52, 0)[0]), by - 1.18 * s, 0.64 * s, 0.5 * s, 12)
  e += R(Math.min(u(0.0, 0)[0], u(0.42, 0)[0]), by - 1.08 * s, 0.42 * s, 0.3 * s, 8)
  if (d === 3) e += R(Math.min(u(-0.66, 0)[0], u(-0.3, 0)[0]), by - 0.66 * s, 0.36 * s, 0.26 * s, 8) + OPEN(spiralD(u(-0.5, 0)[0], by - 1.3 * s, 8, 30, 1.4)) + R(Math.min(u(-0.56, 0)[0], u(-0.44, 0)[0]), by - 1.2 * s, 0.12 * s, 0.48 * s, 6)
  return e
}

function dumpTruck(rng, x, by, s, d, flip = 1) {
  const u = (ux, uy) => [x + ux * s * flip, by + uy * s]
  let e = ''
  // tipping bed with load
  e += rockEl(rng, u(-0.5, 0)[0], by - 0.85 * s, 0.3 * s) + rockEl(rng, u(-0.15, 0)[0], by - 0.9 * s, 0.26 * s) + rockEl(rng, u(-0.75, 0)[0], by - 0.82 * s, 0.22 * s)
  e += POLY([u(-1.15, -0.85), u(0.25, -0.85), u(0.18, -0.35), u(-1.0, -0.35)])
  if (d >= 2) e += LN(u(-0.9, 0)[0], by - 0.78 * s, u(-0.84, 0)[0], by - 0.42 * s) + LN(u(-0.55, 0)[0], by - 0.78 * s, u(-0.5, 0)[0], by - 0.42 * s) + LN(u(-0.2, 0)[0], by - 0.78 * s, u(-0.17, 0)[0], by - 0.42 * s)
  // cab
  e += P(
    `M ${M(u(0.3, -0.9)[0])} ${M(by - 0.9 * s)} L ${M(u(0.62, -0.9)[0])} ${M(by - 0.9 * s)} Q ${M(u(0.85, -0.88)[0])} ${M(by - 0.84 * s)} ${M(u(0.9, -0.6)[0])} ${M(by - 0.6 * s)} L ${M(u(0.9, -0.3)[0])} ${M(by - 0.3 * s)} L ${M(u(0.3, -0.3)[0])} ${M(by - 0.3 * s)} Z`,
  )
  e += R(Math.min(u(0.38, 0)[0], u(0.62, 0)[0]), by - 0.82 * s, 0.24 * s, 0.22 * s, 8)
  e += wheel(u(-0.7, 0)[0], by - 0.22 * s, 0.24 * s, d) + wheel(u(-0.15, 0)[0], by - 0.22 * s, 0.24 * s, d) + wheel(u(0.62, 0)[0], by - 0.22 * s, 0.24 * s, d)
  return e
}

function craneTower(x, by, s, d, flip = 1) {
  let e = R(x - 0.12 * s, by - 1.9 * s, 0.24 * s, 1.9 * s)
  if (d >= 2) for (let i = 0; i < 5; i++) e += LN(x - 0.12 * s, by - 1.78 * s + i * 0.34 * s, x + 0.12 * s, by - 1.62 * s + i * 0.34 * s)
  // jib + counter-jib
  e += POLY([[x - 0.5 * s * flip, by - 1.9 * s], [x + 1.5 * s * flip, by - 1.9 * s], [x + 1.5 * s * flip, by - 1.78 * s], [x - 0.5 * s * flip, by - 1.78 * s]])
  e += R(x - 0.1 * s, by - 2.12 * s, 0.2 * s, 0.22 * s, 6)
  e += R(x - 0.58 * s * flip - 0.09 * s, by - 1.76 * s, 0.18 * s, 0.22 * s, 4) // counterweight
  // cable + hook + crate
  const hx = x + 1.1 * s * flip
  e += LN(hx, by - 1.78 * s, hx, by - 0.95 * s)
  e += OPEN(`M ${M(hx)} ${M(by - 0.95 * s)} q ${M(0.06 * s)} ${M(0.1 * s)} 0 ${M(0.16 * s)}`)
  e += R(hx - 0.22 * s, by - 0.72 * s, 0.44 * s, 0.4 * s, 6)
  if (d >= 2) e += LN(hx - 0.22 * s, by - 0.52 * s, hx + 0.22 * s, by - 0.52 * s) + LN(hx, by - 0.72 * s, hx, by - 0.32 * s)
  return e
}

function trainLoco(x, by, s, d, flip = 1) {
  const u = (ux, uy) => [x + ux * s * flip, by + uy * s]
  let e = ''
  // boiler + cab
  e += R(Math.min(u(-0.2, 0)[0], u(0.9, 0)[0]), by - 0.72 * s, 1.1 * s, 0.5 * s, 0.22 * s)
  e += R(Math.min(u(-0.75, 0)[0], u(-0.15, 0)[0]), by - 1.05 * s, 0.6 * s, 0.83 * s, 10)
  e += R(Math.min(u(-0.63, 0)[0], u(-0.27, 0)[0]), by - 0.93 * s, 0.36 * s, 0.3 * s, 8)
  // chimney + dome + smoke
  e += P(`M ${M(u(0.62, -0.72)[0])} ${M(by - 0.72 * s)} L ${M(u(0.56, -1.05)[0])} ${M(by - 1.05 * s)} L ${M(u(0.82, -1.05)[0])} ${M(by - 1.05 * s)} L ${M(u(0.76, -0.72)[0])} ${M(by - 0.72 * s)} Z`)
  e += OPEN(spiralD(u(0.69, 0)[0], by - 1.3 * s, 10, 38, 1.5))
  e += P(`M ${M(u(0.18, -0.72)[0])} ${M(by - 0.72 * s)} a ${M(0.14 * s)} ${M(0.14 * s)} 0 0 1 ${M(0.28 * s * flip)} 0 Z`)
  // cowcatcher + front light
  e += TRI(u(0.9, -0.22)[0], by - 0.22 * s, u(1.18, -0.02)[0], by - 0.02 * s, u(0.9, -0.02)[0], by - 0.02 * s)
  e += C(u(0.95, 0)[0], by - 0.6 * s, 0.07 * s)
  if (d >= 2) e += C(u(0.3, 0)[0], by - 0.47 * s, 0.11 * s) + C(u(0.3, 0)[0], by - 0.47 * s, 0.055 * s)
  e += wheel(u(-0.5, 0)[0], by - 0.16 * s, 0.17 * s, d) + wheel(u(0.1, 0)[0], by - 0.16 * s, 0.17 * s, d) + wheel(u(0.6, 0)[0], by - 0.16 * s, 0.17 * s, d)
  return e
}

function trainCar(rng, x, by, s, d, load, flip = 1) {
  let e = R(x - 0.55 * s, by - 0.62 * s, 1.1 * s, 0.4 * s, 8)
  if (load === 'coal') e += BLOB(pmap([[-0.4, -0.62], [-0.15, -0.78], [0.15, -0.74], [0.4, -0.62]], x, by, s, flip))
  if (load === 'logs') e += C(x - 0.22 * s, by - 0.72 * s, 0.11 * s) + C(x + 0.02 * s, by - 0.72 * s, 0.11 * s) + C(x + 0.26 * s, by - 0.72 * s, 0.11 * s)
  if (load === 'box') e += R(x - 0.3 * s, by - 0.95 * s, 0.6 * s, 0.33 * s, 6) + (d >= 2 ? LN(x, by - 0.95 * s, x, by - 0.62 * s) : '')
  if (d === 3) e += LN(x - 0.55 * s, by - 0.42 * s, x + 0.55 * s, by - 0.42 * s)
  e += wheel(x - 0.3 * s, by - 0.14 * s, 0.14 * s, d) + wheel(x + 0.3 * s, by - 0.14 * s, 0.14 * s, d)
  return e
}

function tugboat(x, wy, s, d, flip = 1) {
  const u = (ux, uy) => [x + ux * s * flip, wy + uy * s]
  let e = P(
    `M ${M(u(-0.9, -0.1)[0])} ${M(wy - 0.1 * s)} L ${M(u(0.9, -0.1)[0])} ${M(wy - 0.1 * s)} Q ${M(u(1.05, -0.08)[0])} ${M(wy - 0.05 * s)} ${M(u(0.75, 0.28)[0])} ${M(wy + 0.28 * s)} L ${M(u(-0.75, 0.28)[0])} ${M(wy + 0.28 * s)} Q ${M(u(-1.02, -0.05)[0])} ${M(wy - 0.05 * s)} ${M(u(-0.9, -0.1)[0])} ${M(wy - 0.1 * s)} Z`,
  )
  e += R(Math.min(u(-0.45, 0)[0], u(0.25, 0)[0]), wy - 0.62 * s, 0.7 * s, 0.52 * s, 10)
  e += R(Math.min(u(-0.28, 0)[0], u(0.08, 0)[0]), wy - 0.52 * s, 0.26 * s, 0.2 * s, 8)
  e += R(Math.min(u(0.34, 0)[0], u(0.5, 0)[0]), wy - 0.88 * s, 0.16 * s, 0.26 * s, 6)
  e += OPEN(spiralD(u(0.42, 0)[0], wy - 1.05 * s, 7, 26, 1.4))
  // bumpers
  if (d >= 2) e += C(u(-0.85, 0)[0], wy + 0.05 * s, 0.07 * s) + C(u(-0.55, 0)[0], wy + 0.1 * s, 0.07 * s) + C(u(0.6, 0)[0], wy + 0.08 * s, 0.07 * s)
  if (d === 3) e += C(u(0.7, 0)[0], wy - 0.35 * s, 0.06 * s) + LN(u(-0.45, 0)[0], wy - 0.35 * s, u(-0.7, 0)[0], wy - 0.35 * s)
  return e
}

function cargoShip(x, wy, s, d, flip = 1) {
  const u = (ux, uy) => [x + ux * s * flip, wy + uy * s]
  let e = P(
    `M ${M(u(-1.3, -0.12)[0])} ${M(wy - 0.12 * s)} L ${M(u(1.3, -0.12)[0])} ${M(wy - 0.12 * s)} L ${M(u(1.05, 0.3)[0])} ${M(wy + 0.3 * s)} L ${M(u(-1.05, 0.3)[0])} ${M(wy + 0.3 * s)} Z`,
  )
  const n = d === 1 ? 2 : d === 2 ? 3 : 4
  for (let i = 0; i < n; i++) e += R(u(-1.0 + i * 0.52, 0)[0] - 0.24 * s, wy - 0.45 * s, 0.48 * s, 0.33 * s, 4)
  if (d >= 2) for (let i = 0; i < n - 1; i++) e += R(u(-0.74 + i * 0.52, 0)[0] - 0.24 * s, wy - 0.76 * s, 0.48 * s, 0.29 * s, 4)
  e += R(Math.min(u(0.82, 0)[0], u(1.18, 0)[0]), wy - 0.72 * s, 0.36 * s, 0.6 * s, 6)
  if (d >= 2) e += R(Math.min(u(0.88, 0)[0], u(1.12, 0)[0]), wy - 0.64 * s, 0.24 * s, 0.14 * s, 4)
  return e
}

function gull(x, y, s) {
  return OPEN(`M ${M(x - s)} ${M(y)} Q ${M(x - s * 0.5)} ${M(y - s * 0.8)} ${M(x)} ${M(y)}`) + OPEN(`M ${M(x)} ${M(y)} Q ${M(x + s * 0.5)} ${M(y - s * 0.8)} ${M(x + s)} ${M(y)}`)
}

function plane(x, y, s, d, flip = 1, tilt = -12) {
  const body =
    BLOB(pmap([[-1.1, -0.04], [-0.6, -0.16], [0.3, -0.18], [0.95, -0.1], [1.12, 0.02], [0.9, 0.12], [0.2, 0.16], [-0.7, 0.12]], 0, 0, s)) +
    // tail fin + stabilizer
    POLY([[-1.08 * s, -0.05 * s], [-0.82 * s, -0.08 * s], [-0.68 * s, -0.56 * s], [-0.95 * s, -0.52 * s]]) +
    POLY([[-1.05 * s, 0.0], [-0.65 * s, 0.02 * s], [-0.52 * s, 0.22 * s], [-0.95 * s, 0.18 * s]]) +
    // wing
    POLY([[0.05 * s, -0.02 * s], [0.42 * s, 0.0], [0.05 * s, 0.56 * s], [-0.3 * s, 0.5 * s]]) +
    E(-0.1 * s, 0.34 * s, 0.14 * s, 0.08 * s) +
    // cockpit + window row
    P(`M ${M(0.78 * s)} ${M(-0.14 * s)} Q ${M(0.95 * s)} ${M(-0.12 * s)} ${M(1.0 * s)} ${M(-0.02 * s)} L ${M(0.78 * s)} ${M(-0.02 * s)} Z`) +
    (() => {
      let w = ''
      const n = d === 1 ? 3 : d === 2 ? 5 : 7
      for (let i = 0; i < n; i++) w += C((-0.52 + i * 0.18) * s, -0.06 * s, 0.045 * s)
      return w
    })()
  return el2(x, y, flip, tilt, body)
}
// group transform helper (mirror + tilt around origin)
import { el } from '../lib.mjs'
function el2(x, y, flip, deg, children) {
  return el('g', { transform: `translate(${M(x)} ${M(y)}) rotate(${deg}) scale(${flip} 1)` }, children)
}

function raceCar(x, by, s, d, flip = 1, star = true) {
  const u = (ux, uy) => [x + ux * s * flip, by + uy * s]
  let e = P(
    `M ${M(u(-1.0, -0.16)[0])} ${M(by - 0.16 * s)} Q ${M(u(-0.95, -0.42)[0])} ${M(by - 0.42 * s)} ${M(u(-0.55, -0.44)[0])} ${M(by - 0.44 * s)} ` +
      `L ${M(u(-0.2, -0.46)[0])} ${M(by - 0.46 * s)} Q ${M(u(0.3, -0.5)[0])} ${M(by - 0.5 * s)} ${M(u(0.75, -0.32)[0])} ${M(by - 0.32 * s)} ` +
      `Q ${M(u(1.05, -0.26)[0])} ${M(by - 0.24 * s)} ${M(u(1.02, -0.08)[0])} ${M(by - 0.08 * s)} L ${M(u(-1.0, -0.08)[0])} ${M(by - 0.08 * s)} Z`,
  )
  // spoiler
  e += R(Math.min(u(-1.18, 0)[0], u(-0.82, 0)[0]), by - 0.62 * s, 0.36 * s, 0.1 * s, 6) + LN(u(-0.95, 0)[0], by - 0.52 * s, u(-0.95, 0)[0], by - 0.42 * s)
  // helmet
  e += P(`M ${M(u(-0.4, -0.46)[0])} ${M(by - 0.46 * s)} a ${M(0.17 * s)} ${M(0.17 * s)} 0 0 1 ${M(0.34 * s * flip)} 0 Z`)
  e += LN(u(-0.36, 0)[0], by - 0.54 * s, u(-0.14, 0)[0], by - 0.54 * s)
  if (star) e += starEl(u(0.35, 0)[0], by - 0.28 * s, 0.11 * s)
  if (d >= 2) e += LN(u(-0.75, 0)[0], by - 0.3 * s, u(-0.5, 0)[0], by - 0.3 * s) + C(u(0.88, 0)[0], by - 0.18 * s, 0.045 * s)
  e += wheel(u(-0.62, 0)[0], by - 0.14 * s, 0.2 * s, d) + wheel(u(0.6, 0)[0], by - 0.14 * s, 0.2 * s, d)
  return e
}

function checkeredFlag(x, by, s, waveDir = 1) {
  let e = LN(x, by, x, by - 1.5 * s)
  const fy = by - 1.5 * s
  const fw = 0.9 * s
  e += P(`M ${M(x)} ${M(fy)} l ${M(fw * waveDir)} 0 l 0 ${M(0.6 * s)} l ${M(-fw * waveDir)} 0 Z`)
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 4; c++)
      if ((r + c) % 2 === 0) {
        const cx0 = waveDir === 1 ? x + c * (fw / 4) : x - (c + 1) * (fw / 4)
        e += R(cx0, fy + r * (0.6 * s) / 3, fw / 4, (0.6 * s) / 3)
      }
  return e
}

function tractorV(x, by, s, d, flip = 1) {
  const u = (ux, uy) => [x + ux * s * flip, by + uy * s]
  let e = ''
  e += R(Math.min(u(-0.55, 0)[0], u(0.75, 0)[0]), by - 0.78 * s, 1.3 * s, 0.4 * s, 12)
  e += R(Math.min(u(-0.5, 0)[0], u(0.1, 0)[0]), by - 1.3 * s, 0.6 * s, 0.55 * s, 10)
  e += R(Math.min(u(-0.4, 0)[0], u(0.0, 0)[0]), by - 1.2 * s, 0.4 * s, 0.3 * s, 8)
  e += R(Math.min(u(0.55, 0)[0], u(0.67, 0)[0]), by - 1.18 * s, 0.12 * s, 0.4 * s, 5)
  e += OPEN(spiralD(u(0.61, 0)[0], by - 1.36 * s, 7, 26, 1.3))
  if (d >= 2) e += C(u(0.35, 0)[0], by - 0.6 * s, 0.08 * s) + LN(u(-0.55, 0)[0], by - 0.58 * s, u(-0.3, 0)[0], by - 0.58 * s)
  e += wheel(u(-0.3, 0)[0], by - 0.42 * s, 0.42 * s, d) + wheel(u(0.62, 0)[0], by - 0.26 * s, 0.26 * s, d)
  return e
}

function hayWagon(x, by, s, d, flip = 1) {
  let e = BLOB(pmap([[-0.5, -0.5], [-0.25, -0.75], [0.1, -0.78], [0.42, -0.6], [0.5, -0.45]], x, by, s, flip))
  e += R(x - 0.6 * s, by - 0.5 * s, 1.2 * s, 0.26 * s, 6)
  if (d >= 2) e += LN(x - 0.35 * s, by - 0.5 * s, x - 0.35 * s, by - 0.24 * s) + LN(x, by - 0.5 * s, x, by - 0.24 * s) + LN(x + 0.35 * s, by - 0.5 * s, x + 0.35 * s, by - 0.24 * s)
  if (d === 3) e += CURVE([[x - 0.3 * s, by - 0.65 * s], [x, by - 0.6 * s], [x + 0.25 * s, by - 0.66 * s]])
  e += wheel(x - 0.32 * s, by - 0.12 * s, 0.14 * s, d) + wheel(x + 0.32 * s, by - 0.12 * s, 0.14 * s, d)
  return e
}

function monsterTruck(x, by, s, d, flip = 1) {
  const u = (ux, uy) => [x + ux * s * flip, by + uy * s]
  let e = ''
  // cab + bed perched high
  e += P(
    `M ${M(u(-0.8, -1.0)[0])} ${M(by - 1.0 * s)} L ${M(u(0.15, -1.0)[0])} ${M(by - 1.0 * s)} L ${M(u(0.3, -1.38)[0])} ${M(by - 1.38 * s)} ` +
      `L ${M(u(0.75, -1.38)[0])} ${M(by - 1.38 * s)} Q ${M(u(0.95, -1.34)[0])} ${M(by - 1.3 * s)} ${M(u(0.95, -1.0)[0])} ${M(by - 1.0 * s)} ` +
      `L ${M(u(0.95, -0.78)[0])} ${M(by - 0.78 * s)} L ${M(u(-0.8, -0.78)[0])} ${M(by - 0.78 * s)} Z`,
  )
  e += R(Math.min(u(0.36, 0)[0], u(0.68, 0)[0]), by - 1.3 * s, 0.32 * s, 0.24 * s, 6)
  if (d >= 2) e += starEl(u(-0.3, 0)[0], by - 0.89 * s, 0.1 * s) + LN(u(-0.8, 0)[0], by - 0.92 * s, u(-0.55, 0)[0], by - 0.92 * s)
  // suspension
  e += LN(u(-0.45, 0)[0], by - 0.78 * s, u(-0.45, 0)[0], by - 0.52 * s) + LN(u(0.6, 0)[0], by - 0.78 * s, u(0.6, 0)[0], by - 0.52 * s)
  e += wheel(u(-0.45, 0)[0], by - 0.38 * s, 0.38 * s, d) + wheel(u(0.6, 0)[0], by - 0.38 * s, 0.38 * s, d)
  return e
}

function carSmall(x, by, s, d, flip = 1) {
  let e = P(
    `M ${M(x - 0.8 * s * flip)} ${M(by - 0.14 * s)} Q ${M(x - 0.85 * s * flip)} ${M(by - 0.42 * s)} ${M(x - 0.45 * s * flip)} ${M(by - 0.45 * s)} ` +
      `L ${M(x - 0.3 * s * flip)} ${M(by - 0.68 * s)} Q ${M(x)} ${M(by - 0.78 * s)} ${M(x + 0.3 * s * flip)} ${M(by - 0.66 * s)} ` +
      `L ${M(x + 0.45 * s * flip)} ${M(by - 0.44 * s)} Q ${M(x + 0.85 * s * flip)} ${M(by - 0.4 * s)} ${M(x + 0.8 * s * flip)} ${M(by - 0.14 * s)} Z`,
  )
  e += P(`M ${M(x - 0.22 * s * flip)} ${M(by - 0.64 * s)} Q ${M(x)} ${M(by - 0.71 * s)} ${M(x + 0.22 * s * flip)} ${M(by - 0.62 * s)} L ${M(x + 0.18 * s * flip)} ${M(by - 0.46 * s)} L ${M(x - 0.18 * s * flip)} ${M(by - 0.46 * s)} Z`)
  if (d >= 2) e += LN(x, by - 0.7 * s, x, by - 0.46 * s) + C(x + 0.72 * s * flip, by - 0.3 * s, 0.05 * s)
  e += wheel(x - 0.45 * s * flip, by - 0.12 * s, 0.17 * s, d) + wheel(x + 0.45 * s * flip, by - 0.12 * s, 0.17 * s, d)
  return e
}

function balloonEl(rng, x, y, s, d, pattern = 'bands') {
  let e = C(x, y, s)
  // gores
  e += OPEN(`M ${M(x)} ${M(y - s)} Q ${M(x - s * 0.55)} ${M(y)} ${M(x)} ${M(y + s)}`)
  e += OPEN(`M ${M(x)} ${M(y - s)} Q ${M(x + s * 0.55)} ${M(y)} ${M(x)} ${M(y + s)}`)
  if (pattern === 'bands') {
    e += OPEN(`M ${M(x - s * 0.92)} ${M(y - s * 0.38)} Q ${M(x)} ${M(y - s * 0.52)} ${M(x + s * 0.92)} ${M(y - s * 0.38)}`)
    e += OPEN(`M ${M(x - s * 0.92)} ${M(y + s * 0.38)} Q ${M(x)} ${M(y + s * 0.52)} ${M(x + s * 0.92)} ${M(y + s * 0.38)}`)
  } else if (pattern === 'zigzag' && d >= 2) {
    e += triRow(x - s * 0.7, y + s * 0.3, s * 1.4, s * 0.22, 5, -1)
  } else if (pattern === 'stars' && d >= 2) {
    e += starEl(x, y - s * 0.4, s * 0.16) + starEl(x - s * 0.42, y + s * 0.1, s * 0.14) + starEl(x + s * 0.42, y + s * 0.1, s * 0.14)
  }
  // throat + ropes + basket
  const byk = y + s * 1.42
  e += P(`M ${M(x - s * 0.3)} ${M(y + s * 0.92)} L ${M(x + s * 0.3)} ${M(y + s * 0.92)} L ${M(x + s * 0.18)} ${M(y + s * 1.12)} L ${M(x - s * 0.18)} ${M(y + s * 1.12)} Z`)
  e += LN(x - s * 0.16, y + s * 1.12, x - s * 0.2, byk) + LN(x + s * 0.16, y + s * 1.12, x + s * 0.2, byk)
  e += R(x - s * 0.24, byk, s * 0.48, s * 0.3, 8)
  if (d === 3) e += LN(x - s * 0.24, byk + s * 0.15, x + s * 0.24, byk + s * 0.15) + LN(x - s * 0.08, byk, x - s * 0.08, byk + s * 0.3) + LN(x + s * 0.08, byk, x + s * 0.08, byk + s * 0.3)
  return e
}

function busEl(x, by, s, d, flip = 1) {
  let e = R(x - 1.3 * s, by - 0.95 * s, 2.6 * s, 0.78 * s, 0.14 * s)
  const n = d === 1 ? 3 : d === 2 ? 4 : 5
  for (let i = 0; i < n; i++) e += R(x - 1.1 * s + i * (1.6 / (n - 1)) * s, by - 0.82 * s, 0.3 * s, 0.26 * s, 8)
  e += R(x + 0.78 * s * flip - 0.18 * s, by - 0.82 * s, 0.36 * s, 0.62 * s, 8) + LN(x + 0.78 * s * flip, by - 0.82 * s, x + 0.78 * s * flip, by - 0.2 * s)
  e += C(x + 1.3 * s * flip, by - 0.72 * s, 0.1 * s) // route roundel
  if (d >= 2) e += LN(x - 1.3 * s, by - 0.48 * s, x + 0.5 * s * flip, by - 0.48 * s)
  if (d === 3) e += C(x - 1.18 * s * flip, by - 0.3 * s, 0.05 * s) + C(x + 1.18 * s * flip, by - 0.3 * s, 0.05 * s)
  e += wheel(x - 0.75 * s, by - 0.16 * s, 0.2 * s, d) + wheel(x + 0.65 * s, by - 0.16 * s, 0.2 * s, d)
  return e
}

function bicycle(x, by, s, d, flip = 1) {
  const r = 0.32 * s
  const x1 = x - 0.45 * s * flip
  const x2 = x + 0.45 * s * flip
  const wy = by - r
  let e = wheel(x1, wy, r, d) + wheel(x2, wy, r, d)
  e += OPEN(`M ${M(x1)} ${M(wy)} L ${M(x - 0.1 * s * flip)} ${M(wy)} L ${M(x - 0.28 * s * flip)} ${M(wy - 0.5 * s)} L ${M(x1)} ${M(wy)}`)
  e += OPEN(`M ${M(x - 0.1 * s * flip)} ${M(wy)} L ${M(x + 0.3 * s * flip)} ${M(wy - 0.52 * s)}`)
  e += OPEN(`M ${M(x2)} ${M(wy)} L ${M(x + 0.3 * s * flip)} ${M(wy - 0.52 * s)} L ${M(x + 0.38 * s * flip)} ${M(wy - 0.66 * s)}`)
  e += OPEN(`M ${M(x + 0.38 * s * flip)} ${M(wy - 0.66 * s)} q ${M(0.08 * s * flip)} 0 ${M(0.1 * s * flip)} ${M(0.06 * s)}`)
  e += R(x - 0.36 * s * flip - 0.1 * s, wy - 0.62 * s, 0.2 * s, 0.07 * s, 4) + LN(x - 0.28 * s * flip, wy - 0.55 * s, x - 0.28 * s * flip, wy - 0.5 * s)
  e += C(x - 0.1 * s * flip, wy, 0.06 * s)
  return e
}

function stopSign(x, by, s) {
  return LN(x, by, x, by - 1.3 * s) + R(x - 0.3 * s, by - 1.78 * s, 0.6 * s, 0.48 * s, 8) + C(x - 0.0 * s, by - 1.54 * s, 0.14 * s)
}

function garbageTruck(x, by, s, d, flip = 1) {
  const u = (ux, uy) => [x + ux * s * flip, by + uy * s]
  let e = ''
  // hopper
  e += P(
    `M ${M(u(-1.15, -0.95)[0])} ${M(by - 0.95 * s)} Q ${M(u(-0.4, -1.12)[0])} ${M(by - 1.12 * s)} ${M(u(0.25, -0.95)[0])} ${M(by - 0.95 * s)} L ${M(u(0.25, -0.3)[0])} ${M(by - 0.3 * s)} L ${M(u(-1.15, -0.3)[0])} ${M(by - 0.3 * s)} Z`,
  )
  if (d >= 2) e += LN(u(-0.95, 0)[0], by - 0.98 * s, u(-0.95, 0)[0], by - 0.3 * s) + LN(u(-0.45, 0)[0], by - 1.05 * s, u(-0.45, 0)[0], by - 0.3 * s)
  // cab
  e += P(
    `M ${M(u(0.32, -0.95)[0])} ${M(by - 0.95 * s)} L ${M(u(0.68, -0.95)[0])} ${M(by - 0.95 * s)} Q ${M(u(0.92, -0.9)[0])} ${M(by - 0.86 * s)} ${M(u(0.96, -0.6)[0])} ${M(by - 0.6 * s)} L ${M(u(0.96, -0.3)[0])} ${M(by - 0.3 * s)} L ${M(u(0.32, -0.3)[0])} ${M(by - 0.3 * s)} Z`,
  )
  e += R(Math.min(u(0.4, 0)[0], u(0.66, 0)[0]), by - 0.86 * s, 0.26 * s, 0.24 * s, 8)
  if (d === 3) e += halfDiscRow(Math.min(u(-1.1, 0)[0], u(0.2, 0)[0]), by - 1.0 * s, 1.3 * s, 4, -1)
  e += wheel(u(-0.75, 0)[0], by - 0.22 * s, 0.22 * s, d) + wheel(u(-0.2, 0)[0], by - 0.22 * s, 0.22 * s, d) + wheel(u(0.68, 0)[0], by - 0.22 * s, 0.22 * s, d)
  return e
}

function bin(x, by, s, d) {
  let e = P(`M ${M(x - 0.3 * s)} ${M(by - 0.72 * s)} L ${M(x + 0.3 * s)} ${M(by - 0.72 * s)} L ${M(x + 0.24 * s)} ${M(by)} L ${M(x - 0.24 * s)} ${M(by)} Z`)
  e += R(x - 0.34 * s, by - 0.84 * s, 0.68 * s, 0.12 * s, 6)
  if (d >= 2) e += LN(x - 0.12 * s, by - 0.66 * s, x - 0.1 * s, by - 0.1 * s) + LN(x + 0.12 * s, by - 0.66 * s, x + 0.1 * s, by - 0.1 * s)
  return e
}

// ---------------- scenes ----------------

function base(rng, d, v, opts = {}) {
  const ctx = makeCtx()
  const night = opts.night ?? [false, false, true, false, false, true, false][v % 7]
  sky(ctx, rng, {
    mode: night ? 'moon' : 'sun',
    clouds: ri(rng, 2, 3),
    stars: night ? ri(rng, 3, 6) : 0,
    maxY: opts.skyMax ?? 430,
  })
  return { ctx, night }
}

const SCENES = [
  {
    id: 'fire-rescue',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1130, 1180)
      skyline(ctx, rng, gy - 10, d === 1 ? 2 : 3)
      road(ctx, rng, gy, 230)
      const flip = v % 2 ? -1 : 1
      const hx = flip === 1 ? 1650 : 400
      add(ctx, townhouse(hx, gy + 6, 420, d), [hx - 290, gy - 820, 580, 830])
      add(ctx, cat(hx, gy - 420, 120, d, -flip), null) // kitten at the upper window sill
      const ts = ri(rng, 400, 440)
      const tx = flip === 1 ? 850 : W - 850
      add(ctx, fireTruck(tx, gy + 120, ts, d, flip), [tx - ts * 1.25, gy - ts * 1.1 + 120, ts * 2.6, ts * 1.25])
      add(ctx, hydrant(flip === 1 ? 240 : W - 240, gy + 150, 220), [140, gy - 80, 200, 240])
      if (d >= 2) add(ctx, gull(flip === 1 ? 500 : W - 500, 560, 60) + gull(flip === 1 ? 640 : W - 640, 500, 46), null)
      if (d === 3) add(ctx, stopSign(flip === 1 ? 1280 : W - 1280, gy + 90, 160), null)
      return { ...ctx, alt: `A fire truck with a long ladder comes to help a kitten in a window${night ? ' at night' : ''}` }
    },
  },
  {
    id: 'construction-site',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1150, 1200)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      const cs = ri(rng, 300, 340)
      add(ctx, craneTower(flip === 1 ? 420 : W - 420, gy + 10, cs, d, flip), [flip === 1 ? 180 : W - 900, gy - cs * 2.2, 760, cs * 2.3])
      const ds = ri(rng, 400, 440)
      const dx = flip === 1 ? 1200 : W - 1200
      add(ctx, digger(dx, gy + 16, ds, d, flip), [dx - ds * 0.85, gy - ds * 1.25, ds * 2.6, ds * 1.3])
      if (d >= 2) {
        const tx2 = flip === 1 ? 1830 : 220
        add(ctx, dumpTruck(rng, tx2, gy + 110, 260, Math.min(d, 2), -flip), [tx2 - 310, gy - 180, 620, 330])
      }
      add(ctx, rockEl(rng, flip === 1 ? 820 : W - 820, gy + 130, 150) + rockEl(rng, flip === 1 ? 1000 : W - 1000, gy + 150, 110), [700, gy + 20, 420, 180])
      if (d === 3) for (let i = 0; i < 3; i++) add(ctx, TRI(600 + i * 160, gy + 170, 680 + i * 160, gy + 170, 640 + i * 160, gy + 60), null)
      return { ...ctx, alt: `A busy construction site with a crane, a digger, and rocks to move${night ? ' in the evening' : ''}` }
    },
  },
  {
    id: 'train-bridge',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const flip = v % 2 ? -1 : 1
      const deckY = 960
      // bridge deck + arches
      add(ctx, R(0, deckY, W, 64), [0, deckY, W, 64])
      add(ctx, halfDiscRow(0, deckY + 64, W, 6, 1), [0, deckY + 64, W, 175])
      // river
      add(ctx, P(`M 0 ${M(deckY + 240)} L ${W} ${M(deckY + 240)} L ${W} ${H} L 0 ${H} Z`), [0, deckY + 240, W, H - deckY - 240])
      add(ctx, CURVE([[150, deckY + 330], [450, deckY + 360], [750, deckY + 330]]) + CURVE([[1200, deckY + 400], [1500, deckY + 430], [1800, deckY + 400]]), null)
      // train on the deck
      const ls = ri(rng, 380, 410)
      const lx = flip === 1 ? 1560 : W - 1560
      add(ctx, trainLoco(lx, deckY + 6, ls, d, flip), [lx - ls, deckY - ls * 1.4, ls * 2.3, ls * 1.5])
      const loads = ['coal', 'logs', 'box']
      const nCars = 2
      for (let i = 0; i < nCars; i++) {
        const cx2 = lx - flip * (ls * 1.95 + i * ls * 1.22)
        add(ctx, trainCar(rng, cx2, deckY + 6, ls * 0.9, d, loads[(i + v) % 3], flip), [cx2 - ls * 0.6, deckY - ls * 1.05, ls * 1.2, ls * 1.1])
      }
      if (d >= 2) add(ctx, tugboat(flip === 1 ? 500 : W - 500, deckY + 360, 190, 1, flip), [320, deckY + 170, 360, 290])
      if (d === 3) add(ctx, gull(600, 520, 56) + gull(760, 460, 44) + gull(1500, 540, 50), null)
      return { ...ctx, alt: `A steam train crosses an arched bridge over the river${night ? ' at night' : ''}` }
    },
  },
  {
    id: 'harbor',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const wy = 1060
      add(ctx, P(`M 0 ${M(wy)} L ${W} ${M(wy)} L ${W} ${H} L 0 ${H} Z`), [0, wy, W, H - wy])
      if (d >= 2) add(ctx, CURVE([[150, wy + 160], [450, wy + 190], [750, wy + 160]]) + CURVE([[1100, wy + 260], [1400, wy + 290], [1700, wy + 260]]) + CURVE([[300, wy + 380], [600, wy + 410], [900, wy + 380]]), null)
      const flip = v % 2 ? -1 : 1
      const ss = ri(rng, 360, 400)
      const sx = flip === 1 ? 1300 : W - 1300
      add(ctx, cargoShip(sx, wy + 60, ss, d, flip), [sx - ss * 1.35, wy - ss * 0.8, ss * 2.7, ss * 1.15])
      const ts = ri(rng, 260, 300)
      const tx = flip === 1 ? 450 : W - 450
      add(ctx, tugboat(tx, wy + 170, ts, d, flip), [tx - ts, wy - ts * 0.95 + 170, ts * 2.1, ts * 1.3])
      // dock crane on the pier
      const px = flip === 1 ? 1900 : 150
      add(ctx, R(px - 150, wy - 60, 300, 70, 8), [px - 150, wy - 60, 300, 70])
      add(ctx, craneTower(px, wy - 55, 200, Math.min(d, 2), -flip), [px - 320, wy - 500, 420, 460])
      add(ctx, gull(flip === 1 ? 700 : W - 700, 480, 64) + gull(flip === 1 ? 860 : W - 860, 420, 48), null)
      if (d === 3) add(ctx, gull(1600, 520, 52) + C(sx - flip * ss * 1.2, wy + 300, 30) + C(tx + flip * ts * 1.3, wy + 360, 24), null)
      return { ...ctx, alt: `A tugboat guides a cargo ship full of containers into the harbor${night ? ' at night' : ''}` }
    },
  },
  {
    id: 'airport',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v, { skyMax: 330 })
      const gy = ri(rng, 1190, 1240)
      ground(ctx, rng, gy, 6)
      const flip = v % 2 ? -1 : 1
      const ps = ri(rng, 430, 480)
      const px = flip === 1 ? 1050 : W - 1050
      add(ctx, plane(px, 700, ps, d, flip, flip === 1 ? -14 : 14), [px - ps * 1.3, 700 - ps * 0.75, ps * 2.6, ps * 1.3])
      // control tower
      const cx2 = flip === 1 ? 300 : W - 300
      add(ctx, R(cx2 - 60, gy - 560, 120, 560) + R(cx2 - 150, gy - 700, 300, 150, 20) + LN(cx2, gy - 700, cx2, gy - 760) + C(cx2, gy - 775, 18), [cx2 - 150, gy - 780, 300, 790])
      if (d >= 2) add(ctx, R(cx2 - 110, gy - 672, 70, 60, 8) + R(cx2 + 40, gy - 672, 70, 60, 8), null)
      // luggage cart train
      const lx = flip === 1 ? 1500 : W - 1500
      add(ctx, R(lx - 170, gy - 120, 190, 80, 10) + R(lx - 150, gy - 190, 150, 70, 8) + wheel(lx - 130, gy - 30, 34, d) + wheel(lx - 40, gy - 30, 34, d), [lx - 180, gy - 200, 210, 210])
      add(ctx, R(lx + 60, gy - 110, 170, 70, 10) + R(lx + 80, gy - 175, 130, 65, 8) + wheel(lx + 100, gy - 28, 30, d) + wheel(lx + 190, gy - 28, 30, d), [lx + 50, gy - 185, 200, 190])
      if (d === 3) add(ctx, R(600, gy - 40, 160, 24, 10) + R(900, gy - 40, 160, 24, 10) + R(1200, gy - 40, 160, 24, 10), null) // runway stripes
      if (d >= 2) add(ctx, gull(flip === 1 ? 1750 : 300, 420, 50), null)
      return { ...ctx, alt: `A plane takes off over the control tower and luggage carts${night ? ' at night' : ''}` }
    },
  },
  {
    id: 'race-track',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1060, 1110)
      hills(ctx, rng, gy, 1)
      road(ctx, rng, gy, 300)
      const flip = v % 2 ? -1 : 1
      const n = d === 1 ? 1 : 2
      const cs = ri(rng, 420, 460)
      add(ctx, raceCar(flip === 1 ? 800 : W - 800, gy + 230, cs, d, flip), [800 - cs * 1.2, gy + 230 - cs * 0.7, cs * 2.4, cs * 0.75])
      if (n === 2) add(ctx, raceCar(flip === 1 ? 1650 : W - 1650, gy + 130, cs * 0.72, d, flip, false), [1650 - cs, gy + 130 - cs * 0.55, cs * 1.8, cs * 0.6])
      add(ctx, checkeredFlag(flip === 1 ? 240 : W - 240, gy + 60, 260, flip), [120, gy - 400, 320, 480])
      // grandstand band
      const bx = flip === 1 ? 1500 : 150
      add(ctx, R(bx, gy - 300, 420, 290, 12), [bx, gy - 300, 420, 290])
      add(ctx, triRow(bx, gy - 300, 420, 70, 5, -1), null)
      const crowd = d === 1 ? 3 : 4
      for (let i = 0; i < crowd; i++) add(ctx, C(bx + 70 + i * (280 / (crowd - 1)), gy - 160, 32), null)
      if (d >= 2) add(ctx, LN(bx, gy - 110, bx + 420, gy - 110), null)
      if (d === 3) add(ctx, OPEN(`M ${M(800 - flip * 560)} ${M(gy + 250)} l ${M(90 * flip)} -8`) + OPEN(`M ${M(800 - flip * 640)} ${M(gy + 280)} l ${M(90 * flip)} -8`), null)
      return { ...ctx, alt: `Race cars speed past the grandstand toward the checkered flag${night ? ' under the lights' : ''}` }
    },
  },
  {
    id: 'tractor-field',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1080, 1130)
      hills(ctx, rng, gy, 2)
      ground(ctx, rng, gy)
      // plow rows
      const rows = d === 1 ? 3 : d === 2 ? 4 : 5
      for (let i = 1; i <= rows; i++) add(ctx, CURVE([[0, gy + i * ((H - gy - 40) / (rows + 1))], [W / 2, gy + i * ((H - gy - 40) / (rows + 1)) + 26], [W, gy + i * ((H - gy - 40) / (rows + 1))]]), null)
      const flip = v % 2 ? -1 : 1
      const ts = ri(rng, 390, 430)
      const tx = flip === 1 ? 900 : W - 900
      add(ctx, tractorV(tx, gy + 100, ts, d, flip), [tx - ts * 0.85, gy + 100 - ts * 1.45, ts * 1.75, ts * 1.5])
      const wx2 = tx - flip * ts * 1.9
      add(ctx, hayWagon(wx2, gy + 110, ts * 0.85, d, flip), [wx2 - ts * 0.55, gy + 110 - ts * 0.75, ts * 1.1, ts * 0.8])
      add(ctx, LN(wx2 + flip * ts * 0.52, gy + 110 - ts * 0.3, tx - flip * ts * 0.72, gy + 110 - ts * 0.3), null) // hitch
      add(ctx, fenceRun(flip === 1 ? 1550 : 120, gy + 40, 380, 4), [1540, gy - 140, 400, 190])
      if (d >= 2) add(ctx, gull(flip === 1 ? 400 : W - 400, 500, 54) + gull(flip === 1 ? 540 : W - 540, 440, 44), null)
      if (d === 3) add(ctx, grassTuft(300, gy + 200, 70) + grassTuft(1800, gy + 240, 80) + flowerEl(500, gy + 300, 60), null)
      return { ...ctx, alt: `A tractor pulls a hay wagon across the plowed field${night ? ' at sunset' : ''}` }
    },
  },
  {
    id: 'monster-rally',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1180, 1230)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      // dirt ramp the truck just launched from
      const rx = flip === 1 ? 420 : W - 420
      add(ctx, P(`M ${M(rx - 320)} ${M(gy + 6)} Q ${M(rx + 140 * flip)} ${M(gy - 340)} ${M(rx + 320)} ${M(gy + 6)} Z`), [rx - 320, gy - 340, 640, 350])
      const ms = ri(rng, 400, 440)
      const mx = 1024 + flip * 120
      const my = gy - 150
      add(ctx, monsterTruck(mx, my, ms, d, flip), [mx - ms, my - ms * 1.5, ms * 2, ms * 1.6])
      // little cars it jumps over
      add(ctx, carSmall(mx - flip * 70, gy + 10, 230, Math.min(d, 2), 1), [mx - 300, gy - 190, 460, 210])
      if (d >= 2) add(ctx, carSmall(mx + flip * 380, gy + 10, 230, 2, -1), [mx + 160, gy - 190, 460, 210])
      // two side buntings leave the center open for the flying truck
      for (const [x0, x1] of [[70, 640], [1410, 1980]]) {
        add(ctx, CURVE([[x0, 430], [(x0 + x1) / 2, 475], [x1, 430]]), null)
        const nFlags = d === 1 ? 3 : 4
        for (let i = 0; i < nFlags; i++) {
          const fx = x0 + 60 + (i * (x1 - x0 - 120)) / (nFlags - 1)
          const fy = 432 + Math.sin((i / (nFlags - 1)) * Math.PI) * 40
          add(ctx, TRI(fx - 34, fy, fx + 34, fy, fx, fy + 82), null)
        }
      }
      if (d === 3) add(ctx, rockEl(rng, 300, gy + 120, 70) + rockEl(rng, 1750, gy + 100, 80) + grassTuft(1550, gy + 160, 70), null)
      return { ...ctx, alt: `A monster truck flies off the ramp over little cars${night ? ' under the night sky' : ''}` }
    },
  },
  {
    id: 'balloon-festival',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v, { skyMax: 320 })
      const gy = ri(rng, 1230, 1280)
      hills(ctx, rng, gy, 2)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      const patterns = ['bands', 'zigzag', 'stars']
      const bs = ri(rng, 300, 330)
      add(ctx, balloonEl(rng, flip === 1 ? 700 : W - 700, 560, bs, d, patterns[v % 3]), [700 - bs * 1.1, 560 - bs * 1.1, bs * 2.2, bs * 2.9])
      add(ctx, balloonEl(rng, flip === 1 ? 1420 : W - 1420, 420, bs * 0.66, d, patterns[(v + 1) % 3]), [1420 - bs * 0.75, 420 - bs * 0.75, bs * 1.5, bs * 2.0])
      if (d >= 2) add(ctx, balloonEl(rng, flip === 1 ? 1800 : 250, 800, bs * 0.45, 1, patterns[(v + 2) % 3]), [1800 - bs * 0.55, 800 - bs * 0.55, bs * 1.1, bs * 1.5])
      add(ctx, pineRow(ctx, rng, gy, d, flip), null)
      add(ctx, fenceRun(flip === 1 ? 1430 : 220, gy + 60, 400, 4), [flip === 1 ? 1420 : 210, gy - 120, 420, 200])
      if (d >= 2) add(ctx, gull(1024, 300, 54) + gull(1180, 250, 42), null)
      if (d === 3) add(ctx, grassTuft(500, gy + 160, 80) + flowerEl(900, gy + 220, 64) + flowerEl(1600, gy + 190, 56), null)
      return { ...ctx, alt: `Hot air balloons with different patterns float over the hills${night ? ' at dusk' : ''}` }
    },
  },
  {
    id: 'city-street',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1100, 1150)
      skyline(ctx, rng, gy - 6, d === 1 ? 3 : 4)
      road(ctx, rng, gy, 240)
      const flip = v % 2 ? -1 : 1
      const bs = ri(rng, 330, 360)
      const bx = flip === 1 ? 850 : W - 850
      add(ctx, busEl(bx, gy + 170, bs, d, flip), [bx - bs * 1.35, gy + 170 - bs * 1.0, bs * 2.7, bs * 1.05])
      const cx2 = flip === 1 ? 1750 : 300
      add(ctx, bicycle(cx2, gy + 210, 300, d, flip), [cx2 - 260, gy - 10, 520, 230])
      // bus stop
      const px = flip === 1 ? 260 : W - 260
      add(ctx, LN(px, gy + 100, px, gy - 260) + R(px - 90, gy - 340, 180, 90, 12) + C(px, gy - 295, 26), [px - 90, gy - 340, 180, 440])
      add(ctx, R(px + 60 * flip, gy + 20, 220, 26, 8) + LN(px + 90 * flip, gy + 46, px + 90 * flip, gy + 100) + LN(px + (220 - 30) * flip + 60 * flip, gy + 46, px + (220 - 30) * flip + 60 * flip, gy + 100), null)
      if (d >= 2) add(ctx, stopSign(flip === 1 ? 1350 : W - 1350, gy + 80, 150), null)
      if (d === 3) add(ctx, gull(500, 420, 46) + gull(640, 380, 38), null)
      return { ...ctx, alt: `A city bus and a bicycle pass the bus stop downtown${night ? ' at night' : ''}` }
    },
  },
  {
    id: 'garbage-route',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1130, 1180)
      hills(ctx, rng, gy, 1)
      road(ctx, rng, gy, 220)
      const flip = v % 2 ? -1 : 1
      const hx = flip === 1 ? 1680 : 370
      add(ctx, townhouse(hx, gy + 4, 360, d), [hx - 250, gy - 700, 500, 710])
      const gs = ri(rng, 380, 420)
      const gx = flip === 1 ? 820 : W - 820
      add(ctx, garbageTruck(gx, gy + 120, gs, d, flip), [gx - gs * 1.2, gy + 120 - gs * 1.15, gs * 2.2, gs * 1.3])
      add(ctx, bin(flip === 1 ? 1380 : W - 1380, gy + 120, 260, d) + (d >= 2 ? bin(flip === 1 ? 1500 : W - 1500, gy + 130, 220, d) : ''), [1300, gy - 100, 280, 240])
      add(ctx, cat(flip === 1 ? 230 : W - 230, gy + 120, 180, d, flip), [140, gy - 60, 220, 190])
      if (d === 3) add(ctx, C(gx - flip * gs * 1.35, gy + 40, 24) + C(gx - flip * gs * 1.5, gy + 10, 18) + grassTuft(hx + 300, gy + 60, 60), null)
      return { ...ctx, alt: `The garbage truck stops for the bins while a cat watches${night ? ' in the early morning' : ''}` }
    },
  },
  {
    id: 'car-wash',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1160, 1210)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      // wash tunnel
      const wx = 1024
      add(ctx, R(wx - 460, gy - 720, 920, 730, 20), [wx - 460, gy - 720, 920, 730])
      add(ctx, R(wx - 380, gy - 600, 760, 610, 14), null)
      add(ctx, halfDiscRow(wx - 430, gy - 720, 860, 5, -1), null)
      // hanging brush strips
      const nStrips = d === 1 ? 4 : d === 2 ? 5 : 7
      for (let i = 0; i < nStrips; i++) {
        const sx2 = wx - 310 + (i * 620) / (nStrips - 1)
        add(ctx, R(sx2 - 26, gy - 600, 52, 300 + (i % 2) * 80, 20), null)
      }
      // car emerging, fully clear of the tunnel wall
      const cs = ri(rng, 330, 360)
      const cx2 = wx + flip * 820
      add(ctx, carSmall(cx2, gy + 8, cs, d, flip), [cx2 - cs, gy - cs * 0.85, cs * 2, cs * 0.9])
      // soap bubbles drifting out the exit
      const nB = d === 1 ? 5 : d === 2 ? 8 : 12
      for (let i = 0; i < nB; i++) add(ctx, C(wx + flip * ri(rng, 490, 780), gy - ri(rng, 200, 640), ri(rng, 20, 46)), null)
      if (d >= 2) {
        const qx = wx - flip * 840
        add(ctx, carSmall(qx, gy + 14, cs * 0.78, 2, flip), [qx - cs * 0.8, gy - cs * 0.7, cs * 1.6, cs * 0.75])
      }
      if (d === 3) add(ctx, starEl(wx - 340, gy - 660, 38) + starEl(wx + 340, gy - 660, 38), null)
      return { ...ctx, alt: `A shiny car rolls out of the bubbly car wash${night ? ' in the evening' : ''}` }
    },
  },
]

/** little pine pair for background texture (reused from winter vocabulary) */
function pineRow(ctx, rng, gy, d, flip) {
  let e = ''
  const px = flip === 1 ? 300 : W - 300
  e += TRI(px - 90, gy + 10, px + 90, gy + 10, px, gy - 260) + R(px - 18, gy + 10, 36, 40)
  const px2 = flip === 1 ? 480 : W - 480
  e += TRI(px2 - 60, gy + 16, px2 + 60, gy + 16, px2, gy - 170) + R(px2 - 13, gy + 16, 26, 30)
  ctx.boxes.push([Math.min(px, px2) - 100, gy - 270, Math.abs(px - px2) + 200, 300])
  return e
}

export default {
  id: 'vehicles',
  contentVersion: '2026.12.3',
  geoMotifs: ['wheel', 'car', 'star', 'cloud', 'sun', 'balloon'],
  scenes: SCENES,
}
