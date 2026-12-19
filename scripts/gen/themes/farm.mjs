// On the Farm — scene module. Barnyard pictures with anatomy-first animals,
// patterned buildings, and grounds subdivided by rows, fences, and gardens.

import {
  W, H, makeCtx, add, sky, hills, ground, ri, rf, pick, chance,
  C, E, R, P, POLY, LN, OPEN, TRI, DOT, BLOB, CURVE, pmap, blobD, curveD, el,
  halfDiscRow, triRow, starEl, moonEl, sunEl, cloudEl, spiralD, grassTuft, rockEl, fenceRun, flowerEl, wavyLine,
} from '../lib.mjs'

const M = Math.round

// ---------------- figures ----------------

/** classic gambrel-roof barn, optional silo */
function barn(x, by, s, d, { silo = true } = {}) {
  const w = 1.5 * s
  const h = 0.9 * s
  const yTop = by - h
  let e = ''
  if (silo) {
    const sx = x + w * 0.78
    e += R(sx - 0.22 * s, by - 1.7 * s, 0.44 * s, 1.7 * s)
    e += P(`M ${M(sx - 0.26 * s)} ${M(by - 1.7 * s)} a ${M(0.26 * s)} ${M(0.24 * s)} 0 0 1 ${M(0.52 * s)} 0 Z`)
    if (d >= 2) e += LN(sx - 0.22 * s, by - 1.2 * s, sx + 0.22 * s, by - 1.2 * s) + LN(sx - 0.22 * s, by - 0.7 * s, sx + 0.22 * s, by - 0.7 * s)
  }
  // gambrel roof: two slopes per side
  const peak = yTop - 0.72 * s
  e += POLY([
    [x - w * 0.62, yTop], [x - w * 0.5, yTop - 0.42 * s], [x - w * 0.22, peak],
    [x + w * 0.22, peak], [x + w * 0.5, yTop - 0.42 * s], [x + w * 0.62, yTop],
  ])
  if (d >= 2) e += halfDiscRow(x - w * 0.42, yTop - 0.1 * s, w * 0.84, 7, -1)
  e += R(x - w / 2, yTop, w, h) // walls
  // big door with cross brace
  e += R(x - 0.3 * s, by - 0.62 * s, 0.6 * s, 0.62 * s, 8)
  e += LN(x - 0.3 * s, by - 0.62 * s, x + 0.3 * s, by) + LN(x + 0.3 * s, by - 0.62 * s, x - 0.3 * s, by)
  // hayloft window
  e += C(x, yTop - 0.34 * s, 0.14 * s) + (d >= 2 ? C(x, yTop - 0.34 * s, 0.07 * s) : '')
  if (d >= 2) e += R(x - w * 0.42, yTop + 0.14 * s, 0.24 * s, 0.24 * s, 5) + LN(x - w * 0.42 + 0.12 * s, yTop + 0.14 * s, x - w * 0.42 + 0.12 * s, yTop + 0.38 * s)
  if (d === 3) e += R(x + w * 0.28, yTop + 0.14 * s, 0.24 * s, 0.24 * s, 5) + LN(x + w * 0.28, yTop + 0.26 * s, x + w * 0.28 + 0.24 * s, yTop + 0.26 * s)
  return e
}

function rooster(x, by, s, d, flip = 1) {
  const u = (pts) => pmap(pts, x, by, s, flip)
  let e = ''
  // tail feathers (buried base)
  e += BLOB(u([[-0.3, -0.45], [-0.75, -0.9], [-0.62, -0.5], [-0.35, -0.3]]))
  e += BLOB(u([[-0.3, -0.4], [-0.85, -0.6], [-0.65, -0.32], [-0.32, -0.25]]))
  if (d >= 2) e += BLOB(u([[-0.28, -0.48], [-0.6, -1.0], [-0.45, -0.52], [-0.3, -0.38]]))
  // body
  e += BLOB(u([[-0.4, -0.3], [-0.2, -0.55], [0.18, -0.6], [0.38, -0.4], [0.32, -0.12], [0.0, 0.0], [-0.3, -0.08]]))
  // wing
  e += BLOB(u([[-0.15, -0.38], [0.1, -0.42], [0.18, -0.25], [-0.05, -0.18]]))
  // neck + head
  e += BLOB(u([[0.22, -0.55], [0.3, -0.9], [0.5, -0.98], [0.55, -0.85], [0.45, -0.6], [0.35, -0.42]]))
  // comb (three bumps) + beak + wattle
  e += P(`M ${M(x + 0.32 * s * flip)} ${M(by - 0.98 * s)} q ${M(0.03 * s * flip)} ${M(-0.14 * s)} ${M(0.08 * s * flip)} ${M(-0.02 * s)} q ${M(0.04 * s * flip)} ${M(-0.12 * s)} ${M(0.08 * s * flip)} ${M(-0.01 * s)} q ${M(0.05 * s * flip)} ${M(-0.08 * s)} ${M(0.07 * s * flip)} ${M(0.03 * s)} Z`)
  e += TRI(x + 0.55 * s * flip, by - 0.9 * s, x + 0.55 * s * flip, by - 0.82 * s, x + 0.68 * s * flip, by - 0.86 * s)
  e += BLOB(u([[0.5, -0.8], [0.56, -0.68], [0.48, -0.66], [0.46, -0.76]]))
  e += DOT(x + 0.46 * s * flip, by - 0.88 * s, 0.028 * s)
  // legs + feet
  e += LN(x - 0.08 * s * flip, by - 0.04 * s, x - 0.08 * s * flip, by + 0.14 * s) + LN(x + 0.12 * s * flip, by - 0.04 * s, x + 0.12 * s * flip, by + 0.14 * s)
  e += OPEN(`M ${M(x - 0.16 * s * flip)} ${M(by + 0.14 * s)} l ${M(0.16 * s * flip)} 0`) + OPEN(`M ${M(x + 0.04 * s * flip)} ${M(by + 0.14 * s)} l ${M(0.16 * s * flip)} 0`)
  if (d === 3) e += CURVE([[x - 0.2 * s * flip, by - 0.3 * s], [x - 0.05 * s * flip, by - 0.22 * s], [x + 0.1 * s * flip, by - 0.28 * s]])
  return e
}

