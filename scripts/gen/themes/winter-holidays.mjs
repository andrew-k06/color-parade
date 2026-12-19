// Winter Holidays — exemplar scene module (coloring-book quality bar).
// Each scene composes sky / background / midground subjects / foreground with
// curve-based figures that stand ON the ground line.

import {
  W, H, makeCtx, add, sky, hills, ground, ri, rf, pick, chance, shuffled,
  C, E, R, P, POLY, LN, OPEN, TRI, DOT, BLOB, CURVE, pmap, blobD, curveD,
  halfDiscRow, triRow, starEl, moonEl, sunEl, cloudEl, spiralD, grassTuft, rockEl, fenceRun,
} from '../lib.mjs'

// ---------------- figures ----------------

/** layered pine with wavy bough bottoms; height ~ 1.9*s */
function pine(x, baseY, s, d, snowCaps = true) {
  let e = R(x - s * 0.1, baseY - s * 0.34, s * 0.2, s * 0.36)
  if (d === 3) e += LN(x - s * 0.04, baseY - s * 0.3, x - s * 0.04, baseY - s * 0.06) + LN(x + s * 0.04, baseY - s * 0.26, x + s * 0.04, baseY - s * 0.02)
  const layers = [
    { w: s * 0.78, yb: baseY - s * 0.3, yt: baseY - s * 0.95 },
    { w: s * 0.6, yb: baseY - s * 0.78, yt: baseY - s * 1.4 },
    { w: s * 0.42, yb: baseY - s * 1.24, yt: baseY - s * 1.86 },
  ]
  for (const { w, yb, yt } of layers) {
    const bump = w / 2
    e += P(
      `M ${Math.round(x - w)} ${Math.round(yb)} ` +
        `A ${Math.round(bump * 0.68)} ${Math.round(bump * 0.68)} 0 0 0 ${Math.round(x - w + bump)} ${Math.round(yb)} ` +
        `A ${Math.round(bump * 0.68)} ${Math.round(bump * 0.68)} 0 0 0 ${Math.round(x)} ${Math.round(yb)} ` +
        `A ${Math.round(bump * 0.68)} ${Math.round(bump * 0.68)} 0 0 0 ${Math.round(x + w - bump)} ${Math.round(yb)} ` +
        `A ${Math.round(bump * 0.68)} ${Math.round(bump * 0.68)} 0 0 0 ${Math.round(x + w)} ${Math.round(yb)} ` +
        `L ${Math.round(x)} ${Math.round(yt)} Z`,
    )
    if (snowCaps && d >= 2) e += E(x, yt + (yb - yt) * 0.16, w * 0.2, s * 0.05)
  }
  return e
}

/** proper snowman: three balls, stick arms with twigs, hat or beanie, scarf */
function snowman(x, baseY, s, d, { hat = 'top', scarf = true, armsUp = false } = {}) {
  let e = ''
  const by = baseY - s * 0.38
  const my = baseY - s * 0.95
  const hy = baseY - s * 1.4
  e += C(x, by, s * 0.4) + C(x, my, s * 0.3) + C(x, hy, s * 0.22)
  // stick arms with twigs
  const ay = my - s * 0.05
  const lift = armsUp ? -s * 0.3 : -s * 0.05
  e += OPEN(`M ${Math.round(x - s * 0.28)} ${Math.round(ay)} L ${Math.round(x - s * 0.62)} ${Math.round(ay + lift)}`)
  e += OPEN(`M ${Math.round(x - s * 0.5)} ${Math.round(ay + lift * 0.65)} L ${Math.round(x - s * 0.58)} ${Math.round(ay + lift * 0.65 - s * 0.12)}`)
  e += OPEN(`M ${Math.round(x + s * 0.28)} ${Math.round(ay)} L ${Math.round(x + s * 0.62)} ${Math.round(ay + lift)}`)
  e += OPEN(`M ${Math.round(x + s * 0.5)} ${Math.round(ay + lift * 0.65)} L ${Math.round(x + s * 0.58)} ${Math.round(ay + lift * 0.65 - s * 0.12)}`)
  // hat
  if (hat === 'top') {
    e += R(x - s * 0.26, hy - s * 0.24, s * 0.52, s * 0.08, 6) + R(x - s * 0.17, hy - s * 0.5, s * 0.34, s * 0.28, 6)
    if (d >= 2) e += LN(x - s * 0.17, hy - s * 0.3, x + s * 0.17, hy - s * 0.3)
  } else {
    e += P(`M ${Math.round(x - s * 0.21)} ${Math.round(hy - s * 0.16)} a ${Math.round(s * 0.21)} ${Math.round(s * 0.21)} 0 0 1 ${Math.round(s * 0.42)} 0 Z`)
    e += R(x - s * 0.23, hy - s * 0.2, s * 0.46, s * 0.08, 8) + C(x, hy - s * 0.4, s * 0.07)
  }
  // face
  e += DOT(x - s * 0.08, hy - s * 0.04, s * 0.025) + DOT(x + s * 0.08, hy - s * 0.04, s * 0.025)
  e += TRI(x, hy + s * 0.02, x, hy + s * 0.08, x + s * 0.2, hy + s * 0.06)
  e += OPEN(`M ${Math.round(x - s * 0.09)} ${Math.round(hy + s * 0.11)} q ${Math.round(s * 0.09)} ${Math.round(s * 0.06)} ${Math.round(s * 0.18)} 0`)
  // scarf
  if (scarf) {
    e += P(`M ${Math.round(x - s * 0.21)} ${Math.round(hy + s * 0.18)} q ${Math.round(s * 0.21)} ${Math.round(s * 0.1)} ${Math.round(s * 0.42)} 0 l ${Math.round(s * 0.02)} ${Math.round(s * 0.09)} q ${Math.round(-s * 0.23)} ${Math.round(s * 0.1)} ${Math.round(-s * 0.46)} 0 Z`)
    e += P(`M ${Math.round(x + s * 0.08)} ${Math.round(hy + s * 0.3)} l ${Math.round(s * 0.12)} ${Math.round(s * 0.26)} l ${Math.round(s * 0.12)} ${Math.round(-s * 0.05)} l ${Math.round(-s * 0.08)} ${Math.round(-s * 0.26)} Z`)
    if (d >= 2) e += LN(x + s * 0.13, hy + s * 0.38, x + s * 0.24, hy + s * 0.34) + LN(x + s * 0.16, hy + s * 0.46, x + s * 0.27, hy + s * 0.42)
  }
  // buttons
  e += DOT(x, my - s * 0.08, s * 0.03) + DOT(x, my + s * 0.06, s * 0.03)
  if (d >= 2) e += DOT(x, by - s * 0.12, s * 0.032)
  if (d === 3) e += C(x - s * 0.18, by + s * 0.1, s * 0.03) + C(x + s * 0.15, by + s * 0.16, s * 0.03) + C(x - s * 0.05, by + s * 0.24, s * 0.03)
  return e
}

