// Page quality audit: rasterize every page SVG in headless Chromium, label
// regions with the same algorithm the app uses, and flag pages that won't
// color well. Run: node scripts/audit-pages.mjs [--theme=id]
// Output: JSON report to stdout summary + scripts/audit-report.json
import { chromium } from 'playwright-core'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const THEMES_DIR = join(ROOT, 'public', 'content', 'themes')
const W = 1024
const H = 768 // half working res; same aspect

const onlyTheme = process.argv.find((a) => a.startsWith('--theme='))?.slice(8)

// Runs inside the browser page: draw SVG, build boundary mask, 2-pass CCL,
// return region stats. Mirrors src/canvas/label.ts (halved thresholds for
// the halved resolution).
const analyze = async ({ url, W, H }) => {
  const img = new Image()
  await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error('load failed')); img.src = url })
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const ctx = c.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0, W, H)
  const d = ctx.getImageData(0, 0, W, H).data
  const n = W * H
  const raw = new Uint8Array(n)
  let ink = 0
  for (let i = 0; i < n; i++) {
    const a = d[i*4+3]
    if (a > 128) {
      const lum = 0.2126*d[i*4] + 0.7152*d[i*4+1] + 0.0722*d[i*4+2]
      if (lum < 128) { raw[i] = 1; ink++ }
    }
  }
  // dilate 1px (app does the same to seal hairline gaps)
  const b = new Uint8Array(n)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y*W+x
    if (raw[i] || (x>0&&raw[i-1]) || (x<W-1&&raw[i+1]) || (y>0&&raw[i-W]) || (y<H-1&&raw[i+W])) b[i] = 1
  }
  // 2-pass CCL, 4-connectivity
  const map = new Int32Array(n)
  const parent = [0]
  const find = (x) => { let r = x; while (parent[r] !== r) r = parent[r]; while (parent[x] !== r) { const t = parent[x]; parent[x] = r; x = t } return r }
  let next = 1
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y*W+x
    if (b[i]) continue
    const L = x>0 && !b[i-1] ? map[i-1] : 0
    const U = y>0 && !b[i-W] ? map[i-W] : 0
    if (L && U) { map[i] = L; if (L !== U) { const a1 = find(L), a2 = find(U); if (a1 !== a2) parent[Math.max(a1,a2)] = Math.min(a1,a2) } }
    else if (L || U) map[i] = L || U
    else { map[i] = next; parent.push(next); next++ }
  }
  const area = new Map(), touchesEdge = new Set()
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y*W+x
    if (!map[i]) continue
    const r = find(map[i])
    area.set(r, (area.get(r) || 0) + 1)
    if (x === 0 || y === 0 || x === W-1 || y === H-1) touchesEdge.add(r)
  }
  const MIN_AREA = 60 // ~240px^2 at working res: countable region
  let interior = 0, interiorBig = 0, maxInterior = 0, regions = 0
  for (const [r, a] of area) {
    if (a < MIN_AREA) continue
    regions++
    if (!touchesEdge.has(r)) {
      interior++
      if (a > n * 0.02) interiorBig++
      if (a > maxInterior) maxInterior = a
    }
  }
  return { regions, interior, interiorBig, maxInteriorFrac: maxInterior / n, inkFrac: ink / n }
}

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 200, height: 150 } })
await page.goto('about:blank')

const report = {}
let total = 0
const flagged = []
const themes = readdirSync(THEMES_DIR, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)
for (const theme of themes) {
  if (onlyTheme && theme !== onlyTheme) continue
  const manifest = JSON.parse(readFileSync(join(THEMES_DIR, theme, 'theme.json'), 'utf8'))
  for (const p of manifest.pages) {
    total++
    const file = join(THEMES_DIR, theme, p.file)
    const mime = file.endsWith('.png') ? 'image/png' : 'image/svg+xml'
    const dataUrl = `data:${mime};base64,` + readFileSync(file).toString('base64')
    let r
    try {
      r = await page.evaluate(analyze, { url: dataUrl, W, H })
    } catch (e) {
      flagged.push({ theme, id: p.id, d: p.difficulty, reason: 'render-failed: ' + e.message.split('\n')[0] })
      continue
    }
    const reasons = []
    if (r.inkFrac < 0.004) reasons.push('nearly-blank')
    if (r.inkFrac > 0.2) reasons.push('scribble-density')
    if (r.interior < 6) reasons.push(`leaky-or-uncolorable (interior=${r.interior})`)
    if (r.maxInteriorFrac > 0.38) reasons.push(`huge-interior-region (${(r.maxInteriorFrac * 100).toFixed(0)}%)`)
    if (p.difficulty >= 2 && r.interior < 12) reasons.push(`too-simple-for-d${p.difficulty} (interior=${r.interior})`)
    if (reasons.length) flagged.push({ theme, id: p.id, d: p.difficulty, reason: reasons.join('; '), stats: r })
    ;(report[theme] ??= []).push({ id: p.id, d: p.difficulty, ...r, flagged: reasons })
  }
  const bad = flagged.filter((f) => f.theme === theme).length
  console.log(`${theme}: ${manifest.pages.length} pages, ${bad} flagged`)
}
await browser.close()

writeFileSync(join(ROOT, 'scripts', 'audit-report.json'), JSON.stringify({ flagged, report }, null, 2))
console.log(`\n${flagged.length}/${total} pages flagged -> scripts/audit-report.json`)
for (const f of flagged.slice(0, 40)) console.log(`  ${f.theme}/${f.id} (d${f.d}): ${f.reason}`)
if (flagged.length > 40) console.log(`  ... and ${flagged.length - 40} more`)
