// sRGB <-> CIE Lab (D65). Pure math, worker/test friendly.

// 256-entry LUT for sRGB -> linear
const LIN = new Float32Array(256)
for (let i = 0; i < 256; i++) {
  const c = i / 255
  LIN[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
}

const XN = 0.95047
const YN = 1.0
const ZN = 1.08883

function fwd(t: number): number {
  return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116
}

/** sRGB 0-255 -> Lab, written into out[o..o+2]. */
export function rgbToLab(r: number, g: number, b: number, out: Float32Array, o = 0): void {
  const rl = LIN[r]
  const gl = LIN[g]
  const bl = LIN[b]
  const x = (0.4124564 * rl + 0.3575761 * gl + 0.1804375 * bl) / XN
  const y = (0.2126729 * rl + 0.7151522 * gl + 0.072175 * bl) / YN
  const z = (0.0193339 * rl + 0.119192 * gl + 0.9503041 * bl) / ZN
  const fx = fwd(x)
  const fy = fwd(y)
  const fz = fwd(z)
  out[o] = 116 * fy - 16
  out[o + 1] = 500 * (fx - fy)
  out[o + 2] = 200 * (fy - fz)
}

function inv(t: number): number {
  const t3 = t * t * t
  return t3 > 0.008856 ? t3 : (t - 16 / 116) / 7.787
}

function linToSrgb(c: number): number {
  const v = c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055
  return Math.max(0, Math.min(255, Math.round(v * 255)))
}

/** Lab -> sRGB 0-255 tuple. */
export function labToRgb(L: number, a: number, b: number): [number, number, number] {
  const fy = (L + 16) / 116
  const fx = fy + a / 500
  const fz = fy - b / 200
  const x = inv(fx) * XN
  const y = inv(fy) * YN
  const z = inv(fz) * ZN
  const rl = 3.2404542 * x - 1.5371385 * y - 0.4985314 * z
  const gl = -0.969266 * x + 1.8760108 * y + 0.041556 * z
  const bl = 0.0556434 * x - 0.2040259 * y + 1.0572252 * z
  return [linToSrgb(rl), linToSrgb(gl), linToSrgb(bl)]
}

/** Squared Euclidean distance in Lab. */
export function labDist2(l1: number, a1: number, b1: number, l2: number, a2: number, b2: number): number {
  const dl = l1 - l2
  const da = a1 - a2
  const db = b1 - b2
  return dl * dl + da * da + db * db
}
