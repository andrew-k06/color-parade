import { getDB } from './db'
import { DEFAULT_SETTINGS, type Settings } from '../types'

export async function loadSettings(): Promise<Settings> {
  const db = await getDB()
  const stored = (await db.get('settings', 'app')) as Partial<Settings> | undefined
  return { ...DEFAULT_SETTINGS, ...(stored ?? {}) }
}

export async function saveSettings(s: Settings): Promise<void> {
  const db = await getDB()
  await db.put('settings', s, 'app')
}
