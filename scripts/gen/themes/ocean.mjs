// Under the Sea — scene module. Underwater pictures with full water columns:
// surface light, bubble trails, kelp, coral beds; curve-based sea creatures.

import {
  W, H, makeCtx, add, sky, ri, rf, pick, chance,
  C, E, R, P, POLY, LN, OPEN, TRI, DOT, BLOB, CURVE, pmap, blobD, curveD, el,
  halfDiscRow, triRow, starEl, moonEl, sunEl, cloudEl, spiralD, rockEl, wavyLine,
} from '../lib.mjs'

const M = Math.round

// ---------------- underwater scaffolding ----------------

/** underwater page: thin sky strip, wavy surface, bubble trails, sandy bed */
function seaBase(ctx, rng, d, v, { surfaceY = 240, bedY = 1230 } = {}) {
  const sunny = v % 3 !== 2
  if (sunny) add(ctx, sunEl(pick(rng, [230, 1820]), 120, 72), null)
  else add(ctx, cloudEl(pick(rng, [300, 1700]), 110, 110) + cloudEl(1024, 90, 90), null)
  add(ctx, wavyLine(rng, surfaceY, 18, 7), null)
  ctx.boxes.push([0, 0, W, surfaceY + 40])
  // bubble trails rising
  const trails = d === 1 ? 2 : d === 2 ? 3 : 4
  for (let t = 0; t < trails; t++) {
    const bx = ri(rng, 150, W - 150)
    const n = ri(rng, 3, 4)
    for (let i = 0; i < n; i++) add(ctx, C(bx + (i % 2 ? 26 : -20), surfaceY + 160 + i * ri(rng, 90, 120), 14 + i * 7), null)
  }
  // seabed
  add(ctx, wavyLine(rng, bedY, 16, 6), null)
  ctx.boxes.push([0, bedY, W, H - bedY])
  const nS = d === 1 ? 2 : d === 2 ? 3 : 5
  for (let i = 0; i < nS; i++) add(ctx, OPEN(`M ${M(ri(rng, 100, W - 200))} ${M(ri(rng, bedY + 90, H - 60))} q 40 -18 80 0`), null)
  return { sunny }
}

/** wavy closed kelp ribbon rising from the bed, with side leaves */
function kelp(x, bedY, h, sway = 40) {
  const pts = []
  const n = 5
  for (let i = 0; i <= n; i++) pts.push([x + Math.sin(i * 1.9) * sway - 36, bedY - (h * i) / n])
  for (let i = n; i >= 0; i--) pts.push([x + Math.sin(i * 1.9) * sway + 36, bedY - (h * i) / n])
  let e = BLOB(pts)
  for (let i = 1; i < n; i += 2) {
    const ly = bedY - (h * i) / n
    const lx = x + Math.sin(i * 1.9) * sway
    e += E(lx - 62, ly, 34, 16) + E(lx + 62, ly - h / n / 2, 34, 16)
  }
  return e
}

/** seagrass tuft: closed slim blades */
function seagrass(x, bedY, h, blades = 3) {
  let e = ''
  for (let i = 0; i < blades; i++) {
    const t = (i / Math.max(1, blades - 1) - 0.5) * 2
    const tip = [x + t * h * 0.42, bedY - h * (0.8 + 0.2 * (1 - Math.abs(t)))]
    e += P(`M ${M(x + t * 26 - 14)} ${M(bedY)} Q ${M(tip[0] - 20)} ${M(bedY - h * 0.55)} ${M(tip[0])} ${M(tip[1])} Q ${M(tip[0] + 10)} ${M(bedY - h * 0.5)} ${M(x + t * 26 + 14)} ${M(bedY)} Z`)
  }
  return e
}

function fanCoral(x, bedY, s, d) {
  let e = P(`M ${M(x - s)} ${M(bedY)} A ${M(s)} ${M(s)} 0 0 1 ${M(x + s)} ${M(bedY)} Z`)
  const n = d === 1 ? 3 : 5
  for (let i = 1; i <= n; i++) {
    const a = Math.PI - (Math.PI * i) / (n + 1)
    e += LN(x, bedY, x + Math.cos(a) * s * 0.92, bedY - Math.sin(a) * s * 0.92)
  }
  return e
}

function brainCoral(x, bedY, s, d) {
  let e = P(`M ${M(x - s)} ${M(bedY)} Q ${M(x)} ${M(bedY - 1.5 * s)} ${M(x + s)} ${M(bedY)} Z`)
  if (d >= 2) e += CURVE([[x - s * 0.7, bedY - s * 0.2], [x - s * 0.2, bedY - s * 0.5], [x - s * 0.5, bedY - s * 0.75]]) + CURVE([[x + s * 0.65, bedY - s * 0.25], [x + s * 0.15, bedY - s * 0.5], [x + s * 0.45, bedY - s * 0.8]])
  return e
}

function anemone(x, bedY, s, d) {
  let e = ''
  const n = d === 1 ? 5 : d === 2 ? 7 : 9
  for (let i = 0; i < n; i++) {
    const a = Math.PI - (Math.PI * (i + 0.5)) / n
    const len = s * (0.9 + 0.25 * Math.sin(i * 2.1))
    const tx = x + Math.cos(a) * len
    const ty = bedY - s * 0.3 - Math.sin(a) * len
    e += P(`M ${M(x - 10 + (i - n / 2) * 6)} ${M(bedY - s * 0.26)} Q ${M((x + tx) / 2 - 20)} ${M((bedY + ty) / 2 - s * 0.3)} ${M(tx)} ${M(ty)} Q ${M((x + tx) / 2 + 16)} ${M((bedY + ty) / 2 - s * 0.1)} ${M(x + 10 + (i - n / 2) * 6)} ${M(bedY - s * 0.26)} Z`)
  }
  e += P(`M ${M(x - s * 0.55)} ${M(bedY)} Q ${M(x)} ${M(bedY - s * 0.6)} ${M(x + s * 0.55)} ${M(bedY)} Z`)
  return e
}

function starfishEl(x, y, s, d, rot = 0) {
  const pts = []
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 === 0 ? s : s * 0.52
    const a = -Math.PI / 2 + (Math.PI * i) / 5 + rot
    pts.push([x + rr * Math.cos(a), y + rr * Math.sin(a)])
  }
  let e = POLY(pts)
  if (d >= 2) for (let i = 0; i < 5; i++) e += DOT(x + Math.cos(-Math.PI / 2 + (i * Math.PI * 2) / 5 + rot) * s * 0.45, y + Math.sin(-Math.PI / 2 + (i * Math.PI * 2) / 5 + rot) * s * 0.45, s * 0.07)
  e += DOT(x - s * 0.12, y - s * 0.08, s * 0.06) + DOT(x + s * 0.12, y - s * 0.08, s * 0.06)
  e += OPEN(`M ${M(x - s * 0.1)} ${M(y + s * 0.12)} q ${M(s * 0.1)} ${M(s * 0.08)} ${M(s * 0.2)} 0`)
  return e
}

