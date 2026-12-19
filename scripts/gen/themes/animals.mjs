// Animals — scene module: curve-based animal silhouettes with real anatomy
// (manes, trunks, necks, quills) in layered habitat scenes.

import {
  W, H, el, makeCtx, add, sky, hills, ground, ri, rf, pick, chance,
  C, E, R, P, POLY, LN, OPEN, TRI, DOT, BLOB, CURVE, pmap, spiralD,
  halfDiscRow, triRow, starEl, moonEl, sunEl, cloudEl, grassTuft, rockEl, flowerEl, fenceRun,
} from '../lib.mjs'

const r0 = (n) => Math.round(n)
const mirror = (x, body) => el('g', { transform: `translate(${r0(2 * x)} 0) scale(-1 1)` }, body)

// ---------------- shared parts ----------------

/** sturdy leg column with a paw/hoof line; tops get buried under the body */
function leg(x, topY, baseY, w, hoof = true) {
  let e = P(`M ${r0(x - w / 2)} ${r0(topY)} L ${r0(x + w / 2)} ${r0(topY)} Q ${r0(x + w / 2 + 4)} ${r0((topY + baseY) / 2)} ${r0(x + w / 2)} ${r0(baseY)} L ${r0(x - w / 2)} ${r0(baseY)} Q ${r0(x - w / 2 - 4)} ${r0((topY + baseY) / 2)} ${r0(x - w / 2)} ${r0(topY)} Z`)
  if (hoof) e += LN(x - w / 2, baseY - (baseY - topY) * 0.14, x + w / 2, baseY - (baseY - topY) * 0.14)
  return e
}

const eyeSmile = (x, y, s, flip = 1) =>
  C(x, y, 0.04 * s) + DOT(x + 0.008 * s * flip, y, 0.018 * s)

/** closed fluffy ring: circle outlined with outward arc bumps (manes, ear fluff) */
function scallopCircle(cx, cy, r, bumps = 10) {
  const pts = []
  for (let i = 0; i < bumps; i++) {
    const a = (Math.PI * 2 * i) / bumps - Math.PI / 2
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r])
  }
  const chord = 2 * r * Math.sin(Math.PI / bumps)
  const rb = r0(chord * 0.62)
  let d = `M ${r0(pts[0][0])} ${r0(pts[0][1])}`
  for (let i = 1; i <= bumps; i++) {
    const [px, py] = pts[i % bumps]
    d += ` A ${rb} ${rb} 0 0 1 ${r0(px)} ${r0(py)}`
  }
  return P(d + ' Z')
}

// ---------------- animals (x center, baseY feet, s ~ body height) ----------------

function lion(x, baseY, s, d, flip = 1) {
  const pt = (ux, uy) => `${r0(x + ux * s)} ${r0(baseY + uy * s)}`
  let e = ''
  // tail up with tuft
  e += CURVE([[x - 0.68 * s, baseY - 0.55 * s], [x - 0.92 * s, baseY - 0.7 * s], [x - 0.98 * s, baseY - 0.9 * s]])
  e += BLOB(pmap([[-1.04, -0.92], [-0.92, -0.96], [-0.9, -1.08], [-1.02, -1.04]], x, baseY, s))
  // legs
  e += leg(x - 0.52 * s, baseY - 0.4 * s, baseY, 0.16 * s, false) + leg(x - 0.22 * s, baseY - 0.4 * s, baseY, 0.16 * s, false)
  e += leg(x + 0.1 * s, baseY - 0.4 * s, baseY, 0.16 * s, false) + leg(x + 0.38 * s, baseY - 0.4 * s, baseY, 0.16 * s, false)
  // body: horizontal oval
  e += BLOB(pmap([[-0.7, -0.45], [-0.5, -0.68], [0, -0.74], [0.42, -0.66], [0.52, -0.45], [0.4, -0.26], [-0.1, -0.2], [-0.6, -0.26]], x, baseY, s))
  if (d >= 2) e += OPEN(`M ${pt(0.3, -0.3)} Q ${pt(0, -0.22)} ${pt(-0.4, -0.26)}`)
  // fluffy mane ring, then face on top
  const mx = x + 0.6 * s
  const my = baseY - 0.98 * s
  e += scallopCircle(mx, my, 0.52 * s, d === 1 ? 9 : d === 2 ? 11 : 13)
  if (d === 3) e += scallopCircle(mx, my, 0.4 * s, 9)
  e += C(mx, my, 0.3 * s)
  e += eyeSmile(mx - 0.11 * s, my - 0.07 * s, s) + eyeSmile(mx + 0.11 * s, my - 0.07 * s, s)
  e += E(mx, my + 0.12 * s, 0.13 * s, 0.09 * s) // muzzle
  e += TRI(mx - 0.035 * s, my + 0.05 * s, mx + 0.035 * s, my + 0.05 * s, mx, my + 0.1 * s)
  e += OPEN(`M ${r0(mx - 0.07 * s)} ${r0(my + 0.16 * s)} q ${r0(0.07 * s)} ${r0(0.05 * s)} ${r0(0.14 * s)} 0`)
  if (d === 3) for (const sideD of [-1, 1]) e += DOT(mx + sideD * 0.06 * s, my + 0.1 * s, 0.008 * s) + DOT(mx + sideD * 0.09 * s, my + 0.13 * s, 0.008 * s)
  return flip === 1 ? e : mirror(x, e)
}

function lionCub(x, baseY, s, d, flipOut = 1) {
  const flip = 1 // drawn facing right; mirrored at the end
  let e = ''
  e += P(`M ${r0(x - 0.4 * s)} ${r0(baseY - 0.3 * s)} Q ${r0(x - 0.58 * s)} ${r0(baseY - 0.44 * s)} ${r0(x - 0.56 * s)} ${r0(baseY - 0.6 * s)} L ${r0(x - 0.48 * s)} ${r0(baseY - 0.56 * s)} Q ${r0(x - 0.48 * s)} ${r0(baseY - 0.42 * s)} ${r0(x - 0.34 * s)} ${r0(baseY - 0.22 * s)} Z`)
  e += C(x - 0.12 * s, baseY - 0.28 * s, 0.3 * s) // haunch
  e += R(x + 0.08 * s, baseY - 0.4 * s, 0.12 * s, 0.4 * s, 0.05 * s) + R(x + 0.26 * s, baseY - 0.38 * s, 0.12 * s, 0.38 * s, 0.05 * s)
  e += E(x + 0.14 * s, baseY, 0.09 * s, 0.045 * s) + E(x + 0.32 * s, baseY, 0.09 * s, 0.045 * s)
  e += BLOB(pmap([[-0.1, -0.5], [0.2, -0.64], [0.38, -0.5], [0.4, -0.12], [0.08, -0.04]], x, baseY, s, flip))
  const hx = x + 0.3 * s
  const hy = baseY - 0.74 * s
  e += C(hx - 0.2 * s, hy - 0.16 * s, 0.07 * s) + C(hx + 0.16 * s, hy - 0.2 * s, 0.07 * s)
  e += C(hx, hy, 0.24 * s)
  e += eyeSmile(hx - 0.09 * s, hy - 0.04 * s, s) + eyeSmile(hx + 0.09 * s, hy - 0.04 * s, s)
  e += E(hx, hy + 0.1 * s, 0.1 * s, 0.07 * s) + TRI(hx - 0.03 * s, hy + 0.05 * s, hx + 0.03 * s, hy + 0.05 * s, hx, hy + 0.09 * s)
  return flipOut === 1 ? e : mirror(x, e)
}