/** cottage with shingled roof, shuttered window, door; styles: cozy | gingerbread */
function cottage(x, baseY, s, d, { style = 'cozy', chimney = true } = {}) {
  const w = s * 1.5
  const h = s * 0.95
  const yTop = baseY - h
  let e = ''
  if (chimney) e += R(x + w * 0.2, yTop - s * 0.62, s * 0.22, s * 0.45)
  // roof with shingle courses
  const peak = yTop - s * 0.62
  e += POLY([[x - w * 0.62, yTop], [x + w * 0.62, yTop], [x + w * 0.34, peak], [x - w * 0.34, peak]])
  if (d >= 2) {
    e += halfDiscRow(x - w * 0.52, yTop - s * 0.06, w * 1.04, 7, -1)
    e += halfDiscRow(x - w * 0.44, yTop - s * 0.24, w * 0.88, 6, -1)
    if (d === 3) e += halfDiscRow(x - w * 0.37, yTop - s * 0.42, w * 0.74, 5, -1)
  }
  e += E(x, peak + s * 0.02, w * 0.3, s * 0.06) // snow on ridge
  e += R(x - w / 2, yTop, w, h) // walls
  if (style === 'gingerbread') {
    e += halfDiscRow(x - w / 2, yTop + s * 0.1, w, 8, 1)
    e += C(x - w * 0.3, baseY - s * 0.22, s * 0.05) + C(x + w * 0.3, baseY - s * 0.22, s * 0.05) + C(x + w * 0.32, baseY - s * 0.6, s * 0.05)
  } else if (d === 3) {
    for (let i = 1; i < 4; i++) e += LN(x - w / 2, yTop + (h * i) / 4, x - w * 0.14, yTop + (h * i) / 4)
  }
  // door with wreath
  e += R(x - s * 0.17, baseY - s * 0.52, s * 0.34, s * 0.52, 14) + DOT(x + s * 0.09, baseY - s * 0.26, s * 0.025)
  if (d >= 2) e += C(x, baseY - s * 0.38, s * 0.09) + C(x, baseY - s * 0.38, s * 0.045)
  // shuttered window
  const wx = x + w * 0.28
  const wy = yTop + s * 0.18
  e += R(wx - s * 0.12, wy, s * 0.24, s * 0.24, 6) + LN(wx, wy, wx, wy + s * 0.24) + LN(wx - s * 0.12, wy + s * 0.12, wx + s * 0.12, wy + s * 0.12)
  if (d >= 2) {
    e += R(wx - s * 0.2, wy, s * 0.07, s * 0.24, 4) + R(wx + s * 0.13, wy, s * 0.07, s * 0.24, 4)
    e += R(wx - s * 0.14, wy + s * 0.26, s * 0.28, s * 0.05, 4)
  }
  const wx2 = x - w * 0.3
  if (d >= 2) e += R(wx2 - s * 0.12, wy, s * 0.24, s * 0.24, 6) + LN(wx2, wy, wx2, wy + s * 0.24) + LN(wx2 - s * 0.12, wy + s * 0.12, wx2 + s * 0.12, wy + s * 0.12)
  return e
}

/** kid in winter coat; poses: stand | wave | throw | sit(sled) */
function kid(x, baseY, s, d, { pose = 'stand', flip = 1 } = {}) {
  const u = (pts) => pmap(pts, x, baseY, s, flip)
  let e = ''
  // boots + legs (skip when sitting)
  if (pose !== 'sit') {
    e += R(x - s * 0.18 * flip - s * 0.07, baseY - s * 0.22, s * 0.14, s * 0.22, 6) + R(x + s * 0.18 * flip - s * 0.07, baseY - s * 0.22, s * 0.14, s * 0.22, 6)
    e += BLOB(u([[-0.26, -0.02], [-0.13, -0.08], [-0.13, 0], [-0.26, 0.02]])) + BLOB(u([[0.1, -0.02], [0.3, -0.08], [0.3, 0], [0.1, 0.02]]))
  }
  // coat (bell shape)
  const coatTop = pose === 'sit' ? -0.62 : -0.88
  e += BLOB(u([[-0.3, coatTop + 0.68], [-0.34, coatTop + 0.3], [-0.2, coatTop], [0.2, coatTop], [0.34, coatTop + 0.3], [0.3, coatTop + 0.68]]))
  if (d >= 2) e += DOT(x, baseY + (coatTop + 0.25) * s, s * 0.03) + DOT(x, baseY + (coatTop + 0.42) * s, s * 0.03)
  if (d === 3) e += OPEN(`M ${Math.round(x - s * 0.28 * 1)} ${Math.round(baseY + (coatTop + 0.6) * s)} q ${Math.round(s * 0.28)} ${Math.round(s * 0.08)} ${Math.round(s * 0.56)} 0`)
  // arms with mittens
  const sh = baseY + (coatTop + 0.12) * s
  if (pose === 'wave') {
    e += BLOB(u([[0.18, coatTop + 0.12], [0.42, coatTop - 0.18], [0.48, coatTop - 0.12], [0.26, coatTop + 0.2]])) + C(x + s * 0.48 * flip, sh - s * 0.32, s * 0.09)
    e += BLOB(u([[-0.18, coatTop + 0.12], [-0.38, coatTop + 0.34], [-0.33, coatTop + 0.42], [-0.13, coatTop + 0.2]])) + C(x - s * 0.38 * flip, sh + s * 0.26, s * 0.09)
  } else if (pose === 'throw') {
    e += BLOB(u([[0.18, coatTop + 0.12], [0.5, coatTop + 0.02], [0.52, coatTop + 0.1], [0.24, coatTop + 0.22]])) + C(x + s * 0.54 * flip, sh - s * 0.02, s * 0.09)
    e += BLOB(u([[-0.18, coatTop + 0.12], [-0.3, coatTop + 0.36], [-0.24, coatTop + 0.44], [-0.1, coatTop + 0.2]])) + C(x - s * 0.3 * flip, sh + s * 0.3, s * 0.09)
  } else {
    e += BLOB(u([[0.18, coatTop + 0.12], [0.36, coatTop + 0.36], [0.3, coatTop + 0.44], [0.12, coatTop + 0.2]])) + C(x + s * 0.34 * flip, sh + s * 0.3, s * 0.09)
    e += BLOB(u([[-0.18, coatTop + 0.12], [-0.36, coatTop + 0.36], [-0.3, coatTop + 0.44], [-0.12, coatTop + 0.2]])) + C(x - s * 0.34 * flip, sh + s * 0.3, s * 0.09)
  }
  // head + earflap hat
  const hy = baseY + (coatTop - 0.2) * s
  e += C(x, hy, s * 0.21)
  e += P(`M ${Math.round(x - s * 0.22)} ${Math.round(hy - s * 0.06)} a ${Math.round(s * 0.22)} ${Math.round(s * 0.22)} 0 0 1 ${Math.round(s * 0.44)} 0 Z`)
  e += R(x - s * 0.24, hy - s * 0.1, s * 0.48, s * 0.07, 6) + C(x, hy - s * 0.3, s * 0.06)
  e += E(x - s * 0.21, hy + s * 0.04, s * 0.05, s * 0.09) + E(x + s * 0.21, hy + s * 0.04, s * 0.05, s * 0.09)
  if (d === 3) e += LN(x - s * 0.18, hy - s * 0.18, x + s * 0.18, hy - s * 0.18)
  e += DOT(x - s * 0.07 * flip, hy, s * 0.022) + DOT(x + s * 0.07 * flip, hy, s * 0.022)
  e += OPEN(`M ${Math.round(x - s * 0.06)} ${Math.round(hy + s * 0.09)} q ${Math.round(s * 0.06)} ${Math.round(s * 0.05)} ${Math.round(s * 0.12)} 0`)
  return e
}