function hen(x, by, s, d, flip = 1) {
  const u = (pts) => pmap(pts, x, by, s, flip)
  let e = BLOB(u([[-0.42, -0.1], [-0.45, -0.42], [-0.1, -0.6], [0.3, -0.5], [0.42, -0.2], [0.2, 0.0], [-0.2, 0.02]]))
  e += BLOB(u([[-0.12, -0.38], [0.12, -0.42], [0.18, -0.25], [-0.02, -0.18]])) // wing
  e += C(x + 0.34 * s * flip, by - 0.62 * s, 0.17 * s)
  e += P(`M ${M(x + 0.28 * s * flip)} ${M(by - 0.78 * s)} q ${M(0.04 * s * flip)} ${M(-0.1 * s)} ${M(0.09 * s * flip)} ${M(-0.01 * s)} q ${M(0.04 * s * flip)} ${M(-0.07 * s)} ${M(0.07 * s * flip)} ${M(0.02 * s)} Z`)
  e += TRI(x + 0.5 * s * flip, by - 0.64 * s, x + 0.5 * s * flip, by - 0.57 * s, x + 0.62 * s * flip, by - 0.6 * s)
  e += DOT(x + 0.38 * s * flip, by - 0.64 * s, 0.026 * s)
  e += LN(x - 0.05 * s * flip, by + 0.02 * s, x - 0.05 * s * flip, by + 0.14 * s) + LN(x + 0.12 * s * flip, by + 0.0 * s, x + 0.12 * s * flip, by + 0.14 * s)
  if (d >= 2) e += halfDiscRow(x - 0.3 * s, by - 0.2 * s, 0.5 * s, 3, 1)
  return e
}

function chick(x, by, s, flip = 1) {
  return (
    C(x, by - 0.3 * s, 0.3 * s) +
    C(x + 0.22 * s * flip, by - 0.62 * s, 0.19 * s) +
    TRI(x + 0.38 * s * flip, by - 0.64 * s, x + 0.38 * s * flip, by - 0.56 * s, x + 0.5 * s * flip, by - 0.6 * s) +
    DOT(x + 0.26 * s * flip, by - 0.66 * s, 0.03 * s) +
    E(x - 0.08 * s * flip, by - 0.3 * s, 0.12 * s, 0.08 * s) +
    LN(x - 0.06 * s * flip, by, x - 0.06 * s * flip, by + 0.1 * s) +
    LN(x + 0.08 * s * flip, by, x + 0.08 * s * flip, by + 0.1 * s)
  )
}

function cow(x, by, s, d, flip = 1) {
  const u = (pts) => pmap(pts, x, by, s, flip)
  let e = ''
  // far legs
  e += R(x - 0.42 * s * flip - 0.05 * s, by - 0.55 * s, 0.1 * s, 0.55 * s, 4) + R(x + 0.3 * s * flip - 0.05 * s, by - 0.55 * s, 0.1 * s, 0.55 * s, 4)
  // body (kept high so the legs show)
  e += BLOB(u([[-0.62, -0.55], [-0.3, -0.75], [0.25, -0.77], [0.55, -0.58], [0.52, -0.42], [0.2, -0.34], [-0.35, -0.36], [-0.64, -0.43]]))
  // near legs with hoof lines
  e += R(x - 0.55 * s * flip - 0.06 * s, by - 0.52 * s, 0.12 * s, 0.52 * s, 4) + R(x + 0.42 * s * flip - 0.06 * s, by - 0.52 * s, 0.12 * s, 0.52 * s, 4)
  e += LN(x - 0.55 * s * flip - 0.06 * s, by - 0.12 * s, x - 0.55 * s * flip + 0.06 * s, by - 0.12 * s) + LN(x + 0.42 * s * flip - 0.06 * s, by - 0.12 * s, x + 0.42 * s * flip + 0.06 * s, by - 0.12 * s)
  // spots
  e += BLOB(u([[-0.4, -0.63], [-0.2, -0.69], [-0.15, -0.53], [-0.35, -0.47]]))
  if (d >= 2) e += BLOB(u([[0.1, -0.73], [0.3, -0.68], [0.25, -0.55], [0.05, -0.58]]))
  // udder
  e += P(`M ${M(x - 0.05 * s * flip)} ${M(by - 0.38 * s)} a ${M(0.14 * s)} ${M(0.12 * s)} 0 0 ${flip === 1 ? 0 : 1} ${M(0.24 * s * flip)} 0 Z`)
  // tail with tuft
  e += CURVE([[x - 0.62 * s * flip, by - 0.62 * s], [x - 0.78 * s * flip, by - 0.47 * s], [x - 0.74 * s * flip, by - 0.3 * s]])
  e += BLOB(u([[-0.78, -0.3], [-0.7, -0.26], [-0.72, -0.16], [-0.82, -0.22]]))
  // head: boxy with big muzzle, ears out, horns up
  e += BLOB(u([[0.5, -0.73], [0.62, -0.95], [0.88, -0.97], [0.96, -0.78], [0.9, -0.58], [0.64, -0.54]]))
  e += E(x + 0.84 * s * flip, by - 0.62 * s, 0.16 * s, 0.11 * s) // muzzle
  e += DOT(x + 0.79 * s * flip, by - 0.63 * s, 0.024 * s) + DOT(x + 0.9 * s * flip, by - 0.63 * s, 0.024 * s)
  e += DOT(x + 0.72 * s * flip, by - 0.82 * s, 0.028 * s)
  e += E(x + 0.56 * s * flip, by - 0.95 * s, 0.11 * s, 0.055 * s, { transform: `rotate(${-24 * flip} ${M(x + 0.56 * s * flip)} ${M(by - 0.95 * s)})` }) // ear
  e += TRI(x + 0.72 * s * flip, by - 0.99 * s, x + 0.82 * s * flip, by - 0.97 * s, x + 0.8 * s * flip, by - 1.14 * s) // horn
  e += TRI(x + 0.86 * s * flip, by - 0.97 * s, x + 0.95 * s * flip, by - 0.93 * s, x + 0.96 * s * flip, by - 1.1 * s) // horn
  return e
}

function pig(x, by, s, d, flip = 1) {
  const u = (pts) => pmap(pts, x, by, s, flip)
  let e = ''
  e += BLOB(u([[-0.5, -0.15], [-0.45, -0.5], [0.0, -0.62], [0.42, -0.45], [0.5, -0.12], [0.0, 0.0]]))
  // ears
  e += TRI(x + 0.18 * s * flip, by - 0.58 * s, x + 0.38 * s * flip, by - 0.5 * s, x + 0.3 * s * flip, by - 0.72 * s)
  e += TRI(x - 0.02 * s * flip, by - 0.62 * s, x + 0.16 * s * flip, by - 0.6 * s, x + 0.06 * s * flip, by - 0.76 * s)
  // snout + face
  e += E(x + 0.42 * s * flip, by - 0.32 * s, 0.13 * s, 0.1 * s)
  e += DOT(x + 0.38 * s * flip, by - 0.32 * s, 0.022 * s) + DOT(x + 0.47 * s * flip, by - 0.32 * s, 0.022 * s)
  e += DOT(x + 0.28 * s * flip, by - 0.46 * s, 0.026 * s)
  e += OPEN(`M ${M(x + 0.3 * s * flip)} ${M(by - 0.2 * s)} q ${M(0.05 * s * flip)} ${M(0.04 * s)} ${M(0.1 * s * flip)} ${M(0.01 * s)}`)
  // legs + curly tail
  e += R(x - 0.3 * s * flip - 0.05 * s, by - 0.12 * s, 0.1 * s, 0.14 * s, 4) + R(x + 0.14 * s * flip - 0.05 * s, by - 0.12 * s, 0.1 * s, 0.14 * s, 4)
  e += OPEN(spiralD(x - 0.56 * s * flip, by - 0.3 * s, 4, 0.08 * s, 1.6))
  if (d === 3) e += C(x - 0.15 * s * flip, by - 0.45 * s, 0.03 * s) + C(x + 0.05 * s * flip, by - 0.35 * s, 0.03 * s)
  return e
}

