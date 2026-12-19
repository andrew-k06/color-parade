// Dinosaurs — exemplar scene module. Curve-based dino silhouettes with real
// anatomy (jaws, frills, plates, tails) and layered scenes.

import {
  W, H, el, makeCtx, add, sky, hills, ground, ri, pick, chance, shuffled,
  C, E, R, P, POLY, LN, OPEN, TRI, DOT, BLOB, CURVE, pmap,
  halfDiscRow, triRow, starEl, cloudEl, grassTuft, rockEl, flowerEl, sunEl,
} from '../lib.mjs'

// ---------------- figures (x = center, baseY = feet on ground, s ~ body height) ----------------

/** small closed teeth along a jaw line */
function teethRow(x1, y1, x2, y2, n, size) {
  let e = ''
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n
    const tx = x1 + (x2 - x1) * t
    const ty = y1 + (y2 - y1) * t
    e += TRI(tx - size, ty, tx + size, ty, tx, ty + size * 1.6)
  }
  return e
}

function trex(x, baseY, s, d, flip = 1, roar = true) {
  const pt = (ux, uy) => `${Math.round(x + ux * s)} ${Math.round(baseY + uy * s)}`
  let e = ''
  // back ridge spikes (drawn first; bases hidden under the body)
  for (const [bx, by] of [[-0.68, -0.37], [-0.44, -0.56], [-0.16, -0.7], [0.08, -0.77]])
    e += TRI(x + (bx - 0.06) * s, baseY + (by + 0.04) * s, x + (bx + 0.06) * s, baseY + (by + 0.04) * s, x + bx * s, baseY + (by - 0.1) * s)
  // far leg column + foot
  e += P(`M ${pt(0.02, -0.5)} Q ${pt(0.14, -0.46)} ${pt(0.14, -0.26)} Q ${pt(0.14, -0.12)} ${pt(0.1, -0.03)} L ${pt(0.2, -0.03)} L ${pt(0.2, 0.0)} L ${pt(-0.02, 0.0)} Q ${pt(-0.04, -0.3)} ${pt(-0.08, -0.45)} Z`)
  // tail + body + neck
  e += P(
    `M ${pt(-1.25, -0.18)} Q ${pt(-0.7, -0.26)} ${pt(-0.45, -0.6)} Q ${pt(-0.2, -0.78)} ${pt(0.1, -0.8)} ` +
      `Q ${pt(0.26, -0.82)} ${pt(0.3, -0.92)} L ${pt(0.34, -0.7)} Q ${pt(0.32, -0.6)} ${pt(0.27, -0.48)} ` +
      `Q ${pt(0.2, -0.33)} ${pt(0.0, -0.3)} Q ${pt(-0.5, -0.25)} ${pt(-0.9, -0.1)} Q ${pt(-1.1, -0.05)} ${pt(-1.25, -0.18)} Z`,
  )
  // near leg: drumstick thigh + shin + toed foot
  e += P(`M ${pt(-0.32, -0.56)} Q ${pt(-0.04, -0.62)} ${pt(0.0, -0.38)} Q ${pt(0.02, -0.22)} ${pt(-0.08, -0.12)} Q ${pt(-0.26, -0.1)} ${pt(-0.38, -0.24)} Q ${pt(-0.44, -0.42)} ${pt(-0.32, -0.56)} Z`)
  e += P(`M ${pt(-0.2, -0.14)} L ${pt(-0.14, -0.03)} L ${pt(-0.3, -0.03)} L ${pt(-0.28, -0.13)} Z`)
  e += P(
    `M ${pt(-0.34, -0.03)} a ${Math.round(0.05 * s)} ${Math.round(0.05 * s)} 0 0 1 ${Math.round(0.09 * s)} 0 ` +
      `a ${Math.round(0.05 * s)} ${Math.round(0.05 * s)} 0 0 1 ${Math.round(0.09 * s)} 0 ` +
      `a ${Math.round(0.05 * s)} ${Math.round(0.05 * s)} 0 0 1 ${Math.round(0.09 * s)} 0 ` +
      `l 0 ${Math.round(0.03 * s)} l ${Math.round(-0.27 * s)} 0 Z`,
  )
  // arms on the chest
  e += P(`M ${pt(0.16, -0.56)} Q ${pt(0.3, -0.54)} ${pt(0.34, -0.46)} L ${pt(0.3, -0.43)} Q ${pt(0.24, -0.5)} ${pt(0.14, -0.51)} Z`)
  if (d >= 2) e += P(`M ${pt(0.12, -0.5)} Q ${pt(0.24, -0.47)} ${pt(0.27, -0.4)} L ${pt(0.23, -0.37)} Q ${pt(0.18, -0.44)} ${pt(0.1, -0.45)} Z`)
  // head with jaw (drawn over the neck)
  if (roar) {
    e += P(
      `M ${pt(0.22, -0.84)} Q ${pt(0.26, -1.04)} ${pt(0.48, -1.1)} Q ${pt(0.72, -1.14)} ${pt(0.86, -1.02)} ` +
        `L ${pt(0.9, -0.94)} L ${pt(0.54, -0.88)} L ${pt(0.8, -0.72)} Q ${pt(0.6, -0.6)} ${pt(0.42, -0.66)} ` +
        `Q ${pt(0.3, -0.72)} ${pt(0.22, -0.84)} Z`,
    )
    e += TRI(x + 0.6 * s, baseY - 0.91 * s, x + 0.66 * s, baseY - 0.92 * s, x + 0.64 * s, baseY - 0.85 * s)
    e += TRI(x + 0.72 * s, baseY - 0.93 * s, x + 0.78 * s, baseY - 0.94 * s, x + 0.76 * s, baseY - 0.87 * s)
    e += TRI(x + 0.6 * s, baseY - 0.72 * s, x + 0.66 * s, baseY - 0.7 * s, x + 0.66 * s, baseY - 0.78 * s)
  } else {
    e += P(
      `M ${pt(0.22, -0.84)} Q ${pt(0.26, -1.04)} ${pt(0.48, -1.1)} Q ${pt(0.72, -1.14)} ${pt(0.86, -1.02)} ` +
        `L ${pt(0.9, -0.92)} Q ${pt(0.7, -0.8)} ${pt(0.5, -0.76)} Q ${pt(0.32, -0.72)} ${pt(0.22, -0.84)} Z`,
    )
    e += OPEN(`M ${pt(0.5, -0.86)} Q ${pt(0.68, -0.88)} ${pt(0.86, -0.95)}`)
  }
  e += C(x + 0.42 * s, baseY - 0.98 * s, s * 0.045) + DOT(x + 0.42 * s, baseY - 0.98 * s, s * 0.02)
  e += OPEN(`M ${pt(0.35, -1.04)} Q ${pt(0.44, -1.06)} ${pt(0.5, -1.04)}`)
  e += DOT(x + 0.8 * s, baseY - 1.0 * s, s * 0.013)
  // belly band + ribs
  if (d >= 2) {
    e += OPEN(`M ${pt(0.24, -0.45)} Q ${pt(0.08, -0.37)} ${pt(-0.2, -0.32)} Q ${pt(-0.45, -0.29)} ${pt(-0.65, -0.24)}`)
    if (d === 3) for (let i = 0; i < 3; i++) e += LN(x + (0.08 - i * 0.2) * s, baseY - (0.36 - i * 0.025) * s, x + (0.08 - i * 0.2) * s, baseY - (0.3 - i * 0.015) * s)
  }
  if (d === 3) for (let i = 0; i < 4; i++) e += OPEN(`M ${Math.round(x - (0.35 + i * 0.2) * s)} ${Math.round(baseY - 0.38 * s + (i % 2) * 0.05 * s)} a ${Math.round(0.035 * s)} ${Math.round(0.035 * s)} 0 0 1 ${Math.round(0.07 * s)} 0`)
  return flip === 1 ? e : el('g', { transform: `translate(${Math.round(2 * x)} 0) scale(-1 1)` }, e)
}