function shellFan(x, bedY, s, d) {
  let e = P(`M ${M(x - s)} ${M(bedY)} A ${M(s)} ${M(s)} 0 0 1 ${M(x + s)} ${M(bedY)} Z`)
  if (d >= 2) for (let i = 1; i <= 3; i++) {
    const a = Math.PI - (Math.PI * i) / 4
    e += LN(x, bedY, x + Math.cos(a) * s * 0.9, bedY - Math.sin(a) * s * 0.9)
  }
  e += E(x, bedY, s * 0.22, s * 0.12)
  return e
}

// ---------------- creatures ----------------

/** generic reef fish facing right */
function fish(x, y, s, d, flip = 1, { stripes = 0, tall = false } = {}) {
  const u = (pts) => pmap(pts, x, y, s, flip)
  let e = ''
  // tail (buried base)
  e += POLY([[x - 0.52 * s * flip, y], [x - 0.9 * s * flip, y - 0.34 * s], [x - 0.78 * s * flip, y], [x - 0.9 * s * flip, y + 0.34 * s]])
  // body
  e += tall
    ? BLOB(u([[-0.55, 0], [-0.2, -0.52], [0.3, -0.42], [0.62, 0], [0.3, 0.42], [-0.2, 0.52]]))
    : BLOB(u([[-0.55, 0], [-0.25, -0.34], [0.25, -0.32], [0.62, -0.06], [0.62, 0.06], [0.25, 0.32], [-0.25, 0.34]]))
  // dorsal + pectoral fins
  e += POLY([[x - 0.1 * s * flip, y - (tall ? 0.48 : 0.3) * s], [x + 0.22 * s * flip, y - (tall ? 0.62 : 0.52) * s], [x + 0.3 * s * flip, y - (tall ? 0.38 : 0.26) * s]])
  e += E(x - 0.02 * s * flip, y + 0.1 * s, 0.14 * s, 0.09 * s, { transform: `rotate(${flip * 24} ${M(x - 0.02 * s * flip)} ${M(y + 0.1 * s)})` })
  // stripes as closed bands
  for (let i = 0; i < stripes; i++) {
    const bx = x + (-0.18 + i * 0.3) * s * flip
    e += P(`M ${M(bx - 0.08 * s)} ${M(y - (tall ? 0.46 : 0.3) * s)} Q ${M(bx)} ${M(y)} ${M(bx - 0.08 * s)} ${M(y + (tall ? 0.46 : 0.3) * s)} L ${M(bx + 0.08 * s)} ${M(y + (tall ? 0.4 : 0.26) * s)} Q ${M(bx + 0.16 * s)} ${M(y)} ${M(bx + 0.08 * s)} ${M(y - (tall ? 0.4 : 0.26) * s)} Z`)
  }
  // scales
  if (d === 3 && stripes === 0) e += halfDiscRow(x - 0.3 * s, y - 0.08 * s, 0.6 * s, 3, 1) + halfDiscRow(x - 0.24 * s, y + 0.1 * s, 0.48 * s, 2, 1)
  // face
  e += C(x + 0.38 * s * flip, y - 0.08 * s, 0.07 * s) + DOT(x + 0.38 * s * flip, y - 0.08 * s, 0.032 * s)
  e += OPEN(`M ${M(x + 0.52 * s * flip)} ${M(y + 0.1 * s)} q ${M(0.08 * s * flip)} ${M(0.05 * s)} ${M(0.14 * s * flip)} 0`)
  if (d >= 2) e += OPEN(`M ${M(x + 0.22 * s * flip)} ${M(y - 0.18 * s)} q ${M(0.06 * s * flip)} ${M(0.18 * s)} 0 ${M(0.36 * s)}`)
  return e
}

function whale(x, y, s, d, flip = 1) {
  const u = (pts) => pmap(pts, x, y, s, flip)
  let e = ''
  // flukes
  e += BLOB(u([[-0.88, -0.02], [-1.32, -0.48], [-1.08, -0.04], [-1.34, 0.34], [-0.86, 0.14]]))
  // body
  e += BLOB(u([[-1.0, -0.05], [-0.6, -0.42], [0.1, -0.52], [0.7, -0.35], [0.95, 0.05], [0.6, 0.35], [-0.1, 0.42], [-0.7, 0.3]]))
  // belly grooves
  const gN = d === 1 ? 2 : d === 2 ? 3 : 4
  for (let i = 0; i < gN; i++) e += CURVE([[x + (0.0 - i * 0.22) * s * flip, y + (0.4 - i * 0.03) * s], [x + (0.5 - i * 0.2) * s * flip, y + (0.32 - i * 0.03) * s]])
  // flipper
  e += BLOB(u([[0.18, 0.18], [0.5, 0.42], [0.42, 0.5], [0.12, 0.32]]))
  // eye + smile + spout hole
  e += C(x + 0.62 * s * flip, y - 0.12 * s, 0.05 * s) + DOT(x + 0.62 * s * flip, y - 0.12 * s, 0.024 * s)
  e += OPEN(`M ${M(x + 0.55 * s * flip)} ${M(y + 0.12 * s)} q ${M(0.16 * s * flip)} ${M(0.1 * s)} ${M(0.32 * s * flip)} ${M(0.02 * s)}`)
  if (d >= 2) e += E(x + 0.15 * s * flip, y - 0.5 * s, 0.05 * s, 0.025 * s)
  return e
}

/** water spout above a whale: a fan of slim jets with droplets */
function spout(x, y, s) {
  let e = ''
  for (const [dx2, rot] of [[-0.3, -28], [0, 0], [0.3, 28]]) {
    const jx = x + dx2 * s
    e += E(jx, y - 0.45 * s, 0.07 * s, 0.42 * s, { transform: `rotate(${rot} ${M(x)} ${M(y)})` })
  }
  e += C(x - 0.52 * s, y - 0.8 * s, 0.05 * s) + C(x + 0.52 * s, y - 0.8 * s, 0.05 * s) + C(x, y - 1.02 * s, 0.06 * s)
  return e
}

