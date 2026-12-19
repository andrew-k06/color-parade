#!/usr/bin/env node
// Generates placeholder theme content: coloring-page SVGs, stickers, manifests.
// Pure Node, no dependencies. Output: public/content/themes/**

import { mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(ROOT, 'public', 'content', 'themes')

const W = 2048
const H = 1536

// ---------------- SVG helpers ----------------

const A = (attrs) =>
  Object.entries(attrs)
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => `${k}="${v}"`)
    .join(' ')

const el = (tag, attrs, children = '') =>
  children ? `<${tag} ${A(attrs)}>${children}</${tag}>` : `<${tag} ${A(attrs)}/>`

// closed, white-filled primitives (colorable regions)
const C = (cx, cy, r, extra = {}) => el('circle', { cx, cy, r, ...extra })
const E = (cx, cy, rx, ry, extra = {}) => el('ellipse', { cx, cy, rx, ry, ...extra })
const R = (x, y, w, h, rx = 0, extra = {}) => el('rect', { x, y, width: w, height: h, rx, ...extra })
const P = (d, extra = {}) => el('path', { d, ...extra })
const POLY = (pts, extra = {}) => el('polygon', { points: pts.map((p) => p.join(',')).join(' '), ...extra })
// open stroke-only detail (never fills)
const LN = (x1, y1, x2, y2, extra = {}) => el('line', { x1, y1, x2, y2, fill: 'none', ...extra })
const OPEN = (d, extra = {}) => el('path', { d, fill: 'none', ...extra })

const TRI = (x1, y1, x2, y2, x3, y3, extra = {}) => POLY([[x1, y1], [x2, y2], [x3, y3]], extra)

function star(cx, cy, R0, r0, n = 5, rot = -Math.PI / 2, extra = {}) {
  const pts = []
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 === 0 ? R0 : r0
    const a = rot + (Math.PI * i) / n
    pts.push([Math.round(cx + r * Math.cos(a)), Math.round(cy + r * Math.sin(a))])
  }
  return POLY(pts, extra)
}

function heart(cx, cy, s, extra = {}) {
  // s = half width
  return P(
    `M ${cx} ${cy + s * 0.9} C ${cx - s * 1.4} ${cy - s * 0.1} ${cx - s * 0.7} ${cy - s} ${cx} ${cy - s * 0.35} C ${cx + s * 0.7} ${cy - s} ${cx + s * 1.4} ${cy - s * 0.1} ${cx} ${cy + s * 0.9} Z`,
    extra,
  )
}

function cloud(cx, cy, s, extra = {}) {
  return P(
    `M ${cx - s} ${cy} a ${s * 0.45} ${s * 0.45} 0 0 1 ${s * 0.5} -${s * 0.42} a ${s * 0.55} ${s * 0.55} 0 0 1 ${s * 1.05} -${s * 0.1} a ${s * 0.4} ${s * 0.4} 0 0 1 ${s * 0.45} ${s * 0.52} Z`,
    extra,
  )
}

function sun(cx, cy, r) {
  const rays = []
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * i) / 4
    rays.push(
      LN(
        Math.round(cx + Math.cos(a) * (r + 18)),
        Math.round(cy + Math.sin(a) * (r + 18)),
        Math.round(cx + Math.cos(a) * (r + 75)),
        Math.round(cy + Math.sin(a) * (r + 75)),
      ),
    )
  }
  return C(cx, cy, r) + rays.join('')
}

function snowflake(cx, cy, s) {
  const parts = []
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI * i) / 3
    const dx = Math.cos(a)
    const dy = Math.sin(a)
    parts.push(LN(cx - dx * s, cy - dy * s, cx + dx * s, cy + dy * s))
    // branch ticks
    const bx = cx + dx * s * 0.6
    const by = cy + dy * s * 0.6
    const pa = a + Math.PI / 2
    parts.push(LN(bx - Math.cos(pa) * s * 0.22 + dx * -s * 0.18, by - Math.sin(pa) * s * 0.22 + dy * -s * 0.18, bx, by))
    parts.push(LN(bx + Math.cos(pa) * s * 0.22 + dx * -s * 0.18, by + Math.sin(pa) * s * 0.22 + dy * -s * 0.18, bx, by))
  }
  return parts.join('')
}

const groundLine = (y) => OPEN(`M 0 ${y} L ${W} ${y}`)
const hill = (cx, y, rx, ry) => P(`M ${cx - rx} ${y} Q ${cx} ${y - ry * 2} ${cx + rx} ${y} Z`)

function smile(cx, cy, r) {
  return OPEN(`M ${cx - r} ${cy} Q ${cx} ${cy + r} ${cx + r} ${cy}`)
}

const dotEye = (cx, cy, r = 14) => C(cx, cy, r, { fill: '#FFFFFF' })

function scallopRow(x, y, w, n, dir = 1) {
  const r = w / n / 2
  let d = `M ${x} ${y}`
  for (let i = 0; i < n; i++) d += ` a ${r} ${r} 0 0 ${dir === 1 ? 1 : 0} ${r * 2} 0`
  return OPEN(d)
}

function zigzag(x, y, w, n, h) {
  let d = `M ${x} ${y}`
  const step = w / n
  for (let i = 0; i < n; i++) d += ` l ${step / 2} ${i % 2 === 0 ? -h : h} l ${step / 2} ${i % 2 === 0 ? h : -h}`
  return OPEN(d)
}

function balloon(cx, cy, r) {
  return E(cx, cy, r, r * 1.15) + TRI(cx - 14, cy + r * 1.15, cx + 14, cy + r * 1.15, cx, cy + r * 1.15 + 26) +
    OPEN(`M ${cx} ${cy + r * 1.15 + 26} q 30 60 0 120 q -30 60 0 120`)
}

function gift(x, y, w, h) {
  return R(x, y, w, h, 10) + R(x - 8, y - 34, w + 16, 40, 8) + R(x + w / 2 - 16, y - 34, 32, h + 40) +
    C(x + w / 2 - 28, y - 56, 24) + C(x + w / 2 + 28, y - 56, 24)
}

function tree(cx, baseY, s) {
  return (
    TRI(cx - s * 0.75, baseY - s * 0.55, cx + s * 0.75, baseY - s * 0.55, cx, baseY - s * 1.7) +
    TRI(cx - s * 0.6, baseY - s * 1.0, cx + s * 0.6, baseY - s * 1.0, cx, baseY - s * 1.95) +
    R(cx - s * 0.12, baseY - s * 0.56, s * 0.24, s * 0.56)
  )
}

function houseBase(x, y, w, h, roofH) {
  return R(x, y, w, h) + TRI(x - 40, y, x + w + 40, y, x + w / 2, y - roofH)
}

function windowPane(x, y, w, h) {
  return R(x, y, w, h, 6) + LN(x + w / 2, y, x + w / 2, y + h) + LN(x, y + h / 2, x + w, y + h / 2)
}

function wheel(cx, cy, r) {
  return C(cx, cy, r) + C(cx, cy, r * 0.45)
}

function wave(x, y, w, n, h) {
  let d = `M ${x} ${y}`
  const step = w / n
  for (let i = 0; i < n; i++) d += ` q ${step / 2} ${-h} ${step} 0`
  return OPEN(d)
}

function flower(cx, cy, s, petals = 6) {
  const parts = []
  for (let i = 0; i < petals; i++) {
    const a = (Math.PI * 2 * i) / petals
    parts.push(E(Math.round(cx + Math.cos(a) * s), Math.round(cy + Math.sin(a) * s), s * 0.62, s * 0.42, {
      transform: `rotate(${Math.round((a * 180) / Math.PI)} ${Math.round(cx + Math.cos(a) * s)} ${Math.round(cy + Math.sin(a) * s)})`,
    }))
  }
  parts.push(C(cx, cy, s * 0.55))
  return parts.join('')
}

function stemLeaf(cx, topY, botY) {
  return LN(cx, topY, cx, botY) + P(`M ${cx} ${(topY + botY) / 2} q 90 -20 120 -90 q -110 -10 -120 90 Z`)
}

// ---------------- Scenes ----------------
// Each scene = { id, alt, regionCount, d (difficulty), els: string }

const scenes = {}

// ===== winter-holidays =====
scenes['winter-holidays'] = [
  {
    id: 'snowman', d: 1, regionCount: 14, alt: 'A smiling snowman with a hat and scarf',
    els:
      groundLine(1300) +
      C(1024, 1060, 300) + C(1024, 640, 220) + C(1024, 300, 150) +
      R(874, 120, 300, 60, 10) + R(934, 20, 180, 110, 10) +
      P(`M 850 470 q 174 90 348 0 l 10 60 q -184 90 -368 0 Z`) +
      C(970, 270, 16, { fill: '#000000' }) + C(1078, 270, 16, { fill: '#000000' }) +
      TRI(1024, 310, 1024, 350, 1110, 335) + smile(975, 380, 50) +
      C(1024, 580, 18, { fill: '#000000' }) + C(1024, 680, 18, { fill: '#000000' }) +
      snowflake(330, 330, 90) + snowflake(1730, 420, 70) + snowflake(500, 800, 55) + sun(1800, 180, 90),
  },
  {
    id: 'christmas-tree', d: 1, regionCount: 16, alt: 'A decorated tree with a star on top',
    els:
      groundLine(1330) +
      TRI(624, 1200, 1424, 1200, 1024, 800) + TRI(684, 930, 1364, 930, 1024, 520) + TRI(754, 680, 1294, 680, 1024, 330) +
      R(954, 1200, 140, 130) + star(1024, 240, 95, 40) +
      C(900, 1100, 40) + C(1150, 1080, 40) + C(1024, 870, 40) + C(880, 620, 34) + C(1160, 600, 34) +
      gift(520, 1240, 180, 140) + gift(1360, 1250, 150, 120) + snowflake(280, 400, 80) + snowflake(1790, 350, 80),
  },
  {
    id: 'gingerbread-house', d: 2, regionCount: 34, alt: 'A gingerbread house with candy decorations',
    els:
      groundLine(1340) +
      R(624, 760, 800, 580) + TRI(560, 760, 1488, 760, 1024, 420) +
      scallopRow(610, 760, 828, 9) +
      R(934, 1040, 180, 300, 90) + C(1024, 1200, 16, { fill: '#000000' }) +
      windowPane(714, 880, 150, 150) + windowPane(1184, 880, 150, 150) +
      C(760, 1180, 45) + C(1290, 1180, 45) +
      C(800, 620, 30) + C(1024, 560, 30) + C(1248, 620, 30) +
      R(500, 1120, 60, 220, 30) + OPEN(`M 500 1140 q 30 -90 90 -40`) +
      R(1490, 1120, 60, 220, 30) + OPEN(`M 1490 1140 q 30 -90 90 -40`) +
      cloud(300, 260, 140) + cloud(1700, 300, 120) + snowflake(1024, 180, 70),
  },
  {
    id: 'sleigh-gifts', d: 2, regionCount: 30, alt: 'A sleigh full of presents in the snow',
    els:
      groundLine(1320) + hill(360, 1320, 420, 70) + hill(1700, 1320, 380, 60) +
      P(`M 500 900 L 1450 900 L 1420 1120 Q 1024 1210 630 1120 Z`) +
      OPEN(`M 500 900 q -120 -30 -110 -160 q 110 -10 130 90`) +
      P(`M 430 1200 L 1520 1200 q 110 0 110 -90 q 0 -60 -70 -60 l -40 0`) +
      gift(700, 740, 180, 160) + gift(920, 700, 200, 200) + gift(1160, 760, 160, 140) +
      star(350, 350, 70, 30) + star(1700, 280, 80, 34) + C(1800, 500, 50) +
      snowflake(600, 300, 70) + snowflake(1250, 250, 60),
  },
  {
    id: 'winter-village', d: 3, regionCount: 72, alt: 'A snowy village with houses, trees, and a moon',
    els:
      groundLine(1280) + hill(300, 1280, 400, 80) + hill(1750, 1280, 420, 90) +
      houseBase(280, 880, 360, 320, 180) + windowPane(340, 960, 100, 100) + windowPane(500, 960, 100, 100) + R(410, 1080, 100, 120) +
      houseBase(880, 820, 420, 380, 200) + windowPane(950, 900, 110, 110) + windowPane(1140, 900, 110, 110) + R(1040, 1060, 110, 140) + C(1095, 1130, 10, { fill: '#000000' }) +
      houseBase(1480, 900, 340, 300, 160) + windowPane(1540, 980, 90, 90) + windowPane(1690, 980, 90, 90) +
      R(1000, 560, 70, 150) +
      tree(160, 1270, 150) + tree(770, 1270, 130) + tree(1390, 1280, 140) + tree(1930, 1260, 150) +
      P(`M 1750 180 a 110 110 0 1 0 60 200 a 90 90 0 1 1 -60 -200 Z`) +
      star(300, 250, 40, 17) + star(600, 160, 34, 15) + star(1300, 220, 40, 17) + star(1550, 120, 30, 13) +
      snowflake(450, 500, 50) + snowflake(1150, 380, 55) + snowflake(1900, 500, 45) + snowflake(720, 250, 45),
  },
  {
    id: 'reindeer-forest', d: 3, regionCount: 64, alt: 'A friendly reindeer in a snowy forest',
    els:
      groundLine(1300) + hill(1800, 1300, 380, 70) +
      E(1000, 950, 300, 190) +
      R(760, 1080, 60, 220, 28) + R(900, 1100, 60, 200, 28) + R(1100, 1100, 60, 200, 28) + R(1220, 1080, 60, 220, 28) +
      C(1310, 640, 130) + E(1400, 700, 90, 60) + C(1420, 690, 30) +
      C(1270, 590, 16, { fill: '#000000' }) + C(1350, 590, 16, { fill: '#000000' }) +
      OPEN(`M 1230 510 l -60 -120 m 60 120 l -120 -60 m 60 -60 l -20 -90`) +
      OPEN(`M 1340 500 l 40 -130 m -40 130 l 110 -80 m -70 -50 l 10 -90`) +
      E(1180, 760, 60, 90) +
      E(700, 950, 90, 60) +
      tree(300, 1290, 170) + tree(550, 1280, 120) + tree(1750, 1290, 160) +
      star(500, 300, 45, 20) + star(900, 200, 40, 18) + star(1700, 250, 45, 20) +
      snowflake(200, 600, 55) + snowflake(1550, 450, 50) + snowflake(1050, 350, 48) +
      C(1900, 180, 90),
  },
]

// ===== new-year =====
scenes['new-year'] = [
  {
    id: 'party-hat', d: 1, regionCount: 12, alt: 'A big party hat with streamers and stars',
    els:
      groundLine(1340) +
      TRI(624, 1240, 1424, 1240, 1024, 360) +
      C(1024, 330, 70) +
      OPEN(`M 690 1030 q 334 130 668 0`) + OPEN(`M 760 760 q 264 110 528 0`) +
      C(860, 1140, 40) + C(1180, 1140, 40) + C(1024, 900, 40) +
      star(350, 450, 90, 38) + star(1700, 400, 100, 42) + star(500, 950, 60, 26) + star(1600, 900, 60, 26) +
      OPEN(`M 250 1000 q 60 -120 0 -220 q -60 -100 10 -190`) +
      OPEN(`M 1800 1050 q -60 -120 0 -220 q 60 -100 -10 -190`),
  },
  {
    id: 'balloons', d: 1, regionCount: 14, alt: 'Three happy balloons floating in the sky',
    els:
      balloon(600, 600, 210) + balloon(1024, 480, 240) + balloon(1440, 640, 200) +
      cloud(300, 1100, 140) + cloud(1700, 1050, 150) + cloud(1024, 1250, 160) +
      star(250, 300, 60, 26) + star(1800, 250, 60, 26) + sun(1900, 1400, 80),
  },
  {
    id: 'fireworks', d: 2, regionCount: 30, alt: 'Fireworks bursting over the city at night',
    els:
      groundLine(1290) +
      R(300, 1010, 180, 280) + R(560, 930, 160, 360) + R(1330, 970, 170, 320) + R(1570, 1050, 180, 240) +
      windowPane(340, 1060, 90, 90) + windowPane(600, 980, 80, 80) + windowPane(1370, 1020, 80, 80) + windowPane(1610, 1100, 90, 90) +
      C(700, 420, 60) + star(700, 420, 220, 100, 8) +
      C(1300, 330, 50) + star(1300, 330, 180, 80, 8) +
      C(1024, 700, 40) + star(1024, 700, 140, 60, 6) +
      star(300, 250, 40, 18) + star(1750, 200, 45, 20) + star(1900, 550, 35, 15) +
      P(`M 170 180 a 90 90 0 1 0 50 165 a 72 72 0 1 1 -50 -165 Z`),
  },
  {
    id: 'midnight-clock', d: 2, regionCount: 26, alt: 'A big clock striking midnight with stars around it',
    els:
      C(1024, 720, 440) + C(1024, 720, 360) +
      C(1024, 400, 26) + C(1024, 1040, 26) + C(704, 720, 26) + C(1344, 720, 26) +
      C(800, 500, 20) + C(1248, 500, 20) + C(800, 940, 20) + C(1248, 940, 20) +
      POLY([[1024, 720], [1004, 700], [1024, 470], [1044, 700]]) +
      POLY([[1024, 720], [1008, 736], [1180, 600], [1040, 704]]) +
      C(1024, 720, 34) +
      R(944, 1160, 160, 180, 20) +
      star(300, 300, 70, 30) + star(1750, 280, 80, 34) + star(250, 1000, 55, 24) + star(1800, 1050, 60, 26) +
      OPEN(`M 400 1350 q 100 -80 200 0 q 100 80 200 0 q 100 -80 200 0 q 100 80 200 0 q 100 -80 200 0`),
  },
  {
    id: 'confetti-party', d: 3, regionCount: 58, alt: 'A party table with cake, banner, and confetti',
    els:
      groundLine(1330) +
      OPEN(`M 100 200 Q 560 420 1024 240`) + OPEN(`M 1024 240 Q 1490 420 1948 200`) +
      TRI(350, 300, 470, 310, 400, 440) + TRI(650, 350, 770, 360, 700, 490) + TRI(950, 330, 1070, 330, 1010, 460) + TRI(1250, 350, 1370, 340, 1300, 470) + TRI(1550, 310, 1670, 300, 1600, 430) +
      R(500, 1050, 1050, 60) + R(560, 1110, 100, 220) + R(1390, 1110, 100, 220) +
      R(850, 870, 350, 180, 20) + R(900, 740, 250, 130, 16) + R(970, 640, 110, 100, 12) +
      C(1024, 600, 26) + OPEN(`M 1024 600 q -20 -50 10 -80`) +
      scallopRow(850, 1050, 350, 5) +
      C(350, 800, 36) + C(560, 650, 30) + C(1500, 700, 34) + C(1700, 850, 30) + C(250, 1100, 28) +
      R(420, 560, 50, 50, 8, { transform: 'rotate(25 445 585)' }) + R(1620, 500, 50, 50, 8, { transform: 'rotate(-20 1645 525)' }) +
      star(200, 400, 50, 22) + star(1850, 450, 55, 24) + star(1250, 180, 40, 18) +
      balloon(180, 750, 110) + balloon(1880, 800, 110),
  },
  {
    id: 'countdown-rocket', d: 3, regionCount: 52, alt: 'A celebration rocket with streamers, stars, and balloons',
    els:
      groundLine(1340) +
      E(1024, 700, 190, 420) + TRI(834, 820, 1214, 820, 1024, 1130) +
      C(1024, 560, 110) + C(1024, 560, 70) +
      TRI(834, 540, 834, 880, 640, 920) + TRI(1214, 540, 1214, 880, 1408, 920) +
      OPEN(`M 940 1130 q -40 120 30 200`) + OPEN(`M 1024 1130 q 0 140 0 220`) + OPEN(`M 1108 1130 q 40 120 -30 200`) +
      TRI(964, 280, 1084, 280, 1024, 160) +
      star(400, 350, 70, 30) + star(620, 200, 50, 22) + star(1450, 320, 65, 28) + star(1700, 180, 50, 22) +
      balloon(300, 800, 130) + balloon(1750, 760, 140) +
      C(500, 1100, 30) + C(680, 1220, 26) + C(1380, 1150, 30) + C(1560, 1240, 26) +
      OPEN(`M 150 500 q 60 -120 0 -220`) + OPEN(`M 1900 550 q -60 -120 0 -220`) +
      zigzag(760, 1420, 550, 6, 30),
  },
]

