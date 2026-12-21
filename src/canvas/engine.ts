// Page loading, region-map caching, and composition helpers for the coloring canvas.

import { getDB } from '../storage/db'
import type { DirtyRect, RegionData, StickerInstance } from '../types'

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('failed to load ' + url))
    img.src = url
  })
}

/** Rasterize the page SVG to a canvas at working resolution. This is the line-art layer. */
export async function rasterizeSvg(url: string, width: number, height: number): Promise<HTMLCanvasElement> {
  const img = await loadImage(url)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(img, 0, 0, width, height)
  return canvas
}

/**
 * Convert a rasterized page to an ink-only layer: dark line pixels stay (recolored
 * to `ink`, alpha scaled by darkness so anti-aliasing survives), everything else —
 * including the SVG's opaque white construction fills — becomes transparent.
 * Without this, white fills sit above the paint layer and hide the kid's coloring.
 */
export function toInkLayer(canvas: HTMLCanvasElement, ink: [number, number, number] = [44, 37, 69]): void {
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  const im = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const d = im.data
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3]
    if (a === 0) continue
    const lum = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]
    d[i] = ink[0]
    d[i + 1] = ink[1]
    d[i + 2] = ink[2]
    // darkness drives alpha; 1.6 boost keeps anti-aliased edges crisp
    d[i + 3] = Math.min(255, Math.round((a / 255) * (1 - lum / 255) * 1.6 * 255))
  }
  ctx.putImageData(im, 0, 0)
}

/** Get region data for a page, from the IndexedDB cache or by computing it in the worker. */
export async function getRegionData(cacheKey: string, lineArt: HTMLCanvasElement): Promise<RegionData> {
  const db = await getDB()
  const cached = await db.get('regionCache', cacheKey).catch(() => undefined)
  if (cached) {
    const [rm, bb, pc] = await Promise.all([
      cached.regionMap.arrayBuffer(),
      cached.bboxes.arrayBuffer(),
      cached.pixelCounts.arrayBuffer(),
    ])
    return {
      width: cached.width,
      height: cached.height,
      regionMap: new Uint32Array(rm),
      regionCount: cached.regionCount,
      bboxes: new Int32Array(bb),
      pixelCounts: new Uint32Array(pc),
    }
  }

  const ctx = lineArt.getContext('2d', { willReadFrequently: true })!
  const imageData = ctx.getImageData(0, 0, lineArt.width, lineArt.height)
  const regions = await computeRegionsInWorker(imageData.data, lineArt.width, lineArt.height)

  void db
    .put(
      'regionCache',
      {
        regionMap: new Blob([regions.regionMap.buffer as ArrayBuffer]),
        bboxes: new Blob([regions.bboxes.buffer as ArrayBuffer]),
        pixelCounts: new Blob([regions.pixelCounts.buffer as ArrayBuffer]),
        regionCount: regions.regionCount,
        width: regions.width,
        height: regions.height,
      },
      cacheKey,
    )
    .catch(() => {})
  return regions
}

function computeRegionsInWorker(pixels: Uint8ClampedArray, width: number, height: number): Promise<RegionData> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./regions.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (e: MessageEvent<RegionData>) => {
      resolve(e.data)
      worker.terminate()
    }
    worker.onerror = (e) => {
      reject(new Error(e.message))
      worker.terminate()
    }
    const copy = new Uint8ClampedArray(pixels) // keep caller's buffer intact
    worker.postMessage({ pixels: copy, width, height }, [copy.buffer])
  })
}

// ---------- pinch zoom (FR-CANVAS-04) ----------

export interface PinchState {
  zoom: number
  panX: number
  panY: number
}

/**
 * One pinch-gesture step for a stage styled with
 * `transform-origin: 0 0; transform: translate(panX, panY) scale(zoom)`.
 * rectLeft/rectTop are the stage's CURRENT (transformed) bounding-rect origin;
 * m0/d0 are the previous midpoint/finger distance, m1/d1 the new ones.
 * Keeps the artwork point under the old midpoint pinned to the new midpoint,
 * so content tracks the fingers. Zoom clamps to [1, 4]; at 1 the pan resets.
 */
export function pinchUpdate(
  s: PinchState,
  rectLeft: number,
  rectTop: number,
  m0x: number,
  m0y: number,
  m1x: number,
  m1y: number,
  d0: number,
  d1: number,
  maxPanX: number,
  maxPanY: number,
): PinchState {
  const z0 = s.zoom
  const z1 = Math.min(4, Math.max(1, d0 > 0 ? z0 * (d1 / d0) : z0))
  if (z1 <= 1.001) return { zoom: 1, panX: 0, panY: 0 }
  const ratio = z1 / z0
  // untransformed origin O = rect - pan; keep u = (m0 - rect)/z0 under m1:
  // pan1 = m1 - O - z1*u  =>  m1 - (rect - pan0) - ratio*(m0 - rect)
  const panX = m1x - (rectLeft - s.panX) - ratio * (m0x - rectLeft)
  const panY = m1y - (rectTop - s.panY) - ratio * (m0y - rectTop)
  return {
    zoom: z1,
    panX: Math.max(-maxPanX, Math.min(maxPanX, panX)),
    panY: Math.max(-maxPanY, Math.min(maxPanY, panY)),
  }
}

