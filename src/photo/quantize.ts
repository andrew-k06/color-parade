// Deterministic k-means color quantization in Lab space (PRD 8.12 step 5-6).

import { labDist2, labToRgb, rgbToLab } from './lab'

/** Deterministic PRNG. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** 32-bit FNV-1a hash over strided pixel bytes — seeds the PRNG so "Try again" is stable. */
export function hashPixels(pixels: Uint8ClampedArray): number {
  let h = 0x811c9dc5
  const stride = Math.max(4, (pixels.length >> 10) & ~3)
  for (let i = 0; i < pixels.length; i += stride) {
    h ^= pixels[i]
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

const MIN_DE = 12 // minimum Lab distance between palette colors
const MIN_DE2 = MIN_DE * MIN_DE
const MAX_SAMPLES = 20000
const MAX_ITERS = 12

export interface QuantizeResult {
  /** palette index per pixel */
  labels: Uint8Array
  /** sRGB palette */
  palette: [number, number, number][]
}

export function quantize(pixels: Uint8ClampedArray, width: number, height: number, k: number): QuantizeResult {
  const n = width * height
  const rand = mulberry32(hashPixels(pixels))

  // deterministic sample of up to MAX_SAMPLES pixels, converted to Lab
  const sampleCount = Math.min(n, MAX_SAMPLES)
  const step = n / sampleCount
  const samples = new Float32Array(sampleCount * 3)
  for (let s = 0; s < sampleCount; s++) {
    const i = Math.min(n - 1, Math.floor(s * step)) * 4
    rgbToLab(pixels[i], pixels[i + 1], pixels[i + 2], samples, s * 3)
  }

  // k-means++ seeding
  const centers = new Float32Array(k * 3)
  const d2 = new Float32Array(sampleCount).fill(Infinity)
  let first = Math.floor(rand() * sampleCount) * 3
  centers.set(samples.subarray(first, first + 3), 0)
  for (let c = 1; c < k; c++) {
    let sum = 0
    const pc = (c - 1) * 3
    for (let s = 0; s < sampleCount; s++) {
      const o = s * 3
      const d = labDist2(samples[o], samples[o + 1], samples[o + 2], centers[pc], centers[pc + 1], centers[pc + 2])
      if (d < d2[s]) d2[s] = d
      sum += d2[s]
    }
    let target = rand() * sum
    let pick = sampleCount - 1
    for (let s = 0; s < sampleCount; s++) {
      target -= d2[s]
      if (target <= 0) {
        pick = s
        break
      }
    }
    centers.set(samples.subarray(pick * 3, pick * 3 + 3), c * 3)
  }

  // Lloyd iterations on the samples
  const assign = new Uint8Array(sampleCount)
  const sums = new Float64Array(k * 3)
  const counts = new Uint32Array(k)
  for (let iter = 0; iter < MAX_ITERS; iter++) {
    sums.fill(0)
    counts.fill(0)
    let moved = false
    for (let s = 0; s < sampleCount; s++) {
      const o = s * 3
      let best = 0
      let bestD = Infinity
      for (let c = 0; c < k; c++) {
        const co = c * 3
        const d = labDist2(samples[o], samples[o + 1], samples[o + 2], centers[co], centers[co + 1], centers[co + 2])
        if (d < bestD) {
          bestD = d
          best = c
        }
      }
      if (assign[s] !== best) {
        assign[s] = best
        moved = true
      }
      const bo = best * 3
      sums[bo] += samples[o]
      sums[bo + 1] += samples[o + 1]
      sums[bo + 2] += samples[o + 2]
      counts[best]++
    }
    for (let c = 0; c < k; c++) {
      const co = c * 3
      if (counts[c] > 0) {
        centers[co] = sums[co] / counts[c]
        centers[co + 1] = sums[co + 1] / counts[c]
        centers[co + 2] = sums[co + 2] / counts[c]
      } else {
        // reseed an empty cluster at the farthest sample from its center
        let far = 0
        let farD = -1
        for (let s = 0; s < sampleCount; s++) {
          const o = s * 3
          const ao = assign[s] * 3
          const d = labDist2(samples[o], samples[o + 1], samples[o + 2], centers[ao], centers[ao + 1], centers[ao + 2])
          if (d > farD) {
            farD = d
            far = s
          }
        }
        centers.set(samples.subarray(far * 3, far * 3 + 3), co)
        moved = true
      }
    }
    if (!moved) break
  }

  // kid-friendly nudge: push chroma outward slightly, cap total chroma
  const live: number[][] = []
  const weight: number[] = []
  for (let c = 0; c < k; c++) {
    const co = c * 3
    let a = centers[co + 1] * 1.12
    let b = centers[co + 2] * 1.12
    const chroma = Math.hypot(a, b)
    if (chroma > 110) {
      a *= 110 / chroma
      b *= 110 / chroma
    }
    live.push([centers[co], a, b])
    weight.push(counts[c] || 1)
  }

  // merge centers closer than MIN_DE until all pairs are separated
  let merged = true
  while (merged && live.length > 1) {
    merged = false
    outer: for (let i = 0; i < live.length; i++) {
      for (let j = i + 1; j < live.length; j++) {
        const A = live[i]
        const B = live[j]
        if (labDist2(A[0], A[1], A[2], B[0], B[1], B[2]) < MIN_DE2) {
          const wa = weight[i]
          const wb = weight[j]
          const w = wa + wb
          live[i] = [(A[0] * wa + B[0] * wb) / w, (A[1] * wa + B[1] * wb) / w, (A[2] * wa + B[2] * wb) / w]
          weight[i] = w
          live.splice(j, 1)
          weight.splice(j, 1)
          merged = true
          break outer
        }
      }
    }
  }

  const kk = live.length
  const flat = new Float32Array(kk * 3)
  for (let c = 0; c < kk; c++) {
    flat[c * 3] = live[c][0]
    flat[c * 3 + 1] = live[c][1]
    flat[c * 3 + 2] = live[c][2]
  }

  // assign every pixel to its nearest final center
  const labels = new Uint8Array(n)
  const px = new Float32Array(3)
  for (let i = 0; i < n; i++) {
    const o = i * 4
    rgbToLab(pixels[o], pixels[o + 1], pixels[o + 2], px, 0)
    let best = 0
    let bestD = Infinity
    for (let c = 0; c < kk; c++) {
      const co = c * 3
      const d = labDist2(px[0], px[1], px[2], flat[co], flat[co + 1], flat[co + 2])
      if (d < bestD) {
        bestD = d
        best = c
      }
    }
    labels[i] = best
  }

  const palette: [number, number, number][] = []
  for (let c = 0; c < kk; c++) {
    palette.push(labToRgb(flat[c * 3], flat[c * 3 + 1], flat[c * 3 + 2]))
  }
  return { labels, palette }
}