// ===== hanukkah =====
scenes['hanukkah'] = [
  {
    id: 'dreidel', d: 1, regionCount: 10, alt: 'A big spinning dreidel with stars',
    els:
      groundLine(1360) +
      R(824, 420, 400, 440, 30) + TRI(824, 860, 1224, 860, 1024, 1150) +
      R(974, 240, 100, 180, 20) +
      C(1024, 620, 90) +
      OPEN(`M 1210 300 q 120 -60 180 30`) +
      star(400, 500, 90, 38, 6) + star(1650, 450, 90, 38, 6) + star(320, 1000, 60, 26, 6) + star(1720, 1000, 60, 26, 6) +
      C(600, 1250, 50) + C(1450, 1260, 50),
  },
]

function buildMenorah() {
  let els = groundLine(1380) + R(624, 1120, 800, 70, 20) + R(974, 820, 100, 300)
  // arms: 4 arcs each side via open paths + candles
  const xs = [664, 754, 844, 934, 1024, 1114, 1204, 1294, 1384]
  for (let i = 0; i < 9; i++) {
    const x = xs[i]
    const isCenter = i === 4
    const topY = isCenter ? 420 : 560
    els += R(x - 26, topY, 52, isCenter ? 400 : 260) // candle
    els += E(x, topY - 60, 30, 48) // flame
    if (!isCenter) {
      const d = `M ${x} 820 Q ${x} 920 1024 920`
      els += OPEN(d)
    }
  }
  els += star(300, 300, 80, 34, 6) + star(1750, 280, 80, 34, 6) + C(1850, 1250, 60) + C(200, 1220, 60)
  return els
}
scenes['hanukkah'].push({ id: 'menorah', d: 1, regionCount: 18, alt: 'A menorah with nine glowing candles', els: buildMenorah() })

scenes['hanukkah'].push(
  {
    id: 'star-banner', d: 2, regionCount: 28, alt: 'A Star of David with a festive banner and gifts',
    els:
      groundLine(1350) +
      TRI(1024, 350, 744, 840, 1304, 840) + TRI(1024, 1000, 744, 510, 1304, 510) +
      C(1024, 675, 80) +
      OPEN(`M 150 220 Q 1024 420 1898 220`) +
      TRI(450, 300, 570, 310, 510, 440) + TRI(800, 350, 920, 355, 860, 480) + TRI(1150, 355, 1270, 350, 1210, 480) + TRI(1500, 310, 1620, 300, 1560, 440) +
      gift(350, 1150, 200, 170) + gift(1450, 1140, 220, 180) +
      star(250, 700, 70, 30, 6) + star(1800, 650, 70, 30, 6) +
      C(650, 1250, 46) + C(1300, 1260, 46),
  },
  {
    id: 'latkes-plate', d: 2, regionCount: 26, alt: 'A plate of latkes with a fork and cup',
    els:
      groundLine(1200) + R(0, 1200, W, 336, 0) +
      E(1024, 1000, 520, 170) + E(1024, 960, 430, 130) +
      E(850, 920, 150, 70) + E(1160, 900, 160, 75) + E(1010, 840, 140, 65) +
      OPEN(`M 760 900 q 30 20 60 0 m 40 30 q 30 20 60 0`) +
      R(330, 700, 70, 330, 20) + LN(345, 700, 345, 790) + LN(375, 700, 375, 790) + LN(405, 700, 405, 790) +
      R(1600, 760, 200, 260, 24) + OPEN(`M 1800 820 q 110 40 0 160`) +
      E(1700, 760, 100, 26) +
      C(300, 300, 90) + star(600, 250, 60, 26, 6) + star(1500, 220, 70, 30, 6) + star(1800, 400, 55, 24, 6),
  },
  {
    id: 'hanukkah-night', d: 3, regionCount: 60, alt: 'A cozy window with a menorah on a snowy night',
    els:
      R(524, 300, 1000, 900, 20) + R(584, 360, 880, 780, 12) +
      LN(1024, 360, 1024, 1140) + LN(584, 750, 1464, 750) +
      R(824, 1000, 400, 50, 10) + R(994, 860, 60, 140) +
      (() => {
        let e = ''
        const xs = [864, 904, 944, 984, 1024, 1064, 1104, 1144, 1184]
        for (let i = 0; i < 9; i++) {
          const x = xs[i]
          const top = i === 4 ? 820 : 880
          e += R(x - 10, top, 20, i === 4 ? 180 : 120) + E(x, top - 28, 13, 22)
        }
        return e
      })() +
      R(324, 1100, 1400, 90, 20) +
      star(250, 200, 50, 22, 6) + star(700, 150, 40, 18, 6) + star(1350, 170, 45, 20, 6) + star(1800, 240, 50, 22, 6) +
      P(`M 1800 500 a 100 100 0 1 0 55 180 a 80 80 0 1 1 -55 -180 Z`) +
      snowflake(250, 600, 55) + snowflake(200, 1000, 45) + snowflake(1850, 900, 50) + snowflake(1750, 1250, 45) +
      gift(400, 1250, 180, 150) + gift(1500, 1260, 160, 130) +
      C(624, 1250, 40) + C(1424, 1270, 40),
  },
  {
    id: 'gelt-dreidels', d: 3, regionCount: 54, alt: 'Dreidels, coins, and stars to color',
    els:
      (() => {
        let e = ''
        const spots = [
          [420, 480, 1], [1024, 380, -1], [1600, 500, 1],
        ]
        for (const [cx, cy, flip] of spots) {
          e += el('g', { transform: `rotate(${12 * flip} ${cx} ${cy})` },
            R(cx - 130, cy - 140, 260, 280, 24) + TRI(cx - 130, cy + 140, cx + 130, cy + 140, cx, cy + 330) +
            R(cx - 35, cy - 250, 70, 110, 14) + C(cx, cy, 60))
        }
        return e
      })() +
      C(400, 1100, 90) + C(400, 1100, 60) +
      C(700, 1250, 80) + C(700, 1250, 52) +
      C(1024, 1120, 95) + C(1024, 1120, 64) +
      C(1350, 1250, 80) + C(1350, 1250, 52) +
      C(1650, 1100, 90) + C(1650, 1100, 60) +
      star(180, 250, 60, 26, 6) + star(1870, 230, 60, 26, 6) + star(1024, 800, 55, 24, 6) +
      star(150, 800, 45, 20, 6) + star(1900, 800, 45, 20, 6) +
      zigzag(300, 1450, 1450, 14, 26),
  },
)

// ===== valentines =====
scenes['valentines'] = [
  {
    id: 'big-heart', d: 1, regionCount: 10, alt: 'A big heart surrounded by little hearts',
    els:
      heart(1024, 760, 420) + heart(1024, 760, 260) +
      heart(330, 400, 110) + heart(1700, 380, 120) + heart(300, 1100, 90) + heart(1740, 1120, 95) +
      heart(640, 190, 75) + heart(1400, 170, 80) +
      OPEN(`M 100 1400 q 100 -70 200 0 q 100 70 200 0 q 100 -70 200 0 q 100 70 200 0 q 100 -70 200 0 q 100 70 200 0 q 100 -70 200 0 q 100 70 200 0`),
  },
  {
    id: 'love-bug', d: 1, regionCount: 14, alt: 'A happy ladybug with heart spots',
    els:
      groundLine(1320) + hill(1700, 1320, 400, 80) +
      C(1024, 850, 400) + LN(1024, 460, 1024, 1250) +
      C(1024, 420, 160) +
      C(970, 380, 18, { fill: '#000000' }) + C(1078, 380, 18, { fill: '#000000' }) + smile(984, 440, 40) +
      OPEN(`M 950 280 q -40 -90 -110 -110`) + OPEN(`M 1098 280 q 40 -90 110 -110`) + C(830, 160, 26) + C(1218, 160, 26) +
      heart(850, 750, 70) + heart(1200, 750, 70) + heart(900, 1050, 60) + heart(1150, 1050, 60) +
      flower(300, 1150, 70) + flower(1800, 1180, 65) + sun(1850, 220, 90) + cloud(350, 300, 130),
  },
  {
    id: 'flower-bouquet', d: 2, regionCount: 32, alt: 'A bouquet of flowers tied with a bow',
    els:
      groundLine(1400) +
      stemLeaf(824, 620, 1080) + stemLeaf(1024, 540, 1080) + stemLeaf(1224, 620, 1080) +
      flower(824, 540, 95) + flower(1024, 440, 105) + flower(1224, 540, 95) +
      P(`M 904 1080 L 1144 1080 L 1104 1360 L 944 1360 Z`) +
      E(954, 1080, 60, 40) + E(1094, 1080, 60, 40) + C(1024, 1080, 30) +
      heart(400, 400, 90) + heart(1650, 380, 95) + heart(330, 900, 70) + heart(1720, 900, 70) +
      cloud(250, 180, 110) + cloud(1800, 160, 110),
  },
  {
    id: 'valentine-card', d: 2, regionCount: 28, alt: 'A valentine card popping out of an envelope',
    els:
      groundLine(1380) +
      P(`M 424 820 L 1624 820 L 1624 1320 L 424 1320 Z`) +
      P(`M 424 820 L 1024 1120 L 1624 820`) +
      R(624, 420, 800, 500, 20) +
      heart(1024, 640, 170) +
      OPEN(`M 724 520 l 110 0 m -110 60 l 160 0`) + OPEN(`M 1324 520 l -110 0 m 110 60 l -160 0`) +
      heart(300, 300, 90) + heart(1750, 280, 95) + heart(250, 1100, 65) + heart(1800, 1100, 65) +
      star(600, 180, 50, 22) + star(1450, 160, 50, 22),
  },
  {
    id: 'heart-butterflies', d: 3, regionCount: 56, alt: 'Butterflies with heart wings in a garden',
    els:
      groundLine(1330) + hill(400, 1330, 450, 80) + hill(1650, 1330, 420, 70) +
      (() => {
        let e = ''
        const spots = [[600, 500, 1.1], [1300, 400, 1.3], [1024, 900, 0.9]]
        for (const [cx, cy, s] of spots) {
          e += E(cx, cy, 26 * s, 90 * s) + C(cx, cy - 110 * s, 34 * s)
          e += heart(cx - 95 * s, cy - 40 * s, 85 * s) + heart(cx + 95 * s, cy - 40 * s, 85 * s)
          e += heart(cx - 75 * s, cy + 70 * s, 60 * s) + heart(cx + 75 * s, cy + 70 * s, 60 * s)
          e += OPEN(`M ${cx - 10} ${cy - 140 * s} q -30 -50 -60 -60`) + OPEN(`M ${cx + 10} ${cy - 140 * s} q 30 -50 60 -60`)
        }
        return e
      })() +
      flower(260, 1200, 75) + flower(500, 1260, 60) + flower(1550, 1230, 70) + flower(1830, 1180, 60) +
      stemLeaf(260, 1270, 1330) + stemLeaf(1550, 1300, 1330) +
      heart(150, 500, 55) + heart(1900, 550, 55) + heart(1700, 150, 60) + heart(350, 150, 60) +
      sun(1024, 150, 80),
  },
  {
    id: 'love-town', d: 3, regionCount: 62, alt: 'A street of houses decorated with hearts',
    els:
      groundLine(1300) +
      houseBase(250, 850, 380, 350, 190) + windowPane(310, 930, 100, 100) + heart(500, 980, 55) + R(390, 1080, 100, 120) +
      houseBase(850, 800, 400, 400, 210) + heart(1050, 700, 60) + windowPane(910, 890, 100, 100) + windowPane(1090, 890, 100, 100) + R(990, 1070, 110, 130) +
      houseBase(1480, 870, 360, 330, 180) + windowPane(1540, 950, 95, 95) + heart(1720, 1000, 50) + R(1610, 1090, 95, 110) +
      heart(180, 350, 80) + heart(700, 250, 70) + heart(1250, 300, 75) + heart(1850, 350, 70) +
      cloud(450, 150, 110) + cloud(1550, 130, 110) + sun(1950, 150, 70) +
      tree(740, 1290, 120) + tree(1390, 1290, 120) +
      OPEN(`M 100 1420 q 90 -60 180 0 q 90 60 180 0 q 90 -60 180 0 q 90 60 180 0 q 90 -60 180 0 q 90 60 180 0 q 90 -60 180 0 q 90 60 180 0 q 90 -60 180 0`),
  },
]

// ===== halloween =====
scenes['halloween'] = [
  {
    id: 'friendly-pumpkin', d: 1, regionCount: 12, alt: 'A smiling pumpkin in the patch',
    els:
      groundLine(1330) +
      E(1024, 900, 430, 360) + E(1024, 900, 260, 360) + E(1024, 900, 90, 360) +
      R(984, 470, 80, 120, 20) + P(`M 1064 500 q 160 -60 220 40 q -120 60 -220 -40 Z`) +
      TRI(850, 800, 950, 800, 900, 880) + TRI(1098, 800, 1198, 800, 1148, 880) +
      P(`M 820 1000 q 204 130 408 0 q -60 110 -204 110 q -144 0 -204 -110 Z`) +
      star(300, 350, 80, 34) + star(1720, 300, 90, 38) + C(1870, 150, 70) +
      OPEN(`M 200 1330 q 60 -80 140 -60`),
  },
  {
    id: 'happy-ghost', d: 1, regionCount: 10, alt: 'A friendly waving ghost',
    els:
      P(`M 704 1200 L 704 700 a 320 320 0 0 1 640 0 L 1344 1200 q -80 -90 -160 0 q -80 90 -160 0 q -80 -90 -160 0 q -80 90 -160 0 Z`) +
      C(930, 650, 26, { fill: '#000000' }) + C(1120, 650, 26, { fill: '#000000' }) +
      E(1024, 780, 40, 55) +
      OPEN(`M 1344 820 q 140 -40 180 -140`) +
      star(350, 400, 80, 34) + star(1700, 350, 85, 36) + star(300, 1100, 55, 24) + star(1750, 1050, 55, 24) +
      P(`M 1800 170 a 95 95 0 1 0 52 172 a 76 76 0 1 1 -52 -172 Z`) +
      cloud(400, 180, 120),
  },
  {
    id: 'witch-cat', d: 2, regionCount: 30, alt: 'A cat wearing a witch hat on a pumpkin',
    els:
      groundLine(1340) +
      E(1024, 1120, 330, 240) + E(1024, 1120, 190, 240) + R(994, 850, 60, 60, 14) +
      E(1024, 700, 170, 150) +
      TRI(880, 620, 950, 620, 915, 520) + TRI(1098, 620, 1168, 620, 1133, 520) +
      TRI(854, 560, 1194, 560, 1024, 460) + TRI(944, 470, 1104, 470, 1024, 240) + E(1024, 555, 190, 28) +
      C(960, 690, 16, { fill: '#000000' }) + C(1088, 690, 16, { fill: '#000000' }) + TRI(1010, 730, 1038, 730, 1024, 750) +
      OPEN(`M 900 740 l -90 -10 m 90 40 l -90 20`) + OPEN(`M 1148 740 l 90 -10 m -90 40 l 90 20`) +
      OPEN(`M 1330 1100 q 120 -30 110 -150`) +
      star(300, 300, 70, 30) + star(1730, 280, 75, 32) + star(220, 800, 50, 22) + star(1830, 750, 50, 22) +
      C(500, 1250, 40) + C(1550, 1260, 40),
  },
  {
    id: 'candy-basket', d: 2, regionCount: 32, alt: 'A basket overflowing with candy',
    els:
      groundLine(1350) +
      P(`M 584 900 L 1464 900 L 1384 1300 Q 1024 1360 664 1300 Z`) +
      OPEN(`M 584 900 a 440 300 0 0 1 880 0`) +
      LN(730, 940, 700, 1290) + LN(900, 950, 890, 1320) + LN(1150, 950, 1160, 1320) + LN(1320, 940, 1350, 1290) +
      E(800, 850, 80, 55) + TRI(720, 850, 740, 800, 740, 900) + TRI(880, 850, 860, 800, 860, 900) +
      E(1240, 840, 80, 55) + TRI(1160, 840, 1180, 790, 1180, 890) + TRI(1320, 840, 1300, 790, 1300, 890) +
      C(1020, 800, 65) + OPEN(`M 1020 735 q 20 -60 70 -70`) +
      R(420, 1150, 110, 60, 28, { transform: 'rotate(-15 475 1180)' }) +
      R(1540, 1140, 110, 60, 28, { transform: 'rotate(15 1595 1170)' }) +
      star(280, 350, 75, 32) + star(1760, 320, 80, 34) + C(1024, 250, 70) +
      cloud(500, 180, 100) + cloud(1500, 160, 100),
  },
  {
    id: 'friendly-haunted-house', d: 3, regionCount: 66, alt: 'A silly haunted house with pumpkins and bats',
    els:
      groundLine(1300) + hill(350, 1300, 400, 70) +
      R(700, 700, 650, 600) + TRI(640, 700, 1410, 700, 1024, 420) +
      R(950, 520, 150, 180) + TRI(930, 520, 1120, 520, 1024, 400) +
      windowPane(780, 800, 120, 120) + windowPane(1160, 800, 120, 120) + C(1024, 620, 45) +
      R(950, 960, 150, 340, 60) + C(1060, 1140, 12, { fill: '#000000' }) +
      E(500, 1220, 110, 90) + R(480, 1110, 40, 40, 10) + TRI(430, 1180, 470, 1180, 450, 1215) + TRI(530, 1180, 570, 1180, 550, 1215) + smile(460, 1250, 45) +
      E(1600, 1230, 100, 80) + R(1582, 1130, 36, 36, 10) + TRI(1540, 1195, 1575, 1195, 1557, 1225) + TRI(1625, 1195, 1660, 1195, 1642, 1225) + smile(1560, 1255, 40) +
      P(`M 300 400 q 40 -50 80 0 q 10 -40 50 -30 q 40 -10 50 30 q 40 -50 80 0 q -65 70 -130 70 q -65 0 -130 -70 Z`) +
      P(`M 1500 300 q 35 -45 70 0 q 10 -35 45 -27 q 35 -8 45 27 q 35 -45 70 0 q -57 62 -115 62 q -58 0 -115 -62 Z`) +
      P(`M 1850 180 a 90 90 0 1 0 49 162 a 70 70 0 1 1 -49 -162 Z`) +
      star(200, 700, 50, 22) + star(1900, 600, 50, 22) +
      tree(180, 1290, 130) + tree(1880, 1290, 130),
  },
  {
    id: 'trick-or-treat', d: 3, regionCount: 58, alt: 'Pumpkins, candy, and stars for trick or treat night',
    els:
      groundLine(1310) +
      (() => {
        let e = ''
        const pumpkins = [[450, 1120, 1], [1024, 1080, 1.25], [1600, 1120, 1]]
        for (const [cx, cy, s] of pumpkins) {
          e += E(cx, cy, 190 * s, 160 * s) + E(cx, cy, 110 * s, 160 * s) + R(cx - 22 * s, cy - 215 * s, 44 * s, 70 * s, 12)
          e += TRI(cx - 85 * s, cy - 45 * s, cx - 35 * s, cy - 45 * s, cx - 60 * s, cy - 90 * s)
          e += TRI(cx + 35 * s, cy - 45 * s, cx + 85 * s, cy - 45 * s, cx + 60 * s, cy - 90 * s)
          e += P(`M ${cx - 90 * s} ${cy + 20 * s} q ${90 * s} ${70 * s} ${180 * s} 0 q ${-30 * s} ${60 * s} ${-90 * s} ${60 * s} q ${-60 * s} 0 ${-90 * s} ${-60 * s} Z`)
        }
        return e
      })() +
      E(300, 1420, 90, 50) + TRI(220, 1420, 235, 1380, 235, 1460) + TRI(380, 1420, 365, 1380, 365, 1460) +
      E(1750, 1430, 85, 48) + TRI(1675, 1430, 1690, 1392, 1690, 1468) + TRI(1825, 1430, 1810, 1392, 1810, 1468) +
      star(250, 300, 65, 28) + star(600, 180, 50, 22) + star(1024, 300, 60, 26) + star(1450, 180, 50, 22) + star(1800, 320, 65, 28) +
      P(`M 150 600 a 85 85 0 1 0 46 153 a 66 66 0 1 1 -46 -153 Z`) +
      P(`M 850 500 q 35 -45 70 0 q 10 -35 45 -27 q 35 -8 45 27 q 35 -45 70 0 q -57 62 -115 62 q -58 0 -115 -62 Z`) +
      cloud(1700, 550, 100),
  },
]

