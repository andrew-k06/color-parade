// Color Parade content toolkit — organic coloring-book page authoring.
// Everything a theme module (scripts/gen/themes/<id>.mjs) needs.
// Canvas: 2048 x 1536 landscape. Pages are black strokes on white fills only;
// the app rasterizes dark pixels into fillable regions, so every colorable
// shape must be CLOSED. Open strokes are allowed only as interior detail that
// never crosses another stroke (ending ON an outline is fine and desirable —
// that is how regions get subdivided).

export const W = 2048
export const H = 1536

// ---------------- seeded RNG ----------------
export function hashStr(s) {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}
export function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const rngFor = (...parts) => mulberry32(hashStr(parts.join('/')))
export const ri = (rng, min, max) => Math.floor(rng() * (max - min + 1)) + min
export const rf = (rng, min, max) => rng() * (max - min) + min
export const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)]
export const chance = (rng, p) => rng() < p
export function shuffled(rng, arr) {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// ---------------- SVG primitives ----------------
const r0 = (n) => Math.round(n)
export const A = (attrs) =>
  Object.entries(attrs)
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => `${k}="${v}"`)
    .join(' ')
export const el = (tag, attrs, children = '') =>
  children ? `<${tag} ${A(attrs)}>${children}</${tag}>` : `<${tag} ${A(attrs)}/>`

export const C = (cx, cy, r, extra = {}) => el('circle', { cx: r0(cx), cy: r0(cy), r: r0(r), ...extra })
export const E = (cx, cy, rx, ry, extra = {}) =>
  el('ellipse', { cx: r0(cx), cy: r0(cy), rx: r0(rx), ry: r0(ry), ...extra })
export const R = (x, y, w, h, rx = 0, extra = {}) =>
  el('rect', { x: r0(x), y: r0(y), width: r0(w), height: r0(h), rx: r0(rx), ...extra })
export const P = (d, extra = {}) => el('path', { d, ...extra })
export const POLY = (pts, extra = {}) =>
  el('polygon', { points: pts.map((p) => `${r0(p[0])},${r0(p[1])}`).join(' '), ...extra })
export const LN = (x1, y1, x2, y2, extra = {}) =>
  el('line', { x1: r0(x1), y1: r0(y1), x2: r0(x2), y2: r0(y2), fill: 'none', ...extra })
export const OPEN = (d, extra = {}) => el('path', { d, fill: 'none', ...extra })
export const TRI = (x1, y1, x2, y2, x3, y3, extra = {}) => POLY([[x1, y1], [x2, y2], [x3, y3]], extra)
export const DOT = (x, y, r = 12) => C(x, y, r, { fill: '#000000' }) // eyes, buttons

// ---------------- organic curves (Catmull-Rom -> cubic bezier) ----------------

/** Map unit-space points [[ux,uy],...] to canvas: x + ux*s*flip, y + uy*s */
export const pmap = (unit, x, y, s, flip = 1) => unit.map(([ux, uy]) => [x + ux * s * flip, y + uy * s])

/** Smooth CLOSED path through all points (an organic blob / silhouette). */
export function blobD(pts) {
  const n = pts.length
  let d = `M ${r0(pts[0][0])} ${r0(pts[0][1])}`
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n]
    const p1 = pts[i]
    const p2 = pts[(i + 1) % n]
    const p3 = pts[(i + 2) % n]
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C ${r0(c1[0])} ${r0(c1[1])} ${r0(c2[0])} ${r0(c2[1])} ${r0(p2[0])} ${r0(p2[1])}`
  }
  return d + ' Z'
}
export const BLOB = (pts, extra = {}) => P(blobD(pts), extra)

/** Smooth OPEN path through points (hill ridges, branches, smiles, tails). */
export function curveD(pts) {
  const n = pts.length
  if (n < 2) return ''
  const ext = [pts[0], ...pts, pts[n - 1]]
  let d = `M ${r0(pts[0][0])} ${r0(pts[0][1])}`
  for (let i = 1; i < n; i++) {
    const p0 = ext[i - 1]
    const p1 = ext[i]
    const p2 = ext[i + 1]
    const p3 = ext[i + 2]
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C ${r0(c1[0])} ${r0(c1[1])} ${r0(c2[0])} ${r0(c2[1])} ${r0(p2[0])} ${r0(p2[1])}`
  }
  return d
}
export const CURVE = (pts, extra = {}) => OPEN(curveD(pts), extra)

/** Full-width gently waving horizon/ground line at ~y (closes sky/ground via canvas edges). */
export function wavyLine(rng, y, amp = 14, waves = 6) {
  const pts = [[0, y + rf(rng, -amp, amp)]]
  for (let i = 1; i <= waves; i++) pts.push([(W * i) / waves, y + rf(rng, -amp, amp)])
  return CURVE(pts)
}

