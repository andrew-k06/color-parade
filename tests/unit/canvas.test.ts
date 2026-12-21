import { describe, expect, it } from 'vitest'
import { boundaryFromLineArt, labelRegions } from '../../src/canvas/label'
import { fillRegion, regionIdAt, regionMatchFraction } from '../../src/canvas/fill'
import { History, type HistoryEntry } from '../../src/canvas/history'
import { pinchUpdate, type PinchState } from '../../src/canvas/engine'
import type { RegionData } from '../../src/types'

// Minimal ImageData stand-in for node (fill.ts/history.ts only use data/width/height)
class FakeImageData {
  data: Uint8ClampedArray
  width: number
  height: number
  constructor(w: number, h: number) {
    this.width = w
    this.height = h
    this.data = new Uint8ClampedArray(w * h * 4)
  }
}
const asImageData = (f: FakeImageData) => f as unknown as ImageData

function maskFromStrings(rows: string[]): { boundary: Uint8Array; w: number; h: number } {
  const h = rows.length
  const w = rows[0].length
  const boundary = new Uint8Array(w * h)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (rows[y][x] === '#') boundary[y * w + x] = 1
    }
  }
  return { boundary, w, h }
}

describe('labelRegions', () => {
  it('labels a single open area as one region', () => {
    const { boundary, w, h } = maskFromStrings(['....', '....', '....'])
    const r = labelRegions(boundary, w, h)
    expect(r.regionCount).toBe(1)
    expect(r.pixelCounts[0]).toBe(12)
  })

  it('splits two areas separated by a line', () => {
    const { boundary, w, h } = maskFromStrings(['....', '####', '....'])
    const r = labelRegions(boundary, w, h)
    expect(r.regionCount).toBe(2)
    expect(r.regionMap[0]).not.toBe(r.regionMap[2 * w])
  })

  it('labels a 3x3 grid of boxes as 9 regions with correct bboxes', () => {
    // 13x13: boundary lines at x,y in {0,4,8,12}
    const rows: string[] = []
    for (let y = 0; y < 13; y++) {
      let row = ''
      for (let x = 0; x < 13; x++) {
        row += y % 4 === 0 || x % 4 === 0 ? '#' : '.'
      }
      rows.push(row)
    }
    const { boundary, w, h } = maskFromStrings(rows)
    const r = labelRegions(boundary, w, h)
    expect(r.regionCount).toBe(9)
    for (let i = 0; i < 9; i++) {
      expect(r.pixelCounts[i]).toBe(9) // each cell is 3x3
      const bw = r.bboxes[i * 4 + 2] - r.bboxes[i * 4] + 1
      const bh = r.bboxes[i * 4 + 3] - r.bboxes[i * 4 + 1] + 1
      expect(bw).toBe(3)
      expect(bh).toBe(3)
    }
  })

  it('merges U-shaped connected areas (union-find across rows)', () => {
    const { boundary, w, h } = maskFromStrings(['..#..', '..#..', '.....'])
    const r = labelRegions(boundary, w, h)
    expect(r.regionCount).toBe(1)
  })
})

describe('boundaryFromLineArt', () => {
  function rgbaFromStrings(rows: string[]): { rgba: Uint8ClampedArray; w: number; h: number } {
    const h = rows.length
    const w = rows[0].length
    const rgba = new Uint8ClampedArray(w * h * 4)
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const o = (y * w + x) * 4
        if (rows[y][x] === '#') {
          rgba[o + 3] = 255 // opaque black
        }
      }
    }
    return { rgba, w, h }
  }

  it('seals a 1px gap in a line via dilation', () => {
    const rows = [
      '.........',
      '.........',
      '.........',
      '.........',
      '####.####', // 1px gap at x=4
      '.........',
      '.........',
      '.........',
      '.........',
    ]
    const { rgba, w, h } = rgbaFromStrings(rows)
    const boundary = boundaryFromLineArt(rgba, w, h)
    const r = labelRegions(boundary, w, h)
    expect(r.regionCount).toBe(2) // top and bottom stay separate
  })

  it('ignores transparent and light pixels', () => {
    const { rgba, w, h } = rgbaFromStrings(['...', '...', '...'])
    // one light-gray opaque pixel: not a boundary
    rgba[4 * 4] = 240
    rgba[4 * 4 + 1] = 240
    rgba[4 * 4 + 2] = 240
    rgba[4 * 4 + 3] = 255
    const boundary = boundaryFromLineArt(rgba, w, h)
    expect(Array.from(boundary).every((v) => v === 0)).toBe(true)
  })
})