// ===== dinosaurs =====
scenes['dinosaurs'] = [
  {
    id: 't-rex', d: 1, regionCount: 14, alt: 'A friendly T-rex smiling',
    els:
      groundLine(1330) + hill(1750, 1330, 380, 70) +
      E(900, 950, 330, 260) +
      P(`M 1130 800 q 120 -200 60 -380 q 220 -40 300 140 q 60 160 -80 260 q -140 60 -280 -20 Z`) +
      C(1320, 560, 20, { fill: '#000000' }) + smile(1350, 680, 55) +
      P(`M 620 880 q -220 -20 -280 120 q 140 80 300 20 Z`) +
      R(760, 1150, 90, 180, 30) + R(980, 1160, 90, 170, 30) +
      P(`M 840 700 q 20 -60 60 0 Z`) + P(`M 940 680 q 20 -60 60 0 Z`) + P(`M 1040 700 q 20 -60 60 0 Z`) +
      sun(260, 240, 90) + cloud(1600, 220, 130) + tree(200, 1320, 140),
  },
  {
    id: 'dino-egg', d: 1, regionCount: 12, alt: 'A baby dinosaur hatching from an egg',
    els:
      groundLine(1340) + hill(350, 1340, 420, 80) +
      E(1024, 1000, 330, 300) +
      zigzag(760, 950, 530, 6, 60) +
      C(1024, 560, 170) + C(970, 520, 18, { fill: '#000000' }) + C(1080, 520, 18, { fill: '#000000' }) + smile(984, 600, 45) +
      TRI(950, 420, 1010, 420, 980, 350) + TRI(1040, 420, 1100, 420, 1070, 350) +
      sun(1800, 220, 90) + cloud(350, 250, 130) +
      flower(250, 1180, 60) + flower(1750, 1200, 65) + tree(1900, 1330, 120),
  },
  {
    id: 'triceratops', d: 2, regionCount: 30, alt: 'A triceratops with three horns among plants',
    els:
      groundLine(1320) +
      E(950, 950, 360, 250) +
      C(1400, 780, 190) + P(`M 1340 600 a 240 240 0 0 1 240 170 l -90 40 a 160 160 0 0 0 -150 -120 Z`) +
      TRI(1300, 620, 1350, 640, 1290, 520) + TRI(1440, 620, 1490, 660, 1500, 540) + TRI(1380, 700, 1420, 710, 1410, 600) +
      C(1400, 790, 20, { fill: '#000000' }) + smile(1440, 880, 45) +
      P(`M 590 900 q -200 20 -230 160 q 130 60 260 -30 Z`) +
      R(780, 1140, 90, 180, 30) + R(1050, 1150, 90, 170, 30) +
      C(850, 850, 40) + C(1000, 920, 36) + C(920, 1020, 30) +
      tree(250, 1310, 150) + tree(1850, 1300, 140) + cloud(600, 200, 120) + sun(1750, 200, 85) +
      flower(500, 1220, 55) + flower(1600, 1230, 55),
  },
  {
    id: 'long-neck', d: 2, regionCount: 28, alt: 'A long-neck dinosaur reaching tall trees',
    els:
      groundLine(1330) +
      E(800, 1050, 340, 220) +
      P(`M 1060 950 q 120 -100 100 -420 q 0 -120 100 -120 q 100 0 100 120 l -60 0 q 0 -60 -40 -60 q -40 0 -40 60 q 30 320 -80 460 Z`) +
      C(1310, 470, 70) + C(1290, 450, 14, { fill: '#000000' }) + smile(1320, 500, 30) +
      P(`M 480 1000 q -180 0 -220 120 q 120 60 250 0 Z`) +
      R(650, 1200, 85, 140, 28) + R(880, 1210, 85, 130, 28) +
      C(700, 980, 34) + C(850, 1050, 30) + C(950, 960, 26) +
      tree(1700, 1320, 190) + tree(1920, 1310, 130) +
      cloud(300, 220, 130) + sun(1850, 180, 80) + flower(250, 1230, 55) + flower(1500, 1250, 50),
  },
  {
    id: 'volcano-valley', d: 3, regionCount: 60, alt: 'Dinosaurs near a volcano with palm trees',
    els:
      groundLine(1300) +
      TRI(1350, 1300, 1950, 1300, 1650, 500) + P(`M 1540 640 q 110 70 220 0 l -30 -90 q -80 50 -160 0 Z`) +
      cloud(1650, 380, 150) + cloud(1480, 300, 100) + C(1650, 480, 40) + C(1720, 440, 30) +
      E(600, 1050, 300, 200) + C(930, 880, 120) + C(950, 860, 16, { fill: '#000000' }) + smile(970, 930, 35) +
      P(`M 320 1000 q -160 10 -190 120 q 110 50 220 -20 Z`) +
      R(480, 1180, 80, 130, 26) + R(680, 1190, 80, 120, 26) +
      P(`M 500 920 q 18 -50 50 0 Z`) + P(`M 590 900 q 18 -50 50 0 Z`) + P(`M 680 920 q 18 -50 50 0 Z`) +
      E(1150, 1180, 170, 110) + C(1330, 1090, 70) + C(1345, 1080, 10, { fill: '#000000' }) +
      R(1080, 1260, 55, 80, 20) + R(1200, 1265, 55, 75, 20) +
      R(180, 950, 40, 360) + P(`M 200 950 q -150 -90 -160 -220 q 160 30 160 220 Z`) + P(`M 200 950 q 150 -90 160 -220 q -160 30 -160 220 Z`) + P(`M 200 950 q 0 -180 -60 -260 q 90 60 60 260 Z`) +
      sun(250, 220, 85) + cloud(800, 180, 120) +
      flower(900, 1260, 50) + flower(1850, 1380, 55) + C(400, 1400, 40) + C(1250, 1420, 35),
  },
  {
    id: 'dino-family', d: 3, regionCount: 56, alt: 'A dinosaur family walking together',
    els:
      groundLine(1310) + hill(300, 1310, 380, 60) + hill(1750, 1310, 400, 70) +
      E(700, 950, 320, 220) +
      P(`M 950 850 q 100 -80 80 -340 q 0 -100 90 -100 q 90 0 90 100 l -55 0 q 0 -45 -35 -45 q -35 0 -35 45 q 25 260 -65 380 Z`) +
      C(1175, 430, 60) + C(1160, 415, 12, { fill: '#000000' }) + smile(1185, 455, 26) +
      P(`M 400 900 q -160 0 -195 105 q 105 55 220 0 Z`) +
      R(560, 1100, 80, 170, 26) + R(790, 1110, 80, 160, 26) +
      E(1450, 1120, 200, 140) + C(1660, 1010, 80) + C(1672, 1000, 10, { fill: '#000000' }) + smile(1680, 1040, 22) +
      P(`M 1270 1080 q -110 0 -135 75 q 75 40 155 0 Z`) +
      R(1360, 1210, 55, 100, 20) + R(1500, 1215, 55, 95, 20) +
      TRI(600, 740, 650, 740, 625, 690) + TRI(700, 730, 750, 730, 725, 680) + TRI(800, 740, 850, 740, 825, 690) +
      TRI(1400, 990, 1440, 990, 1420, 950) + TRI(1470, 985, 1510, 985, 1490, 945) +
      tree(180, 1290, 140) + tree(1920, 1290, 150) +
      sun(1800, 200, 85) + cloud(400, 200, 130) + cloud(1100, 150, 100) +
      flower(1050, 1260, 50) + flower(250, 1200, 55) + C(950, 1400, 35),
  },
]

// ===== animals =====
scenes['animals'] = [
  {
    id: 'lion', d: 1, regionCount: 12, alt: 'A smiling lion with a big mane',
    els:
      groundLine(1330) +
      C(1024, 760, 430) +
      (() => {
        let e = ''
        for (let i = 0; i < 12; i++) {
          const a = (Math.PI * 2 * i) / 12
          e += TRI(
            Math.round(1024 + Math.cos(a - 0.14) * 430), Math.round(760 + Math.sin(a - 0.14) * 430),
            Math.round(1024 + Math.cos(a + 0.14) * 430), Math.round(760 + Math.sin(a + 0.14) * 430),
            Math.round(1024 + Math.cos(a) * 540), Math.round(760 + Math.sin(a) * 540),
          )
        }
        return e
      })() +
      C(1024, 760, 300) +
      C(930, 690, 22, { fill: '#000000' }) + C(1118, 690, 22, { fill: '#000000' }) +
      E(1024, 800, 50, 36) + smile(974, 870, 50) +
      sun(250, 220, 85) + cloud(1750, 230, 120),
  },
  {
    id: 'elephant', d: 1, regionCount: 14, alt: 'A happy elephant spraying water',
    els:
      groundLine(1330) +
      E(950, 950, 380, 280) + C(1330, 700, 190) +
      E(1230, 560, 110, 150) +
      P(`M 1450 740 q 160 40 150 200 q -10 120 -120 120 l 0 -70 q 60 0 60 -60 q 0 -100 -110 -120 Z`) +
      C(1360, 680, 18, { fill: '#000000' }) +
      R(720, 1140, 100, 190, 34) + R(960, 1150, 100, 180, 34) +
      OPEN(`M 600 900 q -80 40 -60 130`) +
      C(1620, 480, 26) + C(1690, 400, 20) + C(1580, 380, 16) +
      sun(260, 230, 85) + cloud(700, 200, 120) + flower(250, 1220, 60) + flower(1850, 1250, 55),
  },
  {
    id: 'giraffe', d: 2, regionCount: 30, alt: 'A tall giraffe eating leaves',
    els:
      groundLine(1340) +
      E(850, 1080, 280, 200) +
      P(`M 1050 950 L 1200 420 q 10 -60 70 -60 q 60 0 70 60 L 1420 950 q -90 -60 -185 -60 q -95 0 -205 60 Z`) +
      C(1270, 330, 90) + E(1340, 380, 60, 40) +
      C(1250, 310, 14, { fill: '#000000' }) +
      LN(1230, 250, 1210, 180) + C(1210, 170, 18) + LN(1300, 245, 1320, 175) + C(1322, 165, 18) +
      R(680, 1230, 75, 120, 24) + R(900, 1240, 75, 110, 24) +
      C(1150, 650, 34) + C(1240, 800, 30) + C(1330, 640, 28) + C(900, 1000, 36) + C(760, 1080, 30) +
      tree(1800, 1330, 200) + C(1800, 950, 60) +
      sun(250, 220, 80) + cloud(600, 180, 110) + flower(300, 1240, 55),
  },
  {
    id: 'panda-bamboo', d: 2, regionCount: 28, alt: 'A panda munching bamboo',
    els:
      groundLine(1350) +
      E(1024, 1020, 330, 280) + C(1024, 580, 230) +
      C(850, 420, 70) + C(1198, 420, 70) +
      E(950, 550, 55, 70) + E(1098, 550, 55, 70) +
      C(950, 560, 18, { fill: '#FFFFFF' }) + C(1098, 560, 18, { fill: '#FFFFFF' }) +
      E(1024, 650, 40, 30) + smile(994, 700, 30) +
      E(800, 950, 90, 130) + E(1250, 950, 90, 130) +
      R(1400, 500, 40, 700) + LN(1400, 650, 1440, 650) + LN(1400, 850, 1440, 850) + LN(1400, 1050, 1440, 1050) +
      P(`M 1420 500 q 80 -80 160 -60 q -40 90 -160 60 Z`) + P(`M 1440 700 q 90 -40 150 10 q -70 70 -150 -10 Z`) +
      R(500, 600, 36, 600) + P(`M 518 600 q 70 -70 140 -50 q -35 80 -140 50 Z`) +
      sun(250, 220, 80) + cloud(1750, 200, 120),
  },
  {
    id: 'owl-night', d: 3, regionCount: 54, alt: 'A wise owl on a branch under the moon',
    els:
      R(100, 1050, 1848, 60, 28) +
      E(1024, 700, 300, 380) +
      C(920, 520, 110) + C(1128, 520, 110) + C(920, 520, 60) + C(1128, 520, 60) + C(920, 520, 22, { fill: '#000000' }) + C(1128, 520, 22, { fill: '#000000' }) +
      TRI(990, 580, 1058, 580, 1024, 650) +
      TRI(830, 380, 920, 420, 860, 300) + TRI(1128, 420, 1218, 380, 1188, 300) +
      P(`M 744 650 q -90 150 -20 330 q 90 40 110 -60 Z`) + P(`M 1304 650 q 90 150 20 330 q -90 40 -110 -60 Z`) +
      scallopRow(870, 780, 310, 4) + scallopRow(840, 870, 370, 4) + scallopRow(880, 960, 290, 3) +
      TRI(950, 1080, 1000, 1080, 975, 1130) + TRI(1050, 1080, 1100, 1080, 1075, 1130) +
      P(`M 1700 200 a 110 110 0 1 0 60 200 a 88 88 0 1 1 -60 -200 Z`) +
      star(250, 300, 55, 24) + star(500, 180, 45, 20) + star(1450, 150, 45, 20) + star(1900, 400, 50, 22) + star(350, 700, 40, 18) +
      E(350, 1050, 80, 26) + E(1700, 1050, 80, 26) +
      C(250, 1350, 50) + C(1800, 1350, 50) + flower(600, 1300, 55) + flower(1450, 1300, 55),
  },
  {
    id: 'jungle-friends', d: 3, regionCount: 62, alt: 'A monkey, parrot, and snake in the jungle',
    els:
      groundLine(1320) +
      R(300, 400, 60, 920) + C(330, 350, 130) + C(230, 420, 90) + C(430, 420, 90) +
      R(1650, 350, 60, 970) + C(1680, 300, 140) + C(1570, 380, 95) + C(1790, 380, 95) +
      C(850, 800, 160) + C(790, 750, 55) + C(910, 750, 55) + E(850, 840, 70, 55) +
      C(820, 760, 12, { fill: '#000000' }) + C(880, 760, 12, { fill: '#000000' }) + smile(820, 850, 32) +
      E(850, 1070, 130, 150) + OPEN(`M 970 1120 q 140 30 150 -110 q 5 -60 -40 -70`) +
      E(1350, 600, 90, 120) + C(1350, 440, 60) + TRI(1400, 430, 1450, 450, 1420, 470) + C(1335, 430, 10, { fill: '#000000' }) +
      P(`M 1300 560 q -80 60 -60 160 q 60 -10 90 -80 Z`) +
      OPEN(`M 500 1320 q 60 -120 160 -60 q 100 60 160 0 q 60 -60 140 -20 q 80 40 120 -20`) +
      C(1120, 1210, 40) + C(1105, 1200, 8, { fill: '#000000' }) +
      flower(550, 1230, 60) + flower(1250, 1270, 55) + flower(1850, 1240, 60) +
      sun(1024, 160, 80) + cloud(500, 150, 100) + cloud(1550, 130, 95),
  },
]

// ===== space =====
scenes['space'] = [
  {
    id: 'rocket', d: 1, regionCount: 12, alt: 'A rocket blasting off to the stars',
    els:
      E(1024, 650, 200, 420) + TRI(824, 820, 1224, 820, 1024, 1150) +
      C(1024, 520, 110) + C(1024, 520, 70) +
      TRI(824, 500, 824, 850, 630, 890) + TRI(1224, 500, 1224, 850, 1418, 890) +
      P(`M 924 1150 q 100 230 200 0 q -50 110 -100 110 q -50 0 -100 -110 Z`) +
      TRI(964, 230, 1084, 230, 1024, 120) +
      star(300, 350, 80, 34) + star(1700, 300, 85, 36) + star(350, 1100, 55, 24) + star(1750, 1000, 60, 26) +
      C(1800, 1350, 90) + C(250, 1350, 70),
  },
  {
    id: 'ringed-planet', d: 1, regionCount: 10, alt: 'A smiling planet with big rings',
    els:
      C(1024, 768, 380) +
      E(1024, 768, 620, 150) + E(1024, 768, 500, 110) +
      C(900, 680, 24, { fill: '#000000' }) + C(1148, 680, 24, { fill: '#000000' }) + smile(954, 820, 70) +
      C(880, 560, 50) + C(1200, 920, 44) +
      star(250, 300, 75, 32) + star(1780, 280, 80, 34) + star(300, 1250, 60, 26) + star(1750, 1230, 60, 26) +
      C(200, 800, 50),
  },
  {
    id: 'astronaut', d: 2, regionCount: 30, alt: 'An astronaut waving in space',
    els:
      C(1024, 480, 230) + C(1024, 480, 170) +
      C(960, 450, 18, { fill: '#000000' }) + C(1088, 450, 18, { fill: '#000000' }) + smile(984, 520, 40) +
      R(854, 700, 340, 400, 60) + R(934, 760, 180, 160, 20) + C(1024, 840, 40) +
      R(700, 740, 160, 90, 44, { transform: 'rotate(-40 780 785)' }) + C(660, 680, 55) +
      R(1190, 740, 160, 90, 44, { transform: 'rotate(40 1270 785)' }) + C(1390, 680, 55) +
      R(880, 1100, 110, 200, 40) + R(1060, 1100, 110, 200, 40) +
      E(935, 1310, 85, 40) + E(1115, 1310, 85, 40) +
      star(300, 300, 70, 30) + star(1750, 250, 75, 32) + star(250, 1100, 55, 24) + star(1800, 1150, 55, 24) +
      C(350, 700, 80) + C(380, 670, 24) + C(320, 730, 16) +
      C(1700, 900, 60),
  },
  {
    id: 'moon-base', d: 2, regionCount: 28, alt: 'A base on the moon with a flag and crater holes',
    els:
      P(`M 0 1100 Q 512 980 1024 1100 Q 1536 1220 2048 1100 L 2048 1536 L 0 1536 Z`) +
      E(400, 1250, 100, 40) + E(1024, 1320, 120, 45) + E(1600, 1230, 90, 36) +
      C(900, 850, 280) + R(620, 850, 560, 260) +
      R(850, 950, 120, 160, 16) + windowPane(700, 880, 90, 90) + windowPane(1010, 880, 90, 90) +
      R(1400, 700, 20, 420) + P(`M 1420 700 L 1700 760 L 1420 820 Z`) +
      OPEN(`M 1420 740 l 230 30`) +
      star(250, 300, 65, 28) + star(650, 180, 50, 22) + star(1500, 200, 55, 24) + star(1850, 350, 60, 26) +
      C(1800, 850, 50) + C(200, 700, 60) + C(240, 680, 18),
  },
  {
    id: 'space-parade', d: 3, regionCount: 58, alt: 'Rockets, planets, and a comet parade across space',
    els:
      el('g', { transform: 'rotate(-20 600 500)' },
        E(600, 500, 110, 230) + TRI(490, 590, 710, 590, 600, 780) + C(600, 430, 60) +
        TRI(490, 420, 490, 610, 390, 640) + TRI(710, 420, 710, 610, 810, 640) +
        P(`M 540 780 q 60 140 120 0 Z`)) +
      C(1350, 450, 200) + E(1350, 450, 330, 80) + C(1290, 380, 16, { fill: '#000000' }) + C(1410, 380, 16, { fill: '#000000' }) + smile(1310, 480, 40) +
      C(1750, 950, 130) + C(1700, 900, 36) + C(1800, 1000, 28) + C(1760, 950, 18) +
      C(450, 1100, 150) + E(450, 1100, 250, 60) +
      C(1050, 1250, 90) + OPEN(`M 1140 1250 q 260 -40 420 60`) + OPEN(`M 1130 1200 q 240 -80 400 -20`) +
      star(200, 250, 55, 24) + star(900, 150, 45, 20) + star(1700, 180, 50, 22) + star(1950, 500, 40, 18) +
      star(150, 700, 40, 18) + star(900, 800, 42, 19) + star(1500, 1300, 45, 20) + star(250, 1400, 45, 20) +
      C(1024, 650, 30) + C(700, 900, 24),
  },
  {
    id: 'friendly-ufo', d: 3, regionCount: 52, alt: 'A friendly alien waving from a flying saucer',
    els:
      groundLine(1340) + hill(1700, 1340, 400, 80) +
      E(1024, 700, 460, 140) + E(1024, 560, 240, 160) +
      C(950, 540, 16, { fill: '#000000' }) + C(1098, 540, 16, { fill: '#000000' }) + smile(974, 590, 40) +
      LN(1024, 400, 1024, 320) + C(1024, 300, 26) +
      C(700, 700, 36) + C(860, 740, 36) + C(1024, 760, 36) + C(1188, 740, 36) + C(1350, 700, 36) +
      TRI(820, 830, 1230, 830, 1024, 1180) +
      E(560, 1250, 110, 80) + C(560, 1120, 60) + C(545, 1110, 10, { fill: '#000000' }) + smile(545, 1140, 20) +
      OPEN(`M 500 1070 q -20 -50 10 -70`) + C(508, 990, 14) + OPEN(`M 620 1070 q 20 -50 -10 -70`) + C(612, 990, 14) +
      star(250, 300, 60, 26) + star(600, 180, 48, 21) + star(1450, 200, 52, 23) + star(1850, 320, 58, 25) +
      C(1800, 150, 70) + C(200, 1000, 46) +
      tree(1900, 1330, 130) + flower(300, 1420, 50) + flower(1500, 1430, 50),
  },
]

