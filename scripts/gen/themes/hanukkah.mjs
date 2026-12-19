// Hanukkah — scene module. Warm domestic scenes: menorah lighting, dreidel
// games, latkes, sufganiyot, family table. Respectful, cozy, no caricature.

import {
  W, H, el, makeCtx, add, sky, hills, ground, ri, rf, pick, chance,
  C, E, R, P, POLY, LN, OPEN, TRI, DOT, BLOB, CURVE, pmap, curveD,
  halfDiscRow, triRow, starEl, moonEl, cloudEl, spiralD, grassTuft, rockEl, fenceRun,
} from '../lib.mjs'

const r0 = Math.round

// ---------------- figures ----------------

/** Star of David: two overlapping triangles (closed shapes may overlap) */
function starOfDavid(x, y, s, extra = {}) {
  return (
    TRI(x - s, y + s * 0.58, x + s, y + s * 0.58, x, y - s * 1.15, extra) +
    TRI(x - s, y - s * 0.58, x + s, y - s * 0.58, x, y + s * 1.15, extra)
  )
}

/** candle flame: teardrop */
function flame(x, y, s) {
  return P(`M ${r0(x)} ${r0(y - s)} Q ${r0(x + s * 0.55)} ${r0(y - s * 0.25)} ${r0(x)} ${r0(y + s * 0.45)} Q ${r0(x - s * 0.55)} ${r0(y - s * 0.25)} ${r0(x)} ${r0(y - s)} Z`)
}

/**
 * Hanukkiah (nine-branched menorah). `lit` = number of lit candles besides the
 * shamash (0..8). Curved arms nest without crossing.
 */
function menorah(x, baseY, s, d, lit = 8) {
  let e = ''
  // base + stem
  e += E(x, baseY, s * 0.42, s * 0.08)
  e += R(x - s * 0.05, baseY - s * 0.75, s * 0.1, s * 0.72)
  if (d >= 2) e += E(x, baseY - s * 0.4, s * 0.14, s * 0.05)
  // arms: 4 nested U curves (open strokes, concentric so they never cross)
  const armTop = baseY - s * 0.78
  for (let i = 1; i <= 4; i++) {
    const w2 = s * 0.14 * i
    const dip = s * (0.18 + 0.1 * i)
    e += OPEN(`M ${r0(x - w2)} ${r0(armTop - s * 0.22)} Q ${r0(x - w2)} ${r0(armTop + dip)} ${r0(x)} ${r0(armTop + dip)} Q ${r0(x + w2)} ${r0(armTop + dip)} ${r0(x + w2)} ${r0(armTop - s * 0.22)}`)
  }
  // candle cups + candles: 9 positions (shamash center, taller)
  for (let i = -4; i <= 4; i++) {
    const cx2 = x + i * s * 0.14
    const topY = i === 0 ? armTop - s * 0.52 : armTop - s * 0.22
    e += R(cx2 - s * 0.035, topY - s * 0.26, s * 0.07, s * 0.26, 4)
    e += E(cx2, topY, s * 0.055, s * 0.025)
    if (d === 3) e += LN(cx2 - s * 0.035, topY - s * 0.13, cx2 + s * 0.035, topY - s * 0.13)
    // shamash always lit; then the first `lit` candles from the right, wrapping left
    const on = i === 0 || (i > 0 && i <= Math.min(lit, 4)) || (i < 0 && -i <= Math.max(0, lit - 4))
    if (on) e += flame(cx2, topY - s * 0.33, s * 0.075)
  }
  return e
}

/** dreidel with star decoration; a = tilt degrees */
function dreidel(x, y, s, d, a = 0) {
  let e = ''
  e += R(x - s * 0.09, y - s * 0.78, s * 0.18, s * 0.22, 6) // handle
  e += R(x - s * 0.42, y - s * 0.56, s * 0.84, s * 0.72, 14) // body
  e += POLY([[x - s * 0.42, y + s * 0.16], [x + s * 0.42, y + s * 0.16], [x, y + s * 0.62]]) // point
  e += starOfDavid(x, y - s * 0.2, s * 0.2)
  if (d >= 2) e += LN(x - s * 0.42, y + s * 0.02, x + s * 0.42, y + s * 0.02)
  if (d === 3) e += DOT(x - s * 0.3, y - s * 0.44, s * 0.03) + DOT(x + s * 0.3, y - s * 0.44, s * 0.03)
  return a ? el('g', { transform: `rotate(${a} ${r0(x)} ${r0(y)})` }, e) : e
}

/** gelt: a short stack of coins plus loose ones */
function gelt(x, baseY, s, d) {
  let e = ''
  for (let i = 0; i < 3; i++) e += E(x, baseY - s * 0.09 - i * s * 0.16, s * 0.4, s * 0.09)
  e += C(x + s * 0.62, baseY - s * 0.2, s * 0.2)
  if (d >= 2) e += starOfDavid(x + s * 0.62, baseY - s * 0.2, s * 0.08)
  if (d === 3) e += C(x - s * 0.66, baseY - s * 0.14, s * 0.14)
  return e
}

