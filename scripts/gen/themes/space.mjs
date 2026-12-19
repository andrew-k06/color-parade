// Space — scene module: rockets, astronauts, friendly aliens, moon bases.
// Curve-based figures with buried bases; closed tilings for panels/grids.

import {
  W, H, el, makeCtx, add, sky, hills, ground, ri, rf, pick, chance,
  C, E, R, P, POLY, LN, OPEN, TRI, DOT, BLOB, CURVE, pmap, spiralD,
  halfDiscRow, triRow, starEl, moonEl, sunEl, cloudEl, grassTuft, rockEl,
} from '../lib.mjs'

const r0 = (n) => Math.round(n)
const mirror = (x, body) => el('g', { transform: `translate(${r0(2 * x)} 0) scale(-1 1)` }, body)

// ---------------- figures ----------------

/** extra stars/dots anywhere (subjects drawn later occlude them) */
function starField(ctx, rng, n, y0 = 90, y1 = 900) {
  for (let i = 0; i < n; i++) {
    const x = ri(rng, 70, W - 70)
    const y = ri(rng, y0, y1)
    add(ctx, i % 3 === 0 ? starEl(x, y, ri(rng, 22, 40)) : C(x, y, ri(rng, 8, 14)), null)
  }
}

/** rocket standing on baseY; total height ~1.6s + flame below when firing */
function rocket(x, baseY, s, d, { fire = true } = {}) {
  let e = ''
  // center tail fin behind body
  e += TRI(x - 0.06 * s, baseY - 0.5 * s, x + 0.06 * s, baseY - 0.5 * s, x, baseY - 0.08 * s)
  // side fins
  e += P(`M ${r0(x - 0.3 * s)} ${r0(baseY - 0.68 * s)} Q ${r0(x - 0.6 * s)} ${r0(baseY - 0.4 * s)} ${r0(x - 0.56 * s)} ${r0(baseY - 0.12 * s)} L ${r0(x - 0.3 * s)} ${r0(baseY - 0.3 * s)} Z`)
  e += P(`M ${r0(x + 0.3 * s)} ${r0(baseY - 0.68 * s)} Q ${r0(x + 0.6 * s)} ${r0(baseY - 0.4 * s)} ${r0(x + 0.56 * s)} ${r0(baseY - 0.12 * s)} L ${r0(x + 0.3 * s)} ${r0(baseY - 0.3 * s)} Z`)
  // body
  e += P(
    `M ${r0(x - 0.3 * s)} ${r0(baseY - 0.25 * s)} L ${r0(x - 0.3 * s)} ${r0(baseY - 1.1 * s)} ` +
      `Q ${r0(x - 0.28 * s)} ${r0(baseY - 1.45 * s)} ${r0(x)} ${r0(baseY - 1.6 * s)} ` +
      `Q ${r0(x + 0.28 * s)} ${r0(baseY - 1.45 * s)} ${r0(x + 0.3 * s)} ${r0(baseY - 1.1 * s)} L ${r0(x + 0.3 * s)} ${r0(baseY - 0.25 * s)} Z`,
  )
  // nose band + stripes
  e += OPEN(`M ${r0(x - 0.3 * s)} ${r0(baseY - 1.1 * s)} Q ${r0(x)} ${r0(baseY - 1.2 * s)} ${r0(x + 0.3 * s)} ${r0(baseY - 1.1 * s)}`)
  if (d >= 2) e += OPEN(`M ${r0(x - 0.3 * s)} ${r0(baseY - 0.5 * s)} Q ${r0(x)} ${r0(baseY - 0.56 * s)} ${r0(x + 0.3 * s)} ${r0(baseY - 0.5 * s)}`)
  // porthole
  e += C(x, baseY - 0.92 * s, 0.15 * s) + C(x, baseY - 0.92 * s, 0.09 * s)
  if (d === 3) {
    for (const [dx, dy] of [[-0.2, -0.7], [0.2, -0.7], [-0.2, -0.38], [0.2, -0.38]]) e += DOT(x + dx * s, baseY + dy * s, 0.018 * s)
    e += C(x, baseY - 1.32 * s, 0.06 * s)
  }
  // nozzle
  e += POLY([[x - 0.16 * s, baseY - 0.25 * s], [x + 0.16 * s, baseY - 0.25 * s], [x + 0.22 * s, baseY - 0.08 * s], [x - 0.22 * s, baseY - 0.08 * s]])
  if (fire) {
    e += BLOB(pmap([[-0.18, 0], [0, 0.5], [0.18, 0]], x, baseY - 0.06 * s, s))
    e += BLOB(pmap([[-0.1, 0], [0, 0.3], [0.1, 0]], x, baseY - 0.04 * s, s))
  }
  return e
}

/** launch gantry tower beside the rocket */
function gantry(x, baseY, hgt, d, armToX) {
  const w = 150
  let e = R(x - w / 2, baseY - hgt, w, hgt)
  const bays = Math.max(3, Math.round(hgt / 180))
  for (let i = 1; i < bays; i++) {
    const y = baseY - (hgt * i) / bays
    e += LN(x - w / 2, y, x + w / 2, y)
  }
  for (let i = 0; i < bays; i++) {
    const y1 = baseY - (hgt * i) / bays
    const y2 = baseY - (hgt * (i + 1)) / bays
    e += i % 2 === 0 ? LN(x - w / 2, y1, x + w / 2, y2) : LN(x + w / 2, y1, x - w / 2, y2)
  }
  // platform arm + beacon
  if (armToX) e += R(Math.min(x + w / 2, armToX), baseY - hgt * 0.82, Math.abs(armToX - x - w / 2), 34, 8)
  e += C(x, baseY - hgt - 28, 20) + LN(x, baseY - hgt, x, baseY - hgt - 8)
  return e
}

