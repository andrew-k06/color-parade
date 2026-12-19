// Halloween — friendly-spooky scene module. No scary imagery (PRD 7.4):
// smiling pumpkins, cheerful ghosts, cute bats. Curve-based figures with
// buried attachment bases; layered sky / background / subjects / foreground.

import {
  W, H, el, makeCtx, add, sky, hills, ground, ri, rf, pick, chance,
  C, E, R, P, POLY, LN, OPEN, TRI, DOT, BLOB, CURVE, pmap, spiralD,
  halfDiscRow, triRow, starEl, moonEl, sunEl, cloudEl, grassTuft, rockEl, fenceRun, flowerEl,
} from '../lib.mjs'

const r0 = (n) => Math.round(n)
const mirror = (x, body) => el('g', { transform: `translate(${r0(2 * x)} 0) scale(-1 1)` }, body)

// ---------------- figures ----------------

/** classic ribbed pumpkin: nested lobes + curly stem; optional smiling jack face */
function pumpkin(x, baseY, s, d, { face = false, stem = true } = {}) {
  const cy = baseY - 0.42 * s
  let e = E(x, cy, 0.55 * s, 0.42 * s)
  e += E(x, cy, 0.36 * s, 0.42 * s) + E(x, cy, 0.16 * s, 0.42 * s)
  if (stem) {
    const top = cy - 0.42 * s
    e += P(
      `M ${r0(x - 0.07 * s)} ${r0(top + 0.02 * s)} Q ${r0(x - 0.12 * s)} ${r0(top - 0.16 * s)} ${r0(x + 0.0 * s)} ${r0(top - 0.2 * s)} ` +
        `L ${r0(x + 0.09 * s)} ${r0(top - 0.16 * s)} Q ${r0(x + 0.02 * s)} ${r0(top - 0.08 * s)} ${r0(x + 0.07 * s)} ${r0(top + 0.02 * s)} Z`,
    )
    if (d >= 2) e += OPEN(spiralD(x + 0.2 * s, top - 0.1 * s, 4, 0.07 * s, 1.4))
    if (d === 3) e += E(x - 0.2 * s, top - 0.06 * s, 0.1 * s, 0.045 * s, { transform: `rotate(-28 ${r0(x - 0.2 * s)} ${r0(top - 0.06 * s)})` })
  }
  if (face) {
    e += TRI(x - 0.28 * s, cy - 0.04 * s, x - 0.12 * s, cy - 0.04 * s, x - 0.2 * s, cy - 0.18 * s)
    e += TRI(x + 0.12 * s, cy - 0.04 * s, x + 0.28 * s, cy - 0.04 * s, x + 0.2 * s, cy - 0.18 * s)
    e += TRI(x - 0.04 * s, cy + 0.02 * s, x + 0.04 * s, cy + 0.02 * s, x, cy - 0.07 * s)
    e += P(`M ${r0(x - 0.26 * s)} ${r0(cy + 0.12 * s)} Q ${r0(x)} ${r0(cy + 0.3 * s)} ${r0(x + 0.26 * s)} ${r0(cy + 0.12 * s)} Q ${r0(x)} ${r0(cy + 0.4 * s)} ${r0(x - 0.26 * s)} ${r0(cy + 0.12 * s)} Z`)
    if (d >= 2) e += R(x - 0.1 * s, cy + 0.1 * s, 0.07 * s, 0.07 * s) // tooth notch
  }
  return e
}

/** cheerful ghost floating at y (bottom of hem); wavy hem, waving arm */
function ghost(x, y, s, d, { flip = 1 } = {}) {
  const hw = 0.42 * s
  let e = P(
    `M ${r0(x - hw)} ${r0(y)} Q ${r0(x - hw - 0.08 * s)} ${r0(y - 0.6 * s)} ${r0(x - 0.32 * s)} ${r0(y - 0.95 * s)} ` +
      `Q ${r0(x - 0.18 * s)} ${r0(y - 1.16 * s)} ${r0(x)} ${r0(y - 1.16 * s)} ` +
      `Q ${r0(x + 0.32 * s)} ${r0(y - 1.14 * s)} ${r0(x + hw)} ${r0(y - 0.5 * s)} L ${r0(x + hw)} ${r0(y)} ` +
      `a ${r0(hw / 3)} ${r0(0.12 * s)} 0 0 1 ${r0((-2 * hw) / 3)} 0 ` +
      `a ${r0(hw / 3)} ${r0(0.12 * s)} 0 0 1 ${r0((-2 * hw) / 3)} 0 ` +
      `a ${r0(hw / 3)} ${r0(0.12 * s)} 0 0 1 ${r0((-2 * hw) / 3)} 0 Z`,
  )
  // waving arm up + resting arm out
  e += BLOB(pmap([[0.3, -0.75], [0.52, -0.95], [0.6, -0.88], [0.4, -0.62]], x, y, s, flip))
  e += BLOB(pmap([[-0.32, -0.6], [-0.55, -0.5], [-0.52, -0.4], [-0.3, -0.45]], x, y, s, flip))
  e += DOT(x - 0.1 * s * flip, y - 0.88 * s, 0.035 * s) + DOT(x + 0.08 * s * flip, y - 0.88 * s, 0.035 * s)
  e += E(x - 0.01 * s * flip, y - 0.72 * s, 0.055 * s, 0.07 * s) // singing-o mouth
  if (d >= 2) e += E(x - 0.2 * s * flip, y - 0.76 * s, 0.05 * s, 0.03 * s) + E(x + 0.18 * s * flip, y - 0.76 * s, 0.05 * s, 0.03 * s)
  if (d === 3) e += LN(x - 0.14 * s, y - 0.1 * s, x - 0.12 * s, y - 0.3 * s) + LN(x + 0.14 * s, y - 0.1 * s, x + 0.12 * s, y - 0.3 * s)
  return e
}

/** sitting cat with curled tail; friendly face */
function cat(x, baseY, s, d, flipOut = 1) {
  const flip = 1 // drawn facing right; mirrored at the end
  const pt = (ux, uy) => `${r0(x + ux * s)} ${r0(baseY + uy * s)}`
  let e = ''
  // tail (base buried under haunch)
  e += P(
    `M ${pt(-0.3, -0.12)} Q ${pt(-0.62, -0.1)} ${pt(-0.72, -0.4)} Q ${pt(-0.76, -0.62)} ${pt(-0.6, -0.72)} ` +
      `Q ${pt(-0.52, -0.74)} ${pt(-0.5, -0.66)} Q ${pt(-0.62, -0.58)} ${pt(-0.58, -0.44)} Q ${pt(-0.5, -0.16)} ${pt(-0.26, -0.04)} Z`,
  )
  // haunch + body up to neck
  e += P(
    `M ${pt(-0.42, 0)} Q ${pt(-0.5, -0.42)} ${pt(-0.22, -0.58)} Q ${pt(0.05, -0.72)} ${pt(0.22, -0.68)} ` +
      `L ${pt(0.3, -0.2)} Q ${pt(0.3, -0.02)} ${pt(0.16, 0)} Z`,
  )
  // front legs + paws
  e += R(x + (0.04 * s - 0.05 * s) * flip, baseY - 0.42 * s, 0.1 * s, 0.42 * s, 0.04 * s)
  e += R(x + (0.2 * s - 0.05 * s) * flip, baseY - 0.4 * s, 0.1 * s, 0.4 * s, 0.04 * s)
  e += E(x + 0.04 * s * flip, baseY - 0.02 * s, 0.07 * s, 0.045 * s) + E(x + 0.2 * s * flip, baseY - 0.02 * s, 0.07 * s, 0.045 * s)
  // chest patch
  if (d >= 2) e += BLOB(pmap([[0.02, -0.55], [0.14, -0.6], [0.18, -0.4], [0.08, -0.32]], x, baseY, s, flip))
  // head + ears
  const hx = x + 0.18 * s * flip
  const hy = baseY - 0.88 * s
  e += TRI(hx - 0.2 * s * flip, hy - 0.08 * s, hx - 0.04 * s * flip, hy - 0.18 * s, hx - 0.22 * s * flip, hy - 0.32 * s)
  e += TRI(hx + 0.04 * s * flip, hy - 0.18 * s, hx + 0.2 * s * flip, hy - 0.1 * s, hx + 0.2 * s * flip, hy - 0.32 * s)
  if (d >= 2) e += TRI(hx - 0.16 * s * flip, hy - 0.13 * s, hx - 0.07 * s * flip, hy - 0.18 * s, hx - 0.16 * s * flip, hy - 0.25 * s)
  e += C(hx, hy, 0.23 * s)
  // face
  e += E(hx - 0.09 * s * flip, hy - 0.04 * s, 0.035 * s, 0.045 * s) + E(hx + 0.09 * s * flip, hy - 0.04 * s, 0.035 * s, 0.045 * s)
  e += DOT(hx - 0.09 * s * flip, hy - 0.04 * s, 0.016 * s) + DOT(hx + 0.09 * s * flip, hy - 0.04 * s, 0.016 * s)
  e += TRI(hx - 0.03 * s, hy + 0.05 * s, hx + 0.03 * s, hy + 0.05 * s, hx, hy + 0.1 * s)
  e += OPEN(`M ${r0(hx - 0.06 * s)} ${r0(hy + 0.13 * s)} q ${r0(0.06 * s)} ${r0(0.05 * s)} ${r0(0.12 * s)} 0`)
  for (const side of [-1, 1])
    for (let i = 0; i < (d === 1 ? 2 : 3); i++)
      e += OPEN(`M ${r0(hx + side * 0.2 * s)} ${r0(hy + (0.02 + i * 0.05) * s)} q ${r0(side * 0.14 * s)} ${r0((i - 1) * 0.02 * s)} ${r0(side * 0.22 * s)} ${r0((i - 1) * 0.045 * s)}`)
  if (d === 3) e += LN(x - 0.3 * s, baseY - 0.5 * s, x - 0.22 * s, baseY - 0.34 * s) + LN(x - 0.18 * s, baseY - 0.54 * s, x - 0.1 * s, baseY - 0.38 * s)
  return flipOut === 1 ? e : mirror(x, e)
}

