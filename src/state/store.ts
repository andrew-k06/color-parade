import { create } from 'zustand'
import type { Settings, ThemeManifest } from '../types'
import { DEFAULT_SETTINGS } from '../types'
import { saveSettings } from '../storage/settings'

export type Screen =
  | { name: 'home' }
  | { name: 'picker'; themeId: string }
  | { name: 'canvas'; themeId: string; pageId: string; artworkId?: string }
  | { name: 'gallery' }
  | { name: 'parent' }
  | { name: 'photo' } // Photo Magic capture/crop/level flow
  | { name: 'pbn'; photoPageId: string; artworkId?: string; free?: boolean }

interface AppState {
  screen: Screen
  themes: ThemeManifest[]
  settings: Settings
  settingsLoaded: boolean
  navigate: (s: Screen) => void
  setThemes: (t: ThemeManifest[]) => void
  setSettings: (s: Settings, persist?: boolean) => void
  updateSetting: <K extends keyof Settings>(key: K, value: Settings[K]) => void
}

export const useApp = create<AppState>((set, get) => ({
  screen: { name: 'home' },
  themes: [],
  settings: DEFAULT_SETTINGS,
  settingsLoaded: false,
  navigate: (screen) => set({ screen }),
  setThemes: (themes) => set({ themes }),
  setSettings: (settings, persist = false) => {
    set({ settings, settingsLoaded: true })
    if (persist) void saveSettings(settings)
  },
  updateSetting: (key, value) => {
    const settings = { ...get().settings, [key]: value }
    set({ settings })
    void saveSettings(settings)
  },
}))

export function themeById(id: string): ThemeManifest | undefined {
  return useApp.getState().themes.find((t) => t.id === id)
}