function sledEl(x, y, s) {
  return (
    R(x - s * 0.5, y - s * 0.18, s, s * 0.12, 8) +
    OPEN(`M ${Math.round(x - s * 0.58)} ${Math.round(y)} L ${Math.round(x + s * 0.42)} ${Math.round(y)} q ${Math.round(s * 0.24)} 0 ${Math.round(s * 0.24)} ${Math.round(-s * 0.24)}`) +
    LN(x - s * 0.4, y - s * 0.06, x - s * 0.4, y) + LN(x + s * 0.3, y - s * 0.06, x + s * 0.3, y)
  )
}

function reindeer(x, baseY, s, d, flip = 1) {
  const u = (pts) => pmap(pts, x, baseY, s, flip)
  let e = ''
  // far legs (drawn first, body occludes tops)
  e += BLOB(u([[-0.34, -0.42], [-0.26, -0.42], [-0.22, -0.02], [-0.3, -0.02]])) + BLOB(u([[0.14, -0.42], [0.22, -0.42], [0.26, -0.02], [0.18, -0.02]]))
  // body
  e += BLOB(u([[-0.62, -0.5], [-0.3, -0.62], [0.1, -0.6], [0.32, -0.5], [0.3, -0.32], [0.05, -0.24], [-0.4, -0.26], [-0.64, -0.38]]))
  // near legs with hoof lines
  e += BLOB(u([[-0.48, -0.4], [-0.38, -0.4], [-0.34, 0], [-0.44, 0]])) + BLOB(u([[0.26, -0.4], [0.36, -0.4], [0.4, 0], [0.3, 0]]))
  e += LN(x - 0.44 * s * flip, baseY - 0.07 * s, x - 0.34 * s * flip, baseY - 0.07 * s) + LN(x + 0.3 * s * flip, baseY - 0.07 * s, x + 0.4 * s * flip, baseY - 0.07 * s)
  // neck + head with muzzle
  e += BLOB(u([[0.22, -0.56], [0.38, -0.88], [0.52, -1.0], [0.66, -0.98], [0.7, -0.9], [0.56, -0.82], [0.42, -0.6], [0.32, -0.46]]))
  e += E(x + 0.68 * s * flip, baseY - 0.92 * s, s * 0.05, s * 0.04) // nose
  e += DOT(x + 0.5 * s * flip, baseY - 0.94 * s, s * 0.022)
  e += E(x + 0.36 * s * flip, baseY - 1.02 * s, s * 0.05, s * 0.09, { transform: `rotate(${flip * -25} ${Math.round(x + 0.36 * s * flip)} ${Math.round(baseY - 1.02 * s)})` }) // ear
  // antlers: branching open curves
  const ax = x + 0.42 * s * flip
  const ay = baseY - 1.04 * s
  e += CURVE([[ax, ay], [ax - 0.06 * s * flip, ay - 0.22 * s], [ax - 0.16 * s * flip, ay - 0.34 * s]])
  e += CURVE([[ax - 0.04 * s * flip, ay - 0.16 * s], [ax - 0.16 * s * flip, ay - 0.18 * s]])
  e += CURVE([[ax - 0.08 * s * flip, ay - 0.26 * s], [ax - 0.2 * s * flip, ay - 0.3 * s]])
  const bx = ax + 0.12 * s * flip
  e += CURVE([[bx, ay], [bx + 0.04 * s * flip, ay - 0.24 * s], [bx + 0.12 * s * flip, ay - 0.36 * s]])
  e += CURVE([[bx + 0.02 * s * flip, ay - 0.18 * s], [bx + 0.14 * s * flip, ay - 0.2 * s]])
  // tail
  e += BLOB(u([[-0.62, -0.48], [-0.72, -0.54], [-0.74, -0.46], [-0.66, -0.42]]))
  if (d >= 2) e += P(`M ${Math.round(x + 0.3 * s * flip)} ${Math.round(baseY - 0.62 * s)} q ${Math.round(0.05 * s * flip)} ${Math.round(0.08 * s)} ${Math.round(0.12 * s * flip)} ${Math.round(0.1 * s)} l ${Math.round(0.02 * s * flip)} ${Math.round(-0.06 * s)} Z`) + C(x + 0.38 * s * flip, baseY - 0.54 * s, s * 0.03)
  if (d === 3) e += C(x - 0.15 * s * flip, baseY - 0.5 * s, s * 0.03) + C(x - 0.3 * s * flip, baseY - 0.44 * s, s * 0.026) + C(x, baseY - 0.42 * s, s * 0.026)
  if (d >= 2) e += CURVE([[x - 0.4 * s * flip, baseY - 0.28 * s], [x - 0.1 * s * flip, baseY - 0.22 * s], [x + 0.14 * s * flip, baseY - 0.28 * s]])
  return e
}

