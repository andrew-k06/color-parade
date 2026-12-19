// New Year — scene module. Midnight parties, fireworks, confetti, countdown.
// Mostly night scenes; v drives mirror, counts, decorations.

import {
  W, H, el, makeCtx, add, sky, hills, ground, ri, rf, pick, chance,
  C, E, R, P, POLY, LN, OPEN, TRI, DOT, BLOB, CURVE, pmap, curveD,
  halfDiscRow, triRow, starEl, moonEl, cloudEl, spiralD, grassTuft, rockEl,
} from '../lib.mjs'

const r0 = Math.round

// ---------------- figures ----------------

/** firework burst: core + petal ring + outer dots/stars; closed shapes only */
function burst(x, y, s, d) {
  let e = C(x, y, s * 0.16)
  const petals = d === 1 ? 6 : d === 2 ? 8 : 10
  for (let i = 0; i < petals; i++) {
    const a = (Math.PI * 2 * i) / petals
    const bx = x + Math.cos(a) * s * 0.52
    const by = y + Math.sin(a) * s * 0.52
    const px = Math.cos(a + Math.PI / 2) * s * 0.11
    const py = Math.sin(a + Math.PI / 2) * s * 0.11
    const ix = x + Math.cos(a) * s * 0.2
    const iy = y + Math.sin(a) * s * 0.2
    e += P(`M ${r0(ix - px)} ${r0(iy - py)} Q ${r0(bx - px)} ${r0(by - py)} ${r0(bx)} ${r0(by)} Q ${r0(bx + px)} ${r0(by + py)} ${r0(ix + px)} ${r0(iy + py)} Z`)
  }
  if (d >= 2)
    for (let i = 0; i < petals; i++) {
      const a = (Math.PI * 2 * i) / petals + Math.PI / petals
      e += C(x + Math.cos(a) * s * 0.74, y + Math.sin(a) * s * 0.74, s * 0.055)
    }
  if (d === 3)
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI * 2 * i) / 4 + 0.4
      e += starEl(x + Math.cos(a) * s * 0.96, y + Math.sin(a) * s * 0.96, s * 0.1, 4)
    }
  return e
}

/** confetti bits scattered in a band (closed circles/tris/rects) */
function confetti(rng, x, y, w, h, n) {
  let e = ''
  for (let i = 0; i < n; i++) {
    const cx = x + rng() * w
    const cy = y + rng() * h
    const k = i % 3
    if (k === 0) e += C(cx, cy, ri(rng, 13, 19))
    else if (k === 1) e += TRI(cx - 18, cy + 15, cx + 18, cy + 15, cx, cy - 18)
    else e += R(cx - 16, cy - 11, 32, 22, 5, { transform: `rotate(${ri(rng, -40, 40)} ${r0(cx)} ${r0(cy)})` })
  }
  return e
}

/** pennant bunting between two points; rope sags, pennants hang just below it */
function bunting(x1, y1, x2, y2, n, d) {
  const sag = 80
  let e = OPEN(`M ${r0(x1)} ${r0(y1)} Q ${r0((x1 + x2) / 2)} ${r0((y1 + y2) / 2 + sag)} ${r0(x2)} ${r0(y2)}`)
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n
    const bx = x1 + (x2 - x1) * t
    const by = y1 + (y2 - y1) * t + sag * 4 * t * (1 - t) * 0.5 + 8
    const pw = 86
    e += TRI(bx - pw / 2, by, bx + pw / 2, by, bx, by + 132)
    if (d === 3 && i % 2 === 0) e += C(bx, by + 50, 18)
  }
  return e
}

/** kid in shirt+pants, big friendly head; poses: stand | wave | cheer | hold | raise */
function child(x, baseY, s, d, { pose = 'stand', flip = 1, hat = true } = {}) {
  const u = (pts) => pmap(pts, x, baseY, s, flip)
  let e = ''
  // shoes + legs
  e += E(x - s * 0.15 * flip, baseY - s * 0.04, s * 0.11, s * 0.06) + E(x + s * 0.17 * flip, baseY - s * 0.04, s * 0.11, s * 0.06)
  e += R(x - s * 0.2, baseY - s * 0.36, s * 0.15, s * 0.32, 10) + R(x + s * 0.05, baseY - s * 0.36, s * 0.15, s * 0.32, 10)
  // shirt
  e += BLOB(u([[-0.3, -0.34], [-0.32, -0.66], [-0.18, -0.76], [0.18, -0.76], [0.32, -0.66], [0.3, -0.34]]))
  if (d >= 2) e += DOT(x, baseY - s * 0.5, s * 0.028) + DOT(x, baseY - s * 0.62, s * 0.028)
  if (d === 3) e += OPEN(`M ${r0(x - s * 0.28)} ${r0(baseY - s * 0.42)} q ${r0(s * 0.28)} ${r0(s * 0.08)} ${r0(s * 0.56)} 0`)
  // arms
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
  // head + hair + face (big friendly head)
  const hy = baseY - s * 0.97
  e += C(x, hy, s * 0.24)
  e += P(`M ${r0(x - s * 0.24)} ${r0(hy - s * 0.05)} a ${r0(s * 0.24)} ${r0(s * 0.24)} 0 0 1 ${r0(s * 0.48)} 0 Z`)
  e += DOT(x - s * 0.085 * flip, hy, s * 0.025) + DOT(x + s * 0.085 * flip, hy, s * 0.025)
  e += OPEN(`M ${r0(x - s * 0.07)} ${r0(hy + s * 0.1)} q ${r0(s * 0.07)} ${r0(s * 0.055)} ${r0(s * 0.14)} 0`)
  if (d === 3) e += C(x - s * 0.165 * flip, hy + s * 0.06, s * 0.035) + C(x + s * 0.165 * flip, hy + s * 0.06, s * 0.035)
  // party hat
  if (hat) {
    e += TRI(x - s * 0.16, hy - s * 0.18, x + s * 0.16, hy - s * 0.18, x, hy - s * 0.56)
    e += C(x, hy - s * 0.58, s * 0.055)
    if (d >= 2) e += OPEN(`M ${r0(x - s * 0.11)} ${r0(hy - s * 0.32)} q ${r0(s * 0.11)} ${r0(s * 0.06)} ${r0(s * 0.22)} 0`)
  }
  return e
}