function boxRegions(): RegionData {
  // 12x8: box border from (2,1)-(9,6); inside + outside regions
  const rows = [
    '............',
    '..########..',
    '..#......#..',
    '..#......#..',
    '..#......#..',
    '..#......#..',
    '..########..',
    '............',
  ]
  const { boundary, w, h } = maskFromStrings(rows)
  return labelRegions(boundary, w, h)
}

describe('regionIdAt', () => {
  it('returns the region id directly on a fillable pixel', () => {
    const r = boxRegions()
    const inside = r.regionMap[3 * 12 + 4]
    expect(inside).toBeGreaterThan(0)
    expect(regionIdAt(r, 4, 3)).toBe(inside)
  })

  it('snaps to the nearest region when tapping a line', () => {
    const r = boxRegions()
    expect(regionIdAt(r, 4, 1)).toBeGreaterThan(0) // on the top border
  })

  it('returns 0 out of bounds', () => {
    const r = boxRegions()
    expect(regionIdAt(r, -5, 2)).toBe(0)
    expect(regionIdAt(r, 100, 2)).toBe(0)
  })
})

describe('fillRegion', () => {
  it('fills every region pixel and bleeds under the boundary', () => {
    const r = boxRegions()
    const paint = new FakeImageData(12, 8)
    const inside = r.regionMap[3 * 12 + 4]
    const rect = fillRegion(asImageData(paint), r, inside, [255, 0, 0, 255])
    // all interior pixels are red
    for (let y = 2; y <= 5; y++) {
      for (let x = 3; x <= 8; x++) {
        const o = (y * 12 + x) * 4
        expect(paint.data[o]).toBe(255)
        expect(paint.data[o + 3]).toBe(255)
      }
    }
    // boundary pixel adjacent to the region got the bleed (no white halo)
    const borderO = (1 * 12 + 4) * 4 // top border above interior
    expect(paint.data[borderO]).toBe(255)
    // a far-away outside pixel is untouched
    const farO = 0
    expect(paint.data[farO + 3]).toBe(0)
    expect(rect.w).toBeGreaterThan(0)
  })

  it('reports full match fraction after fill', () => {
    const r = boxRegions()
    const paint = new FakeImageData(12, 8)
    const inside = r.regionMap[3 * 12 + 4]
    fillRegion(asImageData(paint), r, inside, [10, 200, 30, 255])
    expect(regionMatchFraction(asImageData(paint), r, inside, [10, 200, 30])).toBe(1)
    expect(regionMatchFraction(asImageData(paint), r, inside, [250, 0, 0])).toBe(0)
  })
})

describe('History', () => {
  const entry = (n: number): HistoryEntry => ({
    rect: { x: n, y: 0, w: 1, h: 1 },
    before: asImageData(new FakeImageData(1, 1)),
    after: asImageData(new FakeImageData(1, 1)),
  })
  const fakeCtx = () => {
    const calls: { x: number; y: number }[] = []
    return {
      calls,
      ctx: {
        putImageData: (_d: ImageData, x: number, y: number) => {
          calls.push({ x, y })
        },
      } as unknown as CanvasRenderingContext2D,
    }
  }

  it('caps undo depth at 25', () => {
    const h = new History()
    for (let i = 0; i < 30; i++) h.push(entry(i))
    expect(h.depth).toBe(25)
  })

  it('undo/redo round-trips and new pushes clear redo', () => {
    const h = new History()
    const { ctx, calls } = fakeCtx()
    h.push(entry(1))
    h.push(entry(2))
    expect(h.canUndo).toBe(true)
    const r1 = h.undo(ctx)
    expect(r1?.x).toBe(2)
    expect(h.canRedo).toBe(true)
    const r2 = h.redo(ctx)
    expect(r2?.x).toBe(2)
    h.undo(ctx)
    h.push(entry(3)) // clears redo
    expect(h.canRedo).toBe(false)
    expect(calls.length).toBe(3)
  })

  it('returns null undoing an empty stack', () => {
    const h = new History()
    const { ctx } = fakeCtx()
    expect(h.undo(ctx)).toBeNull()
  })
})