function turtle(x, y, s, d, flip = 1) {
  const u = (pts) => pmap(pts, x, y, s, flip)
  let e = ''
  // flippers first (shell buries bases)
  e += BLOB(u([[0.1, -0.3], [0.55, -0.62], [0.72, -0.5], [0.3, -0.18]])) // front upper
  e += BLOB(u([[-0.25, 0.26], [-0.6, 0.6], [-0.42, 0.68], [-0.05, 0.4]])) // back lower
  // shell
  e += BLOB(u([[-0.62, 0.05], [-0.4, -0.38], [0.1, -0.5], [0.52, -0.3], [0.6, 0.08], [0.2, 0.3], [-0.3, 0.3]]))
  // rim
  e += CURVE([[x - 0.56 * s * flip, y + 0.14 * s], [x, y + 0.26 * s], [x + 0.55 * s * flip, y + 0.12 * s]])
  // plates
  if (d >= 2) {
    e += POLY(u([[-0.18, -0.12], [0.02, -0.3], [0.22, -0.12], [0.08, 0.08], [-0.1, 0.08]]))
    e += CURVE([[x - 0.4 * s * flip, y - 0.1 * s], [x - 0.18 * s * flip, y - 0.12 * s]]) + CURVE([[x + 0.22 * s * flip, y - 0.12 * s], [x + 0.42 * s * flip, y - 0.06 * s]])
    if (d === 3) e += CURVE([[x - 0.3 * s * flip, y + 0.22 * s], [x - 0.1 * s * flip, y + 0.08 * s]]) + CURVE([[x + 0.08 * s * flip, y + 0.08 * s], [x + 0.26 * s * flip, y + 0.2 * s]])
  }
  // head + front lower flipper
  e += BLOB(u([[0.55, -0.05], [0.85, -0.18], [0.98, -0.05], [0.88, 0.12], [0.6, 0.12]]))
  e += C(x + 0.84 * s * flip, y - 0.04 * s, 0.045 * s) + DOT(x + 0.84 * s * flip, y - 0.04 * s, 0.022 * s)
  e += OPEN(`M ${M(x + 0.88 * s * flip)} ${M(y + 0.05 * s)} q ${M(0.05 * s * flip)} ${M(0.03 * s)} ${M(0.09 * s * flip)} 0`)
  e += BLOB(u([[0.3, 0.2], [0.6, 0.5], [0.45, 0.58], [0.15, 0.32]]))
  return e
}

function octopus(x, y, s, d) {
  let e = ''
  // arms first
  const arms = d === 1 ? 4 : d === 2 ? 5 : 6
  for (let i = 0; i < arms; i++) {
    const t = (i / (arms - 1) - 0.5) * 2
    const ax = x + t * s * 0.72
    const curl = t < 0 ? -1 : 1
    e += BLOB([
      [ax - 0.1 * s, y + 0.1 * s],
      [ax + t * 0.12 * s - 0.08 * s, y + 0.5 * s],
      [ax + t * 0.3 * s + curl * 0.1 * s, y + 0.78 * s],
      [ax + t * 0.3 * s + curl * 0.22 * s, y + 0.68 * s],
      [ax + t * 0.18 * s + 0.08 * s, y + 0.46 * s],
      [ax + 0.1 * s, y + 0.08 * s],
    ])
  }
  // head
  e += BLOB([[x - 0.6 * s, y + 0.1 * s], [x - 0.55 * s, y - 0.45 * s], [x, y - 0.72 * s], [x + 0.55 * s, y - 0.45 * s], [x + 0.6 * s, y + 0.1 * s], [x, y + 0.26 * s]])
  e += C(x - 0.22 * s, y - 0.18 * s, 0.1 * s) + C(x + 0.22 * s, y - 0.18 * s, 0.1 * s)
  e += DOT(x - 0.22 * s, y - 0.18 * s, 0.045 * s) + DOT(x + 0.22 * s, y - 0.18 * s, 0.045 * s)
  e += OPEN(`M ${M(x - 0.12 * s)} ${M(y + 0.04 * s)} q ${M(0.12 * s)} ${M(0.1 * s)} ${M(0.24 * s)} 0`)
  if (d >= 2) e += C(x - 0.4 * s, y - 0.05 * s, 0.05 * s) + C(x + 0.4 * s, y - 0.05 * s, 0.05 * s) // blush
  if (d === 3) for (let i = 0; i < 4; i++) e += DOT(x - 0.5 * s + i * 0.33 * s, y + 0.52 * s, 0.028 * s)
  return e
}

function dolphin(x, y, s, d, flip = 1, arcUp = true) {
  const u = (pts) => pmap(pts, x, y, s, flip)
  let e = ''
  // flukes
  e += BLOB(u([[-0.85, 0.3], [-1.1, 0.12], [-1.0, 0.38], [-1.14, 0.5]]))
  // arcing body
  e += BLOB(u([[-0.9, 0.32], [-0.55, -0.05], [-0.05, -0.32], [0.5, -0.28], [0.85, -0.05], [0.95, 0.1], [0.6, 0.05], [0.1, 0.0], [-0.45, 0.28], [-0.75, 0.42]]))
  // beak + dorsal + flipper
  e += BLOB(u([[0.82, -0.02], [1.08, 0.06], [1.06, 0.14], [0.8, 0.12]]))
  e += POLY(u([[-0.1, -0.3], [0.1, -0.58], [0.22, -0.28]]))
  e += BLOB(u([[0.35, 0.02], [0.52, 0.3], [0.4, 0.34], [0.22, 0.08]]))
  e += C(x + 0.68 * s * flip, y - 0.04 * s, 0.045 * s) + DOT(x + 0.68 * s * flip, y - 0.04 * s, 0.022 * s)
  e += OPEN(`M ${M(x + 0.8 * s * flip)} ${M(y + 0.09 * s)} q ${M(0.06 * s * flip)} ${M(0.03 * s)} ${M(0.12 * s * flip)} ${M(0.01 * s)}`)
  if (d >= 2) e += CURVE([[x - 0.6 * s * flip, y + 0.26 * s], [x, y + 0.08 * s], [x + 0.6 * s * flip, y + 0.06 * s]])
  return e
}

function submarine(x, y, s, d, flip = 1) {
  let e = E(x, y, 1.05 * s, 0.42 * s)
  // tower + periscope
  e += R(x - 0.3 * s * flip - 0.18 * s, y - 0.72 * s, 0.36 * s, 0.34 * s, 8)
  e += LN(x - 0.3 * s * flip, y - 0.72 * s, x - 0.3 * s * flip, y - 0.95 * s) + R(x - 0.3 * s * flip, y - 1.02 * s, 0.18 * s * flip < 0 ? -0.18 * s : 0.18 * s, 0.09 * s, 6)
  // portholes
  const n = d === 1 ? 2 : d === 2 ? 3 : 4
  for (let i = 0; i < n; i++) {
    e += C(x - 0.45 * s + (i * 0.9 * s) / Math.max(1, n - 1), y, 0.11 * s) + C(x - 0.45 * s + (i * 0.9 * s) / Math.max(1, n - 1), y, 0.055 * s)
  }
  // propeller
  e += E(x - 1.12 * s * flip, y - 0.12 * s, 0.07 * s, 0.14 * s) + E(x - 1.12 * s * flip, y + 0.12 * s, 0.07 * s, 0.14 * s) + C(x - 1.08 * s * flip, y, 0.05 * s)
  if (d >= 2) e += LN(x - 0.8 * s, y - 0.28 * s, x + 0.8 * s, y - 0.28 * s)
  return e
}