// ===== vehicles =====
scenes['vehicles'] = [
  {
    id: 'happy-car', d: 1, regionCount: 12, alt: 'A happy little car on the road',
    els:
      groundLine(1250) +
      P(`M 424 1100 L 424 950 q 0 -60 60 -60 L 640 890 L 760 700 q 20 -40 70 -40 L 1250 660 q 50 0 70 40 L 1440 890 L 1580 890 q 60 0 60 60 L 1640 1100 Z`) +
      R(820, 740, 180, 150, 16) + R(1080, 740, 180, 150, 16) +
      wheel(700, 1100, 110) + wheel(1360, 1100, 110) +
      C(530, 1000, 30) + C(1580, 1000, 30) +
      sun(260, 230, 85) + cloud(1750, 250, 130) + cloud(1300, 170, 90) +
      LN(300, 1400, 500, 1400) + LN(700, 1400, 900, 1400) + LN(1100, 1400, 1300, 1400) + LN(1500, 1400, 1700, 1400),
  },
  {
    id: 'choo-choo-train', d: 1, regionCount: 14, alt: 'A choo choo train with a smiling face',
    els:
      groundLine(1260) +
      R(400, 800, 500, 400, 30) + R(900, 700, 300, 500, 20) + R(930, 760, 240, 160, 16) +
      C(1050, 840, 22, { fill: '#000000' }) + C(1130, 840, 22, { fill: '#000000' }) +
      R(1000, 480, 100, 220) + E(1050, 440, 90, 50) +
      wheel(540, 1230, 95) + wheel(780, 1230, 95) + wheel(1050, 1230, 95) +
      cloud(1050, 280, 110) + cloud(1250, 180, 90) +
      sun(250, 220, 80) + cloud(1750, 300, 120) +
      LN(300, 1380, 1800, 1380) + LN(350, 1330, 350, 1380) + LN(650, 1330, 650, 1380) + LN(950, 1330, 950, 1380) + LN(1250, 1330, 1250, 1380) + LN(1550, 1330, 1550, 1380),
  },
  {
    id: 'fire-truck', d: 2, regionCount: 32, alt: 'A fire truck with a long ladder',
    els:
      groundLine(1260) +
      R(350, 800, 800, 400, 20) + R(1150, 650, 450, 550, 20) +
      R(1210, 720, 160, 160, 14) + R(1420, 720, 120, 160, 14) +
      wheel(560, 1250, 110) + wheel(960, 1250, 110) + wheel(1400, 1250, 110) +
      R(380, 850, 740, 60) +
      el('g', { transform: 'rotate(-18 700 760)' },
        R(400, 730, 620, 50, 14) + LN(460, 730, 460, 780) + LN(560, 730, 560, 780) + LN(660, 730, 660, 780) + LN(760, 730, 760, 780) + LN(860, 730, 860, 780) + LN(960, 730, 960, 780)) +
      R(1240, 560, 90, 90, 20) + C(1285, 540, 34) +
      C(420, 950, 40) + C(1600, 1000, 36) +
      sun(260, 220, 80) + cloud(800, 180, 120) + cloud(1700, 250, 110) +
      LN(200, 1400, 600, 1400) + LN(900, 1400, 1300, 1400) + LN(1600, 1400, 1900, 1400),
  },
  {
    id: 'airplane', d: 2, regionCount: 26, alt: 'An airplane flying through the clouds',
    els:
      E(1024, 700, 520, 150) + C(1500, 680, 90) +
      P(`M 900 620 L 650 320 L 820 320 L 1080 580 Z`) +
      P(`M 900 790 L 650 1080 L 820 1080 L 1080 830 Z`) +
      P(`M 560 640 L 400 480 L 500 480 L 640 620 Z`) + P(`M 560 760 L 400 920 L 500 920 L 640 780 Z`) +
      TRI(504, 640, 504, 760, 380, 700) +
      C(1200, 650, 44) + C(1330, 660, 44) + C(1070, 650, 44) +
      C(1470, 670, 20, { fill: '#000000' }) + smile(1480, 720, 26) +
      cloud(300, 300, 150) + cloud(1700, 250, 130) + cloud(400, 1150, 140) + cloud(1600, 1150, 150) + cloud(1024, 1350, 120) +
      sun(1900, 150, 75) + star(200, 800, 40, 18),
  },
  {
    id: 'construction-site', d: 3, regionCount: 60, alt: 'A digger and dump truck at a construction site',
    els:
      groundLine(1270) +
      R(300, 950, 520, 250, 20) + R(820, 850, 200, 350, 16) +
      wheel(420, 1250, 95) + wheel(700, 1250, 95) +
      el('g', {},
        R(840, 650, 420, 60, 18, { transform: 'rotate(25 840 680)' }) +
        R(1180, 850, 320, 55, 16, { transform: 'rotate(-35 1180 877)' }) +
        P(`M 1390 650 L 1560 650 L 1540 800 Q 1465 840 1390 800 Z`)) +
      R(880, 900, 100, 100, 12) +
      R(1450, 1000, 420, 200, 16) + P(`M 1500 1000 L 1840 1000 L 1800 850 L 1560 850 Z`) +
      wheel(1550, 1250, 85) + wheel(1780, 1250, 85) +
      C(1000, 1420, 60) + C(1150, 1440, 45) + C(880, 1450, 40) +
      TRI(150, 1270, 270, 1270, 210, 1100) + E(210, 1100, 60, 24) +
      TRI(1150, 1270, 1270, 1270, 1210, 1100) + E(1210, 1100, 60, 24) +
      sun(250, 220, 80) + cloud(700, 180, 110) + cloud(1500, 150, 100) +
      star(1850, 350, 45, 20) +
      zigzag(300, 1420, 500, 6, 24) + zigzag(1300, 1430, 450, 5, 24),
  },
  {
    id: 'busy-road', d: 3, regionCount: 58, alt: 'A busy road with a bus, cars, and a traffic light',
    els:
      groundLine(1150) + LN(0, 1420, W, 1420) +
      LN(150, 1285, 330, 1285) + LN(500, 1285, 680, 1285) + LN(850, 1285, 1030, 1285) + LN(1200, 1285, 1380, 1285) + LN(1550, 1285, 1730, 1285) +
      R(250, 800, 700, 330, 24) +
      windowPane(300, 850, 120, 110) + windowPane(470, 850, 120, 110) + windowPane(640, 850, 120, 110) + R(810, 850, 100, 180, 10) +
      wheel(420, 1130, 85) + wheel(800, 1130, 85) +
      P(`M 1150 1120 L 1150 1000 q 0 -45 45 -45 L 1310 940 L 1390 830 q 18 -30 55 -30 L 1640 800 q 40 0 55 30 L 1770 940 L 1850 950 q 45 0 45 45 L 1895 1120 Z`) +
      R(1440, 860, 120, 100, 12) + R(1620, 860, 120, 100, 12) +
      wheel(1300, 1120, 80) + wheel(1750, 1120, 80) +
      R(1000, 400, 90, 300, 20) + LN(1045, 700, 1045, 800) +
      C(1045, 470, 30) + C(1045, 550, 30) + C(1045, 630, 30) +
      houseBase(200, 450, 300, 250, 140) + windowPane(260, 510, 80, 80) + R(360, 560, 80, 140) +
      houseBase(1550, 420, 320, 260, 150) + windowPane(1610, 480, 85, 85) + windowPane(1750, 480, 85, 85) +
      sun(1950, 150, 70) + cloud(700, 150, 110) + cloud(1300, 120, 95) +
      tree(620, 740, 110) + tree(1480, 700, 100),
  },
]

// ===== ocean =====
scenes['ocean'] = [
  {
    id: 'whale', d: 1, regionCount: 12, alt: 'A happy whale spouting water',
    els:
      wave(0, 1250, W, 10, 60) +
      E(1000, 850, 480, 300) +
      P(`M 1460 800 q 180 -80 220 -200 q 60 160 -60 280 q 100 20 160 120 q -160 40 -320 -80 Z`) +
      C(700, 780, 24, { fill: '#000000' }) + smile(640, 900, 60) +
      P(`M 850 560 q -20 -120 40 -180 m -40 180 q -80 -90 -60 -180 m 60 180 q 40 -100 120 -140`) +
      E(950, 1000, 90, 40) +
      sun(250, 220, 85) + cloud(1700, 230, 120) + cloud(500, 180, 100) +
      C(300, 1400, 40) + C(1750, 1420, 36) + star(1900, 500, 50, 22),
  },
  {
    id: 'smiley-fish', d: 1, regionCount: 12, alt: 'A big smiling fish blowing bubbles',
    els:
      wave(0, 300, W, 10, 50) +
      E(950, 850, 420, 300) + TRI(1370, 850, 1700, 650, 1700, 1050) +
      C(700, 760, 26, { fill: '#000000' }) + smile(640, 900, 55) +
      P(`M 850 560 q 100 -80 200 0 q -100 60 -200 0 Z`) + P(`M 900 1140 q 100 -40 180 20 q -90 60 -180 -20 Z`) +
      OPEN(`M 620 850 q 60 60 120 0`) +
      C(400, 500, 40) + C(330, 620, 30) + C(450, 680, 24) +
      P(`M 150 1300 q 30 -80 0 -160 q 60 50 60 110 Z`) + P(`M 1900 1250 q 30 -80 0 -160 q 60 50 60 110 Z`) +
      star(1850, 1400, 55, 24, 5),
  },
  {
    id: 'octopus', d: 2, regionCount: 30, alt: 'A friendly octopus waving all its arms',
    els:
      wave(0, 280, W, 10, 45) +
      C(1024, 600, 300) +
      C(930, 540, 22, { fill: '#000000' }) + C(1118, 540, 22, { fill: '#000000' }) + smile(964, 650, 55) +
      OPEN(`M 760 800 q -120 150 -60 320 q 40 100 -60 140`) +
      OPEN(`M 900 870 q -60 180 20 330 q 30 80 -40 120`) +
      OPEN(`M 1024 890 q 0 200 40 330 q 20 80 -30 130`) +
      OPEN(`M 1148 870 q 60 180 -20 330 q -30 80 40 120`) +
      OPEN(`M 1288 800 q 120 150 60 320 q -40 100 60 140`) +
      C(600, 1250, 44) + C(1450, 1250, 44) +
      star(300, 1350, 60, 26, 5) + star(1750, 1380, 55, 24, 5) +
      C(350, 550, 36) + C(280, 680, 26) + C(1700, 600, 36) + C(1780, 720, 26) +
      P(`M 180 1050 q 30 -70 0 -140 q 50 45 50 95 Z`) + P(`M 1880 1000 q 30 -70 0 -140 q 50 45 50 95 Z`),
  },
  {
    id: 'sea-turtle', d: 2, regionCount: 32, alt: 'A sea turtle swimming over coral',
    els:
      wave(0, 270, W, 10, 45) +
      E(1000, 750, 380, 280) +
      C(700, 850, 36) + C(850, 700, 40) + C(1020, 650, 42) + C(1190, 700, 40) + C(1310, 850, 36) + C(1000, 820, 46) + C(860, 880, 36) + C(1150, 880, 36) +
      C(1440, 650, 110) + C(1470, 630, 16, { fill: '#000000' }) + smile(1470, 680, 30) +
      P(`M 680 600 q -160 -80 -280 -20 q 80 100 240 80 Z`) +
      P(`M 680 900 q -160 80 -280 20 q 80 -100 240 -80 Z`) +
      P(`M 1350 950 q 60 100 160 90 q -20 -110 -110 -140 Z`) +
      P(`M 300 1300 q -20 -150 40 -220 q 40 80 20 220 Z`) + P(`M 420 1300 q 0 -100 50 -160 q 30 70 10 160 Z`) +
      P(`M 1650 1320 q -20 -150 40 -220 q 40 80 20 220 Z`) + P(`M 1780 1320 q 0 -100 50 -160 q 30 70 10 160 Z`) +
      C(550, 480, 30) + C(1700, 450, 34) + star(1000, 1350, 55, 24, 5) + C(150, 700, 26),
  },
  {
    id: 'coral-reef', d: 3, regionCount: 64, alt: 'A coral reef full of fish and sea plants',
    els:
      wave(0, 260, W, 10, 40) +
      P(`M 150 1450 q -30 -220 60 -320 q 50 120 30 320 Z`) + P(`M 290 1450 q 0 -160 70 -240 q 45 100 20 240 Z`) +
      P(`M 1700 1450 q -30 -220 60 -320 q 50 120 30 320 Z`) + P(`M 1850 1450 q 0 -160 70 -240 q 45 100 20 240 Z`) +
      (() => {
        let e = ''
        for (let i = 0; i < 5; i++) e += C(480 + i * 18, 1420 - i * 85, 26 + (i % 2) * 6)
        return e
      })() +
      E(700, 600, 160, 110) + TRI(860, 600, 990, 520, 990, 680) + C(610, 570, 16, { fill: '#000000' }) + OPEN(`M 560 600 q 40 40 80 0`) +
      E(1300, 500, 140, 95) + TRI(1440, 500, 1550, 430, 1550, 570) + C(1220, 475, 14, { fill: '#000000' }) +
      E(1050, 900, 130, 90) + TRI(1180, 900, 1290, 830, 1290, 970) + C(975, 880, 13, { fill: '#000000' }) +
      E(500, 950, 110, 75) + TRI(610, 950, 700, 890, 700, 1010) + C(440, 930, 12, { fill: '#000000' }) +
      star(1500, 1350, 70, 30, 5) + star(900, 1400, 55, 24, 5) +
      C(1600, 800, 60) + C(1600, 800, 30) +
      C(250, 500, 30) + C(320, 400, 24) + C(1750, 350, 28) + C(1050, 350, 26) +
      scallopRow(600, 1456, 900, 9) +
      E(1350, 1150, 90, 55) + E(1330, 1140, 12, 8, { fill: '#000000' }) + TRI(1440, 1150, 1510, 1110, 1510, 1190),
  },
  {
    id: 'submarine', d: 3, regionCount: 56, alt: 'A yellow submarine exploring the deep sea',
    els:
      wave(0, 250, W, 10, 40) +
      E(1000, 800, 450, 230) +
      R(880, 480, 240, 120, 30) + R(960, 380, 80, 110) + C(1000, 360, 34) +
      C(760, 800, 70) + C(1000, 800, 70) + C(1240, 800, 70) +
      C(760, 800, 40) + C(1000, 800, 40) + C(1240, 800, 40) +
      P(`M 1450 740 L 1640 660 L 1640 940 L 1450 860 Z`) +
      E(560, 1030, 90, 36) +
      C(420, 600, 34) + C(350, 480, 28) + C(480, 420, 22) + C(1650, 500, 30) + C(1720, 380, 24) +
      P(`M 200 1450 q -25 -190 50 -270 q 45 100 25 270 Z`) + P(`M 320 1450 q 0 -140 60 -200 q 38 85 15 200 Z`) +
      P(`M 1750 1450 q -25 -190 50 -270 q 45 100 25 270 Z`) + P(`M 1870 1450 q 0 -140 60 -200 q 38 85 15 200 Z`) +
      E(600, 1300, 100, 65) + TRI(700, 1300, 790, 1250, 790, 1350) + C(545, 1285, 12, { fill: '#000000' }) +
      E(1450, 1250, 90, 60) + TRI(1360, 1250, 1280, 1205, 1280, 1295) + C(1500, 1235, 11, { fill: '#000000' }) +
      star(1100, 1400, 60, 26, 5) + C(900, 1380, 30) +
      scallopRow(400, 1490, 1200, 12),
  },
]

