// Outline rendering (PRD 8.12 step 10): pixels whose 4-neighbor belongs to a
// different region become dark-gray line pixels, ~2px thick (both sides marked).

const R = 0x3a
const G = 0x3a
const B = 0x3a

export function buildOutline(regionMap: Uint32Array, width: number, height: number): Uint8ClampedArray {
  const n = width * height
  const out = new Uint8ClampedArray(n * 4)
  const mark = (i: number) => {
    const o = i * 4
    out[o] = R
    out[o + 1] = G
    out[o + 2] = B
    out[o + 3] = 255
  }
  for (let y = 0; y < height; y++) {
    const row = y * width
    for (let x = 0; x < width; x++) {
      const i = row + x
      const v = regionMap[i]
      if (x + 1 < width && regionMap[i + 1] !== v) {
        mark(i)
        mark(i + 1)
      }
      if (y + 1 < height && regionMap[i + width] !== v) {
        mark(i)
        mark(i + width)
      }
    }
  }
  return out
}