function elephant(x, baseY, s, d, flip = 1) {
  const pt = (ux, uy) => `${r0(x + ux * s)} ${r0(baseY + uy * s)}`
  let e = ''
  // tail
  e += CURVE([[x - 0.78 * s, baseY - 0.55 * s], [x - 0.92 * s, baseY - 0.4 * s], [x - 0.88 * s, baseY - 0.24 * s]])
  e += grassTuft(x - 0.88 * s, baseY - 0.22 * s, 0.1 * s, 3)
  // legs
  e += leg(x - 0.48 * s, baseY - 0.5 * s, baseY, 0.24 * s) + leg(x - 0.1 * s, baseY - 0.5 * s, baseY, 0.24 * s) + leg(x + 0.3 * s, baseY - 0.5 * s, baseY, 0.24 * s)
  for (const lx of [-0.48, -0.1, 0.3]) e += halfDiscRow(x + (lx - 0.1) * s, baseY, 0.2 * s, 2, -1) // toenails
  // body
  e += P(
    `M ${pt(-0.8, -0.3)} Q ${pt(-0.84, -0.7)} ${pt(-0.4, -0.88)} Q ${pt(0.05, -1.0)} ${pt(0.4, -0.86)} ` +
      `Q ${pt(0.56, -0.78)} ${pt(0.6, -0.6)} L ${pt(0.58, -0.2)} Q ${pt(0.2, -0.08)} ${pt(-0.3, -0.12)} ` +
      `Q ${pt(-0.74, -0.06)} ${pt(-0.8, -0.3)} Z`,
  )
  // head + raised trunk (closed tube), drawn over the body front
  e += C(x + 0.62 * s, baseY - 0.88 * s, 0.3 * s)
  e += P(
    `M ${pt(0.82, -1.0)} Q ${pt(1.05, -1.0)} ${pt(1.1, -1.2)} Q ${pt(1.12, -1.35)} ${pt(1.02, -1.42)} ` +
      `L ${pt(1.08, -1.3)} Q ${pt(1.02, -1.14)} ${pt(0.86, -1.12)} L ${pt(0.78, -0.88)} Z`,
  )
  // big ear (near side)
  e += BLOB(pmap([[0.38, -1.1], [0.62, -1.18], [0.68, -0.92], [0.56, -0.7], [0.36, -0.78]], x, baseY, s))
  // tusk + face
  e += P(`M ${pt(0.8, -0.72)} Q ${pt(0.95, -0.68)} ${pt(1.0, -0.56)} Q ${pt(0.9, -0.6)} ${pt(0.78, -0.64)} Z`)
  e += eyeSmile(x + 0.74 * s, baseY - 0.95 * s, s)
  if (d >= 2) e += OPEN(`M ${pt(0.9, -1.06)} q ${r0(0.03 * s)} ${r0(0.04 * s)} ${r0(0.08 * s)} ${r0(0.05 * s)}`)
  // water spray from the trunk tip
  const sx2 = x + 1.02 * s
  const sy2 = baseY - 1.46 * s
  const drops = d === 1 ? 3 : d === 2 ? 5 : 7
  for (let i = 0; i < drops; i++) {
    const a = -Math.PI / 2 - 0.7 + (1.4 * i) / Math.max(drops - 1, 1)
    e += C(sx2 + Math.cos(a) * 0.3 * s, sy2 + Math.sin(a) * 0.3 * s, 0.035 * s)
    if (d === 3) e += C(sx2 + Math.cos(a) * 0.45 * s, sy2 + Math.sin(a) * 0.45 * s, 0.022 * s)
  }
  if (d >= 2) e += OPEN(`M ${pt(0.52, -0.3)} Q ${pt(0.1, -0.2)} ${pt(-0.4, -0.24)}`)
  if (d === 3) e += OPEN(`M ${pt(-0.56, -0.68)} q ${r0(0.06 * s)} ${r0(0.05 * s)} ${r0(0.12 * s)} ${r0(0.03 * s)}`) + OPEN(`M ${pt(-0.3, -0.78)} q ${r0(0.06 * s)} ${r0(0.05 * s)} ${r0(0.12 * s)} ${r0(0.02 * s)}`)
  return flip === 1 ? e : mirror(x, e)
}

function giraffe(x, baseY, s, d, flipOut = 1) {
  const flip = 1 // drawn facing right; mirrored at the end
  const pt = (ux, uy) => `${r0(x + ux * s)} ${r0(baseY + uy * s)}`
  let e = ''
  // tail
  e += CURVE([[x - 0.5 * s, baseY - 0.62 * s], [x - 0.64 * s, baseY - 0.46 * s], [x - 0.6 * s, baseY - 0.26 * s]])
  e += BLOB(pmap([[-0.64, -0.28], [-0.55, -0.24], [-0.58, -0.13], [-0.67, -0.17]], x, baseY, s))
  // long legs, close under the body
  e += leg(x - 0.38 * s, baseY - 0.62 * s, baseY, 0.14 * s) + leg(x - 0.13 * s, baseY - 0.58 * s, baseY, 0.14 * s)
  e += leg(x + 0.13 * s, baseY - 0.62 * s, baseY, 0.14 * s) + leg(x + 0.36 * s, baseY - 0.58 * s, baseY, 0.14 * s)
  // body: solid oval
  e += BLOB(pmap([[-0.55, -0.6], [-0.3, -0.88], [0.15, -0.92], [0.45, -0.8], [0.5, -0.58], [0.3, -0.42], [-0.2, -0.4], [-0.5, -0.46]], x, baseY, s))
  // thick tapering neck
  e += P(
    `M ${pt(0.26, -0.88)} L ${pt(0.56, -1.66)} Q ${pt(0.6, -1.76)} ${pt(0.68, -1.78)} L ${pt(0.72, -1.62)} ` +
      `Q ${pt(0.68, -1.5)} ${pt(0.64, -1.38)} L ${pt(0.52, -0.8)} Z`,
  )
  // head: skull + muzzle
  e += E(x + 0.72 * s * flip, baseY - 1.74 * s, 0.17 * s, 0.12 * s, { transform: `rotate(${18 * flip} ${r0(x + 0.72 * s * flip)} ${r0(baseY - 1.74 * s)})` })
  e += E(x + 0.9 * s * flip, baseY - 1.68 * s, 0.1 * s, 0.075 * s)
  e += DOT(x + 0.93 * s * flip, baseY - 1.7 * s, 0.015 * s)
  e += OPEN(`M ${r0(x + 0.86 * s * flip)} ${r0(baseY - 1.62 * s)} q ${r0(0.05 * s * flip)} ${r0(0.02 * s)} ${r0(0.09 * s * flip)} 0`)
  e += eyeSmile(x + 0.7 * s * flip, baseY - 1.78 * s, s)
  // ossicones + ear
  e += LN(x + 0.64 * s * flip, baseY - 1.84 * s, x + 0.62 * s * flip, baseY - 1.96 * s) + C(x + 0.62 * s * flip, baseY - 1.99 * s, 0.03 * s)
  e += LN(x + 0.74 * s * flip, baseY - 1.85 * s, x + 0.76 * s * flip, baseY - 1.97 * s) + C(x + 0.76 * s * flip, baseY - 2.0 * s, 0.03 * s)
  e += E(x + 0.52 * s * flip, baseY - 1.76 * s, 0.07 * s, 0.04 * s, { transform: `rotate(${-35 * flip} ${r0(x + 0.52 * s * flip)} ${r0(baseY - 1.76 * s)})` })
  // mane triangles along the neck's back edge
  const nM = d === 1 ? 4 : 6
  for (let i = 0; i < nM; i++) {
    const t = i / (nM - 1)
    const mx2 = x + (0.3 + 0.26 * t) * s * flip
    const my2 = baseY - (0.92 + 0.72 * t) * s
    e += TRI(mx2 - 0.04 * s * flip, my2 + 0.01 * s, mx2 + 0.03 * s * flip, my2 + 0.04 * s, mx2 - 0.06 * s * flip, my2 - 0.06 * s)
  }
  // patches at every difficulty (the giraffe's signature)
  const patches = d === 1 ? 4 : d === 2 ? 6 : 9
  const spots = [[-0.32, -0.62], [0.0, -0.7], [0.28, -0.62], [0.42, -1.1], [0.52, -1.4], [-0.15, -0.5], [0.15, -0.5], [0.38, -0.9], [-0.42, -0.5]]
  for (let i = 0; i < patches; i++) {
    const [px2, py2] = spots[i]
    e += BLOB(pmap([[px2 - 0.07, py2], [px2, py2 - 0.06], [px2 + 0.07, py2], [px2, py2 + 0.05]], x, baseY, s, flip))
  }
  return flipOut === 1 ? e : mirror(x, e)
}