function triceratops(x, baseY, s, d, flip = 1) {
  const pt = (ux, uy) => `${Math.round(x + ux * s)} ${Math.round(baseY + uy * s)}`
  let e = ''
  // sturdy legs (tops buried under the body)
  for (const lx of [-0.52, -0.2, 0.12, 0.38]) {
    e += P(`M ${pt(lx - 0.1, -0.45)} L ${pt(lx + 0.1, -0.45)} Q ${pt(lx + 0.12, -0.2)} ${pt(lx + 0.1, 0)} L ${pt(lx - 0.1, 0)} Q ${pt(lx - 0.12, -0.2)} ${pt(lx - 0.1, -0.45)} Z`)
    e += LN(x + (lx - 0.1) * s, baseY - 0.07 * s, x + (lx + 0.1) * s, baseY - 0.07 * s)
  }
  // body with tail, chest rising toward the head
  e += P(
    `M ${pt(-1.05, -0.16)} Q ${pt(-0.7, -0.3)} ${pt(-0.42, -0.56)} Q ${pt(-0.1, -0.74)} ${pt(0.22, -0.68)} ` +
      `Q ${pt(0.44, -0.62)} ${pt(0.52, -0.5)} L ${pt(0.5, -0.18)} Q ${pt(0.1, -0.1)} ${pt(-0.35, -0.13)} ` +
      `Q ${pt(-0.78, -0.05)} ${pt(-1.05, -0.16)} Z`,
  )
  // frill: closed petal bumps fanning up-and-back from behind the head
  for (const [aDeg, len] of [[150, 0.3], [120, 0.34], [88, 0.32], [58, 0.26]]) {
    const a = (aDeg * Math.PI) / 180
    const bx2 = x + 0.52 * s
    const by2 = baseY - 0.66 * s
    const tx2 = bx2 + Math.cos(a) * len * s
    const ty2 = by2 - Math.sin(a) * len * s
    const px2 = Math.cos(a + Math.PI / 2) * 0.09 * s
    const py2 = -Math.sin(a + Math.PI / 2) * 0.09 * s
    e += P(`M ${Math.round(bx2 - px2)} ${Math.round(by2 - py2)} Q ${Math.round(tx2 - px2 * 0.6)} ${Math.round(ty2 - py2 * 0.6)} ${Math.round(tx2)} ${Math.round(ty2)} Q ${Math.round(tx2 + px2 * 0.6)} ${Math.round(ty2 + py2 * 0.6)} ${Math.round(bx2 + px2)} ${Math.round(by2 + py2)} Z`)
  }
  // head in profile with beaked snout (drawn over frill bases + neck)
  e += P(
    `M ${pt(0.42, -0.72)} Q ${pt(0.56, -0.86)} ${pt(0.7, -0.84)} Q ${pt(0.86, -0.8)} ${pt(0.94, -0.66)} ` +
      `L ${pt(1.02, -0.56)} L ${pt(0.92, -0.44)} Q ${pt(0.74, -0.36)} ${pt(0.58, -0.42)} ` +
      `Q ${pt(0.44, -0.52)} ${pt(0.42, -0.72)} Z`,
  )
  // horns: two slim curved cones from the brow, one small nose horn
  e += P(`M ${pt(0.52, -0.84)} Q ${pt(0.48, -1.0)} ${pt(0.52, -1.14)} Q ${pt(0.6, -1.0)} ${pt(0.62, -0.86)} Z`)
  e += P(`M ${pt(0.68, -0.84)} Q ${pt(0.68, -0.98)} ${pt(0.74, -1.1)} Q ${pt(0.78, -0.96)} ${pt(0.78, -0.82)} Z`)
  e += TRI(x + 0.84 * s, baseY - 0.78 * s, x + 0.94 * s, baseY - 0.68 * s, x + 0.95 * s, baseY - 0.84 * s)
  // face
  e += C(x + 0.68 * s, baseY - 0.68 * s, s * 0.04) + DOT(x + 0.69 * s, baseY - 0.68 * s, s * 0.018)
  e += OPEN(`M ${pt(0.6, -0.76)} Q ${pt(0.68, -0.78)} ${pt(0.75, -0.75)}`)
  e += DOT(x + 0.94 * s, baseY - 0.56 * s, s * 0.013)
  e += OPEN(`M ${pt(0.68, -0.44)} Q ${pt(0.8, -0.46)} ${pt(0.9, -0.46)}`)
  if (d >= 2) e += OPEN(`M ${pt(0.44, -0.24)} Q ${pt(0.05, -0.15)} ${pt(-0.35, -0.17)}`)
  if (d === 3) e += C(x - 0.2 * s, baseY - 0.5 * s, s * 0.035) + C(x - 0.52 * s, baseY - 0.38 * s, s * 0.03) + C(x + 0.1 * s, baseY - 0.45 * s, s * 0.03) + C(x - 0.35 * s, baseY - 0.6 * s, s * 0.028)
  return flip === 1 ? e : el('g', { transform: `translate(${Math.round(2 * x)} 0) scale(-1 1)` }, e)
}

function longneck(x, baseY, s, d, flip = 1, lean = 0) {
  const u = (pts) => pmap(pts, x, baseY, s, flip)
  let e = ''
  for (const lx of [-0.52, -0.28, 0.08, 0.3]) e += BLOB(u([[lx - 0.09, -0.45], [lx + 0.09, -0.45], [lx + 0.1, -0.02], [lx - 0.1, -0.02]])) + LN(x + (lx - 0.1) * s * flip, baseY - 0.08 * s, x + (lx + 0.1) * s * flip, baseY - 0.08 * s)
  const nx = 0.42 + lean
  e += BLOB(
    u([
      [-1.15, -0.16], [-0.7, -0.42], [-0.25, -0.52], [0.15, -0.5],
      [nx - 0.05, -0.62], [nx + 0.05, -1.0], [nx + 0.12, -1.3], [nx + 0.22, -1.38],
      [nx + 0.32, -1.34], [nx + 0.3, -1.26], [nx + 0.2, -1.22], [nx + 0.16, -1.0],
      [nx + 0.14, -0.6], [0.3, -0.3], [-0.1, -0.2], [-0.6, -0.16], [-0.95, -0.08],
    ]),
  )
  e += C(x + (nx + 0.22) * s * flip, baseY - 1.32 * s, s * 0.025) + DOT(x + (nx + 0.22) * s * flip, baseY - 1.32 * s, s * 0.012)
  e += CURVE([[x + (nx + 0.26) * s * flip, baseY - 1.27 * s], [x + (nx + 0.32) * s * flip, baseY - 1.28 * s]])
  if (d >= 2) {
    e += CURVE([[x + 0.2 * s * flip, baseY - 0.3 * s], [x - 0.2 * s * flip, baseY - 0.22 * s], [x - 0.6 * s * flip, baseY - 0.18 * s]])
    const bumps = d === 3 ? 6 : 4
    for (let i = 0; i < bumps; i++) {
      const t = i / (bumps - 1)
      const bx = x + (-0.6 + t * (nx + 0.5)) * s * flip
      const by = baseY - (0.42 + t * 0.12 + Math.max(0, t - 0.45) * 1.15) * s
      e += C(bx, by - s * 0.02, s * 0.025)
    }
  }
  if (d === 3) e += C(x - 0.3 * s * flip, baseY - 0.38 * s, s * 0.035) + C(x + 0.05 * s * flip, baseY - 0.42 * s, s * 0.03) + C(x - 0.65 * s * flip, baseY - 0.3 * s, s * 0.03)
  return e
}

