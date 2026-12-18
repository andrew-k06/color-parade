import { getDB } from './db'
import type { ArtworkRecord, PhotoPageRecord } from '../types'

export async function saveArtwork(rec: ArtworkRecord): Promise<void> {
  const db = await getDB()
  await db.put('artworks', rec)
}

export async function getArtwork(id: string): Promise<ArtworkRecord | undefined> {
  const db = await getDB()
  return db.get('artworks', id)
}

export async function latestArtworkForPage(pageId: string): Promise<ArtworkRecord | undefined> {
  const db = await getDB()
  const all = await db.getAllFromIndex('artworks', 'byPage', pageId)
  all.sort((a, b) => b.updatedAt - a.updatedAt)
  return all[0]
}

export async function listArtworks(): Promise<ArtworkRecord[]> {
  const db = await getDB()
  const all = await db.getAll('artworks')
  all.sort((a, b) => b.updatedAt - a.updatedAt)
  return all
}

export async function deleteArtwork(id: string): Promise<void> {
  const db = await getDB()
  const rec = await db.get('artworks', id)
  await db.delete('artworks', id)
  // FR-PHOTO-08: deleting a Photo Magic page deletes its photo copy too,
  // if no other artwork still references it
  if (rec?.pageId.startsWith('photo:')) {
    const photoId = rec.pageId.slice('photo:'.length)
    const siblings = await db.getAllFromIndex('artworks', 'byPage', rec.pageId)
    if (siblings.length === 0) await db.delete('photoPages', photoId)
  }
}

export async function savePhotoPage(rec: PhotoPageRecord): Promise<void> {
  const db = await getDB()
  await db.put('photoPages', rec)
}

export async function getPhotoPage(id: string): Promise<PhotoPageRecord | undefined> {
  const db = await getDB()
  return db.get('photoPages', id)
}

export async function toggleFavorite(pageId: string): Promise<boolean> {
  const db = await getDB()
  const existing = await db.get('favorites', pageId)
  if (existing) {
    await db.delete('favorites', pageId)
    return false
  }
  await db.put('favorites', { pageId, addedAt: Date.now() })
  return true
}

export async function listFavorites(): Promise<string[]> {
  const db = await getDB()
  const all = await db.getAll('favorites')
  all.sort((a, b) => b.addedAt - a.addedAt)
  return all.map((f) => f.pageId)
}

export async function resetAllData(): Promise<void> {
  const db = await getDB()
  await Promise.all([
    db.clear('artworks'),
    db.clear('settings'),
    db.clear('regionCache'),
    db.clear('photoPages'),
    db.clear('favorites'),
  ])
}
