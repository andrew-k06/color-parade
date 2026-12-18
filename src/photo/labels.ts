// Number placement (PRD 8.12 step 11): per region, a two-pass chamfer distance
// transform inside its bbox finds the most interior pixel for the number.

import type { NumberLabel } from '../types'

interface RegionsLike {
  width: number
  height: number
  regionMap: Uint32Array
  regionCount: number
  bboxes: Int32Array
}

const ORTH = 3 // chamfer 3-4 metric: /3 approximates pixels
const DIAG = 4

export function placeLabels(regions: RegionsLike, targets: Uint16Array): NumberLabel[] {
  const { width, regionMap, regionCount, bboxes } = regions
  const labels: NumberLabel[] = []
  let scratch = new Int32Array(0)

  for (let id = 1; id <= regionCount; id++) {
    const b = (id - 1) * 4
    const x0 = bboxes[b]
    const y0 = bboxes[b + 1]
    const x1 = bboxes[b + 2]
    const y1 = bboxes[b + 3]
    if (x1 < x0 || y1 < y0) continue
    const bw = x1 - x0 + 1
    const bh = y1 - y0 + 1
    const size = bw * bh
    if (scratch.length < size) scratch = new Int32Array(size)
    const INF = 1 << 29

    // init: inside region = INF, outside = 0 (bbox edge counts as outside too)
    for (let y = 0; y < bh; y++) {
      const gRow = (y0 + y) * width + x0
      const sRow = y * bw
      for (let x = 0; x < bw; x++) {
        scratch[sRow + x] = regionMap[gRow + x] === id ? INF : 0
      }
    }

    // forward pass
    for (let y = 0; y < bh; y++) {
      const row = y * bw
      for (let x = 0; x < bw; x++) {
        const i = row + x
        let v = scratch[i]
        if (v === 0) continue
        // treat bbox border as near-outside so distances stay honest
        if (x === 0 || y === 0 || x === bw - 1 || y === bh - 1) v = Math.min(v, ORTH)
        if (x > 0) v = Math.min(v, scratch[i - 1] + ORTH)
        if (y > 0) {
          v = Math.min(v, scratch[i - bw] + ORTH)
          if (x > 0) v = Math.min(v, scratch[i - bw - 1] + DIAG)
          if (x < bw - 1) v = Math.min(v, scratch[i - bw + 1] + DIAG)
        }
        scratch[i] = v
      }
    }
    // backward pass + track max
    let bestD = -1
    let bestX = x0
    let bestY = y0
    for (let y = bh - 1; y >= 0; y--) {
      const row = y * bw
      for (let x = bw - 1; x >= 0; x--) {
        const i = row + x
        let v = scratch[i]
        if (v === 0) continue
        if (x < bw - 1) v = Math.min(v, scratch[i + 1] + ORTH)
        if (y < bh - 1) {
          v = Math.min(v, scratch[i + bw] + ORTH)
          if (x < bw - 1) v = Math.min(v, scratch[i + bw + 1] + DIAG)
          if (x > 0) v = Math.min(v, scratch[i + bw - 1] + DIAG)
        }
        scratch[i] = v
        if (v > bestD) {
          bestD = v
          bestX = x0 + x
          bestY = y0 + y
        }
      }
    }

    const distPx = bestD / ORTH
    const size2 = distPx < 7 ? 0 : Math.max(14, Math.min(48, distPx * 1.2))
    labels.push({ x: bestX, y: bestY, size: Math.round(size2), regionId: id, paletteIndex: targets[id - 1] })
  }
  return labels
}
