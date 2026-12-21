// Paint-by-numbers / free-coloring canvas for Photo Magic pages (PRD 6.12).
// Reuses the shared fill engine and history; brushes are self-contained here.

import { useCallback, useEffect, useRef, useState } from 'react'
import { useApp } from '../state/store'
import { getPhotoPage, getArtwork, saveArtwork } from '../storage/artworks'
import { fillRegion, regionIdAt, regionBBox, regionMatchFraction } from '../canvas/fill'
import { History } from '../canvas/history'
import { play } from '../audio/sfx'
import { hexToRgb, uuid, BRUSH_PX, type ArtworkRecord, type BrushSize, type DirtyRect, type NumberLabel, type PhotoPageRecord, type RegionData } from '../types'
import { EXTRA_COLORS } from '../ui/colors'
import { Icon, type IconName } from '../ui/icons'

/** Corner-bracket "fit to screen" glyph (not in the shared set). */
function FitIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M9 4H5a1 1 0 0 0-1 1v4M15 4h4a1 1 0 0 1 1 1v4M9 20H5a1 1 0 0 1-1-1v-4M15 20h4a1 1 0 0 0 1-1v-4" />
    </svg>
  )
}

type Tool = 'fill' | 'marker' | 'crayon' | 'sparkle' | 'eraser'

interface Props {
  photoPageId: string
  artworkId?: string
  free?: boolean
}

interface Loaded {
  rec: PhotoPageRecord
  regions: RegionData
  labels: NumberLabel[]
  outlineBmp: ImageBitmap
  photoBmp: ImageBitmap | null
}