function panda(x, baseY, s, d, flip = 1) {
  let e = ''
  // sitting body
  e += BLOB(pmap([[-0.44, -0.04], [-0.42, -0.5], [0, -0.66], [0.42, -0.5], [0.44, -0.04]], x, baseY, s))
  e += E(x, baseY - 0.26 * s, 0.26 * s, 0.22 * s) // belly
  // back feet
  e += E(x - 0.3 * s, baseY - 0.02 * s, 0.13 * s, 0.09 * s) + E(x + 0.3 * s, baseY - 0.02 * s, 0.13 * s, 0.09 * s)
  // arms hugging a bamboo stalk
  const bx = x + 0.4 * s * flip
  e += BLOB(pmap([[0.2, -0.52], [0.42, -0.42], [0.44, -0.3], [0.22, -0.36]], x, baseY, s, flip))
  e += BLOB(pmap([[-0.2, -0.52], [-0.4, -0.42], [-0.38, -0.3], [-0.18, -0.36]], x, baseY, s, flip))
  // head
  const hy = baseY - 0.84 * s
  e += C(x - 0.22 * s, hy - 0.2 * s, 0.09 * s) + C(x + 0.22 * s, hy - 0.2 * s, 0.09 * s)
  e += C(x, hy, 0.3 * s)
  // eye patches + eyes
  e += E(x - 0.11 * s, hy - 0.02 * s, 0.07 * s, 0.09 * s, { transform: `rotate(-18 ${r0(x - 0.11 * s)} ${r0(hy)})` })
  e += E(x + 0.11 * s, hy - 0.02 * s, 0.07 * s, 0.09 * s, { transform: `rotate(18 ${r0(x + 0.11 * s)} ${r0(hy)})` })
  e += DOT(x - 0.1 * s, hy - 0.02 * s, 0.022 * s) + DOT(x + 0.1 * s, hy - 0.02 * s, 0.022 * s)
  e += E(x, hy + 0.11 * s, 0.05 * s, 0.035 * s)
  e += OPEN(`M ${r0(x - 0.05 * s)} ${r0(hy + 0.17 * s)} q ${r0(0.05 * s)} ${r0(0.04 * s)} ${r0(0.1 * s)} 0`)
  // bamboo stalk in paws
  e += bambooStalk(bx, baseY + 0.02 * s, 0.9 * s, d)
  if (d === 3) e += C(x - 0.36 * s, baseY - 0.14 * s, 0.035 * s) + C(x + 0.38 * s, baseY - 0.16 * s, 0.035 * s)
  return e
}

function bambooStalk(x, baseY, hgt, d) {
  let e = ''
  const seg = hgt / 4
  for (let i = 0; i < 4; i++) e += R(x - 0.045 * hgt, baseY - (i + 1) * seg, 0.09 * hgt, seg - 6, 8)
  if (d >= 2) {
    e += E(x - 0.14 * hgt, baseY - hgt * 0.92, 0.14 * hgt, 0.045 * hgt, { transform: `rotate(-32 ${r0(x - 0.14 * hgt)} ${r0(baseY - hgt * 0.92)})` })
    e += E(x + 0.13 * hgt, baseY - hgt * 1.0, 0.13 * hgt, 0.04 * hgt, { transform: `rotate(24 ${r0(x + 0.13 * hgt)} ${r0(baseY - hgt)})` })
  }
  return e
}

