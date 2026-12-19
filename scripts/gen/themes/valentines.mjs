// Valentine's Day — scene module. Hearts, cards, lovebirds, swans, cookies.
// Warm daytime scenes; v drives mirror, counts, decorations.

import {
  W, H, el, makeCtx, add, sky, hills, ground, ri, rf, pick, chance,
  C, E, R, P, POLY, LN, OPEN, TRI, DOT, BLOB, CURVE, pmap, curveD,
  halfDiscRow, triRow, starEl, cloudEl, spiralD, grassTuft, rockEl, flowerEl, fenceRun,
} from '../lib.mjs'

const r0 = Math.round

// ---------------- figures ----------------

/** classic heart, closed */
function heart(x, y, s, extra = {}) {
  return P(
    `M ${r0(x)} ${r0(y + s * 0.32)} ` +
      `C ${r0(x - s * 0.62)} ${r0(y - s * 0.06)} ${r0(x - s * 0.42)} ${r0(y - s * 0.52)} ${r0(x)} ${r0(y - 0.22 * s)} ` +
      `C ${r0(x + s * 0.42)} ${r0(y - s * 0.52)} ${r0(x + s * 0.62)} ${r0(y - s * 0.06)} ${r0(x)} ${r0(y + s * 0.32)} Z`,
    extra,
  )
}

/** envelope with heart seal and open flap */
function envelope(x, y, w, h, d, sealed = true) {
  let e = R(x - w / 2, y - h / 2, w, h, 8)
  e += OPEN(`M ${r0(x - w / 2)} ${r0(y - h / 2)} L ${r0(x)} ${r0(y + h * 0.12)} L ${r0(x + w / 2)} ${r0(y - h / 2)}`)
  if (sealed) e += heart(x, y + h * 0.02, w * 0.2)
  if (d === 3) e += LN(x - w / 2, y + h / 2, x - w * 0.14, y + h * 0.06) + LN(x + w / 2, y + h / 2, x + w * 0.14, y + h * 0.06)
  return e
}

/** kid in shirt+pants; poses: stand | wave | cheer | hold | raise (same rig as new-year, no party hat) */
function child(x, baseY, s, d, { pose = 'stand', flip = 1, bow = false } = {}) {
  const u = (pts) => pmap(pts, x, baseY, s, flip)
  let e = ''
  e += E(x - s * 0.15 * flip, baseY - s * 0.04, s * 0.11, s * 0.06) + E(x + s * 0.17 * flip, baseY - s * 0.04, s * 0.11, s * 0.06)
  e += R(x - s * 0.2, baseY - s * 0.36, s * 0.15, s * 0.32, 10) + R(x + s * 0.05, baseY - s * 0.36, s * 0.15, s * 0.32, 10)
  e += BLOB(u([[-0.3, -0.34], [-0.32, -0.66], [-0.18, -0.76], [0.18, -0.76], [0.32, -0.66], [0.3, -0.34]]))
  if (d >= 2) e += heart(x, baseY - s * 0.55, s * 0.14)
  if (d === 3) e += OPEN(`M ${r0(x - s * 0.28)} ${r0(baseY - s * 0.42)} q ${r0(s * 0.28)} ${r0(s * 0.08)} ${r0(s * 0.56)} 0`)
  const sh = baseY - s * 0.7
  if (pose === 'cheer') {
    e += BLOB(u([[-0.22, -0.72], [-0.46, -0.95], [-0.4, -1.03], [-0.15, -0.78]])) + C(x - s * 0.47 * flip, sh - s * 0.37, s * 0.085)
    e += BLOB(u([[0.22, -0.72], [0.46, -0.95], [0.4, -1.03], [0.15, -0.78]])) + C(x + s * 0.47 * flip, sh - s * 0.37, s * 0.085)
  } else if (pose === 'wave') {
    e += BLOB(u([[0.22, -0.72], [0.46, -0.95], [0.4, -1.03], [0.15, -0.78]])) + C(x + s * 0.47 * flip, sh - s * 0.37, s * 0.085)
    e += BLOB(u([[-0.22, -0.7], [-0.4, -0.46], [-0.33, -0.4], [-0.14, -0.64]])) + C(x - s * 0.39 * flip, sh + s * 0.28, s * 0.085)
  } else if (pose === 'hold') {
    e += BLOB(u([[0.22, -0.7], [0.48, -0.6], [0.47, -0.51], [0.18, -0.62]])) + C(x + s * 0.5 * flip, sh + s * 0.14, s * 0.085)
    e += BLOB(u([[-0.22, -0.7], [-0.48, -0.6], [-0.47, -0.51], [-0.18, -0.62]])) + C(x - s * 0.5 * flip, sh + s * 0.14, s * 0.085)
  } else if (pose === 'raise') {
    e += BLOB(u([[0.22, -0.72], [0.42, -0.98], [0.35, -1.05], [0.14, -0.78]])) + C(x + s * 0.4 * flip, sh - s * 0.4, s * 0.085)
    e += BLOB(u([[-0.22, -0.7], [-0.4, -0.46], [-0.33, -0.4], [-0.14, -0.64]])) + C(x - s * 0.39 * flip, sh + s * 0.28, s * 0.085)
  } else {
    e += BLOB(u([[0.22, -0.7], [0.4, -0.46], [0.33, -0.4], [0.14, -0.64]])) + C(x + s * 0.39 * flip, sh + s * 0.28, s * 0.085)
    e += BLOB(u([[-0.22, -0.7], [-0.4, -0.46], [-0.33, -0.4], [-0.14, -0.64]])) + C(x - s * 0.39 * flip, sh + s * 0.28, s * 0.085)
  }
  const hy = baseY - s * 0.97
  e += C(x, hy, s * 0.24)
  e += P(`M ${r0(x - s * 0.24)} ${r0(hy - s * 0.05)} a ${r0(s * 0.24)} ${r0(s * 0.24)} 0 0 1 ${r0(s * 0.48)} 0 Z`)
  e += DOT(x - s * 0.085 * flip, hy, s * 0.025) + DOT(x + s * 0.085 * flip, hy, s * 0.025)
  e += OPEN(`M ${r0(x - s * 0.07)} ${r0(hy + s * 0.1)} q ${r0(s * 0.07)} ${r0(s * 0.055)} ${r0(s * 0.14)} 0`)
  if (d === 3) e += C(x - s * 0.165 * flip, hy + s * 0.06, s * 0.035) + C(x + s * 0.165 * flip, hy + s * 0.06, s * 0.035)
  if (bow) e += TRI(x - s * 0.06, hy - s * 0.26, x - s * 0.2, hy - s * 0.34, x - s * 0.06, hy - s * 0.36) + TRI(x + 0, hy - s * 0.26, x + s * 0.14, hy - s * 0.38, x + s * 0.02, hy - s * 0.38) + C(x - s * 0.02, hy - s * 0.3, s * 0.035)
  return e
}