function bunny(x, baseY, s, flip = 1) {
  return (
    BLOB(pmap([[-0.4, -0.05], [-0.42, -0.4], [-0.1, -0.52], [0.26, -0.4], [0.3, -0.05]], x, baseY, s, flip)) +
    C(x + 0.3 * s * flip, baseY - 0.52 * s, s * 0.22) +
    E(x + 0.22 * s * flip, baseY - 0.82 * s, s * 0.07, s * 0.2) +
    E(x + 0.4 * s * flip, baseY - 0.8 * s, s * 0.07, s * 0.18) +
    C(x - 0.42 * s * flip, baseY - 0.14 * s, s * 0.1) +
    DOT(x + 0.34 * s * flip, baseY - 0.56 * s, s * 0.025) +
    DOT(x + 0.46 * s * flip, baseY - 0.48 * s, s * 0.02)
  )
}

function lamppost(x, baseY, s, d) {
  let e = R(x - s * 0.05, baseY - s * 1.5, s * 0.1, s * 1.5) + E(x, baseY, s * 0.22, s * 0.06)
  e += POLY([[x - s * 0.16, baseY - s * 1.5], [x + s * 0.16, baseY - s * 1.5], [x + s * 0.11, baseY - s * 1.78], [x - s * 0.11, baseY - s * 1.78]])
  e += TRI(x - s * 0.18, baseY - s * 1.78, x + s * 0.18, baseY - s * 1.78, x, baseY - s * 1.92)
  e += C(x, baseY - s * 1.96, s * 0.045)
  if (d >= 2) e += C(x, baseY - s * 1.64, s * 0.08) + E(x, baseY - s * 1.93, s * 0.14, s * 0.035)
  return e
}

function giftBox(x, baseY, s, d) {
  let e = R(x - s / 2, baseY - s * 0.8, s, s * 0.8, 8) + R(x - s * 0.08, baseY - s * 0.8, s * 0.16, s * 0.8)
  e += R(x - s * 0.56, baseY - s * 0.96, s * 1.12, s * 0.18, 8)
  e += C(x - s * 0.12, baseY - s * 1.05, s * 0.1) + C(x + s * 0.12, baseY - s * 1.05, s * 0.1)
  if (d === 3) e += C(x - s * 0.3, baseY - s * 0.45, s * 0.045) + C(x + s * 0.3, baseY - s * 0.3, s * 0.045)
  return e
}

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

/** bare snowy branch entering from a side */
function branch(xEdge, y, len, d, flip = 1) {
  const x2 = xEdge + len * flip
  let e = BLOB([[xEdge, y - 22], [x2, y - 12], [x2 + 30 * flip, y], [x2, y + 10], [xEdge, y + 22]])
  e += CURVE([[xEdge + len * 0.35 * flip, y - 14], [xEdge + len * 0.45 * flip, y - 70], [xEdge + len * 0.55 * flip, y - 110]])
  e += CURVE([[xEdge + len * 0.7 * flip, y - 10], [xEdge + len * 0.82 * flip, y - 55]])
  if (d >= 2) e += E(xEdge + len * 0.3 * flip, y - 30, 60, 14) + E(xEdge + len * 0.75 * flip, y - 24, 46, 11)
  return e
}

const snowdrift = (x, y, rx, ry) => {
  const r2 = Math.max(ry, rx * 0.42) // keep mounds plump, never sliver-thin
  return P(`M ${Math.round(x - rx)} ${y} Q ${x} ${Math.round(y - 2 * r2)} ${Math.round(x + rx)} ${y} Z`)
}


/** classic two-arc bird, open strokes meeting at a point (no crossings) */
function birdEl(x, y, s) {
  return (
    OPEN(`M ${Math.round(x - s)} ${Math.round(y)} Q ${Math.round(x - s / 2)} ${Math.round(y - s * 0.7)} ${Math.round(x)} ${Math.round(y)}`) +
    OPEN(`M ${Math.round(x)} ${Math.round(y)} Q ${Math.round(x + s / 2)} ${Math.round(y - s * 0.7)} ${Math.round(x + s)} ${Math.round(y)}`)
  )
}

/** snowy pine bough entering from a screen edge to fill sky corners */
function cornerBough(side, y0) {
  const d1 = side === 'L' ? 1 : -1
  const x0 = side === 'L' ? 0 : W
  return P(
    `M ${x0} ${y0} Q ${x0 + 270 * d1} ${y0 + 30} ${x0 + 215 * d1} ${y0 + 160} ` +
      `Q ${x0 + 125 * d1} ${y0 + 125} ${x0 + 95 * d1} ${y0 + 225} ` +
      `Q ${x0 + 45 * d1} ${y0 + 180} ${x0} ${y0 + 245} Z`,
  ) + E(x0 + 150 * d1, y0 + 80, 52, 16)
}

/** fill the sky: extra clouds, star clusters, birds, an edge bough */
function skyExtras(ctx, rng, d, night) {
  const slots = shuffled(rng, [500, 860, 1250, 1580])
  let si = 0
  for (let i = 0; i < (d === 1 ? 1 : 2); i++) add(ctx, cloudEl(slots[si++], ri(rng, 130, 280), ri(rng, 80, 130), ri(rng, 3, 5)), null)
  if (night) {
    for (let i = 0; i < ri(rng, 3, 5); i++) add(ctx, starEl(slots[si % slots.length] + ri(rng, -140, 140), ri(rng, 90, 360), ri(rng, 16, 30)), null) || si++
  } else if (chance(rng, 0.7)) {
    const bx = pick(rng, [300, 1650])
    for (let i = 0; i < ri(rng, 2, 3); i++) add(ctx, birdEl(bx + i * 130 + ri(rng, -30, 30), 170 + i * 55 + ri(rng, -20, 20), ri(rng, 38, 55)), null)
  }
}

/** subdivide the ground strip: contours, drifts, tufts, pebbles */
function dressGround(ctx, rng, gy, d) {
  const strip = H - gy
  if (strip < 150) return
  add(ctx, CURVE([[ri(rng, 60, 200), gy + strip * 0.45], [ri(rng, 450, 650), gy + strip * 0.3], [ri(rng, 820, 1000), gy + strip * 0.45]]), null)
  add(ctx, CURVE([[ri(rng, 1150, 1350), gy + strip * 0.62], [ri(rng, 1500, 1650), gy + strip * 0.48], [ri(rng, 1850, 2000), gy + strip * 0.62]]), null)
  for (const dx of shuffled(rng, [220, 700, 1250, 1800]).slice(0, d === 1 ? 2 : 3))
    add(ctx, snowdrift(dx + ri(rng, -60, 60), H - ri(rng, 20, 50), ri(rng, 160, 260), 60), null)
  if (d >= 2) {
    add(ctx, grassTuft(ri(rng, 350, 550), gy + strip * 0.8, ri(rng, 55, 75)) + grassTuft(ri(rng, 1400, 1600), gy + strip * 0.85, ri(rng, 55, 75)), null)
    for (let i = 0; i < 3; i++) add(ctx, C(ri(rng, 150, 1900), H - ri(rng, 40, 110), ri(rng, 14, 26)), null)
  }
}

