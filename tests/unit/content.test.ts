import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { themeSchema, themeIndexSchema } from '../../src/themes/schema'

const THEMES_DIR = join(process.cwd(), 'public', 'content', 'themes')

describe('generated content', () => {
  const index = themeIndexSchema.parse(JSON.parse(readFileSync(join(THEMES_DIR, 'index.json'), 'utf8')))

  it('index lists every theme folder on disk', () => {
    const folders = readdirSync(THEMES_DIR, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort()
    expect([...index.themes].sort()).toEqual(folders)
    expect(index.themes.length).toBeGreaterThanOrEqual(11)
  })

  for (const id of JSON.parse(readFileSync(join(THEMES_DIR, 'index.json'), 'utf8')).themes as string[]) {
    it(`theme.json for ${id} passes the zod schema`, () => {
      const json = JSON.parse(readFileSync(join(THEMES_DIR, id, 'theme.json'), 'utf8'))
      const parsed = themeSchema.parse(json)
      expect(parsed.id).toBe(id)
      expect(parsed.pages.length).toBeGreaterThanOrEqual(100)
      for (const d of [1, 2, 3] as const) {
        expect(parsed.pages.filter((p) => p.difficulty === d).length).toBeGreaterThanOrEqual(30)
      }
      const ids = new Set(parsed.pages.map((p) => p.id))
      expect(ids.size).toBe(parsed.pages.length)
      expect(parsed.stickers.length).toBe(6)
      if (parsed.kind === 'holiday') expect(parsed.schedule).toBeDefined()
      else expect(parsed.schedule).toBeUndefined()
    })
  }
})
