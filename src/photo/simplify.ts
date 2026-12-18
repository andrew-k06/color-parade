// Pre-quantization simplification (PRD 8.12 step 3): downscale 2x, median
// filter twice, bilinear upscale. Flattens texture/noise so shapes come out clean.

function median9(buf: Uint8Array): number {
  // insertion sort of 9 values, take middle
  for (let i = 1; i < 9; i++) {
    const v = buf[i]
    let j = i - 1
    while (j >= 0 && buf[j] > v) {
      buf[j + 1] = buf[j]
      j--
    }
    buf[j + 1] = v
  }
  return buf[4]
}

export function simplify(pixels: Uint8ClampedArray, width: number, height: number): Uint8ClampedArray {
  const hw = Math.max(2, width >> 1)
  const hh = Math.max(2, height >> 1)

  // box downsample 2x
  let half = new Uint8ClampedArray(hw * hh * 4)
  for (let y = 0; y < hh; y++) {
    const sy = Math.min(y * 2, height - 2)
    for (let x = 0; x < hw; x++) {
      const sx = Math.min(x * 2, width - 2)
      const o = (y * hw + x) * 4
      for (let c = 0; c < 3; c++) {
        const a = (sy * width + sx) * 4 + c
        const b = (sy * width + sx + 1) * 4 + c
        const d = ((sy + 1) * width + sx) * 4 + c
        const e = ((sy + 1) * width + sx + 1) * 4 + c
        half[o + c] = (pixels[a] + pixels[b] + pixels[d] + pixels[e] + 2) >> 2
      }
      half[o + 3] = 255
    }
  }

  // two passes of 3x3 median per channel
  const win = new Uint8Array(9)
  for (let pass = 0; pass < 2; pass++) {
    const out = new Uint8ClampedArray(half.length)
    out.set(half)
    for (let y = 1; y < hh - 1; y++) {
      for (let x = 1; x < hw - 1; x++) {
        const o = (y * hw + x) * 4
        for (let c = 0; c < 3; c++) {
          let m = 0
          for (let dy = -1; dy <= 1; dy++) {
            const r = ((y + dy) * hw + x - 1) * 4 + c
            win[m++] = half[r]
            win[m++] = half[r + 4]
            win[m++] = half[r + 8]
          }
          out[o + c] = median9(win)
        }
        out[o + 3] = 255
      }
    }
    half = out
  }

  // bilinear upscale back to full size
  const out = new Uint8ClampedArray(width * height * 4)
  const xr = (hw - 1) / Math.max(1, width - 1)
  const yr = (hh - 1) / Math.max(1, height - 1)
  for (let y = 0; y < height; y++) {
    const fy = y * yr
    const y0 = Math.floor(fy)
    const y1 = Math.min(hh - 1, y0 + 1)
    const wy = fy - y0
    for (let x = 0; x < width; x++) {
      const fx = x * xr
      const x0 = Math.floor(fx)
      const x1 = Math.min(hw - 1, x0 + 1)
      const wx = fx - x0
      const o = (y * width + x) * 4
      const p00 = (y0 * hw + x0) * 4
      const p01 = (y0 * hw + x1) * 4
      const p10 = (y1 * hw + x0) * 4
      const p11 = (y1 * hw + x1) * 4
      for (let c = 0; c < 3; c++) {
        const top = half[p00 + c] * (1 - wx) + half[p01 + c] * wx
        const bot = half[p10 + c] * (1 - wx) + half[p11 + c] * wx
        out[o + c] = top * (1 - wy) + bot * wy
      }
      out[o + 3] = 255
    }
  }
  return out
}
