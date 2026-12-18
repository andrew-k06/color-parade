// Photo quality gate (FR-PHOTO-10): too dark or too blurry -> friendly retake.

export type QualityVerdict = 'ok' | 'dark' | 'blurry'

const DARK_MEAN = 0.15 // normalized luminance
const BLUR_VARIANCE = 25 // variance of 4-neighbor Laplacian on 0-255 luminance

export function checkQuality(pixels: Uint8ClampedArray, width: number, height: number): QualityVerdict {
  const n = width * height
  const lum = new Float32Array(n)
  let sum = 0
  for (let i = 0; i < n; i++) {
    const o = i * 4
    const l = 0.2126 * pixels[o] + 0.7152 * pixels[o + 1] + 0.0722 * pixels[o + 2]
    lum[i] = l
    sum += l
  }
  const mean = sum / n
  if (mean / 255 < DARK_MEAN) return 'dark'

  let lapSum = 0
  let lapSq = 0
  let count = 0
  for (let y = 1; y < height - 1; y++) {
    const row = y * width
    for (let x = 1; x < width - 1; x++) {
      const i = row + x
      const v = 4 * lum[i] - lum[i - 1] - lum[i + 1] - lum[i - width] - lum[i + width]
      lapSum += v
      lapSq += v * v
      count++
    }
  }
  if (count === 0) return 'ok'
  const meanL = lapSum / count
  const variance = lapSq / count - meanL * meanL
  if (variance < BLUR_VARIANCE) return 'blurry'
  return 'ok'
}