/** astronaut; poses: stand | wave | plant | float */
function astronaut(x, baseY, s, d, { flip = 1, pose = 'stand' } = {}) {
  let e = ''
  // backpack (buried behind torso)
  e += R(x - 0.42 * s, baseY - 1.1 * s, 0.26 * s, 0.52 * s, 0.06 * s)
  // legs + boots
  const legY = pose === 'float' ? baseY - 0.14 * s : baseY
  e += R(x - 0.22 * s, legY - 0.5 * s, 0.17 * s, 0.42 * s, 0.07 * s) + R(x + 0.05 * s, legY - 0.5 * s, 0.17 * s, 0.42 * s, 0.07 * s)
  e += R(x - 0.26 * s, legY - 0.14 * s, 0.25 * s, 0.14 * s, 0.05 * s) + R(x + 0.01 * s, legY - 0.14 * s, 0.25 * s, 0.14 * s, 0.05 * s)
  if (d >= 2) e += LN(x - 0.22 * s, legY - 0.32 * s, x - 0.05 * s, legY - 0.32 * s) + LN(x + 0.05 * s, legY - 0.32 * s, x + 0.22 * s, legY - 0.32 * s)
  // torso
  e += R(x - 0.3 * s, baseY - 1.12 * s, 0.6 * s, 0.68 * s, 0.14 * s)
  // chest panel
  if (d >= 2) {
    e += R(x - 0.14 * s, baseY - 1.0 * s, 0.28 * s, 0.2 * s, 0.04 * s)
    e += DOT(x - 0.06 * s, baseY - 0.94 * s, 0.022 * s) + DOT(x + 0.02 * s, baseY - 0.94 * s, 0.022 * s) + DOT(x + 0.09 * s, baseY - 0.94 * s, 0.022 * s)
  }
  // arms
  const sh = baseY - 1.02 * s
  if (pose === 'wave' || pose === 'float') {
    e += BLOB(pmap([[0.26, -1.0], [0.48, -1.3], [0.56, -1.24], [0.36, -0.9]], x, baseY, s, flip)) + C(x + 0.54 * s * flip, sh - 0.3 * s, 0.09 * s)
  } else if (pose === 'plant') {
    e += BLOB(pmap([[0.26, -1.02], [0.52, -1.08], [0.54, -0.98], [0.3, -0.9]], x, baseY, s, flip)) + C(x + 0.56 * s * flip, sh - 0.02 * s, 0.09 * s)
  } else {
    e += BLOB(pmap([[0.26, -1.0], [0.42, -0.72], [0.34, -0.64], [0.18, -0.88]], x, baseY, s, flip)) + C(x + 0.4 * s * flip, sh + 0.36 * s, 0.09 * s)
  }
  e += BLOB(pmap([[-0.26, -1.0], [-0.42, -0.72], [-0.34, -0.64], [-0.18, -0.88]], x, baseY, s, flip)) + C(x - 0.4 * s * flip, sh + 0.36 * s, 0.09 * s)
  // helmet + visor
  const hy = baseY - 1.34 * s
  e += C(x, hy, 0.26 * s)
  e += E(x + 0.04 * s * flip, hy, 0.17 * s, 0.13 * s)
  if (d >= 2) e += OPEN(`M ${r0(x - 0.08 * s * flip)} ${r0(hy - 0.07 * s)} q ${r0(0.06 * s * flip)} ${r0(-0.03 * s)} ${r0(0.12 * s * flip)} 0`)
  // air tube from pack to helmet
  e += CURVE([[x - 0.36 * s, baseY - 1.12 * s], [x - 0.34 * s, hy + 0.1 * s], [x - 0.22 * s, hy + 0.12 * s]])
  return e
}

/** friendly alien standing */
function alien(x, baseY, s, d, flip = 1) {
  let e = ''
  // legs
  e += R(x - 0.14 * s, baseY - 0.3 * s, 0.1 * s, 0.3 * s, 0.05 * s) + R(x + 0.04 * s, baseY - 0.3 * s, 0.1 * s, 0.3 * s, 0.05 * s)
  e += E(x - 0.09 * s, baseY, 0.09 * s, 0.045 * s) + E(x + 0.09 * s, baseY, 0.09 * s, 0.045 * s)
  // body
  e += BLOB(pmap([[-0.2, -0.28], [-0.24, -0.6], [0, -0.72], [0.24, -0.6], [0.2, -0.28]], x, baseY, s))
  if (d >= 2) e += E(x, baseY - 0.44 * s, 0.1 * s, 0.07 * s)
  // arms with three fingers
  for (const side of [-1, 1]) {
    e += BLOB(pmap([[side * 0.2, -0.6], [side * 0.42, -0.76], [side * 0.46, -0.68], [side * 0.24, -0.5]], x, baseY, s))
    const fx = x + side * 0.46 * s
    const fy = baseY - 0.74 * s
    for (let f = -1; f <= 1; f++) e += LN(fx, fy, fx + side * 0.06 * s, fy - 0.08 * s + f * 0.06 * s)
  }
  // big head
  e += E(x, baseY - 0.95 * s, 0.3 * s, 0.25 * s)
  e += E(x - 0.12 * s, baseY - 0.97 * s, 0.065 * s, 0.09 * s, { transform: `rotate(${-14 * flip} ${r0(x - 0.12 * s)} ${r0(baseY - 0.97 * s)})` })
  e += E(x + 0.12 * s, baseY - 0.97 * s, 0.065 * s, 0.09 * s, { transform: `rotate(${14 * flip} ${r0(x + 0.12 * s)} ${r0(baseY - 0.97 * s)})` })
  e += DOT(x - 0.12 * s, baseY - 0.96 * s, 0.028 * s) + DOT(x + 0.12 * s, baseY - 0.96 * s, 0.028 * s)
  e += OPEN(`M ${r0(x - 0.07 * s)} ${r0(baseY - 0.84 * s)} q ${r0(0.07 * s)} ${r0(0.06 * s)} ${r0(0.14 * s)} 0`)
  // antennae
  e += LN(x - 0.1 * s, baseY - 1.18 * s, x - 0.16 * s, baseY - 1.34 * s) + C(x - 0.17 * s, baseY - 1.38 * s, 0.045 * s)
  e += LN(x + 0.1 * s, baseY - 1.18 * s, x + 0.16 * s, baseY - 1.34 * s) + C(x + 0.17 * s, baseY - 1.38 * s, 0.045 * s)
  return e
}

/** planet disc with optional ring / bands / craters */
function planetEl(x, y, s, d, { ring = false, craters = 0, bands = 0 } = {}) {
  let e = ''
  if (ring) e += E(x, y, 1.55 * s, 0.42 * s, { transform: `rotate(-16 ${r0(x)} ${r0(y)})` })
  e += C(x, y, s)
  if (ring) {
    // front arc of the ring redrawn over the planet as a closed thin lens
    const g = (body) => el('g', { transform: `rotate(-16 ${r0(x)} ${r0(y)})` }, body)
    e += g(P(`M ${r0(x - 1.0 * s)} ${r0(y + 0.12 * s)} Q ${r0(x)} ${r0(y + 0.52 * s)} ${r0(x + 1.0 * s)} ${r0(y + 0.12 * s)} Q ${r0(x)} ${r0(y + 0.4 * s)} ${r0(x - 1.0 * s)} ${r0(y + 0.12 * s)} Z`))
  }
  for (let i = 0; i < bands; i++) {
    const by = y - 0.5 * s + i * (0.55 * s)
    const hw = Math.sqrt(Math.max(0, 1 - ((by - y) / s) ** 2)) * s
    e += OPEN(`M ${r0(x - hw)} ${r0(by)} Q ${r0(x)} ${r0(by + 0.18 * s)} ${r0(x + hw)} ${r0(by)}`)
  }
  for (let i = 0; i < craters; i++) {
    const a = (Math.PI * 2 * i) / craters + 0.6
    const cx2 = x + Math.cos(a) * 0.5 * s
    const cy2 = y + Math.sin(a) * 0.5 * s
    const cs = s * (0.12 + 0.06 * (i % 2))
    e += E(cx2, cy2, cs, cs * 0.75) + E(cx2 - cs * 0.15, cy2 - cs * 0.15, cs * 0.6, cs * 0.45)
  }
  return e
}

