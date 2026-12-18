// Brush engine (PRD 8.5): point accumulation, smoothing, stamp rendering.
// Strokes draw incrementally onto a scratch canvas each rAF; the caller masks
// ("stay in the lines") and composites onto the paint layer.

import type { DirtyRect, ToolId } from '../types'

export interface StrokePoint {
  x: number
  y: number
  pressure: number // 0.5 for non-pen input
}

export interface SegmentResult {
  rect: DirtyRect | null // dirty rect of what was drawn this batch, in working px
}

interface StampCacheEntry {
  canvas: HTMLCanvasElement
}

const stampCache = new Map<string, StampCacheEntry>()

function makeCrayonStamp(color: string, size: number): HTMLCanvasElement {
  const key = `crayon|${color}|${size}`
  const hit = stampCache.get(key)
  if (hit) return hit.canvas
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const ctx = c.getContext('2d')!
  // soft disc of color
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.1, size / 2, size / 2, size / 2)
  g.addColorStop(0, color)
  g.addColorStop(0.85, color)
  g.addColorStop(1, color + '00')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2)
  ctx.fill()
  // punch grain holes for a waxy, broken texture
  ctx.globalCompositeOperation = 'destination-out'
  const holes = Math.max(14, Math.floor(size * size * 0.045))
  let seed = 12345 + size
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff
    return seed / 0x7fffffff
  }
  for (let i = 0; i < holes; i++) {
    const hx = rnd() * size
    const hy = rnd() * size
    const hr = 0.5 + rnd() * Math.max(1.2, size * 0.06)
    ctx.globalAlpha = 0.5 + rnd() * 0.5
    ctx.beginPath()
    ctx.arc(hx, hy, hr, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
  stampCache.set(key, { canvas: c })
  return c
}

function makeSparkleStamp(color: string, size: number): HTMLCanvasElement {
  const key = `sparkle|${color}|${size}`
  const hit = stampCache.get(key)
  if (hit) return hit.canvas
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const ctx = c.getContext('2d')!
  const cx = size / 2
  const cy = size / 2
  const outer = size / 2
  const inner = outer * 0.42
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner
    const a = (Math.PI / 5) * i - Math.PI / 2
    const px = cx + Math.cos(a) * r
    const py = cy + Math.sin(a) * r
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
  // bright core
  ctx.fillStyle = 'rgba(255,255,255,0.85)'
  ctx.beginPath()
  ctx.arc(cx, cy, outer * 0.16, 0, Math.PI * 2)
  ctx.fill()
  stampCache.set(key, { canvas: c })
  return c
}

/**
 * Incremental stroke renderer. Call addPoints() from pointer events, then
 * drawPending(ctx) once per rAF. Width varies with pen pressure.
 */
export class StrokeRenderer {
  private points: StrokePoint[] = []
  private drawnUpTo = 0
  private prevMid: StrokePoint | null = null
  private stampCarry = 0
  private rngSeed: number
  readonly tool: ToolId
  readonly color: string
  readonly baseWidth: number
  readonly isPen: boolean
  /** overall stroke bounds, updated as segments draw */
  minX = Infinity
  minY = Infinity
  maxX = -Infinity
  maxY = -Infinity

  constructor(tool: ToolId, color: string, baseWidth: number, isPen: boolean) {
    this.tool = tool
    this.color = color
    this.baseWidth = baseWidth
    this.isPen = isPen
    this.rngSeed = (Date.now() & 0xffff) | 1
  }

  private rnd(): number {
    this.rngSeed = (this.rngSeed * 1103515245 + 12345) & 0x7fffffff
    return this.rngSeed / 0x7fffffff
  }

  private widthAt(p: StrokePoint): number {
    if (!this.isPen) return this.baseWidth
    const pr = p.pressure > 0 ? p.pressure : 0.5
    return this.baseWidth * (0.4 + pr * 1.2)
  }

  addPoints(pts: StrokePoint[]) {
    this.points.push(...pts)
  }

  get pointCount() {
    return this.points.length
  }

  /** Draw points accumulated since the last call. Returns the dirty rect drawn. */
  drawPending(ctx: CanvasRenderingContext2D): DirtyRect | null {
    const from = this.drawnUpTo
    const to = this.points.length
    if (to === 0 || from >= to) return null

    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    const touch = (x: number, y: number, r: number) => {
      if (x - r < minX) minX = x - r
      if (y - r < minY) minY = y - r
      if (x + r > maxX) maxX = x + r
      if (y + r > maxY) maxY = y + r
    }

    if (this.tool === 'marker' || this.tool === 'eraser') {
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.strokeStyle = this.color
      ctx.fillStyle = this.color
      const start = Math.max(1, from)
      if (from === 0) {
        // dot for a simple tap
        const p = this.points[0]
        const w = this.widthAt(p)
        ctx.beginPath()
        ctx.arc(p.x, p.y, w / 2, 0, Math.PI * 2)
        ctx.fill()
        touch(p.x, p.y, w)
        if (!this.prevMid) this.prevMid = this.points[0]
      }
      for (let i = start; i < to; i++) {
        const p0 = this.points[i - 1]
        const p1 = this.points[i]
        const mid = { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2, pressure: (p0.pressure + p1.pressure) / 2 }
        const w = this.widthAt(mid)
        ctx.lineWidth = w
        ctx.beginPath()
        ctx.moveTo(this.prevMid!.x, this.prevMid!.y)
        ctx.quadraticCurveTo(p0.x, p0.y, mid.x, mid.y)
        ctx.stroke()
        touch(this.prevMid!.x, this.prevMid!.y, w)
        touch(p0.x, p0.y, w)
        touch(mid.x, mid.y, w)
        this.prevMid = mid
      }
    } else {
      // stamped brushes: crayon, sparkle
      const start = Math.max(1, from)
      if (from === 0) {
        const p = this.points[0]
        this.stampAt(ctx, p, touch)
        this.prevMid = p
      }
      for (let i = start; i < to; i++) {
        const p0 = this.points[i - 1]
        const p1 = this.points[i]
        const dx = p1.x - p0.x
        const dy = p1.y - p0.y
        const dist = Math.hypot(dx, dy)
        const w = this.widthAt(p1)
        const spacing = Math.max(2, w * 0.25)
        let t = this.stampCarry
        while (t < dist) {
          const px = p0.x + (dx * t) / dist
          const py = p0.y + (dy * t) / dist
          this.stampAt(ctx, { x: px, y: py, pressure: p1.pressure }, touch)
          t += spacing
        }
        this.stampCarry = dist > 0 ? t - dist : this.stampCarry
      }
    }

    this.drawnUpTo = to
    if (minX === Infinity) return null
    if (minX < this.minX) this.minX = minX
    if (minY < this.minY) this.minY = minY
    if (maxX > this.maxX) this.maxX = maxX
    if (maxY > this.maxY) this.maxY = maxY
    return {
      x: Math.floor(minX),
      y: Math.floor(minY),
      w: Math.ceil(maxX - minX) + 1,
      h: Math.ceil(maxY - minY) + 1,
    }
  }

  private stampAt(
    ctx: CanvasRenderingContext2D,
    p: StrokePoint,
    touch: (x: number, y: number, r: number) => void,
  ) {
    const w = Math.max(4, Math.round(this.widthAt(p)))
    const stamp = this.tool === 'sparkle' ? makeSparkleStamp(this.color, Math.max(10, w)) : makeCrayonStamp(this.color, w)
    if (this.tool === 'sparkle') {
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(this.rnd() * Math.PI * 2)
      ctx.drawImage(stamp, -stamp.width / 2, -stamp.height / 2)
      ctx.restore()
    } else {
      ctx.drawImage(stamp, p.x - stamp.width / 2, p.y - stamp.height / 2)
    }
    touch(p.x, p.y, stamp.width)
  }
}