/** curbside mailbox on a post with an open slot and flag */
function mailbox(x, baseY, s, d) {
  let e = R(x - s * 0.08, baseY - s * 0.9, s * 0.16, s * 0.9)
  e += P(
    `M ${r0(x - s * 0.55)} ${r0(baseY - s * 0.9)} L ${r0(x + s * 0.35)} ${r0(baseY - s * 0.9)} ` +
      `A ${r0(s * 0.33)} ${r0(s * 0.33)} 0 0 0 ${r0(x + s * 0.35)} ${r0(baseY - s * 1.56)} ` +
      `L ${r0(x - s * 0.55)} ${r0(baseY - s * 1.56)} Z`,
  )
  e += E(x - s * 0.55, baseY - s * 1.23, s * 0.1, s * 0.33)
  e += E(x - s * 0.55, baseY - s * 1.23, s * 0.05, s * 0.2)
  if (d >= 2) {
    e += LN(x - s * 0.3, baseY - s * 0.9, x - s * 0.3, baseY - s * 1.56)
    e += R(x + s * 0.42, baseY - s * 1.62, s * 0.07, s * 0.3) + heart(x + s * 0.455, baseY - s * 1.7, s * 0.16)
  }
  if (d === 3) e += heart(x + 0.02 * s, baseY - s * 1.23, s * 0.22)
  return e
}

/** ladybug-style lovebug with heart spots and antennae */
function lovebug(x, baseY, s, d, flip = 1) {
  let e = ''
  // legs
  for (const lx of [-0.3, 0, 0.3]) e += LN(x + lx * s, baseY - s * 0.1, x + lx * s - 0.08 * s, baseY)
  // dome body
  e += P(`M ${r0(x - s * 0.52)} ${r0(baseY - s * 0.12)} A ${r0(s * 0.52)} ${r0(s * 0.5)} 0 0 1 ${r0(x + s * 0.52)} ${r0(baseY - s * 0.12)} Z`)
  e += LN(x, baseY - s * 0.6, x, baseY - s * 0.12)
  // head + antennae with heart tips
  const hx = x + s * 0.6 * flip
  const hy = baseY - s * 0.28
  e += C(hx, hy, s * 0.2)
  e += DOT(hx - 0.06 * s * flip, hy - 0.04 * s, s * 0.025) + DOT(hx + 0.07 * s * flip, hy - 0.04 * s, s * 0.025)
  e += OPEN(`M ${r0(hx - 0.04 * s)} ${r0(hy + 0.07 * s)} q ${r0(0.05 * s)} ${r0(0.04 * s)} ${r0(0.1 * s)} 0`)
  e += OPEN(`M ${r0(hx - 0.08 * s * flip)} ${r0(hy - 0.18 * s)} q ${r0(-0.08 * s * flip)} ${r0(-0.12 * s)} ${r0(-0.14 * s * flip)} ${r0(-0.2 * s)}`)
  e += OPEN(`M ${r0(hx + 0.08 * s * flip)} ${r0(hy - 0.18 * s)} q ${r0(0.04 * s * flip)} ${r0(-0.14 * s)} ${r0(0.1 * s * flip)} ${r0(-0.22 * s)}`)
  e += heart(hx - 0.24 * s * flip, hy - 0.46 * s, s * 0.14) + heart(hx + 0.2 * s * flip, hy - 0.48 * s, s * 0.14)
  // heart spots
  const spots = d === 1 ? 2 : d === 2 ? 3 : 4
  const sx = [[-0.26, -0.38], [0.16, -0.42], [-0.08, -0.22], [0.3, -0.24]]
  for (let i = 0; i < spots; i++) e += heart(x + sx[i][0] * s, baseY + sx[i][1] * s, s * 0.16)
  return e
}

/** teddy bear with small wings and a heart wand */
function cupidTeddy(x, baseY, s, d, flip = 1) {
  const u = (pts) => pmap(pts, x, baseY, s, flip)
  let e = ''
  // wings first (bases buried)
  e += BLOB(u([[-0.34, -0.62], [-0.62, -0.78], [-0.66, -0.62], [-0.4, -0.5]]))
  e += BLOB(u([[-0.34, -0.5], [-0.58, -0.56], [-0.58, -0.44], [-0.36, -0.4]]))
  // legs
  e += E(x - s * 0.22, baseY - s * 0.08, s * 0.14, s * 0.1) + E(x + s * 0.22, baseY - s * 0.08, s * 0.14, s * 0.1)
  // body
  e += E(x, baseY - s * 0.38, s * 0.34, s * 0.34)
  if (d >= 2) e += E(x, baseY - s * 0.34, s * 0.18, s * 0.2)
  // arms: one up holding wand
  e += BLOB(u([[0.26, -0.56], [0.48, -0.74], [0.42, -0.82], [0.2, -0.64]]))
  e += BLOB(u([[-0.26, -0.56], [-0.44, -0.42], [-0.38, -0.34], [-0.18, -0.48]]))
  // head + ears + face
  const hy = baseY - s * 0.92
  e += C(x - s * 0.17, hy - s * 0.17, s * 0.09) + C(x + s * 0.17, hy - s * 0.17, s * 0.09)
  e += C(x, hy, s * 0.24)
  if (d >= 2) e += C(x - s * 0.17, hy - s * 0.17, s * 0.045) + C(x + s * 0.17, hy - s * 0.17, s * 0.045)
  e += E(x, hy + s * 0.08, s * 0.1, s * 0.07)
  e += DOT(x, hy + s * 0.05, s * 0.028)
  e += DOT(x - s * 0.08, hy - 0.03 * s, s * 0.024) + DOT(x + s * 0.08, hy - 0.03 * s, s * 0.024)
  // wand with heart tip in the raised paw
  const wx = x + 0.46 * s * flip
  const wy2 = baseY - s * 0.78
  e += LN(wx, wy2, wx + 0.1 * s * flip, wy2 - 0.3 * s)
  e += heart(wx + 0.13 * s * flip, wy2 - 0.42 * s, s * 0.22)
  return e
}