/** friendly house; crooked roof, smiling door, shuttered + tiled windows */
function cuteHouse(x, baseY, s, d, { crooked = true, ghostInWindow = false } = {}) {
  const wTop = baseY - 1.0 * s
  let e = ''
  // chimney with ghost peeking
  e += R(x + 0.42 * s, wTop - 0.5 * s, 0.2 * s, 0.4 * s)
  if (ghostInWindow) e += ghost(x + 0.52 * s, wTop - 0.44 * s, 0.26 * s, 1)
  // crooked roof
  const peakL = crooked ? -0.25 * s : -0.45 * s
  e += POLY([[x - 0.92 * s, wTop], [x + 0.92 * s, wTop], [x + 0.4 * s, wTop - 0.6 * s], [x + peakL, wTop - 0.55 * s]])
  if (d >= 2) e += halfDiscRow(x - 0.8 * s, wTop - 0.05 * s, 1.6 * s, 8, -1)
  if (d === 3) e += halfDiscRow(x - 0.65 * s, wTop - 0.22 * s, 1.3 * s, 6, -1)
  // walls
  e += R(x - 0.75 * s, wTop, 1.5 * s, 1.0 * s)
  // round attic window with hub spokes
  const ax = x + 0.06 * s
  const ay = wTop - 0.26 * s
  e += C(ax, ay, 0.13 * s) + C(ax, ay, 0.03 * s)
  for (let i = 0; i < 4; i++) {
    const a = (Math.PI / 2) * i + Math.PI / 4
    e += LN(ax + Math.cos(a) * 0.03 * s, ay + Math.sin(a) * 0.03 * s, ax + Math.cos(a) * 0.13 * s, ay + Math.sin(a) * 0.13 * s)
  }
  // arched smiling door
  e += P(`M ${r0(x - 0.18 * s)} ${r0(baseY)} L ${r0(x - 0.18 * s)} ${r0(baseY - 0.42 * s)} A ${r0(0.18 * s)} ${r0(0.2 * s)} 0 0 1 ${r0(x + 0.18 * s)} ${r0(baseY - 0.42 * s)} L ${r0(x + 0.18 * s)} ${r0(baseY)} Z`)
  e += DOT(x + 0.1 * s, baseY - 0.26 * s, 0.022 * s)
  if (d >= 2) e += OPEN(`M ${r0(x - 0.08 * s)} ${r0(baseY - 0.44 * s)} q ${r0(0.08 * s)} ${r0(0.07 * s)} ${r0(0.16 * s)} 0`) + C(x, baseY - 0.52 * s, 0.02 * s) + C(x - 0.05 * s, baseY - 0.5 * s, 0.015 * s) + C(x + 0.05 * s, baseY - 0.5 * s, 0.015 * s)
  // tiled windows (closed cells, no crossing strokes)
  for (const wx of [x - 0.5 * s, x + 0.42 * s]) {
    const wy = wTop + 0.18 * s
    for (let cy2 = 0; cy2 < 2; cy2++) for (let cx2 = 0; cx2 < 2; cx2++) e += R(wx + cx2 * 0.11 * s, wy + cy2 * 0.11 * s, 0.11 * s, 0.11 * s)
    if (d >= 2) e += R(wx - 0.045 * s, wy + 0.24 * s, 0.31 * s, 0.05 * s, 0.02 * s) // sill
    if (d === 3) e += triRow(wx - 0.03 * s, wy - 0.045 * s, 0.28 * s, 0.07 * s, 3, -1) // awning
  }
  if (d === 3) e += R(x - 0.3 * s, baseY - 0.02 * s, 0.6 * s, 0.05 * s, 0.02 * s) + R(x - 0.38 * s, baseY + 0.03 * s, 0.76 * s, 0.05 * s, 0.02 * s) // steps
  return e
}