function sheep(x, by, s, d, flip = 1) {
  // lumpy fleece
  const pts = []
  const n = 12
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n
    const rr = s * (0.42 + (i % 2) * 0.1)
    pts.push([x + Math.cos(a) * rr * 1.25, by - 0.5 * s + Math.sin(a) * rr])
  }
  let e = BLOB(pts)
  // legs
  e += R(x - 0.3 * s - 0.04 * s, by - 0.2 * s, 0.08 * s, 0.22 * s, 4) + R(x + 0.22 * s - 0.04 * s, by - 0.2 * s, 0.08 * s, 0.22 * s, 4)
  // head + ears + fleece cap
  e += E(x + 0.52 * s * flip, by - 0.72 * s, 0.17 * s, 0.14 * s)
  e += E(x + 0.38 * s * flip, by - 0.78 * s, 0.09 * s, 0.045 * s, { transform: `rotate(${-28 * flip} ${M(x + 0.38 * s * flip)} ${M(by - 0.78 * s)})` })
  e += C(x + 0.52 * s * flip, by - 0.86 * s, 0.09 * s)
  e += DOT(x + 0.5 * s * flip, by - 0.74 * s, 0.024 * s) + DOT(x + 0.62 * s * flip, by - 0.74 * s, 0.024 * s)
  e += OPEN(`M ${M(x + 0.5 * s * flip)} ${M(by - 0.64 * s)} q ${M(0.05 * s * flip)} ${M(0.03 * s)} ${M(0.1 * s * flip)} 0`)
  if (d === 3) e += C(x - 0.2 * s, by - 0.6 * s, 0.07 * s) + C(x + 0.05 * s, by - 0.75 * s, 0.06 * s)
  return e
}

function horse(x, by, s, d, flip = 1) {
  const u = (pts) => pmap(pts, x, by, s, flip)
  let e = ''
  // far legs
  e += R(x - 0.4 * s * flip - 0.05 * s, by - 0.5 * s, 0.1 * s, 0.5 * s, 4) + R(x + 0.26 * s * flip - 0.05 * s, by - 0.5 * s, 0.1 * s, 0.5 * s, 4)
  // tail
  e += BLOB(u([[-0.6, -0.62], [-0.82, -0.45], [-0.85, -0.15], [-0.72, -0.4]]))
  // body
  e += BLOB(u([[-0.62, -0.5], [-0.3, -0.68], [0.2, -0.68], [0.45, -0.55], [0.42, -0.35], [0.1, -0.26], [-0.4, -0.28], [-0.65, -0.38]]))
  // near legs + hooves
  e += R(x - 0.52 * s * flip - 0.055 * s, by - 0.48 * s, 0.11 * s, 0.48 * s, 4) + R(x + 0.38 * s * flip - 0.055 * s, by - 0.48 * s, 0.11 * s, 0.48 * s, 4)
  e += LN(x - 0.52 * s * flip - 0.055 * s, by - 0.1 * s, x - 0.52 * s * flip + 0.055 * s, by - 0.1 * s) + LN(x + 0.38 * s * flip - 0.055 * s, by - 0.1 * s, x + 0.38 * s * flip + 0.055 * s, by - 0.1 * s)
  // mane bumps first (neck buries their bases)
  for (let i = 0; i < 4; i++) {
    const t = i / 3
    const mx2 = x + (0.26 + t * 0.2) * s * flip
    const my2 = by - (0.72 + t * 0.34) * s
    e += C(mx2, my2, 0.075 * s)
  }
  // neck: solid trapezoid up to the head
  e += POLY(u([[0.28, -0.6], [0.5, -1.02], [0.68, -0.98], [0.46, -0.44]]))
  // head: horizontal rounded block with jaw, ears, forelock
  e += BLOB(u([[0.48, -1.08], [0.72, -1.14], [0.95, -1.04], [0.98, -0.92], [0.82, -0.84], [0.56, -0.9]]))
  e += E(x + 0.93 * s * flip, by - 0.95 * s, 0.1 * s, 0.08 * s) // muzzle
  e += DOT(x + 0.95 * s * flip, by - 0.97 * s, 0.02 * s) + DOT(x + 0.7 * s * flip, by - 1.02 * s, 0.024 * s)
  e += TRI(x + 0.52 * s * flip, by - 1.12 * s, x + 0.62 * s * flip, by - 1.12 * s, x + 0.55 * s * flip, by - 1.3 * s) // ear
  e += TRI(x + 0.64 * s * flip, by - 1.13 * s, x + 0.73 * s * flip, by - 1.12 * s, x + 0.71 * s * flip, by - 1.28 * s) // ear
  e += BLOB(u([[0.46, -1.12], [0.54, -1.2], [0.6, -1.12], [0.52, -1.06]])) // forelock
  return e
}

function duck(x, wy, s, d, flip = 1) {
  const u = (pts) => pmap(pts, x, wy, s, flip)
  let e = BLOB(u([[-0.5, -0.1], [-0.55, -0.35], [-0.15, -0.5], [0.3, -0.42], [0.45, -0.15], [0.0, -0.02]]))
  e += BLOB(u([[-0.2, -0.35], [0.08, -0.4], [0.15, -0.22], [-0.08, -0.16]])) // wing
  e += C(x + 0.4 * s * flip, wy - 0.58 * s, 0.17 * s)
  e += E(x + 0.62 * s * flip, wy - 0.56 * s, 0.12 * s, 0.05 * s) // bill
  e += DOT(x + 0.42 * s * flip, wy - 0.62 * s, 0.026 * s)
  if (d >= 2) e += CURVE([[x - 0.42 * s * flip, wy - 0.28 * s], [x - 0.25 * s * flip, wy - 0.22 * s]])
  return e
}