/** small lovebird; flip = facing */
function lovebird(x, baseY, s, d, flip = 1) {
  let e = ''
  // tail feathers
  e += TRI(x - 0.4 * s * flip, baseY - 0.3 * s, x - 0.62 * s * flip, baseY - 0.44 * s, x - 0.56 * s * flip, baseY - 0.22 * s)
  // body
  e += BLOB(pmap([[-0.4, -0.3], [-0.2, -0.56], [0.2, -0.56], [0.38, -0.3], [0.2, -0.06], [-0.2, -0.06]], x, baseY, s, flip))
  // wing
  e += BLOB(pmap([[-0.18, -0.4], [0.1, -0.44], [0.16, -0.3], [-0.08, -0.24]], x, baseY, s, flip))
  // head + beak + eye
  const hx = x + 0.3 * s * flip
  const hy = baseY - 0.62 * s
  e += C(hx, hy, s * 0.18)
  e += TRI(hx + 0.15 * s * flip, hy - 0.03 * s, hx + 0.32 * s * flip, hy + 0.02 * s, hx + 0.15 * s * flip, hy + 0.07 * s)
  e += DOT(hx + 0.03 * s * flip, hy - 0.04 * s, s * 0.027)
  if (d >= 2) e += TRI(hx - 0.05 * s * flip, hy - 0.16 * s, hx + 0.06 * s * flip, hy - 0.14 * s, hx + 0.0 * s, hy - 0.26 * s)
  // feet
  e += LN(x - 0.08 * s, baseY - 0.06 * s, x - 0.08 * s, baseY) + LN(x + 0.08 * s, baseY - 0.06 * s, x + 0.08 * s, baseY)
  return e
}

/** swan on water; flip = facing */
function swan(x, wy, s, d, flip = 1) {
  const pt = (ux, uy) => `${r0(x + ux * s * flip)} ${r0(wy + uy * s)}`
  let e = ''
  // body with upswept tail
  e += P(`M ${pt(-0.6, -0.08)} Q ${pt(-0.72, -0.34)} ${pt(-0.52, -0.46)} Q ${pt(-0.45, -0.3)} ${pt(-0.3, -0.4)} Q ${pt(0.0, -0.5)} ${pt(0.3, -0.34)} L ${pt(0.34, -0.06)} Q ${pt(-0.1, 0.06)} ${pt(-0.6, -0.08)} Z`)
  // folded wing on the body
  e += P(`M ${pt(-0.42, -0.3)} Q ${pt(-0.14, -0.44)} ${pt(0.14, -0.32)} Q ${pt(-0.1, -0.16)} ${pt(-0.38, -0.2)} Z`)
  if (d === 3) e += OPEN(`M ${pt(-0.3, -0.27)} Q ${pt(-0.1, -0.35)} ${pt(0.06, -0.3)}`)
  // gently curved neck strip rising from the chest
  e += P(
    `M ${pt(0.22, -0.3)} Q ${pt(0.42, -0.4)} ${pt(0.42, -0.62)} Q ${pt(0.42, -0.82)} ${pt(0.46, -0.92)} ` +
      `L ${pt(0.6, -0.86)} Q ${pt(0.56, -0.74)} ${pt(0.56, -0.6)} Q ${pt(0.56, -0.34)} ${pt(0.36, -0.24)} Z`,
  )
  // head + beak + eye (head drawn over the neck top)
  e += C(x + 0.52 * s * flip, wy - 0.94 * s, s * 0.14)
  e += TRI(x + 0.65 * s * flip, wy - 0.99 * s, x + 0.82 * s * flip, wy - 0.93 * s, x + 0.65 * s * flip, wy - 0.88 * s)
  e += DOT(x + 0.55 * s * flip, wy - 0.96 * s, s * 0.028)
  if (d >= 2) e += OPEN(`M ${pt(0.42, -1.02)} Q ${pt(0.5, -1.06)} ${pt(0.58, -1.03)}`)
  return e
}

/** heart-shaped kite with crossbars and segmented bow tail */
function kite(x, y, s, d) {
  let e = heart(x, y, s)
  e += LN(x, y - 0.22 * s, x, y + 0.32 * s)
  if (d >= 2) e += LN(x - 0.3 * s, y - 0.05 * s, x + 0.3 * s, y - 0.05 * s)
  // segmented tail with bows (segments end at bows; no crossing)
  let ty = y + 0.32 * s
  let tx = x
  for (let i = 0; i < (d === 1 ? 2 : 3); i++) {
    const nx = tx + (i % 2 ? 0.22 : -0.22) * s
    const ny = ty + 0.42 * s
    e += OPEN(`M ${r0(tx)} ${r0(ty)} Q ${r0((tx + nx) / 2 + 0.1 * s)} ${r0((ty + ny) / 2)} ${r0(nx)} ${r0(ny)}`)
    e += TRI(nx - 0.12 * s, ny, nx, ny - 0.07 * s, nx, ny + 0.07 * s) + TRI(nx + 0.12 * s, ny, nx, ny - 0.07 * s, nx, ny + 0.07 * s)
    tx = nx
    ty = ny + 0.07 * s
  }
  return e
}