/** tall clock tower; hands at midnight */
function clockTower(x, baseY, s, d) {
  let e = R(x - s * 0.32, baseY - s * 1.9, s * 0.64, s * 1.9)
  e += POLY([[x - s * 0.4, baseY - s * 1.9], [x + s * 0.4, baseY - s * 1.9], [x, baseY - s * 2.32]])
  e += LN(x, baseY - s * 2.32, x, baseY - s * 2.46) + POLY([[x, baseY - s * 2.46], [x + s * 0.18, baseY - s * 2.4], [x, baseY - s * 2.33]])
  const cy = baseY - s * 1.42
  e += C(x, cy, s * 0.3) + C(x, cy, s * 0.24)
  const ticks = d === 1 ? 4 : 12
  for (let i = 0; i < ticks; i++) {
    const a = (Math.PI * 2 * i) / ticks
    e += DOT(x + Math.cos(a) * s * 0.19, cy + Math.sin(a) * s * 0.19, s * 0.018)
  }
  e += POLY([[x - s * 0.022, cy], [x + s * 0.022, cy], [x, cy - s * 0.2]])
  e += POLY([[x - s * 0.028, cy], [x + s * 0.028, cy], [x + s * 0.012, cy - s * 0.13]])
  e += R(x - s * 0.13, baseY - s * 0.46, s * 0.26, s * 0.46, 14)
  if (d >= 2) {
    e += R(x - s * 0.11, baseY - s * 0.98, s * 0.22, s * 0.28, 11) + LN(x, baseY - s * 0.98, x, baseY - s * 0.7)
    e += LN(x - s * 0.32, baseY - s * 1.12, x + s * 0.32, baseY - s * 1.12)
  }
  if (d === 3) for (let i = 0; i < 3; i++) e += LN(x - s * 0.32, baseY - s * (0.56 + i * 0.18), x + s * 0.32, baseY - s * (0.56 + i * 0.18))
  return e
}

/** city building with dense window grid */
function building(x, baseY, w, h, d, rng) {
  let e = R(x - w / 2, baseY - h, w, h)
  const cols = Math.max(2, Math.round(w / 140))
  const rows = Math.max(2, Math.round(h / (d === 1 ? 260 : d === 2 ? 200 : 160)))
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      e += R(x - w / 2 + (w / cols) * (c + 0.22), baseY - h + (h / (rows + 0.5)) * (r + 0.28), (w / cols) * 0.56, (h / (rows + 0.5)) * 0.5, 8)
  if (chance(rng, 0.5)) e += R(x - w * 0.14, baseY - h - 50, w * 0.28, 50)
  return e
}

/** balloon with knot and a short non-crossing string */
function balloon(x, y, s, stringLen = 150) {
  return (
    E(x, y, s * 0.62, s * 0.78) +
    TRI(x - s * 0.1, y + s * 0.78, x + s * 0.1, y + s * 0.78, x, y + s * 0.95) +
    (stringLen > 0 ? OPEN(`M ${r0(x)} ${r0(y + s * 0.95)} q ${r0(s * 0.3)} ${r0(stringLen * 0.5)} 0 ${r0(stringLen)}`) : '')
  )
}

/** paper noisemaker horn with streamer spiral */
function noisemaker(x, y, s, a = -30) {
  const e =
    POLY([[x, y], [x + s * 0.9, y - s * 0.32], [x + s * 0.95, y - s * 0.05]]) +
    E(x + s * 0.93, y - s * 0.18, s * 0.07, s * 0.14) +
    OPEN(spiralD(x + s * 1.1, y - s * 0.45, 8, s * 0.26, 1.4))
  return el('g', { transform: `rotate(${a} ${r0(x)} ${r0(y)})` }, e)
}

/** festive table with scallop cloth and legs */
function partyTable(x, baseY, w, s, d) {
  let e = R(x - w / 2, baseY - s, w, s * 0.16, 10)
  e += R(x - w / 2 + 10, baseY - s + s * 0.16, w - 20, s * 0.3)
  e += halfDiscRow(x - w / 2 + 10, baseY - s + s * 0.46, w - 20, Math.max(4, Math.round(w / 170)), 1)
  e += R(x - w * 0.38, baseY - s * 0.5, s * 0.14, s * 0.5) + R(x + w * 0.38 - s * 0.14, baseY - s * 0.5, s * 0.14, s * 0.5)
  if (d === 3) e += LN(x - w / 2 + 10, baseY - s + s * 0.31, x + w / 2 - 10, baseY - s + s * 0.31)
  return e
}