/** trick-or-treater; costumes: wizard | cat | pumpkin */
function kidC(x, baseY, s, d, { costume = 'wizard', flip = 1 } = {}) {
  const u = (pts) => pmap(pts, x, baseY, s, flip)
  let e = ''
  // boots
  e += R(x - 0.2 * s - 0.07 * s, baseY - 0.2 * s, 0.14 * s, 0.2 * s, 6) + R(x + 0.2 * s - 0.07 * s, baseY - 0.2 * s, 0.14 * s, 0.2 * s, 6)
  if (costume === 'wizard') e += BLOB(u([[-0.52, -0.82], [0.0, -0.95], [0.4, -0.78], [0.5, -0.1], [-0.6, -0.1]])) // cape behind
  // robe/coat
  e += BLOB(u([[-0.3, -0.18], [-0.34, -0.6], [-0.18, -0.88], [0.18, -0.88], [0.34, -0.6], [0.3, -0.18]]))
  if (costume === 'pumpkin') e += pumpkin(x, baseY - 0.16 * s, 0.75 * s, Math.min(d, 2), { face: d >= 2, stem: false })
  // arms: one holding candy bucket, one waving
  const sh = baseY - 0.76 * s
  e += BLOB(u([[0.18, -0.76], [0.42, -0.92], [0.48, -0.85], [0.26, -0.64]])) + C(x + 0.48 * s * flip, sh - 0.12 * s, 0.08 * s)
  e += BLOB(u([[-0.18, -0.76], [-0.38, -0.56], [-0.32, -0.48], [-0.12, -0.64]])) + C(x - 0.36 * s * flip, sh + 0.26 * s, 0.08 * s)
  // candy bucket
  const bx = x - 0.36 * s * flip
  const by = sh + 0.34 * s
  e += P(`M ${r0(bx - 0.17 * s)} ${r0(by)} L ${r0(bx + 0.17 * s)} ${r0(by)} L ${r0(bx + 0.12 * s)} ${r0(by + 0.26 * s)} Q ${r0(bx)} ${r0(by + 0.3 * s)} ${r0(bx - 0.12 * s)} ${r0(by + 0.26 * s)} Z`)
  e += OPEN(`M ${r0(bx - 0.14 * s)} ${r0(by)} a ${r0(0.14 * s)} ${r0(0.12 * s)} 0 0 1 ${r0(0.28 * s)} 0`)
  if (d >= 2) e += C(bx - 0.06 * s, by - 0.02 * s, 0.035 * s) + C(bx + 0.05 * s, by - 0.03 * s, 0.035 * s)
  // head
  const hy = baseY - 1.06 * s
  e += C(x, hy, 0.21 * s)
  e += DOT(x - 0.07 * s * flip, hy, 0.022 * s) + DOT(x + 0.07 * s * flip, hy, 0.022 * s)
  e += OPEN(`M ${r0(x - 0.06 * s)} ${r0(hy + 0.09 * s)} q ${r0(0.06 * s)} ${r0(0.05 * s)} ${r0(0.12 * s)} 0`)
  if (costume === 'wizard') {
    e += E(x, hy - 0.17 * s, 0.26 * s, 0.05 * s)
    e += TRI(x - 0.17 * s, hy - 0.2 * s, x + 0.17 * s, hy - 0.2 * s, x + 0.04 * s * flip, hy - 0.62 * s)
    e += starEl(x + 0.01 * s, hy - 0.34 * s, 0.05 * s)
    if (d >= 2) e += starEl(x - 0.42 * s * flip, baseY - 0.5 * s, 0.045 * s) + C(x + 0.4 * s * flip, baseY - 0.34 * s, 0.03 * s)
  } else if (costume === 'cat') {
    e += P(`M ${r0(x - 0.22 * s)} ${r0(hy - 0.02 * s)} a ${r0(0.22 * s)} ${r0(0.22 * s)} 0 0 1 ${r0(0.44 * s)} 0 Z`)
    e += TRI(x - 0.18 * s, hy - 0.14 * s, x - 0.04 * s, hy - 0.2 * s, x - 0.18 * s, hy - 0.36 * s)
    e += TRI(x + 0.04 * s, hy - 0.2 * s, x + 0.18 * s, hy - 0.14 * s, x + 0.18 * s, hy - 0.36 * s)
    e += TRI(x - 0.025 * s, hy + 0.03 * s, x + 0.025 * s, hy + 0.03 * s, x, hy + 0.07 * s)
    e += P(`M ${r0(x + 0.28 * s * flip)} ${r0(baseY - 0.2 * s)} Q ${r0(x + 0.52 * s * flip)} ${r0(baseY - 0.22 * s)} ${r0(x + 0.54 * s * flip)} ${r0(baseY - 0.46 * s)} Q ${r0(x + 0.5 * s * flip)} ${r0(baseY - 0.44 * s)} ${r0(x + 0.48 * s * flip)} ${r0(baseY - 0.28 * s)} Q ${r0(x + 0.42 * s * flip)} ${r0(baseY - 0.16 * s)} ${r0(x + 0.28 * s * flip)} ${r0(baseY - 0.14 * s)} Z`)
  } else {
    // pumpkin costume: leaf cap
    e += E(x - 0.08 * s, hy - 0.2 * s, 0.12 * s, 0.05 * s, { transform: `rotate(-24 ${r0(x - 0.08 * s)} ${r0(hy - 0.2 * s)})` })
    e += LN(x, hy - 0.21 * s, x + 0.04 * s, hy - 0.34 * s)
  }
  return e
}

/** cute flying bat (or folded, hanging upside down from beamY) */
function bat(x, y, s, d, { folded = false } = {}) {
  let e = ''
  if (folded) {
    e += LN(x - 0.05 * s, y, x - 0.05 * s, y + 0.08 * s) + LN(x + 0.05 * s, y, x + 0.05 * s, y + 0.08 * s)
    e += E(x, y + 0.42 * s, 0.17 * s, 0.32 * s)
    e += BLOB(pmap([[-0.17, 0.15], [-0.3, 0.3], [-0.26, 0.62], [-0.12, 0.5]], x, y, s)) // wrapped wings
    e += BLOB(pmap([[0.17, 0.15], [0.3, 0.3], [0.26, 0.62], [0.12, 0.5]], x, y, s))
    e += TRI(x - 0.1 * s, y + 0.72 * s, x - 0.01 * s, y + 0.7 * s, x - 0.08 * s, y + 0.84 * s)
    e += TRI(x + 0.01 * s, y + 0.7 * s, x + 0.1 * s, y + 0.72 * s, x + 0.08 * s, y + 0.84 * s)
    e += DOT(x - 0.05 * s, y + 0.58 * s, 0.025 * s) + DOT(x + 0.05 * s, y + 0.58 * s, 0.025 * s)
    return e
  }
  const wing = (dir) =>
    P(
      `M ${r0(x + dir * 0.1 * s)} ${r0(y)} Q ${r0(x + dir * 0.42 * s)} ${r0(y - 0.3 * s)} ${r0(x + dir * 0.85 * s)} ${r0(y - 0.22 * s)} ` +
        `Q ${r0(x + dir * 0.62 * s)} ${r0(y - 0.02 * s)} ${r0(x + dir * 0.56 * s)} ${r0(y + 0.08 * s)} ` +
        `Q ${r0(x + dir * 0.42 * s)} ${r0(y)} ${r0(x + dir * 0.32 * s)} ${r0(y + 0.1 * s)} ` +
        `Q ${r0(x + dir * 0.2 * s)} ${r0(y + 0.02 * s)} ${r0(x + dir * 0.1 * s)} ${r0(y + 0.12 * s)} Z`,
    )
  e += wing(-1) + wing(1)
  e += E(x, y, 0.15 * s, 0.22 * s)
  e += TRI(x - 0.12 * s, y - 0.16 * s, x - 0.02 * s, y - 0.2 * s, x - 0.12 * s, y - 0.34 * s)
  e += TRI(x + 0.02 * s, y - 0.2 * s, x + 0.12 * s, y - 0.16 * s, x + 0.12 * s, y - 0.34 * s)
  e += DOT(x - 0.05 * s, y - 0.06 * s, 0.028 * s) + DOT(x + 0.05 * s, y - 0.06 * s, 0.028 * s)
  e += OPEN(`M ${r0(x - 0.05 * s)} ${r0(y + 0.04 * s)} q ${r0(0.05 * s)} ${r0(0.045 * s)} ${r0(0.1 * s)} 0`)
  if (d >= 2) e += LN(x - 0.45 * s, y - 0.16 * s, x - 0.4 * s, y + 0.0 * s) + LN(x + 0.45 * s, y - 0.16 * s, x + 0.4 * s, y + 0.0 * s)
  return e
}

/** spider web of nested hexagon rings + non-crossing spoke segments; smiling spider hangs below */
function web(cx, cy, s, rings, d, withSpider = true) {
  let e = ''
  const vtx = (rr, k) => [cx + rr * Math.cos((Math.PI / 3) * k - Math.PI / 2), cy + rr * Math.sin((Math.PI / 3) * k - Math.PI / 2)]
  for (let i = rings; i >= 1; i--) {
    const rr = (s * i) / rings
    e += POLY([0, 1, 2, 3, 4, 5].map((k) => vtx(rr, k)))
  }
  e += C(cx, cy, s * 0.06)
  for (let k = 0; k < 6; k++) {
    for (let i = 0; i < rings; i++) {
      const [x1, y1] = i === 0 ? vtx(s * 0.06, k) : vtx((s * i) / rings, k)
      const [x2, y2] = vtx((s * (i + 1)) / rings, k)
      e += LN(x1, y1, x2, y2)
    }
    // anchor threads from the outer ring out of frame
    const [ox, oy] = vtx(s, k)
    e += LN(ox, oy, ox + (ox - cx) * 0.3, oy + (oy - cy) * 0.3)
  }
  if (d >= 2) for (let k = 0; k < (d === 3 ? 5 : 3); k++) e += C(...vtx((s * (1 + (k % 2))) / rings, (k * 2 + 1) % 6), s * 0.035) // dewdrops
  if (withSpider) {
    const sy = cy + s + 0.5 * s
    e += LN(cx, cy + s, cx, sy - 0.3 * s)
    e += C(cx, sy, 0.3 * s) + C(cx, sy - 0.34 * s, 0.16 * s)
    for (const side of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const ly = sy - 0.18 * s + i * 0.12 * s
        e += OPEN(`M ${r0(cx + side * 0.28 * s)} ${r0(ly)} q ${r0(side * 0.26 * s)} ${r0(-0.08 * s)} ${r0(side * 0.36 * s)} ${r0(0.14 * s)}`)
      }
    e += DOT(cx - 0.06 * s, sy - 0.36 * s, 0.03 * s) + DOT(cx + 0.06 * s, sy - 0.36 * s, 0.03 * s)
    e += OPEN(`M ${r0(cx - 0.07 * s)} ${r0(sy - 0.28 * s)} q ${r0(0.07 * s)} ${r0(0.05 * s)} ${r0(0.14 * s)} 0`)
  }
  return e
}