/** heart cookie with icing scallop */
function cookie(x, y, s, d) {
  let e = heart(x, y, s)
  if (d >= 2) e += heart(x, y, s * 0.6)
  if (d === 3) e += DOT(x - 0.1 * s, y - 0.05 * s, s * 0.035) + DOT(x + 0.12 * s, y - 0.08 * s, s * 0.035) + DOT(x, y + 0.08 * s, s * 0.035)
  return e
}

/** puppy sitting with an envelope in its mouth */
function puppy(x, baseY, s, d, flip = 1) {
  const pt = (ux, uy) => `${r0(x + ux * s * flip)} ${r0(baseY + uy * s)}`
  let e = ''
  e += P(`M ${pt(-0.42, -0.26)} Q ${pt(-0.62, -0.4)} ${pt(-0.58, -0.6)} Q ${pt(-0.5, -0.42)} ${pt(-0.34, -0.34)} Z`) // tail
  e += P(`M ${pt(-0.44, 0)} Q ${pt(-0.52, -0.42)} ${pt(-0.22, -0.62)} Q ${pt(0.05, -0.76)} ${pt(0.22, -0.6)} L ${pt(0.3, -0.05)} Q ${pt(0.3, 0)} ${pt(0.24, 0)} Z`)
  e += P(`M ${pt(0.05, -0.42)} L ${pt(0.15, -0.42)} L ${pt(0.17, -0.04)} L ${pt(0.03, -0.04)} Z`)
  e += E(x + 0.1 * s * flip, baseY - 0.035 * s, s * 0.1, s * 0.05) + E(x - 0.26 * s * flip, baseY - 0.035 * s, s * 0.12, s * 0.055)
  const hx = x + 0.18 * s * flip
  const hy = baseY - 0.88 * s
  e += C(hx, hy, s * 0.26)
  e += E(hx + 0.16 * s * flip, hy + 0.1 * s, s * 0.14, s * 0.1)
  e += DOT(hx + 0.26 * s * flip, hy + 0.06 * s, s * 0.038)
  e += DOT(hx - 0.08 * s * flip, hy - 0.04 * s, s * 0.027) + DOT(hx + 0.07 * s * flip, hy - 0.05 * s, s * 0.027)
  e += P(`M ${pt(0.0, -1.06)} Q ${pt(-0.18, -1.1)} ${pt(-0.22, -0.84)} Q ${pt(-0.23, -0.68)} ${pt(-0.12, -0.66)} Q ${pt(-0.06, -0.8)} ${pt(0.0, -1.06)} Z`)
  e += P(`M ${pt(0.3, -1.04)} Q ${pt(0.46, -1.06)} ${pt(0.48, -0.82)} Q ${pt(0.48, -0.68)} ${pt(0.38, -0.67)} Q ${pt(0.34, -0.82)} ${pt(0.3, -1.04)} Z`)
  // envelope held in mouth
  e += R(hx + 0.1 * s * flip, hy + 0.18 * s, 0.52 * s * flip < 0 ? -0.52 * s : 0.52 * s, 0.34 * s, 6, flip === -1 ? { transform: `translate(${r0(-0.52 * s)} 0)` } : {})
  const ex = hx + (flip === 1 ? 0.36 * s : -0.36 * s)
  e += OPEN(`M ${r0(ex - 0.26 * s)} ${r0(hy + 0.18 * s)} L ${r0(ex)} ${r0(hy + 0.34 * s)} L ${r0(ex + 0.26 * s)} ${r0(hy + 0.18 * s)}`)
  if (d >= 2) e += heart(ex, hy + 0.4 * s, 0.12 * s)
  if (d === 3) e += C(x - 0.18 * s * flip, baseY - 0.4 * s, s * 0.05) + C(x - 0.02 * s * flip, baseY - 0.52 * s, s * 0.04)
  return e
}

/** floating hearts filling sky space */
function heartsAbout(rng, n, x, y, w, h) {
  let e = ''
  for (let i = 0; i < n; i++) e += heart(x + rng() * w, y + rng() * h, ri(rng, 40, 90))
  return e
}

// ---------------- scenes ----------------

function dayBase(rng, d, v, opts = {}) {
  const ctx = makeCtx()
  sky(ctx, rng, { mode: opts.mode ?? 'sun', clouds: ri(rng, 2, 3), maxY: opts.skyMax ?? 420 })
  return ctx
}