function angler(x, y, s, d, flip = 1) {
  const u = (pts) => pmap(pts, x, y, s, flip)
  let e = ''
  e += POLY([[x - 0.5 * s * flip, y], [x - 0.85 * s * flip, y - 0.3 * s], [x - 0.75 * s * flip, y], [x - 0.85 * s * flip, y + 0.3 * s]])
  e += BLOB(u([[-0.55, 0], [-0.3, -0.42], [0.25, -0.48], [0.6, -0.1], [0.55, 0.25], [0.1, 0.42], [-0.35, 0.35]]))
  // lure
  e += OPEN(`M ${M(x + 0.1 * s * flip)} ${M(y - 0.46 * s)} Q ${M(x + 0.45 * s * flip)} ${M(y - 0.9 * s)} ${M(x + 0.7 * s * flip)} ${M(y - 0.72 * s)}`)
  e += C(x + 0.74 * s * flip, y - 0.66 * s, 0.09 * s) + C(x + 0.74 * s * flip, y - 0.66 * s, 0.045 * s)
  // big friendly mouth with blunt teeth
  e += OPEN(`M ${M(x + 0.52 * s * flip)} ${M(y - 0.02 * s)} Q ${M(x + 0.2 * s * flip)} ${M(y + 0.26 * s)} ${M(x - 0.15 * s * flip)} ${M(y + 0.18 * s)}`)
  e += TRI(x + 0.36 * s * flip, y + 0.08 * s, x + 0.46 * s * flip, y + 0.03 * s, x + 0.42 * s * flip, y + 0.18 * s)
  if (d >= 2) e += TRI(x + 0.16 * s * flip, y + 0.18 * s, x + 0.26 * s * flip, y + 0.14 * s, x + 0.22 * s * flip, y + 0.28 * s)
  e += C(x + 0.3 * s * flip, y - 0.18 * s, 0.09 * s) + DOT(x + 0.3 * s * flip, y - 0.18 * s, 0.04 * s)
  e += BLOB(u([[-0.1, 0.36], [0.15, 0.6], [0.0, 0.64], [-0.22, 0.44]]))
  if (d === 3) e += DOT(x - 0.25 * s * flip, y - 0.3 * s, 0.03 * s) + DOT(x - 0.05 * s * flip, y - 0.38 * s, 0.03 * s)
  return e
}

function seahorse(x, y, s, d, flip = 1) {
  const u = (pts) => pmap(pts, x, y, s, flip)
  let e = ''
  // curled tail + body in one S silhouette
  e += BLOB(u([
    [0.05, -0.62], [0.28, -0.5], [0.3, -0.25], [0.22, 0.05], [0.08, 0.32],
    [0.02, 0.52], [0.18, 0.62], [0.14, 0.72], [-0.08, 0.68], [-0.13, 0.5],
    [-0.05, 0.28], [0.02, 0.02], [-0.02, -0.3], [-0.12, -0.5],
  ]))
  // snout + coronet
  e += BLOB(u([[0.02, -0.6], [0.35, -0.72], [0.37, -0.64], [0.08, -0.52]]))
  e += TRI(x - 0.04 * s * flip, y - 0.68 * s, x + 0.06 * s * flip, y - 0.66 * s, x - 0.02 * s * flip, y - 0.84 * s)
  e += TRI(x - 0.14 * s * flip, y - 0.62 * s, x - 0.04 * s * flip, y - 0.66 * s, x - 0.14 * s * flip, y - 0.78 * s)
  // belly ridges + back fin
  const n = d === 1 ? 3 : d === 2 ? 4 : 6
  for (let i = 0; i < n; i++) e += LN(x + (0.1 - i * 0.015) * s * flip, y + (-0.28 + i * 0.12) * s, x + (0.26 - i * 0.03) * s * flip, y + (-0.24 + i * 0.12) * s)
  e += BLOB(u([[0.0, -0.2], [-0.2, -0.12], [-0.16, 0.06], [0.02, -0.02]]))
  e += C(x + 0.1 * s * flip, y - 0.52 * s, 0.05 * s) + DOT(x + 0.1 * s * flip, y - 0.52 * s, 0.025 * s)
  return e
}

function shark(x, y, s, d, flip = 1) {
  const u = (pts) => pmap(pts, x, y, s, flip)
  let e = ''
  // tail two-lobe
  e += POLY([[x - 0.85 * s * flip, y], [x - 1.2 * s * flip, y - 0.42 * s], [x - 1.05 * s * flip, y], [x - 1.15 * s * flip, y + 0.3 * s]])
  // body
  e += BLOB(u([[-0.95, 0], [-0.5, -0.3], [0.1, -0.4], [0.7, -0.2], [1.0, 0.05], [0.6, 0.3], [-0.1, 0.36], [-0.6, 0.25]]))
  // dorsal + pectoral
  e += POLY(u([[-0.1, -0.38], [0.1, -0.78], [0.3, -0.32]]))
  e += BLOB(u([[0.15, 0.22], [0.42, 0.55], [0.26, 0.6], [0.0, 0.3]]))
  // gills + friendly smile with 2 teeth
  const gn = d === 1 ? 2 : 3
  for (let i = 0; i < gn; i++) e += OPEN(`M ${M(x + (0.28 + i * 0.1) * s * flip)} ${M(y - 0.14 * s)} q ${M(0.03 * s * flip)} ${M(0.12 * s)} 0 ${M(0.22 * s)}`)
  e += OPEN(`M ${M(x + 0.92 * s * flip)} ${M(y + 0.14 * s)} Q ${M(x + 0.6 * s * flip)} ${M(y + 0.3 * s)} ${M(x + 0.3 * s * flip)} ${M(y + 0.26 * s)}`)
  e += TRI(x + 0.72 * s * flip, y + 0.22 * s, x + 0.82 * s * flip, y + 0.18 * s, x + 0.78 * s * flip, y + 0.3 * s)
  if (d >= 2) e += TRI(x + 0.52 * s * flip, y + 0.27 * s, x + 0.62 * s * flip, y + 0.24 * s, x + 0.58 * s * flip, y + 0.35 * s)
  e += C(x + 0.66 * s * flip, y - 0.1 * s, 0.05 * s) + DOT(x + 0.66 * s * flip, y - 0.1 * s, 0.025 * s)
  if (d === 3) e += CURVE([[x - 0.5 * s * flip, y + 0.22 * s], [x, y + 0.1 * s], [x + 0.4 * s * flip, y + 0.12 * s]])
  return e
}

