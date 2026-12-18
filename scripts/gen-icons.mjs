#!/usr/bin/env node
// Generates PWA icons as PNGs with zero dependencies (minimal PNG encoder).

import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(ROOT, 'public', 'icons')
mkdirSync(OUT, { recursive: true })

// ---------- PNG encoder ----------

const CRC_TABLE = new Int32Array(256)
for (let n = 0; n < 256; n++) {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  CRC_TABLE[n] = c
}
function crc32(buf) {
  let c = -1
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ -1) >>> 0
}
function chunk(type, data) {
  const out = Buffer.alloc(8 + data.length + 4)
  out.writeUInt32BE(data.length, 0)
  out.write(type, 4, 'ascii')
  data.copy(out, 8)
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length)
  return out
}
function encodePng(rgba, w, h) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0)
  ihdr.writeUInt32BE(h, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // RGBA
  const raw = Buffer.alloc((w * 4 + 1) * h)
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0 // filter none
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4)
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

// ---------- tiny raster drawing ----------

function hex(c) {
  return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]
}

class Img {
  constructor(size, bg) {
    this.size = size
    this.buf = Buffer.alloc(size * size * 4)
    const [r, g, b] = hex(bg)
    for (let i = 0; i < size * size; i++) {
      this.buf[i * 4] = r
      this.buf[i * 4 + 1] = g
      this.buf[i * 4 + 2] = b
      this.buf[i * 4 + 3] = 255
    }
  }
  blend(x, y, r, g, b, a) {
    if (x < 0 || y < 0 || x >= this.size || y >= this.size || a <= 0) return
    const i = (y * this.size + x) * 4
    const ia = 1 - a
    this.buf[i] = Math.round(r * a + this.buf[i] * ia)
    this.buf[i + 1] = Math.round(g * a + this.buf[i + 1] * ia)
    this.buf[i + 2] = Math.round(b * a + this.buf[i + 2] * ia)
  }
  circle(cx, cy, rad, color) {
    const [r, g, b] = hex(color)
    const x0 = Math.max(0, Math.floor(cx - rad - 2))
    const x1 = Math.min(this.size - 1, Math.ceil(cx + rad + 2))
    const y0 = Math.max(0, Math.floor(cy - rad - 2))
    const y1 = Math.min(this.size - 1, Math.ceil(cy + rad + 2))
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy)
        // 1px antialiased edge
        const a = Math.max(0, Math.min(1, rad - d + 0.5))
        if (a > 0) this.blend(x, y, r, g, b, a)
      }
    }
  }
  roundedSquare(margin, radius, color) {
    const [r, g, b] = hex(color)
    const s = this.size
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const dx = Math.max(margin + radius - x, x - (s - margin - radius), 0)
        const dy = Math.max(margin + radius - y, y - (s - margin - radius), 0)
        const inside =
          x >= margin && x < s - margin && y >= margin && y < s - margin && Math.hypot(dx, dy) <= radius + 0.5
        if (inside) {
          const a = Math.max(0, Math.min(1, radius - Math.hypot(dx, dy) + 0.5))
          this.blend(x, y, r, g, b, dx || dy ? a : 1)
        }
      }
    }
  }
}

// Rainbow parade of dots along an arc, big orange "leader" dot with a smile.
const RAINBOW = ['#EF476F', '#FF7A1A', '#FFD166', '#06D6A0', '#3A86FF', '#8E5CF7']

function drawIcon(size, { maskable = false, opaqueBg = true } = {}) {
  const img = new Img(size, '#FDF6EC')
  const inset = maskable ? 0.14 : 0.04
  const cx = size / 2
  const cy = size / 2
  const R0 = size * (0.5 - inset) * 0.78 // arc radius
  if (!opaqueBg) {
    // keep cream rounded tile look even on "transparent" variants (simpler + Safari-safe)
  }
  // soft tile
  img.roundedSquare(Math.round(size * (maskable ? 0 : 0.02)), Math.round(size * 0.18), '#FDF6EC')
  // arc of parade dots across the upper half
  const n = RAINBOW.length
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1)
    const a = Math.PI * (1.15 - 0.85 * t) // from lower-left sweeping to right
    const x = cx + Math.cos(a) * R0
    const y = cy * 0.98 + Math.sin(-a) * R0 * 0.85 + size * 0.07
    img.circle(x, y, size * 0.075, RAINBOW[i])
  }
  // big leader dot (orange) bottom center-right
  const bx = cx + size * 0.16
  const by = cy + size * 0.22
  img.circle(bx, by, size * 0.165, '#FF7A1A')
  // face
  img.circle(bx - size * 0.055, by - size * 0.035, size * 0.018, '#1E1030')
  img.circle(bx + size * 0.055, by - size * 0.035, size * 0.018, '#1E1030')
  // smile: small dark circle masked by skin-colored circle above it
  img.circle(bx, by + size * 0.05, size * 0.05, '#1E1030')
  img.circle(bx, by + size * 0.033, size * 0.046, '#FF7A1A')
  return encodePng(img.buf, size, size)
}

writeFileSync(join(OUT, 'icon-192.png'), drawIcon(192))
writeFileSync(join(OUT, 'icon-512.png'), drawIcon(512))
writeFileSync(join(OUT, 'icon-maskable-512.png'), drawIcon(512, { maskable: true }))
writeFileSync(join(OUT, 'apple-touch-icon-180.png'), drawIcon(180, { maskable: true }))
console.log('Icons written to', OUT)