function stego(x, baseY, s, d, flip = 1) {
  const pt = (ux, uy) => `${Math.round(x + ux * s)} ${Math.round(baseY + uy * s)}`
  let e = ''
  // back plates first (bases buried under the arched back)
  const anchors = [[-0.58, -0.42], [-0.32, -0.6], [-0.03, -0.69], [0.26, -0.64], [0.48, -0.5], [0.62, -0.36]]
  const nP = d === 1 ? 4 : d === 2 ? 5 : 6
  const start = Math.floor((anchors.length - nP) / 2)
  for (let i = start; i < start + nP; i++) {
    const [ax, ay] = anchors[i]
    const ps = s * (0.13 + 0.08 * Math.sin((Math.PI * (i + 0.5)) / anchors.length))
    e += P(`M ${pt(ax - ps / s, ay + 0.08)} Q ${pt(ax - ps / s / 1.6, ay - ps / s * 1.4)} ${pt(ax, ay - ps / s * 1.9)} Q ${pt(ax + ps / s / 1.6, ay - ps / s * 1.4)} ${pt(ax + ps / s, ay + 0.08)} Z`)
    if (d === 3) e += LN(x + ax * s, baseY + ay * s - ps * 0.4, x + ax * s, baseY + ay * s - ps * 1.5)
  }
  // tail spikes
  e += TRI(x - 0.92 * s, baseY - 0.2 * s, x - 0.82 * s, baseY - 0.13 * s, x - 1.06 * s, baseY - 0.38 * s)
  e += TRI(x - 0.88 * s, baseY - 0.12 * s, x - 0.78 * s, baseY - 0.07 * s, x - 1.08 * s, baseY - 0.18 * s)
  // legs
  for (const lx of [-0.42, -0.14, 0.14, 0.4]) {
    e += P(`M ${pt(lx - 0.09, -0.4)} L ${pt(lx + 0.09, -0.4)} Q ${pt(lx + 0.11, -0.18)} ${pt(lx + 0.09, 0)} L ${pt(lx - 0.09, 0)} Q ${pt(lx - 0.11, -0.18)} ${pt(lx - 0.09, -0.4)} Z`)
    e += LN(x + (lx - 0.09) * s, baseY - 0.06 * s, x + (lx + 0.09) * s, baseY - 0.06 * s)
  }
  // arched body
  e += P(
    `M ${pt(-1.05, -0.08)} Q ${pt(-0.9, -0.3)} ${pt(-0.55, -0.46)} Q ${pt(-0.3, -0.64)} ${pt(0.0, -0.66)} ` +
      `Q ${pt(0.35, -0.64)} ${pt(0.56, -0.44)} Q ${pt(0.68, -0.3)} ${pt(0.6, -0.18)} ` +
      `Q ${pt(0.2, -0.08)} ${pt(-0.3, -0.1)} Q ${pt(-0.75, -0.02)} ${pt(-1.05, -0.08)} Z`,
  )
  // head on a short neck
  e += P(`M ${pt(0.56, -0.42)} Q ${pt(0.68, -0.5)} ${pt(0.82, -0.46)} Q ${pt(0.94, -0.4)} ${pt(0.92, -0.28)} Q ${pt(0.88, -0.18)} ${pt(0.74, -0.17)} Q ${pt(0.6, -0.18)} ${pt(0.54, -0.3)} Z`)
  e += C(x + 0.78 * s, baseY - 0.36 * s, s * 0.035) + DOT(x + 0.78 * s, baseY - 0.36 * s, s * 0.016)
  e += OPEN(`M ${pt(0.82, -0.22)} Q ${pt(0.88, -0.2)} ${pt(0.92, -0.23)}`)
  if (d >= 2) e += OPEN(`M ${pt(0.5, -0.17)} Q ${pt(0.05, -0.1)} ${pt(-0.4, -0.12)}`)
  if (d === 3) e += C(x - 0.12 * s, baseY - 0.4 * s, s * 0.03) + C(x + 0.22 * s, baseY - 0.4 * s, s * 0.027) + C(x - 0.42 * s, baseY - 0.28 * s, s * 0.027)
  return flip === 1 ? e : el('g', { transform: `translate(${Math.round(2 * x)} 0) scale(-1 1)` }, e)
}

function raptor(x, baseY, s, d, flip = 1) {
  // slim running theropod built on the proven t-rex silhouette (closed mouth)
  let e = trex(x, baseY - s * 0.04, s * 0.82, d, flip, false)
  e += C(x - 1.25 * s * flip, baseY - 0.1 * s, s * 0.07) + C(x - 1.42 * s * flip, baseY - 0.05 * s, s * 0.05) + C(x - 1.32 * s * flip, baseY - 0.2 * s, s * 0.04)
  return e
}

function ptero(x, y, s, d, flip = 1, bank = 0) {
  const pt = (ux, uy) => `${Math.round(x + ux * s)} ${Math.round(y + uy * s)}`
  let e = ''
  // far wing: pointed, raised
  e += P(`M ${pt(0.05, -0.05)} Q ${pt(-0.4, -0.45 - bank * 0.3)} ${pt(-1.05, -0.52 - bank * 0.4)} Q ${pt(-0.55, -0.1)} ${pt(-0.15, 0.04)} Z`)
  // near wing: pointed, swept low
  e += P(`M ${pt(0.18, -0.02)} Q ${pt(0.6, -0.38 + bank * 0.3)} ${pt(1.15, -0.34 + bank * 0.4)} Q ${pt(0.7, 0.1)} ${pt(0.28, 0.14)} Z`)
  if (d >= 2) {
    e += OPEN(`M ${pt(-0.85, -0.44 - bank * 0.35)} Q ${pt(-0.5, -0.22)} ${pt(-0.2, -0.02)}`)
    e += OPEN(`M ${pt(0.95, -0.28 + bank * 0.35)} Q ${pt(0.6, -0.08)} ${pt(0.3, 0.05)}`)
  }
  // body spindle
  e += P(`M ${pt(-0.18, 0.02)} Q ${pt(0.02, -0.15)} ${pt(0.28, -0.1)} Q ${pt(0.36, 0.06)} ${pt(0.1, 0.18)} Q ${pt(-0.1, 0.18)} ${pt(-0.18, 0.02)} Z`)
  // head with crest and long beak
  e += P(`M ${pt(0.26, -0.1)} Q ${pt(0.34, -0.28)} ${pt(0.48, -0.28)} L ${pt(0.8, -0.16)} L ${pt(0.48, -0.08)} Q ${pt(0.36, -0.02)} ${pt(0.28, -0.04)} Z`)
  e += TRI(x + 0.36 * s, y - 0.27 * s, x + 0.47 * s, y - 0.26 * s, x + 0.26 * s, y - 0.44 * s)
  e += DOT(x + 0.45 * s, y - 0.19 * s, s * 0.025)
  e += OPEN(`M ${pt(0.52, -0.16)} L ${pt(0.72, -0.15)}`)
  if (d >= 2) e += LN(x + 0.02 * s, y + 0.18 * s, x - 0.06 * s, y + 0.3 * s) + LN(x + 0.12 * s, y + 0.18 * s, x + 0.08 * s, y + 0.3 * s)
  return flip === 1 ? e : el('g', { transform: `translate(${Math.round(2 * x)} 0) scale(-1 1)` }, e)
}

