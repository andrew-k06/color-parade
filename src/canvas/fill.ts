// Region fill engine (PRD 8.4). Operates on the paint layer ImageData using a
// precomputed RegionData. Shared by outline pages and Photo Magic pages.

import type { DirtyRect, RegionData } from '../types'

/** Region id at (x, y); if on a boundary, search outward up to `radius` px. 0 if none. */
export function regionIdAt(regions: RegionData, x: number, y: number, radius = 8): number {
  const { width, height, regionMap } = regions
  x = Math.round(x)
  y = Math.round(y)
  if (x < 0 || y < 0 || x >= width || y >= height) return 0
  const direct = regionMap[y * width + x]
  if (direct) return direct
  for (let r = 1; r <= radius; r++) {
    for (let dy = -r; dy <= r; dy++) {
      const yy = y + dy
      if (yy < 0 || yy >= height) continue
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue
        const xx = x + dx
        if (xx < 0 || xx >= width) continue
        const id = regionMap[yy * width + xx]
        if (id) return id
      }
    }
  }
  return 0
}

export function regionBBox(regions: RegionData, regionId: number): DirtyRect {
  const b = (regionId - 1) * 4
  const minX = regions.bboxes[b]
  const minY = regions.bboxes[b + 1]
  return { x: minX, y: minY, w: regions.bboxes[b + 2] - minX + 1, h: regions.bboxes[b + 3] - minY + 1 }
}

/**
 * Fill a region with an RGBA color, bleeding under boundary pixels within 2 px
 * of the region so no white halo shows next to the line art (which draws on top).
 * Returns the dirty rect that was modified.
 */
export function fillRegion(
  paint: ImageData,
  regions: RegionData,
  regionId: number,
  rgba: [number, number, number, number],
): DirtyRect {
  const { width, height, regionMap } = regions
  const b = (regionId - 1) * 4
  const minX = Math.max(0, regions.bboxes[b] - 2)
  const minY = Math.max(0, regions.bboxes[b + 1] - 2)
  const maxX = Math.min(width - 1, regions.bboxes[b + 2] + 2)
  const maxY = Math.min(height - 1, regions.bboxes[b + 3] + 2)
  const [r, g, bl, a] = rgba
  const data = paint.data

  for (let y = minY; y <= maxY; y++) {
    const row = y * width
    for (let x = minX; x <= maxX; x++) {
      const i = row + x
      let paintIt = regionMap[i] === regionId
      if (!paintIt && regionMap[i] === 0) {
        // boundary pixel: bleed if any neighbor within 2px belongs to the region
        bleed: for (let dy = -2; dy <= 2 && !paintIt; dy++) {
          const yy = y + dy
          if (yy < 0 || yy >= height) continue
          const rr = yy * width
          for (let dx = -2; dx <= 2; dx++) {
            const xx = x + dx
            if (xx < 0 || xx >= width) continue
            if (regionMap[rr + xx] === regionId) {
              paintIt = true
              break bleed
            }
          }
        }
      }
      if (paintIt) {
        const o = i * 4
        data[o] = r
        data[o + 1] = g
        data[o + 2] = bl
        data[o + 3] = a
      }
    }
  }
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 }
}

/** Fraction of a region's pixels whose paint matches the target color (tolerance per channel). */
export function regionMatchFraction(
  paint: ImageData,
  regions: RegionData,
  regionId: number,
  rgb: [number, number, number],
  tolerance = 24,
): number {
  const { width, regionMap } = regions
  const b = (regionId - 1) * 4
  const minX = regions.bboxes[b]
  const minY = regions.bboxes[b + 1]
  const maxX = regions.bboxes[b + 2]
  const maxY = regions.bboxes[b + 3]
  const data = paint.data
  let total = 0
  let match = 0
  for (let y = minY; y <= maxY; y++) {
    const row = y * width
    for (let x = minX; x <= maxX; x++) {
      const i = row + x
      if (regionMap[i] !== regionId) continue
      total++
      const o = i * 4
      if (
        data[o + 3] > 200 &&
        Math.abs(data[o] - rgb[0]) <= tolerance &&
        Math.abs(data[o + 1] - rgb[1]) <= tolerance &&
        Math.abs(data[o + 2] - rgb[2]) <= tolerance
      )
        match++
    }
  }
  return total === 0 ? 0 : match / total
}
