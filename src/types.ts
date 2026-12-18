// Shared contracts for Color Parade. All modules conform to these types.

// ---------- Region data (produced by canvas/regions.worker.ts and photo pipeline) ----------

/** Pixel-level region labeling of a page at its working resolution. */
export interface RegionData {
  width: number
  height: number
  /** Region id per pixel. 0 = boundary/line pixel. Ids run 1..regionCount. */
  regionMap: Uint32Array
  regionCount: number
  /** Packed bboxes per region id: index (id-1)*4 -> [minX, minY, maxX, maxY] inclusive. */
  bboxes: Int32Array
  /** Pixel count per region, index id-1. */
  pixelCounts: Uint32Array
}

export interface DirtyRect {
  x: number
  y: number
  w: number
  h: number
}

// ---------- Theme / content ----------

export type ThemeKind = 'holiday' | 'collection'

export interface PageDef {
  id: string
  file: string
  difficulty: 1 | 2 | 3
  orientation: 'landscape' | 'portrait'
  regionCount: number
  alt: string
  addedOn?: string
}

export interface StickerDef {
  id: string
  file: string
  alt: string
}

export interface ThemeSchedule {
  type: 'fixed' | 'byYear'
  /** fixed: "MM-DD" */
  start?: string
  end?: string
  /** byYear: { "2026": { start: "2026-12-04", end: "2026-12-12" } } */
  windows?: Record<string, { start: string; end: string }>
}

export interface ThemeManifest {
  schemaVersion: number
  id: string
  kind: ThemeKind
  name: string
  contentVersion: string
  priority: number
  schedule?: ThemeSchedule
  skin: {
    accent: string
    accentText: string
    paper: string
    splashColor: string
    icon: string // emoji or relative asset path; placeholder content uses emoji
    tileBg: string // CSS background (gradient ok)
  }
  palette: string[]
  pages: PageDef[]
  stickers: StickerDef[]
}

export interface ThemeIndex {
  themes: string[] // theme ids, folder names under content/themes/
}

// ---------- Working resolutions ----------

export const PAGE_W = 2048
export const PAGE_H = 1536
export const PHOTO_W = 1200
export const PHOTO_H = 900

export function workingSize(orientation: 'landscape' | 'portrait', photo = false) {
  const long = photo ? PHOTO_W : PAGE_W
  const short = photo ? PHOTO_H : PAGE_H
  return orientation === 'landscape' ? { w: long, h: short } : { w: short, h: long }
}

// ---------- Photo Magic ----------

export type PhotoLevel = 'easy' | 'medium' | 'tricky'

export interface LevelConfig {
  colors: number
  /** minimum region size as a fraction of total pixels */
  minShapeFrac: number
  maxShapes: number
}

export const LEVELS: Record<PhotoLevel, LevelConfig> = {
  easy: { colors: 6, minShapeFrac: 0.015, maxShapes: 40 },
  medium: { colors: 10, minShapeFrac: 0.005, maxShapes: 120 },
  tricky: { colors: 16, minShapeFrac: 0.002, maxShapes: 300 },
}

export interface NumberLabel {
  x: number
  y: number
  /** font size in working px; 0 means draw a dot instead */
  size: number
  regionId: number
  paletteIndex: number
}

/** Result of the photo -> paint-by-numbers pipeline. */
export interface PbnResult {
  width: number
  height: number
  regionMap: Uint32Array
  regionCount: number
  bboxes: Int32Array
  pixelCounts: Uint32Array
  /** RGBA outline layer, same dims (dark gray lines, transparent elsewhere) */
  outline: Uint8ClampedArray
  /** hex colors, e.g. "#AABBCC" */
  palette: string[]
  /** palette index per region id, index id-1 */
  targets: Uint16Array
  labels: NumberLabel[]
  shapeCount: number
}

/** Message sent to photo pipeline worker */
export interface PipelineRequest {
  pixels: Uint8ClampedArray // RGBA at working size
  width: number
  height: number
  level: PhotoLevel
  /** skip dark/blur rejection (user tapped "use it anyway") */
  force?: boolean
}

export type PipelineResponse =
  | { ok: true; result: PbnResult }
  | { ok: false; reason: 'dark' | 'blurry' }

export type PbnMatchMode = 'gentle' | 'strict' | 'free'

// ---------- Persistence ----------

export interface ArtworkRecord {
  id: string
  pageId: string // "themeId/pageId" or "photo:<photoPageId>"
  themeId: string // theme id or "photo"
  contentVersion: string
  createdAt: number
  updatedAt: number
  paint: Blob // PNG at working res
  stickers: StickerInstance[]
  thumb: Blob // small JPEG/PNG
  done: boolean
  orientation: 'landscape' | 'portrait'
  pbnMode?: PbnMatchMode
  matchedCount?: number
}

export interface StickerInstance {
  id: string // unique instance id
  stickerId: string
  file: string // resolved url
  x: number // working px center
  y: number
  scale: number
  rotation: number
}

export interface PhotoPageRecord {
  id: string
  createdAt: number
  level: PhotoLevel
  orientation: 'landscape' | 'portrait'
  width: number
  height: number
  regionMap: Blob // raw Uint32Array bytes
  regionCount: number
  bboxes: Blob // raw Int32Array bytes
  pixelCounts: Blob
  outline: Blob // PNG
  palette: string[]
  targets: Blob // raw Uint16Array bytes
  labels: NumberLabel[]
  photo?: Blob // downscaled JPEG for peek/reveal, optional
}

export interface Settings {
  sounds: boolean
  leftHanded: boolean
  pencilOnly: boolean
  showOutOfSeason: boolean
  stayInLines: boolean
  pbnMatchMode: PbnMatchMode
  photoMagicEnabled: boolean
  keepPhoto: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  sounds: true,
  leftHanded: false,
  pencilOnly: false,
  showOutOfSeason: true,
  stayInLines: true,
  pbnMatchMode: 'gentle',
  photoMagicEnabled: true,
  keepPhoto: true,
}

// ---------- Tools ----------

export type ToolId = 'fill' | 'marker' | 'crayon' | 'sparkle' | 'eraser'
export type BrushSize = 'small' | 'medium' | 'large'

export const BRUSH_PX: Record<BrushSize, number> = { small: 14, medium: 34, large: 64 }

// ---------- Helpers ----------

export function contentUrl(path: string): string {
  return import.meta.env.BASE_URL + 'content/' + path
}

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}

export function uuid(): string {
  return crypto.randomUUID()
}