// ===== farm =====
scenes['farm'] = [
  {
    id: 'big-barn', d: 1, regionCount: 14, alt: 'A big red barn with doors and hay',
    els:
      groundLine(1300) + hill(1800, 1300, 380, 70) +
      R(600, 700, 850, 600) + P(`M 540 700 L 1024 420 L 1510 700 Z`) +
      R(900, 950, 250, 350) + LN(900, 950, 1150, 1300) + LN(1150, 950, 900, 1300) +
      windowPane(700, 800, 120, 120) + windowPane(1230, 800, 120, 120) +
      C(1024, 600, 60) +
      E(350, 1250, 120, 70) + LN(290, 1200, 410, 1300) + LN(410, 1200, 290, 1300) +
      sun(250, 220, 85) + cloud(1700, 200, 120) +
      flower(1750, 1200, 55) + flower(200, 1420, 50),
  },
  {
    id: 'happy-cow', d: 1, regionCount: 14, alt: 'A happy cow in the meadow',
    els:
      groundLine(1330) + hill(300, 1330, 400, 70) +
      E(1000, 950, 380, 260) +
      C(1380, 700, 160) + E(1380, 790, 110, 70) +
      C(1330, 660, 18, { fill: '#000000' }) + C(1430, 660, 18, { fill: '#000000' }) +
      C(1345, 790, 14, { fill: '#000000' }) + C(1415, 790, 14, { fill: '#000000' }) +
      E(1260, 560, 55, 30, { transform: 'rotate(-30 1260 560)' }) + E(1500, 560, 55, 30, { transform: 'rotate(30 1500 560)' }) +
      R(770, 1150, 90, 180, 30) + R(1080, 1160, 90, 170, 30) +
      E(850, 870, 90, 60) + E(1080, 1000, 80, 55) +
      OPEN(`M 620 900 q -70 30 -60 110`) + C(555, 1030, 22) +
      sun(1850, 200, 80) + cloud(500, 200, 120) + flower(250, 1200, 55) + flower(1800, 1250, 55),
  },
  {
    id: 'pig-in-mud', d: 2, regionCount: 26, alt: 'A pig splashing in a mud puddle',
    els:
      groundLine(1320) +
      E(1024, 1250, 520, 130) +
      E(1000, 880, 320, 240) + C(1280, 720, 130) +
      E(1310, 760, 60, 45) + C(1292, 755, 10, { fill: '#000000' }) + C(1330, 755, 10, { fill: '#000000' }) +
      C(1250, 640, 15, { fill: '#000000' }) +
      TRI(1200, 600, 1260, 590, 1230, 530) + TRI(1320, 590, 1380, 600, 1350, 530) +
      R(820, 1080, 80, 130, 26) + R(1060, 1090, 80, 120, 26) +
      OPEN(`M 690 820 q -60 -40 -40 -100 q 50 -20 60 40 q 10 50 -20 60`) +
      C(550, 1230, 36) + C(1500, 1250, 32) + C(700, 1300, 26) +
      sun(260, 220, 80) + cloud(900, 180, 110) + cloud(1650, 230, 110) +
      flower(200, 1150, 55) + flower(1850, 1120, 55) + tree(1900, 1310, 120),
  },
  {
    id: 'hen-and-chicks', d: 2, regionCount: 30, alt: 'A mother hen with her little chicks',
    els:
      groundLine(1340) +
      E(900, 950, 280, 240) + C(1130, 750, 110) +
      TRI(1230, 740, 1300, 760, 1240, 780) + C(1155, 725, 14, { fill: '#000000' }) +
      P(`M 1090 640 q 0 -50 40 -50 q -10 40 20 40 q -5 40 -60 10 Z`) +
      P(`M 680 850 q -120 -40 -160 40 q 60 70 170 30 Z`) +
      P(`M 850 1120 q -40 70 20 70 m 60 -70 q -40 70 20 70`) +
      TRI(880, 870, 940, 870, 910, 930) +
      C(450, 1230, 90) + C(520, 1160, 55) + TRI(570, 1150, 610, 1160, 575, 1175) + C(535, 1148, 9, { fill: '#000000' }) +
      C(1450, 1250, 85) + C(1515, 1185, 52) + TRI(1562, 1175, 1600, 1185, 1567, 1200) + C(1528, 1173, 8, { fill: '#000000' }) +
      C(1700, 1300, 80) + C(1762, 1240, 50) + TRI(1808, 1230, 1845, 1240, 1812, 1255) + C(1775, 1228, 8, { fill: '#000000' }) +
      sun(250, 220, 80) + cloud(1600, 180, 120) +
      flower(200, 1150, 50) + flower(1150, 1400, 45) + zigzag(100, 1450, 500, 6, 22),
  },
  {
    id: 'tractor-field', d: 3, regionCount: 58, alt: 'A tractor working in the field rows',
    els:
      groundLine(1200) +
      OPEN(`M 0 1300 L 2048 1300`) + OPEN(`M 0 1400 L 2048 1400`) +
      (() => {
        let e = ''
        for (let x = 150; x < 2000; x += 180) e += P(`M ${x} 1250 q 20 -40 40 0 Z`) + P(`M ${x + 60} 1350 q 20 -40 40 0 Z`)
        return e
      })() +
      R(500, 800, 500, 250, 24) + R(850, 600, 220, 230, 18) + R(890, 650, 140, 120, 12) +
      wheel(600, 1100, 130) + wheel(1000, 1130, 90) +
      R(420, 850, 90, 70, 14) + R(1060, 900, 120, 40, 10) +
      R(560, 530, 50, 90) + E(585, 500, 45, 26) +
      houseBase(1500, 650, 380, 320, 170) + R(1620, 800, 110, 170) + windowPane(1540, 720, 90, 90) + windowPane(1760, 720, 90, 90) +
      E(1300, 1000, 100, 55) + LN(1250, 965, 1350, 1040) + LN(1350, 965, 1250, 1040) +
      sun(250, 200, 85) + cloud(700, 180, 120) + cloud(1200, 130, 95) +
      P(`M 1850 300 q 35 -45 70 0 q -10 30 -35 30 q -25 0 -35 -30 Z`) +
      tree(150, 1180, 140) + flower(1950, 1100, 50),
  },
  {
    id: 'farm-friends', d: 3, regionCount: 62, alt: 'Farm animals together by the fence',
    els:
      groundLine(1280) +
      LN(100, 1050, 1950, 1050) + LN(100, 1180, 1950, 1180) +
      (() => {
        let e = ''
        for (let x = 150; x < 2000; x += 260) e += R(x, 980, 46, 280, 12)
        return e
      })() +
      E(450, 900, 200, 150) + C(630, 790, 90) + E(650, 820, 50, 35) + C(600, 765, 11, { fill: '#000000' }) +
      E(380, 600, 45, 24, { transform: 'rotate(-25 380 600)' }) +
      R(330, 1010, 60, 110, 20) + R(500, 1020, 60, 100, 20) +
      E(1050, 920, 170, 130) + C(1200, 820, 80) + E(1215, 845, 42, 30) + C(1185, 795, 10, { fill: '#000000' }) +
      TRI(1150, 760, 1195, 752, 1170, 715) + TRI(1215, 750, 1260, 758, 1240, 715) +
      R(950, 1020, 55, 95, 18) + R(1100, 1025, 55, 90, 18) +
      C(1600, 950, 110) + C(1690, 870, 65) + TRI(1748, 858, 1790, 870, 1752, 885) + C(1702, 855, 9, { fill: '#000000' }) +
      P(`M 1540 1050 q -30 60 15 60 m 50 -55 q -30 60 15 60`) +
      houseBase(220, 420, 300, 240, 130) + C(370, 530, 45) +
      sun(1900, 180, 80) + cloud(800, 150, 115) + cloud(1400, 200, 100) +
      flower(850, 1400, 50) + flower(1350, 1420, 50) + flower(250, 1430, 48) + tree(1950, 1270, 130),
  },
]

// ---------------- Stickers ----------------

const stickerLib = {
  star: (c1, c2) => star(256, 256, 200, 85, 5, -Math.PI / 2, { fill: c1, stroke: c2, 'stroke-width': 14 }),
  heart: (c1, c2) => heart(256, 266, 170, { fill: c1, stroke: c2, 'stroke-width': 14 }),
  circleSmile: (c1, c2) =>
    C(256, 256, 190, { fill: c1, stroke: c2, 'stroke-width': 14 }) +
    C(190, 210, 24, { fill: c2 }) + C(322, 210, 24, { fill: c2 }) +
    OPEN(`M 170 310 Q 256 390 342 310`, { stroke: c2, 'stroke-width': 18, 'stroke-linecap': 'round' }),
  flower: (c1, c2) => {
    let e = ''
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6
      e += C(Math.round(256 + Math.cos(a) * 120), Math.round(256 + Math.sin(a) * 120), 85, { fill: c1, stroke: c2, 'stroke-width': 10 })
    }
    return e + C(256, 256, 80, { fill: c2 })
  },
  snowflake: (c1) => {
    let e = C(256, 256, 230, { fill: 'none' })
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * i) / 3
      e += LN(256 - Math.cos(a) * 190, 256 - Math.sin(a) * 190, 256 + Math.cos(a) * 190, 256 + Math.sin(a) * 190, {
        stroke: c1, 'stroke-width': 26, 'stroke-linecap': 'round',
      })
    }
    return e + C(256, 256, 40, { fill: c1 })
  },
  balloon: (c1, c2) =>
    E(256, 220, 150, 175, { fill: c1, stroke: c2, 'stroke-width': 12 }) +
    TRI(236, 395, 276, 395, 256, 430) +
    OPEN(`M 256 430 q 30 40 0 80`, { stroke: c2, 'stroke-width': 10 }),
  bat: (c1) =>
    P(`M 256 180 q -40 -60 -90 -40 q 10 40 40 50 q -120 -20 -180 60 q 80 -10 110 30 q 40 -20 70 10 q 30 30 50 20 q 20 10 50 -20 q 30 -30 70 -10 q 30 -40 110 -30 q -60 -80 -180 -60 q 30 -10 40 -50 q -50 -20 -90 40 Z`,
      { fill: c1, stroke: '#1E1030', 'stroke-width': 10 }) +
    C(226, 240, 14, { fill: '#FFFFFF' }) + C(286, 240, 14, { fill: '#FFFFFF' }),
  gift: (c1, c2) =>
    R(116, 196, 280, 220, 16, { fill: c1, stroke: c2, 'stroke-width': 12 }) +
    R(100, 156, 312, 50, 12, { fill: c2 }) + R(236, 156, 40, 260, 0, { fill: c2 }) +
    C(226, 130, 28, { fill: 'none', stroke: c2, 'stroke-width': 14 }) + C(286, 130, 28, { fill: 'none', stroke: c2, 'stroke-width': 14 }),
  fish: (c1, c2) =>
    E(230, 256, 150, 100, { fill: c1, stroke: c2, 'stroke-width': 12 }) +
    TRI(370, 256, 450, 200, 450, 312, { fill: c1, stroke: c2, 'stroke-width': 12 }) +
    C(160, 230, 16, { fill: c2 }),
  rocket: (c1, c2) =>
    E(256, 220, 70, 150, { fill: c1, stroke: c2, 'stroke-width': 12 }) +
    TRI(186, 280, 186, 360, 130, 380, { fill: c2 }) + TRI(326, 280, 326, 360, 382, 380, { fill: c2 }) +
    C(256, 190, 36, { fill: '#FFFFFF', stroke: c2, 'stroke-width': 10 }) +
    TRI(226, 370, 286, 370, 256, 440, { fill: '#FF7A1A' }),
  paw: (c1) =>
    E(256, 310, 110, 90, { fill: c1 }) +
    C(150, 190, 42, { fill: c1 }) + C(230, 150, 42, { fill: c1 }) + C(310, 150, 42, { fill: c1 }) + C(390, 190, 42, { fill: c1 }),
  sun: (c1, c2) => {
    let e = C(256, 256, 130, { fill: c1, stroke: c2, 'stroke-width': 12 })
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * i) / 4
      e += LN(256 + Math.cos(a) * 160, 256 + Math.sin(a) * 160, 256 + Math.cos(a) * 220, 256 + Math.sin(a) * 220, {
        stroke: c1, 'stroke-width': 24, 'stroke-linecap': 'round',
      })
    }
    return e
  },
  moon: (c1, c2) => P(`M 330 60 a 200 200 0 1 0 110 360 a 160 160 0 1 1 -110 -360 Z`, { fill: c1, stroke: c2, 'stroke-width': 12 }),
  candy: (c1, c2) =>
    E(256, 256, 110, 80, { fill: c1, stroke: c2, 'stroke-width': 12 }) +
    TRI(146, 256, 86, 196, 86, 316, { fill: c1, stroke: c2, 'stroke-width': 10 }) +
    TRI(366, 256, 426, 196, 426, 316, { fill: c1, stroke: c2, 'stroke-width': 10 }),
  dino: (c1, c2) =>
    E(230, 300, 140, 100, { fill: c1, stroke: c2, 'stroke-width': 12 }) +
    C(360, 210, 60, { fill: c1, stroke: c2, 'stroke-width': 12 }) +
    C(375, 200, 10, { fill: c2 }) +
    R(160, 380, 40, 70, 14, { fill: c1, stroke: c2, 'stroke-width': 8 }) +
    R(260, 385, 40, 65, 14, { fill: c1, stroke: c2, 'stroke-width': 8 }) +
    TRI(140, 220, 180, 212, 160, 170, { fill: c2 }) + TRI(200, 210, 240, 205, 220, 162, { fill: c2 }),
  planet: (c1, c2) =>
    C(256, 256, 130, { fill: c1, stroke: c2, 'stroke-width': 12 }) +
    E(256, 256, 220, 60, { fill: 'none', stroke: c2, 'stroke-width': 16 }),
  wheelSt: (c1, c2) => C(256, 256, 170, { fill: c1, stroke: c2, 'stroke-width': 16 }) + C(256, 256, 70, { fill: c2 }),
  shell: (c1, c2) =>
    P(`M 256 420 L 130 200 a 150 150 0 0 1 252 0 Z`, { fill: c1, stroke: c2, 'stroke-width': 12 }) +
    LN(256, 420, 256, 130, { stroke: c2, 'stroke-width': 10 }) +
    LN(256, 420, 180, 160, { stroke: c2, 'stroke-width': 10 }) +
    LN(256, 420, 332, 160, { stroke: c2, 'stroke-width': 10 }),
  apple: (c1, c2) =>
    C(200, 280, 110, { fill: c1, stroke: c2, 'stroke-width': 12 }) + C(312, 280, 110, { fill: c1, stroke: c2, 'stroke-width': 12 }) +
    LN(256, 180, 256, 110, { stroke: c2, 'stroke-width': 14 }) +
    P(`M 256 140 q 70 -50 110 -10 q -50 50 -110 10 Z`, { fill: '#7BD389', stroke: c2, 'stroke-width': 8 }),
  dreidel: (c1, c2) =>
    R(166, 140, 180, 180, 20, { fill: c1, stroke: c2, 'stroke-width': 12 }) +
    TRI(166, 320, 346, 320, 256, 440, { fill: c1, stroke: c2, 'stroke-width': 12 }) +
    R(236, 70, 40, 70, 10, { fill: c1, stroke: c2, 'stroke-width': 10 }) +
    star(256, 230, 50, 22, 6, -Math.PI / 2, { fill: '#FFFFFF', stroke: c2, 'stroke-width': 8 }),
}