function cattail(x, wy, s) {
  return (
    LN(x, wy, x, wy - 1.1 * s) +
    R(x - 0.09 * s, wy - 1.05 * s, 0.18 * s, 0.42 * s, 0.09 * s) +
    LN(x, wy - 1.14 * s, x, wy - 1.3 * s) +
    P(`M ${M(x - 0.04 * s)} ${M(wy)} Q ${M(x - 0.3 * s)} ${M(wy - 0.6 * s)} ${M(x - 0.14 * s)} ${M(wy - 0.95 * s)} Q ${M(x - 0.18 * s)} ${M(wy - 0.5 * s)} ${M(x + 0.04 * s)} ${M(wy)} Z`)
  )
}

function scarecrow(x, by, s, d) {
  let e = LN(x, by, x, by - 1.3 * s)
  // shirt on crossbar
  e += LN(x - 0.55 * s, by - 1.0 * s, x + 0.55 * s, by - 1.0 * s)
  e += R(x - 0.34 * s, by - 1.08 * s, 0.68 * s, 0.52 * s, 12)
  e += R(x - 0.56 * s, by - 1.06 * s, 0.24 * s, 0.16 * s, 8) + R(x + 0.32 * s, by - 1.06 * s, 0.24 * s, 0.16 * s, 8) // sleeves
  if (d >= 2) e += R(x - 0.2 * s, by - 0.95 * s, 0.14 * s, 0.14 * s) + R(x + 0.06 * s, by - 0.8 * s, 0.12 * s, 0.12 * s) // patches
  // straw
  e += triRow(x - 0.2 * s, by - 0.56 * s, 0.4 * s, 0.14 * s, 4, 1)
  // head + hat + face
  e += C(x, by - 1.3 * s, 0.2 * s)
  e += R(x - 0.26 * s, by - 1.48 * s, 0.52 * s, 0.08 * s, 5) + R(x - 0.15 * s, by - 1.68 * s, 0.3 * s, 0.2 * s, 5)
  e += DOT(x - 0.07 * s, by - 1.33 * s, 0.024 * s) + DOT(x + 0.07 * s, by - 1.33 * s, 0.024 * s)
  e += OPEN(`M ${M(x - 0.06 * s)} ${M(by - 1.23 * s)} q ${M(0.06 * s)} ${M(0.04 * s)} ${M(0.12 * s)} 0`)
  // crow perched on the sleeve
  if (d >= 2) {
    const cx2 = x + 0.5 * s
    e += BLOB(pmap([[-0.2, 0], [-0.22, -0.2], [0.0, -0.3], [0.18, -0.2], [0.2, 0]], cx2, by - 1.06 * s, 0.3 * s))
    e += C(cx2 + 0.05 * s, by - 1.17 * s, 0.05 * s) + TRI(cx2 + 0.09 * s, by - 1.18 * s, cx2 + 0.09 * s, by - 1.15 * s, cx2 + 0.15 * s, by - 1.16 * s)
  }
  return e
}

function appleTree(x, by, s, d) {
  let e = R(x - 0.12 * s, by - 0.7 * s, 0.24 * s, 0.72 * s)
  if (d >= 2) e += LN(x - 0.04 * s, by - 0.6 * s, x - 0.04 * s, by - 0.2 * s)
  e += BLOB([
    [x - 0.75 * s, by - 0.85 * s], [x - 0.6 * s, by - 1.35 * s], [x - 0.15 * s, by - 1.55 * s],
    [x + 0.35 * s, by - 1.5 * s], [x + 0.72 * s, by - 1.15 * s], [x + 0.6 * s, by - 0.75 * s], [x, by - 0.62 * s],
  ])
  const nA = d === 1 ? 4 : d === 2 ? 6 : 8
  for (let i = 0; i < nA; i++) {
    const a = (Math.PI * 2 * i) / nA + 0.4
    e += C(x + Math.cos(a) * 0.42 * s, by - 1.08 * s + Math.sin(a) * 0.3 * s, 0.07 * s)
  }
  return e
}

function basket(x, by, s, d) {
  let e = P(`M ${M(x - 0.5 * s)} ${M(by - 0.5 * s)} L ${M(x + 0.5 * s)} ${M(by - 0.5 * s)} L ${M(x + 0.38 * s)} ${M(by)} L ${M(x - 0.38 * s)} ${M(by)} Z`)
  if (d >= 2) e += LN(x - 0.44 * s, by - 0.33 * s, x + 0.44 * s, by - 0.33 * s) + LN(x - 0.41 * s, by - 0.16 * s, x + 0.41 * s, by - 0.16 * s)
  e += C(x - 0.2 * s, by - 0.58 * s, 0.09 * s) + C(x + 0.05 * s, by - 0.62 * s, 0.09 * s) + C(x + 0.28 * s, by - 0.57 * s, 0.09 * s)
  return e
}

function ladder(x, by, s, lean = 0.22) {
  let e = LN(x - 0.2 * s + lean * s, by - 1.5 * s, x - 0.2 * s, by)
  e += LN(x + 0.2 * s + lean * s, by - 1.5 * s, x + 0.2 * s, by)
  for (let i = 1; i <= 5; i++) {
    const t = i / 6
    e += LN(x - 0.2 * s + lean * s * t, by - 1.5 * s * t, x + 0.2 * s + lean * s * t, by - 1.5 * s * t)
  }
  return e
}

function beehive(x, by, s, d) {
  let e = ''
  // stacked dome courses
  e += P(`M ${M(x - 0.5 * s)} ${M(by)} L ${M(x + 0.5 * s)} ${M(by)} L ${M(x + 0.46 * s)} ${M(by - 0.3 * s)} L ${M(x - 0.46 * s)} ${M(by - 0.3 * s)} Z`)
  e += P(`M ${M(x - 0.46 * s)} ${M(by - 0.3 * s)} L ${M(x + 0.46 * s)} ${M(by - 0.3 * s)} L ${M(x + 0.36 * s)} ${M(by - 0.58 * s)} L ${M(x - 0.36 * s)} ${M(by - 0.58 * s)} Z`)
  e += P(`M ${M(x - 0.36 * s)} ${M(by - 0.58 * s)} a ${M(0.36 * s)} ${M(0.3 * s)} 0 0 1 ${M(0.72 * s)} 0 Z`)
  e += P(`M ${M(x - 0.12 * s)} ${M(by)} a ${M(0.12 * s)} ${M(0.14 * s)} 0 0 1 ${M(0.24 * s)} 0 Z`)
  if (d === 3) e += C(x + 0.3 * s, by - 0.44 * s, 0.035 * s) + C(x - 0.28 * s, by - 0.15 * s, 0.035 * s)
  return e
}

