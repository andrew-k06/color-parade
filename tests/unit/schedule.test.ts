import { describe, expect, it } from 'vitest'
import { featuredTheme, inWindow, type LocalDate } from '../../src/themes/schedule'
import type { ThemeManifest, ThemeSchedule } from '../../src/types'

function makeTheme(id: string, kind: 'holiday' | 'collection', schedule?: ThemeSchedule, priority = 50): ThemeManifest {
  return {
    schemaVersion: 1,
    id,
    kind,
    name: id,
    contentVersion: '1',
    priority,
    schedule,
    skin: { accent: '#FF7A1A', accentText: '#FFFFFF', paper: '#FFFFFF', splashColor: '#FFFFFF', icon: '🎨', tileBg: '#fff' },
    palette: ['#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#FF00FF', '#00FFFF', '#000000', '#FFFFFF'],
    pages: [{ id: 'p1', file: 'pages/p1.svg', difficulty: 1, orientation: 'landscape', regionCount: 10, alt: 'page' }],
    stickers: [],
  }
}

const d = (y: number, m: number, day: number): LocalDate => ({ y, m, d: day })

describe('inWindow (fixed)', () => {
  const halloween = makeTheme('halloween', 'holiday', { type: 'fixed', start: '10-01', end: '10-31' })

  it('is inclusive at both ends', () => {
    expect(inWindow(halloween, d(2026, 10, 1))).toBe(true)
    expect(inWindow(halloween, d(2026, 10, 31))).toBe(true)
  })

  it('is false outside the window', () => {
    expect(inWindow(halloween, d(2026, 9, 30))).toBe(false)
    expect(inWindow(halloween, d(2026, 11, 1))).toBe(false)
  })
})

describe('inWindow (Dec->Jan wrap)', () => {
  const newYear = makeTheme('new-year', 'holiday', { type: 'fixed', start: '12-30', end: '01-03' })

  it('matches before and after the year boundary', () => {
    expect(inWindow(newYear, d(2026, 12, 30))).toBe(true)
    expect(inWindow(newYear, d(2026, 12, 31))).toBe(true)
    expect(inWindow(newYear, d(2027, 1, 1))).toBe(true)
    expect(inWindow(newYear, d(2027, 1, 3))).toBe(true)
  })

  it('is false just outside the wrap window', () => {
    expect(inWindow(newYear, d(2027, 1, 4))).toBe(false)
    expect(inWindow(newYear, d(2026, 12, 29))).toBe(false)
  })
})

describe('inWindow (byYear)', () => {
  const hanukkah = makeTheme('hanukkah', 'holiday', {
    type: 'byYear',
    windows: {
      '2026': { start: '2026-12-04', end: '2026-12-12' },
      '2027': { start: '2027-12-24', end: '2028-01-01' },
    },
  })

  it('matches inside a listed window, inclusive', () => {
    expect(inWindow(hanukkah, d(2026, 12, 4))).toBe(true)
    expect(inWindow(hanukkah, d(2026, 12, 12))).toBe(true)
    expect(inWindow(hanukkah, d(2026, 12, 13))).toBe(false)
  })

  it('matches a window that crosses Jan 1 via the previous year entry', () => {
    expect(inWindow(hanukkah, d(2027, 12, 25))).toBe(true)
    expect(inWindow(hanukkah, d(2028, 1, 1))).toBe(true)
    expect(inWindow(hanukkah, d(2028, 1, 2))).toBe(false)
  })

  it('is false for a year with no window', () => {
    expect(inWindow(hanukkah, d(2029, 12, 10))).toBe(false)
  })
})

describe('featuredTheme', () => {
  const winter = makeTheme('winter', 'holiday', { type: 'fixed', start: '12-01', end: '12-31' }, 50)
  const hanukkah = makeTheme('hanukkah', 'holiday', { type: 'fixed', start: '12-04', end: '12-12' }, 60)
  const dinos = makeTheme('dinosaurs', 'collection')
  const space = makeTheme('space', 'collection')

  it('picks the in-window holiday with the highest priority', () => {
    const f = featuredTheme([winter, hanukkah, dinos], d(2026, 12, 10))
    expect(f?.id).toBe('hanukkah')
  })

  it('falls back to the lower-priority holiday when the other window ends', () => {
    const f = featuredTheme([winter, hanukkah, dinos], d(2026, 12, 18))
    expect(f?.id).toBe('winter')
  })

  it('breaks priority ties by earliest end date', () => {
    const a = makeTheme('a', 'holiday', { type: 'fixed', start: '12-01', end: '12-31' }, 50)
    const b = makeTheme('b', 'holiday', { type: 'fixed', start: '12-01', end: '12-20' }, 50)
    const f = featuredTheme([a, b], d(2026, 12, 10))
    expect(f?.id).toBe('b')
  })

  it('rotates collections weekly when no holiday window matches', () => {
    const f1 = featuredTheme([winter, dinos, space], d(2026, 6, 1))
    const f2 = featuredTheme([winter, dinos, space], d(2026, 6, 8))
    expect(f1?.kind).toBe('collection')
    expect(f2?.kind).toBe('collection')
    expect(f1?.id).not.toBe(f2?.id)
  })

  it('returns null with no candidates at all', () => {
    expect(featuredTheme([winter], d(2026, 6, 1))).toBeNull()
  })
})