/** juice cup with straw and fizz */
function cup(x, baseY, s, d) {
  let e = POLY([[x - s * 0.3, baseY - s * 0.75], [x + s * 0.3, baseY - s * 0.75], [x + s * 0.2, baseY], [x - s * 0.2, baseY]])
  e += LN(x - s * 0.26, baseY - s * 0.58, x + s * 0.26, baseY - s * 0.58)
  e += OPEN(`M ${r0(x + s * 0.1)} ${r0(baseY - s * 0.75)} l ${r0(s * 0.18)} ${r0(-s * 0.36)}`)
  e += R(x + s * 0.24, baseY - s * 1.2, s * 0.1, s * 0.12, 4)
  if (d >= 2) e += C(x - s * 0.06, baseY - s * 0.88, s * 0.04) + C(x + s * 0.02, baseY - s * 0.98, s * 0.034)
  return e
}

function catFig(x, baseY, s, d, flip = 1, party = true) {
  const u = (pts) => pmap(pts, x, baseY, s, flip)
  let e = BLOB(u([[-0.45, 0], [-0.48, -0.35], [-0.2, -0.52], [0.2, -0.5], [0.34, -0.3], [0.32, 0]]))
  const hx = x + 0.26 * s * flip
  const hy = baseY - 0.62 * s
  e += C(hx, hy, s * 0.21)
  e += TRI(hx - 0.17 * s, hy - 0.1 * s, hx - 0.03 * s, hy - 0.19 * s, hx - 0.16 * s, hy - 0.28 * s)
  e += TRI(hx + 0.03 * s, hy - 0.19 * s, hx + 0.17 * s, hy - 0.1 * s, hx + 0.16 * s, hy - 0.28 * s)
  e += DOT(hx - 0.07 * s, hy - 0.02 * s, s * 0.022) + DOT(hx + 0.07 * s, hy - 0.02 * s, s * 0.022)
  e += TRI(hx - 0.025 * s, hy + 0.05 * s, hx + 0.025 * s, hy + 0.05 * s, hx, hy + 0.09 * s)
  e += OPEN(`M ${r0(hx - 0.16 * s)} ${r0(hy + 0.05 * s)} l ${r0(-0.1 * s)} ${r0(-0.02 * s)}`) + OPEN(`M ${r0(hx - 0.16 * s)} ${r0(hy + 0.09 * s)} l ${r0(-0.1 * s)} ${r0(0.02 * s)}`)
  e += OPEN(`M ${r0(hx + 0.16 * s)} ${r0(hy + 0.05 * s)} l ${r0(0.1 * s)} ${r0(-0.02 * s)}`) + OPEN(`M ${r0(hx + 0.16 * s)} ${r0(hy + 0.09 * s)} l ${r0(0.1 * s)} ${r0(0.02 * s)}`)
  // front paws + stripes
  e += E(x - 0.1 * s * flip, baseY - 0.04 * s, s * 0.09, s * 0.05) + E(x + 0.16 * s * flip, baseY - 0.04 * s, s * 0.09, s * 0.05)
  e += CURVE([[x - 0.45 * s * flip, baseY - 0.1 * s], [x - 0.66 * s * flip, baseY - 0.3 * s], [x - 0.58 * s * flip, baseY - 0.52 * s]])
  if (party) e += TRI(hx - 0.1 * s, hy - 0.24 * s, hx + 0.1 * s, hy - 0.2 * s, hx + 0.04 * s, hy - 0.46 * s) + C(hx + 0.045 * s, hy - 0.47 * s, s * 0.035)
  if (d >= 2) e += OPEN(`M ${r0(x - 0.28 * s)} ${r0(baseY - 0.4 * s)} q ${r0(0.05 * s)} ${r0(0.08 * s)} ${r0(0.0 * s)} ${r0(0.14 * s)}`) + OPEN(`M ${r0(x - 0.14 * s)} ${r0(baseY - 0.44 * s)} q ${r0(0.05 * s)} ${r0(0.08 * s)} ${r0(0.0 * s)} ${r0(0.14 * s)}`)
  if (d === 3) e += DOT(x + 0.05 * s, baseY - 0.25 * s, s * 0.02) + DOT(x + 0.14 * s, baseY - 0.32 * s, s * 0.02)
  return e
}