function bee(x, y, s, d) {
  let e = E(x, y, 0.3 * s, 0.2 * s)
  e += LN(x - 0.1 * s, y - 0.2 * s, x - 0.1 * s, y + 0.2 * s) + LN(x + 0.08 * s, y - 0.19 * s, x + 0.08 * s, y + 0.19 * s)
  e += E(x - 0.05 * s, y - 0.3 * s, 0.16 * s, 0.1 * s, { transform: `rotate(-25 ${M(x - 0.05 * s)} ${M(y - 0.3 * s)})` })
  e += DOT(x + 0.22 * s, y - 0.06 * s, 0.025 * s)
  if (d >= 2) e += OPEN(`M ${M(x - 0.4 * s)} ${M(y + 0.1 * s)} q ${M(-0.15 * s)} ${M(0.1 * s)} ${M(-0.1 * s)} ${M(0.25 * s)}`)
  return e
}

function pumpkinP(x, by, s, d) {
  let e = E(x, by - 0.35 * s, 0.5 * s, 0.37 * s)
  e += E(x, by - 0.35 * s, 0.28 * s, 0.37 * s)
  if (d >= 2) e += E(x, by - 0.35 * s, 0.09 * s, 0.37 * s)
  e += R(x - 0.05 * s, by - 0.82 * s, 0.1 * s, 0.14 * s, 4)
  return e
}

function cabbage(x, by, s, d) {
  let e = C(x, by - 0.3 * s, 0.3 * s)
  e += OPEN(`M ${M(x - 0.26 * s)} ${M(by - 0.42 * s)} Q ${M(x)} ${M(by - 0.6 * s)} ${M(x + 0.26 * s)} ${M(by - 0.42 * s)}`)
  if (d >= 2) e += OPEN(`M ${M(x - 0.2 * s)} ${M(by - 0.2 * s)} Q ${M(x)} ${M(by - 0.34 * s)} ${M(x + 0.2 * s)} ${M(by - 0.2 * s)}`)
  return e
}

// ---------------- scenes ----------------

function base(rng, d, v, opts = {}) {
  const ctx = makeCtx()
  const night = opts.night ?? [false, false, false, true, false, false, true][v % 7]
  sky(ctx, rng, {
    mode: night ? 'moon' : 'sun',
    clouds: ri(rng, 2, 3),
    stars: night ? ri(rng, 3, 5) : 0,
    maxY: opts.skyMax ?? 430,
  })
  return { ctx, night }
}