function babyDino(x, baseY, s, d, flip = 1) {
  const pt = (ux, uy) => `${Math.round(x + ux * s)} ${Math.round(baseY + uy * s)}`
  let e = ''
  // round back bumps (half-buried under the body outline)
  e += C(x - 0.32 * s, baseY - 0.48 * s, s * 0.08) + C(x - 0.08 * s, baseY - 0.56 * s, s * 0.08) + C(x + 0.14 * s, baseY - 0.58 * s, s * 0.08)
  // stub tail
  e += P(`M ${pt(-0.45, -0.3)} Q ${pt(-0.72, -0.26)} ${pt(-0.68, -0.06)} Q ${pt(-0.55, -0.02)} ${pt(-0.45, -0.1)} Z`)
  // chubby body
  e += P(
    `M ${pt(-0.48, -0.06)} Q ${pt(-0.52, -0.38)} ${pt(-0.22, -0.52)} Q ${pt(0.08, -0.62)} ${pt(0.28, -0.5)} ` +
      `Q ${pt(0.42, -0.4)} ${pt(0.42, -0.22)} Q ${pt(0.4, -0.04)} ${pt(0.2, 0)} L ${pt(-0.28, 0)} Q ${pt(-0.46, 0)} ${pt(-0.48, -0.06)} Z`,
  )
  // feet nubs
  e += E(x - 0.14 * s, baseY, s * 0.13, s * 0.05) + E(x + 0.2 * s, baseY, s * 0.13, s * 0.05)
  if (d >= 2) e += E(x - 0.05 * s, baseY - 0.2 * s, s * 0.24, s * 0.16)
  // big head overlapping the body, snout bump, giant friendly eye
  e += C(x + 0.3 * s, baseY - 0.68 * s, s * 0.3)
  e += E(x + 0.58 * s, baseY - 0.6 * s, s * 0.13, s * 0.09)
  e += DOT(x + 0.6 * s, baseY - 0.63 * s, s * 0.015)
  e += OPEN(`M ${pt(0.52, -0.52)} Q ${pt(0.58, -0.47)} ${pt(0.66, -0.5)}`)
  e += C(x + 0.28 * s, baseY - 0.74 * s, s * 0.09) + DOT(x + 0.3 * s, baseY - 0.73 * s, s * 0.045) + C(x + 0.33 * s, baseY - 0.77 * s, s * 0.02)
  return flip === 1 ? e : el('g', { transform: `translate(${Math.round(2 * x)} 0) scale(-1 1)` }, e)
}

function eggEl(x, baseY, s, cracked = false) {
  let e = E(x, baseY - s * 0.5, s * 0.38, s * 0.5)
  if (cracked) {
    e += OPEN(
      `M ${Math.round(x - s * 0.3)} ${Math.round(baseY - s * 0.55)} l ${Math.round(s * 0.14)} ${Math.round(-s * 0.1)} l ${Math.round(s * 0.12)} ${Math.round(s * 0.12)} l ${Math.round(s * 0.14)} ${Math.round(-s * 0.12)} l ${Math.round(s * 0.12)} ${Math.round(s * 0.1)}`,
    )
  }
  return e
}

function volcano(x, baseY, s, d, erupting = true) {
  let e = BLOB(pmap([[-1, 0], [-0.6, -0.5], [-0.3, -0.92], [-0.16, -1], [0.16, -1], [0.3, -0.92], [0.6, -0.5], [1, 0]], x, baseY, s))
  e += E(x, baseY - s * 0.98, s * 0.17, s * 0.05)
  if (erupting) {
    // lava tongue hugging the slope, starting at the crater rim
    e += P(
      `M ${Math.round(x - s * 0.15)} ${Math.round(baseY - s * 0.96)} Q ${Math.round(x - s * 0.32)} ${Math.round(baseY - s * 0.7)} ${Math.round(x - s * 0.3)} ${Math.round(baseY - s * 0.52)} Q ${Math.round(x - s * 0.28)} ${Math.round(baseY - s * 0.38)} ${Math.round(x - s * 0.42)} ${Math.round(baseY - s * 0.26)} Q ${Math.round(x - s * 0.3)} ${Math.round(baseY - s * 0.2)} ${Math.round(x - s * 0.22)} ${Math.round(baseY - s * 0.32)} Q ${Math.round(x - s * 0.16)} ${Math.round(baseY - s * 0.45)} ${Math.round(x - s * 0.18)} ${Math.round(baseY - s * 0.6)} Q ${Math.round(x - s * 0.2)} ${Math.round(baseY - s * 0.8)} ${Math.round(x - s * 0.05)} ${Math.round(baseY - s * 0.94)} Z`,
    )
    e += cloudEl(x, baseY - s * 1.28, s * 0.32, 4) + cloudEl(x + s * 0.34, baseY - s * 1.44, s * 0.22, 3)
    if (d >= 2) e += C(x - s * 0.48, baseY - s * 1.28, s * 0.05) + C(x + s * 0.58, baseY - s * 1.2, s * 0.04) + LN(x - s * 0.48, baseY - s * 1.2, x - s * 0.43, baseY - s * 1.12)
  }
  if (d === 3) e += OPEN(`M ${Math.round(x + s * 0.15)} ${Math.round(baseY - s * 0.6)} Q ${Math.round(x + s * 0.3)} ${Math.round(baseY - s * 0.52)} ${Math.round(x + s * 0.45)} ${Math.round(baseY - s * 0.56)}`) + OPEN(`M ${Math.round(x + s * 0.3)} ${Math.round(baseY - s * 0.35)} Q ${Math.round(x + s * 0.5)} ${Math.round(baseY - s * 0.28)} ${Math.round(x + s * 0.65)} ${Math.round(baseY - s * 0.32)}`)
  return e
}

function palm(x, baseY, s, d, flip = 1) {
  let e = P(
    `M ${Math.round(x - s * 0.06)} ${Math.round(baseY)} Q ${Math.round(x - s * 0.02 + 0.12 * s * flip)} ${Math.round(baseY - s * 0.55)} ${Math.round(x + 0.2 * s * flip)} ${Math.round(baseY - s * 1.0)} l ${Math.round(0.1 * s * flip)} ${Math.round(s * 0.04)} Q ${Math.round(x + 0.12 * s * flip)} ${Math.round(baseY - s * 0.5)} ${Math.round(x + s * 0.08)} ${Math.round(baseY)} Z`,
  )
  const tx = x + 0.25 * s * flip
  const ty = baseY - s * 1.0
  // fronds radiate FROM the trunk top: inner tip anchored at (tx, ty)
  for (const aDeg of [-170, -135, -95, -50, -15]) {
    const a = (aDeg * Math.PI) / 180
    const lx = tx + Math.cos(a) * s * 0.34 * flip
    const ly = ty + Math.sin(a) * s * 0.26
    e += E(lx, ly, s * 0.34, s * 0.1, {
      transform: `rotate(${Math.round((Math.atan2(ly - ty, lx - tx) * 180) / Math.PI)} ${Math.round(lx)} ${Math.round(ly)})`,
    })
  }
  if (d >= 2) for (let i = 1; i <= 3; i++) LN(x - s * 0.05 + 0.055 * s * flip * i, baseY - s * 0.22 * i, x + s * 0.09 + 0.05 * s * flip * i, baseY - s * 0.24 * i)
  if (d >= 2) e += LN(x - s * 0.02, baseY - s * 0.25, x + s * 0.1, baseY - s * 0.27) + LN(x + s * 0.02, baseY - s * 0.5, x + s * 0.14, baseY - s * 0.52)
  if (d === 3) e += C(tx - 0.07 * s, ty + 0.14 * s, s * 0.06) + C(tx + 0.07 * s, ty + 0.16 * s, s * 0.055)
  return e
}

function fern(x, baseY, s, blades = 5) {
  let e = ''
  for (let i = 0; i < blades; i++) {
    const t = (i / (blades - 1) - 0.5) * 2
    const tipX = x + t * s * 0.75
    const tipY = baseY - s * (1 - Math.abs(t) * 0.35)
    e += P(`M ${Math.round(x)} ${Math.round(baseY)} Q ${Math.round(x + t * s * 0.1)} ${Math.round(baseY - s * 0.55)} ${Math.round(tipX)} ${Math.round(tipY)} Q ${Math.round(x + t * s * 0.45)} ${Math.round(baseY - s * 0.4)} ${Math.round(x)} ${Math.round(baseY)} Z`)
  }
  return e
}

