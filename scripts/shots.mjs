// Capture review screenshots of key screens. Run after `vite preview --port 4876`.
import { chromium } from 'playwright-core'

const BASE = process.env.SMOKE_URL ?? 'http://localhost:4876/color-parade/'
const OUT = process.env.SHOT_DIR ?? '/tmp/cp-shots'
import { mkdirSync } from 'node:fs'
mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, hasTouch: true })

await page.goto(BASE, { waitUntil: 'networkidle' })
await page.waitForTimeout(1200)
await page.screenshot({ path: OUT + '/1-home.png' })

await page.getByText('Holiday & Winter').first().click()
await page.waitForTimeout(800)
await page.screenshot({ path: OUT + '/2-picker.png' })

await page.locator('img[src*="/pages/"]').first().click()
await page.waitForTimeout(3000)
// open the color studio popover if present
const more = page.getByRole('button', { name: /more colors/i })
if (await more.count()) await more.first().click()
await page.waitForTimeout(500)
await page.screenshot({ path: OUT + '/3-canvas.png' })

await page.goto(BASE, { waitUntil: 'networkidle' })
await page.getByRole('button', { name: /parent/i }).first().click()
await page.waitForTimeout(600)
await page.screenshot({ path: OUT + '/4-parent.png' })

await browser.close()
console.log('shots written to ' + OUT)