const SCENES = [
  {
    id: 'barn-morning',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1150, 1200)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      const bs = ri(rng, 480, 530)
      const bx = flip === 1 ? 760 : W - 760
      add(ctx, barn(bx, gy + 8, bs, d, { silo: true }), [bx - bs, gy - bs * 2.0, bs * 2.3, bs * 2.1])
      // rooster crowing on the roof peak
      add(ctx, rooster(bx, gy - bs * 1.6, bs * 0.55, d, flip), [bx - bs * 0.5, gy - bs * 2.3, bs, bs * 0.75])
      const cn = d === 1 ? 2 : 3
      for (let i = 0; i < cn; i++) add(ctx, chick(bx + flip * (bs * 1.3 + i * 200), gy + 90 + (i % 2) * 60, 120, -flip), null)
      add(ctx, fenceRun(flip === 1 ? 1560 : 120, gy + 60, 380, 4), [flip === 1 ? 1550 : 110, gy - 120, 400, 200])
      if (d >= 2) add(ctx, hen(flip === 1 ? 1750 : 300, gy + 180, 200, d, -flip), [1650, gy + 40, 240, 180])
      if (d === 3) add(ctx, grassTuft(400, gy + 250, 70) + flowerEl(flip === 1 ? 1350 : 700, gy + 280, 60) + grassTuft(1850, gy + 220, 60), null)
      return { ...ctx, alt: `The rooster crows on the barn roof while chicks peck in the yard${night ? ' under the moon' : ''}` }
    },
  },
  {
    id: 'cow-pasture',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1120, 1170)
      hills(ctx, rng, gy, 2)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      const cs = ri(rng, 500, 550)
      add(ctx, cow(1024 - flip * 180, gy + 60, cs, d, flip), [1024 - flip * 180 - cs * 0.9, gy + 60 - cs * 1.0, cs * 1.9, cs * 1.1])
      if (d >= 2) {
        const c2 = cs * 0.6
        const cx2 = 1024 + flip * 560
        add(ctx, cow(cx2, gy + 170, c2, 1, -flip), [cx2 - c2 * 0.9, gy + 170 - c2, c2 * 1.9, c2 * 1.1])
      }
      add(ctx, fenceRun(flip === 1 ? 150 : 1520, gy + 30, 400, 4), [flip === 1 ? 140 : 1510, gy - 150, 420, 210])
      add(ctx, appleTree(flip === 1 ? 1800 : 250, gy + 40, 300, d), [flip === 1 ? 1570 : 20, gy - 440, 460, 490])
      if (d === 3) add(ctx, flowerEl(500, gy + 240, 64) + flowerEl(900, gy + 300, 56) + grassTuft(1400, gy + 260, 76), null)
      return { ...ctx, alt: `A spotted cow${d >= 2 ? ' and her calf' : ''} grazing in the fenced pasture${night ? ' at dusk' : ''}` }
    },
  },
  {
    id: 'pig-mud-bath',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1130, 1180)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      // mud pool
      add(ctx, BLOB([[500, gy + 160], [850, gy + 90], [1350, gy + 100], [1620, gy + 200], [1350, gy + 330], [700, gy + 320]]), [480, gy + 80, 1160, 270])
      const ps = ri(rng, 420, 460)
      add(ctx, pig(1024 - flip * 200, gy + 180, ps, d, flip), [1024 - flip * 200 - ps * 0.6, gy + 180 - ps * 0.8, ps * 1.25, ps * 0.9])
      add(ctx, pig(1024 + flip * 340, gy + 230, ps * 0.68, d, -flip), [1024 + flip * 340 - ps * 0.45, gy + 230 - ps * 0.55, ps * 0.9, ps * 0.6])
      // mud splashes
      if (d >= 2) add(ctx, C(1024 - flip * 500, gy + 140, 24) + C(1024 + flip * 560, gy + 160, 20) + E(1024, gy + 300, 60, 16), null)
      add(ctx, fenceRun(flip === 1 ? 180 : 1480, gy + 20, 390, 4), [flip === 1 ? 170 : 1470, gy - 160, 410, 200])
      add(ctx, barn(flip === 1 ? 1780 : 270, gy - 60, 230, 1, { silo: false }), [flip === 1 ? 1550 : 40, gy - 520, 460, 470])
      if (d === 3) add(ctx, flowerEl(350, gy + 290, 56) + grassTuft(1800, gy + 280, 72), null)
      return { ...ctx, alt: `Two happy pigs splash in the mud puddle${night ? ' in the evening' : ''}` }
    },
  },
  {
    id: 'chicken-coop',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1150, 1200)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      const cs = ri(rng, 420, 460)
      const cx2 = flip === 1 ? 740 : W - 740
      // coop on stilts with ramp
      add(ctx, R(cx2 - cs * 0.7, gy - cs * 1.1, cs * 1.4, cs * 0.85, 10), [cx2 - cs * 0.85, gy - cs * 1.75, cs * 1.7, cs * 1.8])
      add(ctx, POLY([[cx2 - cs * 0.85, gy - cs * 1.1], [cx2 + cs * 0.85, gy - cs * 1.1], [cx2, gy - cs * 1.72]]), null)
      if (d >= 2) add(ctx, halfDiscRow(cx2 - cs * 0.6, gy - cs * 1.18, cs * 1.2, 5, -1), null)
      add(ctx, R(cx2 - cs * 0.55, gy - cs * 0.25, cs * 0.12, cs * 0.25) + R(cx2 + cs * 0.43, gy - cs * 0.25, cs * 0.12, cs * 0.25), null)
      add(ctx, R(cx2 - cs * 0.2, gy - cs * 0.95, cs * 0.4, cs * 0.5, 8), null) // door
      add(ctx, POLY([[cx2 - cs * 0.18, gy - cs * 0.45], [cx2 + cs * 0.18, gy - cs * 0.45], [cx2 + cs * 0.55, gy + 10], [cx2 + cs * 0.19, gy + 10]]), null) // ramp
      if (d >= 2) for (let i = 1; i < 4; i++) add(ctx, LN(cx2 + cs * (0.18 - 0.09 + i * 0.09), gy - cs * 0.45 + i * cs * 0.11, cx2 + cs * (0.05 + i * 0.12), gy - cs * 0.45 + i * cs * 0.11), null)
      const hs = ri(rng, 330, 370)
      add(ctx, hen(cx2 + flip * cs * 1.5, gy + 80, hs, d, -flip), [cx2 + flip * cs * 1.5 - hs * 0.6, gy + 80 - hs * 0.9, hs * 1.2, hs])
      const cn = d === 1 ? 2 : d === 2 ? 3 : 4
      for (let i = 0; i < cn; i++) add(ctx, chick(cx2 + flip * (cs * 1.9 + i * 170), gy + 170 + (i % 2) * 70, 110, -flip), null)
      // feed dots
      if (d >= 2) for (let i = 0; i < 6; i++) add(ctx, DOT(cx2 + flip * (cs * 1.6 + ri(rng, 0, 500)), gy + ri(rng, 220, 320), 8), null)
      if (d === 3) add(ctx, grassTuft(300, gy + 240, 70) + flowerEl(1800, gy + 260, 58), null)
      return { ...ctx, alt: `Mother hen leads her chicks down from the coop${night ? ' at bedtime' : ''}` }
    },
  },
  {
    id: 'sheep-meadow',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1100, 1150)
      hills(ctx, rng, gy, 2)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      const ss = ri(rng, 420, 460)
      add(ctx, sheep(1024 - flip * 320, gy + 120, ss, d, flip), [1024 - flip * 320 - ss * 0.7, gy + 120 - ss * 1.1, ss * 1.5, ss * 1.25])
      add(ctx, sheep(1024 + flip * 380, gy + 60, ss * 0.8, d, -flip), [1024 + flip * 380 - ss * 0.6, gy + 60 - ss * 0.9, ss * 1.2, ss])
      if (d >= 2) add(ctx, sheep(1024 + flip * 40, gy + 260, ss * 0.55, 1, flip), [1024 - ss * 0.4, gy + 260 - ss * 0.65, ss * 0.8, ss * 0.7])
      add(ctx, appleTree(flip === 1 ? 300 : W - 300, gy + 30, 340, d), [flip === 1 ? 40 : 1490, gy - 510, 520, 560])
      add(ctx, fenceRun(flip === 1 ? 1560 : 130, gy + 40, 380, 4), [flip === 1 ? 1550 : 120, gy - 140, 400, 200])
      if (d === 3) add(ctx, flowerEl(600, gy + 300, 60) + flowerEl(1500, gy + 320, 54) + grassTuft(900, gy + 340, 70), null)
      return { ...ctx, alt: `A woolly sheep family grazing in the meadow${night ? ' under the stars' : ''}` }
    },
  },
  {
    id: 'tractor-plow',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1080, 1130)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      const rows = d === 1 ? 3 : d === 2 ? 4 : 5
      for (let i = 1; i <= rows; i++)
        add(ctx, CURVE([[0, gy + i * ((H - gy - 30) / (rows + 1))], [W / 2, gy + i * ((H - gy - 30) / (rows + 1)) + 22], [W, gy + i * ((H - gy - 30) / (rows + 1))]]), null)
      const flip = v % 2 ? -1 : 1
      const ts = ri(rng, 400, 440)
      const tx = 1024 + flip * 100
      // compact tractor
      let tr = ''
      const u = (ux, uy) => [tx + ux * ts * flip, gy + 80 + uy * ts]
      tr += R(Math.min(u(-0.55, 0)[0], u(0.75, 0)[0]), gy + 80 - 0.78 * ts, 1.3 * ts, 0.4 * ts, 12)
      tr += R(Math.min(u(-0.5, 0)[0], u(0.1, 0)[0]), gy + 80 - 1.3 * ts, 0.6 * ts, 0.55 * ts, 10)
      tr += R(Math.min(u(-0.4, 0)[0], u(0.0, 0)[0]), gy + 80 - 1.2 * ts, 0.4 * ts, 0.3 * ts, 8)
      tr += R(Math.min(u(0.55, 0)[0], u(0.67, 0)[0]), gy + 80 - 1.18 * ts, 0.12 * ts, 0.4 * ts, 5)
      tr += OPEN(spiralD(u(0.61, 0)[0], gy + 80 - 1.36 * ts, 7, 26, 1.3))
      tr += C(u(-0.3, 0)[0], gy + 80 - 0.42 * ts, 0.42 * ts) + C(u(-0.3, 0)[0], gy + 80 - 0.42 * ts, 0.22 * ts)
      tr += C(u(0.62, 0)[0], gy + 80 - 0.26 * ts, 0.26 * ts) + C(u(0.62, 0)[0], gy + 80 - 0.26 * ts, 0.13 * ts)
      if (d >= 2) for (let i = 0; i < 5; i++) {
        const a = (Math.PI * 2 * i) / 5
        tr += LN(u(-0.3, 0)[0] + Math.cos(a) * 0.22 * ts, gy + 80 - 0.42 * ts + Math.sin(a) * 0.22 * ts, u(-0.3, 0)[0] + Math.cos(a) * 0.4 * ts, gy + 80 - 0.42 * ts + Math.sin(a) * 0.4 * ts)
      }
      add(ctx, tr, [tx - ts * 0.85, gy + 80 - ts * 1.45, ts * 1.75, ts * 1.5])
      // plow behind: beam + two blades
      const px = tx - flip * ts * 1.2
      add(ctx, LN(px + flip * ts * 0.35, gy + 40, tx - flip * ts * 0.75, gy + 10), null)
      add(ctx, POLY([[px, gy + 40], [px + flip * 0.35 * ts, gy + 40], [px + flip * 0.22 * ts, gy + 170], [px + flip * 0.06 * ts, gy + 170]]), null)
      add(ctx, POLY([[px - flip * 0.28 * ts, gy + 40], [px + flip * 0.04 * ts, gy + 40], [px - flip * 0.08 * ts, gy + 170], [px - flip * 0.24 * ts, gy + 170]]), [px - ts * 0.35, gy + 20, ts * 0.75, 170])
      // crows following the fresh furrows
      const crows = d === 1 ? 1 : 2
      for (let i = 0; i < crows; i++) {
        const cx2 = tx - flip * (ts * 2.0 + i * 340)
        const cy2 = gy + 250
        add(
          ctx,
          BLOB(pmap([[-0.3, 0], [-0.33, -0.3], [0.0, -0.44], [0.26, -0.3], [0.3, 0]], cx2, cy2, 130, flip)) +
            C(cx2 + 42 * flip, cy2 - 66, 26) +
            TRI(cx2 + 62 * flip, cy2 - 70, cx2 + 62 * flip, cy2 - 58, cx2 + 90 * flip, cy2 - 64) +
            DOT(cx2 + 48 * flip, cy2 - 72, 6) +
            LN(cx2 - 10, cy2, cx2 - 10, cy2 + 16) + LN(cx2 + 12, cy2, cx2 + 12, cy2 + 16),
          null,
        )
      }
      add(ctx, fenceRun(flip === 1 ? 1600 : 80, gy + 10, 360, 4), [flip === 1 ? 1590 : 70, gy - 170, 380, 190])
      if (d === 3) add(ctx, grassTuft(250, gy + 180, 64) + grassTuft(1850, gy + 320, 70), null)
      return { ...ctx, alt: `The tractor plows neat rows while curious crows follow along${night ? ' at sunset' : ''}` }
    },
  },
  {
    id: 'veggie-garden',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1060, 1110)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      const sx = flip === 1 ? 420 : W - 420
      add(ctx, scarecrow(sx, gy + 110, 330, d), [sx - 220, gy - 460, 440, 580])
      // three tidy rows: pumpkins, carrot tops, cabbages
      const nP = d === 1 ? 3 : 4
      for (let i = 0; i < nP; i++) add(ctx, pumpkinP(900 + i * 280, gy + 130, 200 + (i % 2) * 40, d), [850, gy + 10, nP * 280, 210])
      for (let i = 0; i < 6; i++) add(ctx, grassTuft(800 + i * 190, gy + 265, 58, 3), null)
      add(ctx, CURVE([[720, gy + 275], [1300, gy + 290], [1900, gy + 275]]), null)
      const nC = d === 1 ? 4 : 5
      for (let i = 0; i < nC; i++) add(ctx, cabbage(850 + i * 240, gy + 420, 190, d), [800, gy + 310, nC * 240, 160])
      if (d >= 2) add(ctx, bee(sx + flip * 350, gy - 280, 130, d), null)
      if (d === 3) add(ctx, flowerEl(1850, gy + 140, 58) + flowerEl(260, gy + 330, 54), null)
      return { ...ctx, alt: `A friendly scarecrow guards rows of pumpkins and cabbages${night ? ' at dusk' : ''}` }
    },
  },
  {
    id: 'farmers-market',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1150, 1200)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      const mx = 1024 - flip * 120
      const ms = ri(rng, 480, 520)
      // stand: posts + scalloped awning + counter
      add(ctx, R(mx - ms * 1.05, gy - ms * 1.5, ms * 0.1, ms * 1.5) + R(mx + ms * 0.95, gy - ms * 1.5, ms * 0.1, ms * 1.5), [mx - ms * 1.1, gy - ms * 1.9, ms * 2.2, ms * 1.95])
      add(ctx, R(mx - ms * 1.15, gy - ms * 1.78, ms * 2.3, ms * 0.3, 10), null)
      add(ctx, halfDiscRow(mx - ms * 1.1, gy - ms * 1.48, ms * 2.2, 6, 1), null)
      add(ctx, R(mx - ms * 0.95, gy - ms * 0.72, ms * 1.9, ms * 0.72, 10), null)
      if (d >= 2) add(ctx, LN(mx - ms * 0.95, gy - ms * 0.36, mx + ms * 0.95, gy - ms * 0.36), null)
      // produce on the counter
      add(ctx, basket(mx - ms * 0.55, gy - ms * 0.74, ms * 0.42, d), null)
      add(ctx, pumpkinP(mx + ms * 0.45, gy - ms * 0.74, ms * 0.4, d), null)
      if (d >= 2) add(ctx, C(mx - ms * 0.05, gy - ms * 0.84, ms * 0.08) + C(mx + ms * 0.08, gy - ms * 0.8, ms * 0.08), null)
      // crates out front
      add(ctx, R(mx - ms * 0.8, gy - ms * 0.28, ms * 0.5, ms * 0.28, 5) + (d >= 2 ? LN(mx - ms * 0.8, gy - ms * 0.14, mx - ms * 0.3, gy - ms * 0.14) : ''), null)
      for (let i = 0; i < 3; i++) add(ctx, C(mx - ms * 0.68 + i * ms * 0.13, gy - ms * 0.32, ms * 0.07), null)
      const hs = 240
      add(ctx, hen(mx + flip * ms * 1.6, gy + 120, hs, Math.min(d, 2), -flip), [mx + flip * ms * 1.6 - 150, gy - 100, 300, 240])
      add(ctx, appleTree(flip === 1 ? 1830 : 220, gy + 30, 280, d), [flip === 1 ? 1620 : 10, gy - 410, 430, 450])
      if (d === 3) add(ctx, flowerEl(flip === 1 ? 250 : 1800, gy + 200, 60) + grassTuft(700, gy + 260, 66), null)
      return { ...ctx, alt: `The farm stand is piled with apples and pumpkins under its scalloped awning${night ? ' at closing time' : ''}` }
    },
  },
  {
    id: 'duck-pond',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1060, 1110)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      // pond
      add(ctx, BLOB([[420, gy + 170], [800, gy + 80], [1400, gy + 90], [1700, gy + 210], [1400, gy + 380], [700, gy + 370]]), [400, gy + 70, 1320, 330])
      if (d >= 2) add(ctx, CURVE([[700, gy + 290], [950, gy + 310], [1200, gy + 290]]), null)
      const ds2 = ri(rng, 300, 340)
      add(ctx, duck(1024 - flip * 150, gy + 230, ds2, d, flip), [1024 - flip * 150 - ds2 * 0.6, gy + 230 - ds2 * 0.8, ds2 * 1.3, ds2 * 0.9])
      const nD = d === 1 ? 2 : 3
      for (let i = 0; i < nD; i++) add(ctx, duck(1024 + flip * (150 + i * 230), gy + 280 + (i % 2) * 40, ds2 * 0.45, 1, flip), null)
      add(ctx, cattail(flip === 1 ? 480 : W - 480, gy + 240, 220) + cattail(flip === 1 ? 560 : W - 560, gy + 300, 180), [420, gy - 60, 220, 380])
      add(ctx, cattail(flip === 1 ? 1650 : 400, gy + 280, 200), [1580, gy - 20, 160, 320])
      add(ctx, appleTree(flip === 1 ? 240 : W - 240, gy + 20, 300, d), [flip === 1 ? 10 : 1580, gy - 450, 460, 490])
      if (d === 3) add(ctx, grassTuft(900, gy + 420, 60) + flowerEl(1850, gy + 240, 56) + C(1250, gy + 180, 18), null)
      return { ...ctx, alt: `A mother duck leads her ducklings across the pond between the cattails${night ? ' at dusk' : ''}` }
    },
  },
  {
    id: 'horse-meadow',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1120, 1170)
      hills(ctx, rng, gy, 2)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      const hs = ri(rng, 500, 550)
      add(ctx, horse(1024 - flip * 200, gy + 60, hs, d, flip), [1024 - flip * 200 - hs * 0.95, gy + 60 - hs * 1.25, hs * 1.95, hs * 1.35])
      if (d >= 2) {
        const f2 = hs * 0.55
        const fx = 1024 + flip * 480
        add(ctx, horse(fx, gy + 160, f2, 1, -flip), [fx - f2 * 0.95, gy + 160 - f2 * 1.25, f2 * 1.95, f2 * 1.35])
      }
      add(ctx, fenceRun(flip === 1 ? 150 : 1520, gy + 20, 400, 4), [flip === 1 ? 140 : 1510, gy - 160, 420, 200])
      add(ctx, appleTree(flip === 1 ? 1800 : 250, gy + 30, 320, d), [flip === 1 ? 1560 : 10, gy - 480, 480, 520])
      if (d === 3) add(ctx, flowerEl(450, gy + 240, 60) + grassTuft(850, gy + 300, 72) + grassTuft(1350, gy + 260, 64), null)
      return { ...ctx, alt: `A horse${d >= 2 ? ' and her foal' : ''} in the meadow by the apple tree${night ? ' in the evening' : ''}` }
    },
  },
  {
    id: 'apple-orchard',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1130, 1180)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      const ts = ri(rng, 430, 470)
      const tx = flip === 1 ? 700 : W - 700
      add(ctx, appleTree(tx, gy + 20, ts, d === 1 ? 2 : d), [tx - ts * 0.8, gy - ts * 1.6, ts * 1.6, ts * 1.65])
      add(ctx, appleTree(flip === 1 ? 1680 : 370, gy + 40, ts * 0.72, d), [flip === 1 ? 1450 : 140, gy - ts * 1.15, ts * 1.2, ts * 1.25])
      add(ctx, ladder(tx + flip * ts * 0.55, gy + 30, ts * 0.75, flip * -0.25), [tx + flip * ts * 0.3, gy - ts * 1.1, ts * 0.7, ts * 1.2])
      add(ctx, basket(tx - flip * ts * 0.8, gy + 120, ts * 0.5, d), [tx - flip * ts * 0.8 - ts * 0.3, gy + 120 - ts * 0.35, ts * 0.6, ts * 0.4])
      if (d >= 2) add(ctx, basket(tx - flip * ts * 1.35, gy + 180, ts * 0.38, d), null)
      // a bird carrying off an apple
      if (d >= 2) {
        const bx = flip === 1 ? 1500 : 550
        add(ctx, BLOB(pmap([[-0.3, 0], [-0.1, -0.25], [0.25, -0.2], [0.35, 0.05], [0, 0.12]], bx, 560, 180, flip)) + C(bx + 60 * flip, 505, 28) + TRI(bx + 85 * flip, 500, bx + 85 * flip, 515, bx + 115 * flip, 508) + DOT(bx + 68 * flip, 498, 6) + C(bx, 630, 24), null)
      }
      if (d === 3) add(ctx, grassTuft(300, gy + 220, 70) + flowerEl(1150, gy + 260, 56) + C(tx + flip * 100, gy + 200, 26), null)
      return { ...ctx, alt: `Apple-picking day in the orchard, with full baskets under the ladder${night ? ' at sunset' : ''}` }
    },
  },
  {
    id: 'bee-garden',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1140, 1190)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      const hs = ri(rng, 380, 420)
      const hx = flip === 1 ? 640 : W - 640
      // hive table
      add(ctx, R(hx - hs * 1.1, gy - hs * 0.55, hs * 2.2, hs * 0.14, 8) + R(hx - hs * 0.95, gy - hs * 0.42, hs * 0.12, hs * 0.44) + R(hx + hs * 0.83, gy - hs * 0.42, hs * 0.12, hs * 0.44), [hx - hs * 1.15, gy - hs * 1.7, hs * 2.3, hs * 1.75])
      add(ctx, beehive(hx - hs * 0.5, gy - hs * 0.56, hs, d), null)
      add(ctx, beehive(hx + hs * 0.55, gy - hs * 0.56, hs * 0.8, d), null)
      // big flowers
      const nF = d === 1 ? 3 : d === 2 ? 4 : 5
      for (let i = 0; i < nF; i++) add(ctx, flowerEl(1250 + flip * 0 + i * 160 - (flip === -1 ? 900 : 0), gy + 140 + (i % 2) * 90, 120 + (i % 3) * 20), [1150 - (flip === -1 ? 900 : 0), gy - 120, nF * 160, 320])
      // bees with looping dashed flight paths
      const nB = d === 1 ? 2 : 3
      for (let i = 0; i < nB; i++) add(ctx, bee(hx + flip * (hs * 1.6 + i * 300), 620 + (i % 2) * 160, 150, d), null)
      if (d === 3) add(ctx, grassTuft(300, gy + 240, 66) + grassTuft(1850, gy + 200, 72) + flowerEl(420, gy + 300, 64), null)
      return { ...ctx, alt: `Busy bees buzz between their hives and the big garden flowers${night ? ' at dusk' : ''}` }
    },
  },
]

export default {
  id: 'farm',
  contentVersion: '2026.12.3',
  geoMotifs: ['apple', 'flower', 'sun', 'tree', 'egg', 'butterfly'],
  scenes: SCENES,
}