function boneEl(x, y, s, rot = 0) {
  const g = (body) => el('g', { transform: `rotate(${rot} ${Math.round(x)} ${Math.round(y)})` }, body)
  return g(
    R(x - s * 0.5, y - s * 0.09, s, s * 0.18, s * 0.09) +
      C(x - s * 0.5, y - s * 0.12, s * 0.13) + C(x - s * 0.5, y + s * 0.12, s * 0.13) +
      C(x + s * 0.5, y - s * 0.12, s * 0.13) + C(x + s * 0.5, y + s * 0.12, s * 0.13),
  )
}


/** fill the sky: extra clouds, star clusters, distant pterodactyls gliding */
function skyExtras(ctx, rng, d, night) {
  const slots = shuffled(rng, [500, 880, 1280, 1580])
  let si = 0
  for (let i = 0; i < (d === 1 ? 1 : 2); i++) add(ctx, cloudEl(slots[si++], ri(rng, 130, 270), ri(rng, 80, 130), ri(rng, 3, 5)), null)
  if (night) {
    for (let i = 0; i < ri(rng, 3, 5); i++) {
      add(ctx, starEl(slots[si % slots.length] + ri(rng, -140, 140), ri(rng, 90, 340), ri(rng, 16, 30)), null)
      si++
    }
  } else if (chance(rng, 0.55)) {
    const px = pick(rng, [460, 1150])
    add(ctx, ptero(px, ri(rng, 170, 260), ri(rng, 95, 130), 1, chance(rng, 0.5) ? 1 : -1, 0), null)
    if (d >= 2) add(ctx, ptero(px + ri(rng, 180, 260), ri(rng, 260, 330), ri(rng, 70, 90), 1, chance(rng, 0.5) ? 1 : -1, 0.2), null)
  }
}

/** subdivide the ground strip: contours, ferns, rocks, grass, flowers */
function dressGround(ctx, rng, gy, d) {
  const strip = H - gy
  if (strip < 140) return
  add(ctx, CURVE([[ri(rng, 60, 200), gy + strip * 0.45], [ri(rng, 450, 650), gy + strip * 0.3], [ri(rng, 820, 1000), gy + strip * 0.45]]), null)
  add(ctx, CURVE([[ri(rng, 1150, 1350), gy + strip * 0.62], [ri(rng, 1500, 1650), gy + strip * 0.48], [ri(rng, 1850, 2000), gy + strip * 0.62]]), null)
  const spots = shuffled(rng, [180, 620, 1060, 1480, 1900])
  add(ctx, fern(spots[0], gy + strip * 0.75, ri(rng, 110, 150)), null)
  add(ctx, rockEl(rng, spots[1], gy + strip * 0.8, ri(rng, 55, 80)), null)
  if (d >= 2) {
    add(ctx, grassTuft(spots[2], gy + strip * 0.85, ri(rng, 55, 75)) + flowerEl(spots[3], gy + strip * 0.8, ri(rng, 44, 56)), null)
    for (let i = 0; i < 3; i++) add(ctx, C(ri(rng, 150, 1900), H - ri(rng, 40, 100), ri(rng, 13, 24)), null)
  }
  if (d === 3) add(ctx, fern(spots[4], gy + strip * 0.7, ri(rng, 100, 130)) + grassTuft(ri(rng, 800, 1200), gy + strip * 0.9, 60), null)
}

function ground2(ctx, rng, gy, d) {
  ground(ctx, rng, gy)
  dressGround(ctx, rng, gy, d)
}


/** lily pad: ellipse with a slim notch wedge; optional blossom */
function lilyPad(rng, x, y, s, flower = false) {
  let e = E(x, y, s, s * 0.36)
  e += LN(x, y, x + s * 0.88, y - s * 0.1) + LN(x, y, x + s * 0.74, y + s * 0.2)
  if (flower) {
    for (let i = 0; i < 5; i++) {
      const a = (Math.PI * 2 * i) / 5 - Math.PI / 2
      e += E(x - s * 0.34 + Math.cos(a) * s * 0.17, y - s * 0.22 + Math.sin(a) * s * 0.12, s * 0.13, s * 0.08, {
        transform: `rotate(${Math.round((a * 180) / Math.PI)} ${Math.round(x - s * 0.34 + Math.cos(a) * s * 0.17)} ${Math.round(y - s * 0.22 + Math.sin(a) * s * 0.12)})`,
      })
    }
    e += C(x - s * 0.34, y - s * 0.22, s * 0.07)
  }
  return e
}

// ---------------- scenes ----------------

function base(rng, d, v, opts = {}) {
  const ctx = makeCtx()
  const night = opts.night ?? [false, false, true, false, false, true, false][v % 7]
  sky(ctx, rng, {
    mode: night ? 'moon' : 'sun',
    clouds: ri(rng, 1, d === 1 ? 2 : 3),
    stars: night ? ri(rng, 3, 6) : 0,
    maxY: opts.skyMax ?? 430,
  })
  skyExtras(ctx, rng, d, night)
  return { ctx, night }
}