const SCENES = [
  {
    id: 'mailing-valentines',
    build(rng, d, v) {
      const ctx = dayBase(rng, d, v)
      const gy = ri(rng, 1230, 1280)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      const mx = 1024 + flip * 300
      add(ctx, mailbox(mx, gy + 10, ri(rng, 560, 610), d), [mx - 380, gy - 1030, 760, 1040])
      const kx = mx - flip * 620
      add(ctx, child(kx, gy + 24, 500, d, { pose: 'raise', flip }), [kx - 280, gy - 780, 560, 810])
      // the envelope going in, at the raised hand
      add(ctx, envelope(kx + flip * 500 * 0.42, gy - 500 * 1.12, 300, 200, d), null)
      add(ctx, heartsAbout(rng, d === 1 ? 3 : d === 2 ? 5 : 7, 350, 420, 1350, 320), null)
      if (d >= 2) add(ctx, flowerEl(mx + flip * 320, gy + 90, 80) + flowerEl(kx - flip * 330, gy + 110, 70), null)
      if (d === 3) add(ctx, fenceRun(flip === 1 ? 130 : 1530, gy + 60, 390, 4), [120, gy - 140, 410, 220])
      return { ...ctx, alt: 'A child mails a big valentine into the mailbox while hearts float by' }
    },
  },
  {
    id: 'lovebug-picnic',
    build(rng, d, v) {
      const ctx = dayBase(rng, d, v)
      const gy = ri(rng, 1180, 1230)
      hills(ctx, rng, gy, d >= 2 ? 2 : 1)
      ground(ctx, rng, gy)
      // picnic blanket with checker
      const bx = 1024
      add(ctx, POLY([[bx - 700, H - 120], [bx + 700, H - 120], [bx + 470, gy - 10], [bx - 470, gy - 10]]), [bx - 700, gy - 20, 1400, H - 120 - gy + 20])
      const checks = d === 1 ? 3 : d === 2 ? 4 : 5
      for (let i = 1; i < checks; i++) {
        const t = i / checks
        add(ctx, LN(bx - 700 + t * 230, H - 120 - t * (H - 110 - gy), bx + 700 - t * 230, H - 120 - t * (H - 110 - gy)), null)
        add(ctx, LN(bx - 700 + (1400 * i) / checks, H - 120, bx - 470 + (940 * i) / checks, gy - 10), null)
      }
      const flip = v % 2 ? -1 : 1
      const bs = ri(rng, 420, 460)
      add(ctx, lovebug(bx - flip * 380, gy - 60, bs, d, flip), [bx - flip * 380 - bs * 0.85, gy - 60 - bs * 0.85, bs * 1.7, bs * 0.95])
      add(ctx, lovebug(bx + flip * 400, gy - 40, bs * 0.8, d, -flip), [bx + flip * 400 - bs * 0.7, gy - 40 - bs * 0.7, bs * 1.4, bs * 0.8])
      // basket
      add(ctx, P(`M ${r0(bx - 170)} ${r0(gy + 120)} L ${r0(bx + 170)} ${r0(gy + 120)} L ${r0(bx + 130)} ${r0(gy + 330)} L ${r0(bx - 130)} ${r0(gy + 330)} Z`) + E(bx, gy + 120, 170, 40), null)
      if (d >= 2) add(ctx, OPEN(`M ${r0(bx - 120)} ${r0(gy + 120)} A 140 150 0 0 1 ${r0(bx + 120)} ${r0(gy + 120)}`) + LN(bx - 110, gy + 200, bx + 110, gy + 200), null)
      add(ctx, heartsAbout(rng, d === 1 ? 3 : 5, 350, 430, 1350, 280), null)
      if (d === 3) add(ctx, flowerEl(260, gy + 60, 90) + flowerEl(1800, gy + 80, 80) + grassTuft(420, gy + 160, 80), null)
      return { ...ctx, alt: 'Two lovebugs share a picnic on a checkered blanket' }
    },
  },
  {
    id: 'balloon-vendor',
    build(rng, d, v) {
      const ctx = dayBase(rng, d, v)
      const gy = ri(rng, 1230, 1280)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      const cx2 = 1024 + flip * 280
      // cart
      add(ctx, R(cx2 - 320, gy - 330, 640, 220, 16), [cx2 - 340, gy - 350, 680, 360])
      add(ctx, C(cx2 - 190, gy - 60, 95) + C(cx2 - 190, gy - 60, 42) + C(cx2 + 190, gy - 60, 95) + C(cx2 + 190, gy - 60, 42), null)
      if (d >= 2) add(ctx, halfDiscRow(cx2 - 300, gy - 330, 600, 5, -1), null)
      // bunch of big heart balloons on strings rising from the cart
      const n = d === 1 ? 3 : d === 2 ? 4 : 5
      const spots = [[-300, -780], [20, -920], [330, -760], [-150, -560], [190, -540]]
      for (let i = 0; i < n; i++) {
        const [ox, oy] = spots[i]
        const hs2 = ri(rng, 260, 320)
        add(ctx, LN(cx2 + ox * 0.25, gy - 330, cx2 + ox, gy + oy + hs2 * 0.36), null)
        add(ctx, heart(cx2 + ox, gy + oy, hs2), [cx2 + ox - hs2 * 0.65, gy + oy - hs2 * 0.6, hs2 * 1.3, hs2 * 1.2])
        if (d === 3) add(ctx, heart(cx2 + ox - hs2 * 0.14, gy + oy - hs2 * 0.1, hs2 * 0.3), null)
      }
      const kx = cx2 - flip * 680
      add(ctx, child(kx, gy + 24, 480, d, { pose: 'raise', flip }), [kx - 270, gy - 750, 540, 780])
      add(ctx, heart(kx + flip * 480 * 0.42, gy - 480 * 1.25, 170), null)
      add(ctx, LN(kx + flip * 480 * 0.4, gy - 480 * 1.06, kx + flip * 480 * 0.42, gy - 480 * 1.17), null)
      if (d === 3) add(ctx, grassTuft(300, gy + 150, 80) + flowerEl(1780, gy + 90, 80), null)
      return { ...ctx, alt: 'A child picks a heart balloon from the balloon cart' }
    },
  },
  {
    id: 'cookie-baking',
    build(rng, d, v) {
      const ctx = makeCtx()
      add(ctx, R(70, 70, W - 140, H - 140, 26), [70, 70, W - 140, H - 140])
      // window with heart curtains
      const wx = v % 2 ? 1420 : 300
      add(ctx, R(wx, 240, 330, 330, 12) + LN(wx + 165, 240, wx + 165, 570) + LN(wx, 405, wx + 330, 405), [wx - 20, 220, 370, 370])
      add(ctx, heart(wx + 60, 180, 70) + heart(wx + 270, 180, 70), null)
      // oven in back
      const ox = v % 2 ? 350 : 1450
      add(ctx, R(ox - 240, 500, 480, 560, 14), [ox - 260, 480, 520, 580])
      add(ctx, R(ox - 180, 640, 360, 300, 10) + OPEN(`M ${r0(ox - 140)} ${r0(690)} Q ${r0(ox)} ${r0(650)} ${r0(ox + 140)} ${r0(690)}`), null)
      add(ctx, C(ox - 120, 560, 30) + C(ox, 560, 30) + C(ox + 120, 560, 30), null)
      if (d >= 2) add(ctx, heart(ox, 800, 90), null)
      // table with big cookie tray
      const gy = 1330
      add(ctx, R(380, gy - 420, 1300, 90, 14) + R(470, gy - 330, 90, 330) + R(1500, gy - 330, 90, 330), [360, gy - 440, 1340, 450])
      add(ctx, R(600, gy - 540, 880, 130, 16), null)
      const n = d === 1 ? 3 : d === 2 ? 4 : 5
      for (let i = 0; i < n; i++) add(ctx, cookie(720 + (i * 640) / (n - 1), gy - 475, 180, d), null)
      // kid with oven mitt raising a cookie
      const kx = v % 2 ? 1700 : 340
      add(ctx, child(kx, H - 100, 460, d, { pose: 'raise', flip: v % 2 ? -1 : 1 }), [kx - 260, H - 820, 520, 730])
      add(ctx, cookie(kx + (v % 2 ? -1 : 1) * 460 * 0.42, H - 100 - 460 * 1.15, 180, d), null)
      if (d === 3) add(ctx, halfDiscRow(400, gy - 420, 1280, 9, 1), null)
      return { ...ctx, alt: 'Baking heart cookies: a tray fresh from the oven and one held up to show' }
    },
  },
  {
    id: 'cupid-teddy',
    build(rng, d, v) {
      const ctx = makeCtx()
      sky(ctx, rng, { mode: 'none', clouds: 0, maxY: 420 })
      // big cloud platform
      const flip = v % 2 ? -1 : 1
      const cy2 = 1100
      add(ctx, cloudEl(700, cy2, 420, 5) + cloudEl(1400, cy2 + 60, 360, 4), [260, cy2 - 240, 1600, 320])
      add(ctx, cloudEl(260, 420, 170, 4) + cloudEl(1800, 360, 150, 3) + cloudEl(1024, 240, 130, 3), [100, 220, 1850, 320])
      const ts = ri(rng, 560, 620)
      add(ctx, cupidTeddy(1024 - flip * 200, cy2 - 10, ts, d, flip), [1024 - flip * 200 - ts * 0.7, cy2 - ts * 1.5, ts * 1.4, ts * 1.55])
      const hn = d === 1 ? 4 : d === 2 ? 6 : 8
      const hs = [[380, 620], [1560, 540], [520, 300], [1450, 860], [260, 860], [1750, 300], [800, 420], [1250, 300]]
      for (let i = 0; i < hn; i++) add(ctx, heart(hs[i][0], hs[i][1], ri(rng, 90, 150)), i < 3 ? [hs[i][0] - 100, hs[i][1] - 100, 200, 200] : null)
      if (d >= 2) add(ctx, lovebird(1500, cy2 - 20, 260, d, -flip), null)
      if (d === 3) add(ctx, starEl(300, 1350, 40) + starEl(1750, 1300, 36), null)
      return { ...ctx, alt: 'A winged teddy bear waves a heart wand from a big soft cloud' }
    },
  },
  {
    id: 'flower-shop',
    build(rng, d, v) {
      const ctx = dayBase(rng, d, v)
      const gy = ri(rng, 1240, 1290)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      const sx = 1024 + flip * 160
      // stand with scalloped awning
      add(ctx, R(sx - 560, gy - 620, 1120, 620), [sx - 580, gy - 1050, 1160, 1070])
      add(ctx, R(sx - 620, gy - 1050, 1240, 150, 14), null)
      add(ctx, halfDiscRow(sx - 600, gy - 900, 1200, 8, 1), null)
      add(ctx, LN(sx - 560, gy - 620, sx - 560, gy - 900) + LN(sx + 560, gy - 620, sx + 560, gy - 900), null)
      // shelf rows of potted flowers
      const rows = d === 1 ? 1 : 2
      for (let r = 0; r < rows; r++) {
        const sy = gy - 480 + r * 260
        add(ctx, LN(sx - 520, sy + 150, sx + 520, sy + 150), null)
        const n = d === 1 ? 3 : d === 2 ? 4 : 5
        for (let i = 0; i < n; i++) {
          const px = sx - 420 + (840 * i) / (n - 1)
          add(ctx, POLY([[px - 70, sy + 40], [px + 70, sy + 40], [px + 50, sy + 150], [px - 50, sy + 150]]), null)
          add(ctx, flowerEl(px, sy + 40, 85, 5 + (i % 2)), null)
        }
      }
      const kx = sx - flip * 840
      add(ctx, child(kx, gy + 26, 460, d, { pose: 'hold', flip }), [kx - 260, gy - 720, 520, 750])
      add(ctx, flowerEl(kx + flip * 230, gy - 460, 95), null)
      add(ctx, heartsAbout(rng, d === 1 ? 2 : 4, 300, 430, 1400, 240), null)
      if (d === 3) add(ctx, grassTuft(240, gy + 140, 80) + grassTuft(1820, gy + 160, 80), null)
      return { ...ctx, alt: 'A child buys a flower at the valentine flower stand' }
    },
  },
  {
    id: 'lovebirds-branch',
    build(rng, d, v) {
      const ctx = dayBase(rng, d, v, { skyMax: 360 })
      const flip = v % 2 ? -1 : 1
      const by = ri(rng, 760, 830)
      // thick bough spanning the page with a knot and bark lines
      add(ctx, BLOB([[-40, by - 70], [500, by - 95], [1100, by - 65], [1700, by - 95], [W + 40, by - 70], [W + 40, by + 70], [1500, by + 95], [800, by + 65], [-40, by + 90]]), [0, by - 110, W, 220])
      if (d >= 2) add(ctx, OPEN(`M 240 ${r0(by + 10)} q 90 -18 180 0`) + OPEN(`M 1620 ${r0(by - 10)} q 90 18 180 0`), null)
      // leafy clumps along the bough
      add(ctx, cloudEl(330, by - 150, 180, 4) + cloudEl(1770, by - 140, 170, 4), [140, by - 300, 380, 200])
      if (d >= 2) add(ctx, cloudEl(1024, by + 180, 150, 4), null)
      ctx.boxes.push([1580, by - 290, 380, 200])
      // the pair of lovebirds, big
      const bs = ri(rng, 470, 520)
      add(ctx, lovebird(1024 - 330 * flip, by - 70, bs, d, flip), [1024 - 330 * flip - bs * 0.7, by - 70 - bs * 0.95, bs * 1.4, bs])
      add(ctx, lovebird(1024 + 330 * flip, by - 70, bs * 0.94, d, -flip), [1024 + 330 * flip - bs * 0.7, by - 70 - bs * 0.95, bs * 1.4, bs])
      add(ctx, heart(1024, by - 620, 240), [904, by - 760, 240, 260])
      if (d === 3) add(ctx, heart(980, by - 580, 70), null)
      // hanging hearts from the bough on short strings
      const hn = d === 1 ? 2 : d === 2 ? 3 : 4
      const hxs = [560, 1480, 260, 1800]
      for (let i = 0; i < hn; i++) {
        const hx = hxs[i]
        add(ctx, LN(hx, by + 80, hx, by + 210) + heart(hx, by + 300, 150), null)
      }
      const gy = 1270
      ground(ctx, rng, gy)
      if (d >= 2) add(ctx, flowerEl(flip === 1 ? 1750 : 300, gy + 90, 95) + flowerEl(flip === 1 ? 1500 : 550, gy + 130, 75), null)
      if (d === 3) add(ctx, grassTuft(400, gy + 150, 85) + grassTuft(1200, gy + 170, 75) + rockEl(rng, 800, gy + 190, 80), null)
      return { ...ctx, alt: 'Two lovebirds share a branch with hearts hanging below' }
    },
  },
  {
    id: 'heart-kite',
    build(rng, d, v) {
      const ctx = dayBase(rng, d, v)
      const gy = ri(rng, 1250, 1300)
      hills(ctx, rng, gy, 2)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      const kx = 1024 - flip * 420
      add(ctx, child(kx, gy + 24, 520, d, { pose: 'raise', flip }), [kx - 290, gy - 810, 580, 840])
      const kiteX = kx + flip * 760
      const kiteY = 460
      add(ctx, kite(kiteX, kiteY, ri(rng, 300, 340), d), [kiteX - 220, kiteY - 220, 440, 700])
      // string from raised hand to kite, one smooth curve that stops at the kite edge
      add(ctx, OPEN(`M ${r0(kx + flip * 520 * 0.4)} ${r0(gy - 520 * 1.1)} Q ${r0(kx + flip * 500)} ${r0(gy - 900)} ${r0(kiteX - flip * 180)} ${r0(kiteY + 120)}`), null)
      add(ctx, heartsAbout(rng, d === 1 ? 2 : 4, 300, 500, 800, 300), null)
      if (d >= 2) add(ctx, lovebird(flip === 1 ? 420 : 1620, gy + 40, 240, d, flip), null)
      if (d === 3) add(ctx, flowerEl(260, gy + 90, 85) + flowerEl(1800, gy + 110, 80) + grassTuft(1500, gy + 170, 80), null)
      return { ...ctx, alt: 'A child flies a big heart kite with a bow tail' }
    },
  },
  {
    id: 'candy-box',
    build(rng, d, v) {
      const ctx = makeCtx()
      add(ctx, R(70, 70, W - 140, H - 140, 26), [70, 70, W - 140, H - 140])
      const flip = v % 2 ? -1 : 1
      // table surface: two segments that stop at the candy tray edges
      {
        const tbx = 1024 - flip * 100
        add(ctx, LN(70, 1150, tbx - 640, 1150) + LN(tbx + 640, 1150, W - 70, 1150), null)
        ctx.boxes.push([70, 1100, W - 140, 400])
      }
      // big open candy box: heart-lid leaning behind, deep tray in front
      const bx = 1024 - flip * 100
      add(ctx, R(bx - 560, 330, 1120, 330, 24), [bx - 580, 310, 1160, 370]) // lid leaning
      add(ctx, heart(bx, 500, 240), null)
      if (d >= 2) add(ctx, LN(bx - 560, 420, bx - 330, 420) + LN(bx + 330, 420, bx + 560, 420), null)
      add(ctx, R(bx - 640, 680, 1280, 440, 24), [bx - 660, 660, 1320, 480]) // tray
      // two packed rows of big chocolates
      const perRow = d === 1 ? 3 : 4
      for (let row = 0; row < 2; row++) {
        const cy2 = 790 + row * 220
        for (let i = 0; i < perRow; i++) {
          const cx2 = bx - 480 + (960 * i) / (perRow - 1) + (row % 2 ? 60 : 0)
          const kind = (i + row) % 3
          if (kind === 0) add(ctx, C(cx2, cy2, 100), null)
          else if (kind === 1) add(ctx, R(cx2 - 90, cy2 - 90, 180, 180, 20), null)
          else add(ctx, heart(cx2, cy2 + 10, 150), null)
          if (d >= 2) add(ctx, kind === 0 ? OPEN(spiralD(cx2, cy2, 8, 55, 1.6)) : kind === 1 ? LN(cx2 - 60, cy2, cx2 + 60, cy2) : heart(cx2, cy2 + 5, 60), null)
        }
      }
      if (d >= 2) add(ctx, halfDiscRow(bx - 620, 1120, 1240, 10, 1), null)
      // ribbon bow and a rose on the table in front
      const rx = bx + flip * 460
      add(ctx, TRI(rx - 190, 1290, rx - 12, 1220, rx - 12, 1360) + TRI(rx + 190, 1290, rx + 12, 1220, rx + 12, 1360) + C(rx, 1290, 50), [rx - 210, 1200, 420, 180])
      if (d >= 2) {
        const fx = bx - flip * 480
        add(ctx, LN(fx, 1380, fx + flip * 50, 1230) + E(fx + flip * 62, 1195, 70, 82) + OPEN(spiralD(fx + flip * 62, 1195, 9, 46, 1.5)), [fx - 90, 1130, 200, 270])
      }
      add(ctx, heartsAbout(rng, d === 1 ? 2 : 4, 220, 150, 1600, 180), null)
      if (d === 3) add(ctx, halfDiscRow(90, 1270, W - 180, 12, -1), null)
      return { ...ctx, alt: 'A big open box of chocolates with a ribbon bow and a rose' }
    },
  },
  {
    id: 'puppy-card',
    build(rng, d, v) {
      const ctx = dayBase(rng, d, v)
      const gy = ri(rng, 1230, 1280)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      const ps = ri(rng, 640, 700)
      const px = 1024 + flip * 240
      add(ctx, puppy(px, gy + 10, ps, d, -flip), [px - ps * 0.75, gy - ps * 1.35, ps * 1.5, ps * 1.4])
      const kx = px - flip * 780
      add(ctx, child(kx, gy + 26, 470, d, { pose: 'hold', flip }), [kx - 270, gy - 740, 540, 770])
      add(ctx, heartsAbout(rng, d === 1 ? 3 : 5, 320, 430, 1400, 280), null)
      if (d >= 2) add(ctx, E(flip === 1 ? 320 : 1730, gy + 150, 120, 50) + R((flip === 1 ? 320 : 1730) - 30, gy + 120, 60, 30, 10), null) // dog bowl
      if (d === 3) add(ctx, grassTuft(260, gy + 150, 80) + flowerEl(1800, gy + 100, 85) + rockEl(rng, 600, gy + 190, 70), null)
      return { ...ctx, alt: 'A puppy delivers a valentine card to a child' }
    },
  },
  {
    id: 'swan-pond',
    build(rng, d, v) {
      const ctx = dayBase(rng, d, v)
      const gy = ri(rng, 1050, 1110)
      hills(ctx, rng, gy, d >= 2 ? 2 : 1)
      ground(ctx, rng, gy)
      // pond
      add(ctx, E(1024, 1280, 820, 210), [204, 1070, 1640, 420])
      const flip = v % 2 ? -1 : 1
      const ss = ri(rng, 420, 460)
      add(ctx, swan(1024 - 430 * flip, 1270, ss, d, flip), [1024 - 430 * flip - ss * 0.7, 1270 - ss * 1.05, ss * 1.4, ss * 1.1])
      add(ctx, swan(1024 + 430 * flip, 1270, ss * 0.96, d, -flip), [1024 + 430 * flip - ss * 0.7, 1270 - ss * 1.05, ss * 1.4, ss * 1.1])
      add(ctx, heart(1024, 760, 200), null)
      if (d === 3) add(ctx, heart(1024, 560, 90), null)
      if (d >= 2) add(ctx, CURVE([[520, 1340], [700, 1390], [900, 1350]]) + CURVE([[1150, 1390], [1340, 1340], [1520, 1390]]), null)
      // cattails rooted at the banks, outside the pond
      for (const cx2 of v % 2 ? [130, 1930] : [110, 1950]) {
        add(ctx, LN(cx2, gy + 320, cx2, gy - 60) + E(cx2, gy - 110, 28, 76) + grassTuft(cx2, gy + 320, 90), [cx2 - 60, gy - 190, 120, 520])
        if (d >= 2) add(ctx, LN(cx2 + 64, gy + 300, cx2 + 64, gy + 40) + E(cx2 + 64, gy, 22, 58), null)
      }
      add(ctx, heartsAbout(rng, d === 1 ? 2 : 4, 400, 380, 1250, 200), null)
      if (d === 3) add(ctx, grassTuft(500, gy + 120, 80) + grassTuft(1550, gy + 140, 80) + flowerEl(700, gy + 80, 70), null)
      return { ...ctx, alt: 'Two swans meet on the pond under a floating heart' }
    },
  },
  {
    id: 'bracelet-making',
    build(rng, d, v) {
      const ctx = makeCtx()
      add(ctx, R(70, 70, W - 140, H - 140, 26), [70, 70, W - 140, H - 140])
      // bunting of hearts
      add(ctx, OPEN(`M ${r0(170)} 230 Q 1024 330 ${r0(W - 170)} 230`), null)
      const hb = d === 1 ? 4 : 6
      for (let i = 0; i < hb; i++) {
        const t = (i + 0.5) / hb
        add(ctx, heart(170 + (W - 340) * t, 255 + 380 * t * (1 - t), 95), null)
      }
      ctx.boxes.push([150, 180, W - 300, 300])
      // worktable
      const gy = 1340
      add(ctx, R(330, gy - 430, 1400, 95, 14) + R(430, gy - 335, 95, 335) + R(1540, gy - 335, 95, 335), [310, gy - 450, 1440, 460])
      // bead string on the table: beads joined by short segments (no crossings)
      const by = gy - 480
      const bn = d === 1 ? 5 : d === 2 ? 7 : 9
      for (let i = 0; i < bn; i++) {
        const bx = 560 + (920 * i) / (bn - 1)
        const byy = by + Math.sin(i * 1.1) * 30
        if (i < bn - 1) {
          const nx = 560 + (920 * (i + 1)) / (bn - 1)
          const nyy = by + Math.sin((i + 1) * 1.1) * 30
          add(ctx, LN(bx + 38, byy, nx - 38, nyy), null)
        }
        add(ctx, i % 3 === 2 ? heart(bx, byy, 60) : C(bx, byy, 40), null)
      }
      // bead bowl
      add(ctx, P(`M ${r0(1620)} ${r0(by + 10)} A 110 85 0 0 0 1840 ${r0(by + 10)} Z`) + C(1680, by - 12, 22) + C(1730, by - 26, 22) + C(1785, by - 10, 22), null)
      // two kids at the table
      add(ctx, child(560, H - 100, 440, d, { pose: 'hold', flip: 1, bow: true }), [560 - 250, H - 790, 500, 700])
      add(ctx, child(1480, H - 100, 440, d, { pose: 'hold', flip: -1 }), [1480 - 250, H - 790, 500, 700])
      if (d === 3) add(ctx, halfDiscRow(350, gy - 430, 1380, 10, 1), null)
      return { ...ctx, alt: 'Two friends string heart beads into friendship bracelets' }
    },
  },
]

export default {
  id: 'valentines',
  contentVersion: '2026.12.3',
  geoMotifs: ['heart', 'flower', 'bird', 'envelope', 'bow', 'star'],
  scenes: SCENES,
}