/** bubbling cauldron on a log fire */
function cauldron(x, baseY, s, d) {
  let e = ''
  // fire: crossed closed logs + flames (closed shapes may overlap)
  e += R(x - 0.42 * s, baseY - 0.1 * s, 0.84 * s, 0.09 * s, 0.045 * s, { transform: `rotate(8 ${r0(x)} ${r0(baseY)})` })
  e += R(x - 0.42 * s, baseY - 0.1 * s, 0.84 * s, 0.09 * s, 0.045 * s, { transform: `rotate(-8 ${r0(x)} ${r0(baseY)})` })
  if (d >= 2) {
    e += BLOB(pmap([[-0.18, -0.1], [-0.08, -0.4], [0, -0.18], [0.09, -0.44], [0.18, -0.1]], x, baseY - 0.06 * s, s))
  }
  // pot
  const ry = baseY - 0.82 * s
  e += P(`M ${r0(x - 0.52 * s)} ${r0(ry)} Q ${r0(x - 0.6 * s)} ${r0(ry + 0.35 * s)} ${r0(x - 0.22 * s)} ${r0(ry + 0.62 * s)} L ${r0(x + 0.22 * s)} ${r0(ry + 0.62 * s)} Q ${r0(x + 0.6 * s)} ${r0(ry + 0.35 * s)} ${r0(x + 0.52 * s)} ${r0(ry)} Z`)
  e += E(x, ry, 0.52 * s, 0.1 * s)
  if (d >= 2) e += OPEN(`M ${r0(x - 0.55 * s)} ${r0(ry + 0.22 * s)} Q ${r0(x)} ${r0(ry + 0.34 * s)} ${r0(x + 0.55 * s)} ${r0(ry + 0.22 * s)}`)
  // bubbles + steam
  e += C(x - 0.2 * s, ry - 0.14 * s, 0.05 * s) + C(x + 0.1 * s, ry - 0.2 * s, 0.065 * s) + C(x + 0.3 * s, ry - 0.1 * s, 0.04 * s)
  e += OPEN(spiralD(x - 0.05 * s, ry - 0.45 * s, 6, 0.1 * s, 1.5))
  if (d === 3) e += OPEN(spiralD(x + 0.3 * s, ry - 0.5 * s, 5, 0.08 * s, 1.3))
  // ladle leaning on the rim
  e += LN(x + 0.36 * s, ry - 0.04 * s, x + 0.52 * s, ry - 0.24 * s) + C(x + 0.55 * s, ry - 0.28 * s, 0.055 * s)
  return e
}

/** scarecrow on a pole with crossbar, patched shirt, straw hat */
function scarecrow(x, baseY, s, d) {
  let e = R(x - 0.04 * s, baseY - 1.28 * s, 0.08 * s, 1.28 * s)
  e += R(x - 0.55 * s, baseY - 1.02 * s, 1.1 * s, 0.07 * s, 0.03 * s)
  // straw from cuffs + hem
  e += grassTuft(x - 0.52 * s, baseY - 0.95 * s, 0.14 * s, 3) + grassTuft(x + 0.52 * s, baseY - 0.95 * s, 0.14 * s, 3)
  // shirt + sleeves
  e += R(x - 0.42 * s, baseY - 1.03 * s, 0.26 * s, 0.1 * s, 0.04 * s) + R(x + 0.16 * s, baseY - 1.03 * s, 0.26 * s, 0.1 * s, 0.04 * s)
  e += R(x - 0.28 * s, baseY - 1.05 * s, 0.56 * s, 0.5 * s, 0.1 * s)
  if (d >= 2) e += R(x - 0.18 * s, baseY - 0.9 * s, 0.12 * s, 0.12 * s) + LN(x - 0.18 * s, baseY - 0.84 * s, x - 0.06 * s, baseY - 0.84 * s)
  if (d === 3) e += R(x + 0.06 * s, baseY - 0.75 * s, 0.1 * s, 0.1 * s) + DOT(x, baseY - 0.98 * s, 0.02 * s) + DOT(x, baseY - 0.88 * s, 0.02 * s)
  // pants
  e += R(x - 0.2 * s, baseY - 0.56 * s, 0.17 * s, 0.3 * s, 0.05 * s) + R(x + 0.03 * s, baseY - 0.56 * s, 0.17 * s, 0.3 * s, 0.05 * s)
  e += grassTuft(x - 0.12 * s, baseY - 0.2 * s, 0.12 * s, 3) + grassTuft(x + 0.12 * s, baseY - 0.2 * s, 0.12 * s, 3)
  // head + hat
  const hy = baseY - 1.22 * s
  e += C(x, hy, 0.17 * s)
  e += DOT(x - 0.06 * s, hy - 0.02 * s, 0.02 * s) + DOT(x + 0.06 * s, hy - 0.02 * s, 0.02 * s)
  e += OPEN(`M ${r0(x - 0.07 * s)} ${r0(hy + 0.07 * s)} l ${r0(0.035 * s)} ${r0(0.03 * s)} l ${r0(0.035 * s)} ${r0(-0.03 * s)} l ${r0(0.035 * s)} ${r0(0.03 * s)} l ${r0(0.035 * s)} ${r0(-0.03 * s)}`)
  e += E(x, hy - 0.14 * s, 0.26 * s, 0.05 * s)
  e += POLY([[x - 0.16 * s, hy - 0.16 * s], [x + 0.16 * s, hy - 0.16 * s], [x + 0.12 * s, hy - 0.38 * s], [x - 0.12 * s, hy - 0.38 * s]])
  if (d >= 2) e += R(x - 0.13 * s, hy - 0.24 * s, 0.26 * s, 0.05 * s)
  return e
}

/** corn stalk with closed leaf blades */
function corn(x, baseY, s, d) {
  let e = LN(x, baseY, x, baseY - s)
  for (const [t, dir, len] of [[0.3, -1, 0.3], [0.45, 1, 0.33], [0.62, -1, 0.27], [0.75, 1, 0.23]]) {
    const y0 = baseY - s * t
    e += P(`M ${r0(x)} ${r0(y0 - 0.05 * s)} Q ${r0(x + dir * len * s * 0.75)} ${r0(y0 - 0.18 * s)} ${r0(x + dir * len * s)} ${r0(y0 - 0.32 * s)} Q ${r0(x + dir * len * s * 0.55)} ${r0(y0 + 0.08 * s)} ${r0(x)} ${r0(y0 + 0.07 * s)} Z`)
  }
  e += E(x, baseY - s - 0.08 * s, 0.05 * s, 0.11 * s)
  if (d === 3) e += E(x + 0.12 * s, baseY - 0.55 * s, 0.07 * s, 0.14 * s, { transform: `rotate(16 ${r0(x + 0.12 * s)} ${r0(baseY - 0.55 * s)})` })
  return e
}

