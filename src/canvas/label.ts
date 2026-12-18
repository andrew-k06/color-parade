// Two-pass connected-component labeling (4-connectivity) over a boundary mask.
// Pure and worker/test friendly. Used by the page region worker; the photo
// pipeline uses the same algorithm over quantized color labels.

import type { RegionData } from '../types'

/**
 * Label all non-boundary pixels into 4-connected regions.
 * @param boundary 1 = boundary/line pixel, 0 = fillable
 */
export function labelRegions(boundary: Uint8Array, width: number, height: number): RegionData {
  const n = width * height
  const map = new Uint32Array(n)
  // union-find over provisional labels
  const parent: number[] = [0]
  const find = (x: number): number => {
    let r = x
    while (parent[r] !== r) r = parent[r]
    while (parent[x] !== r) {
      const next = parent[x]
      parent[x] = r
      x = next
    }
    return r
  }
  const union = (a: number, b: number) => {
    const ra = find(a)
    const rb = find(b)
    if (ra !== rb) parent[Math.max(ra, rb)] = Math.min(ra, rb)
  }

  let next = 1
  for (let y = 0; y < height; y++) {
    const row = y * width
    for (let x = 0; x < width; x++) {
      const i = row + x
      if (boundary[i]) continue
      const left = x > 0 && !boundary[i - 1] ? map[i - 1] : 0
      const up = y > 0 && !boundary[i - width] ? map[i - width] : 0
      if (left && up) {
        map[i] = left
        if (left !== up) union(left, up)
      } else if (left || up) {
        map[i] = left || up
      } else {
        map[i] = next
        parent.push(next)
        next++
      }
    }
  }

  // compress labels to 1..regionCount
  const remap = new Uint32Array(next)
  let count = 0
  for (let p = 1; p < next; p++) {
    const r = find(p)
    if (r === p) remap[p] = ++count
  }
  for (let p = 1; p < next; p++) {
    if (remap[p] === 0) remap[p] = remap[find(p)]
  }

  const bboxes = new Int32Array(count * 4)
  const pixelCounts = new Uint32Array(count)
  for (let i = 0; i < count; i++) {
    bboxes[i * 4] = width
    bboxes[i * 4 + 1] = height
    bboxes[i * 4 + 2] = -1
    bboxes[i * 4 + 3] = -1
  }
  for (let y = 0; y < height; y++) {
    const row = y * width
    for (let x = 0; x < width; x++) {
      const i = row + x
      if (!map[i]) continue
      const id = remap[map[i]]
      map[i] = id
      const b = (id - 1) * 4
      if (x < bboxes[b]) bboxes[b] = x
      if (y < bboxes[b + 1]) bboxes[b + 1] = y
      if (x > bboxes[b + 2]) bboxes[b + 2] = x
      if (y > bboxes[b + 3]) bboxes[b + 3] = y
      pixelCounts[id - 1]++
    }
  }

  return { width, height, regionMap: map, regionCount: count, bboxes, pixelCounts }
}

/**
 * Build a boundary mask from rasterized line art (8.4): boundary where
 * alpha > 128 and luminance < 0.5, then dilate by 1px to seal hairline gaps.
 */
export function boundaryFromLineArt(rgba: Uint8ClampedArray, width: number, height: number): Uint8Array {
  const n = width * height
  const raw = new Uint8Array(n)
  for (let i = 0; i < n; i++) {
    const a = rgba[i * 4 + 3]
    if (a > 128) {
      const lum = 0.2126 * rgba[i * 4] + 0.7152 * rgba[i * 4 + 1] + 0.0722 * rgba[i * 4 + 2]
      if (lum < 128) raw[i] = 1
    }
  }
  // dilate by 1
  const out = new Uint8Array(n)
  for (let y = 0; y < height; y++) {
    const row = y * width
    for (let x = 0; x < width; x++) {
      const i = row + x
      if (
        raw[i] ||
        (x > 0 && raw[i - 1]) ||
        (x < width - 1 && raw[i + 1]) ||
        (y > 0 && raw[i - width]) ||
        (y < height - 1 && raw[i + width])
      )
        out[i] = 1
    }
  }
  return out
}