/** Earth: disc + continents + little highlight */
const earthEl = (x, y, s) =>
  C(x, y, s) +
  BLOB(pmap([[-0.5, -0.3], [-0.15, -0.5], [0.1, -0.3], [-0.15, -0.1], [-0.45, -0.05]], x, y, s)) +
  BLOB(pmap([[0.15, 0.1], [0.5, 0.0], [0.55, 0.3], [0.25, 0.45], [0.05, 0.3]], x, y, s)) +
  OPEN(`M ${r0(x - 0.62 * s)} ${r0(y - 0.5 * s)} a ${r0(0.78 * s)} ${r0(0.78 * s)} 0 0 1 ${r0(0.4 * s)} ${r0(-0.26 * s)}`)

/** flying saucer (optionally landed on legs) */
function ufo(x, y, s, d, { landed = false } = {}) {
  let e = ''
  if (landed) for (const dx of [-0.5, 0, 0.5]) e += LN(x + dx * s, y + 0.14 * s, x + dx * s * 1.2, y + 0.42 * s) + E(x + dx * s * 1.2, y + 0.45 * s, 0.1 * s, 0.035 * s)
  e += P(`M ${r0(x - 0.3 * s)} ${r0(y - 0.16 * s)} a ${r0(0.3 * s)} ${r0(0.26 * s)} 0 0 1 ${r0(0.6 * s)} 0 Z`)
  if (d >= 2) e += C(x, y - 0.3 * s, 0.05 * s) + LN(x, y - 0.25 * s, x, y - 0.16 * s)
  e += E(x, y, 0.78 * s, 0.2 * s)
  const nL = d === 1 ? 3 : 5
  for (let i = 0; i < nL; i++) {
    const t = (i + 0.5) / nL
    e += C(x - 0.66 * s + 1.32 * s * t, y + 0.1 * s - Math.sin(Math.PI * t) * 0.02 * s, 0.05 * s)
  }
  return e
}

/** six-wheeled rover with camera mast and arm */
function rover(x, baseY, s, d, flip = 1) {
  let e = ''
  const wy = baseY - 0.14 * s
  for (const dx of [-0.42, 0, 0.42]) {
    e += C(x + dx * s, wy, 0.16 * s) + C(x + dx * s, wy, 0.07 * s)
    for (let k = 0; k < 4; k++) {
      const a = (Math.PI / 2) * k + Math.PI / 4
      e += LN(x + dx * s + Math.cos(a) * 0.07 * s, wy + Math.sin(a) * 0.07 * s, x + dx * s + Math.cos(a) * 0.16 * s, wy + Math.sin(a) * 0.16 * s)
    }
  }
  // body over the wheels
  e += R(x - 0.6 * s, baseY - 0.62 * s, 1.2 * s, 0.38 * s, 0.08 * s)
  if (d >= 2) e += R(x - 0.45 * s, baseY - 0.56 * s, 0.3 * s, 0.16 * s, 0.04 * s) + LN(x + 0.05 * s, baseY - 0.56 * s, x + 0.05 * s, baseY - 0.3 * s)
  // camera mast + head
  const mx = x + 0.35 * s * flip
  e += LN(mx, baseY - 0.62 * s, mx, baseY - 1.0 * s)
  e += R(mx - 0.14 * s, baseY - 1.14 * s, 0.28 * s, 0.16 * s, 0.05 * s) + C(mx + 0.08 * s * flip, baseY - 1.06 * s, 0.035 * s)
  // antenna + arm with claw
  e += LN(x - 0.4 * s * flip, baseY - 0.62 * s, x - 0.55 * s * flip, baseY - 0.95 * s) + C(x - 0.56 * s * flip, baseY - 0.98 * s, 0.03 * s)
  e += OPEN(`M ${r0(x + 0.6 * s * flip)} ${r0(baseY - 0.45 * s)} L ${r0(x + 0.8 * s * flip)} ${r0(baseY - 0.3 * s)} L ${r0(x + 0.9 * s * flip)} ${r0(baseY - 0.12 * s)}`)
  e += OPEN(`M ${r0(x + 0.9 * s * flip)} ${r0(baseY - 0.12 * s)} l ${r0(0.07 * s * flip)} ${r0(-0.05 * s)}`) + OPEN(`M ${r0(x + 0.9 * s * flip)} ${r0(baseY - 0.12 * s)} l ${r0(-0.02 * s * flip)} ${r0(0.08 * s)}`)
  return e
}

const craterEl = (x, y, s) => E(x, y, s, 0.38 * s) + E(x - 0.12 * s, y - 0.05 * s, 0.6 * s, 0.2 * s)

/** lunar habitat dome with meridians and a door tube */
function dome(x, baseY, s, d) {
  let e = P(`M ${r0(x - s)} ${r0(baseY)} a ${r0(s)} ${r0(0.92 * s)} 0 0 1 ${r0(2 * s)} 0 Z`)
  if (d >= 2)
    for (const f of [-0.5, 0.5]) e += OPEN(`M ${r0(x + f * s)} ${r0(baseY)} Q ${r0(x + f * 0.72 * s)} ${r0(baseY - 0.96 * s)} ${r0(x)} ${r0(baseY - 0.92 * s)}`)
  e += P(`M ${r0(x + 0.6 * s)} ${r0(baseY)} L ${r0(x + 0.6 * s)} ${r0(baseY - 0.3 * s)} A ${r0(0.22 * s)} ${r0(0.2 * s)} 0 0 1 ${r0(x + 1.04 * s)} ${r0(baseY - 0.3 * s)} L ${r0(x + 1.04 * s)} ${r0(baseY)} Z`)
  e += C(x + 0.82 * s, baseY - 0.26 * s, 0.09 * s)
  e += C(x, baseY - 0.5 * s, 0.17 * s) + C(x, baseY - 0.5 * s, 0.1 * s) // porthole
  e += LN(x - 0.5 * s, baseY - 1.0 * s, x - 0.5 * s, baseY - 1.3 * s) + C(x - 0.5 * s, baseY - 1.34 * s, 0.04 * s)
  return e
}

/** satellite with tiled solar wings */
function satellite(x, y, s, d) {
  let e = R(x - 0.25 * s, y - 0.22 * s, 0.5 * s, 0.44 * s, 0.06 * s)
  for (const side of [-1, 1]) {
    e += LN(x + side * 0.25 * s, y, x + side * 0.4 * s, y)
    const px = side === 1 ? x + 0.4 * s : x - 1.0 * s
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) e += R(px + i * 0.2 * s, y - 0.2 * s + j * 0.2 * s, 0.2 * s, 0.2 * s)
  }
  e += E(x, y - 0.38 * s, 0.17 * s, 0.08 * s) + LN(x, y - 0.38 * s, x, y - 0.22 * s)
  if (d >= 2) e += C(x, y - 0.5 * s, 0.035 * s) + LN(x, y - 0.46 * s, x, y - 0.41 * s)
  return e
}

