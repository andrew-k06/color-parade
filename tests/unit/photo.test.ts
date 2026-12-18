import { describe, expect, it } from 'vitest'
import { quantize, mulberry32 } from '../../src/photo/quantize'
import { rgbToLab, labDist2 } from '../../src/photo/lab'
import { buildRegions } from '../../src/photo/regions'
import { placeLabels } from '../../src/photo/labels'
import { checkQuality } from '../../src/photo/quality'

function quadrantImage(w: number, h: number): Uint8ClampedArray {
  // four strongly distinct quadrants with deterministic noise
  const px = new Uint8ClampedArray(w * h * 4)
  const rand = mulberry32(42)
  const colors = [
    [220, 30, 30],
    [30, 60, 220],
    [30, 200, 60],
    [240, 220, 40],
  ]
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const q = (y < h / 2 ? 0 : 2) + (x < w / 2 ? 0 : 1)
      const o = (y * w + x) * 4
      for (let c = 0; c < 3; c++) {
        px[o + c] = Math.max(0, Math.min(255, colors[q][c] + Math.floor(rand() * 20) - 10))
      }
      px[o + 3] = 255
    }
  }
  return px
}

describe('quantize', () => {
  it('is deterministic for the same input', () => {
    const img = quadrantImage(64, 64)
    const a = quantize(img, 64, 64, 6)
    const b = quantize(img, 64, 64, 6)
    expect(a.palette).toEqual(b.palette)
    expect(Array.from(a.labels)).toEqual(Array.from(b.labels))
  })

  it('keeps palette colors separated in Lab after merging', () => {
    const img = quadrantImage(64, 64)
    const { palette } = quantize(img, 64, 64, 8)
    expect(palette.length).toBeGreaterThanOrEqual(2)
    const lab = new Float32Array(palette.length * 3)
    palette.forEach((c, i) => rgbToLab(c[0], c[1], c[2], lab, i * 3))
    for (let i = 0; i < palette.length; i++) {
      for (let j = i + 1; j < palette.length; j++) {
        const d = Math.sqrt(
          labDist2(lab[i * 3], lab[i * 3 + 1], lab[i * 3 + 2], lab[j * 3], lab[j * 3 + 1], lab[j * 3 + 2]),
        )
        // merged at ΔE 12 in Lab; allow slack for sRGB round-trip rounding
        expect(d).toBeGreaterThanOrEqual(9)
      }
    }
  })
})

describe('buildRegions', () => {
  it('eliminates regions below minPixels', () => {
    const w = 32
    const h = 32
    const labels = new Uint8Array(w * h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) labels[y * w + x] = x < 16 ? 0 : 1
    // tiny 2x2 island of palette 2 inside the left half
    for (let y = 8; y < 10; y++) for (let x = 4; x < 6; x++) labels[y * w + x] = 2
    const res = buildRegions(labels, w, h, 16, 100)
    expect(res.regionCount).toBe(2)
    for (let i = 0; i < res.regionCount; i++) {
      expect(res.pixelCounts[i]).toBeGreaterThanOrEqual(16)
    }
    // all pixels labeled with a valid region
    for (let i = 0; i < w * h; i++) {
      expect(res.regionMap[i]).toBeGreaterThanOrEqual(1)
      expect(res.regionMap[i]).toBeLessThanOrEqual(res.regionCount)
    }
  })

  it('respects maxShapes', () => {
    const w = 64
    const h = 16
    const labels = new Uint8Array(w * h)
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        labels[y * w + x] = Math.floor(x / 8) % 2 === 0 ? Math.floor(x / 8) : Math.floor(x / 8) + 8
      }
    }
    const res = buildRegions(labels, w, h, 1, 4)
    expect(res.regionCount).toBeLessThanOrEqual(4)
    expect(res.regionCount).toBeGreaterThanOrEqual(1)
  })
})

describe('placeLabels', () => {
  it('places every label inside its region with valid sizes', () => {
    const w = 60
    const h = 60
    const labels = new Uint8Array(w * h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) labels[y * w + x] = (x < 30 ? 0 : 1) + (y < 30 ? 0 : 2)
    const res = buildRegions(labels, w, h, 4, 100)
    const placed = placeLabels(res, res.targets)
    expect(placed.length).toBe(res.regionCount)
    for (const l of placed) {
      expect(res.regionMap[l.y * w + l.x]).toBe(l.regionId)
      if (l.size !== 0) {
        expect(l.size).toBeGreaterThanOrEqual(14)
        expect(l.size).toBeLessThanOrEqual(48)
      }
    }
  })
})

describe('checkQuality', () => {
  it('flags an all-black image as dark', () => {
    const w = 32
    const h = 32
    const px = new Uint8ClampedArray(w * h * 4)
    for (let i = 3; i < px.length; i += 4) px[i] = 255
    expect(checkQuality(px, w, h)).toBe('dark')
  })

  it('flags a flat gray image as blurry', () => {
    const w = 32
    const h = 32
    const px = new Uint8ClampedArray(w * h * 4)
    for (let i = 0; i < px.length; i += 4) {
      px[i] = 128
      px[i + 1] = 128
      px[i + 2] = 128
      px[i + 3] = 255
    }
    expect(checkQuality(px, w, h)).toBe('blurry')
  })

  it('passes a sharp, bright image', () => {
    const img = quadrantImage(64, 64)
    expect(checkQuality(img, 64, 64)).toBe('ok')
  })
})