/** wrapped gift with ribbon + bow */
function gift(x, baseY, s, d) {
  let e = R(x - s / 2, baseY - s * 0.8, s, s * 0.8, 10) + R(x - s * 0.08, baseY - s * 0.8, s * 0.16, s * 0.8)
  e += R(x - s * 0.56, baseY - s * 0.95, s * 1.12, s * 0.16, 8)
  e += C(x - s * 0.12, baseY - s * 1.04, s * 0.1) + C(x + s * 0.12, baseY - s * 1.04, s * 0.1)
  if (d === 3) e += starOfDavid(x - s * 0.28, baseY - s * 0.4, s * 0.1) + starOfDavid(x + s * 0.28, baseY - s * 0.45, s * 0.1)
  return e
}

/** sufganiyah (round jelly donut) with jam dot and sugar dots */
function donut(x, y, s, d) {
  let e = E(x, y, s, s * 0.78)
  e += E(x - s * 0.15, y - s * 0.3, s * 0.3, s * 0.16) // shine
  if (d >= 2) e += C(x, y - s * 0.68, s * 0.14) // jam dollop on top
  if (d === 3) e += DOT(x - s * 0.4, y + s * 0.1, s * 0.04) + DOT(x + s * 0.35, y - s * 0.05, s * 0.04) + DOT(x, y + 0.3 * s, s * 0.04)
  return e
}

/** frying pan with latkes */
function pan(x, y, s, d, flip = 1) {
  let e = E(x, y, s, s * 0.3)
  e += E(x, y - s * 0.06, s * 0.82, s * 0.22)
  e += R(x + s * 0.95 * flip, y - s * 0.07, s * 0.7 * flip < 0 ? -s * 0.7 : s * 0.7, s * 0.14, 8, flip === -1 ? { transform: `translate(${r0(-s * 0.7)} 0)` } : {})
  const n = d === 1 ? 2 : 3
  for (let i = 0; i < n; i++) {
    const lx = x - s * 0.4 + (i * s * 0.8) / Math.max(1, n - 1)
    e += E(lx, y - s * 0.08, s * 0.2, s * 0.09)
    if (d === 3) e += OPEN(`M ${r0(lx - s * 0.1)} ${r0(y - s * 0.1)} q ${r0(s * 0.1)} ${r0(-s * 0.05)} ${r0(s * 0.2)} 0`)
  }
  return e
}

/** kid in sweater; poses: stand | wave | hold | raise */
function child(x, baseY, s, d, { pose = 'stand', flip = 1, kippah = false } = {}) {
  const u = (pts) => pmap(pts, x, baseY, s, flip)
  let e = ''
  e += E(x - s * 0.15 * flip, baseY - s * 0.04, s * 0.11, s * 0.06) + E(x + s * 0.17 * flip, baseY - s * 0.04, s * 0.11, s * 0.06)
  e += R(x - s * 0.2, baseY - s * 0.36, s * 0.15, s * 0.32, 10) + R(x + s * 0.05, baseY - s * 0.36, s * 0.15, s * 0.32, 10)
  e += BLOB(u([[-0.3, -0.34], [-0.32, -0.66], [-0.18, -0.76], [0.18, -0.76], [0.32, -0.66], [0.3, -0.34]]))
  if (d >= 2) e += OPEN(`M ${r0(x - s * 0.29)} ${r0(baseY - s * 0.38)} q ${r0(s * 0.29)} ${r0(s * 0.09)} ${r0(s * 0.58)} 0`) + starOfDavid(x, baseY - s * 0.56, s * 0.1)
  const sh = baseY - s * 0.7
  if (pose === 'wave') {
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
    e += BLOB(u([[-0.22, -0.7], [-0.4, -0.46], [-0.33, -0.4], [-0.12, -0.64]])) + C(x - s * 0.39 * flip, sh + s * 0.28, s * 0.085)
  }
  const hy = baseY - s * 0.97
  e += C(x, hy, s * 0.24)
  e += P(`M ${r0(x - s * 0.24)} ${r0(hy - s * 0.05)} a ${r0(s * 0.24)} ${r0(s * 0.24)} 0 0 1 ${r0(s * 0.48)} 0 Z`)
  if (kippah) e += P(`M ${r0(x - s * 0.12)} ${r0(hy - s * 0.21)} a ${r0(s * 0.13)} ${r0(s * 0.1)} 0 0 1 ${r0(s * 0.24)} 0 Z`)
  e += DOT(x - s * 0.085 * flip, hy, s * 0.025) + DOT(x + s * 0.085 * flip, hy, s * 0.025)
  e += OPEN(`M ${r0(x - s * 0.07)} ${r0(hy + s * 0.1)} q ${r0(s * 0.07)} ${r0(s * 0.055)} ${r0(s * 0.14)} 0`)
  if (d === 3) e += C(x - s * 0.165 * flip, hy + s * 0.06, s * 0.035) + C(x + s * 0.165 * flip, hy + s * 0.06, s * 0.035)
  return e
}

/** interior room shell with optional rug */
function room(ctx, rug = false, d = 1) {
  add(ctx, R(70, 70, W - 140, H - 140, 26), [70, 70, W - 140, H - 140])
  if (rug) {
    add(ctx, E(1024, 1250, 760, 200), [264, 1050, 1520, 400])
    add(ctx, E(1024, 1250, 600, 150), null)
    if (d === 3) add(ctx, E(1024, 1250, 440, 105), null)
  }
}