function penguin(x, baseY, s, d, flip = 1) {
  let e = ''
  // body
  e += BLOB(pmap([[-0.3, -0.04], [-0.36, -0.55], [0, -0.92], [0.36, -0.55], [0.3, -0.04]], x, baseY, s))
  // belly
  e += BLOB(pmap([[-0.2, -0.08], [-0.24, -0.45], [0, -0.68], [0.24, -0.45], [0.2, -0.08]], x, baseY, s))
  // flippers
  e += BLOB(pmap([[0.3, -0.6], [0.5, -0.4], [0.46, -0.28], [0.28, -0.42]], x, baseY, s, flip))
  e += BLOB(pmap([[-0.3, -0.6], [-0.5, -0.4], [-0.46, -0.28], [-0.28, -0.42]], x, baseY, s, flip))
  // feet
  e += E(x - 0.14 * s, baseY, 0.12 * s, 0.045 * s) + E(x + 0.14 * s, baseY, 0.12 * s, 0.045 * s)
  // face
  e += DOT(x - 0.09 * s, baseY - 0.72 * s, 0.026 * s) + DOT(x + 0.09 * s, baseY - 0.72 * s, 0.026 * s)
  e += TRI(x - 0.05 * s, baseY - 0.64 * s, x + 0.05 * s, baseY - 0.64 * s, x, baseY - 0.55 * s)
  if (d >= 2) e += E(x - 0.12 * s, baseY - 0.62 * s, 0.035 * s, 0.025 * s) + E(x + 0.12 * s, baseY - 0.62 * s, 0.035 * s, 0.025 * s)
  if (d === 3) e += OPEN(`M ${r0(x - 0.1 * s)} ${r0(baseY - 0.86 * s)} q ${r0(0.1 * s)} ${r0(-0.05 * s)} ${r0(0.2 * s)} 0`)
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

function fox(x, baseY, s, d, flipOut = 1) {
  const flip = 1 // drawn facing right; mirrored at the end
  const pt = (ux, uy) => `${r0(x + ux * s)} ${r0(baseY + uy * s)}`
  let e = ''
  // big brush tail: starts at the rump, sweeps up behind
  e += P(
    `M ${pt(-0.2, -0.14)} Q ${pt(-0.6, -0.08)} ${pt(-0.85, -0.3)} Q ${pt(-1.06, -0.52)} ${pt(-0.94, -0.84)} ` +
      `Q ${pt(-0.88, -0.96)} ${pt(-0.74, -0.9)} Q ${pt(-0.56, -0.6)} ${pt(-0.38, -0.4)} Q ${pt(-0.28, -0.3)} ${pt(-0.14, -0.26)} Z`,
  )
  if (d >= 2) e += OPEN(`M ${pt(-0.92, -0.62)} Q ${pt(-0.8, -0.66)} ${pt(-0.72, -0.76)}`) // white tip section
  // haunch + front legs
  e += C(x - 0.08 * s, baseY - 0.3 * s, 0.3 * s)
  e += R(x + 0.12 * s, baseY - 0.46 * s, 0.11 * s, 0.46 * s, 0.05 * s) + R(x + 0.28 * s, baseY - 0.44 * s, 0.11 * s, 0.44 * s, 0.05 * s)
  e += E(x + 0.17 * s, baseY, 0.08 * s, 0.04 * s) + E(x + 0.33 * s, baseY, 0.08 * s, 0.04 * s)
  // chest up to head
  e += BLOB(pmap([[-0.12, -0.52], [0.16, -0.72], [0.38, -0.6], [0.4, -0.1], [0.06, -0.02]], x, baseY, s, flip))
  if (d >= 2) e += OPEN(`M ${pt(0.18, -0.46)} Q ${pt(0.3, -0.4)} ${pt(0.33, -0.26)}`) // chest marking
  // head: round skull + wedge snout + tall ears
  const hx = x + 0.28 * s
  const hy = baseY - 0.86 * s
  e += TRI(hx - 0.2 * s, hy - 0.1 * s, hx - 0.04 * s, hy - 0.18 * s, hx - 0.22 * s, hy - 0.42 * s)
  e += TRI(hx + 0.04 * s, hy - 0.18 * s, hx + 0.2 * s, hy - 0.1 * s, hx + 0.2 * s, hy - 0.42 * s)
  if (d >= 2) e += TRI(hx - 0.16 * s, hy - 0.15 * s, hx - 0.08 * s, hy - 0.19 * s, hx - 0.17 * s, hy - 0.33 * s)
  e += C(hx, hy, 0.21 * s)
  e += P(`M ${pt2(hx, hy, s, 0.14, -0.04)} Q ${pt2(hx, hy, s, 0.3, -0.02)} ${pt2(hx, hy, s, 0.4, 0.08)} Q ${pt2(hx, hy, s, 0.26, 0.14)} ${pt2(hx, hy, s, 0.1, 0.14)} Z`)
  e += E(hx + 0.4 * s, hy + 0.08 * s, 0.035 * s, 0.028 * s)
  e += eyeSmile(hx - 0.04 * s, hy - 0.05 * s, s)
  e += OPEN(`M ${r0(hx + 0.14 * s)} ${r0(hy + 0.17 * s)} q ${r0(0.06 * s)} ${r0(0.03 * s)} ${r0(0.12 * s)} ${r0(-0.01 * s)}`)
  return flipOut === 1 ? e : mirror(x, e)
}
const pt2 = (bx, by, s, ux, uy) => `${r0(bx + ux * s)} ${r0(by + uy * s)}`

function bear(x, baseY, s, d, flip = 1) {
  const pt = (ux, uy) => `${r0(x + ux * s)} ${r0(baseY + uy * s)}`
  let e = ''
  // legs
  e += leg(x - 0.42 * s, baseY - 0.45 * s, baseY, 0.2 * s, false) + leg(x - 0.05 * s, baseY - 0.45 * s, baseY, 0.2 * s, false) + leg(x + 0.34 * s, baseY - 0.45 * s, baseY, 0.2 * s, false)
  // body
  e += P(
    `M ${pt(-0.66, -0.3)} Q ${pt(-0.7, -0.68)} ${pt(-0.3, -0.8)} Q ${pt(0.12, -0.9)} ${pt(0.42, -0.76)} ` +
      `Q ${pt(0.58, -0.66)} ${pt(0.6, -0.46)} L ${pt(0.56, -0.16)} Q ${pt(0.1, -0.06)} ${pt(-0.35, -0.1)} Q ${pt(-0.64, -0.08)} ${pt(-0.66, -0.3)} Z`,
  )
  // head raised clearly above the back, two round ears + snout
  const hx = x + 0.6 * s
  const hy = baseY - 1.08 * s
  e += C(hx - 0.16 * s, hy - 0.2 * s, 0.09 * s) + C(hx + 0.12 * s, hy - 0.22 * s, 0.09 * s)
  if (d >= 2) e += C(hx - 0.16 * s, hy - 0.2 * s, 0.045 * s) + C(hx + 0.12 * s, hy - 0.22 * s, 0.045 * s)
  e += C(hx, hy, 0.26 * s)
  e += E(hx + 0.17 * s, hy + 0.07 * s, 0.12 * s, 0.085 * s)
  e += E(hx + 0.22 * s, hy + 0.03 * s, 0.04 * s, 0.03 * s)
  e += eyeSmile(hx - 0.04 * s, hy - 0.06 * s, s)
  if (d >= 2) e += OPEN(`M ${pt(0.4, -0.3)} Q ${pt(0, -0.2)} ${pt(-0.4, -0.22)}`)
  if (d === 3) e += C(x - 0.3 * s, baseY - 0.55 * s, 0.03 * s) + C(x, baseY - 0.6 * s, 0.03 * s)
  return flip === 1 ? e : mirror(x, e)
}

const fish = (x, y, s, flip = 1, rot = 0) =>
  el(
    'g',
    { transform: `rotate(${rot} ${r0(x)} ${r0(y)})` },
    BLOB(pmap([[-0.4, 0], [-0.1, -0.26], [0.3, -0.12], [0.42, 0], [0.3, 0.12], [-0.1, 0.26]], x, y, s, flip)) +
      TRI(x - 0.38 * s * flip, y, x - 0.62 * s * flip, y - 0.2 * s, x - 0.62 * s * flip, y + 0.2 * s) +
      DOT(x + 0.26 * s * flip, y - 0.05 * s, 0.03 * s) +
      OPEN(`M ${r0(x - 0.05 * s * flip)} ${r0(y - 0.14 * s)} q ${r0(-0.06 * s * flip)} ${r0(0.14 * s)} 0 ${r0(0.28 * s)}`),
  )

function monkey(x, y, s, d, flip = 1) {
  // hanging from a vine at (x, y) by one arm
  let e = ''
  // arm up to the vine
  e += BLOB(pmap([[0.02, 0], [0.14, 0.04], [0.0, 0.5], [-0.12, 0.46]], x, y, s, flip))
  // body
  e += BLOB(pmap([[-0.2, 0.5], [0.14, 0.44], [0.26, 0.8], [0.06, 1.05], [-0.22, 0.9]], x, y, s, flip))
  // legs tucked
  e += BLOB(pmap([[-0.2, 0.86], [-0.4, 1.0], [-0.32, 1.12], [-0.08, 1.02]], x, y, s, flip))
  e += BLOB(pmap([[0.06, 1.0], [0.2, 1.2], [0.08, 1.28], [-0.04, 1.1]], x, y, s, flip))
  // curly tail
  e += OPEN(spiralD(x - 0.34 * s * flip, y + 0.72 * s, 0.05 * s, 0.16 * s, 1.5))
  // other arm holding a plump banana
  e += BLOB(pmap([[-0.12, 0.56], [-0.38, 0.52], [-0.42, 0.62], [-0.16, 0.68]], x, y, s, flip))
  const bnx = x - 0.5 * s * flip
  const bny = y + 0.42 * s
  e += P(
    `M ${r0(bnx + 0.1 * s * flip)} ${r0(bny + 0.12 * s)} Q ${r0(bnx - 0.12 * s * flip)} ${r0(bny + 0.14 * s)} ${r0(bnx - 0.2 * s * flip)} ${r0(bny - 0.08 * s)} ` +
      `L ${r0(bnx - 0.13 * s * flip)} ${r0(bny - 0.1 * s)} Q ${r0(bnx - 0.08 * s * flip)} ${r0(bny + 0.04 * s)} ${r0(bnx + 0.09 * s * flip)} ${r0(bny + 0.04 * s)} Z`,
  )
  e += DOT(bnx - 0.19 * s * flip, bny - 0.1 * s, 0.015 * s)
  // head
  const hy = y + 0.32 * s
  const hx = x + 0.1 * s * flip
  e += C(hx - 0.2 * s * flip, hy - 0.08 * s, 0.07 * s) + C(hx + 0.2 * s * flip, hy - 0.08 * s, 0.07 * s)
  e += C(hx, hy, 0.2 * s)
  e += E(hx, hy + 0.05 * s, 0.13 * s, 0.1 * s) // muzzle
  e += DOT(hx - 0.07 * s, hy - 0.06 * s, 0.022 * s) + DOT(hx + 0.07 * s, hy - 0.06 * s, 0.022 * s)
  e += OPEN(`M ${r0(hx - 0.05 * s)} ${r0(hy + 0.08 * s)} q ${r0(0.05 * s)} ${r0(0.04 * s)} ${r0(0.1 * s)} 0`)
  return e
}

function koala(x, trunkX, y, s, d, flip = 1) {
  // clinging to a vertical trunk; arms/legs wrap ACROSS the trunk toward trunkX
  let e = ''
  const reach = trunkX - x + 0.18 * s * flip // arm tips just past the trunk center
  // far arm + far leg first (buried under body)
  e += BLOB([[x, y - 0.3 * s], [x + reach, y - 0.38 * s], [x + reach + 0.08 * s * flip, y - 0.26 * s], [x + 0.05 * s * flip, y - 0.16 * s]])
  e += BLOB([[x, y + 0.26 * s], [x + reach, y + 0.2 * s], [x + reach + 0.08 * s * flip, y + 0.32 * s], [x + 0.06 * s * flip, y + 0.4 * s]])
  // round body hugging the trunk side
  e += BLOB(pmap([[-0.34, -0.3], [-0.05, -0.46], [0.22, -0.3], [0.28, 0.25], [0, 0.46], [-0.34, 0.28]], x, y, s, flip))
  // paws gripping (over the trunk)
  e += C(x + reach + 0.04 * s * flip, y - 0.3 * s, 0.07 * s) + C(x + reach + 0.04 * s * flip, y + 0.28 * s, 0.07 * s)
  // head with big fluffy ears
  const hy = y - 0.6 * s
  for (const sideD of [-1, 1]) {
    e += scallopCircle(x + sideD * 0.28 * s, hy - 0.08 * s, 0.15 * s, 7)
    if (d >= 2) e += C(x + sideD * 0.28 * s, hy - 0.08 * s, 0.07 * s)
  }
  e += C(x, hy, 0.27 * s)
  e += E(x, hy + 0.05 * s, 0.07 * s, 0.1 * s) // big oval nose
  e += DOT(x - 0.12 * s, hy - 0.06 * s, 0.024 * s) + DOT(x + 0.12 * s, hy - 0.06 * s, 0.024 * s)
  e += OPEN(`M ${r0(x - 0.05 * s)} ${r0(hy + 0.19 * s)} q ${r0(0.05 * s)} ${r0(0.035 * s)} ${r0(0.1 * s)} 0`)
  if (d === 3) e += C(x - 0.2 * s, y + 0.1 * s, 0.03 * s) + C(x - 0.12 * s, y + 0.26 * s, 0.03 * s)
  return e
}

function zebra(x, baseY, s, d, flipOut = 1) {
  const flip = 1 // drawn facing right; mirrored at the end
  const pt = (ux, uy) => `${r0(x + ux * s)} ${r0(baseY + uy * s)}`
  let e = ''
  // tail
  e += CURVE([[x - 0.6 * s, baseY - 0.62 * s], [x - 0.74 * s, baseY - 0.45 * s], [x - 0.7 * s, baseY - 0.3 * s]])
  e += BLOB(pmap([[-0.74, -0.32], [-0.65, -0.28], [-0.68, -0.16], [-0.77, -0.2]], x, baseY, s))
  // legs
  e += leg(x - 0.42 * s, baseY - 0.55 * s, baseY, 0.14 * s) + leg(x - 0.16 * s, baseY - 0.52 * s, baseY, 0.14 * s)
  e += leg(x + 0.14 * s, baseY - 0.55 * s, baseY, 0.14 * s) + leg(x + 0.38 * s, baseY - 0.52 * s, baseY, 0.14 * s)
  // body
  e += BLOB(pmap([[-0.6, -0.6], [-0.25, -0.76], [0.25, -0.76], [0.52, -0.62], [0.48, -0.42], [0, -0.36], [-0.5, -0.42]], x, baseY, s))
  // thick neck up to a proper horse head
  e += P(
    `M ${pt(0.28, -0.72)} L ${pt(0.52, -1.18)} Q ${pt(0.56, -1.28)} ${pt(0.64, -1.3)} L ${pt(0.68, -1.12)} ` +
      `Q ${pt(0.64, -1.0)} ${pt(0.56, -0.9)} L ${pt(0.5, -0.64)} Z`,
  )
  // head: skull + muzzle
  e += E(x + 0.68 * s, baseY - 1.26 * s, 0.16 * s, 0.11 * s, { transform: `rotate(22 ${r0(x + 0.68 * s)} ${r0(baseY - 1.26 * s)})` })
  e += E(x + 0.85 * s, baseY - 1.19 * s, 0.1 * s, 0.075 * s)
  e += DOT(x + 0.88 * s, baseY - 1.21 * s, 0.015 * s)
  e += OPEN(`M ${r0(x + 0.81 * s)} ${r0(baseY - 1.13 * s)} q ${r0(0.05 * s)} ${r0(0.02 * s)} ${r0(0.09 * s)} 0`)
  e += eyeSmile(x + 0.66 * s, baseY - 1.3 * s, s)
  // ears
  e += TRI(x + 0.56 * s, baseY - 1.34 * s, x + 0.63 * s, baseY - 1.37 * s, x + 0.55 * s, baseY - 1.5 * s)
  e += TRI(x + 0.66 * s, baseY - 1.38 * s, x + 0.73 * s, baseY - 1.35 * s, x + 0.72 * s, baseY - 1.5 * s)
  // mane triangles along the neck's back edge
  const nM2 = d === 1 ? 3 : 5
  for (let i = 0; i < nM2; i++) {
    const t = i / Math.max(nM2 - 1, 1)
    const mx2 = x + (0.3 + 0.2 * t) * s
    const my2 = baseY - (0.76 + 0.5 * t) * s
    e += TRI(mx2 - 0.04 * s, my2 + 0.01 * s, mx2 + 0.03 * s, my2 + 0.04 * s, mx2 - 0.07 * s, my2 - 0.06 * s)
  }
  // stripes: curved OPEN bands spanning back edge to belly edge — the lines
  // end ON the body outline, subdividing the flank into colorable bands
  const bodyTop = (u) => -0.86 + 0.75 * u * u
  const bodyBot = (u) => -0.42 + 0.12 * u * u
  const nSt = d === 1 ? 5 : d === 2 ? 7 : 9
  for (let i = 0; i < nSt; i++) {
    const t = (i + 0.5) / nSt
    const u = -0.48 + 0.9 * t
    const u2 = u + 0.06 + 0.03 * (i % 2)
    e += OPEN(
      `M ${r0(x + u * s)} ${r0(baseY + bodyTop(u) * s)} Q ${r0(x + ((u + u2) / 2 - 0.03) * s)} ${r0(baseY + ((bodyTop(u) + bodyBot(u2)) / 2) * s)} ${r0(x + u2 * s)} ${r0(baseY + bodyBot(u2) * s)}`,
    )
  }
  // neck stripes
  if (d >= 2)
    for (let i = 0; i < 3; i++)
      e += POLY([[x + (0.33 + i * 0.09) * s, baseY - (0.82 + i * 0.14) * s], [x + (0.39 + i * 0.09) * s, baseY - (0.84 + i * 0.14) * s], [x + (0.46 + i * 0.07) * s, baseY - (0.7 + i * 0.13) * s], [x + (0.41 + i * 0.07) * s, baseY - (0.68 + i * 0.13) * s]])
  // leg stripes
  if (d === 3) for (const lx of [-0.42, 0.14]) for (let i = 0; i < 2; i++) e += LN(x + (lx - 0.07) * s, baseY - (0.3 + i * 0.12) * s, x + (lx + 0.07) * s, baseY - (0.3 + i * 0.12) * s)
  return flipOut === 1 ? e : mirror(x, e)
}

function hedgehog(x, baseY, s, d, flip = 1) {
  let e = ''
  // quills: triangle fan radiating from the back arc (bases get buried by the body)
  const nQ = d === 1 ? 8 : d === 2 ? 11 : 14
  for (let i = 0; i < nQ; i++) {
    const a = Math.PI * (0.12 + (0.76 * i) / (nQ - 1))
    const bx2 = x - 0.1 * s - Math.cos(a) * 0.4 * s
    const by2 = baseY - 0.42 * s - Math.sin(a) * 0.36 * s
    const tx2 = x - 0.1 * s - Math.cos(a) * 0.68 * s
    const ty2 = baseY - 0.42 * s - Math.sin(a) * 0.62 * s
    e += TRI(bx2 - 0.05 * s, by2 + 0.02 * s, bx2 + 0.05 * s, by2 - 0.02 * s, tx2, ty2)
  }
  // body dome over quill bases
  e += P(`M ${r0(x - 0.62 * s)} ${r0(baseY)} Q ${r0(x - 0.6 * s)} ${r0(baseY - 0.78 * s)} ${r0(x - 0.08 * s)} ${r0(baseY - 0.78 * s)} Q ${r0(x + 0.3 * s)} ${r0(baseY - 0.76 * s)} ${r0(x + 0.46 * s)} ${r0(baseY - 0.4 * s)} Q ${r0(x + 0.56 * s)} ${r0(baseY - 0.18 * s)} ${r0(x + 0.68 * s)} ${r0(baseY - 0.12 * s)} L ${r0(x + 0.62 * s)} ${r0(baseY)} Z`)
  // snout tip + face
  e += C(x + 0.68 * s, baseY - 0.1 * s, 0.045 * s)
  e += eyeSmile(x + 0.42 * s, baseY - 0.32 * s, s)
  e += OPEN(`M ${r0(x + 0.5 * s)} ${r0(baseY - 0.14 * s)} q ${r0(0.05 * s)} ${r0(0.03 * s)} ${r0(0.1 * s)} ${r0(0.01 * s)}`)
  // little feet
  e += E(x - 0.3 * s, baseY, 0.09 * s, 0.045 * s) + E(x + 0.3 * s, baseY, 0.09 * s, 0.045 * s)
  if (d === 3) e += C(x - 0.2 * s, baseY - 0.3 * s, 0.025 * s) + C(x, baseY - 0.4 * s, 0.025 * s)
  return flip === 1 ? e : mirror(x, e)
}

const mushroom = (x, baseY, s, d) =>
  R(x - 0.14 * s, baseY - 0.4 * s, 0.28 * s, 0.4 * s, 0.08 * s) +
  P(`M ${r0(x - 0.5 * s)} ${r0(baseY - 0.38 * s)} a ${r0(0.5 * s)} ${r0(0.42 * s)} 0 0 1 ${r0(s)} 0 Z`) +
  (d >= 2 ? C(x - 0.2 * s, baseY - 0.56 * s, 0.06 * s) + C(x + 0.14 * s, baseY - 0.62 * s, 0.05 * s) : '')

const snail = (x, baseY, s, d) =>
  BLOB(pmap([[-0.5, 0], [-0.3, -0.16], [0.3, -0.2], [0.55, -0.3], [0.6, -0.12], [0.5, 0]], x, baseY, s)) +
  C(x - 0.05 * s, baseY - 0.42 * s, 0.3 * s) +
  OPEN(spiralD(x - 0.05 * s, baseY - 0.42 * s, 0.05 * s, 0.24 * s, 1.8)) +
  LN(x + 0.5 * s, baseY - 0.28 * s, x + 0.56 * s, baseY - 0.46 * s) + C(x + 0.57 * s, baseY - 0.49 * s, 0.035 * s) +
  LN(x + 0.58 * s, baseY - 0.26 * s, x + 0.66 * s, baseY - 0.4 * s) + C(x + 0.67 * s, baseY - 0.43 * s, 0.035 * s) +
  DOT(x + 0.52 * s, baseY - 0.18 * s, 0.02 * s)

// trees
function acacia(x, baseY, s, d) {
  let e = P(`M ${r0(x - 0.08 * s)} ${r0(baseY)} L ${r0(x - 0.03 * s)} ${r0(baseY - 0.9 * s)} L ${r0(x - 0.35 * s)} ${r0(baseY - 1.2 * s)} L ${r0(x - 0.3 * s)} ${r0(baseY - 1.26 * s)} L ${r0(x + 0.02 * s)} ${r0(baseY - 1.0 * s)} L ${r0(x + 0.34 * s)} ${r0(baseY - 1.28 * s)} L ${r0(x + 0.4 * s)} ${r0(baseY - 1.2 * s)} L ${r0(x + 0.06 * s)} ${r0(baseY - 0.9 * s)} L ${r0(x + 0.1 * s)} ${r0(baseY)} Z`)
  e += BLOB(pmap([[-0.9, -1.22], [-0.4, -1.45], [0.3, -1.48], [0.9, -1.3], [0.6, -1.18], [-0.3, -1.14]], x, baseY, s))
  if (d >= 2) e += BLOB(pmap([[-0.5, -1.4], [-0.2, -1.52], [0.1, -1.42]], x, baseY, s))
  return e
}
function bambooGrove(x, baseY, hgt, n, d) {
  let e = ''
  for (let i = 0; i < n; i++) e += bambooStalk(x + i * 120, baseY, hgt * (0.85 + 0.15 * (i % 2)), d)
  return e
}
function gumTree(x, baseY, s, d) {
  let e = P(`M ${r0(x - 0.18 * s)} ${r0(baseY)} Q ${r0(x - 0.15 * s)} ${r0(baseY - 0.9 * s)} ${r0(x - 0.11 * s)} ${r0(baseY - 1.5 * s)} L ${r0(x + 0.13 * s)} ${r0(baseY - 1.5 * s)} Q ${r0(x + 0.16 * s)} ${r0(baseY - 0.8 * s)} ${r0(x + 0.2 * s)} ${r0(baseY)} Z`)
  e += POLY([[x - 0.1 * s, baseY - 1.1 * s], [x - 0.46 * s, baseY - 1.3 * s], [x - 0.42 * s, baseY - 1.38 * s], [x - 0.04 * s, baseY - 1.2 * s]])
  // leafy crown clusters so the tree reads as a tree
  e += BLOB(pmap([[-0.75, -1.3], [-0.45, -1.52], [-0.15, -1.38], [-0.4, -1.2]], x, baseY, s))
  e += BLOB(pmap([[-0.25, -1.5], [0.1, -1.72], [0.45, -1.56], [0.1, -1.38]], x, baseY, s))
  e += BLOB(pmap([[0.1, -1.42], [0.45, -1.5], [0.62, -1.3], [0.3, -1.22]], x, baseY, s))
  for (const [lx, ly, rot] of [[-0.6, -1.26, -40], [0.55, -1.26, 50]])
    e += E(x + lx * s, baseY + ly * s, 0.2 * s, 0.065 * s, { transform: `rotate(${rot} ${r0(x + lx * s)} ${r0(baseY + ly * s)})` })
  if (d >= 2) e += C(x + 0.02 * s, baseY - 0.7 * s, 0.05 * s) + C(x + 0.02 * s, baseY - 0.7 * s, 0.025 * s)
  return e
}
function autumnTree(x, baseY, s, d) {
  let e = P(`M ${r0(x - 0.12 * s)} ${r0(baseY)} Q ${r0(x - 0.1 * s)} ${r0(baseY - 0.5 * s)} ${r0(x - 0.05 * s)} ${r0(baseY - 0.8 * s)} L ${r0(x + 0.07 * s)} ${r0(baseY - 0.8 * s)} Q ${r0(x + 0.12 * s)} ${r0(baseY - 0.45 * s)} ${r0(x + 0.16 * s)} ${r0(baseY)} Z`)
  e += BLOB(pmap([[-0.6, -0.85], [-0.3, -1.25], [0.25, -1.3], [0.62, -0.95], [0.3, -0.72], [-0.3, -0.72]], x, baseY, s))
  if (d >= 2) e += BLOB(pmap([[-0.25, -1.1], [0.1, -1.2], [0.3, -1.0]], x, baseY, s))
  return e
}
const leaf = (x, y, s, rot = 0) =>
  el('g', { transform: `rotate(${rot} ${r0(x)} ${r0(y)})` }, P(`M ${r0(x)} ${r0(y - 0.5 * s)} Q ${r0(x + 0.4 * s)} ${r0(y - 0.1 * s)} ${r0(x)} ${r0(y + 0.5 * s)} Q ${r0(x - 0.4 * s)} ${r0(y - 0.1 * s)} ${r0(x)} ${r0(y - 0.5 * s)} Z`) + LN(x, y - 0.35 * s, x, y + 0.35 * s))

const butterfly = (x, y, s) =>
  E(x, y, 0.1 * s, 0.34 * s) + C(x, y - 0.44 * s, 0.13 * s) +
  E(x - 0.36 * s, y - 0.2 * s, 0.32 * s, 0.22 * s) + E(x + 0.36 * s, y - 0.2 * s, 0.32 * s, 0.22 * s) +
  E(x - 0.28 * s, y + 0.18 * s, 0.24 * s, 0.17 * s) + E(x + 0.28 * s, y + 0.18 * s, 0.24 * s, 0.17 * s)

// ---------------- scenes ----------------

function base(rng, d, v, opts = {}) {
  const ctx = makeCtx()
  const night = opts.night ?? [false, false, false, true, false, false, true][v % 7]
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
    id: 'lion-savanna',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1150, 1210)
      hills(ctx, rng, gy, 2)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      add(ctx, acacia(flip === 1 ? 350 : W - 350, gy + 14, ri(rng, 420, 470), d), [120, gy - 720, 560, 740])
      const ls = ri(rng, 480, 530)
      add(ctx, lion(flip === 1 ? 1100 : W - 1100, gy + 10, ls, d, flip), [1100 - ls * 1.1, gy - ls * 1.5, ls * 2.3, ls * 1.55])
      if (d >= 2) {
        const cx2 = flip === 1 ? 1700 : W - 1700
        add(ctx, lionCub(cx2, gy + 40, 300, d, -flip), [cx2 - 200, gy - 280, 400, 330])
      }
      const nT = d === 1 ? 2 : 4
      for (let i = 0; i < nT; i++) add(ctx, grassTuft(250 + i * (1550 / Math.max(nT - 1, 1)), gy + ri(rng, 120, 200), ri(rng, 60, 90)), null)
      if (d === 3) add(ctx, butterfly(flip === 1 ? 1750 : 300, gy - 500, 110) + rockEl(rng, 700, gy + 180, 80), null)
      return { ...ctx, alt: `A lion${d >= 2 ? ' and cub' : ''} resting under the acacia tree${night ? ' at dusk' : ''}` }
    },
  },
  {
    id: 'elephant-splash',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1130, 1190)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      add(ctx, E(1024, 1330, 720, 170), [304, 1160, 1440, 340]) // water hole
      const flip = v % 2 ? -1 : 1
      const es = ri(rng, 520, 570)
      add(ctx, elephant(flip === 1 ? 900 : W - 900, gy + 60, es, d, flip), [900 - es, gy + 60 - es * 1.6, es * 2.2, es * 1.7])
      if (d >= 2) {
        const bs = es * 0.5
        const bx = flip === 1 ? 1640 : W - 1640
        add(ctx, elephant(bx, gy + 80, bs, 1, -flip), [bx - bs, gy + 80 - bs * 1.6, bs * 2.2, bs * 1.7])
      }
      // birds
      const nB = d === 1 ? 1 : 2
      for (let i = 0; i < nB; i++) {
        const bx2 = 500 + i * 900
        add(ctx, OPEN(`M ${r0(bx2 - 40)} ${r0(560 + i * 80)} q 20 -28 40 0`) + OPEN(`M ${r0(bx2)} ${r0(560 + i * 80)} q 20 -28 40 0`), null)
      }
      add(ctx, acacia(flip === 1 ? 1800 : 250, gy + 10, 300, Math.min(d, 2)), [1620, gy - 470, 360, 490])
      if (d === 3) add(ctx, CURVE([[600, 1360], [850, 1400], [1100, 1360]]) + fish(1350, 1330, 100, flip) + grassTuft(250, gy + 140, 80), null)
      return { ...ctx, alt: `An elephant${d >= 2 ? ' and calf' : ''} spraying water at the water hole` }
    },
  },
  {
    id: 'giraffe-treetops',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v, { skyMax: 360 })
      const gy = ri(rng, 1180, 1240)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      const tx = flip === 1 ? 420 : W - 420
      add(ctx, acacia(tx, gy + 12, ri(rng, 500, 560), d), [tx - 520, gy - 900, 1040, 920])
      const gs = ri(rng, 560, 610)
      const gx = flip === 1 ? 1250 : W - 1250
      add(ctx, giraffe(gx, gy + 10, gs, d, -flip), [gx - gs * 0.9, gy - gs * 1.9, gs * 1.8, gs * 1.95])
      if (d >= 2) {
        const g2 = gs * 0.55
        const gx2 = flip === 1 ? 1780 : W - 1780
        add(ctx, giraffe(gx2, gy + 30, g2, 1, -flip), [gx2 - g2 * 0.9, gy + 30 - g2 * 1.9, g2 * 1.8, g2 * 1.95])
      }
      const nT = d === 1 ? 2 : 3
      for (let i = 0; i < nT; i++) add(ctx, grassTuft(600 + i * 400, gy + ri(rng, 130, 200), 75), null)
      if (d === 3) add(ctx, butterfly(gx - 400 * flip, gy - 900, 100) + flowerEl(900, gy + 200, 55), null)
      return { ...ctx, alt: `A giraffe${d >= 2 ? ' and calf' : ''} nibbling the treetops${night ? ' at dusk' : ''}` }
    },
  },
  {
    id: 'panda-bamboo',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1170, 1230)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      // bamboo grove backdrop
      const bx = flip === 1 ? 1500 : 250
      add(ctx, bambooGrove(bx, gy + 20, ri(rng, 820, 920), d === 1 ? 3 : 4, d), [bx - 60, gy - 950, d === 1 ? 380 : 500, 980])
      const ps = ri(rng, 540, 590)
      const px = flip === 1 ? 750 : W - 750
      add(ctx, panda(px, gy + 20, ps, d, flip), [px - 0.7 * ps, gy + 20 - 1.2 * ps, 1.5 * ps, 1.25 * ps])
      if (d >= 2) add(ctx, panda(px + flip * 680, gy + 60, ps * 0.5, 1, -flip), [px + flip * 680 - 0.4 * ps, gy + 60 - 0.65 * ps, 0.9 * ps, 0.7 * ps])
      if (d === 3) add(ctx, butterfly(px - flip * 420, gy - 760, 110) + rockEl(rng, 300, gy + 170, 85) + grassTuft(1800, gy + 150, 70), null)
      return { ...ctx, alt: `A panda${d >= 2 ? ' and cub' : ''} munching bamboo in the grove` }
    },
  },
  {
    id: 'penguin-ice',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v, { night: v % 3 === 0 })
      const gy = 1060
      // iceberg backdrop
      add(ctx, POLY([[150, gy], [420, 540], [700, gy]]) + POLY([[560, gy], [880, 700], [1180, gy]]), [150, 540, 1030, gy - 540])
      ground(ctx, rng, gy)
      add(ctx, E(1024, 1300, 800, 190), [224, 1110, 1600, 380]) // sea
      // ice floes
      const nF = d === 1 ? 2 : 3
      const floes = [[560, 1270, 260], [1180, 1330, 300], [1680, 1250, 220]]
      for (let i = 0; i < nF; i++) {
        const [fx2, fy2, fw] = floes[i]
        add(ctx, POLY([[fx2 - fw, fy2], [fx2 - fw * 0.6, fy2 - 44], [fx2 + fw * 0.5, fy2 - 40], [fx2 + fw, fy2], [fx2 + fw * 0.5, fy2 + 36], [fx2 - fw * 0.5, fy2 + 40]]), [fx2 - fw, fy2 - 44, fw * 2, 84])
      }
      const flip = v % 2 ? -1 : 1
      const ps = ri(rng, 420, 470)
      add(ctx, penguin(1180, 1300, ps, d, flip), [1180 - 0.55 * ps, 1300 - ps, 1.1 * ps, 1.05 * ps])
      add(ctx, penguin(560, 1240, ps * 0.6, Math.min(d, 2), -flip), [560 - 0.35 * ps, 1240 - 0.62 * ps, 0.7 * ps, 0.66 * ps])
      if (d >= 2) add(ctx, penguin(1680, 1225, ps * 0.45, 1, flip), null)
      if (d >= 2) add(ctx, fish(850, 1390, 110, flip, 14), null)
      if (d === 3) add(ctx, CURVE([[400, 1420], [700, 1460], [1000, 1420]]) + starEl(1800, 500, 34), null)
      return { ...ctx, alt: `A penguin family on drifting ice floes${night ? ' under the stars' : ''}` }
    },
  },
  {
    id: 'owl-night',
    build(rng, d, v) {
      const { ctx } = base(rng, d, v, { night: true, skyMax: 340 })
      const flip = v % 2 ? -1 : 1
      // big tree with a hollow
      const tx = flip === 1 ? 700 : W - 700
      const ts = ri(rng, 440, 480)
      add(ctx, autumnTree(tx, 1270, ts * 1.9, d), [tx - ts * 1.25, 1270 - ts * 2.6, ts * 2.5, ts * 2.7])
      add(ctx, E(tx + 0.05 * ts, 900, 0.42 * ts, 0.5 * ts) + E(tx + 0.05 * ts, 900, 0.3 * ts, 0.38 * ts), null) // hollow
      add(ctx, owl(tx + 0.05 * ts, 905, 0.52 * ts, d), null)
      // parent owl on a sturdy side branch below the crown
      const ox = tx + flip * 1.05 * ts
      add(ctx, POLY([[tx + flip * 0.1 * ts, 1070], [ox + flip * 0.35 * ts, 1035], [ox + flip * 0.35 * ts, 1075], [tx + flip * 0.1 * ts, 1110]]), null)
      add(ctx, CURVE([[ox + flip * 0.3 * ts, 1045], [ox + flip * 0.5 * ts, 990], [ox + flip * 0.6 * ts, 960]]), null)
      add(ctx, owl(ox, 880, 0.62 * ts, d), [ox - 0.45 * ts, 700, 0.9 * ts, 400])
      const gy = ri(rng, 1230, 1270)
      ground(ctx, rng, gy)
      if (d >= 2) add(ctx, mushroom(flip === 1 ? 1500 : 550, gy + 120, 160, d) + mushroom(flip === 1 ? 1700 : 350, gy + 160, 110, d), [1400, gy - 60, 420, 240])
      if (d === 3) add(ctx, leaf(400, gy + 180, 90, 30) + leaf(1200, gy + 220, 80, -20) + snail(1850, gy + 190, 130, d), null)
      return { ...ctx, alt: 'An owl family: one in the tree hollow, one keeping watch on a branch' }
    },
  },
  {
    id: 'fox-autumn',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1160, 1220)
      hills(ctx, rng, gy, 2)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      add(ctx, autumnTree(flip === 1 ? 350 : W - 350, gy + 14, ri(rng, 520, 580), d), [80, gy - 820, 560, 840])
      const fs = ri(rng, 520, 570)
      const fx = flip === 1 ? 1150 : W - 1150
      add(ctx, fox(fx, gy + 10, fs, d, flip), [fx - fs * 1.1, gy - fs * 1.25, fs * 1.9, fs * 1.3])
      // leaf piles + falling leaves
      add(ctx, P(`M ${r0(1650 - 240)} ${r0(gy + 160)} Q 1650 ${r0(gy - 20)} ${r0(1650 + 240)} ${r0(gy + 160)} Z`), [1410, gy - 20, 480, 190])
      const nL = d === 1 ? 3 : d === 2 ? 5 : 8
      for (let i = 0; i < nL; i++) add(ctx, leaf(300 + ((W - 500) * i) / Math.max(nL - 1, 1), 520 + (i % 3) * 160, ri(rng, 60, 85), ri(rng, -40, 40)), null)
      if (d >= 2) add(ctx, mushroom(flip === 1 ? 700 : W - 700, gy + 150, 130, d), null)
      if (d === 3) add(ctx, snail(500, gy + 200, 120, d) + grassTuft(1900, gy + 150, 70), null)
      return { ...ctx, alt: `A fox with a grand bushy tail among falling autumn leaves${night ? ' at dusk' : ''}` }
    },
  },
  {
    id: 'bear-waterfall',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const flip = v % 2 ? -1 : 1
      // cliff + waterfall
      const cx2 = flip === 1 ? 420 : W - 420
      add(ctx, POLY([[flip === 1 ? 0 : W, 560], [cx2, 600], [cx2 + flip * 60, 780], [cx2 - flip * 40, 1000], [flip === 1 ? 0 : W, 1050]]), [flip === 1 ? 0 : W - 460, 560, 460, 490])
      const wx = cx2 + flip * 10
      add(ctx, CURVE([[wx - 70, 620], [wx - 80, 820], [wx - 60, 1060]]) + CURVE([[wx + 60, 630], [wx + 70, 830], [wx + 90, 1060]]), null)
      add(ctx, cloudEl(wx, 1090, 130, 4), null) // splash
      const gy = 1120
      ground(ctx, rng, gy)
      add(ctx, E(1024, 1330, 780, 180), [244, 1150, 1560, 360]) // river pool
      const bs = ri(rng, 540, 590)
      const bx = flip === 1 ? 1250 : W - 1250
      add(ctx, bear(bx, 1280, bs, d, -flip), [bx - bs, 1280 - bs * 1.3, bs * 2, bs * 1.35])
      // leaping fish
      add(ctx, fish(bx - flip * 520, 1180, 150, flip, -30), [bx - flip * 520 - 120, 1080, 240, 180])
      if (d >= 2) add(ctx, fish(bx + flip * 480, 1340, 110, -flip, 12), null)
      add(ctx, rockEl(rng, 300, 1400, 90) + rockEl(rng, 1800, 1420, 80), null)
      if (d === 3) add(ctx, CURVE([[600, 1420], [900, 1460], [1200, 1420]]) + grassTuft(1900, 1200, 75), null)
      return { ...ctx, alt: 'A bear catching a leaping fish below the waterfall' }
    },
  },
  {
    id: 'monkey-vines',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v, { skyMax: 320 })
      const flip = v % 2 ? -1 : 1
      // jungle canopy band across the top
      add(ctx, BLOB([[0, 180], [500, 290], [1024, 220], [1550, 300], [W, 190], [W, 0], [0, 0]]), [0, 0, W, 300])
      // big side bushes frame the middle
      add(ctx, BLOB(pmap([[-1, 0], [-0.6, -0.7], [0, -1], [0.5, -0.6], [0.9, -0.1], [1, 0]], 150, 1290, 330)), [0, 960, 480, 340])
      add(ctx, BLOB(pmap([[-1, 0], [-0.5, -0.8], [0.1, -1], [0.6, -0.55], [1, 0]], W - 160, 1290, 350)), [W - 510, 940, 510, 360])
      // hanging vines
      const vineX = [450, 1024, 1600]
      for (const [i, vx2] of vineX.entries()) {
        add(ctx, CURVE([[vx2, 190], [vx2 + 30 * (i % 2 ? -1 : 1), 480], [vx2, 760 + i * 40]]), null)
        if (d >= 2) add(ctx, leaf(vx2 + 20, 400 + i * 100, 70, 40), null)
      }
      // monkeys on the vines
      const ms = ri(rng, 410, 450)
      add(ctx, monkey(vineX[1], 760 + 40, ms, d, flip), [vineX[1] - 0.7 * ms, 800 - 0.1 * ms, 1.4 * ms, 1.5 * ms])
      if (d >= 2) add(ctx, monkey(vineX[0], 790, ms * 0.78, Math.min(d, 2), -flip), [vineX[0] - 0.55 * ms, 790, 1.1 * ms, 1.2 * ms])
      const gy = ri(rng, 1240, 1280)
      ground(ctx, rng, gy)
      // jungle floor plants
      add(ctx, grassTuft(300, gy + 140, 95) + grassTuft(900, gy + 180, 85) + grassTuft(1600, gy + 150, 90), null)
      if (d >= 2) add(ctx, flowerEl(650, gy + 200, 60) + flowerEl(1850, gy + 190, 55), null)
      if (d === 3) add(ctx, butterfly(1750, 600, 110) + mushroom(150, gy + 180, 110, d), null)
      return { ...ctx, alt: `${d >= 2 ? 'Two monkeys swing' : 'A monkey swings'} from jungle vines with a banana` }
    },
  },
  {
    id: 'koala-gum',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1220, 1260)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      const tx = flip === 1 ? 850 : W - 850
      const ts = ri(rng, 520, 570)
      add(ctx, gumTree(tx, gy + 14, ts, d), [tx - 0.55 * ts, gy - 1.7 * ts, 1.1 * ts, 1.75 * ts])
      const ks = ri(rng, 400, 440)
      add(ctx, koala(tx + flip * 0.38 * ks, tx, gy - 0.72 * ts, ks, d, flip), [tx - 0.3 * ks, gy - 0.72 * ts - 0.9 * ks, 1.2 * ks, 1.6 * ks])
      if (d >= 2) add(ctx, koala(tx - flip * 0.34 * ks, tx, gy - 0.32 * ts, ks * 0.6, 1, -flip), null)
      const nT = d === 1 ? 2 : 3
      for (let i = 0; i < nT; i++) add(ctx, grassTuft(300 + i * 700, gy + ri(rng, 130, 190), 80), null)
      if (d === 3) add(ctx, butterfly(flip === 1 ? 1650 : 400, gy - 800, 100) + rockEl(rng, 1750, gy + 170, 85) + flowerEl(500, gy + 210, 55), null)
      return { ...ctx, alt: `A koala${d >= 2 ? ' and joey' : ''} hugging the gum tree${night ? ' in the moonlight' : ''}` }
    },
  },
  {
    id: 'zebra-waterhole',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1140, 1200)
      hills(ctx, rng, gy, 2)
      ground(ctx, rng, gy)
      add(ctx, E(1024, 1340, 700, 160), [324, 1180, 1400, 320])
      const flip = v % 2 ? -1 : 1
      const zs = ri(rng, 500, 550)
      const zx = flip === 1 ? 900 : W - 900
      add(ctx, zebra(zx, gy + 40, zs, d, flip), [zx - zs * 0.9, gy + 40 - zs * 1.45, zs * 2.1, zs * 1.5])
      if (d >= 2) {
        const z2 = zs * 0.55
        const zx2 = flip === 1 ? 1680 : W - 1680
        add(ctx, zebra(zx2, gy + 70, z2, Math.min(d, 2), -flip), [zx2 - z2 * 0.9, gy + 70 - z2 * 1.45, z2 * 2.1, z2 * 1.5])
      }
      add(ctx, acacia(flip === 1 ? 280 : W - 280, gy + 10, ri(rng, 340, 380), Math.min(d, 2)), [80, gy - 580, 420, 600])
      if (d >= 2) add(ctx, CURVE([[600, 1360], [850, 1400], [1100, 1370]]), null)
      if (d === 3) add(ctx, butterfly(1750, 560, 100) + grassTuft(1500, gy + 130, 80) + rockEl(rng, 450, gy + 190, 70), null)
      return { ...ctx, alt: `A zebra${d >= 2 ? ' and foal' : ''} drinking at the water hole${night ? ' at dusk' : ''}` }
    },
  },
  {
    id: 'hedgehog-garden',
    build(rng, d, v) {
      const { ctx, night } = base(rng, d, v)
      const gy = ri(rng, 1150, 1210)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      const hs = ri(rng, 540, 590)
      const hx = flip === 1 ? 950 : W - 950
      add(ctx, hedgehog(hx, gy + 60, hs, d, flip), [hx - 0.85 * hs, gy + 60 - 1.15 * hs, 1.7 * hs, 1.2 * hs])
      add(ctx, mushroom(hx - flip * 620, gy + 90, ri(rng, 200, 240), d), [hx - flip * 620 - 150, gy - 200, 300, 300])
      if (d >= 2) add(ctx, mushroom(hx - flip * 850, gy + 130, 140, d), null)
      add(ctx, snail(hx + flip * 620, gy + 140, ri(rng, 180, 210), d), [hx + flip * 620 - 150, gy - 40, 300, 190])
      add(ctx, fenceRun(flip === 1 ? 150 : 1500, gy - 60, 380, 4), [140, gy - 250, 400, 200])
      const nFl = d === 1 ? 2 : d === 2 ? 4 : 6
      for (let i = 0; i < nFl; i++) add(ctx, flowerEl(250 + i * (1550 / Math.max(nFl - 1, 1)), gy + ri(rng, 120, 200), ri(rng, 50, 65)), null)
      if (d === 3) add(ctx, butterfly(hx, gy - 760, 110) + leaf(400, gy + 220, 80, 24), null)
      return { ...ctx, alt: 'A hedgehog meeting a snail among garden mushrooms and flowers' }
    },
  },
]

export default {
  id: 'animals',
  contentVersion: '2026.12.3',
  geoMotifs: ['paw', 'butterfly', 'apple', 'flower', 'sun', 'heart'],
  scenes: SCENES,
}