export function clampRect(x0: number, y0: number, x1: number, y1: number, w: number, h: number): DirtyRect {
  const x = Math.max(0, Math.floor(x0))
  const y = Math.max(0, Math.floor(y0))
  const mx = Math.min(w - 1, Math.ceil(x1))
  const my = Math.min(h - 1, Math.ceil(y1))
  return { x, y, w: Math.max(1, mx - x + 1), h: Math.max(1, my - y + 1) }
}

export function copyRect(src: ImageData, rect: DirtyRect): ImageData {
  const out = new ImageData(rect.w, rect.h)
  for (let y = 0; y < rect.h; y++) {
    const srcOff = ((rect.y + y) * src.width + rect.x) * 4
    out.data.set(src.data.subarray(srcOff, srcOff + rect.w * 4), y * rect.w * 4)
  }
  return out
}

export function writeRect(dst: ImageData, patch: ImageData, rect: DirtyRect): void {
  for (let y = 0; y < rect.h; y++) {
    const dstOff = ((rect.y + y) * dst.width + rect.x) * 4
    dst.data.set(patch.data.subarray(y * rect.w * 4, (y + 1) * rect.w * 4), dstOff)
  }
}

export function toBlobAsync(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), type, quality)
  })
}

export const STICKER_BASE_PX = 300

/** Flatten paper + paint + line art + stickers into one canvas. */
export async function flatten(
  paint: HTMLCanvasElement,
  lineArt: HTMLCanvasElement,
  stickers: StickerInstance[],
  width: number,
  height: number,
  paper = '#FFFFFF',
  outWidth?: number,
): Promise<HTMLCanvasElement> {
  const scale = outWidth ? outWidth / width : 1
  const out = document.createElement('canvas')
  out.width = Math.round(width * scale)
  out.height = Math.round(height * scale)
  const ctx = out.getContext('2d')!
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, out.width, out.height)
  ctx.drawImage(paint, 0, 0, out.width, out.height)
  ctx.drawImage(lineArt, 0, 0, out.width, out.height)
  for (const s of stickers) {
    try {
      const img = await loadImage(s.file)
      const size = STICKER_BASE_PX * s.scale * scale
      ctx.save()
      ctx.translate(s.x * scale, s.y * scale)
      ctx.rotate((s.rotation * Math.PI) / 180)
      ctx.drawImage(img, -size / 2, -size / 2, size, size)
      ctx.restore()
    } catch {
      // missing sticker asset: skip it
    }
  }
  return out
}

/** Build a bbox-sized alpha mask for a region, dilated 2px so strokes tuck under the line art. */
export function buildRegionMask(
  regions: RegionData,
  regionId: number,
): { data: ImageData; x: number; y: number } {
  const b = (regionId - 1) * 4
  const x0 = Math.max(0, regions.bboxes[b] - 2)
  const y0 = Math.max(0, regions.bboxes[b + 1] - 2)
  const x1 = Math.min(regions.width - 1, regions.bboxes[b + 2] + 2)
  const y1 = Math.min(regions.height - 1, regions.bboxes[b + 3] + 2)
  const w = x1 - x0 + 1
  const h = y1 - y0 + 1
  let mask = new Uint8Array(w * h)
  for (let y = 0; y < h; y++) {
    const srcRow = (y0 + y) * regions.width
    for (let x = 0; x < w; x++) {
      if (regions.regionMap[srcRow + x0 + x] === regionId) mask[y * w + x] = 1
    }
  }
  // two 3x3 dilation passes = Chebyshev radius 2
  for (let pass = 0; pass < 2; pass++) {
    const next = new Uint8Array(mask)
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (mask[y * w + x]) continue
        for (let dy = -1; dy <= 1; dy++) {
          const yy = y + dy
          if (yy < 0 || yy >= h) continue
          for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx
            if (xx < 0 || xx >= w) continue
            if (mask[yy * w + xx]) {
              next[y * w + x] = 1
              dy = 2
              break
            }
          }
        }
      }
    }
    mask = next
  }
  const data = new ImageData(w, h)
  for (let i = 0; i < w * h; i++) {
    if (mask[i]) {
      data.data[i * 4] = 255
      data.data[i * 4 + 1] = 255
      data.data[i * 4 + 2] = 255
      data.data[i * 4 + 3] = 255
    }
  }
  return { data, x: x0, y: y0 }
}
