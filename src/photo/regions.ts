// Region building for Photo Magic (PRD 8.12 steps 7-9): connected components
// over the quantized label map, small-region merging with union-find, majority
// smoothing, and compact relabeling.

export interface RegionResult {
  width: number
  height: number
  regionMap: Uint32Array
  regionCount: number
  bboxes: Int32Array
  pixelCounts: Uint32Array
  /** palette index per region id, index id-1 */
  targets: Uint16Array
}

interface CCResult {
  regionMap: Uint32Array
  regionCount: number
  /** palette label per region id, index id-1 */
  regionLabel: Uint16Array
}

/** 4-connected components over equal palette labels. Region ids 1..count. */
export function connectedComponents(labels: Uint8Array | Uint16Array, width: number, height: number): CCResult {
  const n = width * height
  const map = new Uint32Array(n)
  const parent: number[] = [0]
  const find = (x: number): number => {
    let r = x
    while (parent[r] !== r) r = parent[r]
    while (parent[x] !== r) {
      const nx = parent[x]
      parent[x] = r
      x = nx
    }
    return r
  }
  let next = 1
  for (let y = 0; y < height; y++) {
    const row = y * width
    for (let x = 0; x < width; x++) {
      const i = row + x
      const lab = labels[i]
      const left = x > 0 && labels[i - 1] === lab ? map[i - 1] : 0
      const up = y > 0 && labels[i - width] === lab ? map[i - width] : 0
      if (left && up) {
        map[i] = left
        if (left !== up) {
          const rl = find(left)
          const ru = find(up)
          if (rl !== ru) parent[Math.max(rl, ru)] = Math.min(rl, ru)
        }
      } else if (left || up) {
        map[i] = left || up
      } else {
        map[i] = next
        parent.push(next)
        next++
      }
    }
  }
  const remap = new Uint32Array(next)
  let count = 0
  for (let p = 1; p < next; p++) if (find(p) === p) remap[p] = ++count
  for (let p = 1; p < next; p++) if (remap[p] === 0) remap[p] = remap[find(p)]
  const regionLabel = new Uint16Array(count)
  for (let i = 0; i < n; i++) {
    const id = remap[map[i]]
    map[i] = id
    regionLabel[id - 1] = labels[i]
  }
  return { regionMap: map, regionCount: count, regionLabel }
}

/**
 * Merge regions smaller than minPixels into the neighbor sharing the longest
 * border; then enforce maxShapes by merging the smallest regions. Works on the
 * region map in place via union-find, pass-based until stable.
 */
export function mergeSmallRegions(
  regionMap: Uint32Array,
  width: number,
  height: number,
  regionCount: number,
  regionLabel: Uint16Array,
  minPixels: number,
  maxShapes: number,
): { regionMap: Uint32Array; regionCount: number; regionLabel: Uint16Array } {
  const n = width * height
  const parent = new Uint32Array(regionCount + 1)
  for (let i = 0; i <= regionCount; i++) parent[i] = i
  const find = (x: number): number => {
    let r = x
    while (parent[r] !== r) r = parent[r]
    while (parent[x] !== r) {
      const nx = parent[x]
      parent[x] = r
      x = nx
    }
    return r
  }

  for (let pass = 0; pass < 60; pass++) {
    // sizes and adjacency (border lengths) between current roots
    const size = new Float64Array(regionCount + 1)
    for (let i = 0; i < n; i++) size[find(regionMap[i])]++
    const borders = new Map<number, number>() // key = a * 2^21 + b (a < b roots)
    for (let y = 0; y < height; y++) {
      const row = y * width
      for (let x = 0; x < width; x++) {
        const i = row + x
        const a = find(regionMap[i])
        if (x + 1 < width) {
          const b = find(regionMap[i + 1])
          if (a !== b) {
            const key = a < b ? a * 2097152 + b : b * 2097152 + a
            borders.set(key, (borders.get(key) ?? 0) + 1)
          }
        }
        if (y + 1 < height) {
          const b = find(regionMap[i + width])
          if (a !== b) {
            const key = a < b ? a * 2097152 + b : b * 2097152 + a
            borders.set(key, (borders.get(key) ?? 0) + 1)
          }
        }
      }
    }
    // neighbor lists per root
    const best = new Map<number, { nb: number; len: number }>()
    for (const [key, len] of borders) {
      const a = Math.floor(key / 2097152)
      const b = key % 2097152
      const ba = best.get(a)
      if (!ba || len > ba.len) best.set(a, { nb: b, len })
      const bb = best.get(b)
      if (!bb || len > bb.len) best.set(b, { nb: a, len })
    }

    const roots: number[] = []
    for (let id = 1; id <= regionCount; id++) if (find(id) === id && size[id] > 0) roots.push(id)

    let toMerge = roots.filter((r) => size[r] < minPixels)
    if (toMerge.length === 0 && roots.length > maxShapes) {
      const sorted = roots.slice().sort((a, b) => size[a] - size[b])
      toMerge = sorted.slice(0, roots.length - maxShapes)
    }
    if (toMerge.length === 0) break

    toMerge.sort((a, b) => size[a] - size[b])
    let mergedAny = false
    for (const r of toMerge) {
      if (find(r) !== r) continue // already absorbed this pass
      const b = best.get(r)
      if (!b) continue // isolated single region
      const target = find(b.nb)
      if (target === r) continue
      parent[r] = target
      // merged region takes the neighbor's palette label
      regionLabel[r - 1] = regionLabel[target - 1]
      mergedAny = true
    }
    if (!mergedAny) break
  }

  for (let i = 0; i < n; i++) regionMap[i] = find(regionMap[i])
  return { regionMap, regionCount, regionLabel }
}