/** Spiral of smoke/ice-cream: open, self-crossing-free (radius grows monotonically). */
export function spiralD(cx, cy, rStart, rEnd, turns = 2) {
  const steps = Math.ceil(turns * 8)
  let d = ''
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const a = t * turns * Math.PI * 2 - Math.PI / 2
    const rr = rStart + (rEnd - rStart) * t
    const x = r0(cx + Math.cos(a) * rr)
    const y = r0(cy + Math.sin(a) * rr)
    d += i === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`
  }
  return d
}

/** Puffy cloud: closed multi-bump path. */
export function cloudEl(x, y, s, bumps = 4) {
  let d = `M ${r0(x - s)} ${r0(y)}`
  for (let i = 0; i < bumps; i++) {
    const w = (2 * s) / bumps
    const rr = w * (0.62 + 0.18 * Math.sin(i * 2.4))
    d += ` a ${r0(rr)} ${r0(rr)} 0 0 1 ${r0(w)} 0`
  }
  return P(d + ' Z')
}

/** Five-point star / crescent moon accents. */
export function starEl(cx, cy, s, points = 5, innerF = 0.45) {
  const pts = []
  for (let i = 0; i < points * 2; i++) {
    const rr = i % 2 === 0 ? s : s * innerF
    const a = -Math.PI / 2 + (Math.PI * i) / points
    pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)])
  }
  return POLY(pts)
}
export const moonEl = (x, y, s) =>
  P(`M ${r0(x)} ${r0(y - s)} a ${r0(s)} ${r0(s)} 0 1 0 ${r0(s * 0.55)} ${r0(s * 1.8)} a ${r0(s * 0.8)} ${r0(s * 0.8)} 0 1 1 ${r0(-s * 0.55)} ${r0(-s * 1.8)} Z`)
export const sunEl = (x, y, s, rays = 9) => {
  let e = C(x, y, s)
  for (let i = 0; i < rays; i++) {
    const a = (Math.PI * 2 * i) / rays
    e += LN(x + Math.cos(a) * (s + 14), y + Math.sin(a) * (s + 14), x + Math.cos(a) * (s + 14 + s * 0.45), y + Math.sin(a) * (s + 14 + s * 0.45))
  }
  return e
}

/** Row of closed half-discs on a baseline (scallop trim, shingle courses). */
export function halfDiscRow(x, y, w, n, dir = -1) {
  const rr = w / n / 2
  let e = ''
  for (let i = 0; i < n; i++) {
    const x0 = x + i * 2 * rr
    e += P(`M ${r0(x0)} ${r0(y)} A ${r0(rr)} ${r0(rr)} 0 0 ${dir === -1 ? 1 : 0} ${r0(x0 + 2 * rr)} ${r0(y)} Z`)
  }
  return e
}
/** Row of closed triangles on a baseline (icicles dir=1 hang down, teeth, grass). */
export function triRow(x, y, w, h, n, dir = -1) {
  const step = w / n
  let e = ''
  for (let i = 0; i < n; i++) {
    const x0 = x + i * step
    e += TRI(x0, y, x0 + step, y, x0 + step / 2, y + dir * h)
  }
  return e
}

// ---------------- composition context + coverage ----------------

export function makeCtx() {
  return { els: '', boxes: [] }
}
/** append elements and register the area they occupy (for the coverage check) */
export function add(ctx, els, box) {
  ctx.els += els
  if (box) ctx.boxes.push(box)
}
/** union coverage of boxes over the canvas, on a 128x96 grid */
export function coverage(boxes) {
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

// ---------------- scene scaffolding ----------------

/**
 * Sky across the top. mode: 'sun' | 'moon' | 'none'. Adds clouds, stars,
 * falling snow dots. Keep everything above `maxY` so it stays clear of subjects.
 */
export function sky(ctx, rng, { mode = 'sun', clouds = 2, stars = 0, snow = 0, maxY = 430 } = {}) {
  const slots = shuffled(rng, [150, 420, 760, 1100, 1400, 1700, 1930])
  let si = 0
  if (mode === 'sun') add(ctx, sunEl(pick(rng, [220, 1830]), ri(rng, 170, 240), ri(rng, 80, 105)), null)
  if (mode === 'moon') add(ctx, moonEl(pick(rng, [240, 1820]), ri(rng, 160, 230), ri(rng, 85, 110)), null)
  for (let i = 0; i < clouds; i++) add(ctx, cloudEl(slots[si++ % slots.length], ri(rng, 140, Math.min(300, maxY - 80)), ri(rng, 95, 150)), null)
  for (let i = 0; i < stars; i++) add(ctx, starEl(slots[si++ % slots.length] + ri(rng, -60, 60), ri(rng, 110, Math.min(360, maxY - 40)), ri(rng, 28, 48)), null)
  for (let i = 0; i < snow; i++) add(ctx, C(ri(rng, 60, W - 60), ri(rng, 80, maxY + 220), ri(rng, 9, 16)), null)
  ctx.boxes.push([0, 0, W, Math.min(maxY, 380)])
}

/** 1-2 rolling background hills meeting the horizon; returns horizon y. */
export function hills(ctx, rng, hy, n = 1) {
  for (let i = 0; i < n; i++) {
    const cx = i === 0 ? ri(rng, 300, 800) : ri(rng, 1250, 1750)
    const wHalf = ri(rng, 450, 750)
    const hH = ri(rng, 110, 190)
    add(
      ctx,
      P(`M ${r0(cx - wHalf)} ${hy} Q ${cx} ${hy - 2 * hH} ${r0(cx + wHalf)} ${hy} Z`),
      [cx - wHalf, hy - hH, wHalf * 2, hH],
    )
  }
}

/** Ground: wavy line at gy; the strip below is a closed colorable region. */
export function ground(ctx, rng, gy, amp = 12) {
  add(ctx, wavyLine(rng, gy, amp), [0, gy, W, H - gy])
}

/** grass tuft: 3-5 non-crossing blades from one base point */
export function grassTuft(x, y, s, blades = 4) {
  let e = ''
  for (let i = 0; i < blades; i++) {
    const t = (i / (blades - 1) - 0.5) * 2
    e += OPEN(`M ${r0(x)} ${r0(y)} q ${r0(t * s * 0.5)} ${r0(-s * 0.7)} ${r0(t * s)} ${r0(-s)}`)
  }
  return e
}
export const rockEl = (rng, x, y, s) =>
  BLOB(pmap([[-1, 0], [-0.7, -0.5], [0, -0.75 - rf(rng, 0, 0.2)], [0.75, -0.45], [1, 0]], x, y, s))
export function fenceRun(x, y, w, posts = 4) {
  let e = ''
  const ph = 150
  for (let i = 0; i < posts; i++) {
    const px = x + (w * i) / (posts - 1)
    e += R(px - 16, y - ph, 32, ph, 8) + TRI(px - 16, y - ph, px + 16, y - ph, px, y - ph - 26)
  }
  e += R(x - 10, y - ph * 0.72, w + 20, 26, 8) + R(x - 10, y - ph * 0.38, w + 20, 26, 8)
  return e
}
export function flowerEl(x, y, s, petals = 5) {
  let e = LN(x, y, x, y - s * 1.3)
  for (let i = 0; i < petals; i++) {
    const a = (Math.PI * 2 * i) / petals - Math.PI / 2
    e += E(x + Math.cos(a) * s * 0.42, y - s * 1.3 + Math.sin(a) * s * 0.42, s * 0.3, s * 0.2, {
      transform: `rotate(${r0((a * 180) / Math.PI)} ${r0(x + Math.cos(a) * s * 0.42)} ${r0(y - s * 1.3 + Math.sin(a) * s * 0.42)})`,
    })
  }
  return e + C(x, y - s * 1.3, s * 0.18)
}

// ---------------- page emit helpers ----------------

export const STROKE_BY_DIFFICULTY = { 1: 13, 2: 9, 3: 6 }
export function pageSvg(els, d) {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">` +
    `<g fill="#FFFFFF" stroke="#000000" stroke-width="${STROKE_BY_DIFFICULTY[d]}" stroke-linejoin="round" stroke-linecap="round">` +
    els +
    `</g></svg>`
  )
}
export const estimateRegions = (els) =>
  Math.max(8, (els.match(/<(circle|ellipse|rect|polygon|path)[\s/]/g) ?? []).length)

/**
 * Round-robin interleave so variants of the same scene are never adjacent in
 * the manifest (adjacent thumbnails must look different).
 */
export function interleave(pages, keyOf = (p) => p.id.replace(/-\d+$/, '')) {
  const groups = new Map()
  for (const p of pages) {
    const k = keyOf(p)
    if (!groups.has(k)) groups.set(k, [])
    groups.get(k).push(p)
  }
  const lists = [...groups.values()].sort((a, b) => b.length - a.length)
  const out = []
  let remaining = pages.length
  while (remaining > 0) {
    for (const l of lists) {
      if (l.length) {
        out.push(l.shift())
        remaining--
      }
    }
  }
  return out
}