function ground2(ctx, rng, gy, d) {
  ground(ctx, rng, gy)
  dressGround(ctx, rng, gy, d)
}

// ---------------- scenes ----------------

function base(rng, d, v, opts = {}) {
  const ctx = makeCtx()
  const night = opts.night ?? [false, false, true, false, true, false, true][v % 7]
  sky(ctx, rng, {
    mode: night ? 'moon' : 'sun',
    clouds: ri(rng, 1, d === 1 ? 2 : 3),
    stars: night ? ri(rng, 3, 6) : 0,
    snow: d === 3 ? ri(rng, 10, 16) : d === 2 ? ri(rng, 4, 8) : 0,
    maxY: opts.skyMax ?? 430,
  })
  skyExtras(ctx, rng, d, night)
  return { ctx, night }
}

const SCENES = [
  {
    id: 'snowman-family',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1150, 1220)
      hills(ctx, rng, gy, d >= 2 ? 2 : 1)
      ground2(ctx, rng, gy, d)
      const flip = v % 2 ? -1 : 1
      add(ctx, pine(flip === 1 ? 240 : W - 240, gy + 10, ri(rng, 340, 400), d), [60, gy - 780, 420, 800])
      const n = d === 1 ? 2 : 3
      const sizes = [540, 420, 320]
      const xs = flip === 1 ? [700, 1190, 1560] : [W - 700, W - 1190, W - 1560]
      const hats = ['top', 'beanie', 'top']
      for (let i = 0; i < n; i++)
        add(ctx, snowman(xs[i], gy + 14, sizes[i], d, { hat: hats[(i + v) % 2 === 0 ? 0 : 1], armsUp: i === 1 }), [xs[i] - sizes[i] * 0.6, gy - sizes[i] * 1.7, sizes[i] * 1.2, sizes[i] * 1.8])
      if (d >= 2) add(ctx, kid(flip === 1 ? 1830 : 220, gy + 20, 360, d, { pose: 'wave', flip: -flip }), [1690, gy - 500, 290, 530])
      if (d === 3) add(ctx, rockEl(rng, 1024, gy + 90, 80), null)
      return { ...ctx, alt: `${n === 2 ? 'Two snowmen' : 'A snowman family'} ${night ? 'under the moon' : 'on a sunny snow day'}${d >= 2 ? ' with a waving child' : ''}` }
    },
  },
  {
    id: 'sledding-hill',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const flip = v % 2 ? -1 : 1
      // big diagonal hill
      const hillD = flip === 1
        ? `M 0 620 Q ${W * 0.45} 820 ${W} 1240 L ${W} ${H} L 0 ${H} Z`
        : `M ${W} 620 Q ${W * 0.55} 820 0 1240 L 0 ${H} L ${W} ${H} Z`
      add(ctx, P(hillD), [0, 620, W, H - 620])
      const sx = flip === 1 ? 850 : W - 850
      const sy = 940
      add(ctx, sledEl(sx, sy, 430), null)
      add(ctx, kid(sx, sy - 40, 380, d, { pose: 'sit', flip }), [sx - 240, sy - 540, 480, 560])
      add(ctx, pine(flip === 1 ? 300 : W - 300, 760, 250, d), [130, 280, 360, 500])
      add(ctx, pine(flip === 1 ? 1750 : W - 1750, 1430, ri(rng, 350, 410), d), [1510, 640, 480, 810])
      if (d >= 2) add(ctx, bunny(flip === 1 ? 1350 : W - 1350, 1310, 210, -flip), null)
      if (d === 3) {
        add(ctx, grassTuft(flip === 1 ? 500 : W - 500, 1400, 70) + rockEl(rng, flip === 1 ? 1150 : W - 1150, 1460, 80), null)
        add(ctx, CURVE([[sx - 320 * flip, sy - 120], [sx - 180 * flip, sy - 60], [sx - 60 * flip, sy - 10]]), null) // sled tracks
      }
      return { ...ctx, alt: `A child sledding down a big snowy hill${night ? ' at night' : ''}${d >= 2 ? ', a bunny watching' : ''}` }
    },
  },
  {
    id: 'tree-decorating',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1180, 1240)
      hills(ctx, rng, gy, 1)
      ground2(ctx, rng, gy, d)
      const tx = 1024 + (v % 2 ? -120 : 120)
      const ts = ri(rng, 520, 570)
      add(ctx, pine(tx, gy + 10, ts, d, false), [tx - ts * 0.85, gy - ts * 1.95, ts * 1.7, ts * 2])
      add(ctx, starEl(tx, gy - ts * 1.92, 74), null)
      const nOrn = d === 1 ? 4 : d === 2 ? 7 : 10
      for (let i = 0; i < nOrn; i++) {
        const t = i / nOrn
        add(ctx, C(tx + (rng() - 0.5) * ts * (0.5 + t * 0.9), gy - ts * (1.65 - t * 1.25), 26 + (d === 3 ? (i % 2) * 8 : 0)), null)
      }
      const kx = tx - ts * 1.1
      add(ctx, kid(kx, gy + 16, 380, d, { pose: 'wave', flip: 1 }), [kx - 210, gy - 540, 420, 560])
      add(ctx, giftBox(tx + ts * 0.92, gy + 20, 230, d) + (d >= 2 ? giftBox(tx + ts * 1.22, gy + 26, 170, d) : ''), [tx + ts * 0.65, gy - 300, 400, 330])
      if (d === 3) add(ctx, snowdrift(300, H - 50, 260, 46) + grassTuft(1800, gy + 120, 70), null)
      return { ...ctx, alt: `A child decorating a tall tree with ${nOrn} ornaments${night ? ' in the evening' : ''}` }
    },
  },
  {
    id: 'gingerbread-lane',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1130, 1190)
      hills(ctx, rng, gy, 1)
      ground2(ctx, rng, gy, d)
      const n = d === 1 ? 2 : 3
      const xs = n === 2 ? [560, 1460] : [360, 1024, 1690]
      for (let i = 0; i < n; i++) {
        const s = ri(rng, 400, 450) * (i === 1 && n === 3 ? 1.12 : 1)
        add(ctx, cottage(xs[i], gy + 10, s, d, { style: 'gingerbread', chimney: i % 2 === 0 }), [xs[i] - s * 0.8, gy - s * 1.75, s * 1.6, s * 1.8])
      }
      add(ctx, lamppost(v % 2 ? 170 : W - 170, gy + 30, 310, d), [80, gy - 580, 190, 620])
      // candy-cane path
      add(ctx, CURVE([[1024, gy + 30], [980, gy + 140], [1050, gy + 260], [1000, H - 20]]) + CURVE([[1200, gy + 30], [1180, gy + 150], [1260, gy + 270], [1230, H - 20]]), null)
      if (d >= 2) for (let i = 0; i < 4; i++) add(ctx, E(1060 + i * 44, gy + 120 + i * 90, 26, 14), null)
      if (d === 3) add(ctx, snowdrift(260, H - 46, 240, 42) + snowdrift(1800, H - 40, 260, 46), null)
      return { ...ctx, alt: `A lane of ${n} gingerbread houses with a striped lamppost${night ? ' at night' : ''}` }
    },
  },
  {
    id: 'skating-pond',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = 1080
      hills(ctx, rng, gy, d >= 2 ? 2 : 1)
      ground2(ctx, rng, gy, d)
      add(ctx, E(1024, 1280, 660, 175), [364, 1105, 1320, 350])
      if (d >= 2) add(ctx, CURVE([[600, 1240], [800, 1300], [1000, 1250]]) + CURVE([[1150, 1330], [1350, 1270], [1500, 1320]]), null)
      const flip = v % 2 ? -1 : 1
      add(ctx, kid(1024 - 220 * flip, 1290, 420, d, { pose: 'wave', flip }), [660, 680, 450, 620])
      if (d >= 2) add(ctx, kid(1024 + 340 * flip, 1340, 340, d, { pose: 'stand', flip: -flip }), [1170, 860, 400, 500])
      add(ctx, pine(250, gy + 16, ri(rng, 330, 390), d), [80, gy - 760, 380, 780])
      add(ctx, pine(1810, gy + 10, ri(rng, 300, 360), d), [1620, gy - 700, 380, 720])
      add(ctx, snowman(flip === 1 ? 1600 : 450, gy + 6, 310, d, { hat: 'beanie' }), [1410, gy - 530, 380, 560])
      return { ...ctx, alt: `${d >= 2 ? 'Two children skate' : 'A child skates'} on a frozen pond while a snowman watches${night ? ' under the stars' : ''}` }
    },
  },
  {
    id: 'cocoa-window',
    build(rng, d, v) {
      const ctx = makeCtx()
      // interior: big window onto a snowy night/day
      const night = [false, true, true, false, true, false, true][v % 7]
      add(ctx, R(100, 90, W - 200, H - 180, 26), [100, 90, W - 200, H - 180]) // wall
      const wx = 560, wy = 240, ww = 940, wh = 760
      add(ctx, R(wx - 30, wy - 30, ww + 60, wh + 60, 14) + R(wx, wy, ww, wh), null)
      add(ctx, LN(wx + ww / 2, wy, wx + ww / 2, wy + wh) + LN(wx, wy + wh / 2, wx + ww, wy + wh / 2), null)
      // through the panes: hill, tree, sky
      add(ctx, CURVE([[wx, wy + wh * 0.72], [wx + ww * 0.3, wy + wh * 0.6], [wx + ww, wy + wh * 0.78]]), null)
      add(ctx, pine(wx + ww * 0.24, wy + wh * 0.66, 120, 1), null)
      if (night) add(ctx, moonEl(wx + ww * 0.74, wy + wh * 0.22, 60) + starEl(wx + ww * 0.6, wy + wh * 0.14, 22) + starEl(wx + ww * 0.88, wy + wh * 0.38, 18), null)
      else add(ctx, sunEl(wx + ww * 0.74, wy + wh * 0.22, 52, 8), null)
      const flakes = d === 1 ? 4 : d === 2 ? 8 : 14
      for (let i = 0; i < flakes; i++) add(ctx, C(wx + 40 + rng() * (ww - 80), wy + 30 + rng() * (wh - 60), 8), null)
      // curtains
      add(ctx, BLOB([[wx - 60, wy - 40], [wx + 50, wy + wh * 0.3], [wx - 10, wy + wh * 0.7], [wx + 30, wy + wh + 30], [wx - 90, wy + wh + 20], [wx - 100, wy + 100]]), null)
      add(ctx, BLOB([[wx + ww + 60, wy - 40], [wx + ww - 50, wy + wh * 0.3], [wx + ww + 10, wy + wh * 0.7], [wx + ww - 30, wy + wh + 30], [wx + ww + 90, wy + wh + 20], [wx + ww + 100, wy + 100]]), null)
      // sill table with cocoa
      add(ctx, R(360, 1100, 1330, 70, 12) + R(440, 1170, 90, 300) + R(1550, 1170, 90, 300), [360, 1100, 1330, 400])
      const mx = v % 2 ? 860 : 1180
      add(ctx, R(mx - 90, 950, 180, 150, 20) + C(mx + 115, 1020, 48) + C(mx + 115, 1020, 24) + E(mx, 950, 90, 20), null)
      add(ctx, OPEN(spiralD(mx, 860, 10, 42, 1.6)), null)
      if (d >= 2) add(ctx, halfDiscRow(mx - 72, 1080, 144, 3, -1), null)
      // cat on the table
      const cx2 = v % 2 ? 1310 : 640
      add(ctx, BLOB(pmap([[-0.5, 0], [-0.52, -0.4], [-0.15, -0.62], [0.3, -0.5], [0.42, -0.05]], cx2, 1100, 200)), null)
      add(ctx, C(cx2 + 70, 985, 62) + TRI(cx2 + 30, 940, cx2 + 60, 925, cx2 + 36, 900) + TRI(cx2 + 84, 925, cx2 + 112, 936, cx2 + 106, 900), null)
      add(ctx, DOT(cx2 + 55, 980, 7) + DOT(cx2 + 88, 980, 7) + CURVE([[cx2 - 100, 1090], [cx2 - 170, 1040], [cx2 - 150, 960]]), null)
      if (d === 3) add(ctx, R(240, 1240, 180, 230, 10) + LN(240, 1320, 420, 1320) + LN(330, 1240, 330, 1470) + C(1800, 1340, 90) + C(1800, 1340, 55), null)
      return { ...ctx, alt: `Hot cocoa and a cat by a frosty window${night ? ' on a snowy night' : ' on a snowy day'}` }
    },
  },
  {
    id: 'reindeer-forest',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v, { night: v % 2 === 0 })
      const gy = ri(rng, 1140, 1210)
      hills(ctx, rng, gy, 1)
      ground2(ctx, rng, gy, d)
      const flip = v % 2 ? -1 : 1
      add(ctx, pine(250, gy + 10, ri(rng, 360, 420), d), [70, gy - 820, 400, 840])
      add(ctx, pine(1830, gy + 14, ri(rng, 320, 380), d), [1620, gy - 740, 390, 760])
      if (d >= 2) add(ctx, pine(560, gy - 60, 170, 1), [440, gy - 390, 240, 340])
      const rs = ri(rng, 500, 560)
      add(ctx, reindeer(1024, gy + 10, rs, d, flip), [1024 - rs * 0.85, gy - rs * 1.45, rs * 1.7, rs * 1.5])
      if (d >= 2) {
        const bs = rs * 0.55
        add(ctx, reindeer(1024 + flip * 520, gy + 40, bs, 1, flip), [1024 + flip * 520 - bs, gy - bs * 1.45, bs * 2, bs * 1.5])
      }
      if (d === 3) add(ctx, bunny(1024 - flip * 520, gy + 100, 180, flip), null)
      return { ...ctx, alt: `A reindeer${d >= 2 ? ' and its calf' : ''} in a snowy pine forest${night ? ' under the moon' : ''}` }
    },
  },
  {
    id: 'snowball-fight',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1150, 1210)
      hills(ctx, rng, gy, 1)
      ground2(ctx, rng, gy, d)
      const flip = v % 2 ? -1 : 1
      // snow fort
      const fx = flip === 1 ? 520 : W - 520
      add(ctx, snowdrift(fx, gy + 60, 390, 190), [fx - 390, gy - 300, 780, 370])
      if (d >= 2) for (let i = 0; i < 4; i++) add(ctx, C(fx - 180 + i * 120, gy - 190 + Math.abs(i - 1.5) * 36, 44), null) // snowball ammo on the fort
      add(ctx, kid(fx, gy - 150, 330, d, { pose: 'throw', flip }), [fx - 190, gy - 630, 380, 500])
      const kx2 = flip === 1 ? 1500 : W - 1500
      add(ctx, kid(kx2, gy + 20, 380, d, { pose: 'throw', flip: -flip }), [kx2 - 220, gy - 540, 440, 580])
      // flying snowballs with motion dashes
      add(ctx, C(1024, gy - 420, 34) + OPEN(`M ${1024 - 90 * flip} ${gy - 405} l ${40 * flip} -6`) + OPEN(`M ${1024 - 150 * flip} ${gy - 390} l ${40 * flip} -6`), null)
      if (d >= 2) add(ctx, C(1160, gy - 300, 26) + C(fx + 160 * flip, gy - 60, 40) + C(fx + 230 * flip, gy - 30, 30), null)
      add(ctx, pine(flip === 1 ? 1860 : 190, gy + 16, ri(rng, 310, 370), d), [1670, gy - 720, 370, 740])
      if (d === 3) add(ctx, bunny(1024, gy + 140, 170, flip), null)
      return { ...ctx, alt: `A snowball fight behind a snow fort${night ? ' at dusk' : ''}` }
    },
  },
  {
    id: 'village-night',
    build(rng, d, v) {
      const { ctx } = base(rng, d, v, { night: true })
      const gy = ri(rng, 1100, 1160)
      hills(ctx, rng, gy, 2)
      ground2(ctx, rng, gy, d)
      // distant village row on the horizon
      const n = d === 1 ? 2 : d === 2 ? 3 : 4
      const xs = [380, 820, 1280, 1700].slice(0, n)
      for (const hx of xs) {
        const s = ri(rng, 200, 240)
        add(ctx, cottage(hx + ri(rng, -40, 40), gy - 30, s, Math.min(d, 2)), [hx - s * 0.8, gy - 30 - s * 1.7, s * 1.6, s * 1.7])
      }
      add(ctx, lamppost(1024 + (v % 2 ? -420 : 420), gy + 130, 370, d), [880, gy - 620, 300, 780])
      add(ctx, snowman(1024, gy + 170, 430, d, { hat: v % 2 ? 'beanie' : 'top' }), [770, gy - 560, 510, 760])
      add(ctx, pine(150, gy + 70, 310, d), [0, gy - 560, 320, 650])
      add(ctx, pine(1900, gy + 80, 330, d), [1720, gy - 590, 330, 690])
      
      return { ...ctx, alt: `A snowman by a lamppost in front of ${n} village houses at night` }
    },
  },
  {
    id: 'ice-castle',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1190, 1240)
      hills(ctx, rng, gy, 1)
      ground2(ctx, rng, gy, d)
      const cx = 1024
      const towers = d === 1 ? 2 : 3
      const txs = towers === 2 ? [cx - 430, cx + 430] : [cx - 460, cx, cx + 460]
      // main keep with battlements
      add(ctx, R(cx - 360, gy - 540, 720, 550), [cx - 360, gy - 620, 720, 630])
      for (let m = 0; m < 5; m++) add(ctx, R(cx - 330 + m * 140, gy - 600, 80, 64, 8), null)
      if (d >= 2) add(ctx, triRow(cx - 340, gy - 536, 680, 56, 8, 1), null) // icicles under the battlements
      // gate with planks, round window
      add(ctx, P(`M ${cx - 150} ${gy + 6} L ${cx - 150} ${gy - 200} A 150 150 0 0 1 ${cx + 150} ${gy - 200} L ${cx + 150} ${gy + 6} Z`), null)
      if (d >= 2) add(ctx, LN(cx - 150, gy - 100, cx + 150, gy - 100) + LN(cx, gy - 200, cx, gy + 6) + C(cx + 60, gy - 60, 16), null)
      add(ctx, C(cx, gy - 420, 60) + C(cx, gy - 420, 34), null)
      // towers with cone roofs, flags, arched windows, brick courses
      const tops = []
      for (const [i, tx] of txs.entries()) {
        const th = i === 1 && towers === 3 ? ri(rng, 840, 900) : ri(rng, 660, 740)
        add(ctx, R(tx - 120, gy - th, 240, th), [tx - 130, gy - th - 320, 260, th + 320])
        add(ctx, TRI(tx - 165, gy - th, tx + 165, gy - th, tx, gy - th - 230), null)
        add(ctx, E(tx, gy - th - 115, 68, 22), null) // snow band on the cone
        const poleTop = gy - th - 320
        add(ctx, LN(tx, gy - th - 230, tx, poleTop) + POLY([[tx, poleTop], [tx + 120, poleTop + 34], [tx, poleTop + 68]]), null)
        tops.push([tx, poleTop])
        add(ctx, R(tx - 44, gy - th + 80, 88, 130, 44) + LN(tx, gy - th + 80, tx, gy - th + 210), null)
        if (d >= 2) add(ctx, R(tx - 44, gy - th + 290, 88, 130, 44) + LN(tx - 44, gy - th + 355, tx + 44, gy - th + 355), null)
        if (d === 3) for (let b = 0; b < 4; b++) add(ctx, LN(tx - 120, gy - 140 - b * 110, tx + 120, gy - 140 - b * 110), null)
      }
      // bunting between the flag poles
      if (d >= 2 && towers >= 2) {
        const [x1, y1] = tops[0]
        const [x2, y2] = tops[tops.length - 1]
        add(ctx, OPEN(`M ${x1} ${y1} Q ${Math.round((x1 + x2) / 2)} ${Math.round(Math.max(y1, y2) + 150)} ${x2} ${y2}`), null)
        for (let i = 1; i <= 4; i++) {
          const t = i / 5
          const bx = Math.round(x1 + (x2 - x1) * t)
          const by = Math.round(y1 + (y2 - y1) * t + Math.sin(Math.PI * t) * 130)
          add(ctx, TRI(bx - 36, by, bx + 36, by, bx, by + 78), null)
        }
      }
      // frozen moat with ripple arcs
      add(ctx, E(cx, gy + 130, 680, 105), [cx - 680, gy + 25, 1360, 210])
      add(ctx, CURVE([[cx - 420, gy + 115], [cx - 220, gy + 165], [cx - 20, gy + 120]]) + CURVE([[cx + 80, gy + 170], [cx + 300, gy + 125], [cx + 480, gy + 165]]), null)
      add(ctx, pine(160, gy + 20, ri(rng, 320, 380), d), [20, gy - 760, 300, 790])
      add(ctx, pine(1890, gy + 20, ri(rng, 300, 360), d), [1740, gy - 720, 300, 750])
      if (d === 3) add(ctx, bunny(v % 2 ? 1550 : 500, gy + 150, 170, v % 2 ? -1 : 1), null)
      return { ...ctx, alt: `An ice castle with ${towers} flag towers, bunting, and a frozen moat${night ? ' at night' : ''}` }
    },
  },
  {
    id: 'snowy-owl',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v, { night: v % 2 === 0, skyMax: 360 })
      const flip = v % 2 ? -1 : 1
      const by = ri(rng, 760, 840)
      add(ctx, branch(flip === 1 ? 0 : W, by, 920, d, flip), [flip === 1 ? 0 : W - 950, by - 140, 950, 180])
      const os = ri(rng, 400, 460)
      const ox = flip === 1 ? 600 : W - 600
      add(ctx, owl(ox, by - os * 0.52, os, d), [ox - os * 0.65, by - os * 1.2, os * 1.3, os * 1.25])
      add(ctx, LN(ox - os * 0.12, by - 18, ox - os * 0.12, by + 2) + LN(ox + os * 0.12, by - 18, ox + os * 0.12, by + 2), null)
      if (d >= 2) {
        const o2 = os * 0.5
        const ox2 = ox + flip * os * 1.3
        add(ctx, owl(ox2, by - o2 * 0.52, o2, 1), [ox2 - o2 * 0.7, by - o2 * 1.25, o2 * 1.4, o2 * 1.3])
      }
      const gy = 1240
      ground2(ctx, rng, gy, d)
      add(ctx, pine(flip === 1 ? 1710 : 340, gy + 16, ri(rng, 340, 400), d), [1470, gy - 780, 440, 800])
      if (d >= 2) add(ctx, pine(flip === 1 ? 1430 : 620, gy + 30, 180, 1), [1320, gy - 330, 220, 360])
      if (d === 3) add(ctx, bunny(flip === 1 ? 400 : 1650, gy + 120, 190, flip), null)
      return { ...ctx, alt: `A snowy owl${d >= 2 ? ' and a little friend' : ''} on a branch${night ? ' under the moon' : ''}` }
    },
  },
  {
    id: 'cozy-cabin',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1150, 1210)
      hills(ctx, rng, gy, d >= 2 ? 2 : 1)
      ground2(ctx, rng, gy, d)
      const flip = v % 2 ? -1 : 1
      const cx = flip === 1 ? 780 : W - 780
      const cs = ri(rng, 470, 520)
      add(ctx, cottage(cx, gy + 10, cs, d, { style: 'cozy', chimney: true }), [cx - cs * 0.85, gy - cs * 1.75, cs * 1.7, cs * 1.8])
      add(ctx, OPEN(spiralD(cx + cs * 0.31, gy - cs * 1.75, 12, 46, 1.4)), null)
      if (d >= 2) add(ctx, cloudEl(cx + cs * 0.38, gy - cs * 2.0, 70, 3), null)
      // woodpile
      const wx2 = cx + flip * cs * 1.15
      add(ctx, C(wx2 - 60, gy - 40, 56) + C(wx2 + 60, gy - 40, 56) + C(wx2, gy - 130, 56) + C(wx2 - 60, gy - 40, 24) + C(wx2 + 60, gy - 40, 24) + C(wx2, gy - 130, 24), [wx2 - 130, gy - 190, 260, 200])
      add(ctx, pine(flip === 1 ? 1760 : 290, gy + 16, ri(rng, 370, 430), d), [1520, gy - 840, 450, 860])
      add(ctx, kid(flip === 1 ? 1420 : 630, gy + 30, 360, d, { pose: 'wave', flip: -flip }), [1210, gy - 500, 420, 540])
      if (d === 3) add(ctx, fenceRun(flip === 1 ? 160 : 1500, gy + 110, 380, 4), [150, gy - 80, 400, 200])
      
      return { ...ctx, alt: `A cozy log cabin with chimney smoke and a waving child${night ? ' at night' : ''}` }
    },
  },
]

export default {
  id: 'winter-holidays',
  contentVersion: '2026.12.3',
  geoMotifs: ['snowman', 'xtree', 'gift', 'mitten', 'candle', 'star'],
  scenes: SCENES,
}