/** 3x3 majority filter on the region map (edges kept), run `passes` times. */
export function majoritySmooth(regionMap: Uint32Array, width: number, height: number, passes = 2): Uint32Array {
  let src = regionMap.slice()
  let dst = new Uint32Array(regionMap.length)
  const ids = new Uint32Array(9)
  const cnt = new Uint8Array(9)
  for (let p = 0; p < passes; p++) {
    dst.set(src)
    for (let y = 1; y < height - 1; y++) {
      const row = y * width
      for (let x = 1; x < width - 1; x++) {
        const i = row + x
        let m = 0
        for (let dy = -1; dy <= 1; dy++) {
          const rr = i + dy * width
          for (let dx = -1; dx <= 1; dx++) {
            const v = src[rr + dx]
            let found = false
            for (let t = 0; t < m; t++) {
              if (ids[t] === v) {
                cnt[t]++
                found = true
                break
              }
            }
            if (!found) {
              ids[m] = v
              cnt[m] = 1
              m++
            }
          }
        }
        let bi = 0
        for (let t = 1; t < m; t++) if (cnt[t] > cnt[bi]) bi = t
        if (cnt[bi] >= 5) dst[i] = ids[bi]
      }
    }
    const tmp = src
    src = dst
    dst = tmp
  }
  regionMap.set(src)
  return regionMap
}

/** Compact ids to 1..N and compute bboxes/pixelCounts/targets. */
export function compact(
  regionMap: Uint32Array,
  width: number,
  height: number,
  regionLabel: Uint16Array,
): RegionResult {
  const n = width * height
  let max = 0
  for (let i = 0; i < n; i++) if (regionMap[i] > max) max = regionMap[i]
  const remap = new Uint32Array(max + 1)
  let count = 0
  for (let i = 0; i < n; i++) {
    const old = regionMap[i]
    if (remap[old] === 0) remap[old] = ++count
    regionMap[i] = remap[old]
  }
  const bboxes = new Int32Array(count * 4)
  const pixelCounts = new Uint32Array(count)
  const targets = new Uint16Array(count)
  for (let i = 0; i < count; i++) {
    bboxes[i * 4] = width
    bboxes[i * 4 + 1] = height
    bboxes[i * 4 + 2] = -1
    bboxes[i * 4 + 3] = -1
  }
  for (let old = 1; old <= max; old++) {
    if (remap[old]) targets[remap[old] - 1] = regionLabel[old - 1]
  }
  for (let y = 0; y < height; y++) {
    const row = y * width
    for (let x = 0; x < width; x++) {
      const id = regionMap[row + x]
      const b = (id - 1) * 4
      if (x < bboxes[b]) bboxes[b] = x
      if (y < bboxes[b + 1]) bboxes[b + 1] = y
      if (x > bboxes[b + 2]) bboxes[b + 2] = x
      if (y > bboxes[b + 3]) bboxes[b + 3] = y
      pixelCounts[id - 1]++
    }
  }
  return { width, height, regionMap, regionCount: count, bboxes, pixelCounts, targets }
}

/** Full pipeline: components -> merge -> smooth -> re-merge -> compact. */
export function buildRegions(
  labels: Uint8Array | Uint16Array,
  width: number,
  height: number,
  minPixels: number,
  maxShapes: number,
): RegionResult {
  const cc = connectedComponents(labels, width, height)
  let m = mergeSmallRegions(cc.regionMap, width, height, cc.regionCount, cc.regionLabel, minPixels, maxShapes)
  majoritySmooth(m.regionMap, width, height, 2)
  m = mergeSmallRegions(m.regionMap, width, height, m.regionCount, m.regionLabel, minPixels, maxShapes)
  return compact(m.regionMap, width, height, m.regionLabel)
}