function stickerSvg(body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${body}</svg>`
}

// ---------------- Themes ----------------

const THEMES = [
  {
    id: 'winter-holidays', name: 'Winter Holidays', kind: 'holiday', priority: 50,
    schedule: { type: 'fixed', start: '12-01', end: '12-31' },
    skin: { accent: '#D7263D', accentText: '#FFFFFF', paper: '#FFFFFF', splashColor: '#1B3B5F', icon: '🎄', tileBg: 'linear-gradient(135deg,#B3E5FC,#E1F5FE)' },
    palette: ['#D7263D', '#2E8B57', '#1B998B', '#FFD166', '#FFFFFF', '#90E0EF', '#1D4ED8', '#7A4A2A', '#FFB347', '#B388EB', '#B0B0B0', '#1E1030'],
    stickers: [
      ['snowflake', stickerLib.snowflake('#48CAE4')],
      ['star', stickerLib.star('#FFD166', '#D7263D')],
      ['gift', stickerLib.gift('#D7263D', '#2E8B57')],
      ['moon', stickerLib.moon('#FFE066', '#7A4A2A')],
      ['heart', stickerLib.heart('#D7263D', '#7A1E2B')],
      ['smiley', stickerLib.circleSmile('#FFE066', '#7A4A2A')],
    ],
  },
  {
    id: 'new-year', name: 'New Year', kind: 'holiday', priority: 60,
    schedule: { type: 'fixed', start: '12-30', end: '01-03' },
    skin: { accent: '#8E5CF7', accentText: '#FFFFFF', paper: '#FFFFFF', splashColor: '#1E1030', icon: '🎉', tileBg: 'linear-gradient(135deg,#C8B6FF,#FFD6FF)' },
    palette: ['#8E5CF7', '#FFD166', '#FF5C8A', '#48CAE4', '#FFE066', '#1E1030', '#FFFFFF', '#06D6A0', '#FF7A1A', '#B388EB', '#3A86FF', '#C0C0C0'],
    stickers: [
      ['star', stickerLib.star('#FFD166', '#8E5CF7')],
      ['balloon', stickerLib.balloon('#FF5C8A', '#1E1030')],
      ['smiley', stickerLib.circleSmile('#FFE066', '#1E1030')],
      ['gift', stickerLib.gift('#48CAE4', '#1D4ED8')],
      ['moon', stickerLib.moon('#FFE066', '#8E5CF7')],
      ['sun', stickerLib.sun('#FFB347', '#FF7A1A')],
    ],
  },
  {
    id: 'hanukkah', name: 'Hanukkah', kind: 'holiday', priority: 55,
    schedule: { type: 'byYear', windows: { 2026: { start: '2026-12-04', end: '2026-12-12' }, 2027: { start: '2027-12-24', end: '2028-01-01' } } },
    skin: { accent: '#1D4ED8', accentText: '#FFFFFF', paper: '#FFFFFF', splashColor: '#0B2545', icon: '🕎', tileBg: 'linear-gradient(135deg,#A2D2FF,#E2EAFC)' },
    palette: ['#1D4ED8', '#3A86FF', '#90E0EF', '#FFD166', '#FFFFFF', '#C0C0C0', '#FFE066', '#8E5CF7', '#06D6A0', '#FFB347', '#0B2545', '#B0B0B0'],
    stickers: [
      ['dreidel', stickerLib.dreidel('#3A86FF', '#0B2545')],
      ['star', stickerLib.star('#FFD166', '#1D4ED8')],
      ['gift', stickerLib.gift('#3A86FF', '#0B2545')],
      ['moon', stickerLib.moon('#FFE066', '#0B2545')],
      ['smiley', stickerLib.circleSmile('#90E0EF', '#0B2545')],
      ['candy', stickerLib.candy('#FFD166', '#1D4ED8')],
    ],
  },
  {
    id: 'valentines', name: "Valentine's Day", kind: 'holiday', priority: 50,
    schedule: { type: 'fixed', start: '02-01', end: '02-14' },
    skin: { accent: '#FF5C8A', accentText: '#FFFFFF', paper: '#FFFFFF', splashColor: '#C9184A', icon: '💝', tileBg: 'linear-gradient(135deg,#FFC2D1,#FFE5EC)' },
    palette: ['#FF5C8A', '#C9184A', '#FF8FAB', '#FFC2D1', '#FFFFFF', '#FFD166', '#B388EB', '#FF0000', '#FF7A1A', '#7BD389', '#8E5CF7', '#FFE066'],
    stickers: [
      ['heart', stickerLib.heart('#FF5C8A', '#C9184A')],
      ['flower', stickerLib.flower('#FF8FAB', '#C9184A')],
      ['smiley', stickerLib.circleSmile('#FFC2D1', '#C9184A')],
      ['star', stickerLib.star('#FFD166', '#FF5C8A')],
      ['balloon', stickerLib.balloon('#FF5C8A', '#C9184A')],
      ['candy', stickerLib.candy('#FF8FAB', '#C9184A')],
    ],
  },
  {
    id: 'halloween', name: 'Halloween', kind: 'holiday', priority: 50,
    schedule: { type: 'fixed', start: '10-01', end: '10-31' },
    skin: { accent: '#FF7A1A', accentText: '#1E1030', paper: '#FFFFFF', splashColor: '#2B1640', icon: '🎃', tileBg: 'linear-gradient(135deg,#FFB347,#FFE5B4)' },
    palette: ['#FF7A1A', '#FFB347', '#FFE066', '#7BD389', '#2E8B57', '#8E5CF7', '#5B2A86', '#1E1030', '#FFFFFF', '#B0B0B0', '#7A4A2A', '#FF5C8A'],
    stickers: [
      ['bat', stickerLib.bat('#5B2A86')],
      ['star', stickerLib.star('#FFE066', '#5B2A86')],
      ['moon', stickerLib.moon('#FFE066', '#5B2A86')],
      ['smiley', stickerLib.circleSmile('#FF7A1A', '#1E1030')],
      ['candy', stickerLib.candy('#FF5C8A', '#5B2A86')],
      ['paw', stickerLib.paw('#1E1030')],
    ],
  },
  {
    id: 'dinosaurs', name: 'Dinosaurs', kind: 'collection', priority: 0,
    skin: { accent: '#2E8B57', accentText: '#FFFFFF', paper: '#FFFFFF', splashColor: '#1B4332', icon: '🦕', tileBg: 'linear-gradient(135deg,#A7C957,#D8F3DC)' },
    palette: ['#2E8B57', '#A7C957', '#7BD389', '#7A4A2A', '#D4A373', '#FF7A1A', '#FFD166', '#48CAE4', '#8E5CF7', '#FFFFFF', '#6B7280', '#EF476F'],
    stickers: [
      ['dino', stickerLib.dino('#7BD389', '#1B4332')],
      ['paw', stickerLib.paw('#7A4A2A')],
      ['star', stickerLib.star('#FFD166', '#2E8B57')],
      ['sun', stickerLib.sun('#FFD166', '#FF7A1A')],
      ['flower', stickerLib.flower('#EF476F', '#1B4332')],
      ['smiley', stickerLib.circleSmile('#A7C957', '#1B4332')],
    ],
  },
  {
    id: 'animals', name: 'Animals', kind: 'collection', priority: 0,
    skin: { accent: '#FFB347', accentText: '#4A3728', paper: '#FFFFFF', splashColor: '#7A4A2A', icon: '🦁', tileBg: 'linear-gradient(135deg,#FFD166,#FFF3B0)' },
    palette: ['#FFB347', '#D4A373', '#7A4A2A', '#A9746E', '#FFD166', '#2E8B57', '#A7C957', '#48CAE4', '#FF5C8A', '#FFFFFF', '#6B7280', '#1E1030'],
    stickers: [
      ['paw', stickerLib.paw('#7A4A2A')],
      ['smiley', stickerLib.circleSmile('#FFD166', '#7A4A2A')],
      ['sun', stickerLib.sun('#FFD166', '#FF7A1A')],
      ['flower', stickerLib.flower('#FF8FAB', '#7A4A2A')],
      ['star', stickerLib.star('#FFD166', '#7A4A2A')],
      ['heart', stickerLib.heart('#EF476F', '#7A1E2B')],
    ],
  },
  {
    id: 'space', name: 'Space', kind: 'collection', priority: 0,
    skin: { accent: '#3A86FF', accentText: '#FFFFFF', paper: '#FFFFFF', splashColor: '#1E1030', icon: '🚀', tileBg: 'linear-gradient(135deg,#B8C0FF,#E2EAFC)' },
    palette: ['#3A86FF', '#1D4ED8', '#8E5CF7', '#FF5C8A', '#FFD166', '#FFE066', '#48CAE4', '#06D6A0', '#FF7A1A', '#FFFFFF', '#B0B0B0', '#1E1030'],
    stickers: [
      ['rocket', stickerLib.rocket('#C0C0C0', '#1D4ED8')],
      ['planet', stickerLib.planet('#FFB347', '#8E5CF7')],
      ['star', stickerLib.star('#FFE066', '#1E1030')],
      ['moon', stickerLib.moon('#FFE066', '#1E1030')],
      ['smiley', stickerLib.circleSmile('#48CAE4', '#1E1030')],
      ['sun', stickerLib.sun('#FFD166', '#FF7A1A')],
    ],
  },
  {
    id: 'vehicles', name: 'Things That Go', kind: 'collection', priority: 0,
    skin: { accent: '#EF476F', accentText: '#FFFFFF', paper: '#FFFFFF', splashColor: '#1D4ED8', icon: '🚒', tileBg: 'linear-gradient(135deg,#FFADAD,#FFE5D9)' },
    palette: ['#EF476F', '#FF0000', '#FFD166', '#3A86FF', '#1D4ED8', '#06D6A0', '#FF7A1A', '#6B7280', '#B0B0B0', '#FFFFFF', '#7A4A2A', '#1E1030'],
    stickers: [
      ['wheel', stickerLib.wheelSt('#6B7280', '#1E1030')],
      ['star', stickerLib.star('#FFD166', '#EF476F')],
      ['sun', stickerLib.sun('#FFD166', '#FF7A1A')],
      ['smiley', stickerLib.circleSmile('#FFADAD', '#1E1030')],
      ['rocket', stickerLib.rocket('#EF476F', '#1D4ED8')],
      ['heart', stickerLib.heart('#EF476F', '#7A1E2B')],
    ],
  },
  {
    id: 'ocean', name: 'Under the Sea', kind: 'collection', priority: 0,
    skin: { accent: '#0096C7', accentText: '#FFFFFF', paper: '#FFFFFF', splashColor: '#023E8A', icon: '🐳', tileBg: 'linear-gradient(135deg,#90E0EF,#CAF0F8)' },
    palette: ['#0096C7', '#48CAE4', '#90E0EF', '#023E8A', '#06D6A0', '#00F5D4', '#FF5C8A', '#FFD166', '#FF7A1A', '#FFFFFF', '#8E5CF7', '#1B998B'],
    stickers: [
      ['fish', stickerLib.fish('#FF7A1A', '#023E8A')],
      ['shell', stickerLib.shell('#FFC2D1', '#C9184A')],
      ['star', stickerLib.star('#FFD166', '#0096C7')],
      ['smiley', stickerLib.circleSmile('#90E0EF', '#023E8A')],
      ['sun', stickerLib.sun('#FFD166', '#FF7A1A')],
      ['heart', stickerLib.heart('#FF5C8A', '#C9184A')],
    ],
  },
  {
    id: 'farm', name: 'On the Farm', kind: 'collection', priority: 0,
    skin: { accent: '#A7C957', accentText: '#1B4332', paper: '#FFFFFF', splashColor: '#7A4A2A', icon: '🚜', tileBg: 'linear-gradient(135deg,#CCD5AE,#FEFAE0)' },
    palette: ['#A7C957', '#2E8B57', '#D7263D', '#FFD166', '#7A4A2A', '#D4A373', '#FF8FAB', '#48CAE4', '#FFFFFF', '#FFB347', '#6B7280', '#1E1030'],
    stickers: [
      ['apple', stickerLib.apple('#D7263D', '#7A1E2B')],
      ['flower', stickerLib.flower('#FFD166', '#7A4A2A')],
      ['sun', stickerLib.sun('#FFD166', '#FF7A1A')],
      ['paw', stickerLib.paw('#7A4A2A')],
      ['star', stickerLib.star('#FFD166', '#A7C957')],
      ['smiley', stickerLib.circleSmile('#FFE066', '#7A4A2A')],
    ],
  },
]

// ================= Parametric scene engine =================

// --- seeded RNG (deterministic per theme/template/variant) ---
function hashStr(s) {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}
function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rngFor = (...parts) => mulberry32(hashStr(parts.join('/')))
const ri = (rng, min, max) => Math.floor(rng() * (max - min + 1)) + min
const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)]
const chance = (rng, p) => rng() < p
function shuffled(rng, arr) {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// --- motif registry: mini-pictures centered at (cx, cy), half-height s ---
// At large scale (s >= 110) motifs render internal detail so Easy pages still
// have plenty of closable regions inside the figures.
const MOTIFS = {
  star: (x, y, s) => {
    let e = star(x, y, s, s * 0.44)
    if (s >= 110) e += star(x, y, s * 0.52, s * 0.23) + C(x, y, s * 0.12)
    return e
  },
  star6: (x, y, s) => {
    let e = star(x, y, s, s * 0.5, 6)
    if (s >= 110) e += star(x, y, s * 0.55, s * 0.28, 6) + C(x, y, s * 0.14)
    return e
  },
  heart: (x, y, s) => {
    let e = heart(x, y, s * 0.9)
    if (s >= 110) e += heart(x, y - s * 0.02, s * 0.52) + C(x, y - s * 0.05, s * 0.1)
    return e
  },
  snowflake: (x, y, s) => snowflake(x, y, s),
  sun: (x, y, s) => {
    let e = sun(x, y, s * 0.55)
    if (s >= 110) e += C(x, y, s * 0.34) + C(x, y, s * 0.16)
    return e
  },
  cloud: (x, y, s) => cloud(x, y, s),
  moon: (x, y, s) => {
    let e = P(
      `M ${x} ${y - s} a ${s} ${s} 0 1 0 ${Math.round(s * 0.55)} ${Math.round(s * 1.8)} a ${Math.round(s * 0.8)} ${Math.round(s * 0.8)} 0 1 1 ${-Math.round(s * 0.55)} ${-Math.round(s * 1.8)} Z`,
    )
    if (s >= 110) e += C(x - s * 0.45, y - s * 0.3, s * 0.12) + C(x - s * 0.55, y + s * 0.25, s * 0.09)
    return e
  },
  flower: (x, y, s) => {
    let e = flower(x, y, s * 0.5)
    if (s >= 110) e += C(x, y, s * 0.17) + ringOfC(x, y, s * 0.4, 6, s * 0.05)
    return e
  },
  tree: (x, y, s) => {
    let e = tree(x, y + s, s * 0.9)
    if (s >= 110) e += C(x, y + s * 0.1, s * 0.09) + C(x - s * 0.25, y + s * 0.45, s * 0.09) + C(x + s * 0.25, y + s * 0.42, s * 0.09)
    return e
  },
  snowman: (x, y, s) => {
    let e =
      C(x, y + s * 0.5, s * 0.46) + C(x, y - s * 0.05, s * 0.34) + C(x, y - 0.5 * s, s * 0.26)
    e += R(x - s * 0.34, y - s * 0.74, s * 0.68, s * 0.12, 6) + R(x - s * 0.22, y - s * 1.05, s * 0.44, s * 0.32, 8)
    if (s >= 110) {
      e += LN(x - s * 0.22, y - s * 0.86, x + s * 0.22, y - s * 0.86) // hat band
      e += C(x - s * 0.09, y - s * 0.56, s * 0.045, { fill: '#000000' }) + C(x + s * 0.09, y - s * 0.56, s * 0.045, { fill: '#000000' })
      e += TRI(x, y - s * 0.48, x, y - s * 0.4, x + s * 0.24, y - s * 0.44)
      e += P(`M ${x - s * 0.26} ${y - s * 0.26} q ${s * 0.26} ${s * 0.14} ${s * 0.52} 0 l ${s * 0.03} ${s * 0.1} q ${-s * 0.29} ${s * 0.14} ${-s * 0.58} 0 Z`) // scarf
      e += R(x + s * 0.1, y - s * 0.16, s * 0.16, s * 0.34, 6) + LN(x + s * 0.1, y - s * 0.04, x + s * 0.26, y - s * 0.04)
      e += C(x, y + 0.02 * s, s * 0.05, { fill: '#000000' }) + C(x, y + 0.3 * s, s * 0.055, { fill: '#000000' }) + C(x, y + 0.56 * s, s * 0.06, { fill: '#000000' })
    }
    return e
  },
  xtree: (x, y, s) => {
    let e =
      TRI(x - s * 0.7, y + s * 0.62, x + s * 0.7, y + s * 0.62, x, y - s * 0.05) +
      TRI(x - s * 0.55, y + s * 0.1, x + s * 0.55, y + s * 0.1, x, y - s * 0.55) +
      R(x - s * 0.12, y + s * 0.62, s * 0.24, s * 0.3) +
      star(x, y - s * 0.78, s * 0.22, s * 0.1)
    if (s >= 110)
      e +=
        C(x - s * 0.3, y + s * 0.42, s * 0.08) + C(x + s * 0.28, y + s * 0.45, s * 0.08) + C(x, y + s * 0.25, s * 0.08) +
        C(x - s * 0.22, y - s * 0.08, s * 0.07) + C(x + s * 0.2, y - s * 0.12, s * 0.07)
    return e
  },
  gift: (x, y, s) => {
    let e = gift(x - s * 0.55, y - s * 0.3, s * 1.1, s * 0.9)
    if (s >= 110) e += C(x - s * 0.33, y + s * 0.12, s * 0.07) + C(x + s * 0.33, y + s * 0.12, s * 0.07) + C(x - s * 0.33, y + s * 0.42, s * 0.07) + C(x + s * 0.33, y + s * 0.42, s * 0.07)
    return e
  },
  mitten: (x, y, s) => {
    let e =
      R(x - s * 0.5, y - s * 0.7, s, s * 1.05, s * 0.4) +
      E(x - s * 0.68, y + s * 0.05, s * 0.3, s * 0.2, { transform: `rotate(-35 ${Math.round(x - s * 0.68)} ${Math.round(y + s * 0.05)})` }) +
      R(x - s * 0.55, y + s * 0.38, s * 1.1, s * 0.34, 12)
    if (s >= 110) e += LN(x - s * 0.55, y + s * 0.55, x + s * 0.55, y + s * 0.55) + C(x, y - s * 0.2, s * 0.14) + snowflakeArm(x, y - s * 0.2, s * 0.1)
    return e
  },
  candle: (x, y, s) => {
    let e = R(x - s * 0.25, y - s * 0.4, s * 0.5, s * 1.0, 10) + E(x, y - s * 0.68, s * 0.22, s * 0.34)
    if (s >= 110)
      e += E(x, y - s * 0.66, s * 0.1, s * 0.18) + LN(x - s * 0.25, y - s * 0.1, x + s * 0.25, y - s * 0.1) + LN(x - s * 0.25, y + s * 0.2, x + s * 0.25, y + s * 0.2) + E(x, y + s * 0.68, s * 0.5, s * 0.12)
    return e
  },
  balloon: (x, y, s) => {
    let e = E(x, y - s * 0.15, s * 0.55, s * 0.65) + TRI(x - s * 0.1, y + s * 0.5, x + s * 0.1, y + s * 0.5, x, y + s * 0.62) +
      OPEN(`M ${x} ${Math.round(y + s * 0.62)} q ${Math.round(s * 0.18)} ${Math.round(s * 0.2)} 0 ${Math.round(s * 0.38)}`)
    if (s >= 110) e += E(x - s * 0.2, y - s * 0.4, s * 0.12, s * 0.17) + OPEN(`M ${Math.round(x - s * 0.55)} ${Math.round(y - s * 0.15)} q ${Math.round(s * 0.55)} ${Math.round(s * 0.3)} ${Math.round(s * 1.1)} 0`)
    return e
  },
  partyhat: (x, y, s) => {
    let e = TRI(x - s * 0.62, y + s * 0.8, x + s * 0.62, y + s * 0.8, x, y - s * 0.75) + C(x, y - s * 0.8, s * 0.17)
    if (s >= 110) e += LN(x - s * 0.21, y - s * 0.23, x + s * 0.21, y - s * 0.23) + LN(x - s * 0.42, y + s * 0.28, x + s * 0.42, y + s * 0.28) + C(x, y + s * 0.03, s * 0.08) + C(x - s * 0.25, y + s * 0.55, s * 0.08) + C(x + s * 0.25, y + s * 0.55, s * 0.08)
    return e
  },
  firework: (x, y, s) => {
    let e = star(x, y, s, s * 0.45, 8) + C(x, y, s * 0.26)
    if (s >= 110) e += C(x, y, s * 0.13) + ringOfC(x, y, s * 0.78, 8, s * 0.06)
    return e
  },
  butterfly: (x, y, s) => {
    let e =
      E(x - s * 0.48, y - s * 0.28, s * 0.44, s * 0.34) + E(x + s * 0.48, y - s * 0.28, s * 0.44, s * 0.34) +
      E(x - s * 0.4, y + s * 0.28, s * 0.36, s * 0.28) + E(x + s * 0.4, y + s * 0.28, s * 0.36, s * 0.28) +
      E(x, y, s * 0.14, s * 0.52) + C(x, y - s * 0.62, s * 0.16) +
      OPEN(`M ${Math.round(x - s * 0.06)} ${Math.round(y - s * 0.74)} q ${-Math.round(s * 0.14)} ${-Math.round(s * 0.2)} ${-Math.round(s * 0.26)} ${-Math.round(s * 0.22)}`) +
      OPEN(`M ${Math.round(x + s * 0.06)} ${Math.round(y - s * 0.74)} q ${Math.round(s * 0.14)} ${-Math.round(s * 0.2)} ${Math.round(s * 0.26)} ${-Math.round(s * 0.22)}`)
    if (s >= 110) e += C(x - s * 0.48, y - s * 0.28, s * 0.15) + C(x + s * 0.48, y - s * 0.28, s * 0.15) + C(x - s * 0.4, y + s * 0.28, s * 0.11) + C(x + s * 0.4, y + s * 0.28, s * 0.11)
    return e
  },
  candy: (x, y, s) => {
    let e =
      E(x, y, s * 0.55, s * 0.4) +
      TRI(x - s * 0.52, y, x - s * 0.95, y - s * 0.38, x - s * 0.95, y + s * 0.38) +
      TRI(x + s * 0.52, y, x + s * 0.95, y - s * 0.38, x + s * 0.95, y + s * 0.38)
    if (s >= 110) e += LN(x - s * 0.3, y - s * 0.33, x - s * 0.12, y + s * 0.38) + LN(x - s * 0.02, y - s * 0.4, x + s * 0.16, y + s * 0.33) + LN(x + s * 0.26, y - s * 0.34, x + s * 0.42, y + s * 0.24)
    return e
  },
  pumpkin: (x, y, s) => {
    let e = E(x, y + s * 0.08, s, s * 0.78) + E(x, y + s * 0.08, s * 0.52, s * 0.78) + R(x - s * 0.1, y - s * 0.88, s * 0.2, s * 0.3, 8)
    if (s >= 110) {
      e += TRI(x - s * 0.42, y - s * 0.08, x - s * 0.14, y - s * 0.08, x - s * 0.28, y - s * 0.34)
      e += TRI(x + s * 0.14, y - s * 0.08, x + s * 0.42, y - s * 0.08, x + s * 0.28, y - s * 0.34)
      e += P(`M ${Math.round(x - s * 0.4)} ${Math.round(y + s * 0.3)} q ${Math.round(s * 0.4)} ${Math.round(s * 0.34)} ${Math.round(s * 0.8)} 0 q ${-Math.round(s * 0.12)} ${Math.round(s * 0.26)} ${-Math.round(s * 0.4)} ${Math.round(s * 0.26)} q ${-Math.round(s * 0.28)} 0 ${-Math.round(s * 0.4)} ${-Math.round(s * 0.26)} Z`)
    }
    return e
  },
  ghost: (x, y, s) => {
    let e =
      P(`M ${Math.round(x - s * 0.6)} ${Math.round(y + s * 0.6)} L ${Math.round(x - s * 0.6)} ${Math.round(y - s * 0.1)} a ${Math.round(s * 0.6)} ${Math.round(s * 0.6)} 0 0 1 ${Math.round(s * 1.2)} 0 L ${Math.round(x + s * 0.6)} ${Math.round(y + s * 0.6)} q ${-Math.round(s * 0.2)} ${-Math.round(s * 0.25)} ${-Math.round(s * 0.4)} 0 q ${-Math.round(s * 0.2)} ${Math.round(s * 0.25)} ${-Math.round(s * 0.4)} 0 q ${-Math.round(s * 0.2)} ${-Math.round(s * 0.25)} ${-Math.round(s * 0.4)} 0 Z`) +
      C(x - s * 0.2, y - s * 0.15, s * 0.08, { fill: '#000000' }) + C(x + s * 0.2, y - s * 0.15, s * 0.08, { fill: '#000000' })
    if (s >= 110) e += E(x, y + s * 0.08, s * 0.1, s * 0.14) + C(x - s * 0.38, y + s * 0.05, s * 0.09) + C(x + s * 0.38, y + s * 0.05, s * 0.09)
    return e
  },
  bat: (x, y, s) => {
    let e =
      E(x, y, s * 0.3, s * 0.42) +
      TRI(x - s * 0.17, y - s * 0.35, x - s * 0.02, y - s * 0.3, x - s * 0.13, y - s * 0.62) +
      TRI(x + s * 0.17, y - s * 0.35, x + s * 0.02, y - s * 0.3, x + s * 0.13, y - s * 0.62) +
      P(`M ${Math.round(x - s * 0.28)} ${Math.round(y - s * 0.1)} q ${-Math.round(s * 0.5)} ${-Math.round(s * 0.3)} ${-Math.round(s * 0.75)} ${Math.round(s * 0.05)} q ${Math.round(s * 0.3)} 0 ${Math.round(s * 0.35)} ${Math.round(s * 0.25)} q ${Math.round(s * 0.25)} ${-Math.round(s * 0.05)} ${Math.round(s * 0.4)} ${Math.round(s * 0.1)} Z`) +
      P(`M ${Math.round(x + s * 0.28)} ${Math.round(y - s * 0.1)} q ${Math.round(s * 0.5)} ${-Math.round(s * 0.3)} ${Math.round(s * 0.75)} ${Math.round(s * 0.05)} q ${-Math.round(s * 0.3)} 0 ${-Math.round(s * 0.35)} ${Math.round(s * 0.25)} q ${-Math.round(s * 0.25)} ${-Math.round(s * 0.05)} ${-Math.round(s * 0.4)} ${Math.round(s * 0.1)} Z`)
    if (s >= 110) e += C(x - s * 0.1, y - s * 0.08, s * 0.05, { fill: '#000000' }) + C(x + s * 0.1, y - s * 0.08, s * 0.05, { fill: '#000000' }) + LN(x - s * 0.55, y - s * 0.02, x - s * 0.62, y + s * 0.12) + LN(x + s * 0.55, y - s * 0.02, x + s * 0.62, y + s * 0.12)
    return e
  },
  dino: (x, y, s) => {
    let e =
      E(x - s * 0.1, y + s * 0.2, s * 0.75, s * 0.5) + C(x + s * 0.6, y - s * 0.3, s * 0.33) +
      R(x - s * 0.45, y + s * 0.55, s * 0.24, s * 0.38, 9) + R(x + s * 0.1, y + s * 0.55, s * 0.24, s * 0.38, 9) +
      TRI(x - s * 0.55, y - s * 0.18, x - s * 0.3, y - s * 0.24, x - s * 0.45, y - s * 0.55) +
      TRI(x - s * 0.15, y - s * 0.28, x + s * 0.1, y - s * 0.3, x - s * 0.03, y - s * 0.6)
    if (s >= 110) e += C(x + s * 0.68, y - s * 0.38, s * 0.06, { fill: '#000000' }) + E(x - s * 0.1, y + s * 0.34, s * 0.42, s * 0.24) + C(x - s * 0.55, y + s * 0.05, s * 0.09) + C(x + s * 0.2, y + s * 0.02, s * 0.09) + OPEN(`M ${Math.round(x + s * 0.75)} ${Math.round(y - s * 0.18)} q ${Math.round(s * 0.1)} ${Math.round(s * 0.05)} ${Math.round(s * 0.16)} 0`)
    else e += C(x + s * 0.68, y - s * 0.38, s * 0.06, { fill: '#000000' })
    return e
  },
  egg: (x, y, s) => {
    let e = E(x, y, s * 0.65, s * 0.85) + zigzag(x - s * 0.5, y, s, 4, s * 0.2)
    if (s >= 110) e += C(x - s * 0.25, y - s * 0.45, s * 0.07) + C(x + s * 0.2, y - s * 0.4, s * 0.07) + C(x, y + s * 0.45, s * 0.07) + C(x - s * 0.3, y + s * 0.38, s * 0.06)
    return e
  },
  paw: (x, y, s) => {
    let e =
      E(x, y + s * 0.25, s * 0.5, s * 0.4) +
      C(x - s * 0.55, y - s * 0.25, s * 0.2) + C(x - s * 0.18, y - s * 0.45, s * 0.2) +
      C(x + s * 0.18, y - s * 0.45, s * 0.2) + C(x + s * 0.55, y - s * 0.25, s * 0.2)
    if (s >= 110) e += E(x, y + s * 0.25, s * 0.26, s * 0.2)
    return e
  },
  leaf: (x, y, s) => {
    let e =
      P(`M ${Math.round(x - s * 0.8)} ${y} Q ${x} ${Math.round(y - s * 0.9)} ${Math.round(x + s * 0.8)} ${y} Q ${x} ${Math.round(y + s * 0.9)} ${Math.round(x - s * 0.8)} ${y} Z`) +
      LN(x - s * 0.6, y, x + s * 0.6, y)
    if (s >= 110) e += LN(x - s * 0.25, y, x - s * 0.1, y - s * 0.4) + LN(x + 0.15 * s, y, x + s * 0.3, y - s * 0.3) + LN(x - s * 0.25, y, x - s * 0.1, y + s * 0.4) + LN(x + 0.15 * s, y, x + s * 0.3, y + s * 0.3)
    return e
  },
  rocket: (x, y, s) => {
    let e =
      E(x, y - s * 0.12, s * 0.42, s * 0.8) +
      TRI(x - s * 0.4, y + s * 0.3, x - s * 0.4, y + s * 0.66, x - s * 0.78, y + s * 0.76) +
      TRI(x + s * 0.4, y + s * 0.3, x + s * 0.4, y + s * 0.66, x + s * 0.78, y + s * 0.76) +
      C(x, y - s * 0.38, s * 0.2) +
      TRI(x - s * 0.24, y + s * 0.66, x + s * 0.24, y + s * 0.66, x, y + s * 1.05) +
      TRI(x - s * 0.13, y + s * 0.66, x + s * 0.13, y + s * 0.66, x, y + s * 0.88)
    if (s >= 110) e += C(x, y - s * 0.38, s * 0.11) + LN(x - s * 0.4, y + s * 0.1, x + s * 0.4, y + s * 0.1) + C(x - s * 0.2, y + s * 0.22, s * 0.05) + C(x + s * 0.2, y + s * 0.22, s * 0.05) + LN(x, y - s * 0.92, x, y - s * 0.6)
    return e
  },
  planet: (x, y, s) => {
    let e = C(x, y, s * 0.6) + E(x, y, s, s * 0.28, { fill: 'none' })
    if (s >= 110) e += C(x - s * 0.22, y - s * 0.18, s * 0.11) + C(x + s * 0.18, y + s * 0.12, s * 0.09) + C(x + s * 0.05, y - s * 0.32, s * 0.07) + E(x, y, s * 0.82, s * 0.2, { fill: 'none' })
    return e
  },
  ufo: (x, y, s) => {
    let e = E(x, y - s * 0.3, s * 0.5, s * 0.36) + E(x, y, s, s * 0.35) +
      C(x - s * 0.5, y + s * 0.05, s * 0.1) + C(x, y + s * 0.12, s * 0.1) + C(x + s * 0.5, y + s * 0.05, s * 0.1)
    if (s >= 110) e += C(x - s * 0.14, y - s * 0.34, s * 0.06, { fill: '#000000' }) + C(x + s * 0.14, y - s * 0.34, s * 0.06, { fill: '#000000' }) + TRI(x - s * 0.4, y + s * 0.35, x + s * 0.4, y + s * 0.35, x, y + s * 0.95)
    return e
  },
  car: (x, y, s) => {
    let e =
      R(x - s, y - s * 0.1, s * 2, s * 0.56, s * 0.2) + R(x - s * 0.48, y - s * 0.56, s * 0.96, s * 0.5, s * 0.15) +
      wheel(x - s * 0.52, y + s * 0.48, s * 0.26) + wheel(x + s * 0.52, y + s * 0.48, s * 0.26)
    if (s >= 110) e += R(x - s * 0.36, y - s * 0.44, s * 0.3, s * 0.3, 8) + R(x + s * 0.06, y - s * 0.44, s * 0.3, s * 0.3, 8) + C(x + s * 0.88, y + s * 0.02, s * 0.08) + LN(x - s * 0.1, y - s * 0.06, x - s * 0.1, y + s * 0.3)
    return e
  },
  wheel: (x, y, s) => {
    let e = wheel(x, y, s * 0.6)
    if (s >= 110) for (let i = 0; i < 5; i++) { const a = (Math.PI * 2 * i) / 5; e += LN(x + Math.cos(a) * s * 0.27, y + Math.sin(a) * s * 0.27, x + Math.cos(a) * s * 0.6, y + Math.sin(a) * s * 0.6) }
    return e
  },
  fish: (x, y, s) => {
    let e =
      E(x - s * 0.15, y, s * 0.72, s * 0.46) +
      TRI(x + s * 0.5, y, x + s, y - s * 0.38, x + s, y + s * 0.38) +
      C(x - s * 0.52, y - s * 0.1, s * 0.07, { fill: '#000000' })
    if (s >= 110) {
      e += OPEN(`M ${Math.round(x - s * 0.36)} ${Math.round(y - s * 0.3)} q ${-Math.round(s * 0.14)} ${Math.round(s * 0.3)} 0 ${Math.round(s * 0.6)}`) // gill
      e += OPEN(`M ${Math.round(x - s * 0.02)} ${Math.round(y - s * 0.42)} q ${-Math.round(s * 0.12)} ${Math.round(s * 0.42)} 0 ${Math.round(s * 0.84)}`)
      e += OPEN(`M ${Math.round(x + s * 0.26)} ${Math.round(y - s * 0.34)} q ${-Math.round(s * 0.1)} ${Math.round(s * 0.34)} 0 ${Math.round(s * 0.68)}`)
      e += LN(x + s * 0.72, y - s * 0.2, x + s * 0.72, y + s * 0.2)
      e += P(`M ${Math.round(x - s * 0.2)} ${Math.round(y - s * 0.44)} q ${Math.round(s * 0.16)} ${-Math.round(s * 0.3)} ${Math.round(s * 0.34)} ${-Math.round(s * 0.12)} q ${-Math.round(s * 0.1)} ${Math.round(s * 0.2)} ${-Math.round(s * 0.3)} ${Math.round(s * 0.22)} Z`)
    }
    return e
  },
  shell: (x, y, s) => {
    let e =
      P(`M ${x} ${Math.round(y + s * 0.8)} L ${Math.round(x - s * 0.6)} ${Math.round(y - s * 0.25)} a ${Math.round(s * 0.72)} ${Math.round(s * 0.72)} 0 0 1 ${Math.round(s * 1.2)} 0 Z`) +
      LN(x, y + s * 0.8, x, y - s * 0.65) + LN(x, y + s * 0.8, x - s * 0.36, y - s * 0.5) + LN(x, y + s * 0.8, x + s * 0.36, y - s * 0.5)
    if (s >= 110) e += LN(x, y + s * 0.8, x - s * 0.55, y - s * 0.1) + LN(x, y + s * 0.8, x + s * 0.55, y - s * 0.1) + E(x, y + s * 0.72, s * 0.14, s * 0.1)
    return e
  },
  starfish: (x, y, s) => {
    let e = star(x, y, s, s * 0.5, 5)
    if (s >= 110) e += star(x, y, s * 0.5, s * 0.27, 5) + C(x, y, s * 0.1) + ringOfC(x, y, s * 0.68, 5, s * 0.055)
    return e
  },
  bubble: (x, y, s) => C(x, y, s * 0.5) + C(x + s * 0.15, y - s * 0.15, s * 0.12),
  apple: (x, y, s) => {
    let e =
      C(x, y + s * 0.1, s * 0.6) + LN(x, y - s * 0.5, x, y - s * 0.85) +
      P(`M ${x} ${Math.round(y - s * 0.7)} q ${Math.round(s * 0.4)} ${-Math.round(s * 0.3)} ${Math.round(s * 0.65)} ${-Math.round(s * 0.05)} q ${-Math.round(s * 0.3)} ${Math.round(s * 0.3)} ${-Math.round(s * 0.65)} ${Math.round(s * 0.05)} Z`)
    if (s >= 110) e += E(x - s * 0.24, y - s * 0.12, s * 0.1, s * 0.16)
    return e
  },
}
function snowflakeArm(x, y, s) {
  let e = ''
  for (let i = 0; i < 3; i++) {
    const a = (Math.PI * i) / 3
    e += LN(x - Math.cos(a) * s, y - Math.sin(a) * s, x + Math.cos(a) * s, y + Math.sin(a) * s)
  }
  return e
}
const M = (kind, x, y, s) => MOTIFS[kind](Math.round(x), Math.round(y), Math.round(s))

// --- composition context: collect elements + their bounding boxes ---
function makeCtx() {
  return { els: '', boxes: [] }
}
function put(ctx, kind, x, y, s) {
  ctx.els += M(kind, x, y, s)
  ctx.boxes.push([x - s * 1.05, y - s * 1.15, s * 2.1, s * 2.3])
}
function addBox(ctx, x, y, w, h, els = '') {
  ctx.els += els
  ctx.boxes.push([x, y, w, h])
}
/** union coverage of boxes over the canvas, computed on a 128x96 grid */
function coverage(boxes) {
  const GX = 128, GY = 96
  const grid = new Uint8Array(GX * GY)
  for (const [x, y, w, h] of boxes) {
    const x0 = Math.max(0, Math.floor((x / W) * GX))
    const y0 = Math.max(0, Math.floor((y / H) * GY))
    const x1 = Math.min(GX - 1, Math.ceil(((x + w) / W) * GX) - 1)
    const y1 = Math.min(GY - 1, Math.ceil(((y + h) / H) * GY) - 1)
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) grid[j * GX + i] = 1
  }
  let c = 0
  for (let i = 0; i < grid.length; i++) c += grid[i]
  return c / grid.length
}

// --- shared layers ---
const SKY_SLOTS = [[250, 220], [620, 190], [1024, 170], [1430, 190], [1800, 220]]
function skyLayer(ctx, rng, kinds, n) {
  const slots = shuffled(rng, SKY_SLOTS).slice(0, n)
  for (const [x, y] of slots) put(ctx, pick(rng, kinds), x + ri(rng, -40, 40), y + ri(rng, -20, 25), ri(rng, 78, 125))
}
const GROUND_SLOTS = [[190, 0], [420, 1], [1630, 1], [1860, 0]]
function groundDeco(ctx, rng, kinds, n, gy) {
  const slots = shuffled(rng, GROUND_SLOTS).slice(0, n)
  for (const [x, o] of slots) put(ctx, pick(rng, kinds), x + ri(rng, -25, 25), gy + 105 + o * 45, ri(rng, 76, 100))
}
const CORNERS = [[190, 190], [1858, 190], [190, 1346], [1858, 1346]]
function frameEls(kind) {
  const outer = R(44, 44, W - 88, H - 88, 36, { fill: 'none' })
  if (kind === 'double') return outer + R(90, 90, W - 180, H - 180, 28, { fill: 'none' })
  return outer
}

// --- ring builders ---
function ringOfC(cx, cy, r, n, cs) {
  let e = ''
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n
    e += C(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), Math.round(cs))
  }
  return e
}
function ringOfM(kind, cx, cy, r, n, s) {
  let e = ''
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2
    e += M(kind, cx + Math.cos(a) * r, cy + Math.sin(a) * r, s)
  }
  return e
}
function petalRing(cx, cy, rIn, len, n) {
  let e = ''
  const rMid = rIn + len / 2
  const ry = Math.min(len * 0.36, ((Math.PI * rMid) / n) * 0.46)
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n
    const px = Math.round(cx + Math.cos(a) * rMid)
    const py = Math.round(cy + Math.sin(a) * rMid)
    e += E(px, py, Math.round(len / 2), Math.round(ry), { transform: `rotate(${Math.round((a * 180) / Math.PI)} ${px} ${py})` })
  }
  return e
}
function spokes(cx, cy, r1, r2, n, rot = 0) {
  let e = ''
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n + rot
    e += LN(
      Math.round(cx + Math.cos(a) * r1), Math.round(cy + Math.sin(a) * r1),
      Math.round(cx + Math.cos(a) * r2), Math.round(cy + Math.sin(a) * r2),
    )
  }
  return e
}
/** ring of closed teeth: chord on the inner circle, arc bulging outward */
function toothRing(cx, cy, rIn, n) {
  let e = ''
  const pts = []
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n
    pts.push([cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn])
  }
  const chord = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1])
  const rr = Math.round(chord * 0.58)
  for (let i = 0; i < n; i++) {
    const p1 = pts[i]
    const p2 = pts[(i + 1) % n]
    e += P(`M ${Math.round(p1[0])} ${Math.round(p1[1])} A ${rr} ${rr} 0 0 0 ${Math.round(p2[0])} ${Math.round(p2[1])} Z`)
  }
  return e
}
/** scalloped outer edge disc (closed) */
function scallopCircle(cx, cy, r, n) {
  const pts = []
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r])
  }
  const chord = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1])
  const rr = Math.round(chord * 0.62)
  let d = `M ${Math.round(pts[0][0])} ${Math.round(pts[0][1])}`
  for (let i = 1; i <= n; i++) {
    const p = pts[i % n]
    d += ` A ${rr} ${rr} 0 0 0 ${Math.round(p[0])} ${Math.round(p[1])}`
  }
  return P(d + ' Z')
}
/** quarter-circle fans in all four canvas corners, subdivided into wedges */
function cornerFans(ctx, r) {
  const r2 = Math.round(r * 0.45)
  const defs = [
    { c: [0, 0], sx: 1, sy: 1 },
    { c: [W, 0], sx: -1, sy: 1 },
    { c: [0, H], sx: 1, sy: -1 },
    { c: [W, H], sx: -1, sy: -1 },
  ]
  for (const { c, sx, sy } of defs) {
    const [cx, cy] = c
    const sweep = sx * sy === 1 ? 1 : 0
    ctx.els += P(`M ${cx} ${cy} L ${cx + sx * r} ${cy} A ${r} ${r} 0 0 ${sweep} ${cx} ${cy + sy * r} Z`)
    for (const a of [Math.PI / 6, Math.PI / 3]) {
      ctx.els += LN(cx, cy, Math.round(cx + sx * Math.cos(a) * r), Math.round(cy + sy * Math.sin(a) * r))
    }
    ctx.els += P(`M ${cx} ${cy} L ${cx + sx * r2} ${cy} A ${r2} ${r2} 0 0 ${sweep} ${cx} ${cy + sy * r2} Z`)
    ctx.boxes.push([Math.min(cx, cx + sx * r), Math.min(cy, cy + sy * r), r, r])
  }
}

// --- closed tilings for panels and bands ---
/** row of closed half-discs sitting on baseline y, bulging up (dir=-1) or down (1) */
function halfDiscRow(x, y, w, n, dir = -1) {
  const r = Math.round(w / n / 2)
  let e = ''
  for (let i = 0; i < n; i++) {
    const x0 = Math.round(x + i * 2 * r)
    e += P(`M ${x0} ${y} A ${r} ${r} 0 0 ${dir === -1 ? 1 : 0} ${x0 + 2 * r} ${y} Z`)
  }
  return e
}
/** row of closed triangles standing on baseline */
function triRow(x, y, w, h, n, up = true) {
  const step = w / n
  let e = ''
  for (let i = 0; i < n; i++) {
    const x0 = x + i * step
    e += up ? TRI(x0, y, x0 + step, y, x0 + step / 2, y - h) : TRI(x0, y - h, x0 + step, y - h, x0 + step / 2, y)
  }
  return e
}
function diamondRow(x, cy, w, n, hh) {
  const step = w / n
  let e = ''
  for (let i = 0; i < n; i++) {
    const cxx = x + (i + 0.5) * step
    e += POLY([[cxx - step * 0.38, cy], [cxx, cy - hh], [cxx + step * 0.38, cy], [cxx, cy + hh]])
  }
  return e
}
function discRow(x, cy, w, n, r) {
  const step = w / n
  let e = ''
  for (let i = 0; i < n; i++) e += C(Math.round(x + (i + 0.5) * step), Math.round(cy), Math.round(r))
  return e
}

const PANEL_PATTERNS = ['checker', 'stripesV', 'stripesH', 'dots', 'scallops', 'tris', 'diamonds']
/** subdivide a panel interior into >= 8 closed cells */
function panelPattern(kind, rng, x, y, w, h) {
  let e = ''
  if (kind === 'checker') {
    const nx = ri(rng, 4, 5), ny = ri(rng, 3, 4)
    for (let i = 1; i < nx; i++) e += LN(Math.round(x + (w * i) / nx), y, Math.round(x + (w * i) / nx), y + h)
    for (let j = 1; j < ny; j++) e += LN(x, Math.round(y + (h * j) / ny), x + w, Math.round(y + (h * j) / ny))
  } else if (kind === 'stripesV') {
    const n = ri(rng, 6, 8)
    for (let i = 1; i < n; i++) e += LN(Math.round(x + (w * i) / n), y, Math.round(x + (w * i) / n), y + h)
  } else if (kind === 'stripesH') {
    const n = ri(rng, 6, 8)
    for (let j = 1; j < n; j++) e += LN(x, Math.round(y + (h * j) / n), x + w, Math.round(y + (h * j) / n))
  } else if (kind === 'dots') {
    const n = ri(rng, 3, 4)
    const cs = Math.min(w, h) / (n * 2.6)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        e += C(Math.round(x + (w * (i + 0.5)) / n), Math.round(y + (h * (j + 0.5)) / n), Math.round(cs))
  } else if (kind === 'scallops') {
    const rows = ri(rng, 2, 3)
    const n = ri(rng, 5, 7)
    for (let j = 1; j <= rows; j++) e += halfDiscRow(x, Math.round(y + (h * j) / (rows + 1)), w, n, j % 2 ? -1 : 1)
  } else if (kind === 'tris') {
    const n = ri(rng, 5, 7)
    e += triRow(x, Math.round(y + h * 0.48), w, h * 0.4, n, true) + triRow(x, Math.round(y + h * 0.92), w, h * 0.36, n, true)
  } else {
    const n = ri(rng, 4, 6)
    e += diamondRow(x, Math.round(y + h * 0.28), w, n, h * 0.22) + diamondRow(x, Math.round(y + h * 0.72), w, n, h * 0.22)
  }
  return e
}

// --- generic templates: (cfg, rng, d) => { els, alt, boxes } ---

const plural = (k, n) => (n === 1 ? k : k + 's')

function mandalaT(cfg, rng, d) {
  const ctx = makeCtx()
  const cx = 1024, cy = 768
  const center = pick(rng, cfg.motifs)
  const R0 = ri(rng, 660, 700) // >= 85% of short dimension as diameter
  const rCore = d === 1 ? 280 : 230
  const nBands = d === 1 ? 2 : d === 2 ? 3 : 4
  cornerFans(ctx, ri(rng, 300, 340))
  // base disc (optionally scallop-edged)
  if (chance(rng, 0.45)) ctx.els += scallopCircle(cx, cy, R0 - 24, ri(rng, 14, 20))
  else ctx.els += C(cx, cy, R0)
  ctx.boxes.push([cx - R0, cy - R0, R0 * 2, R0 * 2])
  // contiguous subdivided bands, drawn on top of the disc
  const radii = []
  for (let i = 0; i <= nBands; i++) radii.push(Math.round(rCore + ((R0 - 40 - rCore) * i) / nBands))
  const types = ['wedges', 'petals', 'teeth', 'cells', 'checker']
  let prev = ''
  const used = []
  for (let i = nBands; i >= 1; i--) {
    const rOut = radii[i], rIn = radii[i - 1]
    let t = pick(rng, types)
    while (t === prev) t = pick(rng, types)
    prev = t
    used.unshift(t)
    ctx.els += C(cx, cy, rOut, { fill: 'none' })
    const rMid = (rOut + rIn) / 2
    if (t === 'wedges') ctx.els += spokes(cx, cy, rIn, rOut, ri(rng, 12, 20))
    else if (t === 'petals') ctx.els += petalRing(cx, cy, rIn, rOut - rIn, ri(rng, 10, 16))
    else if (t === 'teeth') ctx.els += toothRing(cx, cy, rIn + (rOut - rIn) * 0.15, ri(rng, 12, 18))
    else if (t === 'cells') {
      const cs = (rOut - rIn) * 0.42
      const n = Math.max(8, Math.min(22, Math.floor((Math.PI * 2 * rMid) / (cs * 2.5))))
      ctx.els += ringOfC(cx, cy, rMid, n, cs)
    } else {
      ctx.els += spokes(cx, cy, rIn, rOut, ri(rng, 14, 18)) + C(cx, cy, Math.round(rMid), { fill: 'none' })
    }
  }
  // patterned center medallion
  ctx.els += C(cx, cy, radii[0])
  ctx.els += ringOfC(cx, cy, radii[0] * 0.8, ri(rng, 8, 12), radii[0] * 0.1)
  ctx.els += C(cx, cy, Math.round(radii[0] * 0.62), { fill: 'none' })
  ctx.els += M(center, cx, cy, radii[0] * 0.48)
  return { ...ctx, alt: `A big ${center} mandala with rings of ${used[0]} and ${used[used.length - 1]}` }
}

function burstT(cfg, rng, d) {
  const ctx = makeCtx()
  const cx = 1024, cy = 768
  const center = pick(rng, cfg.motifs)
  const R0 = ri(rng, 670, 710)
  const nSp = d === 1 ? 10 : d === 2 ? 14 : 18
  cornerFans(ctx, ri(rng, 300, 340))
  ctx.els += C(cx, cy, R0)
  ctx.boxes.push([cx - R0, cy - R0, R0 * 2, R0 * 2])
  const rCore = 230
  ctx.els += spokes(cx, cy, rCore, R0, nSp, chance(rng, 0.5) ? Math.PI / nSp : 0)
  const mids = d === 1 ? [0.62] : d === 2 ? [0.5, 0.78] : [0.45, 0.65, 0.85]
  for (const f of mids) ctx.els += C(cx, cy, Math.round(rCore + (R0 - rCore) * f), { fill: 'none' })
  if (d >= 2) {
    const rBand = rCore + (R0 - rCore) * (d === 2 ? 0.5 : 0.45)
    ctx.els += ringOfC(cx, cy, rBand - (R0 - rCore) * 0.12, nSp, (R0 - rCore) * 0.08)
  }
  ctx.els += toothRing(cx, cy, rCore, nSp)
  ctx.els += C(cx, cy, rCore * 0.82)
  ctx.els += ringOfC(cx, cy, rCore * 0.62, 8, rCore * 0.09)
  ctx.els += M(center, cx, cy, rCore * 0.42)
  return { ...ctx, alt: `A stained-glass sunburst with a ${center} in the middle` }
}

function patchworkT(cfg, rng, d) {
  const ctx = makeCtx()
  const [nx, ny] = d === 1 ? [3, 2] : d === 2 ? [4, 3] : [5, 4]
  const mX = 90, mY = 80, gap = 24
  const cw = (W - mX * 2 - gap * (nx - 1)) / nx
  const ch = (H - mY * 2 - gap * (ny - 1)) / ny
  const labels = []
  let motifCount = 0
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const x = Math.round(mX + i * (cw + gap))
      const y = Math.round(mY + j * (ch + gap))
      const left = i > 0 ? labels[j * nx + i - 1] : ''
      const up = j > 0 ? labels[(j - 1) * nx + i] : ''
      let label
      if (chance(rng, 0.55)) {
        let mk = pick(rng, cfg.motifs)
        while ('motif:' + mk === left || 'motif:' + mk === up) mk = pick(rng, cfg.motifs)
        label = 'motif:' + mk
        addBox(ctx, x, y, cw, ch, R(x, y, Math.round(cw), Math.round(ch), 24))
        put(ctx, mk, x + cw / 2, y + ch / 2, Math.min(cw, ch) * 0.34)
        motifCount++
      } else {
        let pat = pick(rng, PANEL_PATTERNS)
        while (pat === left || pat === up) pat = pick(rng, PANEL_PATTERNS)
        label = pat
        addBox(ctx, x, y, cw, ch, R(x, y, Math.round(cw), Math.round(ch), 24))
        ctx.els += panelPattern(pat, rng, x + 16, y + 16, cw - 32, ch - 32)
      }
      labels.push(label)
    }
  }
  return { ...ctx, alt: `A ${nx} by ${ny} patchwork quilt of ${motifCount} pictures and patterns` }
}

function bandsT(cfg, rng, d) {
  const ctx = makeCtx()
  const nb = d === 1 ? 4 : d === 2 ? 5 : 6
  const mX = 70, top = 90, bot = H - 90
  const bw = W - mX * 2
  addBox(ctx, mX, top, bw, bot - top, R(mX, top, bw, bot - top, 20))
  const bh = (bot - top) / nb
  let prev = ''
  const kinds = ['scallops', 'tris', 'checker', 'motifs', 'diamonds', 'discs']
  for (let b = 0; b < nb; b++) {
    const y = top + b * bh
    if (b > 0) ctx.els += LN(mX, Math.round(y), W - mX, Math.round(y))
    let k = pick(rng, kinds)
    while (k === prev || (k === 'motifs' && bh < 260)) k = pick(rng, kinds)
    prev = k
    const inX = mX + 20, inW = bw - 40
    if (k === 'scallops') {
      ctx.els += halfDiscRow(inX, Math.round(y + bh - 14), inW, ri(rng, 7, 10), -1)
      if (bh > 240) ctx.els += halfDiscRow(inX, Math.round(y + 14), inW, ri(rng, 7, 10), 1)
    } else if (k === 'tris') {
      ctx.els += triRow(inX, Math.round(y + bh - 16), inW, bh * 0.68, ri(rng, 8, 12), true)
    } else if (k === 'checker') {
      const n = ri(rng, 7, 10)
      for (let i = 1; i < n; i++) ctx.els += LN(Math.round(mX + (bw * i) / n), Math.round(y), Math.round(mX + (bw * i) / n), Math.round(y + bh))
      ctx.els += LN(mX, Math.round(y + bh / 2), W - mX, Math.round(y + bh / 2))
    } else if (k === 'motifs') {
      const mk = pick(rng, cfg.motifs)
      const s = Math.min(bh * 0.4, 140)
      const n = Math.max(4, Math.min(7, Math.floor(inW / (s * 2.6))))
      for (let i = 0; i < n; i++) put(ctx, mk, inX + (inW * (i + 0.5)) / n, y + bh / 2, s)
    } else if (k === 'diamonds') {
      ctx.els += diamondRow(inX, Math.round(y + bh / 2), inW, ri(rng, 5, 8), bh * 0.36)
    } else {
      const r = bh * 0.34
      ctx.els += discRow(inX, y + bh / 2, inW, Math.max(5, Math.floor(inW / (r * 2.4))), r)
    }
  }
  return { ...ctx, alt: `${nb} wide stripes of shapes and patterns` }
}

function sceneT(cfg, rng, d) {
  const ctx = makeCtx()
  const gy = ri(rng, 1240, 1290)
  const heroKind = pick(rng, cfg.motifs)
  // sky band closed against the top edge by a full-width wavy line;
  // low enough that sky motifs stay inside and hero tops stay below it
  const skyY = 400
  addBox(ctx, 0, 0, W, skyY, wave(0, skyY, W, ri(rng, 8, 12), 46))
  skyLayer(ctx, rng, cfg.sky, d === 1 ? 2 : 3)
  addBox(ctx, 0, gy, W, H - gy, groundLine(gy))
  if (chance(rng, 0.6)) ctx.els += hill(ri(rng, 300, 600), gy, ri(rng, 350, 450), ri(rng, 60, 90))
  // hero + supporting cast standing on the ground
  const hs = ri(rng, 300, 360)
  const hx = ri(rng, 850, 1200)
  put(ctx, heroKind, hx, gy - hs * 1.12, hs)
  const nSup = d === 1 ? 3 : d === 2 ? 4 : 6
  const supKinds = shuffled(rng, cfg.motifs).slice(0, 3)
  const lanes = shuffled(rng, [260, 520, 1560, 1820, 700, 1380]).slice(0, nSup)
  for (const lx of lanes) {
    const ss = ri(rng, 130, 200)
    put(ctx, pick(rng, supKinds), lx + ri(rng, -40, 40), gy - ss * 1.1, ss)
  }
  if (d === 3) ctx.els += halfDiscRow(120, H - 60, W - 240, 12, -1)
  return { ...ctx, alt: `A big ${heroKind} scene with ${nSup} friends under a wavy sky` }
}

function paradeT(cfg, rng, d) {
  const ctx = makeCtx()
  const gy = ri(rng, 1240, 1300)
  const mk = pick(rng, cfg.motifs)
  const n = d === 1 ? 3 : d === 2 ? 4 : 5
  addBox(ctx, 0, gy, W, H - gy, groundLine(gy))
  // bunting across the top (closed pennants on a sagging line)
  addBox(ctx, 60, 120, W - 120, 260, OPEN(`M 120 170 Q 1024 ${170 + 160} 1928 170`))
  const nFlag = ri(rng, 6, 8)
  for (let i = 0; i < nFlag; i++) {
    const t = (i + 0.5) / nFlag
    const bx = Math.round(120 + t * 1808)
    const by = Math.round(170 + Math.sin(Math.PI * t) * 155)
    ctx.els += TRI(bx - 48, by, bx + 48, by, bx, by + 105)
  }
  for (let i = 0; i < n; i++) {
    const s = ri(rng, 260, 330)
    const x = ((i + 0.5) / n) * (W - 240) + 120 + ri(rng, -30, 30)
    put(ctx, mk, x, gy - s * 1.12, s)
  }
  if (d >= 2) groundDeco(ctx, rng, cfg.ground, d - 1, gy)
  if (d === 3) ctx.els += triRow(140, H - 50, W - 280, 70, 14, true)
  return { ...ctx, alt: `A parade of ${n} big ${plural(mk, n)} under bunting flags` }
}

function trioT(cfg, rng, d) {
  const ctx = makeCtx()
  const mk = pick(rng, cfg.motifs)
  const gy = 1300
  ctx.els += frameEls(d === 3 ? 'double' : 'plain') // frame is not counted as coverage
  addBox(ctx, 44, gy, W - 88, H - 44 - gy, OPEN(`M 44 ${gy} L ${W - 44} ${gy}`))
  const hs = ri(rng, 400, 440)
  put(ctx, mk, 1024, gy - hs * 1.12, hs)
  const fs = ri(rng, 240, 280)
  put(ctx, mk, ri(rng, 380, 460), gy - fs * 1.12, fs)
  put(ctx, mk, ri(rng, 1590, 1670), gy - fs * 1.12, fs)
  put(ctx, pick(rng, cfg.sky), 310, 300, ri(rng, 95, 125))
  put(ctx, pick(rng, cfg.sky), 1740, 300, ri(rng, 95, 125))
  ctx.els += halfDiscRow(90, H - 88, W - 180, ri(rng, 10, 14), -1)
  if (d >= 2) {
    put(ctx, pick(rng, cfg.ground), 700, gy + 90, 75)
    put(ctx, pick(rng, cfg.ground), 1350, gy + 90, 75)
  }
  return { ...ctx, alt: `One giant ${mk} with two medium ${plural(mk, 2)} in a frame` }
}

const GENERIC = { mandala: mandalaT, burst: burstT, patchwork: patchworkT, parade: paradeT, bigscene: sceneT, bands: bandsT, trio: trioT }

// --- per-theme generator config ---
const THEME_GEN = {
  'winter-holidays': { motifs: ['snowman', 'xtree', 'gift', 'mitten', 'candle', 'star'], sky: ['snowflake', 'star', 'cloud', 'moon'], ground: ['xtree', 'gift', 'star'] },
  'new-year': { motifs: ['partyhat', 'balloon', 'firework', 'gift', 'star', 'heart'], sky: ['star', 'firework', 'cloud', 'moon'], ground: ['gift', 'star', 'balloon'] },
  hanukkah: { motifs: ['star6', 'candle', 'gift', 'moon', 'star', 'heart'], sky: ['star6', 'star', 'moon', 'cloud'], ground: ['gift', 'star6', 'candle'] },
  valentines: { motifs: ['heart', 'flower', 'butterfly', 'balloon', 'candy', 'star'], sky: ['heart', 'cloud', 'star', 'sun'], ground: ['flower', 'heart', 'candy'] },
  halloween: { motifs: ['pumpkin', 'ghost', 'bat', 'candy', 'moon', 'star'], sky: ['bat', 'star', 'moon', 'cloud'], ground: ['pumpkin', 'candy', 'star'] },
  dinosaurs: { motifs: ['dino', 'egg', 'paw', 'tree', 'leaf', 'sun'], sky: ['sun', 'cloud', 'star'], ground: ['egg', 'tree', 'leaf'] },
  animals: { motifs: ['paw', 'butterfly', 'apple', 'flower', 'sun', 'heart'], sky: ['sun', 'cloud', 'star', 'butterfly'], ground: ['flower', 'apple', 'paw'] },
  space: { motifs: ['rocket', 'planet', 'ufo', 'star', 'moon', 'sun'], sky: ['star', 'planet', 'moon', 'cloud'], ground: ['star', 'moon', 'rocket'] },
  vehicles: { motifs: ['car', 'wheel', 'balloon', 'sun', 'star', 'cloud'], sky: ['sun', 'cloud', 'star'], ground: ['wheel', 'star', 'flower'] },
  ocean: { motifs: ['fish', 'shell', 'starfish', 'bubble', 'heart', 'star'], sky: ['bubble', 'star', 'cloud', 'sun'], ground: ['shell', 'starfish', 'bubble'] },
  farm: { motifs: ['apple', 'egg', 'flower', 'sun', 'tree', 'paw'], sky: ['sun', 'cloud', 'star'], ground: ['apple', 'flower', 'egg'] },
}

// coverage statistics per template (printed at the end of the run)
const covStats = {}

const VARIANTS_PER_TEMPLATE = 12
const HERO_VARIANTS = 3

function buildThemePages(themeId) {
  const cfg = THEME_GEN[themeId]
  const pages = []
  // hero scenes: hand-drawn compositions with dressed-up variants
  for (const s of scenes[themeId]) {
    for (let v = 0; v < HERO_VARIANTS; v++) {
      const rng = rngFor(themeId, s.id, String(v))
      let els = s.els
      let alt = s.alt
      if (v === 1) {
        els = `<g transform="translate(${W},0) scale(-1,1)">${els}</g>`
        alt += ', facing the other way'
      } else if (v === 2) {
        els += frameEls(s.d === 3 ? 'double' : 'plain')
        const mk = pick(rng, cfg.motifs)
        for (const [x, y] of CORNERS) els += M(mk, x, y, 90)
        alt += `, inside a frame with ${plural(mk, 4)} in the corners`
      }
      pages.push({ id: `${s.id}-0${v + 1}`, els, d: s.d, alt })
    }
  }
  // parametric templates
  for (const [tname, fn] of Object.entries(GENERIC)) {
    for (let v = 0; v < VARIANTS_PER_TEMPLATE; v++) {
      const d = [1, 2, 3][v % 3]
      const rng = rngFor(themeId, tname, String(v))
      const { els, alt, boxes } = fn(cfg, rng, d)
      const cov = coverage(boxes)
      if (cov < 0.55)
        throw new Error(`coverage ${(cov * 100).toFixed(1)}% < 55% on ${themeId}/${tname}-${v + 1} (d${d})`)
      ;(covStats[tname] ??= []).push(cov)
      pages.push({ id: `${tname}-${String(v + 1).padStart(2, '0')}`, els, d, alt })
    }
  }
  return pages
}

// ---------------- Emit ----------------

const STROKE_BY_DIFFICULTY = { 1: 13, 2: 9, 3: 6 }

function pageSvg(page) {
  const sw = STROKE_BY_DIFFICULTY[page.d]
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">` +
    `<g fill="#FFFFFF" stroke="#000000" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round">` +
    page.els +
    `</g></svg>`
  )
}