/** floppy-eared puppy sitting, head up; optional party hat */
function dogFig(x, baseY, s, d, flip = 1, party = true) {
  const pt = (ux, uy) => `${r0(x + ux * s * flip)} ${r0(baseY + uy * s)}`
  let e = ''
  // tail first (base buried under body)
  e += P(`M ${pt(-0.42, -0.26)} Q ${pt(-0.62, -0.4)} ${pt(-0.58, -0.6)} Q ${pt(-0.5, -0.42)} ${pt(-0.34, -0.34)} Z`)
  // haunch + body (sitting)
  e += P(`M ${pt(-0.44, 0)} Q ${pt(-0.52, -0.42)} ${pt(-0.22, -0.62)} Q ${pt(0.05, -0.76)} ${pt(0.22, -0.6)} L ${pt(0.3, -0.05)} Q ${pt(0.3, 0)} ${pt(0.24, 0)} Z`)
  // front legs as columns with paws
  e += P(`M ${pt(0.05, -0.42)} L ${pt(0.15, -0.42)} L ${pt(0.17, -0.04)} L ${pt(0.03, -0.04)} Z`)
  e += E(x + 0.1 * s * flip, baseY - 0.035 * s, s * 0.1, s * 0.05) + E(x - 0.26 * s * flip, baseY - 0.035 * s, s * 0.12, s * 0.055)
  if (d >= 2) e += LN(x + 0.04 * s * flip, baseY - 0.03 * s, x + 0.08 * s * flip, baseY - 0.06 * s) + LN(x + 0.12 * s * flip, baseY - 0.03 * s, x + 0.15 * s * flip, baseY - 0.06 * s)
  // head: rounded with muzzle, nose, brow
  const hx = x + 0.18 * s * flip
  const hy = baseY - 0.88 * s
  e += C(hx, hy, s * 0.26)
  e += E(hx + 0.17 * s * flip, hy + 0.1 * s, s * 0.15, s * 0.11)
  e += DOT(hx + 0.28 * s * flip, hy + 0.07 * s, s * 0.04)
  e += OPEN(`M ${r0(hx + 0.17 * s * flip)} ${r0(hy + 0.16 * s)} q ${r0(0.03 * s * flip)} ${r0(0.05 * s)} ${r0(0.1 * s * flip)} ${r0(0.05 * s)}`)
  e += DOT(hx - 0.08 * s * flip, hy - 0.04 * s, s * 0.027) + DOT(hx + 0.07 * s * flip, hy - 0.05 * s, s * 0.027)
  if (d >= 2) e += OPEN(`M ${r0(hx - 0.14 * s * flip)} ${r0(hy - 0.12 * s)} q ${r0(0.06 * s * flip)} ${r0(-0.04 * s)} ${r0(0.12 * s * flip)} ${r0(-0.02 * s)}`)
  // floppy ears
  e += P(`M ${pt(0.0, -1.06)} Q ${pt(-0.18, -1.1)} ${pt(-0.22, -0.84)} Q ${pt(-0.23, -0.68)} ${pt(-0.12, -0.66)} Q ${pt(-0.06, -0.8)} ${pt(0.0, -1.06)} Z`)
  e += P(`M ${pt(0.3, -1.04)} Q ${pt(0.46, -1.06)} ${pt(0.48, -0.82)} Q ${pt(0.48, -0.68)} ${pt(0.38, -0.67)} Q ${pt(0.34, -0.82)} ${pt(0.3, -1.04)} Z`)
  // chest patch + spots
  if (d >= 2) e += P(`M ${pt(0.1, -0.52)} Q ${pt(0.2, -0.44)} ${pt(0.16, -0.3)} Q ${pt(0.06, -0.36)} ${pt(0.1, -0.52)} Z`)
  if (d === 3) e += C(x - 0.18 * s * flip, baseY - 0.4 * s, s * 0.05) + C(x - 0.02 * s * flip, baseY - 0.52 * s, s * 0.04)
  if (party) e += TRI(hx - 0.12 * s, hy - 0.3 * s, hx + 0.12 * s, hy - 0.26 * s, hx + 0.02 * s, hy - 0.58 * s) + C(hx + 0.025 * s, hy - 0.59 * s, s * 0.045)
  return e
}

// ---------------- scenes ----------------

function nightBase(rng, d, v, opts = {}) {
  const ctx = makeCtx()
  sky(ctx, rng, {
    mode: opts.mode ?? 'moon',
    clouds: ri(rng, 1, 2),
    stars: ri(rng, d === 1 ? 3 : 5, d === 1 ? 5 : 8),
    maxY: opts.skyMax ?? 420,
  })
  return ctx
}