/** gnarled bare tree: branches drawn first (bases buried), then tapering trunk */
function gnarlTree(x, baseY, s, d) {
  let e = ''
  // branches (closed slim quads), bases under the trunk
  e += POLY([[x - 0.06 * s, baseY - 0.85 * s], [x - 0.6 * s, baseY - 1.28 * s], [x - 0.55 * s, baseY - 1.38 * s], [x + 0.02 * s, baseY - 0.98 * s]])
  e += POLY([[x + 0.06 * s, baseY - 0.95 * s], [x + 0.55 * s, baseY - 1.3 * s], [x + 0.48 * s, baseY - 1.42 * s], [x - 0.02 * s, baseY - 1.06 * s]])
  // twigs from branch tips
  e += CURVE([[x - 0.58 * s, baseY - 1.33 * s], [x - 0.7 * s, baseY - 1.48 * s]]) + CURVE([[x - 0.56 * s, baseY - 1.36 * s], [x - 0.64 * s, baseY - 1.26 * s]])
  e += CURVE([[x + 0.52 * s, baseY - 1.36 * s], [x + 0.64 * s, baseY - 1.5 * s]]) + CURVE([[x + 0.5 * s, baseY - 1.34 * s], [x + 0.6 * s, baseY - 1.28 * s]])
  // trunk
  e += P(
    `M ${r0(x - 0.3 * s)} ${r0(baseY)} Q ${r0(x - 0.24 * s)} ${r0(baseY - 0.7 * s)} ${r0(x - 0.1 * s)} ${r0(baseY - 1.1 * s)} ` +
      `Q ${r0(x - 0.02 * s)} ${r0(baseY - 1.42 * s)} ${r0(x + 0.06 * s)} ${r0(baseY - 1.46 * s)} L ${r0(x + 0.12 * s)} ${r0(baseY - 1.36 * s)} ` +
      `Q ${r0(x + 0.1 * s)} ${r0(baseY - 1.0 * s)} ${r0(x + 0.24 * s)} ${r0(baseY - 0.6 * s)} Q ${r0(x + 0.32 * s)} ${r0(baseY - 0.3 * s)} ${r0(x + 0.34 * s)} ${r0(baseY)} Z`,
  )
  e += TRI(x - 0.42 * s, baseY, x - 0.2 * s, baseY, x - 0.26 * s, baseY - 0.18 * s)
  e += TRI(x + 0.22 * s, baseY, x + 0.46 * s, baseY, x + 0.36 * s, baseY - 0.16 * s)
  if (d >= 2) e += C(x + 0.04 * s, baseY - 0.55 * s, 0.07 * s) + C(x + 0.04 * s, baseY - 0.55 * s, 0.035 * s)
  if (d === 3) e += OPEN(`M ${r0(x - 0.16 * s)} ${r0(baseY - 0.2 * s)} q ${r0(0.02 * s)} ${r0(-0.18 * s)} ${r0(-0.02 * s)} ${r0(-0.36 * s)}`) + OPEN(`M ${r0(x + 0.14 * s)} ${r0(baseY - 0.16 * s)} q ${r0(0.03 * s)} ${r0(-0.16 * s)} ${r0(0 * s)} ${r0(-0.3 * s)}`)
  return e
}

/** horned owl (shared shape with winter's, tuned for the gnarled tree) */
function owl(x, y, s, d) {
  let e = BLOB(pmap([[-0.42, 0.5], [-0.5, 0], [-0.3, -0.48], [0.3, -0.48], [0.5, 0], [0.42, 0.5]], x, y, s))
  e += TRI(x - 0.26 * s, y - 0.46 * s, x - 0.08 * s, y - 0.5 * s, x - 0.24 * s, y - 0.66 * s)
  e += TRI(x + 0.08 * s, y - 0.5 * s, x + 0.26 * s, y - 0.46 * s, x + 0.24 * s, y - 0.66 * s)
  e += C(x - 0.16 * s, y - 0.24 * s, s * 0.14) + C(x + 0.16 * s, y - 0.24 * s, s * 0.14)
  e += DOT(x - 0.16 * s, y - 0.24 * s, s * 0.05) + DOT(x + 0.16 * s, y - 0.24 * s, s * 0.05)
  e += TRI(x - 0.05 * s, y - 0.12 * s, x + 0.05 * s, y - 0.12 * s, x, y - 0.02 * s)
  e += BLOB(pmap([[-0.46, -0.1], [-0.6, 0.18], [-0.5, 0.42], [-0.36, 0.2]], x, y, s))
  e += BLOB(pmap([[0.46, -0.1], [0.6, 0.18], [0.5, 0.42], [0.36, 0.2]], x, y, s))
  if (d >= 2) e += halfDiscRow(x - 0.22 * s, y + 0.16 * s, 0.44 * s, 3, 1) + halfDiscRow(x - 0.18 * s, y + 0.28 * s, 0.36 * s, 3, 1)
  if (d === 3) e += halfDiscRow(x - 0.14 * s, y + 0.4 * s, 0.28 * s, 2, 1)
  return e
}

/** wrapped candy / lollipop props */
const candyEl = (x, y, s, rot = 0) =>
  el(
    'g',
    { transform: `rotate(${rot} ${r0(x)} ${r0(y)})` },
    E(x, y, 0.3 * s, 0.2 * s) +
      TRI(x - 0.3 * s, y, x - 0.5 * s, y - 0.18 * s, x - 0.5 * s, y + 0.18 * s) +
      TRI(x + 0.3 * s, y, x + 0.5 * s, y - 0.18 * s, x + 0.5 * s, y + 0.18 * s) +
      OPEN(`M ${r0(x - 0.1 * s)} ${r0(y - 0.18 * s)} q ${r0(0.04 * s)} ${r0(0.18 * s)} 0 ${r0(0.36 * s)}`),
  )
const lollipop = (x, baseY, s) =>
  LN(x, baseY, x, baseY - 0.8 * s) + C(x, baseY - 1.05 * s, 0.28 * s) + OPEN(spiralD(x, baseY - 1.05 * s, 3, 0.2 * s, 2))

/** red barn front with gambrel roof, Z-braced door, hayloft */
function barn(x, baseY, s, d) {
  const wTop = baseY - 0.9 * s
  let e = POLY([[x - 0.8 * s, wTop], [x - 0.8 * s, wTop - 0.18 * s], [x - 0.45 * s, wTop - 0.52 * s], [x, wTop - 0.62 * s], [x + 0.45 * s, wTop - 0.52 * s], [x + 0.8 * s, wTop - 0.18 * s], [x + 0.8 * s, wTop]])
  e += R(x - 0.8 * s, wTop, 1.6 * s, 0.9 * s)
  if (d >= 2) e += LN(x - 0.8 * s, wTop + 0.08 * s, x + 0.8 * s, wTop + 0.08 * s)
  // hayloft arch
  e += P(`M ${r0(x - 0.2 * s)} ${r0(wTop - 0.06 * s)} L ${r0(x - 0.2 * s)} ${r0(wTop - 0.3 * s)} A ${r0(0.2 * s)} ${r0(0.18 * s)} 0 0 1 ${r0(x + 0.2 * s)} ${r0(wTop - 0.3 * s)} L ${r0(x + 0.2 * s)} ${r0(wTop - 0.06 * s)} Z`)
  // big door with Z brace
  e += R(x - 0.3 * s, baseY - 0.62 * s, 0.6 * s, 0.62 * s, 0.02 * s)
  e += LN(x - 0.3 * s, baseY - 0.56 * s, x + 0.3 * s, baseY - 0.56 * s) + LN(x - 0.3 * s, baseY - 0.08 * s, x + 0.3 * s, baseY - 0.08 * s)
  e += LN(x - 0.3 * s, baseY - 0.08 * s, x + 0.3 * s, baseY - 0.56 * s)
  // side windows
  for (const wx of [x - 0.58 * s, x + 0.58 * s]) {
    for (let cy2 = 0; cy2 < 2; cy2++) e += R(wx - 0.09 * s, wTop + 0.22 * s + cy2 * 0.1 * s, 0.18 * s, 0.1 * s)
  }
  if (d === 3) e += triRow(x - 0.8 * s, baseY - 0.02 * s, 1.6 * s, 0.06 * s, 9, -1) // grass against the wall
  return e
}

/** small crow for d3 accents */
const crow = (x, y, s, flip = 1) =>
  BLOB(pmap([[-0.4, -0.1], [-0.1, -0.35], [0.25, -0.3], [0.38, -0.12], [0.1, 0], [-0.25, 0.02]], x, y, s, flip)) +
  C(x + 0.34 * s * flip, y - 0.3 * s, 0.13 * s) +
  TRI(x + 0.45 * s * flip, y - 0.32 * s, x + 0.45 * s * flip, y - 0.24 * s, x + 0.58 * s * flip, y - 0.28 * s) +
  DOT(x + 0.36 * s * flip, y - 0.32 * s, 0.025 * s) +
  LN(x - 0.05 * s * flip, y, x - 0.05 * s * flip, y + 0.12 * s) + LN(x + 0.08 * s * flip, y, x + 0.08 * s * flip, y + 0.12 * s)

// vine with leaves along the ground
function vine(rng, x1, x2, y, d) {
  let e = CURVE([[x1, y], [(x1 + x2) / 2, y - 30], [x2, y + 10]])
  const n = d === 1 ? 2 : d === 2 ? 3 : 5
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n
    const lx = x1 + (x2 - x1) * t
    const ly = y - 15 * Math.sin(Math.PI * t) + 8
    e += E(lx, ly - 26, 34, 16, { transform: `rotate(${i % 2 ? 24 : -20} ${r0(lx)} ${r0(ly - 26)})` })
  }
  return e
}

// ---------------- scenes ----------------

