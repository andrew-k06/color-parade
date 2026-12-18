import { describe, expect, it } from 'vitest'
import { boundaryFromLineArt, labelRegions } from '../../src/canvas/label'
import { fillRegion, regionIdAt, regionMatchFraction } from '../../src/canvas/fill'
import { History, type HistoryEntry } from '../../src/canvas/history'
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