/** comet / shooting star with closed tail swooshes */
function comet(x, y, s, flip = 1) {
  let e = P(
    `M ${r0(x)} ${r0(y - 0.3 * s)} Q ${r0(x - 1.3 * s * flip)} ${r0(y - 0.75 * s)} ${r0(x - 2.1 * s * flip)} ${r0(y - 1.0 * s)} ` +
      `Q ${r0(x - 1.25 * s * flip)} ${r0(y - 0.45 * s)} ${r0(x - 0.15 * s * flip)} ${r0(y - 0.05 * s)} Z`,
  )
  e += P(
    `M ${r0(x - 0.1 * s)} ${r0(y + 0.22 * s)} Q ${r0(x - 1.1 * s * flip)} ${r0(y + 0.14 * s)} ${r0(x - 1.8 * s * flip)} ${r0(y - 0.3 * s)} ` +
      `Q ${r0(x - 1.0 * s * flip)} ${r0(y - 0.1 * s)} ${r0(x - 0.22 * s * flip)} ${r0(y - 0.06 * s)} Z`,
  )
  e += C(x, y, 0.3 * s) + C(x - 0.08 * s * flip, y - 0.05 * s, 0.12 * s)
  return e
}

/** simple seated/standing kid for the telescope + camping scenes */
function spaceKid(x, baseY, s, d, { flip = 1, sitting = false } = {}) {
  let e = ''
  if (sitting) {
    e += BLOB(pmap([[-0.3, -0.05], [-0.28, -0.5], [0, -0.62], [0.28, -0.5], [0.34, -0.05]], x, baseY, s, flip))
    e += E(x - 0.18 * s * flip, baseY, 0.14 * s, 0.07 * s) + E(x + 0.22 * s * flip, baseY, 0.14 * s, 0.07 * s)
  } else {
    e += R(x - 0.2 * s - 0.07 * s, baseY - 0.2 * s, 0.14 * s, 0.2 * s, 6) + R(x + 0.2 * s - 0.07 * s, baseY - 0.2 * s, 0.14 * s, 0.2 * s, 6)
    e += BLOB(pmap([[-0.3, -0.18], [-0.34, -0.6], [-0.18, -0.88], [0.18, -0.88], [0.34, -0.6], [0.3, -0.18]], x, baseY, s, flip))
  }
  const top = sitting ? -0.6 : -0.86
  e += BLOB(pmap([[0.16, top], [0.4, top - 0.2], [0.46, top - 0.13], [0.24, top + 0.1]], x, baseY, s, flip)) + C(x + 0.45 * s * flip, baseY + (top - 0.2) * s, 0.08 * s)
  const hy = baseY + (top - 0.22) * s
  e += C(x, hy, 0.2 * s)
  e += P(`M ${r0(x - 0.21 * s)} ${r0(hy - 0.05 * s)} a ${r0(0.21 * s)} ${r0(0.21 * s)} 0 0 1 ${r0(0.42 * s)} 0 Z`) + C(x, hy - 0.3 * s, 0.05 * s)
  e += DOT(x - 0.07 * s * flip, hy, 0.022 * s) + DOT(x + 0.07 * s * flip, hy, 0.022 * s)
  e += OPEN(`M ${r0(x - 0.05 * s)} ${r0(hy + 0.08 * s)} q ${r0(0.05 * s)} ${r0(0.045 * s)} ${r0(0.1 * s)} 0`)
  return e
}

function telescope(x, baseY, s, flip = 1) {
  const g = (body) => el('g', { transform: `rotate(${-32 * flip} ${r0(x)} ${r0(baseY - 0.72 * s)})` }, body)
  let e = g(R(x - 0.5 * s, baseY - 0.84 * s, 1.0 * s, 0.24 * s, 0.1 * s) + R(x + 0.5 * s, baseY - 0.8 * s, 0.14 * s, 0.16 * s, 0.05 * s))
  e += C(x, baseY - 0.72 * s, 0.07 * s)
  e += LN(x, baseY - 0.7 * s, x, baseY) // center leg
  e += LN(x - 0.03 * s, baseY - 0.7 * s, x - 0.34 * s, baseY) + LN(x + 0.03 * s, baseY - 0.7 * s, x + 0.34 * s, baseY)
  return e
}

function tent(x, baseY, s, d) {
  let e = TRI(x - 0.85 * s, baseY, x + 0.85 * s, baseY, x, baseY - 1.0 * s)
  e += TRI(x - 0.26 * s, baseY, x + 0.26 * s, baseY, x, baseY - 0.62 * s)
  if (d >= 2) e += LN(x, baseY - 1.0 * s, x, baseY - 1.16 * s) + TRI(x, baseY - 1.16 * s, x + 0.22 * s, baseY - 1.1 * s, x, baseY - 1.04 * s)
  if (d === 3) e += OPEN(`M ${r0(x - 0.6 * s)} ${r0(baseY - 0.2 * s)} q ${r0(0.1 * s)} ${r0(-0.04 * s)} ${r0(0.2 * s)} 0`)
  return e
}

function campfire(x, baseY, s, d) {
  let e = R(x - 0.5 * s, baseY - 0.12 * s, 1.0 * s, 0.11 * s, 0.05 * s, { transform: `rotate(10 ${r0(x)} ${r0(baseY)})` })
  e += R(x - 0.5 * s, baseY - 0.12 * s, 1.0 * s, 0.11 * s, 0.05 * s, { transform: `rotate(-10 ${r0(x)} ${r0(baseY)})` })
  e += BLOB(pmap([[-0.3, -0.1], [-0.12, -0.6], [0, -0.3], [0.14, -0.7], [0.3, -0.1]], x, baseY - 0.1 * s, s))
  if (d >= 2) e += BLOB(pmap([[-0.14, -0.1], [0, -0.4], [0.14, -0.1]], x, baseY - 0.12 * s, s))
  if (d === 3) e += C(x - 0.3 * s, baseY - 0.8 * s, 0.035 * s) + C(x + 0.24 * s, baseY - 0.95 * s, 0.03 * s)
  return e
}

