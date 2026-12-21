import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { themeSchema, themeIndexSchema } from '../../src/themes/schema'

const THEMES_DIR = join(process.cwd(), 'public', 'content', 'themes')

describe('content', () => {
  const index = themeIndexSchema.parse(JSON.parse(readFileSync(join(THEMES_DIR, 'index.json'), 'utf8')))

  it('index lists every theme folder on disk', () => {
    const folders = readdirSync(THEMES_DIR, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort()
    expect([...index.themes].sort()).toEqual(folders)
    expect(index.themes.length).toBeGreaterThanOrEqual(3)
  })

  for (const id of JSON.parse(readFileSync(join(THEMES_DIR, 'index.json'), 'utf8')).themes as string[]) {
    it(`theme ${id} is valid and complete`, () => {
      const json = JSON.parse(readFileSync(join(THEMES_DIR, id, 'theme.json'), 'utf8'))
      const parsed = themeSchema.parse(json)
      expect(parsed.id).toBe(id)
      expect(parsed.pages.length).toBeGreaterThanOrEqual(6)
      const ids = new Set(parsed.pages.map((p) => p.id))
      expect(ids.size).toBe(parsed.pages.length)
      expect(parsed.stickers.length).toBeGreaterThanOrEqual(4)
      if (parsed.kind === 'holiday') expect(parsed.schedule).toBeDefined()
      else expect(parsed.schedule).toBeUndefined()
      for (const p of parsed.pages) expect(existsSync(join(THEMES_DIR, id, p.file))).toBe(true)
      for (const s of parsed.stickers) expect(existsSync(join(THEMES_DIR, id, s.file))).toBe(true)
    })
  }

  it('at least one theme is featured-capable in December', () => {
    const themes = index.themes.map((id) =>
      themeSchema.parse(JSON.parse(readFileSync(join(THEMES_DIR, id, 'theme.json'), 'utf8'))),
    )
    const holidays = themes.filter((t) => t.kind === 'holiday')
    const collections = themes.filter((t) => t.kind === 'collection')
    expect(holidays.length + collections.length).toBe(themes.length)
    expect(collections.length).toBeGreaterThanOrEqual(1)
  })
})