const estimateRegions = (els) => Math.max(8, (els.match(/<(circle|ellipse|rect|polygon|path)[\s/]/g) ?? []).length)

rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT, { recursive: true })

let pageCount = 0
const ids = []
const counts = {}
for (const t of THEMES) {
  const dir = join(OUT, t.id)
  mkdirSync(join(dir, 'pages'), { recursive: true })
  mkdirSync(join(dir, 'stickers'), { recursive: true })
  const pages = buildThemePages(t.id)
  const byD = { 1: 0, 2: 0, 3: 0 }
  const pageDefs = []
  for (const p of pages) {
    writeFileSync(join(dir, 'pages', `${p.id}.svg`), pageSvg(p))
    byD[p.d]++
    pageDefs.push({
      id: p.id,
      file: `pages/${p.id}.svg`,
      difficulty: p.d,
      orientation: 'landscape',
      regionCount: estimateRegions(p.els),
      alt: p.alt,
      addedOn: '2026-12-18',
    })
    pageCount++
  }
  const stickerDefs = []
  for (const [sid, body] of t.stickers) {
    writeFileSync(join(dir, 'stickers', `${sid}.svg`), stickerSvg(body))
    stickerDefs.push({ id: sid, file: `stickers/${sid}.svg`, alt: sid })
  }
  const manifest = {
    schemaVersion: 1,
    id: t.id,
    kind: t.kind,
    name: t.name,
    contentVersion: '2026.12.2',
    priority: t.priority,
    ...(t.schedule ? { schedule: t.schedule } : {}),
    skin: t.skin,
    palette: t.palette,
    pages: pageDefs,
    stickers: stickerDefs,
  }
  writeFileSync(join(dir, 'theme.json'), JSON.stringify(manifest, null, 2))
  ids.push(t.id)
  counts[t.id] = { total: pages.length, easy: byD[1], medium: byD[2], detailed: byD[3] }
}

writeFileSync(join(OUT, 'index.json'), JSON.stringify({ themes: ids }, null, 2))
console.log(`Generated ${ids.length} themes, ${pageCount} pages -> ${OUT}`)
for (const [id, c] of Object.entries(counts))
  console.log(`  ${id}: ${c.total} pages (E${c.easy}/M${c.medium}/D${c.detailed})`)
console.log('Average coverage per template:')
for (const [tname, arr] of Object.entries(covStats)) {
  const avg = arr.reduce((a, b) => a + b, 0) / arr.length
  const min = Math.min(...arr)
  console.log(`  ${tname}: avg ${(avg * 100).toFixed(1)}% (min ${(min * 100).toFixed(1)}%)`)
}