/** astronaut dog sitting proudly */
function astroDog(x, baseY, s, d, flip = 1) {
  let e = ''
  // tail
  e += P(`M ${r0(x - 0.4 * s)} ${r0(baseY - 0.3 * s)} Q ${r0(x - 0.62 * s)} ${r0(baseY - 0.5 * s)} ${r0(x - 0.56 * s)} ${r0(baseY - 0.68 * s)} L ${r0(x - 0.48 * s)} ${r0(baseY - 0.62 * s)} Q ${r0(x - 0.5 * s)} ${r0(baseY - 0.45 * s)} ${r0(x - 0.34 * s)} ${r0(baseY - 0.22 * s)} Z`)
  // haunch + front legs
  e += C(x - 0.18 * s, baseY - 0.3 * s, 0.32 * s)
  e += R(x + 0.08 * s, baseY - 0.5 * s, 0.13 * s, 0.5 * s, 0.06 * s) + R(x + 0.26 * s, baseY - 0.48 * s, 0.13 * s, 0.48 * s, 0.06 * s)
  e += E(x + 0.14 * s, baseY, 0.1 * s, 0.05 * s) + E(x + 0.32 * s, baseY, 0.1 * s, 0.05 * s)
  // chest + suit collar
  e += BLOB(pmap([[-0.05, -0.56], [0.22, -0.82], [0.4, -0.7], [0.42, -0.2], [0.1, -0.08]], x, baseY, s, flip))
  e += R(x + 0.02 * s, baseY - 0.92 * s, 0.42 * s, 0.1 * s, 0.05 * s)
  // helmet around the head
  const hx = x + 0.26 * s
  const hy = baseY - 1.12 * s
  e += C(hx, hy, 0.33 * s)
  // head with snout + floppy ear inside the helmet
  e += C(hx - 0.02 * s, hy + 0.02 * s, 0.2 * s)
  e += E(hx + 0.16 * s, hy + 0.08 * s, 0.1 * s, 0.07 * s) + DOT(hx + 0.2 * s, hy + 0.06 * s, 0.03 * s)
  e += BLOB(pmap([[-0.18, -0.12], [-0.3, 0.02], [-0.22, 0.14], [-0.12, 0.04]], hx, hy, 0.6 * s))
  e += DOT(hx - 0.02 * s, hy - 0.04 * s, 0.025 * s)
  e += OPEN(`M ${r0(hx + 0.04 * s)} ${r0(hy + 0.14 * s)} q ${r0(0.05 * s)} ${r0(0.04 * s)} ${r0(0.1 * s)} 0`)
  if (d >= 2) e += R(x + 0.1 * s, baseY - 0.76 * s, 0.2 * s, 0.14 * s, 0.03 * s)
  return flip === 1 ? e : mirror(x, e)
}

const boneEl = (x, y, s, rot = 0) =>
  el(
    'g',
    { transform: `rotate(${rot} ${r0(x)} ${r0(y)})` },
    R(x - s * 0.5, y - s * 0.09, s, s * 0.18, s * 0.09) +
      C(x - s * 0.5, y - s * 0.12, s * 0.13) + C(x - s * 0.5, y + s * 0.12, s * 0.13) +
      C(x + s * 0.5, y - s * 0.12, s * 0.13) + C(x + s * 0.5, y + s * 0.12, s * 0.13),
  )

/** moon/mars terrain: wavy ground + craters + rocks */
function terrain(ctx, rng, gy, d, craters = 3) {
  ground(ctx, rng, gy, 16)
  for (let i = 0; i < craters; i++) {
    const cx2 = 200 + ((W - 400) * (i + 0.5)) / craters + ri(rng, -80, 80)
    add(ctx, craterEl(cx2, gy + ri(rng, 120, 260), ri(rng, 110, 170)), null)
  }
  if (d >= 2) add(ctx, rockEl(rng, ri(rng, 150, 400), gy + ri(rng, 150, 220), 60) + rockEl(rng, ri(rng, 1600, 1900), gy + ri(rng, 160, 240), 70), null)
}

// ---------------- scenes ----------------

function base(rng, d, v, opts = {}) {
  const ctx = makeCtx()
  const deep = opts.deep ?? true // deep space: no sun, star field
  sky(ctx, rng, { mode: deep ? 'none' : 'sun', clouds: deep ? 0 : ri(rng, 1, 2), stars: ri(rng, 3, 5), maxY: opts.skyMax ?? 430 })
  starField(ctx, rng, d === 1 ? 5 : d === 2 ? 8 : 12, 90, opts.starMaxY ?? 820)
  return { ctx }
}

