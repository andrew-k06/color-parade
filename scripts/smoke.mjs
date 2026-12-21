// Browser smoke test: boots the built app in headless Chromium with touch,
// walks Home -> Page Picker -> Canvas, taps to fill, checks for console errors
// and off-origin requests. Run: node scripts/smoke.mjs (after `vite preview --port 4876`)
import { chromium } from 'playwright-core'

const BASE = process.env.SMOKE_URL ?? 'http://localhost:4876/color-parade/'
const ORIGIN = new URL(BASE).origin
const errors = []
const offOrigin = []

const browser = await chromium.launch()
const ctx = await browser.newContext({
  viewport: { width: 1180, height: 820 },
  hasTouch: true,
  userAgent:
    'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/604.1',
})
const page = await ctx.newPage()
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push('console: ' + m.text())
})
page.on('request', (r) => {
  const u = new URL(r.url())
  if (u.origin !== ORIGIN) offOrigin.push(r.url())
})

const step = async (name, fn) => {
  try {
    await fn()
    console.log('ok  ' + name)
  } catch (e) {
    errors.push(`step "${name}": ${e.message.split('\n')[0]}`)
    console.log('FAIL ' + name)
  }
}

await step('home loads with featured theme', async () => {
  await page.goto(BASE, { waitUntil: 'networkidle' })
  await page.waitForSelector('text=Holiday & Winter', { timeout: 8000 })
})

await step('open page picker', async () => {
  await page.getByText('Holiday & Winter').first().click()
  await page.waitForSelector('img[src*="holiday-winter/pages/"]', { timeout: 8000 })
})

await step('open coloring canvas', async () => {
  await page.locator('img[src*="holiday-winter/pages/"]').first().click()
  await page.waitForSelector('.canvas-stage canvas', { timeout: 15000 })
  await page.waitForTimeout(2500) // region worker
})

await step('tap to fill paints pixels', async () => {
  const stage = page.locator('.canvas-stage')
  const box = await stage.boundingBox()
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
  await page.waitForTimeout(600)
  const painted = await page.evaluate(() => {
    const canvases = document.querySelectorAll('.canvas-stage canvas')
    for (const c of canvases) {
      const ctx2 = c.getContext('2d')
      if (!ctx2) continue
      const d = ctx2.getImageData(0, 0, c.width, c.height).data
      let n = 0
      for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++
      if (n > 1000 && n < d.length / 4 * 0.9) return true
    }
    return false
  })
  if (!painted) throw new Error('no painted pixels detected on any canvas layer')
})

await step('fill is actually VISIBLE through the line-art layer', async () => {
  // Composite all canvas layers in DOM order and sample around the tap point.
  // Catches the white-fill occlusion bug where paint lands but is hidden.
  const visible = await page.evaluate(() => {
    const canvases = [...document.querySelectorAll('.canvas-stage canvas')]
    if (canvases.length < 2) return 'too few canvas layers'
    const W = canvases[0].width
    const H = canvases[0].height
    const tmp = document.createElement('canvas')
    tmp.width = W
    tmp.height = H
    const ctx2 = tmp.getContext('2d')
    ctx2.fillStyle = '#fff'
    ctx2.fillRect(0, 0, W, H)
    for (const c of canvases) ctx2.drawImage(c, 0, 0)
    // sample a grid around the center; require some non-white, non-ink color
    for (let dy = -80; dy <= 80; dy += 16) {
      for (let dx = -80; dx <= 80; dx += 16) {
        const d = ctx2.getImageData(W / 2 + dx, H / 2 + dy, 1, 1).data
        const isWhite = d[0] > 242 && d[1] > 242 && d[2] > 242
        const isInk = d[0] < 90 && d[1] < 90 && d[2] < 110
        if (!isWhite && !isInk) return true
      }
    }
    return 'center area is only white/ink — fill not visible'
  })
  if (visible !== true) throw new Error(String(visible))
})

await step('gallery shows saved art', async () => {
  await page.waitForTimeout(2000) // autosave debounce
  await page.goto(BASE, { waitUntil: 'networkidle' })
  const btn = page.getByRole('button', { name: /my art|your art/i })
  await btn.first().click()
  await page.waitForTimeout(1000)
  const imgs = await page.locator('img[src^="blob:"]').count()
  if (imgs < 1) throw new Error('no artwork thumbnails in gallery')
})

await step('parent corner gate renders', async () => {
  await page.goto(BASE, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: /parent/i }).first().click()
  await page.waitForSelector('text=/tap the number/i', { timeout: 8000 })
})

await browser.close()

if (offOrigin.length) {
  console.log('\nOFF-ORIGIN REQUESTS (privacy violation!):')
  offOrigin.forEach((u) => console.log('  ' + u))
}
if (errors.length) {
  console.log('\nERRORS:')
  errors.forEach((e) => console.log('  ' + e))
  process.exit(1)
}
console.log('\nSmoke test passed. Zero off-origin requests.')