const SCENES = [
  {
    id: 'clock-tower',
    build(rng, d, v) {
      const ctx = nightBase(rng, d, v)
      const gy = ri(rng, 1210, 1260)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      const tx = 1024 + flip * 140
      add(ctx, building(tx - 620, gy, 440, ri(rng, 560, 680), d, rng), [tx - 840, gy - 700, 440, 700])
      add(ctx, building(tx + 620, gy, 420, ri(rng, 480, 620), d, rng), [tx + 410, gy - 640, 420, 640])
      add(ctx, clockTower(tx, gy + 6, ri(rng, 500, 540), d), [tx - 220, gy - 1330, 440, 1340])
      const n = d === 1 ? 2 : d === 2 ? 3 : 4
      const bs = [[330, 330], [1730, 290], [560, 160], [1480, 560]]
      for (let i = 0; i < n; i++) add(ctx, burst(bs[i][0] + flip * 20, bs[i][1], ri(rng, 240, 300), d), null)
      add(ctx, child(tx - flip * 560, gy + 24, 420, d, { pose: 'cheer', flip }), [tx - flip * 560 - 230, gy - 600, 460, 630])
      if (d >= 2) add(ctx, child(tx - flip * 880, gy + 30, 360, d, { pose: 'wave', flip: -flip }), null)
      if (d === 3) add(ctx, confetti(rng, 320, 560, 1400, 280, 10), null)
      return { ...ctx, alt: `Fireworks around a clock tower striking midnight with ${n >= 3 ? 'cheering children' : 'a cheering child'}` }
    },
  },
  {
    id: 'party-table',
    build(rng, d, v) {
      const ctx = makeCtx()
      add(ctx, R(70, 70, W - 140, H - 140, 26), [70, 70, W - 140, H - 140]) // room
      add(ctx, bunting(170, 220, W - 170, 220, d === 1 ? 5 : 7, d), [140, 180, W - 280, 320])
      const gy = 1330
      add(ctx, partyTable(1024, gy, 1440, 560, d), [300, gy - 580, 1440, 600])
      const ty = gy - 560
      add(ctx, cup(640, ty, 230, d) + cup(1430, ty, 230, d), null)
      // bowl of treats
      add(ctx, P(`M ${r0(850)} ${r0(ty - 40)} A 195 150 0 0 0 1240 ${r0(ty - 40)} Z`) + C(950, ty - 70, 36) + C(1045, ty - 86, 36) + C(1140, ty - 66, 36), null)
      // spare party hats on the table
      add(ctx, TRI(420, ty - 4, 570, ty - 4, 495, ty - 200) + C(495, ty - 206, 22), null)
      if (d >= 2) add(ctx, TRI(1540, ty - 4, 1680, ty - 4, 1610, ty - 180) + C(1610, ty - 186, 20), null)
      const flip = v % 2 ? -1 : 1
      add(ctx, balloon(flip === 1 ? 280 : W - 280, 620, 190, 240) + balloon(flip === 1 ? 460 : W - 460, 740, 150, 190), [120, 440, 480, 580])
      if (d >= 2) add(ctx, balloon(flip === 1 ? 1800 : 250, 680, 170, 220), null)
      add(ctx, catFig(flip === 1 ? 1720 : 330, H - 100, 350, d, -flip), [1480, H - 540, 500, 460])
      if (d === 3) add(ctx, confetti(rng, 260, 380, 1520, 240, 12), null)
      return { ...ctx, alt: 'A party table with juice cups, treats, and hats under pennant bunting, a cat in a party hat nearby' }
    },
  },
  {
    id: 'confetti-dance',
    build(rng, d, v) {
      const ctx = nightBase(rng, d, v, { mode: v % 3 === 0 ? 'none' : 'moon' })
      const gy = ri(rng, 1230, 1280)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      add(ctx, bunting(100, 320, W - 100, 320, d === 1 ? 6 : 8, d), [80, 290, W - 200, 320])
      const n = d === 1 ? 2 : 3
      const xs = n === 2 ? [660, 1390] : [430, 1024, 1620]
      const poses = ['cheer', 'wave', 'cheer']
      for (let i = 0; i < n; i++) {
        const s = n === 2 ? ri(rng, 520, 570) : ri(rng, 440, 490)
        add(ctx, child(xs[i], gy + 20, s, d, { pose: poses[(i + v) % 3], flip: i % 2 ? -1 : 1 }), [xs[i] - s * 0.55, gy - s * 1.55, s * 1.1, s * 1.6])
      }
      add(ctx, confetti(rng, 200, 440, 1650, 480, d === 1 ? 9 : d === 2 ? 14 : 20), null)
      if (d >= 2) add(ctx, balloon(v % 2 ? 210 : W - 210, 760, 160, 210), null)
      if (d === 3) add(ctx, grassTuft(260, gy + 150, 80) + grassTuft(1790, gy + 170, 80), null)
      return { ...ctx, alt: `${n === 2 ? 'Two' : 'Three'} children dancing in falling confetti under bunting` }
    },
  },
  {
    id: 'ball-drop',
    build(rng, d, v) {
      const ctx = nightBase(rng, d, v)
      const gy = ri(rng, 1230, 1280)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      const px = 1024 - flip * 330
      // skyline behind
      add(ctx, building(px + flip * 700, gy, 420, ri(rng, 520, 660), Math.min(d, 2), rng), [px + flip * 700 - 210, gy - 680, 420, 680])
      if (d >= 2) add(ctx, building(px + flip * 1100, gy, 340, 440, 1, rng), null)
      // tower frame with crossbeams
      add(ctx, R(px - 40, gy - 1150, 80, 1150), [px - 230, gy - 1270, 460, 1270])
      if (d >= 2) for (let i = 0; i < 3; i++) add(ctx, LN(px - 40, gy - 220 - i * 320, px + 40, gy - 100 - i * 320) + LN(px + 40, gy - 220 - i * 320, px - 40, gy - 100 - i * 320), null)
      add(ctx, R(px - 150, gy - 1210, 300, 60, 14), null)
      // the big faceted ball sliding down
      const ballY = gy - 1210 + 260 + (v % 3) * 150
      add(ctx, C(px, ballY, 210), [px - 220, ballY - 220, 440, 440])
      if (d >= 2) {
        add(ctx, C(px, ballY, 150) + C(px, ballY, 80), null)
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI * 2 * i) / 6
          add(ctx, DOT(px + Math.cos(a) * 180, ballY + Math.sin(a) * 180, 10), null)
        }
      }
      if (d === 3) add(ctx, starEl(px, ballY, 60), null)
      // kids watching, big in the foreground
      const kx = px + flip * 620
      add(ctx, child(kx, gy + 26, 500, d, { pose: 'cheer', flip: -flip }), [kx - 280, gy - 760, 560, 790])
      if (d >= 2) add(ctx, child(kx + flip * 430, gy + 30, 400, d, { pose: 'raise', flip: -flip }), null)
      add(ctx, burst(px + flip * 60 > 1024 ? 300 : 1760, 300, ri(rng, 220, 270), d), null)
      if (d === 3) add(ctx, confetti(rng, 350, 520, 1350, 300, 10), null)
      return { ...ctx, alt: 'Children cheer as the giant sparkling ball slides down the countdown tower' }
    },
  },
  {
    id: 'firework-river',
    build(rng, d, v) {
      const ctx = nightBase(rng, d, v)
      const wy = ri(rng, 1000, 1060) // waterline
      const n = d === 1 ? 3 : d === 2 ? 4 : 5
      const xs = [240, 660, 1070, 1460, 1840].slice(0, n)
      for (const bx of xs) add(ctx, building(bx, wy, ri(rng, 300, 400), ri(rng, 460, 680), Math.min(d, 2), rng), [bx - 200, wy - 700, 400, 700])
      add(ctx, wavyWater(ctx, rng, wy))
      // barge with launcher tubes and a child crew member
      const flip = v % 2 ? -1 : 1
      const bx = 1024 + flip * 180
      // hull with portholes, railing, cabin, flag
      add(ctx, P(`M ${r0(bx - 560)} ${r0(wy + 130)} L ${r0(bx + 560)} ${r0(wy + 130)} L ${r0(bx + 430)} ${r0(wy + 330)} L ${r0(bx - 430)} ${r0(wy + 330)} Z`), [bx - 570, wy + 100, 1140, 240])
      if (d >= 2) for (let i = 0; i < 4; i++) add(ctx, C(bx - 330 + i * 220, wy + 225, 34), null)
      add(ctx, LN(bx - 540, wy + 90, bx + 540, wy + 90) + LN(bx - 540, wy + 90, bx - 540, wy + 130) + LN(bx + 540, wy + 90, bx + 540, wy + 130), null)
      add(ctx, R(bx - 290, wy - 90, 280, 220, 12), null)
      add(ctx, R(bx - 240, wy - 40, 80, 80, 8) + (d >= 2 ? LN(bx - 200, wy - 40, bx - 200, wy + 40) : ''), null)
      add(ctx, LN(bx + 180, wy + 130, bx + 180, wy - 160) + TRI(bx + 180, wy - 160, bx + 180, wy - 100, bx + 300, wy - 130), null)
      add(ctx, child(bx + flip * 400, wy + 130, 320, d, { pose: 'raise', flip: -flip }), null)
      const bn = d === 1 ? 2 : d === 2 ? 3 : 4
      const spots = [[480, 320], [1530, 270], [1024, 150], [230, 560]]
      for (let i = 0; i < bn; i++) add(ctx, burst(spots[i][0], spots[i][1], ri(rng, 230, 300), d), null)
      if (d >= 2) for (let i = 0; i < 4; i++) add(ctx, OPEN(`M ${r0(340 + i * 380)} ${r0(wy + 200 + (i % 2) * 80)} q 50 22 100 0`), null)
      if (d === 3) add(ctx, C(260, wy + 360, 20) + C(1780, wy + 330, 18) + C(1620, wy + 420, 16), null)
      return { ...ctx, alt: `Fireworks over the river from a firework barge below ${n} city buildings` }
    },
  },
  {
    id: 'balloon-drop',
    build(rng, d, v) {
      const ctx = makeCtx()
      add(ctx, R(70, 70, W - 140, H - 140, 26), [70, 70, W - 140, H - 140])
      add(ctx, CURVE([[120, 250], [600, 295], [1024, 260], [1450, 300], [1930, 250]]), null)
      if (d >= 2) for (let i = 0; i < 6; i++) add(ctx, LN(260 + i * 300, 140, 290 + i * 300, 245), null)
      const nB = d === 1 ? 6 : d === 2 ? 9 : 12
      const slots = [
        [330, 500], [660, 420], [980, 540], [1300, 430], [1620, 520], [1850, 410],
        [480, 740], [810, 700], [1150, 760], [1480, 710], [230, 680], [1750, 760],
      ]
      for (let i = 0; i < nB; i++) add(ctx, balloon(slots[i][0] + ri(rng, -30, 30), slots[i][1], ri(rng, 130, 175), 0), i < 6 ? [slots[i][0] - 110, slots[i][1] - 140, 220, 280] : null)
      const flip = v % 2 ? -1 : 1
      const n = d === 1 ? 2 : 3
      const xs = n === 2 ? [660, 1390] : [460, 1024, 1590]
      for (let i = 0; i < n; i++) {
        const s = n === 2 ? ri(rng, 500, 550) : ri(rng, 430, 470)
        add(ctx, child(xs[i], H - 110, s, d, { pose: 'cheer', flip: i % 2 ? -flip : flip }), [xs[i] - s * 0.55, H - 110 - s * 1.55, s * 1.1, s * 1.6])
      }
      if (d === 3) add(ctx, confetti(rng, 250, 900, 1550, 200, 10), null)
      return { ...ctx, alt: `${nB} balloons raining down on ${n === 2 ? 'two' : 'three'} cheering children` }
    },
  },
  {
    id: 'juice-toast',
    build(rng, d, v) {
      const ctx = makeCtx()
      add(ctx, R(70, 70, W - 140, H - 140, 26), [70, 70, W - 140, H - 140])
      add(ctx, bunting(160, 215, W - 160, 215, d === 1 ? 5 : 7, d), [130, 180, W - 260, 310])
      const gy = H - 100
      const flip = v % 2 ? -1 : 1
      const s1 = 560
      add(ctx, child(620, gy, s1, d, { pose: 'raise', flip: 1 }), [620 - 310, gy - 870, 620, 880])
      add(ctx, child(1430, gy, s1, d, { pose: 'raise', flip: -1 }), [1430 - 310, gy - 870, 620, 880])
      // raised cups meeting in the middle, in the raised hands
      add(ctx, cup(620 + s1 * 0.4, gy - s1 * 1.06, 190, d) + cup(1430 - s1 * 0.4, gy - s1 * 1.06, 190, d), [800, gy - 1300, 440, 320])
      add(ctx, starEl(1024, gy - 1330, 56) + (d >= 2 ? starEl(930, gy - 1420, 34) + starEl(1120, gy - 1410, 32) : ''), null)
      if (d >= 2) add(ctx, dogFig(flip === 1 ? 1800 : 260, gy, 330, d, -flip), null)
      if (d === 3) add(ctx, confetti(rng, 300, 820, 1400, 220, 8), null)
      return { ...ctx, alt: 'Two children toast with sparkling juice cups held high under party bunting' }
    },
  },
  {
    id: 'party-pets',
    build(rng, d, v) {
      const ctx = nightBase(rng, d, v, { mode: v % 2 ? 'moon' : 'none' })
      const gy = ri(rng, 1230, 1280)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      const ds = ri(rng, 620, 680)
      const dx = flip === 1 ? 660 : W - 660
      add(ctx, dogFig(dx, gy + 10, ds, d, flip), [dx - ds * 0.75, gy - ds * 1.35, ds * 1.5, ds * 1.4])
      const cs = ri(rng, 500, 550)
      const cx2 = flip === 1 ? 1440 : W - 1440
      add(ctx, catFig(cx2, gy + 10, cs, d, -flip), [cx2 - cs * 0.7, gy - cs * 1.15, cs * 1.4, cs * 1.2])
      add(ctx, noisemaker(1024 - flip * 40, gy - 780, 240, flip === 1 ? -25 : 205), [900, gy - 1050, 420, 330])
      const bn = d === 1 ? 1 : 2
      for (let i = 0; i < bn; i++) add(ctx, burst(i === 0 ? (flip === 1 ? 280 : 1770) : 1770, 330 + i * 90, ri(rng, 210, 260), d), null)
      add(ctx, confetti(rng, 350, 460, 1350, 320, d === 1 ? 6 : d === 2 ? 10 : 15), null)
      if (d === 3) add(ctx, grassTuft(240, gy + 150, 80) + rockEl(rng, 1820, gy + 170, 80), null)
      return { ...ctx, alt: 'A big dog and a cat in party hats celebrate with a noisemaker and confetti' }
    },
  },
  {
    id: 'countdown-window',
    build(rng, d, v) {
      const ctx = makeCtx()
      add(ctx, R(80, 80, W - 160, H - 160, 26), [80, 80, W - 160, H - 160])
      const wx = 430, wy = 200, ww = 1180, wh = 820
      add(ctx, R(wx - 34, wy - 34, ww + 68, wh + 68, 14) + R(wx, wy, ww, wh), [wx - 34, wy - 34, ww + 68, wh + 68])
      add(ctx, LN(wx + ww / 2, wy, wx + ww / 2, wy + wh) + LN(wx, wy + wh / 2, wx + ww, wy + wh / 2), null)
      add(ctx, moonEl(wx + ww * 0.82, wy + wh * 0.18, 64), null)
      add(ctx, burst(wx + ww * 0.24, wy + wh * 0.28, d === 1 ? 190 : 230, Math.min(d, 2)), null)
      if (d >= 2) add(ctx, burst(wx + ww * 0.64, wy + wh * 0.66, 170, 1), null)
      if (d === 3) add(ctx, starEl(wx + ww * 0.4, wy + wh * 0.75, 30) + starEl(wx + ww * 0.9, wy + wh * 0.5, 26), null)
      // curtains
      add(ctx, BLOB([[wx - 70, wy - 44], [wx + 45, wy + wh * 0.3], [wx - 18, wy + wh * 0.7], [wx + 28, wy + wh + 34], [wx - 95, wy + wh + 24], [wx - 105, wy + 110]]), null)
      add(ctx, BLOB([[wx + ww + 70, wy - 44], [wx + ww - 45, wy + wh * 0.3], [wx + ww + 18, wy + wh * 0.7], [wx + ww - 28, wy + wh + 34], [wx + ww + 95, wy + wh + 24], [wx + ww + 105, wy + 110]]), null)
      // kid on a stool watching
      const flip = v % 2 ? -1 : 1
      const kx = flip === 1 ? 1760 : 290
      add(ctx, R(kx - 170, H - 300, 340, 64, 10) + R(kx - 135, H - 236, 46, 150) + R(kx + 89, H - 236, 46, 150), null)
      add(ctx, child(kx, H - 300, 440, d, { pose: 'cheer', flip: -flip }), [kx - 240, H - 940, 480, 650])
      // wall clock near midnight
      const cx2 = flip === 1 ? 240 : 1810
      add(ctx, C(cx2, 330, 130) + C(cx2, 330, 104), [cx2 - 140, 190, 280, 280])
      for (let i = 0; i < (d === 1 ? 4 : 12); i++) {
        const a = (Math.PI * 2 * i) / (d === 1 ? 4 : 12)
        add(ctx, DOT(cx2 + Math.cos(a) * 82, 330 + Math.sin(a) * 82, 8), null)
      }
      add(ctx, POLY([[cx2 - 8, 330], [cx2 + 8, 330], [cx2, 248]]) + POLY([[cx2 - 9, 330], [cx2 + 9, 330], [cx2 + 5, 280]]), null)
      if (d === 3) add(ctx, catFig(flip === 1 ? 900 : 1150, H - 110, 300, d, flip), null)
      return { ...ctx, alt: 'A child on a stool watches midnight fireworks from a big window as the clock nears twelve' }
    },
  },
  {
    id: 'parade-float',
    build(rng, d, v) {
      const ctx = nightBase(rng, d, v, { mode: v % 3 === 2 ? 'moon' : 'none' })
      const gy = ri(rng, 1240, 1290)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      const fx = 1024 + flip * 40
      add(ctx, R(fx - 620, gy - 280, 1240, 190, 18), [fx - 640, gy - 1120, 1280, 1160])
      add(ctx, halfDiscRow(fx - 600, gy - 90, 1200, 9, 1), null)
      add(ctx, C(fx - 430, gy - 50, 115) + C(fx - 430, gy - 50, 52) + C(fx + 430, gy - 50, 115) + C(fx + 430, gy - 50, 52), null)
      if (d >= 2) {
        add(ctx, LN(fx - 512, gy - 132, fx - 348, gy + 32) + LN(fx - 348, gy - 132, fx - 512, gy + 32), null)
        add(ctx, LN(fx + 348, gy - 132, fx + 512, gy + 32) + LN(fx + 512, gy - 132, fx + 348, gy + 32), null)
      }
      add(ctx, starEl(fx, gy - 700, 380), null)
      if (d >= 2) add(ctx, starEl(fx, gy - 700, 195), null)
      add(ctx, R(fx - 36, gy - 400, 72, 130), null)
      add(ctx, child(fx - 470, gy - 280, 360, d, { pose: 'wave', flip: 1 }), null)
      if (d >= 2) add(ctx, child(fx + 470, gy - 280, 360, d, { pose: 'cheer', flip: -1 }), null)
      add(ctx, child(flip === 1 ? 170 : W - 170, gy + 30, 340, d, { pose: 'cheer', flip }), [40, gy - 500, 280, 540])
      if (d === 3) add(ctx, confetti(rng, 300, 420, 1450, 280, 12), null)
      if (d >= 2) add(ctx, bunting(fx - 600, gy - 270, fx + 600, gy - 270, 7, d), null)
      return { ...ctx, alt: 'A parade float carrying a giant star rolls by with waving children aboard' }
    },
  },
  {
    id: 'marching-band',
    build(rng, d, v) {
      const ctx = nightBase(rng, d, v, { mode: 'none' })
      const gy = ri(rng, 1230, 1280)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      add(ctx, bunting(100, 300, W - 100, 300, d === 1 ? 6 : 8, d), [80, 270, W - 200, 320])
      const flip = v % 2 ? -1 : 1
      const n = d === 1 ? 2 : 3
      const xs = n === 2 ? [680, 1370] : [470, 1024, 1580]
      for (let i = 0; i < n; i++) {
        const s = n === 2 ? ri(rng, 490, 540) : ri(rng, 430, 470)
        const kx = xs[i]
        add(ctx, child(kx, gy + 20, s, d, { pose: 'hold', flip }), [kx - s * 0.6, gy - s * 1.55, s * 1.2, s * 1.6])
        if (i % 2 === 0) {
          add(ctx, R(kx - s * 0.34, gy - s * 0.66, s * 0.68, s * 0.4, 12) + LN(kx - s * 0.34, gy - s * 0.46, kx + s * 0.34, gy - s * 0.46), null)
          if (d >= 2) add(ctx, LN(kx - s * 0.22, gy - s * 0.66, kx - s * 0.07, gy - s * 0.26) + LN(kx + s * 0.07, gy - s * 0.66, kx + s * 0.22, gy - s * 0.26), null)
          if (d === 3) add(ctx, triRow(kx - s * 0.34, gy - s * 0.26, s * 0.68, s * 0.08, 5, -1), null)
        } else {
          add(ctx, POLY([[kx + s * 0.45 * flip, gy - s * 0.6], [kx + s * 0.98 * flip, gy - s * 0.78], [kx + s * 0.98 * flip, gy - s * 0.42]]) + E(kx + s * 0.98 * flip, gy - s * 0.6, s * 0.08, s * 0.2), null)
        }
      }
      if (d >= 2) add(ctx, E(400, 560, 34, 26) + R(428, 440, 13, 124) + E(1660, 520, 34, 26) + R(1688, 400, 13, 124), null)
      if (d === 3) add(ctx, confetti(rng, 300, 420, 1450, 200, 8), null)
      return { ...ctx, alt: `${n === 2 ? 'Two' : 'Three'} children march with drum and horn under bunting` }
    },
  },
  {
    id: 'skyline-bursts',
    build(rng, d, v) {
      const ctx = nightBase(rng, d, v)
      const gy = ri(rng, 1180, 1230)
      ground(ctx, rng, gy)
      const n = d === 1 ? 3 : d === 2 ? 4 : 5
      const xs = [250, 660, 1070, 1480, 1850].slice(0, n)
      for (const bx of xs) add(ctx, building(bx, gy + 4, ri(rng, 320, 420), ri(rng, 520, 820), d, rng), [bx - 210, gy - 840, 420, 844])
      const bn = d === 1 ? 2 : d === 2 ? 3 : 4
      const spots = [[480, 290], [1380, 230], [900, 140], [1780, 380]]
      for (let i = 0; i < bn; i++) add(ctx, burst(spots[i][0] + ri(rng, -40, 40), spots[i][1], ri(rng, 230, 300), d), null)
      // foreground rooftop with kids watching
      add(ctx, R(0, H - 260, W, 260) + LN(0, H - 260, W, H - 260), [0, H - 270, W, 270])
      if (d >= 2) add(ctx, halfDiscRow(80, H - 260, 560, 5, -1) + halfDiscRow(1420, H - 260, 560, 5, -1), null)
      const flip = v % 2 ? -1 : 1
      add(ctx, child(flip === 1 ? 480 : W - 480, H - 260, 380, d, { pose: 'cheer', flip }), null)
      if (d >= 2) add(ctx, child(flip === 1 ? 850 : W - 850, H - 260, 330, d, { pose: 'wave', flip: -flip }), null)
      if (d === 3) add(ctx, catFig(flip === 1 ? 1560 : 520, H - 260, 260, d, -flip, false), null)
      return { ...ctx, alt: `Children watch ${bn} fireworks burst over ${n} city buildings from a rooftop` }
    },
  },
]

// wavy waterline that also registers the water strip
function wavyWater(ctx, rng, wy) {
  const pts = [[0, wy]]
  for (let i = 1; i <= 6; i++) pts.push([(W * i) / 6, wy + rf(rng, -12, 12)])
  ctx.boxes.push([0, wy, W, H - wy])
  return CURVE(pts)
}

export default {
  id: 'new-year',
  contentVersion: '2026.12.3',
  geoMotifs: ['star', 'balloon', 'firework', 'hat', 'clock', 'moon'],
  scenes: SCENES,
}
