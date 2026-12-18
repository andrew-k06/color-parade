import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { ArtworkRecord, PhotoPageRecord } from '../types'

interface ColorParadeDB extends DBSchema {
  artworks: { key: string; value: ArtworkRecord; indexes: { byUpdated: number; byPage: string } }
  settings: { key: string; value: unknown }
  regionCache: {
    key: string // pageId@contentVersion
    value: { regionMap: Blob; bboxes: Blob; pixelCounts: Blob; regionCount: number; width: number; height: number }
  }
  photoPages: { key: string; value: PhotoPageRecord }
  favorites: { key: string; value: { pageId: string; addedAt: number } }
}

let dbPromise: Promise<IDBPDatabase<ColorParadeDB>> | null = null

export function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<ColorParadeDB>('color-parade', 1, {
      upgrade(db) {
        const art = db.createObjectStore('artworks', { keyPath: 'id' })
        art.createIndex('byUpdated', 'updatedAt')
        art.createIndex('byPage', 'pageId')
        db.createObjectStore('settings')
        db.createObjectStore('regionCache')
        db.createObjectStore('photoPages', { keyPath: 'id' })
        db.createObjectStore('favorites', { keyPath: 'pageId' })
      },
    })
  }
  return dbPromise
}

export async function requestPersistence() {
  try {
    if (navigator.storage?.persist) await navigator.storage.persist()
  } catch {
    // best effort
  }
}

export async function storageEstimate(): Promise<{ usage: number; quota: number } | null> {
  try {
    const e = await navigator.storage.estimate()
    return { usage: e.usage ?? 0, quota: e.quota ?? 0 }
  } catch {
    return null
  }
}
