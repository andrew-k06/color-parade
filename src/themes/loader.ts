import { parseTheme, themeIndexSchema } from './schema'
import { contentUrl, type ThemeManifest } from '../types'

let cache: ThemeManifest[] | null = null

export async function loadAllThemes(): Promise<ThemeManifest[]> {
  if (cache) return cache
  const idx = themeIndexSchema.parse(await (await fetch(contentUrl('themes/index.json'))).json())
  const themes = await Promise.all(
    idx.themes.map(async (id) => {
      const json = await (await fetch(contentUrl(`themes/${id}/theme.json`))).json()
      return parseTheme(json)
    }),
  )
  cache = themes
  return themes
}

export function themeAssetUrl(themeId: string, rel: string): string {
  return contentUrl(`themes/${themeId}/${rel}`)
}