function base(rng, d, v, opts = {}) {
  const ctx = makeCtx()
  const night = opts.night ?? [true, false, true, true, false, true, true][v % 7] // halloween leans night
  sky(ctx, rng, {
    mode: night ? 'moon' : 'sun',
    clouds: ri(rng, 1, d === 1 ? 2 : 3),
    stars: night ? ri(rng, 3, 6) : 0,
    maxY: opts.skyMax ?? 430,
  })
  return { ctx, night }
}

const SCENES = [
  {
    id: 'pumpkin-patch',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1150, 1210)
      hills(ctx, rng, gy, d >= 2 ? 2 : 1)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      // wagon with a pumpkin aboard
      const wx = flip === 1 ? 1500 : W - 1500
      add(ctx, R(wx - 280, gy - 190, 560, 150, 16) + LN(wx - 280, gy - 140, wx + 280, gy - 140) + C(wx - 160, gy - 10, 80) + C(wx - 160, gy - 10, 34) + C(wx + 160, gy - 10, 80) + C(wx + 160, gy - 10, 34) + OPEN(`M ${r0(wx - 280)} ${r0(gy - 120)} L ${r0(wx - 430)} ${r0(gy - 60)}`) + C(wx - 445, gy - 52, 18), [wx - 460, gy - 200, 760, 290])
      add(ctx, pumpkin(wx + 20, gy - 180, 300, d, { face: false }), [wx - 150, gy - 440, 340, 270])
      // hero pumpkin + friends
      const px = flip === 1 ? 620 : W - 620
      add(ctx, pumpkin(px, gy + 60, ri(rng, 480, 540), d, { face: true }), [px - 300, gy - 420, 600, 490])
      add(ctx, pumpkin(px + flip * 440, gy + 90, 260, d, { face: d >= 2 }), [px + flip * 440 - 150, gy - 150, 300, 250])
      if (d >= 2) add(ctx, pumpkin(px - flip * 380, gy + 110, 200, 1, { face: false }), [px - flip * 380 - 120, gy - 80, 240, 200])
      add(ctx, vine(rng, px - 500 * flip, px + 520 * flip, gy + 170, d), null)
      if (d >= 2) add(ctx, fenceRun(flip === 1 ? 120 : W - 520, gy - 160, 400, 4), [120, gy - 350, 420, 200])
      if (d === 3) add(ctx, crow(wx - 350, gy - 220, 110, -flip) + grassTuft(1024, gy + 200, 70) + rockEl(rng, 300, gy + 220, 60), null)
      return { ...ctx, alt: `A smiling pumpkin family in the pumpkin patch with a harvest wagon${night ? ' under the moon' : ''}` }
    },
  },
  {
    id: 'ghost-tea-party',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v, { night: true })
      const gy = ri(rng, 1170, 1230)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      // round table with scalloped cloth
      const tx = 1024
      add(ctx, E(tx, gy - 320, 420, 70), [tx - 420, gy - 390, 840, 90])
      add(ctx, P(`M ${r0(tx - 420)} ${r0(gy - 320)} L ${r0(tx - 360)} ${r0(gy + 40)} L ${r0(tx + 360)} ${r0(gy + 40)} L ${r0(tx + 420)} ${r0(gy - 320)} Z`), [tx - 420, gy - 320, 840, 360])
      add(ctx, halfDiscRow(tx - 360, gy + 40, 720, 8, 1), null)
      // teapot + cups on the table
      add(ctx, BLOB(pmap([[-0.5, 0], [-0.4, -0.5], [0, -0.62], [0.4, -0.5], [0.5, 0]], tx, gy - 360, 240)) + P(`M ${r0(tx - 120)} ${r0(gy - 450)} Q ${r0(tx - 200)} ${r0(gy - 480)} ${r0(tx - 190)} ${r0(gy - 540)} L ${r0(tx - 160)} ${r0(gy - 530)} Q ${r0(tx - 165)} ${r0(gy - 490)} ${r0(tx - 100)} ${r0(gy - 470)} Z`) + E(tx, gy - 510, 60, 18) + C(tx, gy - 540, 22) + OPEN(spiralD(tx - 180, gy - 600, 5, 30, 1.3)), [tx - 220, gy - 640, 440, 290])
      for (const cx2 of [tx - 280, tx + 260]) add(ctx, R(cx2 - 45, gy - 395, 90, 55, 12) + OPEN(`M ${r0(cx2 + 45)} ${r0(gy - 385)} a 28 22 0 1 1 0 38`), null)
      // ghosts around the table
      const n = d === 1 ? 2 : 3
      const spots = [[tx - 620, gy - 60, 1], [tx + 620, gy - 60, -1], [tx, gy - 430, 1]]
      for (let i = 0; i < n; i++) {
        const [gx2, gyy, fl] = spots[i]
        const gs = i === 2 ? 300 : ri(rng, 400, 450)
        add(ctx, ghost(gx2, gyy, gs, d, { flip: fl }), [gx2 - gs * 0.6, gyy - gs * 1.2, gs * 1.2, gs * 1.25])
      }
      if (d >= 2) add(ctx, pumpkin(230, gy + 120, 220, 1, { face: true }), [100, gy - 70, 260, 200])
      if (d === 3) add(ctx, candyEl(tx + 100, gy - 350, 70, 14) + candyEl(500, gy + 160, 80, -10) + bat(1800, 560, 150, d), null)
      return { ...ctx, alt: `${n} friendly ghosts having a moonlit tea party` }
    },
  },
  {
    id: 'trick-or-treat',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v, { night: true })
      const gy = ri(rng, 1160, 1220)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      const hx = flip === 1 ? 1480 : W - 1480
      const hs = ri(rng, 430, 470)
      add(ctx, cuteHouse(hx, gy + 8, hs, d, { crooked: false }), [hx - hs * 0.95, gy - hs * 1.7, hs * 1.9, hs * 1.75])
      add(ctx, pumpkin(hx - hs * 0.55, gy + 40, 170, d, { face: true }) + pumpkin(hx + hs * 0.6, gy + 50, 150, 1, { face: d >= 2 }), null)
      const costumes = [['wizard', 'cat'], ['cat', 'pumpkin'], ['pumpkin', 'wizard']][v % 3]
      const k1 = flip === 1 ? 480 : W - 480
      add(ctx, kidC(k1, gy + 30, ri(rng, 330, 360), d, { costume: costumes[0], flip }), [k1 - 220, gy - 580, 440, 620])
      if (d >= 2) {
        const k2 = flip === 1 ? 870 : W - 870
        add(ctx, kidC(k2, gy + 60, 300, d, { costume: costumes[1], flip }), [k2 - 200, gy - 480, 400, 550])
      }
      // path to the door
      add(ctx, CURVE([[flip === 1 ? 300 : W - 300, H - 60], [1024, gy + 200], [hx - 60 * flip, gy + 30]]) + CURVE([[flip === 1 ? 560 : W - 560, H - 40], [1200, gy + 260], [hx + 110 * flip, gy + 40]]), null)
      if (d >= 2) add(ctx, bat(flip === 1 ? 1700 : 350, 480, 170, d), null)
      if (d === 3) add(ctx, candyEl(700, gy + 220, 70, 20) + candyEl(1250, gy + 280, 64, -16) + grassTuft(170, gy + 140, 75), null)
      return { ...ctx, alt: `Trick-or-treaters in costume walking up to a friendly house` }
    },
  },
  {
    id: 'haunted-house',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v, { night: true })
      const gy = ri(rng, 1180, 1240)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      const hs = ri(rng, 540, 580)
      add(ctx, cuteHouse(1024, gy + 8, hs, d, { crooked: true, ghostInWindow: v % 3 === 0 }), [1024 - hs * 0.95, gy - hs * 1.7, hs * 1.9, hs * 1.75])
      const flip = v % 2 ? -1 : 1
      add(ctx, gnarlTree(flip === 1 ? 300 : W - 300, gy + 16, ri(rng, 340, 380), d), [120, gy - 620, 420, 640])
      const nb = d === 1 ? 1 : d === 2 ? 2 : 3
      const batSpots = [[flip === 1 ? 1750 : 300, 520], [620, 420], [1500, 640]]
      for (let i = 0; i < nb; i++) add(ctx, bat(batSpots[i][0], batSpots[i][1], ri(rng, 150, 190), d), null)
      add(ctx, fenceRun(flip === 1 ? 1550 : 120, gy + 100, 380, 4), [1540, gy - 100, 400, 220])
      add(ctx, pumpkin(flip === 1 ? 560 : W - 560, gy + 90, 220, d, { face: true }), [430, gy - 110, 260, 210])
      if (d === 3) add(ctx, grassTuft(900, gy + 190, 80) + rockEl(rng, 1300, gy + 210, 70) + crow(300, gy - 600, 100, flip), null)
      return { ...ctx, alt: `A friendly crooked house with ${nb === 1 ? 'a bat' : nb + ' bats'} fluttering by` }
    },
  },
  {
    id: 'cat-fence-moon',
    build(rng, d, v) {
      const { ctx } = base(rng, d, v, { night: true })
      const gy = ri(rng, 1200, 1250)
      hills(ctx, rng, gy, d >= 2 ? 2 : 1)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      // long fence; the cat sits on the top rail
      const fx = 250
      add(ctx, fenceRun(fx, gy + 20, W - 500, d === 1 ? 5 : 7), [fx - 20, gy - 160, W - 460, 200])
      const cx2 = flip === 1 ? 900 : W - 900
      const cs = ri(rng, 430, 470)
      add(ctx, cat(cx2, gy - 88, cs, d, flip), [cx2 - cs * 0.85, gy - 88 - cs * 1.2, cs * 1.6, cs * 1.25])
      if (d >= 2) {
        const c2 = flip === 1 ? 1550 : W - 1550
        add(ctx, cat(c2, gy - 88, cs * 0.55, Math.min(d, 2), -flip), [c2 - cs * 0.5, gy - 88 - cs * 0.7, cs, cs * 0.72])
      }
      add(ctx, pumpkin(flip === 1 ? 350 : W - 350, gy + 110, 240, d, { face: true }) + pumpkin(flip === 1 ? 620 : W - 620, gy + 140, 170, 1, { face: false }), [220, gy - 100, 530, 260])
      if (d >= 2) add(ctx, bat(flip === 1 ? 1760 : 290, 500, 160, d), null)
      if (d === 3) add(ctx, grassTuft(1200, gy + 170, 80) + grassTuft(480, gy + 210, 65) + flowerEl(1700, gy + 190, 50), null)
      return { ...ctx, alt: `A cat ${d >= 2 ? 'and a kitten ' : ''}perched on a fence under the full moon` }
    },
  },
  {
    id: 'witch-kitchen',
    build(rng, d, v) {
      const ctx = makeCtx()
      // interior
      add(ctx, R(90, 80, W - 180, H - 160, 24), [90, 80, W - 180, H - 160])
      const floorY = 1240
      add(ctx, LN(90, floorY, W - 90, floorY), null)
      if (d >= 2) for (let i = 0; i < 4; i++) add(ctx, LN(260 + i * 420, floorY, 330 + i * 420, H - 80), null)
      // window with moon
      const wx = v % 2 ? 1520 : 420
      add(ctx, R(wx - 180, 240, 360, 320, 16) + LN(wx, 240, wx, 560) + LN(wx - 180, 400, wx + 180, 400) + moonEl(wx - 70, 330, 52) + starEl(wx + 80, 480, 26), [wx - 180, 240, 360, 320])
      // shelf with potion jars
      const sx = v % 2 ? 420 : 1520
      add(ctx, R(sx - 300, 330, 600, 26, 8) + R(sx - 300, 620, 600, 26, 8), [sx - 300, 300, 600, 360])
      const jars = d === 1 ? 2 : d === 2 ? 3 : 4
      for (let i = 0; i < jars; i++) {
        const jx = sx - 220 + (i * 440) / Math.max(jars - 1, 1)
        add(ctx, R(jx - 55, 420, 110, 200, 24) + R(jx - 30, 390, 60, 34, 8) + (d >= 2 ? E(jx, 540, 36, 12) : '') + (d === 3 ? R(jx - 28, 470, 56, 40, 6) : ''), null)
        if (i % 2 === 0) add(ctx, C(sx - 220 + (i * 440) / Math.max(jars - 1, 1), 260, 30), null)
      }
      // cauldron center + wizard kid stirring + cat
      add(ctx, cauldron(1024, floorY, ri(rng, 460, 500), d), [1024 - 300, floorY - 500, 600, 520])
      const kx = v % 2 ? 560 : 1500
      add(ctx, kidC(kx, floorY, ri(rng, 350, 380), d, { costume: 'wizard', flip: kx < 1024 ? 1 : -1 }), [kx - 230, floorY - 620, 460, 640])
      add(ctx, cat(v % 2 ? 1620 : 400, floorY, 240, Math.min(d, 2), kx < 1024 ? -1 : 1), [1500, floorY - 300, 380, 310])
      // hanging herb bundles from the ceiling
      if (d === 3)
        for (const hx2 of [700, 850, 1250])
          add(ctx, LN(hx2, 80, hx2, 170) + BLOB(pmap([[-0.3, 0], [-0.2, 0.7], [0, 1], [0.2, 0.7], [0.3, 0]], hx2, 170, 110)) + LN(hx2, 190, hx2, 255), null)
      return { ...ctx, alt: 'A little wizard brewing a bubbly potion with a cat helper' }
    },
  },
  {
    id: 'bat-barn',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v, { night: true })
      const gy = ri(rng, 1180, 1230)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      const bs = ri(rng, 540, 580)
      add(ctx, barn(1024, gy + 8, bs, d), [1024 - bs * 0.85, gy - bs * 1.6, bs * 1.7, bs * 1.65])
      // rafter line above the door with hanging bats
      const beamY = gy - bs * 0.75
      add(ctx, LN(1024 - bs * 0.45, beamY, 1024 + bs * 0.45, beamY), null)
      const nHang = d === 1 ? 2 : 3
      for (let i = 0; i < nHang; i++) add(ctx, bat(1024 - bs * 0.3 + (i * bs * 0.6) / Math.max(nHang - 1, 1), beamY, 185, d, { folded: true }), null)
      const flip = v % 2 ? -1 : 1
      add(ctx, bat(flip === 1 ? 400 : W - 400, 520, ri(rng, 170, 210), d), [250, 420, 320, 220])
      if (d >= 2) add(ctx, bat(flip === 1 ? 1700 : W - 1700, 420, 150, d), null)
      // hay mounds
      add(ctx, P(`M ${r0(300 - 220)} ${r0(gy + 160)} Q 300 ${r0(gy - 60)} ${r0(300 + 220)} ${r0(gy + 160)} Z`) + (d >= 2 ? grassTuft(300, gy - 40, 90, 4) : ''), [80, gy - 60, 440, 230])
      add(ctx, pumpkin(flip === 1 ? 1740 : 310, gy + 110, 230, d, { face: d >= 2 }), [1600, gy - 110, 270, 220])
      if (d === 3) add(ctx, fenceRun(flip === 1 ? 120 : 1550, gy + 140, 350, 3) + grassTuft(1300, gy + 190, 75), null)
      return { ...ctx, alt: `A bat family ${nHang > 2 ? 'hanging together' : 'snoozing'} in the barn rafters` }
    },
  },
  {
    id: 'spider-web',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v, { skyMax: 330 })
      const flip = v % 2 ? -1 : 1
      // branch across the top corner holding the web
      const bx = flip === 1 ? 0 : W
      add(ctx, BLOB([[bx, 300], [bx + 500 * flip, 330], [bx + 820 * flip, 420], [bx + 800 * flip, 470], [bx + 460 * flip, 400], [bx, 360]]), [flip === 1 ? 0 : W - 820, 290, 820, 190])
      add(ctx, CURVE([[bx + 620 * flip, 410], [bx + 700 * flip, 330], [bx + 780 * flip, 290]]), null)
      const wx = flip === 1 ? 760 : W - 760
      const wy = 760
      const rings = 2 + (d >= 2 ? 1 : 0) + (d === 3 ? 1 : 0)
      const ws = ri(rng, 300, 340)
      add(ctx, web(wx, wy, ws, rings, d, true), [wx - ws * 1.2, wy - ws * 1.2, ws * 2.4, ws * 2.9])
      const gy = ri(rng, 1220, 1260)
      ground(ctx, rng, gy)
      add(ctx, pumpkin(flip === 1 ? 1560 : W - 1560, gy + 70, ri(rng, 380, 430), d, { face: true }), [1330, gy - 310, 460, 390])
      if (d >= 2) add(ctx, pumpkin(flip === 1 ? 1860 : W - 1860, gy + 90, 220, 1, { face: false }), null)
      add(ctx, grassTuft(300, gy + 120, 80) + grassTuft(1100, gy + 160, 70), null)
      if (d === 3) add(ctx, flowerEl(500, gy + 180, 55) + bat(flip === 1 ? 1800 : 250, 420, 150, d), null)
      return { ...ctx, alt: `A smiling spider on its dewdrop web beside a pumpkin${night ? ' at night' : ''}` }
    },
  },
  {
    id: 'costume-parade',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1170, 1230)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      // pennant bunting across the sky
      const by = 360
      add(ctx, CURVE([[80, by], [1024, by + 110], [W - 80, by]]), null)
      const nP = d === 1 ? 6 : 8
      for (let i = 0; i < nP; i++) {
        const t = (i + 0.5) / nP
        const px = 80 + (W - 160) * t
        const py = by + 110 * Math.sin(Math.PI * t) * 0.92
        add(ctx, TRI(px - 42, py, px + 42, py, px, py + 95), null)
      }
      const flip = v % 2 ? -1 : 1
      const order = v % 3
      const costumes = ['wizard', 'cat', 'pumpkin']
      const picked = [costumes[order], costumes[(order + 1) % 3], costumes[(order + 2) % 3]].slice(0, d === 1 ? 2 : 3)
      const xs = picked.length === 2 ? [700, 1350] : [450, 1024, 1600]
      for (let i = 0; i < picked.length; i++) {
        const kx = flip === 1 ? xs[i] : W - xs[i]
        const ks = ri(rng, 340, 380)
        add(ctx, kidC(kx, gy + 14, ks, d, { costume: picked[i], flip }), [kx - ks * 0.65, gy - ks * 1.75, ks * 1.3, ks * 1.8])
      }
      if (d >= 2) add(ctx, candyEl(300, gy + 150, 80, 16) + candyEl(1800, gy + 180, 70, -22), null)
      if (d === 3) add(ctx, lollipop(180, gy + 240, 120) + bat(1024, 620, 140, d) + grassTuft(1450, gy + 200, 70), null)
      return { ...ctx, alt: `A costume parade of ${picked.length} kids under party pennants${night ? ' at dusk' : ''}` }
    },
  },
  {
    id: 'candy-bowl',
    build(rng, d, v) {
      const ctx = makeCtx()
      // interior still life
      add(ctx, R(90, 80, W - 180, H - 160, 24), [90, 80, W - 180, H - 160])
      const night = v % 2 === 0
      const wx = v % 2 ? 440 : 1600
      add(ctx, R(wx - 170, 230, 340, 300, 14) + LN(wx, 230, wx, 530) + LN(wx - 170, 380, wx + 170, 380) + (night ? moonEl(wx - 60, 310, 44) + starEl(wx + 70, 460, 22) : sunEl(wx + 60, 310, 40, 8)), [wx - 170, 230, 340, 300])
      // table
      const ty = 1140
      add(ctx, R(260, ty, 1530, 70, 14) + R(380, ty + 70, 100, 320) + R(1570, ty + 70, 100, 320), [260, ty, 1530, 390])
      // big candy bowl
      const bx = 1024
      add(ctx, P(`M ${r0(bx - 430)} ${r0(ty - 290)} Q ${r0(bx - 420)} ${r0(ty - 30)} ${r0(bx - 150)} ${r0(ty - 8)} L ${r0(bx + 150)} ${r0(ty - 8)} Q ${r0(bx + 420)} ${r0(ty - 30)} ${r0(bx + 430)} ${r0(ty - 290)} Z`), [bx - 440, ty - 300, 880, 300])
      add(ctx, E(bx, ty - 290, 430, 80), null)
      if (d >= 2) add(ctx, OPEN(`M ${r0(bx - 400)} ${r0(ty - 160)} Q ${r0(bx)} ${r0(ty - 100)} ${r0(bx + 400)} ${r0(ty - 160)}`), null)
      // candy piled high above the rim + spilling onto the table
      const nC = d === 1 ? 5 : d === 2 ? 7 : 9
      const spots = [[-280, -360, 12], [-90, -420, -8], [110, -400, 20], [290, -360, -14], [0, -330, 6], [-540, 50, 24], [560, 40, -18], [-700, 90, 10], [700, 100, -6]]
      for (let i = 0; i < nC; i++) add(ctx, candyEl(bx + spots[i][0], ty + spots[i][1], ri(rng, 130, 165), spots[i][2]), null)
      add(ctx, lollipop(bx - 190, ty - 400, 220) + (d >= 2 ? lollipop(bx + 250, ty - 390, 190) : ''), null)
      // pumpkin pal on the table
      add(ctx, pumpkin(v % 2 ? 1650 : 400, ty - 10, 260, d, { face: true }), [v % 2 ? 1500 : 250, ty - 240, 300, 240])
      if (d === 3) add(ctx, candyEl(700, ty + 200, 80, 30) + bat(v % 2 ? 350 : 1700, 300, 130, d), null)
      return { ...ctx, alt: 'A giant bowl of wrapped candies and lollipops on the table' }
    },
  },
  {
    id: 'owl-tree',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v, { night: v % 3 !== 1 })
      const gy = ri(rng, 1190, 1240)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      const tx = flip === 1 ? 780 : W - 780
      const ts = ri(rng, 520, 570)
      add(ctx, gnarlTree(tx, gy + 10, ts, d), [tx - ts * 0.75, gy - ts * 1.55, ts * 1.5, ts * 1.6])
      const ox = tx - 0.56 * ts
      add(ctx, owl(ox, gy - 1.42 * ts, ri(rng, 250, 290), d), [ox - 200, gy - 1.42 * ts - 230, 400, 420])
      if (d >= 2) add(ctx, owl(tx + 0.5 * ts, gy - 1.4 * ts, 150, 1), null)
      add(ctx, pumpkin(flip === 1 ? 1560 : W - 1560, gy + 80, ri(rng, 300, 340), d, { face: true }), [1370, gy - 220, 380, 310])
      if (d >= 2) add(ctx, fenceRun(flip === 1 ? 1760 : 120, gy + 130, 240, 3), null)
      if (d === 3) add(ctx, bat(flip === 1 ? 1800 : 260, 480, 160, d) + grassTuft(400, gy + 160, 80) + rockEl(rng, 1150, gy + 200, 70), null)
      return { ...ctx, alt: `A horned owl${d >= 2 ? ' and a little owl' : ''} on a gnarled old tree${night ? ' in the moonlight' : ''}` }
    },
  },
  {
    id: 'scarecrow-corn',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v, { night: v % 3 === 0 })
      const gy = ri(rng, 1170, 1230)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      const sx = flip === 1 ? 820 : W - 820
      const ss = ri(rng, 560, 610)
      add(ctx, scarecrow(sx, gy + 10, ss, d), [sx - ss * 0.6, gy - ss * 1.6, ss * 1.2, ss * 1.65])
      if (d >= 2) add(ctx, crow(sx + 0.42 * ss * flip, gy - 1.02 * ss, 120, -flip), null)
      // corn rows (spaced so blades never tangle)
      const nCorn = d === 1 ? 2 : d === 2 ? 3 : 4
      for (let i = 0; i < nCorn; i++) {
        const cx2 = (flip === 1 ? 1320 : W - 1320) + flip * i * 210
        add(ctx, corn(cx2, gy + 60 + (i % 2) * 70, ri(rng, 480, 560), d), [cx2 - 190, gy - 520, 380, 600])
      }
      add(ctx, pumpkin(flip === 1 ? 320 : W - 320, gy + 100, ri(rng, 260, 300), d, { face: d >= 2 }), [170, gy - 180, 320, 280])
      if (d === 3) add(ctx, vine(rng, 180, 620, gy + 200, d) + grassTuft(1024, gy + 180, 75), null)
      return { ...ctx, alt: `A happy scarecrow guarding the corn field${night ? ' at dusk' : ''}` }
    },
  },
]

export default {
  id: 'halloween',
  contentVersion: '2026.12.3',
  geoMotifs: ['pumpkin', 'ghost', 'bat', 'candy', 'moon', 'star'],
  scenes: SCENES,
}