/** window with night sky, stars, optional snow */
function nightWindow(ctx, x, y, w, h, d, { snow = true } = {}) {
  add(ctx, R(x - 26, y - 26, w + 52, h + 52, 12) + R(x, y, w, h), [x - 26, y - 26, w + 52, h + 52])
  add(ctx, LN(x + w / 2, y, x + w / 2, y + h) + LN(x, y + h / 2, x + w, y + h / 2), null)
  add(ctx, moonEl(x + w * 0.76, y + h * 0.22, h * 0.1) + starEl(x + w * 0.3, y + h * 0.18, h * 0.045), null)
  if (d >= 2) add(ctx, starEl(x + w * 0.56, y + h * 0.34, h * 0.04), null)
  if (snow) {
    const n = d === 1 ? 4 : d === 2 ? 7 : 10
    for (let i = 0; i < n; i++) add(ctx, C(x + 40 + ((i * 97) % (w - 80)), y + 40 + ((i * 161) % (h - 80)), 9), null)
  }
}

// ---------------- scenes ----------------

const SCENES = [
  {
    id: 'menorah-window',
    build(rng, d, v) {
      const ctx = makeCtx()
      room(ctx)
      nightWindow(ctx, 560, 190, 940, 660, d)
      // curtains
      add(ctx, BLOB([[500, 150], [610, 420], [545, 640], [585, 890], [470, 880], [460, 250]]), null)
      add(ctx, BLOB([[1560, 150], [1450, 420], [1515, 640], [1475, 890], [1590, 880], [1600, 250]]), null)
      // sill table with the menorah
      add(ctx, R(430, 900, 1200, 70, 12) + R(520, 970, 90, 420) + R(1450, 970, 90, 420), [410, 880, 1240, 520])
      const lit = Math.min(8, v + 2)
      add(ctx, menorah(1024, 892, ri(rng, 480, 520), d, lit), [664, 310, 720, 600])
      const flip = v % 2 ? -1 : 1
      const kx = flip === 1 ? 1760 : 290
      add(ctx, child(kx, H - 110, 440, d, { pose: 'wave', flip: -flip, kippah: v % 3 === 0 }), [kx - 250, H - 790, 500, 700])
      if (d >= 2) {
        const cx2 = flip === 1 ? 300 : 1750
        add(ctx, BLOB(pmap([[-0.5, 0], [-0.52, -0.4], [-0.15, -0.62], [0.3, -0.5], [0.42, -0.05]], cx2, H - 110, 300)), [cx2 - 170, H - 330, 340, 230])
        add(ctx, C(cx2 + 105, H - 285, 92) + TRI(cx2 + 45, H - 350, cx2 + 90, H - 373, cx2 + 54, H - 410) + TRI(cx2 + 126, H - 373, cx2 + 168, H - 354, cx2 + 159, H - 410), null)
        add(ctx, DOT(cx2 + 82, H - 292, 10) + DOT(cx2 + 131, H - 292, 10), null)
      }
      if (d === 3) add(ctx, starOfDavid(260, 300, 70) + starOfDavid(1800, 340, 60), null)
      return { ...ctx, alt: `A menorah with ${lit} candles glowing in the window on a snowy night` }
    },
  },
  {
    id: 'dreidel-game',
    build(rng, d, v) {
      const ctx = makeCtx()
      room(ctx, true, d)
      const flip = v % 2 ? -1 : 1
      // big spinning dreidel in the middle of the rug
      add(ctx, dreidel(1024, 1150, ri(rng, 380, 420), d, flip * 14), [800, 830, 450, 560])
      if (d >= 2) add(ctx, OPEN(`M ${r0(1024 - 300)} ${r0(1400)} q 300 70 600 0`), null)
      // two kids kneeling at the rug edge
      add(ctx, child(480, 1420, 430, d, { pose: 'hold', flip: 1, kippah: v % 2 === 0 }), [480 - 240, 1420 - 670, 480, 690])
      add(ctx, child(1570, 1420, 430, d, { pose: 'wave', flip: -1 }), [1570 - 240, 1420 - 670, 480, 690])
      // gelt pots
      add(ctx, gelt(760, 1440, 150, d) + gelt(1310, 1455, 130, d), null)
      // garland of stars across the top
      add(ctx, OPEN(`M 170 260 Q 1024 360 ${r0(W - 170)} 260`), null)
      const gn = d === 1 ? 3 : d === 2 ? 4 : 5
      for (let i = 0; i < gn; i++) {
        const t = (i + 0.5) / gn
        add(ctx, starOfDavid(170 + (W - 340) * t, 300 + 380 * t * (1 - t), 60), null)
      }
      ctx.boxes.push([150, 220, W - 300, 280])
      if (d === 3) add(ctx, dreidel(290, 1050, 160, 1, -18) + dreidel(1790, 1080, 150, 1, 22), null)
      return { ...ctx, alt: 'Two children watch a big dreidel spin on the rug, gelt coins ready' }
    },
  },
  {
    id: 'latke-kitchen',
    build(rng, d, v) {
      const ctx = makeCtx()
      room(ctx)
      const flip = v % 2 ? -1 : 1
      // stove
      const sx = 1024 + flip * 330
      add(ctx, R(sx - 330, 620, 660, 720, 16), [sx - 350, 600, 700, 760])
      add(ctx, R(sx - 270, 900, 540, 360, 12) + OPEN(`M ${r0(sx - 210)} ${r0(980)} Q ${r0(sx)} ${r0(930)} ${r0(sx + 210)} ${r0(980)}`), null)
      add(ctx, C(sx - 180, 760, 40) + C(sx - 60, 760, 40) + C(sx + 60, 760, 40) + C(sx + 180, 760, 40), null)
      add(ctx, LN(sx - 330, 680, sx + 330, 680), null)
      // pan on the stove with steam
      add(ctx, pan(sx, 650, ri(rng, 260, 300), d, flip), [sx - 320, 540, 640, 160])
      add(ctx, OPEN(spiralD(sx - 80, 480, 10, 44, 1.5)), null)
      if (d >= 2) add(ctx, OPEN(spiralD(sx + 90, 450, 9, 38, 1.4)), null)
      // kid helper holding a plate
      const kx = sx - flip * 760
      add(ctx, child(kx, H - 110, 470, d, { pose: 'hold', flip, kippah: v % 3 === 1 }), [kx - 260, H - 840, 520, 740])
      add(ctx, E(kx + flip * 230, H - 110 - 470 * 0.56, 150, 40), null)
      if (d >= 2) add(ctx, E(kx + flip * 200, H - 110 - 470 * 0.62, 55, 24) + E(kx + flip * 280, H - 110 - 470 * 0.6, 50, 22), null)
      // shelf with jars and a window
      nightWindow(ctx, flip === 1 ? 260 : 1460, 200, 330, 330, Math.min(d, 2), { snow: false })
      if (d === 3) {
        const shx = flip === 1 ? 1500 : 300
        add(ctx, LN(shx - 240, 420, shx + 240, 420) + R(shx - 190, 300, 110, 120, 10) + R(shx - 10, 280, 100, 140, 10) + E(shx + 160, 350, 55, 70), null)
      }
      return { ...ctx, alt: 'Frying golden latkes at the stove while a helper holds the plate' }
    },
  },
  {
    id: 'sufganiyot-platter',
    build(rng, d, v) {
      const ctx = makeCtx()
      room(ctx)
      // table
      const gy = 1340
      add(ctx, R(300, gy - 420, 1460, 95, 14) + R(420, gy - 325, 95, 325) + R(1550, gy - 325, 95, 325), [280, gy - 440, 1500, 450])
      if (d === 3) add(ctx, halfDiscRow(320, gy - 420, 1420, 10, 1), null)
      // tiered platter of donuts
      const px = 1024 + (v % 2 ? -140 : 140)
      add(ctx, E(px, gy - 450, 430, 55), null)
      const n1 = d === 1 ? 3 : 4
      for (let i = 0; i < n1; i++) add(ctx, donut(px - 300 + (600 * i) / (n1 - 1), gy - 540, 115, d), null)
      add(ctx, R(px - 60, gy - 680, 120, 90) + E(px, gy - 690, 260, 45), [px - 460, gy - 1000, 920, 580])
      const n2 = d === 1 ? 2 : 3
      for (let i = 0; i < n2; i++) add(ctx, donut(px - 170 + (340 * i) / Math.max(1, n2 - 1), gy - 770, 100, d), null)
      if (d >= 2) add(ctx, donut(px, gy - 920, 95, d) + R(px - 40, gy - 840, 80, 60), null)
      // jam jar + teapot
      const jx = px - (v % 2 ? -1 : 1) * 640
      add(ctx, R(jx - 90, gy - 580, 180, 160, 16) + R(jx - 100, gy - 610, 200, 40, 10) + (d >= 2 ? C(jx, gy - 500, 40) : ''), [jx - 120, gy - 630, 240, 220])
      const tx = px + (v % 2 ? -1 : 1) * 560
      add(ctx, E(tx, gy - 500, 150, 110) + R(tx - 40, gy - 650, 80, 50, 10) + E(tx, gy - 660, 28, 14), [tx - 180, gy - 680, 360, 290])
      add(ctx, OPEN(`M ${r0(tx - 150)} ${r0(gy - 540)} Q ${r0(tx - 230)} ${r0(gy - 560)} ${r0(tx - 215)} ${r0(gy - 470)}`), null)
      add(ctx, OPEN(`M ${r0(tx + 150)} ${r0(gy - 530)} Q ${r0(tx + 235)} ${r0(gy - 545)} ${r0(tx + 220)} ${r0(gy - 460)}`), null)
      // star garland
      add(ctx, OPEN(`M 170 240 Q 1024 340 ${r0(W - 170)} 240`), null)
      const gn = d === 1 ? 3 : 5
      for (let i = 0; i < gn; i++) {
        const t = (i + 0.5) / gn
        add(ctx, starOfDavid(170 + (W - 340) * t, 280 + 380 * t * (1 - t), 58), null)
      }
      ctx.boxes.push([150, 200, W - 300, 280])
      if (d === 3) add(ctx, DOT(px - 350, gy - 480, 8) + DOT(px + 330, gy - 470, 8) + DOT(px - 100, gy - 460, 8), null)
      return { ...ctx, alt: 'A tiered platter stacked with jelly donuts beside the jam jar and teapot' }
    },
  },
  {
    id: 'gelt-and-gifts',
    build(rng, d, v) {
      const ctx = makeCtx()
      room(ctx)
      const gy = H - 130
      const flip = v % 2 ? -1 : 1
      // pile of gifts, big
      const n = d === 1 ? 2 : 3
      const gx = 1024 + flip * 240
      add(ctx, gift(gx - 280, gy, ri(rng, 380, 420), d), [gx - 520, gy - 520, 480, 540])
      add(ctx, gift(gx + 160, gy, ri(rng, 300, 340), d), [gx - 40, gy - 440, 420, 460])
      if (n === 3) add(ctx, gift(gx - 60, gy - 420, 260, d), [gx - 200, gy - 760, 300, 340])
      // gelt spill in front
      add(ctx, gelt(gx - 560, gy, 220, d) + gelt(gx + 480, gy - 10, 180, d), [gx - 740, gy - 200, 420, 220])
      // kid shaking a gift
      const kx = gx - flip * 820
      add(ctx, child(kx, gy, 480, d, { pose: 'raise', flip, kippah: v % 3 === 2 }), [kx - 270, gy - 760, 540, 780])
      add(ctx, R(kx + flip * 480 * 0.42 - 90, gy - 480 * 1.3, 180, 150, 12) + R(kx + flip * 480 * 0.42 - 14, gy - 480 * 1.3, 28, 150), null)
      // menorah on a side shelf + garland
      const mx = flip === 1 ? 1800 : 250
      add(ctx, LN(mx - 220, 560, mx + 220, 560) + menorah(mx, 552, 240, Math.min(d, 2), Math.min(8, v + 3)), [mx - 230, 260, 460, 320])
      add(ctx, OPEN(`M 170 220 Q 1024 320 ${r0(W - 170)} 220`), null)
      const gn = d === 1 ? 3 : 5
      for (let i = 0; i < gn; i++) {
        const t = (i + 0.5) / gn
        add(ctx, starOfDavid(170 + (W - 340) * t, 260 + 380 * t * (1 - t), 56), null)
      }
      ctx.boxes.push([150, 190, W - 300, 260])
      return { ...ctx, alt: 'A child shakes a wrapped gift beside the gelt and present pile' }
    },
  },
  {
    id: 'family-table',
    build(rng, d, v) {
      const ctx = makeCtx()
      room(ctx)
      // long table with cloth
      const gy = 1310
      add(ctx, R(260, gy - 400, 1530, 300, 16), [240, gy - 420, 1570, 440])
      if (d >= 2) add(ctx, halfDiscRow(280, gy - 100, 1490, 11, 1), null)
      add(ctx, R(380, gy - 100, 90, 230) + R(1580, gy - 100, 90, 230), null)
      // menorah centerpiece
      const lit = Math.min(8, v + 2)
      add(ctx, menorah(1024, gy - 410, ri(rng, 330, 360), d, lit), [790, gy - 880, 470, 480])
      // plates of latkes and donuts
      add(ctx, E(560, gy - 420, 170, 45) + E(530, gy - 450, 60, 26) + E(620, gy - 445, 55, 24), null)
      add(ctx, E(1490, gy - 420, 170, 45) + donut(1450, gy - 475, 70, Math.min(d, 2)) + (d >= 2 ? donut(1550, gy - 468, 62, 2) : ''), null)
      if (d === 3) add(ctx, E(810, gy - 430, 90, 28) + E(1240, gy - 428, 90, 28) + C(810, gy - 452, 30) + C(1240, gy - 450, 28), null)
      // two kids seated at the near side
      add(ctx, child(560, H - 80, 420, d, { pose: 'wave', flip: 1, kippah: v % 2 === 0 }), [560 - 230, H - 80 - 650, 460, 670])
      add(ctx, child(1480, H - 80, 420, d, { pose: 'hold', flip: -1 }), [1480 - 230, H - 80 - 650, 460, 670])
      // window behind
      nightWindow(ctx, v % 2 ? 260 : 1460, 180, 330, 300, Math.min(d, 2))
      if (d === 3) add(ctx, starOfDavid(1024, 240, 80), null)
      return { ...ctx, alt: `The family table set with latkes, donuts, and a menorah with ${lit} candles` }
    },
  },
  {
    id: 'candle-shop',
    build(rng, d, v) {
      const ctx = makeCtx()
      room(ctx)
      const flip = v % 2 ? -1 : 1
      const sx = 1024 + flip * 120
      // shop shelf unit with awning
      add(ctx, R(sx - 640, 420, 1280, 820), [sx - 660, 200, 1320, 1060])
      add(ctx, R(sx - 700, 250, 1400, 140, 14) + halfDiscRow(sx - 680, 390, 1360, 9, 1), null)
      // three shelves of candles in rainbow heights
      for (let r = 0; r < (d === 1 ? 2 : 3); r++) {
        const sy = 640 + r * 260
        add(ctx, LN(sx - 580, sy, sx + 580, sy), null)
        const n = d === 1 ? 5 : d === 2 ? 7 : 9
        for (let i = 0; i < n; i++) {
          const cx2 = sx - 500 + (1000 * i) / (n - 1)
          const ch = 90 + 70 * Math.abs(Math.sin(i * 1.3 + r))
          add(ctx, R(cx2 - 28, sy - ch, 56, ch, 6), null)
          if (r === 0 || d >= 2) add(ctx, flame(cx2, sy - ch - 30, 24), null)
          if (d === 3) add(ctx, LN(cx2 - 28, sy - ch / 2, cx2 + 28, sy - ch / 2), null)
        }
      }
      // kid choosing candles with a basket
      const kx = sx - flip * 840
      add(ctx, child(kx, H - 110, 460, d, { pose: 'hold', flip }), [kx - 260, H - 830, 520, 730])
      add(ctx, P(`M ${r0(kx + flip * 200)} ${r0(H - 420)} L ${r0(kx + flip * 340)} ${r0(H - 420)} L ${r0(kx + flip * 320)} ${r0(H - 300)} L ${r0(kx + flip * 220)} ${r0(H - 300)} Z`) + OPEN(`M ${r0(kx + flip * 225)} ${r0(H - 420)} A 55 55 0 0 1 ${r0(kx + flip * 315)} ${r0(H - 420)}`), null)
      if (d === 3) add(ctx, starOfDavid(sx, 320, 60), null)
      return { ...ctx, alt: 'Choosing colorful candles from the candle shop shelves' }
    },
  },
  {
    id: 'star-garland',
    build(rng, d, v) {
      const ctx = makeCtx()
      room(ctx)
      // doorway arch
      const dx = 1024 + (v % 2 ? -100 : 100)
      add(ctx, P(`M ${r0(dx - 440)} ${r0(H - 90)} L ${r0(dx - 440)} ${r0(620)} A 440 400 0 0 1 ${r0(dx + 440)} ${r0(620)} L ${r0(dx + 440)} ${r0(H - 90)}`, { fill: 'none' }), null)
      add(ctx, P(`M ${r0(dx - 340)} ${r0(H - 90)} L ${r0(dx - 340)} ${r0(650)} A 340 310 0 0 1 ${r0(dx + 340)} ${r0(650)} L ${r0(dx + 340)} ${r0(H - 90)}`, { fill: 'none' }), null)
      ctx.boxes.push([dx - 460, 240, 920, H - 330])
      // garland draped over the arch with stars
      add(ctx, OPEN(`M ${r0(dx - 500)} ${r0(560)} Q ${r0(dx)} ${r0(300)} ${r0(dx + 500)} ${r0(560)}`), null)
      const gn = d === 1 ? 4 : d === 2 ? 5 : 6
      for (let i = 0; i < gn; i++) {
        const t = (i + 0.5) / gn
        const gx = dx - 500 + 1000 * t
        const gyy = 560 - 500 * t * (1 - t) + 55
        add(ctx, starOfDavid(gx, gyy, 62), null)
      }
      ctx.boxes.push([dx - 520, 280, 1040, 340])
      // kid on a step stool hanging the last star
      const flip = v % 2 ? -1 : 1
      const kx = dx + flip * 620
      add(ctx, R(kx - 150, H - 320, 300, 60, 10) + R(kx - 120, H - 260, 44, 170) + R(kx + 76, H - 260, 44, 170), null)
      add(ctx, child(kx, H - 320, 430, d, { pose: 'raise', flip: -flip, kippah: v % 3 === 0 }), [kx - 240, H - 950, 480, 640])
      add(ctx, starOfDavid(kx - flip * 430 * 0.42, H - 320 - 430 * 1.18, 58), null)
      // dreidels parked by the door
      if (d >= 2) add(ctx, dreidel(dx - flip * 600, H - 200, 180, Math.min(d, 2), -10), [dx - flip * 600 - 110, H - 360, 220, 280])
      if (d === 3) add(ctx, gelt(dx, H - 110, 160, d), null)
      return { ...ctx, alt: 'Hanging a sparkling star garland over the doorway' }
    },
  },
  {
    id: 'dreidel-parade',
    build(rng, d, v) {
      const ctx = makeCtx()
      sky(ctx, rng, { mode: 'moon', clouds: 1, stars: ri(rng, 4, 7), snow: d >= 2 ? 8 : 0, maxY: 420 })
      const gy = ri(rng, 1230, 1280)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      // kids carrying giant dreidel and star flags
      const n = d === 1 ? 2 : 3
      const xs = n === 2 ? [700, 1370] : [480, 1024, 1560]
      for (let i = 0; i < n; i++) {
        const s = n === 2 ? ri(rng, 490, 540) : ri(rng, 430, 470)
        add(ctx, child(xs[i], gy + 20, s, d, { pose: 'raise', flip, kippah: i % 2 === 0 }), [xs[i] - s * 0.55, gy - s * 1.6, s * 1.1, s * 1.65])
        if (i % 2 === 0) {
          add(ctx, dreidel(xs[i] + flip * s * 0.45, gy - s * 1.55, s * 0.5, Math.min(d, 2), flip * 8), null)
        } else {
          add(ctx, LN(xs[i] + flip * s * 0.4, gy - s * 1.1, xs[i] + flip * s * 0.4, gy - s * 1.85), null)
          add(ctx, starOfDavid(xs[i] + flip * s * 0.4, gy - s * 1.95, s * 0.22), null)
        }
      }
      // houses with glowing windows behind
      const hx = flip === 1 ? 240 : 1810
      add(ctx, R(hx - 200, gy - 420, 400, 420) + POLY([[hx - 240, gy - 420], [hx + 240, gy - 420], [hx, gy - 640]]), [hx - 240, gy - 650, 480, 660])
      add(ctx, R(hx - 90, gy - 330, 180, 160, 10) + menorah(hx, gy - 335, 130, 1, Math.min(8, v + 2)), null)
      if (d === 3) add(ctx, fenceRun(flip === 1 ? 1650 : 150, gy + 80, 330, 3), [140, gy - 110, 350, 220])
      return { ...ctx, alt: 'A nighttime parade with a giant dreidel and star flags past glowing windows' }
    },
  },
  {
    id: 'oil-lamp',
    build(rng, d, v) {
      const ctx = makeCtx()
      room(ctx)
      // table
      add(ctx, LN(120, 1150, W - 120, 1150), null)
      ctx.boxes.push([100, 1150, W - 200, 320])
      const flip = v % 2 ? -1 : 1
      // big oil jug
      const jx = 1024 - flip * 420
      add(ctx, E(jx, 950, 260, 200), [jx - 280, 540, 560, 620])
      add(ctx, P(`M ${r0(jx - 90)} ${r0(790)} Q ${r0(jx - 70)} ${r0(650)} ${r0(jx - 130)} ${r0(600)} L ${r0(jx + 130)} ${r0(600)} Q ${r0(jx + 70)} ${r0(650)} ${r0(jx + 90)} ${r0(790)} Z`), null)
      add(ctx, E(jx, 590, 140, 40) + E(jx, 1148, 230, 32), null)
      add(ctx, OPEN(`M ${r0(jx + 240)} ${r0(880)} Q ${r0(jx + 330)} ${r0(830)} ${r0(jx + 300)} ${r0(730)}`), null)
      if (d >= 2) add(ctx, E(jx - 80, 900, 60, 90) + starOfDavid(jx + 60, 980, 60), null)
      // ancient-style oil lamp beside it, lit
      const lx = 1024 + flip * 380
      add(ctx, P(`M ${r0(lx - 220)} ${r0(1060)} Q ${r0(lx)} ${r0(1180)} ${r0(lx + 220)} ${r0(1060)} L ${r0(lx + 320)} ${r0(1040)} Q ${r0(lx + 240)} ${r0(1010)} ${r0(lx + 180)} ${r0(1020)} Q ${r0(lx)} ${r0(980)} ${r0(lx - 180)} ${r0(1020)} Z`), [lx - 330, 900, 660, 290])
      add(ctx, E(lx, 1020, 90, 30) + flame(lx + 300, 990, 46), null)
      if (d >= 2) add(ctx, OPEN(spiralD(lx + 310, 900, 8, 34, 1.3)), null)
      // olive branch
      const ox = 1024 + flip * 60
      add(ctx, CURVE([[ox - 200, 1290], [ox, 1250], [ox + 220, 1300]]), null)
      for (let i = 0; i < (d === 1 ? 3 : d === 2 ? 4 : 6); i++) {
        const t = i / 5
        add(ctx, E(ox - 180 + 380 * t, 1265 + Math.sin(i) * 18, 34, 20, { transform: `rotate(${i % 2 ? 30 : -25} ${r0(ox - 180 + 380 * t)} ${r0(1265)})` }), null)
      }
      if (d === 3) add(ctx, C(ox - 60, 1300, 16) + C(ox + 90, 1290, 16), null)
      // shelf with small dreidels
      add(ctx, LN(300, 420, 820, 420) + dreidel(430, 360, 130, 1, 0) + dreidel(680, 360, 120, 1, 10), [280, 230, 560, 200])
      if (d >= 2) add(ctx, starOfDavid(1700, 330, 70), null)
      return { ...ctx, alt: 'The oil jug and a glowing oil lamp with an olive branch' }
    },
  },
  {
    id: 'snowy-walk',
    build(rng, d, v) {
      const ctx = makeCtx()
      sky(ctx, rng, { mode: 'moon', clouds: 1, stars: ri(rng, 3, 6), snow: d === 1 ? 5 : d === 2 ? 9 : 13, maxY: 420 })
      const gy = ri(rng, 1200, 1250)
      hills(ctx, rng, gy, 2)
      ground(ctx, rng, gy)
      const flip = v % 2 ? -1 : 1
      // grandma's house with menorah window
      const hx = flip === 1 ? 1600 : 450
      add(ctx, R(hx - 320, gy - 560, 640, 570) + POLY([[hx - 380, gy - 560], [hx + 380, gy - 560], [hx, gy - 880]]), [hx - 380, gy - 890, 760, 900])
      add(ctx, R(hx - 110, gy - 280, 220, 290, 12) + DOT(hx + 60, gy - 140, 12), null)
      add(ctx, R(hx - 250, gy - 490, 200, 180, 10) + menorah(hx - 150, gy - 495, 140, Math.min(d, 2), Math.min(8, v + 2)), null)
      if (d >= 2) add(ctx, R(hx + 60, gy - 490, 190, 170, 10) + LN(hx + 155, gy - 490, hx + 155, gy - 320) + LN(hx + 60, gy - 405, hx + 250, gy - 405), null)
      if (d === 3) add(ctx, halfDiscRow(hx - 340, gy - 580, 680, 7, -1), null)
      // kids walking with gifts
      const k1 = flip === 1 ? 520 : 1500
      add(ctx, child(k1, gy + 26, 480, d, { pose: 'hold', flip }), [k1 - 270, gy - 760, 540, 790])
      add(ctx, gift(k1 + flip * 230, gy - 230, 200, Math.min(d, 2)), null)
      if (d >= 2) {
        const k2 = k1 - flip * 460
        add(ctx, child(k2, gy + 30, 400, d, { pose: 'hold', flip, kippah: true }), null)
        add(ctx, gift(k2 + flip * 190, gy - 190, 160, 1), null)
      }
      // path to the door
      add(ctx, CURVE([[k1 + flip * 300, gy + 120], [1024, gy + 180], [hx - flip * 100, gy + 30]]), null)
      add(ctx, pineSnow(flip === 1 ? 180 : 1870, gy + 16, ri(rng, 260, 300), d), [60, gy - 580, 300, 600])
      return { ...ctx, alt: 'Children carry gifts through the snow toward a glowing menorah window' }
    },
  },
  {
    id: 'window-glow',
    build(rng, d, v) {
      const ctx = makeCtx()
      sky(ctx, rng, { mode: 'moon', clouds: 1, stars: ri(rng, 4, 7), snow: d >= 2 ? 10 : 5, maxY: 400 })
      const gy = ri(rng, 1220, 1270)
      hills(ctx, rng, gy, 1)
      ground(ctx, rng, gy)
      // street view: big house front with one glowing menorah window
      const flip = v % 2 ? -1 : 1
      const hx = 1024 + flip * 120
      add(ctx, R(hx - 520, gy - 760, 1040, 770), [hx - 540, gy - 1120, 1080, 1140])
      add(ctx, POLY([[hx - 580, gy - 760], [hx + 580, gy - 760], [hx, gy - 1110]]), null)
      if (d >= 2) add(ctx, halfDiscRow(hx - 540, gy - 780, 1080, 9, -1), null)
      // the glowing window with the menorah inside it, big
      add(ctx, R(hx - 280, gy - 660, 560, 410, 14), null)
      const lit = Math.min(8, v + 2)
      add(ctx, menorah(hx, gy - 270, 230, d, lit), null)
      if (d >= 2) add(ctx, starEl(hx - 400, gy - 660, 40) + starEl(hx + 400, gy - 640, 36) + starEl(hx - 380, gy - 330, 32), null)
      // door + small window
      add(ctx, R(hx - 90, gy - 240, 180, 250, 12) + DOT(hx + 50, gy - 120, 11), null)
      if (d === 3) add(ctx, R(hx + 300, gy - 560, 150, 140, 10) + LN(hx + 375, gy - 560, hx + 375, gy - 420), null)
      // snowy street with a kid looking up
      const kx = hx - flip * 760
      add(ctx, child(kx, gy + 26, 440, d, { pose: 'wave', flip }), [kx - 250, gy - 700, 500, 730])
      add(ctx, pineSnow(flip === 1 ? 1870 : 180, gy + 10, ri(rng, 240, 290), d), [1740, gy - 560, 280, 580])
      if (d === 3) add(ctx, fenceRun(flip === 1 ? 160 : 1560, gy + 90, 340, 3), [150, gy - 100, 360, 210])
      return { ...ctx, alt: `A menorah with ${lit} candles glows in the window on a snowy street` }
    },
  },
]

/** simple snowy pine for exteriors */
function pineSnow(x, baseY, s, d) {
  let e = R(x - s * 0.1, baseY - s * 0.3, s * 0.2, s * 0.32)
  const layers = [
    [s * 0.75, baseY - s * 0.26, baseY - s * 0.9],
    [s * 0.56, baseY - s * 0.74, baseY - s * 1.34],
    [s * 0.38, baseY - s * 1.18, baseY - s * 1.78],
  ]
  for (const [w2, yb, yt] of layers) {
    e += TRI(x - w2, yb, x + w2, yb, x, yt)
    if (d >= 2) e += E(x, yt + (yb - yt) * 0.2, w2 * 0.22, s * 0.05)
  }
  return e
}

export default {
  id: 'hanukkah',
  contentVersion: '2026.12.3',
  geoMotifs: ['star', 'dreidel', 'candle', 'gift', 'donut', 'coin'],
  scenes: SCENES,
}