const SCENES = [
  {
    id: 'rocket-launch',
    build(rng, d, v) {
      const { ctx } = base(rng, d, v)
      const gy = ri(rng, 1210, 1260)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      const rx = flip === 1 ? 1050 : W - 1050
      const rs = ri(rng, 560, 610)
      const lift = v % 3 === 0 ? 150 : 0
      // launch pad
      add(ctx, R(rx - 400, gy - 40, 800, 60, 12), [rx - 400, gy - 40, 800, 80])
      add(ctx, gantry(rx - flip * 480, gy + 10, rs * 1.75, d, rx - flip * 0.34 * rs), [rx - flip * 480 - 90, gy - rs * 1.85, 180 + 400, rs * 1.9])
      add(ctx, rocket(rx, gy - 42 - lift, rs, d, { fire: true }), [rx - 0.62 * rs, gy - 42 - lift - 1.62 * rs, 1.24 * rs, 1.75 * rs + lift])
      // billowing smoke at the pad
      add(ctx, cloudEl(rx - 260, gy + 50, 190, 5) + cloudEl(rx + 240, gy + 60, 210, 5), [rx - 460, gy - 120, 920, 260])
      if (d >= 2) add(ctx, cloudEl(rx - 430, gy + 100, 140, 4) + cloudEl(rx + 430, gy + 110, 150, 4), null)
      add(ctx, earthEl(flip === 1 ? 300 : W - 300, 300, 130), [170, 170, 260, 260])
      if (d === 3) add(ctx, dome(flip === 1 ? 1800 : 250, gy + 60, 170, 1), [1620, gy - 130, 360, 200])
      return { ...ctx, alt: `A rocket ${lift ? 'lifting off' : 'ready to launch'} beside the gantry tower, smoke billowing` }
    },
  },
  {
    id: 'moonwalk',
    build(rng, d, v) {
      const { ctx } = base(rng, d, v)
      const gy = ri(rng, 1090, 1150)
      terrain(ctx, rng, gy, d, d === 1 ? 2 : 3)
      const flip = v % 2 ? -1 : 1
      const ax = flip === 1 ? 860 : W - 860
      const as = ri(rng, 560, 610)
      add(ctx, astronaut(ax, gy + 60, as, d, { flip, pose: 'plant' }), [ax - 0.6 * as, gy + 60 - 1.66 * as, 1.2 * as, 1.75 * as])
      // flag
      const fx = ax + flip * 0.72 * as
      add(ctx, LN(fx, gy + 40, fx, gy - 1.42 * as) + R(flip === 1 ? fx : fx - 0.8 * as, gy - 1.42 * as, 0.8 * as, 0.5 * as) + starEl(fx + flip * 0.4 * as, gy - 1.17 * as, 0.15 * as) + (d >= 2 ? LN(flip === 1 ? fx : fx - 0.8 * as, gy - 0.99 * as, flip === 1 ? fx + 0.8 * as : fx, gy - 0.99 * as) : ''), [fx - 0.82 * as, gy - 1.44 * as, 1.64 * as, 1.5 * as])
      add(ctx, earthEl(flip === 1 ? 1650 : 400, 330, ri(rng, 150, 180)), [1450, 140, 400, 400])
      if (d >= 2) for (let i = 0; i < 4; i++) add(ctx, E(ax - flip * (300 + i * 170), gy + 170 + (i % 2) * 60, 34, 14), null) // footprints
      if (d === 3) add(ctx, satellite(flip === 1 ? 420 : W - 420, 560, 160, 1), [260, 480, 330, 180])
      return { ...ctx, alt: 'An astronaut planting a flag on the crater-pocked moon with Earth overhead' }
    },
  },
  {
    id: 'space-station',
    build(rng, d, v) {
      const { ctx } = base(rng, d, v, { starMaxY: 1300 })
      // Earth arc rising from the bottom
      add(ctx, C(1024, H + 760, 1150), [0, H - 390, W, 390])
      add(ctx, BLOB(pmap([[-0.4, -0.2], [-0.1, -0.35], [0.2, -0.2], [0, -0.05], [-0.3, -0.02]], 700, H - 120, 400)), null)
      add(ctx, BLOB(pmap([[0.1, -0.3], [0.45, -0.28], [0.5, -0.05], [0.2, 0.02]], 1500, H - 150, 350)), null)
      const flip = v % 2 ? -1 : 1
      const sx = flip === 1 ? 1150 : W - 1150
      const sy = 560
      const ss = ri(rng, 400, 440)
      // station: core + habitat ring modules + tiled solar wings
      add(ctx, R(sx - 0.55 * ss, sy - 0.18 * ss, 1.1 * ss, 0.36 * ss, 0.12 * ss), [sx - 1.8 * ss, sy - 0.65 * ss, 3.6 * ss, 1.3 * ss])
      add(ctx, C(sx, sy, 0.26 * ss) + C(sx, sy, 0.15 * ss), null)
      add(ctx, R(sx - 0.2 * ss, sy - 0.52 * ss, 0.4 * ss, 0.22 * ss, 0.08 * ss) + LN(sx, sy - 0.3 * ss, sx, sy - 0.18 * ss), null)
      for (const side of [-1, 1]) {
        add(ctx, LN(sx + side * 0.55 * ss, sy, sx + side * 0.75 * ss, sy), null)
        const px = side === 1 ? sx + 0.75 * ss : sx - 1.75 * ss
        for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) add(ctx, R(px + i * 0.25 * ss, sy - 0.25 * ss + j * 0.25 * ss, 0.25 * ss, 0.25 * ss), null)
      }
      // floating astronaut on a tether
      const ax = sx - flip * 1.0 * ss
      const ay = sy + 520
      add(ctx, CURVE([[sx - flip * 0.3 * ss, sy + 0.18 * ss], [ax - 60 * flip, ay - 260], [ax - 30 * flip, ay - 190]]), null)
      add(ctx, astronaut(ax, ay, 330, d, { flip: -flip, pose: 'float' }), [ax - 220, ay - 560, 440, 580])
      if (d === 3) add(ctx, satellite(flip === 1 ? 350 : W - 350, 330, 170, d), [180, 240, 350, 190])
      return { ...ctx, alt: 'An astronaut floating on a tether beside the space station above Earth' }
    },
  },
  {
    id: 'alien-picnic',
    build(rng, d, v) {
      const { ctx } = base(rng, d, v)
      const gy = ri(rng, 1140, 1200)
      terrain(ctx, rng, gy, d, 2)
      const flip = v % 2 ? -1 : 1
      add(ctx, planetEl(flip === 1 ? 1700 : 350, 330, 150, d, { ring: true }), [1460, 180, 480, 300])
      // picnic blanket: closed checker tiles
      const bx = flip === 1 ? 760 : W - 760
      const tile = 110
      for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) add(ctx, R(bx - 2.5 * tile + i * tile, gy + 20 + j * (tile * 0.62), tile, tile * 0.62), j === 0 && i === 0 ? [bx - 2.5 * tile, gy + 20, tile * 5, tile * 1.9] : null)
      // treats on the blanket
      add(ctx, C(bx - 120, gy + 10, 55) + TRI(bx - 150, gy - 10, bx - 90, gy - 10, bx - 120, gy - 60) + R(bx + 60, gy - 40, 120, 60, 14) + E(bx + 120, gy - 40, 60, 16), null)
      // alien family
      const n = d === 1 ? 2 : 3
      const spots = [[bx - 420 * flip, 440], [bx + 430 * flip, 380], [bx + 40, 280]]
      for (let i = 0; i < n; i++) {
        const [axx, as] = spots[i]
        add(ctx, alien(axx, gy + 36, as, d, flip), [axx - 0.5 * as, gy + 36 - 1.45 * as, as, 1.5 * as])
      }
      // their parked saucer
      const ux = flip === 1 ? 1680 : 370
      add(ctx, ufo(ux, gy - 160, ri(rng, 230, 260), d, { landed: true }), [ux - 220, gy - 310, 440, 330])
      if (d === 3) add(ctx, starEl(bx - 300, gy - 420, 40) + rockEl(rng, 180, gy + 180, 75), null)
      return { ...ctx, alt: `${n} friendly aliens having a picnic beside their saucer` }
    },
  },
  {
    id: 'mars-rover',
    build(rng, d, v) {
      const { ctx } = base(rng, d, v)
      // mountain backdrop
      const gy = ri(rng, 1130, 1190)
      add(ctx, POLY([[80, gy], [430, 620], [800, gy]]) + POLY([[620, gy], [1010, 700], [1400, gy]]), [80, 620, 1320, gy - 620])
      terrain(ctx, rng, gy, d, d === 3 ? 3 : 2)
      const flip = v % 2 ? -1 : 1
      const rx = flip === 1 ? 950 : W - 950
      const rs = ri(rng, 480, 530)
      add(ctx, rover(rx, gy + 90, rs, d, flip), [rx - rs, gy + 90 - 1.2 * rs, 2 * rs, 1.3 * rs])
      if (d >= 2) add(ctx, cloudEl(rx - flip * 0.75 * rs, gy + 70, 90, 3), null) // dust puff
      // two little moons
      add(ctx, C(flip === 1 ? 420 : W - 420, 280, 70) + C(flip === 1 ? 640 : W - 640, 420, 42), null)
      add(ctx, rockEl(rng, flip === 1 ? 1650 : 400, gy + 160, 110) + rockEl(rng, flip === 1 ? 1850 : 200, gy + 220, 80), [1540, gy + 40, 420, 240])
      if (d === 3) add(ctx, craterEl(500, gy + 300, 150) + starEl(1800, 180, 36), null)
      return { ...ctx, alt: 'A six-wheeled rover exploring rocky Mars under two little moons' }
    },
  },
  {
    id: 'satellite-repair',
    build(rng, d, v) {
      const { ctx } = base(rng, d, v, { starMaxY: 1400 })
      add(ctx, C(1024, H + 860, 1150), [0, H - 290, W, 290]) // earth arc
      const flip = v % 2 ? -1 : 1
      const sx = flip === 1 ? 1250 : W - 1250
      const sy = 640
      add(ctx, satellite(sx, sy, ri(rng, 420, 460), d), [sx - 460, sy - 240, 920, 480])
      // open access panel + sparkle
      add(ctx, R(sx - 80, sy + 95, 160, 26, 8, { transform: `rotate(${30 * flip} ${r0(sx)} ${r0(sy + 108)})` }) + starEl(sx + 40 * flip, sy + 60, 30), null)
      const ax = sx - flip * 620
      const ay = sy + 420
      add(ctx, astronaut(ax, ay, ri(rng, 400, 440), d, { flip, pose: 'wave' }), [ax - 260, ay - 700, 520, 720])
      // wrench in the waving hand
      add(ctx, R(ax + flip * 200, ay - 560, 26, 120, 10, { transform: `rotate(${40 * flip} ${r0(ax + flip * 210)} ${r0(ay - 500)})` }) + C(ax + flip * 215, ay - 575, 26), null)
      add(ctx, CURVE([[ax - flip * 150, ay - 380], [ax - flip * 420, ay - 200], [flip === 1 ? 0 : W, ay + 60]]), null) // tether to the ship off-frame
      if (d >= 2) add(ctx, planetEl(flip === 1 ? 320 : W - 320, 300, 110, d, { craters: 2 }), [180, 170, 280, 260])
      if (d === 3) add(ctx, comet(flip === 1 ? 1800 : 250, 220, 90, flip), null)
      return { ...ctx, alt: 'An astronaut fixing a big satellite with a wrench high above Earth' }
    },
  },
  {
    id: 'telescope-night',
    build(rng, d, v) {
      const { ctx } = base(rng, d, v, { starMaxY: 1000 })
      add(ctx, moonEl(v % 2 ? 1760 : 290, 240, 100), null)
      // rooftop
      const ry = 1180
      add(ctx, POLY([[0, H], [0, ry + 140], [1024, ry - 60], [W, ry + 140], [W, H]]), [0, ry - 60, W, H - ry + 60])
      if (d >= 2) add(ctx, halfDiscRow(300, ry + 86, 620, 6, -1) + halfDiscRow(1150, ry + 86, 620, 6, -1), null)
      const flip = v % 2 ? -1 : 1
      // chimney
      add(ctx, R(flip === 1 ? 1600 : 350, ry - 10, 150, 230), [flip === 1 ? 1600 : 350, ry - 10, 150, 230])
      const tx = flip === 1 ? 1100 : W - 1100
      add(ctx, telescope(tx, ry + 40, ri(rng, 420, 460), flip), [tx - 260, ry - 420, 520, 470])
      const kx = tx - flip * 360
      add(ctx, spaceKid(kx, ry + 60, ri(rng, 330, 360), d, { flip }), [kx - 180, ry - 420, 360, 490])
      add(ctx, comet(flip === 1 ? 560 : W - 560, 330, ri(rng, 100, 130), flip), [200, 160, 760, 320])
      if (d >= 2) add(ctx, planetEl(flip === 1 ? 1500 : 550, 480, 90, d, { ring: true }), null)
      if (d === 3) add(ctx, C(kx - flip * 250, ry + 30, 60) + OPEN(spiralD(kx - flip * 250, ry + 30, 6, 40, 1.6)), null) // mug of cocoa
      return { ...ctx, alt: 'A kid on the rooftop watching a comet through a telescope' }
    },
  },
  {
    id: 'planet-parade',
    build(rng, d, v) {
      const { ctx } = base(rng, d, v, { starMaxY: 1400 })
      // big sun entering from a corner
      const sunX = v % 2 ? -120 : W + 120
      add(ctx, C(sunX, 768, 420), [v % 2 ? 0 : W - 320, 450, 320, 640])
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2.6 + (i * Math.PI) / 6 - (v % 2 ? 0 : Math.PI)
        const x1 = sunX + Math.cos(a) * 460
        const y1 = 768 + Math.sin(a) * 460
        add(ctx, LN(x1, y1, x1 + Math.cos(a) * 120, y1 + Math.sin(a) * 120), null)
      }
      // milky-way band sweeping behind the planets (closed, colorable)
      add(
        ctx,
        P(
          `M 0 ${r0(1000)} Q ${r0(W * 0.3)} ${r0(870)} ${r0(W * 0.6)} ${r0(930)} Q ${r0(W * 0.85)} ${r0(975)} ${r0(W)} ${r0(880)} ` +
            `L ${r0(W)} ${r0(1190)} Q ${r0(W * 0.6)} ${r0(1280)} ${r0(W * 0.35)} ${r0(1210)} Q ${r0(W * 0.15)} ${r0(1160)} 0 ${r0(1260)} Z`,
        ),
        [0, 880, W, 400],
      )
      const n = d === 1 ? 4 : d === 2 ? 4 : 5
      const specs = [
        { s: 150, opts: { craters: 2 } },
        { s: 215, opts: { bands: 2 } },
        { s: 270, opts: { ring: true } },
        { s: 170, opts: { craters: 3 } },
        { s: 120, opts: {} },
      ]
      for (let i = 0; i < n; i++) {
        const t = (i + 0.7) / (n + 0.4)
        const px = v % 2 ? 300 + (W - 420) * t : W - 300 - (W - 420) * t
        const py = 500 + 420 * Math.sin(1.9 * t + (v % 3)) * 0.55 + 240
        const spec = specs[(i + v) % specs.length]
        add(ctx, planetEl(px, py, spec.s, d, spec.opts), [px - spec.s * 1.6, py - spec.s * 1.1, spec.s * 3.2, spec.s * 2.2])
      }
      add(ctx, rocket(v % 2 ? 1700 : 350, 1480, 220, Math.min(d, 2), { fire: true }), [v % 2 ? 1550 : 200, 1090, 300, 420])
      if (d === 3) add(ctx, comet(1024, 220, 80, v % 2 ? 1 : -1), null)
      return { ...ctx, alt: `A parade of ${n} planets lined up from the sun, with a little rocket flying past` }
    },
  },
  {
    id: 'comet-city',
    build(rng, d, v) {
      const { ctx } = base(rng, d, v, { starMaxY: 850 })
      add(ctx, moonEl(v % 2 ? 300 : 1750, 230, 90), null)
      const flip = v % 2 ? -1 : 1
      add(ctx, comet(flip === 1 ? 1350 : W - 1350, 480, ri(rng, 170, 200), flip), [320, 200, 1400, 520])
      // city skyline with tiled windows
      const gy = 1500
      const blds = d === 1 ? 4 : d === 2 ? 5 : 6
      let bx = 60
      for (let i = 0; i < blds; i++) {
        const bw = ri(rng, 240, 330)
        const bh = ri(rng, 380, 700)
        add(ctx, R(bx, gy - bh, bw, bh), [bx, gy - bh, bw, bh])
        const cols = Math.max(2, Math.floor(bw / 120))
        const rows = Math.max(2, Math.floor(bh / 170))
        for (let cxx = 0; cxx < cols; cxx++)
          for (let ryy = 0; ryy < rows; ryy++)
            add(ctx, R(bx + 30 + cxx * ((bw - 60) / cols) + 8, gy - bh + 40 + ryy * ((bh - 70) / rows), (bw - 60) / cols - 16, (bh - 70) / rows - 24, 6), null)
        if (i % 2 === 0) add(ctx, TRI(bx + bw / 2 - 30, gy - bh, bx + bw / 2 + 30, gy - bh, bx + bw / 2, gy - bh - 70), null)
        bx += bw + ri(rng, 20, 60)
      }
      add(ctx, LN(0, gy, W, gy), null)
      if (d === 3) add(ctx, starEl(500, 900, 30) + starEl(1500, 950, 26), null)
      return { ...ctx, alt: 'A bright comet streaking over the sleeping city skyline' }
    },
  },
  {
    id: 'astro-dog',
    build(rng, d, v) {
      const { ctx } = base(rng, d, v)
      const gy = ri(rng, 1120, 1180)
      terrain(ctx, rng, gy, d, d === 1 ? 2 : 3)
      const flip = v % 2 ? -1 : 1
      const dx = flip === 1 ? 900 : W - 900
      const ds = ri(rng, 560, 620)
      add(ctx, astroDog(dx, gy + 60, ds, d, flip), [dx - 0.75 * ds, gy + 60 - 1.55 * ds, 1.4 * ds, 1.6 * ds])
      // half-buried bone + star it found
      add(ctx, boneEl(dx + flip * 520, gy + 170, 220, 14), [dx + flip * 520 - 150, gy + 100, 300, 140])
      add(ctx, starEl(dx - flip * 430, gy - 60, 70), null)
      add(ctx, earthEl(flip === 1 ? 1700 : 350, 300, 140), [1540, 160, 320, 300])
      if (d >= 2) add(ctx, rover(flip === 1 ? 350 : W - 350, gy + 160, 220, 1, -flip), [170, gy - 120, 420, 300])
      if (d === 3) add(ctx, comet(1024, 200, 80, flip) + E(dx - flip * 260, gy + 230, 34, 14), null)
      return { ...ctx, alt: 'A space dog in a helmet finding a star and a bone on the moon' }
    },
  },
  {
    id: 'lunar-base',
    build(rng, d, v) {
      const { ctx } = base(rng, d, v)
      const gy = ri(rng, 1150, 1210)
      terrain(ctx, rng, gy, d, 2)
      const flip = v % 2 ? -1 : 1
      const bx = flip === 1 ? 700 : W - 700
      const bs = ri(rng, 330, 370)
      add(ctx, dome(bx, gy + 20, bs, d), [bx - bs, gy - 1.1 * bs, 2.1 * bs, 1.2 * bs])
      add(ctx, dome(bx + flip * 1.9 * bs, gy + 30, bs * 0.62, Math.min(d, 2)), [bx + flip * 1.9 * bs - bs * 0.65, gy - bs * 0.75, bs * 1.35, bs * 0.8])
      // connecting tube
      const tx1 = bx + flip * 1.0 * bs
      const tx2 = bx + flip * 1.35 * bs
      add(ctx, R(Math.min(tx1, tx2), gy - 0.3 * bs, Math.abs(tx2 - tx1), 0.3 * bs, 0.08 * bs), null)
      const ax = flip === 1 ? 1600 : W - 1600
      add(ctx, astronaut(ax, gy + 90, ri(rng, 400, 440), d, { flip: -flip, pose: 'wave' }), [ax - 270, gy - 640, 540, 740])
      if (d >= 2) add(ctx, rover(flip === 1 ? 250 : W - 250, gy + 170, 200, 1, flip), [120, gy - 90, 400, 280])
      add(ctx, earthEl(flip === 1 ? 1780 : 270, 280, 120), null)
      if (d === 3) add(ctx, LN(bx - flip * 0.8 * bs, gy - 1.0 * bs, bx - flip * 0.8 * bs, gy - 1.5 * bs) + R(bx - flip * 0.8 * bs - 40, gy - 1.6 * bs, 80, 50, 10), null)
      return { ...ctx, alt: 'An astronaut waving outside the lunar base domes' }
    },
  },
  {
    id: 'meteor-camping',
    build(rng, d, v) {
      const { ctx } = base(rng, d, v, { starMaxY: 760 })
      add(ctx, moonEl(v % 2 ? 1780 : 270, 220, 85), null)
      const gy = ri(rng, 1180, 1240)
      hills(ctx, rng, gy, 2)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      // meteor shower
      const nM = d === 1 ? 2 : d === 2 ? 3 : 4
      const mSpots = [[600, 300], [1100, 220], [1500, 380], [320, 460]]
      for (let i = 0; i < nM; i++) add(ctx, comet(mSpots[i][0], mSpots[i][1], ri(rng, 70, 100), flip), null)
      const tx = flip === 1 ? 620 : W - 620
      const ts = ri(rng, 400, 440)
      add(ctx, tent(tx, gy + 20, ts, d), [tx - 0.9 * ts, gy + 20 - 1.2 * ts, 1.8 * ts, 1.25 * ts])
      add(ctx, campfire(flip === 1 ? 1250 : W - 1250, gy + 60, 240, d), [flip === 1 ? 1100 : W - 1400, gy - 160, 300, 240])
      const k1 = flip === 1 ? 1550 : W - 1550
      add(ctx, spaceKid(k1, gy + 60, 320, d, { flip: -flip, sitting: true }), [k1 - 160, gy - 300, 320, 380])
      if (d >= 2) {
        const k2 = flip === 1 ? 1800 : W - 1800
        add(ctx, spaceKid(k2, gy + 70, 280, d, { flip: -flip, sitting: true }), [k2 - 140, gy - 250, 280, 330])
      }
      if (d === 3) add(ctx, grassTuft(300, gy + 150, 80) + rockEl(rng, 1000, gy + 200, 70) + grassTuft(1900, gy + 170, 60), null)
      return { ...ctx, alt: `Kids camping out to watch ${nM} shooting stars` }
    },
  },
]

export default {
  id: 'space',
  contentVersion: '2026.12.3',
  geoMotifs: ['rocket', 'planet', 'ufo', 'star', 'moon', 'sun'],
  scenes: SCENES,
}