export default function PbnScreen({ photoPageId, artworkId, free = false }: Props) {
  const navigate = useApp((s) => s.navigate)
  const settings = useApp((s) => s.settings)
  const mode = settings.pbnMatchMode
  const tracking = !free && mode !== 'free'

  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [tool, setTool] = useState<Tool>('fill')
  const [brushSize, setBrushSize] = useState<BrushSize>('medium')
  const [paletteIdx, setPaletteIdx] = useState(0)
  const [freeColor, setFreeColor] = useState('#FF7A1A')
  const [showMore, setShowMore] = useState(false)
  const [progress, setProgress] = useState({ matched: 0, total: 1 })
  const [pulseSwatch, setPulseSwatch] = useState(-1)
  const [complete, setComplete] = useState(false)
  const [histVer, setHistVer] = useState(0)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [dispSize, setDispSize] = useState({ w: 10, h: 10 })

  const containerRef = useRef<HTMLDivElement | null>(null)
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const paintRef = useRef<HTMLCanvasElement | null>(null)
  const overlayRef = useRef<HTMLCanvasElement | null>(null)
  const outlineRef = useRef<HTMLCanvasElement | null>(null)
  const numbersRef = useRef<HTMLCanvasElement | null>(null)

  const scratchRef = useRef<HTMLCanvasElement | null>(null)
  const backupRef = useRef<HTMLCanvasElement | null>(null)
  const tempRef = useRef<HTMLCanvasElement | null>(null)
  const maskCache = useRef(new Map<number, HTMLCanvasElement>())
  const matchedRef = useRef<Uint8Array>(new Uint8Array(0))
  const historyRef = useRef(new History())
  const artIdRef = useRef<string>(artworkId ?? uuid())
  const createdAtRef = useRef(Date.now())
  const doneRef = useRef(false)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const loadedRef = useRef<Loaded | null>(null)

  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const pinchDist = useRef(0)
  const stroke = useRef<{
    active: boolean
    last: { x: number; y: number } | null
    regionId: number
    bbox: { x0: number; y0: number; x1: number; y1: number }
    moved: boolean
    downAt: { x: number; y: number }
  } | null>(null)
  const zoomRef = useRef(1)
  zoomRef.current = zoom

  const currentHex = useCallback((): string => {
    if (free) return freeColor
    return loadedRef.current?.rec.palette[paletteIdx] ?? '#000000'
  }, [free, freeColor, paletteIdx])

  // ---------- load ----------
  useEffect(() => {
    let cancelled = false
    void (async () => {
      const rec = await getPhotoPage(photoPageId)
      if (!rec || cancelled) return
      const [rmBuf, bbBuf, pcBuf, tgBuf] = await Promise.all([
        rec.regionMap.arrayBuffer(),
        rec.bboxes.arrayBuffer(),
        rec.pixelCounts.arrayBuffer(),
        rec.targets.arrayBuffer(),
      ])
      const regions: RegionData = {
        width: rec.width,
        height: rec.height,
        regionMap: new Uint32Array(rmBuf),
        regionCount: rec.regionCount,
        bboxes: new Int32Array(bbBuf),
        pixelCounts: new Uint32Array(pcBuf),
      }
      // reattach targets for convenience on the loaded record
      const targets = new Uint16Array(tgBuf)
      rec.targets = new Blob([tgBuf])
      ;(regions as RegionData & { targets?: Uint16Array }).targets = targets
      const outlineBmp = await createImageBitmap(rec.outline)
      const photoBmp = rec.photo ? await createImageBitmap(rec.photo) : null
      matchedRef.current = new Uint8Array(rec.regionCount)
      const l: Loaded = { rec, regions, labels: rec.labels, outlineBmp, photoBmp }
      loadedRef.current = l
      if (cancelled) return
      setLoaded(l)
      setProgress({ matched: 0, total: rec.regionCount })
    })()
    return () => {
      cancelled = true
    }
  }, [photoPageId])

  const targetsOf = (l: Loaded): Uint16Array =>
    (l.regions as RegionData & { targets?: Uint16Array }).targets ?? new Uint16Array(l.regions.regionCount)

  // ---------- canvas init once loaded ----------
  useEffect(() => {
    if (!loaded) return
    const { rec } = loaded
    const w = rec.width
    const h = rec.height
    for (const ref of [paintRef, overlayRef, outlineRef, numbersRef]) {
      const cv = ref.current
      if (cv) {
        cv.width = w
        cv.height = h
      }
    }
    scratchRef.current = Object.assign(document.createElement('canvas'), { width: w, height: h })
    backupRef.current = Object.assign(document.createElement('canvas'), { width: w, height: h })
    tempRef.current = Object.assign(document.createElement('canvas'), { width: w, height: h })
    const octx = outlineRef.current!.getContext('2d')!
    octx.drawImage(loaded.outlineBmp, 0, 0)

    void (async () => {
      if (artworkId) {
        const art = await getArtwork(artworkId)
        if (art) {
          doneRef.current = art.done
          const bmp = await createImageBitmap(art.paint)
          paintRef.current!.getContext('2d')!.drawImage(bmp, 0, 0)
          bmp.close()
          recomputeAllMatched()
        }
      }
      redrawNumbers()
      updateProgress()
    })()

    // fit display size
    const fit = () => {
      const c = containerRef.current
      if (!c) return
      const scale = Math.min((c.clientWidth - 8) / w, (c.clientHeight - 8) / h)
      setDispSize({ w: Math.max(10, w * scale), h: Math.max(10, h * scale) })
    }
    fit()
    const ro = new ResizeObserver(fit)
    if (containerRef.current) ro.observe(containerRef.current)
    return () => ro.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded])

  // ---------- save ----------
  const flushSave = useCallback(async () => {
    const l = loadedRef.current
    const paint = paintRef.current
    if (!l || !paint) return
    const thumbScale = 400 / Math.max(paint.width, paint.height)
    const tc = document.createElement('canvas')
    tc.width = Math.round(paint.width * thumbScale)
    tc.height = Math.round(paint.height * thumbScale)
    const tctx = tc.getContext('2d')!
    tctx.fillStyle = '#ffffff'
    tctx.fillRect(0, 0, tc.width, tc.height)
    tctx.drawImage(paint, 0, 0, tc.width, tc.height)
    tctx.drawImage(outlineRef.current!, 0, 0, tc.width, tc.height)
    const [paintBlob, thumbBlob] = await Promise.all([
      new Promise<Blob>((res, rej) => paint.toBlob((b) => (b ? res(b) : rej(new Error('blob'))), 'image/png')),
      new Promise<Blob>((res, rej) => tc.toBlob((b) => (b ? res(b) : rej(new Error('blob'))), 'image/jpeg', 0.8)),
    ])
    let matchedCount = 0
    for (let i = 0; i < matchedRef.current.length; i++) matchedCount += matchedRef.current[i]
    const rec: ArtworkRecord = {
      id: artIdRef.current,
      pageId: `photo:${photoPageId}`,
      themeId: 'photo',
      contentVersion: '1',
      createdAt: createdAtRef.current,
      updatedAt: Date.now(),
      paint: paintBlob,
      stickers: [],
      thumb: thumbBlob,
      done: doneRef.current,
      orientation: l.rec.orientation,
      pbnMode: mode,
      matchedCount,
    }
    await saveArtwork(rec)
  }, [photoPageId, mode])

  const scheduleSave = useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => void flushSave(), 1500)
  }, [flushSave])

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') void flushSave()
    }
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', onHide)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', onHide)
      if (saveTimer.current) clearTimeout(saveTimer.current)
    }
  }, [flushSave])

  // ---------- helpers ----------
  function redrawNumbers(wiggleId = 0, wiggleDx = 0) {
    const l = loadedRef.current
    const cv = numbersRef.current
    if (!l || !cv) return
    const ctx = cv.getContext('2d')!
    ctx.clearRect(0, 0, cv.width, cv.height)
    if (free) return
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (const lb of l.labels) {
      if (matchedRef.current[lb.regionId - 1]) continue
      const x = lb.regionId === wiggleId ? lb.x + wiggleDx : lb.x
      if (lb.size > 0) {
        ctx.font = `bold ${lb.size}px -apple-system, sans-serif`
        ctx.lineWidth = Math.max(2, lb.size / 6)
        ctx.strokeStyle = '#ffffff'
        ctx.strokeText(String(lb.paletteIndex + 1), x, lb.y)
        ctx.fillStyle = lb.regionId === wiggleId ? '#E8453C' : '#333333'
        ctx.fillText(String(lb.paletteIndex + 1), x, lb.y)
      } else {
        ctx.fillStyle = '#888888'
        ctx.beginPath()
        ctx.arc(x, lb.y, 4, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }

  function wiggleNumber(regionId: number) {
    const start = performance.now()
    const anim = (t: number) => {
      const el = t - start
      if (el > 450) {
        redrawNumbers()
        return
      }
      redrawNumbers(regionId, Math.sin(el / 40) * 6)
      requestAnimationFrame(anim)
    }
    requestAnimationFrame(anim)
  }

  function updateProgress() {
    const l = loadedRef.current
    if (!l) return
    let m = 0
    for (let i = 0; i < matchedRef.current.length; i++) m += matchedRef.current[i]
    setProgress({ matched: m, total: l.regions.regionCount })
    if (tracking && m === l.regions.regionCount && !doneRef.current) {
      doneRef.current = true
      setComplete(true)
      play('reveal')
      // soft photo blend reveal (FR-PBN-06)
      const l2 = loadedRef.current
      const ov = overlayRef.current
      if (l2?.photoBmp && ov) {
        const ctx = ov.getContext('2d')!
        ctx.clearRect(0, 0, ov.width, ov.height)
        ctx.globalAlpha = 0.45
        ctx.drawImage(l2.photoBmp, 0, 0, ov.width, ov.height)
        ctx.globalAlpha = 1
      }
      void flushSave()
    }
  }

  function recomputeAllMatched() {
    const l = loadedRef.current
    const paint = paintRef.current
    if (!l || !paint || !tracking) return
    const img = paint.getContext('2d')!.getImageData(0, 0, paint.width, paint.height)
    const targets = targetsOf(l)
    for (let id = 1; id <= l.regions.regionCount; id++) {
      const rgb = hexToRgb(l.rec.palette[targets[id - 1]])
      matchedRef.current[id - 1] = regionMatchFraction(img, l.regions, id, rgb) >= 0.9 ? 1 : 0
    }
  }

  function updateMatchedInRect(rect: DirtyRect) {
    const l = loadedRef.current
    const paint = paintRef.current
    if (!l || !paint || !tracking) return
    const { regions } = l
    const ids = new Set<number>()
    const x1 = Math.min(regions.width - 1, rect.x + rect.w)
    const y1 = Math.min(regions.height - 1, rect.y + rect.h)
    for (let y = Math.max(0, rect.y); y <= y1; y += 2) {
      const row = y * regions.width
      for (let x = Math.max(0, rect.x); x <= x1; x += 2) {
        const id = regions.regionMap[row + x]
        if (id) ids.add(id)
      }
    }
    if (ids.size === 0) return
    const img = paint.getContext('2d')!.getImageData(0, 0, paint.width, paint.height)
    const targets = targetsOf(l)
    for (const id of ids) {
      const rgb = hexToRgb(l.rec.palette[targets[id - 1]])
      matchedRef.current[id - 1] = regionMatchFraction(img, regions, id, rgb) >= 0.9 ? 1 : 0
    }
    redrawNumbers()
    updateProgress()
  }

  function getMask(regionId: number): HTMLCanvasElement {
    const cached = maskCache.current.get(regionId)
    if (cached) return cached
    const l = loadedRef.current!
    const { regions } = l
    const cv = document.createElement('canvas')
    cv.width = regions.width
    cv.height = regions.height
    const ctx = cv.getContext('2d')!
    const bb = regionBBox(regions, regionId)
    const img = ctx.createImageData(bb.w, bb.h)
    for (let y = 0; y < bb.h; y++) {
      const row = (bb.y + y) * regions.width + bb.x
      for (let x = 0; x < bb.w; x++) {
        if (regions.regionMap[row + x] === regionId) img.data[(y * bb.w + x) * 4 + 3] = 255
      }
    }
    ctx.putImageData(img, bb.x, bb.y)
    if (maskCache.current.size > 24) {
      const first = maskCache.current.keys().next().value
      if (first !== undefined) maskCache.current.delete(first)
    }
    maskCache.current.set(regionId, cv)
    return cv
  }

  function toWorking(e: { clientX: number; clientY: number }): { x: number; y: number } | null {
    const wrap = wrapRef.current
    const l = loadedRef.current
    if (!wrap || !l) return null
    const r = wrap.getBoundingClientRect()
    return {
      x: ((e.clientX - r.left) / r.width) * l.rec.width,
      y: ((e.clientY - r.top) / r.height) * l.rec.height,
    }
  }

  // ---------- fill ----------
  function doFill(wx: number, wy: number) {
    const l = loadedRef.current
    const paint = paintRef.current
    if (!l || !paint) return
    const id = regionIdAt(l.regions, wx, wy)
    if (!id) return
    const targets = targetsOf(l)
    const targetIdx = targets[id - 1]
    const isRight = free || paletteIdx === targetIdx

    if (tracking && mode === 'strict' && !isRight) {
      setPulseSwatch(targetIdx)
      setTimeout(() => setPulseSwatch(-1), 700)
      play('wrong')
      return
    }

    const hex = currentHex()
    const [r, g, b] = hexToRgb(hex)
    const ctx = paint.getContext('2d')!
    const full = ctx.getImageData(0, 0, paint.width, paint.height)
    const bb = regionBBox(l.regions, id)
    const rx = Math.max(0, bb.x - 2)
    const ry = Math.max(0, bb.y - 2)
    const rw = Math.min(paint.width - rx, bb.w + 4)
    const rh = Math.min(paint.height - ry, bb.h + 4)
    const before = ctx.getImageData(rx, ry, rw, rh)
    const rect = fillRegion(full, l.regions, id, [r, g, b, 255])
    ctx.putImageData(full, 0, 0, rect.x, rect.y, rect.w, rect.h)
    const after = ctx.getImageData(rx, ry, rw, rh)
    historyRef.current.push({ rect: { x: rx, y: ry, w: rw, h: rh }, before, after })
    setHistVer((v) => v + 1)

    if (tracking) {
      matchedRef.current[id - 1] = isRight ? 1 : 0
      if (!isRight && mode === 'gentle') {
        wiggleNumber(id)
        play('wrong')
      } else {
        play('fill')
      }
      redrawNumbers()
      updateProgress()
    } else {
      play('fill')
    }
    scheduleSave()
  }

  // ---------- brush ----------
  function brushStampSegment(ctx: CanvasRenderingContext2D, from: { x: number; y: number }, to: { x: number; y: number }) {
    const px = BRUSH_PX[brushSize]
    const hex = tool === 'eraser' ? '#ffffff' : currentHex()
    if (tool === 'marker' || tool === 'eraser') {
      ctx.strokeStyle = hex
      ctx.lineWidth = px
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.beginPath()
      ctx.moveTo(from.x, from.y)
      ctx.lineTo(to.x, to.y)
      ctx.stroke()
      return
    }
    const dist = Math.hypot(to.x - from.x, to.y - from.y)
    const step = Math.max(1, px * 0.25)
    const n = Math.max(1, Math.ceil(dist / step))
    for (let i = 0; i <= n; i++) {
      const x = from.x + ((to.x - from.x) * i) / n
      const y = from.y + ((to.y - from.y) * i) / n
      if (tool === 'crayon') {
        ctx.globalAlpha = 0.35
        ctx.fillStyle = hex
        for (let j = 0; j < 3; j++) {
          const jx = x + (Math.random() - 0.5) * px * 0.4
          const jy = y + (Math.random() - 0.5) * px * 0.4
          ctx.beginPath()
          ctx.arc(jx, jy, px * 0.32, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.globalAlpha = 1
      } else {
        // sparkle: little rotated stars
        ctx.fillStyle = hex
        const r = px * 0.45
        const rot = Math.random() * Math.PI
        ctx.beginPath()
        for (let k = 0; k < 8; k++) {
          const rr = k % 2 === 0 ? r : r * 0.4
          const a = rot + (k * Math.PI) / 4
          const sx = x + Math.cos(a) * rr
          const sy = y + Math.sin(a) * rr
          if (k === 0) ctx.moveTo(sx, sy)
          else ctx.lineTo(sx, sy)
        }
        ctx.closePath()
        ctx.fill()
        ctx.fillStyle = 'rgba(255,255,255,0.8)'
        ctx.beginPath()
        ctx.arc(x, y, r * 0.15, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }

  function renderLiveOverlay(regionId: number) {
    const ov = overlayRef.current
    const sc = scratchRef.current
    const tmp = tempRef.current
    if (!ov || !sc || !tmp) return
    const tctx = tmp.getContext('2d')!
    tctx.clearRect(0, 0, tmp.width, tmp.height)
    tctx.drawImage(sc, 0, 0)
    tctx.globalCompositeOperation = 'destination-in'
    tctx.drawImage(getMask(regionId), 0, 0)
    tctx.globalCompositeOperation = 'source-over'
    const octx = ov.getContext('2d')!
    octx.clearRect(0, 0, ov.width, ov.height)
    if (tool === 'eraser') octx.globalAlpha = 0.6
    octx.drawImage(tmp, 0, 0)
    octx.globalAlpha = 1
  }

  function endStroke() {
    const s = stroke.current
    const l = loadedRef.current
    const paint = paintRef.current
    const sc = scratchRef.current
    const tmp = tempRef.current
    const backup = backupRef.current
    stroke.current = null
    if (!s || !s.active || !l || !paint || !sc || !tmp || !backup) return
    const ov = overlayRef.current
    if (ov && !complete) ov.getContext('2d')!.clearRect(0, 0, ov.width, ov.height)

    // composite masked scratch into paint
    const tctx = tmp.getContext('2d')!
    tctx.clearRect(0, 0, tmp.width, tmp.height)
    tctx.drawImage(sc, 0, 0)
    tctx.globalCompositeOperation = 'destination-in'
    tctx.drawImage(getMask(s.regionId), 0, 0)
    tctx.globalCompositeOperation = 'source-over'
    const pctx = paint.getContext('2d')!
    if (tool === 'eraser') {
      pctx.globalCompositeOperation = 'destination-out'
      pctx.drawImage(tmp, 0, 0)
      pctx.globalCompositeOperation = 'source-over'
    } else {
      pctx.drawImage(tmp, 0, 0)
    }
    sc.getContext('2d')!.clearRect(0, 0, sc.width, sc.height)

    const pad = BRUSH_PX[brushSize]
    const rx = Math.max(0, Math.floor(s.bbox.x0 - pad))
    const ry = Math.max(0, Math.floor(s.bbox.y0 - pad))
    const rw = Math.min(paint.width - rx, Math.ceil(s.bbox.x1 - s.bbox.x0 + pad * 2))
    const rh = Math.min(paint.height - ry, Math.ceil(s.bbox.y1 - s.bbox.y0 + pad * 2))
    if (rw > 0 && rh > 0) {
      const before = backup.getContext('2d')!.getImageData(rx, ry, rw, rh)
      const after = pctx.getImageData(rx, ry, rw, rh)
      historyRef.current.push({ rect: { x: rx, y: ry, w: rw, h: rh }, before, after })
      setHistVer((v) => v + 1)
      updateMatchedInRect({ x: rx, y: ry, w: rw, h: rh })
    }
    play('pop')
    scheduleSave()
  }

  // ---------- pointer handlers ----------
  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    const wrap = wrapRef.current
    if (!wrap || complete) return
    wrap.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.current.size === 2) {
      // pinch begins: cancel any stroke in progress
      if (stroke.current?.active) {
        scratchRef.current?.getContext('2d')!.clearRect(0, 0, scratchRef.current.width, scratchRef.current.height)
        overlayRef.current?.getContext('2d')!.clearRect(0, 0, overlayRef.current.width, overlayRef.current.height)
        stroke.current = null
      }
      const [a, b] = [...pointers.current.values()]
      pinchDist.current = Math.hypot(a.x - b.x, a.y - b.y)
      return
    }
    const pt = toWorking(e)
    if (!pt) return
    if (tool === 'fill') {
      stroke.current = { active: false, last: null, regionId: 0, bbox: { x0: pt.x, y0: pt.y, x1: pt.x, y1: pt.y }, moved: false, downAt: pt }
      return
    }
    const l = loadedRef.current
    if (!l) return
    const id = regionIdAt(l.regions, pt.x, pt.y)
    if (!id) return
    // snapshot for undo
    const bctx = backupRef.current!.getContext('2d')!
    bctx.clearRect(0, 0, backupRef.current!.width, backupRef.current!.height)
    bctx.drawImage(paintRef.current!, 0, 0)
    stroke.current = { active: true, last: pt, regionId: id, bbox: { x0: pt.x, y0: pt.y, x1: pt.x, y1: pt.y }, moved: false, downAt: pt }
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(e.pointerId)) return
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      if (pinchDist.current > 0) {
        const ratio = d / pinchDist.current
        setZoom((z) => Math.max(1, Math.min(4, z * ratio)))
      }
      pinchDist.current = d
      return
    }
    const s = stroke.current
    if (!s) return
    const pt = toWorking(e)
    if (!pt) return
    if (!s.active) {
      s.moved = s.moved || Math.hypot(pt.x - s.downAt.x, pt.y - s.downAt.y) > 6
      return
    }
    const sc = scratchRef.current
    if (!sc || !s.last) return
    const native = e.nativeEvent as PointerEvent
    const events = typeof native.getCoalescedEvents === 'function' ? native.getCoalescedEvents() : [native]
    const ctx = sc.getContext('2d')!
    for (const ev of events.length ? events : [native]) {
      const p = toWorking(ev)
      if (!p) continue
      brushStampSegment(ctx, s.last, p)
      s.last = p
      s.bbox.x0 = Math.min(s.bbox.x0, p.x)
      s.bbox.y0 = Math.min(s.bbox.y0, p.y)
      s.bbox.x1 = Math.max(s.bbox.x1, p.x)
      s.bbox.y1 = Math.max(s.bbox.y1, p.y)
    }
    renderLiveOverlay(s.regionId)
  }

  function onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    pointers.current.delete(e.pointerId)
    pinchDist.current = 0
    const s = stroke.current
    if (!s) return
    if (tool === 'fill') {
      stroke.current = null
      if (!s.moved && !complete) {
        const pt = toWorking(e)
        if (pt) doFill(pt.x, pt.y)
      }
      return
    }
    endStroke()
  }

  // ---------- swatch tap: select + helper glow ----------
  function tapSwatch(idx: number) {
    setPaletteIdx(idx)
    play('pop')
    const l = loadedRef.current
    const ov = overlayRef.current
    if (!l || !ov || free || complete) return
    // glow remaining regions of this number (FR-PBN-05)
    const targets = targetsOf(l)
    const { regions } = l
    const img = new ImageData(regions.width, regions.height)
    const [r, g, b] = hexToRgb('#FF7A1A')
    for (let i = 0; i < regions.regionMap.length; i++) {
      const id = regions.regionMap[i]
      if (id && targets[id - 1] === idx && !matchedRef.current[id - 1]) {
        const o = i * 4
        img.data[o] = r
        img.data[o + 1] = g
        img.data[o + 2] = b
        img.data[o + 3] = 110
      }
    }
    const ctx = ov.getContext('2d')!
    ctx.putImageData(img, 0, 0)
    setTimeout(() => {
      if (!doneRef.current) ctx.clearRect(0, 0, ov.width, ov.height)
    }, 650)
  }

  function undo() {
    const paint = paintRef.current
    if (!paint) return
    const rect = historyRef.current.undo(paint.getContext('2d')!)
    if (rect) {
      play('undo')
      updateMatchedInRect(rect)
      setHistVer((v) => v + 1)
      scheduleSave()
    }
  }
  function redo() {
    const paint = paintRef.current
    if (!paint) return
    const rect = historyRef.current.redo(paint.getContext('2d')!)
    if (rect) {
      play('pop')
      updateMatchedInRect(rect)
      setHistVer((v) => v + 1)
      scheduleSave()
    }
  }

  async function finishAndExit() {
    doneRef.current = doneRef.current || !tracking
    await flushSave()
    play('done')
    navigate({ name: 'gallery' })
  }

  if (!loaded) {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="gallery" size={44} style={{ color: 'var(--ink-soft)' }} />
        <div className="cp-label">LOADING</div>
      </div>
    )
  }

  const palette = loaded.rec.palette
  const targets = targetsOf(loaded)
  const remainingByColor = new Map<number, number>()
  if (tracking) {
    for (let id = 1; id <= loaded.regions.regionCount; id++) {
      if (!matchedRef.current[id - 1]) {
        remainingByColor.set(targets[id - 1], (remainingByColor.get(targets[id - 1]) ?? 0) + 1)
      }
    }
  }
  void histVer

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* top bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 8 }}>
        <button className="kid-btn" aria-label="Back home" onClick={() => void flushSave().then(() => navigate({ name: 'home' }))}><Icon name="home" /></button>
        <button className="kid-btn" aria-label="Undo" disabled={!historyRef.current.canUndo} style={{ opacity: historyRef.current.canUndo ? 1 : 0.4 }} onClick={undo}><Icon name="undo" /></button>
        <button className="kid-btn" aria-label="Redo" disabled={!historyRef.current.canRedo} style={{ opacity: historyRef.current.canRedo ? 1 : 0.4 }} onClick={redo}><Icon name="redo" /></button>
        {tracking && (
          <div aria-label={`${progress.matched} of ${progress.total} shapes done`} style={{ flex: 1, height: 24, borderRadius: 12, background: 'var(--paper)', border: 'var(--line-w) solid var(--ink)', overflow: 'hidden' }}>
            <div style={{ width: `${(progress.matched / Math.max(1, progress.total)) * 100}%`, height: '100%', background: 'var(--accent)', transition: 'width 0.3s ease' }} />
          </div>
        )}
        {!tracking && <div style={{ flex: 1 }} />}
        {zoom > 1 && (
          <button className="kid-btn" aria-label="Fit page" onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }) }}><FitIcon /></button>
        )}
        <button className="kid-btn" aria-label="Done" style={{ background: 'var(--accent)', color: 'var(--accent-text)' }} onClick={() => void finishAndExit()}>
          <Icon name="check" />
        </button>
      </div>

      <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
        {/* tools */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 8, justifyContent: 'center' }}>
          {([
            ['fill', 'fill', 'Fill'],
            ['marker', 'marker', 'Marker'],
            ['crayon', 'crayon', 'Crayon'],
            ['sparkle', 'sparkle', 'Sparkle'],
            ['eraser', 'eraser', 'Eraser'],
          ] as [Tool, IconName, string][]).map(([t, icon, label]) => (
            <button key={t} className={`kid-btn ${tool === t ? 'selected' : ''}`} aria-label={label} onClick={() => { setTool(t); play('pop') }}>
              <Icon name={icon} />
            </button>
          ))}
          {tool !== 'fill' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}>
              {(['small', 'medium', 'large'] as BrushSize[]).map((s) => (
                <button key={s} aria-label={`${s} brush`} onClick={() => setBrushSize(s)} style={{ width: 44, height: 44, borderRadius: 22, background: brushSize === s ? 'var(--accent)' : 'var(--paper)', border: 'var(--line-w) solid var(--ink)', boxShadow: 'var(--shadow-pop)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <div style={{ width: s === 'small' ? 8 : s === 'medium' ? 16 : 26, height: s === 'small' ? 8 : s === 'medium' ? 16 : 26, borderRadius: '50%', background: brushSize === s ? 'var(--accent-text)' : 'var(--ink)' }} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* stage */}
        <div ref={containerRef} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: 0, overflow: 'hidden' }}>
          <div
            ref={wrapRef}
            className="canvas-stage"
            style={{
              width: dispSize.w,
              height: dispSize.h,
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              background: 'var(--paper)',
              borderRadius: 'var(--radius-sm)',
              // outline (not border) keeps getBoundingClientRect → canvas coordinate mapping exact
              outline: 'var(--line-w) solid var(--ink)',
              boxShadow: 'var(--shadow-pop-lg)',
            }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <canvas ref={paintRef} style={{ width: '100%', height: '100%' }} />
            <canvas ref={overlayRef} style={{ width: '100%', height: '100%' }} />
            <canvas ref={outlineRef} style={{ width: '100%', height: '100%' }} />
            <canvas ref={numbersRef} style={{ width: '100%', height: '100%' }} />
            {complete && (
              <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
                {[0, 0.15, 0.3].map((delay, i) => (
                  <div
                    key={i}
                    style={{
                      position: 'absolute',
                      width: 90 + i * 50,
                      height: 90 + i * 50,
                      borderRadius: '50%',
                      border: `3px solid ${i === 1 ? 'var(--ink)' : 'var(--accent)'}`,
                      animation: `starburst 0.9s ease-out ${delay}s forwards`,
                      opacity: 0,
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* palette */}
      <div className="scroll-y" style={{ display: 'flex', gap: 10, padding: '8px 12px calc(8px + env(safe-area-inset-bottom))', overflowX: 'auto', alignItems: 'center' }}>
        {!free &&
          palette.map((hex, i) => {
            const doneColor = tracking && !remainingByColor.has(i)
            return (
              <button
                key={i}
                aria-label={`Color ${i + 1}`}
                onClick={() => tapSwatch(i)}
                style={{
                  minWidth: 64,
                  height: 64,
                  borderRadius: 32,
                  background: hex,
                  border: 'var(--line-w) solid var(--ink)',
                  boxShadow: paletteIdx === i ? '0 0 0 3px var(--ink), var(--shadow-pop)' : 'var(--shadow-pop)',
                  fontFamily: 'var(--font-display)',
                  fontSize: 23,
                  fontWeight: 750,
                  color: '#fff',
                  textShadow: '0 1px 3px rgba(38,32,59,0.6)',
                  transform: paletteIdx === i ? 'translateY(-3px)' : 'none',
                  transition: 'transform 0.1s ease, box-shadow 0.1s ease',
                  animation: pulseSwatch === i ? 'wiggle 0.5s ease 2' : undefined,
                }}
              >
                {doneColor ? <Icon name="check" size={26} strokeWidth={3} /> : i + 1}
              </button>
            )
          })}
        {free && (
          <>
            {(showMore ? EXTRA_COLORS : EXTRA_COLORS.slice(0, 14)).map((c) => (
              <button
                key={c.hex}
                aria-label={c.name}
                onClick={() => { setFreeColor(c.hex); play('pop') }}
                style={{ minWidth: 56, height: 56, borderRadius: 28, background: c.hex, border: 'var(--line-w) solid var(--ink)', boxShadow: freeColor === c.hex ? '0 0 0 3px var(--ink), var(--shadow-pop)' : 'var(--shadow-pop)', transform: freeColor === c.hex ? 'translateY(-3px)' : 'none', transition: 'transform 0.1s ease, box-shadow 0.1s ease' }}
              />
            ))}
            <button className="kid-btn" aria-label="More colors" onClick={() => setShowMore((m) => !m)} style={{ minWidth: 64 }}>
              <Icon name={showMore ? 'close' : 'palette'} />
            </button>
          </>
        )}
      </div>
    </div>
  )
}