function crab(x, y, s, d) {
  let e = ''
  // legs
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const lx = x + side * 0.5 * s
      const ly = y + (i - 1) * 0.14 * s
      e += OPEN(`M ${M(lx)} ${M(ly)} L ${M(lx + side * 0.3 * s)} ${M(ly + 0.1 * s)} L ${M(lx + side * 0.42 * s)} ${M(ly + 0.3 * s)}`)
    }
  // claws
  for (const side of [-1, 1]) {
    e += OPEN(`M ${M(x + side * 0.4 * s)} ${M(y - 0.2 * s)} L ${M(x + side * 0.62 * s)} ${M(y - 0.42 * s)}`)
    e += BLOB([[x + side * 0.62 * s, y - 0.62 * s], [x + side * 0.82 * s, y - 0.52 * s], [x + side * 0.66 * s, y - 0.36 * s], [x + side * 0.52 * s, y - 0.48 * s]])
    e += OPEN(`M ${M(x + side * 0.74 * s)} ${M(y - 0.56 * s)} l ${M(side * 0.07 * s)} ${M(0.08 * s)}`)
  }
  // body + eyes on stalks
  e += E(x, y, 0.52 * s, 0.36 * s)
  e += LN(x - 0.16 * s, y - 0.32 * s, x - 0.2 * s, y - 0.5 * s) + LN(x + 0.16 * s, y - 0.32 * s, x + 0.2 * s, y - 0.5 * s)
  e += C(x - 0.2 * s, y - 0.56 * s, 0.07 * s) + C(x + 0.2 * s, y - 0.56 * s, 0.07 * s)
  e += DOT(x - 0.2 * s, y - 0.56 * s, 0.03 * s) + DOT(x + 0.2 * s, y - 0.56 * s, 0.03 * s)
  e += OPEN(`M ${M(x - 0.1 * s)} ${M(y + 0.05 * s)} q ${M(0.1 * s)} ${M(0.08 * s)} ${M(0.2 * s)} 0`)
  if (d >= 2) e += DOT(x - 0.3 * s, y - 0.05 * s, 0.025 * s) + DOT(x + 0.3 * s, y - 0.05 * s, 0.025 * s)
  return e
}

function penguin(x, by, s, d, flip = 1) {
  const u = (pts) => pmap(pts, x, by, s, flip)
  let e = ''
  e += BLOB(u([[-0.3, 0], [-0.36, -0.5], [-0.2, -0.85], [0.2, -0.85], [0.36, -0.5], [0.3, 0]]))
  // belly
  e += BLOB(u([[-0.18, -0.02], [-0.22, -0.45], [0, -0.62], [0.22, -0.45], [0.18, -0.02]]))
  // flippers
  e += BLOB(u([[-0.32, -0.55], [-0.52, -0.25], [-0.42, -0.15], [-0.26, -0.4]]))
  e += BLOB(u([[0.32, -0.55], [0.52, -0.25], [0.42, -0.15], [0.26, -0.4]]))
  // feet + face
  e += E(x - 0.14 * s * flip, by, 0.12 * s, 0.05 * s) + E(x + 0.14 * s * flip, by, 0.12 * s, 0.05 * s)
  e += TRI(x - 0.06 * s * flip, by - 0.68 * s, x + 0.1 * s * flip, by - 0.72 * s, x + 0.02 * s * flip, by - 0.58 * s)
  e += DOT(x - 0.1 * s * flip, by - 0.74 * s, 0.028 * s) + DOT(x + 0.1 * s * flip, by - 0.74 * s, 0.028 * s)
  if (d === 3) e += C(x - 0.16 * s * flip, by - 0.66 * s, 0.03 * s) + C(x + 0.16 * s * flip, by - 0.66 * s, 0.03 * s)
  return e
}

function chest(x, bedY, s, d) {
  let e = R(x - 0.6 * s, bedY - 0.55 * s, 1.2 * s, 0.55 * s, 8)
  // open domed lid
  e += P(`M ${M(x - 0.6 * s)} ${M(bedY - 0.55 * s)} L ${M(x - 0.82 * s)} ${M(bedY - 0.95 * s)} A ${M(0.62 * s)} ${M(0.5 * s)} 0 0 1 ${M(x + 0.4 * s)} ${M(bedY - 1.12 * s)} L ${M(x + 0.6 * s)} ${M(bedY - 0.55 * s)} Z`)
  if (d >= 2) e += LN(x - 0.6 * s, bedY - 0.32 * s, x + 0.6 * s, bedY - 0.32 * s) + LN(x - 0.2 * s, bedY - 0.55 * s, x - 0.2 * s, bedY) + LN(x + 0.2 * s, bedY - 0.55 * s, x + 0.2 * s, bedY)
  e += R(x - 0.09 * s, bedY - 0.6 * s, 0.18 * s, 0.16 * s, 5)
  // coins + pearl spill
  const coins = d === 1 ? 3 : d === 2 ? 5 : 7
  for (let i = 0; i < coins; i++) e += C(x - 0.4 * s + (i * 0.8 * s) / Math.max(1, coins - 1), bedY - 0.62 * s - (i % 2) * 0.1 * s, 0.09 * s)
  if (d >= 2) e += C(x - 0.75 * s, bedY - 0.08 * s, 0.1 * s) + C(x + 0.78 * s, bedY - 0.1 * s, 0.12 * s) + C(x + 0.78 * s, bedY - 0.1 * s, 0.05 * s)
  return e
}

function lighthouse(x, by, s, d) {
  let e = POLY([[x - 0.34 * s, by], [x + 0.34 * s, by], [x + 0.22 * s, by - 1.5 * s], [x - 0.22 * s, by - 1.5 * s]])
  // stripe bands (closed, clipped look via overlay)
  const bands = d === 1 ? 2 : 3
  for (let i = 0; i < bands; i++) {
    const t0 = 0.25 + i * 0.4 / bands
    const yTop = by - 1.5 * s * (t0 + 0.3 / bands)
    const yBot = by - 1.5 * s * t0
    const wTop = 0.34 - 0.12 * (t0 + 0.3 / bands)
    const wBot = 0.34 - 0.12 * t0
    e += POLY([[x - wBot * s, yBot], [x + wBot * s, yBot], [x + wTop * s, yTop], [x - wTop * s, yTop]])
  }
  // gallery + lantern + dome + light rays
  e += R(x - 0.3 * s, by - 1.58 * s, 0.6 * s, 0.1 * s, 5)
  e += R(x - 0.17 * s, by - 1.85 * s, 0.34 * s, 0.27 * s, 5) + C(x, by - 1.72 * s, 0.07 * s)
  e += P(`M ${M(x - 0.2 * s)} ${M(by - 1.85 * s)} a ${M(0.2 * s)} ${M(0.18 * s)} 0 0 1 ${M(0.4 * s)} 0 Z`)
  if (d >= 2) e += LN(x + 0.26 * s, by - 1.78 * s, x + 0.52 * s, by - 1.88 * s) + LN(x - 0.26 * s, by - 1.78 * s, x - 0.52 * s, by - 1.88 * s)
  e += R(x - 0.26 * s, by - 0.5 * s, 0.22 * s, 0.3 * s, 8) // door
  return e
}

function sailboat(x, wy, s, d, flip = 1) {
  let e = P(`M ${M(x - 0.7 * s * flip)} ${M(wy)} L ${M(x + 0.7 * s * flip)} ${M(wy)} L ${M(x + 0.45 * s * flip)} ${M(wy + 0.3 * s)} L ${M(x - 0.5 * s * flip)} ${M(wy + 0.3 * s)} Z`)
  e += LN(x, wy, x, wy - 1.1 * s)
  e += TRI(x - 0.05 * s * flip, wy - 0.08 * s, x - 0.05 * s * flip, wy - 1.05 * s, x - 0.62 * s * flip, wy - 0.08 * s)
  e += TRI(x + 0.06 * s * flip, wy - 0.15 * s, x + 0.06 * s * flip, wy - 0.95 * s, x + 0.5 * s * flip, wy - 0.15 * s)
  e += TRI(x, wy - 1.1 * s, x + 0.22 * s * flip, wy - 1.02 * s, x, wy - 0.94 * s)
  if (d >= 2) e += C(x - 0.3 * s * flip, wy + 0.15 * s, 0.05 * s) + C(x + 0.1 * s * flip, wy + 0.15 * s, 0.05 * s)
  return e
}

