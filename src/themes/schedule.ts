import type { ThemeManifest } from '../types'

/** Local date as { y, m, d } with m/d 1-based. */
export interface LocalDate {
  y: number
  m: number
  d: number
}

export function today(): LocalDate {
  const n = new Date()
  return { y: n.getFullYear(), m: n.getMonth() + 1, d: n.getDate() }
}

function mdValue(md: string): number {
  // "10-01" -> 1001
  const [m, d] = md.split('-').map(Number)
  return m * 100 + d
}

function dateValue(date: LocalDate): number {
  return date.m * 100 + date.d
}

function fullDateValue(iso: string): number {
  // "2026-12-04" -> 20261204
  return Number(iso.replace(/-/g, ''))
}

function fullValue(date: LocalDate): number {
  return date.y * 10000 + date.m * 100 + date.d
}

/** True if `date` falls inside the theme's window for that year. Handles Dec->Jan wrap for fixed windows. */
export function inWindow(theme: ThemeManifest, date: LocalDate): boolean {
  const s = theme.schedule
  if (!s) return false
  if (s.type === 'fixed') {
    const start = mdValue(s.start!)
    const end = mdValue(s.end!)
    const v = dateValue(date)
    if (start <= end) return v >= start && v <= end
    // wraps year end (e.g. Dec 30 - Jan 3)
    return v >= start || v <= end
  }
  // byYear: check the window listed for this year and the previous year (a window may cross Jan 1)
  const v = fullValue(date)
  for (const yr of [String(date.y), String(date.y - 1)]) {
    const w = s.windows?.[yr]
    if (w && v >= fullDateValue(w.start) && v <= fullDateValue(w.end)) return true
  }
  return false
}

function isoWeekNumber(date: LocalDate): number {
  const d = new Date(Date.UTC(date.y, date.m - 1, date.d))
  const dayNum = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
}

/**
 * FR-HOME-01: pick the featured theme for a date.
 * In-window holidays win by priority (tie: earliest end). Otherwise rotate collections weekly.
 */
export function featuredTheme(themes: ThemeManifest[], date: LocalDate): ThemeManifest | null {
  const holidays = themes.filter((t) => t.kind === 'holiday' && inWindow(t, date))
  if (holidays.length > 0) {
    holidays.sort((a, b) => {
      if (b.priority !== a.priority) return b.priority - a.priority
      return windowEndValue(a, date) - windowEndValue(b, date)
    })
    return holidays[0]
  }
  const collections = themes.filter((t) => t.kind === 'collection')
  if (collections.length === 0) return null
  return collections[isoWeekNumber(date) % collections.length]
}

function windowEndValue(theme: ThemeManifest, date: LocalDate): number {
  const s = theme.schedule!
  if (s.type === 'fixed') {
    let end = mdValue(s.end!)
    // a wrapped window ending after new year sorts later
    if (mdValue(s.start!) > end) end += 1300
    return end
  }
  for (const yr of [String(date.y), String(date.y - 1)]) {
    const w = s.windows?.[yr]
    if (w) {
      const v = fullValue(date)
      if (v >= fullDateValue(w.start) && v <= fullDateValue(w.end)) return fullDateValue(w.end) % 10000
    }
  }
  return 9999
}