describe('pinchUpdate (FR-CANVAS-04)', () => {
  const BIG = 1e6 // effectively unclamped pan for invariant checks

  /** Screen position of the stage-local point that sat under m0, after the update. */
  function screenAfter(
    s0: PinchState,
    s1: PinchState,
    rectLeft: number,
    rectTop: number,
    m0x: number,
    m0y: number,
  ) {
    // stage-local (unscaled CSS) point under the old midpoint: u = (m0 - rect) / z0
    const ux = (m0x - rectLeft) / s0.zoom
    const uy = (m0y - rectTop) / s0.zoom
    // untransformed origin O = rect - pan0; new screen = O + pan1 + z1*u
    const ox = rectLeft - s0.panX
    const oy = rectTop - s0.panY
    return { x: ox + s1.panX + s1.zoom * ux, y: oy + s1.panY + s1.zoom * uy }
  }

  it('keeps the content point under the gesture midpoint while zooming in', () => {
    const s0: PinchState = { zoom: 1, panX: 0, panY: 0 }
    const rectLeft = 120
    const rectTop = 80
    const m0 = { x: 400, y: 300 }
    const m1 = { x: 410, y: 290 } // fingers also drift (pan component)
    const s1 = pinchUpdate(s0, rectLeft, rectTop, m0.x, m0.y, m1.x, m1.y, 200, 300, BIG, BIG)
    expect(s1.zoom).toBeCloseTo(1.5, 5)
    const p = screenAfter(s0, s1, rectLeft, rectTop, m0.x, m0.y)
    expect(p.x).toBeCloseTo(m1.x, 5)
    expect(p.y).toBeCloseTo(m1.y, 5)
  })

  it('tracks the midpoint across successive steps from a zoomed/panned state', () => {
    let s: PinchState = { zoom: 2, panX: -50, panY: 30 }
    const origin = { x: 100, y: 60 } // untransformed stage origin O stays fixed
    let m = { x: 500, y: 400 }
    let d = 180
    for (const step of [
      { m: { x: 520, y: 390 }, d: 210 },
      { m: { x: 505, y: 420 }, d: 240 },
      { m: { x: 530, y: 410 }, d: 220 },
    ]) {
      const rectLeft = origin.x + s.panX
      const rectTop = origin.y + s.panY
      const s1 = pinchUpdate(s, rectLeft, rectTop, m.x, m.y, step.m.x, step.m.y, d, step.d, BIG, BIG)
      const p = screenAfter(s, s1, rectLeft, rectTop, m.x, m.y)
      expect(p.x).toBeCloseTo(step.m.x, 4)
      expect(p.y).toBeCloseTo(step.m.y, 4)
      s = s1
      m = step.m
      d = step.d
    }
  })

  it('clamps zoom to 4x and pans within bounds', () => {
    const s1 = pinchUpdate({ zoom: 3.8, panX: 0, panY: 0 }, 0, 0, 100, 100, 100, 100, 100, 500, 50, 50)
    expect(s1.zoom).toBe(4)
    expect(Math.abs(s1.panX)).toBeLessThanOrEqual(50)
    expect(Math.abs(s1.panY)).toBeLessThanOrEqual(50)
  })

  it('snaps back to fit (zoom 1, pan 0) when pinched below 1x', () => {
    const s1 = pinchUpdate({ zoom: 1.2, panX: 40, panY: -20 }, 10, 10, 200, 200, 190, 210, 300, 100, BIG, BIG)
    expect(s1).toEqual({ zoom: 1, panX: 0, panY: 0 })
  })

  it('ignores a zero previous distance (no divide-by-zero jump)', () => {
    const s1 = pinchUpdate({ zoom: 2, panX: 5, panY: 5 }, 0, 0, 100, 100, 100, 100, 0, 200, BIG, BIG)
    expect(s1.zoom).toBe(2)
  })
})