const SCENES = [
  {
    id: 'trex-volcano',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1170, 1230)
      const flip = v % 2 ? -1 : 1
      add(ctx, volcano(flip === 1 ? 1620 : 430, gy + 6, ri(rng, 520, 600), d, v % 3 !== 2), [flip === 1 ? 1050 : 0, gy - 920, 1050, 940])
      ground2(ctx, rng, gy, d)
      const ts = ri(rng, 660, 740)
      add(ctx, trex(flip === 1 ? 760 : W - 760, gy + 8, ts, d, flip, v % 3 !== 1), [760 - ts, gy - ts * 1.2, ts * 2.2, ts * 1.25])
      add(ctx, palm(flip === 1 ? 200 : W - 200, gy + 14, ri(rng, 380, 440), d, flip), [40, gy - 640, 340, 660])
      if (d >= 2) add(ctx, fern(flip === 1 ? 1200 : W - 1200, gy + 110, 150), null)
      if (d === 3) add(ctx, rockEl(rng, 1024, gy + 170, 90) + fern(flip === 1 ? 430 : W - 430, gy + 160, 120) + grassTuft(1800, gy + 150, 80), null)
      return { ...ctx, alt: `A roaring T-rex near ${v % 3 !== 2 ? 'an erupting' : 'a sleeping'} volcano${night ? ' at night' : ''}` }
    },
  },
  {
    id: 'triceratops-family',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1150, 1210)
      hills(ctx, rng, gy, 2)
      ground2(ctx, rng, gy, d)
      const flip = v % 2 ? -1 : 1
      const ts = ri(rng, 600, 670)
      add(ctx, triceratops(flip === 1 ? 820 : W - 820, gy + 8, ts, d, flip), [820 - ts, gy - ts * 0.95, ts * 2, ts])
      const n = d === 1 ? 1 : 2
      for (let i = 0; i < n; i++) {
        const bs = ts * 0.45
        const bx = (flip === 1 ? 1460 : W - 1460) + i * 320 * flip
        add(ctx, triceratops(bx, gy + 20, bs, Math.min(d, 2), -flip), [bx - bs, gy - bs, bs * 2, bs * 1.05])
      }
      add(ctx, palm(flip === 1 ? 180 : W - 180, gy + 10, ri(rng, 360, 420), d, flip), [30, gy - 610, 330, 630])
      if (d >= 2) add(ctx, fern(500, gy + 130, 140) + fern(1600, gy + 150, 130), null)
      if (d === 3) add(ctx, flowerEl(1100, gy + 190, 60) + flowerEl(300, gy + 170, 55) + grassTuft(1900, gy + 140, 75), null)
      return { ...ctx, alt: `A triceratops parent with ${n === 1 ? 'a baby' : 'two babies'}${night ? ' under the stars' : ' in the meadow'}` }
    },
  },
  {
    id: 'longneck-lake',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = 1120
      // mountain backdrop
      add(ctx, POLY([[100, gy], [460, 560], [820, gy]]) + POLY([[640, gy], [1000, 680], [1360, gy]]), [100, 560, 1260, gy - 560])
      if (d >= 2) add(ctx, POLY([[380, 760], [460, 560], [540, 760]]) + POLY([[920, 840], [1000, 680], [1080, 840]]), null)
      ground2(ctx, rng, gy, d)
      add(ctx, E(1024, 1310, 740, 180), [284, 1130, 1480, 360]) // lake
      const flip = v % 2 ? -1 : 1
      const ls = ri(rng, 540, 600)
      add(ctx, longneck(flip === 1 ? 700 : W - 700, gy + 60, ls, d, flip), [700 - ls, gy - ls * 1.5, ls * 2, ls * 1.6])
      if (d >= 2) {
        const l2 = ls * 0.6
        add(ctx, longneck(flip === 1 ? 1500 : W - 1500, gy + 40, l2, 1, -flip, 0.1), [1500 - l2, gy - l2 * 1.5, l2 * 2, l2 * 1.55])
      }
      // lily pads with blossoms + ripple arcs
      const pads = d === 1 ? 2 : d === 2 ? 3 : 5
      for (let i = 0; i < pads; i++) {
        const px = 500 + i * (1050 / Math.max(pads - 1, 1))
        const py = 1285 + (i % 2) * 75
        add(ctx, lilyPad(rng, px, py, ri(rng, 75, 110), i % 2 === 0), null)
      }
      add(ctx, CURVE([[560, 1395], [740, 1430], [920, 1395]]) + CURVE([[1150, 1420], [1330, 1385], [1500, 1420]]), null)
      if (d >= 2) add(ctx, CURVE([[400, 1230], [540, 1260], [680, 1230]]), null)
      if (d === 3) add(ctx, fern(240, gy + 100, 140) + fern(1830, gy + 120, 150) + rockEl(rng, 1700, 1380, 60), null)
      return { ...ctx, alt: `A long-neck dinosaur${d >= 2 ? ' and a young one' : ''} by a mountain lake with lily pads${night ? ' at dusk' : ''}` }
    },
  },
  {
    id: 'raptor-chase',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1180, 1240)
      hills(ctx, rng, gy, 1)
      ground2(ctx, rng, gy, d)
      const flip = v % 2 ? -1 : 1
      const rs = ri(rng, 520, 580)
      add(ctx, raptor(flip === 1 ? 1300 : W - 1300, gy + 8, rs, d, flip), [1300 - rs * 1.6, gy - rs, rs * 3, rs * 1.05])
      if (d >= 2) {
        const r2 = rs * 0.8
        add(ctx, raptor(flip === 1 ? 560 : W - 560, gy + 20, r2, Math.min(d, 2), flip), [560 - r2 * 1.6, gy - r2, r2 * 3, r2 * 1.05])
      } else {
        add(ctx, fern(flip === 1 ? 500 : W - 500, gy + 60, 170), null)
      }
      // butterfly being chased
      const bx = flip === 1 ? 1760 : W - 1760
      add(ctx, E(bx, gy - 520, 12, 40) + E(bx - 42, gy - 545, 38, 26) + E(bx + 42, gy - 545, 38, 26) + E(bx - 34, gy - 495, 30, 20) + E(bx + 34, gy - 495, 30, 20), null)
      add(ctx, palm(flip === 1 ? 180 : W - 180, gy + 12, ri(rng, 370, 430), d, flip), [30, gy - 620, 330, 640])
      if (d === 3) add(ctx, grassTuft(900, gy + 150, 85) + grassTuft(1500, gy + 170, 75) + rockEl(rng, 350, gy + 160, 80), null)
      return { ...ctx, alt: `${d >= 2 ? 'Two raptors race' : 'A raptor races'} after a butterfly${night ? ' in the evening' : ''}` }
    },
  },
  {
    id: 'nest-hatching',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1130, 1190)
      hills(ctx, rng, gy, 1)
      ground2(ctx, rng, gy, d)
      const flip = v % 2 ? -1 : 1
      // mama looking over the nest
      const ms = ri(rng, 520, 570)
      add(ctx, longneck(flip === 1 ? 560 : W - 560, gy + 10, ms, d, flip, 0.15), [560 - ms, gy - ms * 1.5, ms * 2, ms * 1.6])
      // big nest: eggs stand tall, the front of the nest bowl covers their bases
      const nx = flip === 1 ? 1330 : W - 1330
      add(ctx, E(nx, gy - 40, 400, 66), [nx - 430, gy - 120, 860, 340]) // back rim
      const eggs = d === 1 ? 2 : 3
      for (let i = 0; i < eggs; i++) add(ctx, eggEl(nx - 195 + i * (390 / Math.max(eggs - 1, 1)), gy + 20, 215, i === 1), null)
      add(
        ctx,
        P(
          `M ${nx - 380} ${gy - 30} Q ${nx - 200} ${gy + 20} ${nx} ${gy + 10} Q ${nx + 200} ${gy} ${nx + 380} ${gy - 30} ` +
            `Q ${nx + 360} ${gy + 150} ${nx + 150} ${gy + 185} Q ${nx} ${gy + 200} ${nx - 150} ${gy + 185} Q ${nx - 360} ${gy + 150} ${nx - 380} ${gy - 30} Z`,
        ),
        null,
      )
      if (d >= 2) for (let i = 0; i < 6; i++) add(ctx, LN(nx - 280 + i * 112, gy + 40 + (i % 2) * 40, nx - 220 + i * 112, gy + 90 + (i % 2) * 30), null)
      add(ctx, babyDino(nx - 700 * flip, gy + 200, 370, d, flip), [nx - 700 * flip - 330, gy - 200, 660, 410])
      if (d >= 2) add(ctx, fern(nx + 460 * flip, gy + 140, 140), null)
      if (d === 3) add(ctx, flowerEl(200, gy + 160, 55) + grassTuft(1900, gy + 150, 80) + rockEl(rng, 980, gy + 190, 70), null)
      return { ...ctx, alt: `A baby dinosaur hatching in a nest of ${eggs} eggs while mama watches${night ? ' at night' : ''}` }
    },
  },
  {
    id: 'ptero-sky',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v, { skyMax: 300 })
      const flip = v % 2 ? -1 : 1
      // stepped mesa cliffs with ledge lines and plants on top
      add(ctx, POLY([[0, H], [0, 620], [160, 585], [195, 730], [340, 705], [385, H]]), [0, 585, 390, H - 585])
      add(ctx, POLY([[W, H], [W, 540], [W - 190, 505], [W - 235, 665], [W - 385, 640], [W - 430, H]]), [W - 430, 505, 430, H - 505])
      add(ctx, fern(90, 615, 110) + fern(W - 100, 535, 110), null)
      if (d >= 2) {
        add(ctx, LN(30, 900, 330, 930) + LN(W - 60, 850, W - 360, 880) + LN(55, 1150, 350, 1175) + LN(W - 80, 1120, W - 390, 1145), null)
        add(ctx, rockEl(rng, 250, 740, 55) + rockEl(rng, W - 300, 680, 55), null)
      }
      const gy = 1310
      ground2(ctx, rng, gy, d)
      // soaring pterodactyls
      const n = d === 1 ? 2 : 3
      const spots = [[1024, 560, 540], [590, 950, 390], [1470, 900, 350]]
      for (let i = 0; i < n; i++) {
        const [px, py, ps] = spots[i]
        add(ctx, ptero(px, py, ps, d, i % 2 ? -flip : flip, i === 2 ? 0.4 : 0), [px - ps * 1.15, py - ps * 0.55, ps * 2.3, ps * 0.9])
      }
      // nest with eggs on the right ledge
      if (d >= 2) {
        const nx2 = W - 310
        add(ctx, E(nx2, 652, 95, 26) + P(`M ${nx2 - 95} 650 Q ${nx2} 715 ${nx2 + 95} 650 L ${nx2 + 78} 700 Q ${nx2} 745 ${nx2 - 78} 700 Z`), null)
        add(ctx, E(nx2 - 30, 640, 24, 30) + E(nx2 + 26, 638, 24, 30), null)
      }
      add(ctx, palm(530, gy + 20, ri(rng, 300, 350), d, 1), [400, gy - 520, 300, 540])
      return { ...ctx, alt: `${n === 2 ? 'Two pterodactyls soar' : 'Three pterodactyls soar'} between tall mesa cliffs${night ? ' under the moon' : ''}` }
    },
  },
  {
    id: 'stego-meadow',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1160, 1220)
      hills(ctx, rng, gy, 2)
      ground2(ctx, rng, gy, d)
      const flip = v % 2 ? -1 : 1
      const ss = ri(rng, 580, 660)
      add(ctx, stego(flip === 1 ? 980 : W - 980, gy + 8, ss, d, flip), [980 - ss * 1.2, gy - ss * 0.75, ss * 2.4, ss * 0.8])
      if (d >= 2) {
        const bx = flip === 1 ? 1750 : W - 1750
        add(ctx, E(bx, gy - 420, 10, 34) + E(bx - 36, gy - 442, 32, 22) + E(bx + 36, gy - 442, 32, 22) + E(bx - 28, gy - 400, 26, 17) + E(bx + 28, gy - 400, 26, 17), null)
      }
      const nF = d === 1 ? 2 : d === 2 ? 4 : 6
      for (let i = 0; i < nF; i++) add(ctx, flowerEl(180 + i * (1700 / Math.max(nF - 1, 1)), gy + ri(rng, 120, 200), ri(rng, 48, 62)), null)
      add(ctx, palm(flip === 1 ? 200 : W - 200, gy + 10, ri(rng, 350, 410), d, flip), [50, gy - 600, 330, 620])
      if (d === 3) add(ctx, grassTuft(700, gy + 150, 80) + grassTuft(1300, gy + 170, 70) + fern(1850, gy + 130, 130), null)
      return { ...ctx, alt: `A stegosaurus grazing in a flower meadow${d >= 2 ? ' with a butterfly' : ''}${night ? ' at dusk' : ''}` }
    },
  },
  {
    id: 'fossil-dig',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = 980
      hills(ctx, rng, gy, 2)
      ground2(ctx, rng, gy, d)
      // wide dig pit
      add(ctx, P(`M 280 ${gy + 70} Q 1024 ${gy - 60} 1770 ${gy + 70} L 1700 1465 Q 1024 1530 350 1465 Z`), [280, gy - 60, 1490, 560])
      if (d >= 2) {
        // strata lines on the pit walls
        add(ctx, CURVE([[340, 1180], [500, 1160], [650, 1185]]) + CURVE([[1400, 1200], [1560, 1175], [1700, 1200]]), null)
        if (d === 3) add(ctx, CURVE([[330, 1320], [480, 1300], [620, 1325]]) + CURVE([[1430, 1340], [1580, 1315], [1700, 1340]]), null)
      }
      // big fossil skeleton: skull, bony spine, deep rib pairs, tail bones
      const sy = 1270
      add(ctx, CURVE([[700, sy], [980, sy - 85], [1280, sy - 60], [1520, sy + 25]]), null)
      const verts = d === 1 ? 6 : d === 2 ? 8 : 10
      for (let i = 0; i < verts; i++) {
        const t = (i + 0.5) / verts
        const vx = 700 + (1520 - 700) * t
        const vy = sy - 85 * Math.sin(Math.PI * t * 0.9) + 3
        add(ctx, LN(vx, vy - 26, vx, vy + 26), null)
      }
      const ribs = d === 1 ? 3 : d === 2 ? 4 : 5
      for (let i = 0; i < ribs; i++) {
        const t = (i + 0.6) / (ribs + 1)
        const rx2 = 750 + (1340 - 750) * t
        const ry2 = sy - 80 * Math.sin(Math.PI * t) + 10
        add(ctx, OPEN(`M ${Math.round(rx2)} ${Math.round(ry2)} a 105 130 0 0 1 ${-52} ${175}`), null)
        add(ctx, OPEN(`M ${Math.round(rx2 + 42)} ${Math.round(ry2)} a 105 130 0 0 1 ${-52} ${175}`), null)
      }
      // skull with eye socket, nasal opening, zigzag teeth
      add(
        ctx,
        P(`M 690 ${sy - 75} Q 590 ${sy - 100} 500 ${sy - 60} Q 420 ${sy - 10} 425 ${sy + 55} L 600 ${sy + 80} Q 700 ${sy + 55} 700 ${sy - 10} Z`) +
          C(545, sy - 25, 34, { fill: 'none' }) +
          E(470, sy + 5, 16, 22, { fill: 'none' }) +
          OPEN(`M 450 ${sy + 58} l 28 -22 l 28 22 l 28 -22 l 28 22 l 28 -22`),
        null,
      )
      add(ctx, boneEl(1610, 1380, 190, 24) + (d >= 2 ? boneEl(860, 1430, 160, -16) : ''), null)
      if (d === 3) add(ctx, C(1480, sy + 70, 20) + C(1530, sy + 85, 16) + C(1575, sy + 70, 13), null) // tail-tip bones
      // tools, rocks, and footprints on the rim
      const flip = v % 2 ? -1 : 1
      add(ctx, R(234, gy - 300, 24, 260, 8) + R(214, gy - 322, 64, 28, 12) + P(`M 208 ${gy - 40} L 284 ${gy - 40} L 272 ${gy + 46} Q 246 ${gy + 62} 220 ${gy + 46} Z`), null)
      add(ctx, R(1790, gy - 120, 160, 130, 14) + E(1870, gy - 120, 80, 22) + OPEN(`M 1800 ${gy - 126} a 70 70 0 0 1 140 0`), null)
      if (d >= 2) add(ctx, R(1660, gy - 56, 110, 26, 12, { transform: `rotate(-20 1715 ${gy - 43})` }) + LN(1750, gy - 90, 1762, gy - 60) + LN(1770, gy - 86, 1780, gy - 58) + LN(1788, gy - 80, 1796, gy - 55), null) // brush
      add(ctx, rockEl(rng, flip === 1 ? 470 : 1580, gy + 10, 90) + rockEl(rng, 1080, gy - 30, 62), null)
      // dino footprints walking across the foreground
      for (let i = 0; i < 3; i++) {
        const fx2 = 420 + i * 240
        const fy2 = 1490 + (i % 2) * 18
        add(ctx, E(fx2, fy2, 42, 30) + E(fx2 - 30, fy2 - 38, 13, 20) + E(fx2, fy2 - 44, 13, 22) + E(fx2 + 30, fy2 - 38, 13, 20), null)
      }
      return { ...ctx, alt: `A fossil dig uncovering a big dinosaur skeleton, with shovel, pail, and footprints${night ? ' at sundown' : ''}` }
    },
  },
  {
    id: 'dino-parade',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1200, 1250)
      hills(ctx, rng, gy, 1)
      ground2(ctx, rng, gy, d)
      const flip = v % 2 ? -1 : 1
      const order = v % 3
      const lineup = [
        [trex, 0.92, true],
        [stego, 1.0, false],
        [triceratops, 0.95, false],
      ]
      const picked = [lineup[order], lineup[(order + 1) % 3], lineup[(order + 2) % 3]].slice(0, d === 1 ? 2 : 3)
      const xs = picked.length === 2 ? [700, 1400] : [420, 1080, 1700]
      for (let i = 0; i < picked.length; i++) {
        const [fig, scale] = picked[i]
        const s = ri(rng, 390, 440) * scale
        const px = flip === 1 ? xs[i] : W - xs[i]
        add(ctx, fig(px, gy + 10, s, Math.min(d, i === 1 ? 3 : 2), flip, false), [px - s * 1.2, gy - s * 1.2, s * 2.4, s * 1.25])
      }
      if (d >= 2) add(ctx, fern(flip === 1 ? 150 : W - 150, gy + 100, 150) + fern(1024, gy + 150, 120), null)
      if (d === 3) add(ctx, flowerEl(300, gy + 190, 55) + flowerEl(1900, gy + 170, 55), null)
      return { ...ctx, alt: `A parade of ${picked.length} dinosaurs marching together${night ? ' at night' : ''}` }
    },
  },
  {
    id: 'swamp',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = 1100
      hills(ctx, rng, gy, 1)
      ground2(ctx, rng, gy, d)
      add(ctx, E(1024, 1300, 800, 190), [224, 1110, 1600, 380]) // swamp pond
      const flip = v % 2 ? -1 : 1
      const ls = ri(rng, 490, 550)
      add(ctx, longneck(flip === 1 ? 900 : W - 900, 1310, ls, d, flip, 0.08), [900 - ls, 1310 - ls * 1.5, ls * 2, ls * 1.55])
      // reeds
      const nR = d === 1 ? 3 : d === 2 ? 5 : 7
      for (let i = 0; i < nR; i++) {
        const rx2 = 300 + i * (1450 / Math.max(nR - 1, 1))
        const rh = ri(rng, 160, 260)
        add(ctx, LN(rx2, 1260, rx2, 1260 - rh) + E(rx2, 1260 - rh - 30, 16, 42), null)
      }
      // dragonfly
      const dx2 = flip === 1 ? 1600 : 450
      add(ctx, E(dx2, 900, 10, 42) + C(dx2, 845, 16) + E(dx2 - 48, 870, 44, 14) + E(dx2 + 48, 870, 44, 14) + E(dx2 - 40, 898, 36, 11) + E(dx2 + 40, 898, 36, 11), null)
      add(ctx, palm(flip === 1 ? 180 : W - 180, gy + 16, ri(rng, 360, 420), d, flip), [30, gy - 610, 330, 630])
      if (d >= 2) for (let i = 0; i < 3; i++) add(ctx, lilyPad(rng, 560 + i * 420, 1355 + (i % 2) * 40, ri(rng, 70, 100), i === 1), null)
      add(ctx, CURVE([[500, 1420], [680, 1450], [860, 1420]]) + CURVE([[1200, 1440], [1380, 1410], [1550, 1440]]), null)
      if (d === 3) add(ctx, C(1300, 1250, 22) + C(1360, 1220, 16) + CURVE([[500, 1400], [700, 1430], [900, 1400]]), null)
      return { ...ctx, alt: `A long-neck wading in a swamp with reeds and a dragonfly${night ? ' at dusk' : ''}` }
    },
  },
  {
    id: 'cave-bones',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v, { night: v % 2 === 0, skyMax: 300 })
      const gy = 1240
      ground2(ctx, rng, gy, d)
      // cave hill with arched mouth
      const cx = v % 2 ? 1250 : 800
      add(ctx, BLOB(pmap([[-1.1, 0], [-0.8, -0.72], [-0.3, -1.05], [0.3, -1.05], [0.8, -0.72], [1.1, 0]], cx, gy + 10, 650)), [cx - 715, gy - 690, 1430, 700])
      add(ctx, P(`M ${cx - 300} ${gy + 6} L ${cx - 300} ${gy - 230} A 300 265 0 0 1 ${cx + 300} ${gy - 230} L ${cx + 300} ${gy + 6} Z`), null)
      const nSt = d === 1 ? 3 : d === 2 ? 4 : 6
      add(ctx, triRow(cx - 265, gy - 405, 530, 105, nSt, 1), null) // stalactites
      // baby dino peeking from the cave
      add(ctx, babyDino(cx + 60, gy + 4, 290, d, v % 2 ? -1 : 1), [cx - 170, gy - 230, 460, 240])
      // bones scattered
      add(ctx, boneEl(cx - 620, gy + 120, 200, -14) + boneEl(cx + 560, gy + 150, 170, 20), null)
      if (d >= 2) add(ctx, boneEl(cx - 450, gy + 200, 130, 30) + CURVE([[cx + 420, gy + 60], [cx + 500, gy + 40], [cx + 560, gy + 60]]), null)
      add(ctx, palm(v % 2 ? 220 : 1820, gy + 14, ri(rng, 360, 420), d, v % 2 ? 1 : -1), [80, gy - 610, 330, 630])
      if (d === 3) add(ctx, rockEl(rng, cx - 350, gy + 70, 80) + rockEl(rng, cx + 350, gy + 90, 65) + grassTuft(150, gy + 140, 80), null)
      return { ...ctx, alt: `A baby dinosaur peeking out of a bone cave${night ? ' at night' : ''}` }
    },
  },
  {
    id: 'baby-butterfly',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1180, 1240)
      hills(ctx, rng, gy, d >= 2 ? 2 : 1)
      ground2(ctx, rng, gy, d)
      const flip = v % 2 ? -1 : 1
      const bs = ri(rng, 520, 580)
      add(ctx, babyDino(flip === 1 ? 950 : W - 950, gy + 10, bs, d, flip), [950 - bs * 0.9, gy - bs * 1.05, bs * 1.9, bs * 1.1])
      // big butterfly it is watching
      const bx = (flip === 1 ? 950 : W - 950) + flip * bs * 1.0
      const by = gy - bs * 1.15
      add(ctx, E(bx, by, 16, 56) + C(bx, by - 72, 22) + E(bx - 58, by - 34, 52, 36) + E(bx + 58, by - 34, 52, 36) + E(bx - 46, by + 32, 40, 28) + E(bx + 46, by + 32, 40, 28), [bx - 115, by - 100, 230, 170])
      if (d >= 2) add(ctx, C(bx - 58, by - 34, 16) + C(bx + 58, by - 34, 16), null)
      // broken eggshell halves
      const ex = flip === 1 ? 420 : W - 420
      add(ctx, P(`M ${ex - 130} ${gy + 40} A 130 150 0 0 1 ${ex + 130} ${gy + 40} l -40 -44 l -45 40 l -45 -40 l -45 40 Z`, { transform: `rotate(180 ${ex} ${gy - 20})` }), null)
      add(ctx, P(`M ${ex + 220} ${gy + 70} A 110 95 0 0 1 ${ex + 440} ${gy + 70} l -36 -36 l -38 32 l -38 -32 l -36 36 Z`), null)
      const nF = d === 1 ? 2 : d === 2 ? 4 : 5
      for (let i = 0; i < nF; i++) add(ctx, flowerEl(200 + i * (1650 / Math.max(nF - 1, 1)), gy + ri(rng, 110, 190), ri(rng, 46, 60)), null)
      if (d >= 2) add(ctx, fern(flip === 1 ? 1750 : 300, gy + 110, 150), null)
      if (d === 3) add(ctx, grassTuft(700, gy + 160, 75) + rockEl(rng, 1550, gy + 150, 70), null)
      return { ...ctx, alt: `A hatchling dinosaur meeting a butterfly by its eggshell${night ? ' in the evening' : ''}` }
    },
  },
]

export default {
  id: 'dinosaurs',
  contentVersion: '2026.12.3',
  geoMotifs: ['dino', 'egg', 'paw', 'tree', 'leaf', 'sun'],
  scenes: SCENES,
}