// ---------------- scenes ----------------

/** surface scene scaffold: sky + sea band */
function surfaceBase(ctx, rng, d, v, seaY = 980) {
  const night = [false, false, true, false, false, true, false][v % 7]
  sky(ctx, rng, { mode: night ? 'moon' : 'sun', clouds: ri(rng, 2, 3), stars: night ? ri(rng, 3, 5) : 0, maxY: 420 })
  add(ctx, P(`M 0 ${M(seaY)} L ${W} ${M(seaY)} L ${W} ${H} L 0 ${H} Z`), [0, seaY, W, H - seaY])
  const waves = d === 1 ? 2 : d === 2 ? 3 : 5
  for (let i = 0; i < waves; i++)
    add(ctx, CURVE([[ri(rng, 60, 700), seaY + 120 + i * 90], [ri(rng, 800, 1200), seaY + 150 + i * 90], [ri(rng, 1300, 1950), seaY + 120 + i * 90]]), null)
  return { night }
}

function gull(x, y, s) {
  return OPEN(`M ${M(x - s)} ${M(y)} Q ${M(x - s * 0.5)} ${M(y - s * 0.8)} ${M(x)} ${M(y)}`) + OPEN(`M ${M(x)} ${M(y)} Q ${M(x + s * 0.5)} ${M(y - s * 0.8)} ${M(x + s)} ${M(y)}`)
}

const SCENES = [
  {
    id: 'whale-breach',
    build(rng, d, v) {
      const ctx = makeCtx()
      const { night } = surfaceBase(ctx, rng, d, v, 1020)
      const flip = v % 2 ? -1 : 1
      const ws = ri(rng, 560, 620)
      const wx = 1024 + flip * 60
      add(ctx, whale(wx, 700, ws, d, flip), [wx - ws * 1.3, 700 - ws * 0.6, ws * 2.4, ws * 1.1])
      add(ctx, spout(wx + flip * ws * 0.15, 700 - ws * 0.52, ws * 0.5), null)
      // splash ring where it broke the surface
      add(ctx, E(wx, 1050, ws * 0.8, 60), null)
      if (d >= 2) add(ctx, C(wx - ws * 0.9, 1000, 26) + C(wx + ws * 0.95, 990, 30) + C(wx + ws * 1.1, 1060, 20), null)
      add(ctx, fish(flip === 1 ? 350 : W - 350, 1270, 200, d, flip, { stripes: d >= 2 ? 2 : 0 }), [200, 1180, 320, 190])
      if (d >= 2) add(ctx, gull(flip === 1 ? 420 : W - 420, 360, 60) + gull(flip === 1 ? 580 : W - 580, 300, 46), null)
      if (d === 3) add(ctx, sailboat(flip === 1 ? 1750 : 300, 1080, 220, d, -flip), [1550, 820, 400, 340])
      return { ...ctx, alt: `A whale leaps out of the sea with a big splash${night ? ' under the moon' : ''}` }
    },
  },
  {
    id: 'coral-reef',
    build(rng, d, v) {
      const ctx = makeCtx()
      seaBase(ctx, rng, d, v)
      const flip = v % 2 ? -1 : 1
      // coral garden across the bed
      add(ctx, fanCoral(flip === 1 ? 300 : W - 300, 1250, 230, d), [100, 1020, 420, 240])
      add(ctx, brainCoral(flip === 1 ? 760 : W - 760, 1270, 190, d), [580, 1000, 380, 280])
      add(ctx, anemone(flip === 1 ? 1700 : 350, 1260, 240, d), [1480, 980, 440, 290])
      add(ctx, seagrass(flip === 1 ? 1200 : W - 1200, 1270, 300, 4), [1100, 960, 220, 320])
      // the fish crowd
      const fs = ri(rng, 400, 440)
      add(ctx, fish(1024 - flip * 200, 760, fs, d, flip, { stripes: 3 }), [1024 - flip * 200 - fs, 760 - fs * 0.6, fs * 2, fs * 1.2])
      add(ctx, fish(1024 + flip * 460, 540, fs * 0.78, d, -flip, { tall: true }), [1024 + flip * 460 - fs, 540 - fs * 0.5, fs * 1.6, fs * 1.1])
      if (d >= 2) add(ctx, fish(flip === 1 ? 420 : W - 420, 950, fs * 0.6, d, flip), [280, 820, 420, 280])
      if (d === 3) add(ctx, fish(flip === 1 ? 1650 : 400, 780, fs * 0.5, 2, -flip) + starfishEl(flip === 1 ? 550 : W - 550, 1330, 90, d), null)
      return { ...ctx, alt: `A crowd of striped reef fish over coral, anemones, and seagrass` }
    },
  },
  {
    id: 'turtle-glide',
    build(rng, d, v) {
      const ctx = makeCtx()
      seaBase(ctx, rng, d, v)
      const flip = v % 2 ? -1 : 1
      const ts = ri(rng, 560, 620)
      const tx = 1024 - flip * 100
      add(ctx, turtle(tx, 740, ts, d, flip), [tx - ts * 0.75, 740 - ts * 0.6, ts * 1.85, ts * 1.3])
      if (d >= 2) {
        const bs = ts * 0.4
        const bx = tx - flip * ts * 1.15
        add(ctx, turtle(bx, 980, bs, 1, flip), [bx - bs * 0.75, 980 - bs * 0.6, bs * 1.85, bs * 1.3])
      }
      add(ctx, seagrass(flip === 1 ? 350 : W - 350, 1260, 340, 5), [220, 880, 300, 380])
      add(ctx, seagrass(flip === 1 ? 1750 : 300, 1270, 280, 4), [1630, 960, 260, 320])
      add(ctx, fanCoral(flip === 1 ? 1300 : W - 1300, 1260, 200, d), [1100, 1060, 400, 210])
      if (d === 3) add(ctx, fish(flip === 1 ? 500 : W - 500, 520, 220, 2, flip) + starfishEl(900, 1330, 80, d, 0.4), null)
      return { ...ctx, alt: `A sea turtle${d >= 2 ? ' and its little one' : ''} glides over the seagrass meadow` }
    },
  },
  {
    id: 'octopus-garden',
    build(rng, d, v) {
      const ctx = makeCtx()
      seaBase(ctx, rng, d, v)
      const flip = v % 2 ? -1 : 1
      const os = ri(rng, 480, 540)
      const ox = 1024 + flip * 80
      add(ctx, octopus(ox, 780, os, d), [ox - os * 0.72, 780 - os * 0.85, os * 1.44, os * 1.7])
      add(ctx, shellFan(ox - flip * os * 1.1, 1290, 190, d) + shellFan(ox + flip * os * 1.0, 1310, 150, d), [ox - os * 1.3, 1100, os * 2.4, 220])
      add(ctx, kelp(flip === 1 ? 280 : W - 280, 1260, 760, 50), [180, 460, 220, 820])
      add(ctx, kelp(flip === 1 ? 1800 : 250, 1270, 620, 44), [1700, 620, 200, 680])
      if (d >= 2) add(ctx, crab(flip === 1 ? 1500 : 550, 1290, 190, d), [1320, 1140, 380, 240])
      if (d === 3) add(ctx, starfishEl(flip === 1 ? 600 : W - 600, 1340, 85, d, 0.5) + fish(flip === 1 ? 1650 : 400, 500, 200, 2, -flip), null)
      return { ...ctx, alt: `A smiling octopus in its shell garden between the kelp` }
    },
  },
  {
    id: 'dolphin-waves',
    build(rng, d, v) {
      const ctx = makeCtx()
      const { night } = surfaceBase(ctx, rng, d, v, 1000)
      const flip = v % 2 ? -1 : 1
      const ds2 = ri(rng, 480, 530)
      add(ctx, dolphin(1024 - flip * 250, 680, ds2, d, flip), [1024 - flip * 250 - ds2 * 1.2, 680 - ds2 * 0.65, ds2 * 2.4, ds2 * 1.2])
      add(ctx, dolphin(1024 + flip * 480, 820, ds2 * 0.72, d, flip), [1024 + flip * 480 - ds2, 820 - ds2 * 0.5, ds2 * 1.8, ds2 * 0.9])
      // leap splashes
      add(ctx, C(1024 - flip * 600, 1030, 30) + C(1024 + flip * 150, 1050, 24), null)
      if (d >= 2) add(ctx, gull(400, 350, 56) + gull(560, 300, 44) + gull(1600, 380, 50), null)
      if (d === 3) add(ctx, fish(flip === 1 ? 300 : W - 300, 1260, 190, 2, -flip) + E(1024, 1180, 500, 40), null)
      return { ...ctx, alt: `Two dolphins leap over the waves${night ? ' in the moonlight' : ''}` }
    },
  },
  {
    id: 'submarine-trench',
    build(rng, d, v) {
      const ctx = makeCtx()
      seaBase(ctx, rng, d, v, { bedY: 1280 })
      const flip = v % 2 ? -1 : 1
      const ss = ri(rng, 420, 460)
      const sx = 1024 - flip * 120
      add(ctx, submarine(sx, 700, ss, d, flip), [sx - ss * 1.25, 700 - ss * 1.05, ss * 2.5, ss * 1.5])
      // bubbles behind the prop
      add(ctx, C(sx - flip * ss * 1.35, 640, 20) + C(sx - flip * ss * 1.5, 590, 26) + C(sx - flip * ss * 1.6, 530, 18), null)
      const as2 = ri(rng, 300, 340)
      const ax = flip === 1 ? 1620 : 420
      add(ctx, angler(ax, 1060, as2, d, -flip), [ax - as2, 1060 - as2 * 0.95, as2 * 2, as2 * 1.6])
      add(ctx, rockEl(rng, flip === 1 ? 350 : W - 350, 1330, 160) + rockEl(rng, flip === 1 ? 550 : W - 550, 1350, 110), [250, 1170, 420, 190])
      add(ctx, kelp(flip === 1 ? 180 : W - 180, 1300, 560, 40), [80, 740, 200, 580])
      if (d === 3) add(ctx, fish(flip === 1 ? 500 : W - 500, 450, 190, 2, flip) + starfishEl(1100, 1350, 75, d, 0.2), null)
      return { ...ctx, alt: `A submarine explores the deep and meets a friendly anglerfish` }
    },
  },
  {
    id: 'lighthouse-bay',
    build(rng, d, v) {
      const ctx = makeCtx()
      const { night } = surfaceBase(ctx, rng, d, v, 1040)
      const flip = v % 2 ? -1 : 1
      const lx = flip === 1 ? 480 : W - 480
      const ls = ri(rng, 420, 460)
      // rocky point under the lighthouse
      add(ctx, P(`M ${M(lx - 420)} ${M(1040)} Q ${M(lx)} ${M(920)} ${M(lx + 420)} ${M(1040)} L ${M(lx + 420)} ${H} L ${M(lx - 420)} ${H} Z`), [lx - 420, 920, 840, H - 920])
      add(ctx, lighthouse(lx, 1000, ls, d), [lx - ls * 0.55, 1000 - ls * 2.0, ls * 1.1, ls * 2.05])
      const bx = flip === 1 ? 1450 : W - 1450
      add(ctx, sailboat(bx, 1120, ri(rng, 300, 340), d, flip), [bx - 260, 740, 520, 480])
      if (d >= 2) add(ctx, gull(flip === 1 ? 1100 : W - 1100, 420, 60) + gull(flip === 1 ? 1260 : W - 1260, 360, 48), null)
      if (d === 3) add(ctx, rockEl(rng, lx + 480 * flip, 1200, 110) + C(bx + 300 * flip, 1240, 26), null)
      return { ...ctx, alt: `A striped lighthouse guides a little sailboat into the bay${night ? ' at night' : ''}` }
    },
  },
  {
    id: 'tide-pool',
    build(rng, d, v) {
      const ctx = makeCtx()
      const night = [false, false, true, false, false, true, false][v % 7]
      sky(ctx, rng, { mode: night ? 'moon' : 'sun', clouds: ri(rng, 2, 3), stars: night ? 4 : 0, maxY: 400 })
      // beach + pool
      add(ctx, wavyLine(rng, 820, 14, 6), null)
      ctx.boxes.push([0, 820, W, H - 820])
      const px = 1024
      add(ctx, BLOB([[px - 620, 1150], [px - 300, 1020], [px + 250, 1000], [px + 640, 1130], [px + 420, 1330], [px - 350, 1350]]), [px - 640, 1000, 1280, 360])
      const flip = v % 2 ? -1 : 1
      add(ctx, crab(px - flip * 280, 1180, 230, d), [px - flip * 280 - 220, 1020, 440, 290])
      add(ctx, starfishEl(px + flip * 220, 1220, 130, d, 0.3), [px + flip * 220 - 140, 1080, 280, 280])
      if (d >= 2) add(ctx, shellFan(px + flip * 480, 1280, 110, d) + shellFan(px - flip * 500, 1300, 90, d), null)
      // rocks ringing the pool + dune grass
      add(ctx, rockEl(rng, px - 600, 1120, 110) + rockEl(rng, px + 620, 1100, 120) + rockEl(rng, px + 380, 1360, 90), [px - 700, 1000, 1400, 380])
      add(ctx, seagrass(flip === 1 ? 250 : W - 250, 1000, 240, 4), [150, 760, 220, 260])
      if (d === 3) add(ctx, gull(500, 480, 54) + gull(1550, 440, 48) + C(px - 100, 1100, 20) + C(px + 40, 1260, 16), null)
      return { ...ctx, alt: `A crab and a starfish meet in a sparkling tide pool${night ? ' at dusk' : ''}` }
    },
  },
  {
    id: 'seahorse-meadow',
    build(rng, d, v) {
      const ctx = makeCtx()
      seaBase(ctx, rng, d, v)
      const flip = v % 2 ? -1 : 1
      const hs = ri(rng, 520, 580)
      const hx = 1024 - flip * 150
      add(ctx, seahorse(hx, 760, hs, d, flip), [hx - hs * 0.4, 760 - hs * 0.9, hs * 0.85, hs * 1.7])
      if (d >= 2) {
        const h2 = hs * 0.55
        add(ctx, seahorse(hx + flip * hs * 0.9, 950, h2, 1, -flip), [hx + flip * hs * 0.9 - h2 * 0.4, 950 - h2 * 0.9, h2 * 0.85, h2 * 1.7])
      }
      add(ctx, seagrass(flip === 1 ? 350 : W - 350, 1260, 380, 5), [200, 840, 320, 430])
      add(ctx, seagrass(flip === 1 ? 1700 : 350, 1270, 320, 5), [1560, 920, 300, 360])
      add(ctx, seagrass(1024 + flip * 420, 1280, 260, 4), [1024 + flip * 420 - 120, 990, 260, 300])
      add(ctx, fanCoral(flip === 1 ? 700 : W - 700, 1270, 170, d), [540, 1090, 340, 180])
      if (d === 3) add(ctx, fish(flip === 1 ? 1600 : 450, 480, 210, 2, -flip) + starfishEl(1300, 1340, 80, d, 0.7), null)
      return { ...ctx, alt: `A curly seahorse${d >= 2 ? ' and its baby' : ''} in the waving seagrass meadow` }
    },
  },
  {
    id: 'friendly-shark',
    build(rng, d, v) {
      const ctx = makeCtx()
      seaBase(ctx, rng, d, v)
      const flip = v % 2 ? -1 : 1
      const ss = ri(rng, 560, 620)
      const sx = 1024 + flip * 60
      add(ctx, shark(sx, 760, ss, d, flip), [sx - ss * 1.3, 760 - ss * 0.85, ss * 2.5, ss * 1.5])
      // pilot fish buddies
      add(ctx, fish(sx + flip * ss * 0.5, 480, ss * 0.3, Math.min(d, 2), flip), [sx + flip * ss * 0.5 - ss * 0.3, 480 - ss * 0.2, ss * 0.6, ss * 0.4])
      if (d >= 2) add(ctx, fish(sx - flip * ss * 0.9, 1050, ss * 0.26, 2, flip, { stripes: 2 }), null)
      add(ctx, brainCoral(flip === 1 ? 380 : W - 380, 1270, 200, d), [180, 980, 400, 300])
      add(ctx, kelp(flip === 1 ? 1820 : 230, 1270, 660, 46), [1720, 560, 200, 720])
      if (d === 3) add(ctx, starfishEl(flip === 1 ? 700 : W - 700, 1330, 85, d, 0.1) + shellFan(1250, 1320, 100, d), null)
      return { ...ctx, alt: `A big smiling shark swims along with its little pilot fish` }
    },
  },
  {
    id: 'penguin-dive',
    build(rng, d, v) {
      const ctx = makeCtx()
      const { night } = surfaceBase(ctx, rng, d, v, 1000)
      const flip = v % 2 ? -1 : 1
      // ice floe
      const ix = flip === 1 ? 620 : W - 620
      add(ctx, P(`M ${M(ix - 520)} ${M(1000)} L ${M(ix - 420)} ${M(880)} L ${M(ix + 100)} ${M(850)} L ${M(ix + 460)} ${M(900)} L ${M(ix + 520)} ${M(1000)} Z`), [ix - 520, 850, 1040, 160])
      const ps = ri(rng, 400, 440)
      add(ctx, penguin(ix - 160, 870, ps, d, flip), [ix - 160 - ps * 0.4, 870 - ps * 0.95, ps * 0.8, ps])
      add(ctx, penguin(ix + 180, 880, ps * 0.72, d, -flip), [ix + 180 - ps * 0.3, 880 - ps * 0.7, ps * 0.6, ps * 0.75])
      // diving penguin mid-air
      const dx = flip === 1 ? 1500 : W - 1500
      add(ctx, el('g', { transform: `translate(${M(dx)} ${M(760)}) rotate(${flip * 55})` }, penguin(0, 0, ps * 0.8, Math.min(d, 2), flip)), [dx - ps * 0.5, 760 - ps * 0.8, ps, ps])
      add(ctx, E(dx + flip * 60, 1050, 160, 34), null) // splash target ring
      if (d >= 2) add(ctx, C(dx - 60 * flip, 1120, 24) + C(dx + 160 * flip, 1100, 20), null)
      if (d === 3) add(ctx, fish(flip === 1 ? 300 : W - 300, 1300, 200, 2, -flip) + gull(1024, 380, 54), null)
      return { ...ctx, alt: `Penguins on the ice watch a friend dive into the sea${night ? ' at night' : ''}` }
    },
  },
  {
    id: 'treasure-cove',
    build(rng, d, v) {
      const ctx = makeCtx()
      seaBase(ctx, rng, d, v, { bedY: 1200 })
      const flip = v % 2 ? -1 : 1
      const cs = ri(rng, 440, 480)
      const cx2 = 1024 - flip * 120
      add(ctx, chest(cx2, 1290, cs, d), [cx2 - cs * 0.9, 1290 - cs * 1.15, cs * 1.8, cs * 1.2])
      // curious fish circling the treasure
      add(ctx, fish(cx2 - flip * cs * 1.3, 880, 280, d, flip, { stripes: d >= 2 ? 2 : 0 }), [cx2 - flip * cs * 1.3 - 280, 880 - 180, 560, 360])
      add(ctx, fish(cx2 + flip * cs * 1.5, 1000, 230, d, -flip, { tall: true }), [cx2 + flip * cs * 1.5 - 230, 1000 - 140, 460, 280])
      if (d >= 2) add(ctx, fish(cx2 + flip * 200, 620, 200, 2, flip), null)
      add(ctx, kelp(flip === 1 ? 300 : W - 300, 1240, 680, 48), [200, 520, 200, 740])
      add(ctx, anemone(flip === 1 ? 1700 : 350, 1230, 210, d), [1500, 990, 400, 250])
      if (d === 3) add(ctx, starfishEl(flip === 1 ? 600 : W - 600, 1310, 90, d, 0.9) + C(cx2 - 60, 1060, 18) + C(cx2 + 30, 980, 14), null)
      return { ...ctx, alt: `Curious fish discover a treasure chest spilling with pearls and coins` }
    },
  },
]

export default {
  id: 'ocean',
  contentVersion: '2026.12.3',
  geoMotifs: ['fish', 'shell', 'starfish', 'bubble', 'star', 'cloud'],
  scenes: SCENES,
}
