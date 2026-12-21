// The coloring canvas screen (PRD 6.3–6.6, 8.3–8.5, 8.8, section 9).

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { themeById, useApp } from '../state/store'
import { themeAssetUrl } from '../themes/loader'
import {
  BRUSH_PX,
  hexToRgb,
  uuid,
  workingSize,
  type BrushSize,
  type RegionData,
  type StickerInstance,
  type ToolId,
} from '../types'
import { fillRegion, regionIdAt } from './fill'
import { History } from './history'
import { StrokeRenderer, type StrokePoint } from './brushes'
import {
  buildRegionMask,
  clampRect,
  copyRect,
  flatten,
  getRegionData,
  loadImage,
  pinchUpdate,
  STICKER_BASE_PX,
  toBlobAsync,
  toInkLayer,
  writeRect,
} from './engine'
import { getArtwork, saveArtwork } from '../storage/artworks'
import { requestPersistence } from '../storage/db'
import { play } from '../audio/sfx'
import { EXTRA_COLORS } from '../ui/colors'
import { Icon } from '../ui/icons'

interface Props {
  themeId: string
  pageId: string
  artworkId?: string
}

interface RegionMask {
  canvas: HTMLCanvasElement
  x: number
  y: number
}

const TOOLS: { id: ToolId; label: string }[] = [
  { id: 'fill', label: 'Fill' },
  { id: 'marker', label: 'Marker' },
  { id: 'crayon', label: 'Crayon' },
  { id: 'sparkle', label: 'Sparkle' },
  { id: 'eraser', label: 'Eraser' },
]

/** Corners-in "fit to screen" glyph (not in the shared set). */
function FitIcon({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 4H5.5A1.5 1.5 0 0 0 4 5.5V9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15M15 20h3.5a1.5 1.5 0 0 0 1.5-1.5V15" />
      <rect x="9.5" y="9.5" width="5" height="5" rx="1" />
    </svg>
  )
}

/** Stay-in-the-lines glyph: a squiggle held inside a wobbly region outline. */
function StayInLinesIcon({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3.8c3.6 0 7.7 1.8 7.7 5.6 0 2.1-1.2 3-1.2 4.8 0 2.6 1 2.9.6 4.4-.5 1.7-3.2 2.6-7.1 2.6-4.5 0-7.6-1.9-7.6-5.1 0-1.9 1-2.9 1-4.7 0-1.5-.7-2.3-.3-3.8.6-2.4 3.6-3.8 6.9-3.8Z" />
      <path d="M8.3 13.9c1.2-2.3 2.4-3.4 3.3-2.9 1.1.5-1.1 3.3 0 3.9 1 .5 2.3-1.3 3.9-3.3" />
    </svg>
  )
}

export default function ColoringScreen({ themeId, pageId, artworkId }: Props) {
  const navigate = useApp((s) => s.navigate)
  const settings = useApp((s) => s.settings)
  const theme = themeById(themeId)
  const page = theme?.pages.find((p) => p.id === pageId)
  const { w: W, h: H } = useMemo(
    () => workingSize(page?.orientation ?? 'landscape'),
    [page?.orientation],
  )

  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [tool, setTool] = useState<ToolId>('fill')
  const [color, setColor] = useState(theme?.palette[0] ?? '#FF7A1A')
  const [brushSize, setBrushSize] = useState<BrushSize>('medium')
  const [stayInLines, setStayInLines] = useState(settings.stayInLines)
  const [moreColors, setMoreColors] = useState(false)
  const [recent, setRecent] = useState<string[]>([])
  const [trayOpen, setTrayOpen] = useState(false)
  const [stickers, setStickers] = useState<StickerInstance[]>([])
  const [selectedSticker, setSelectedSticker] = useState<string | null>(null)
  const [draggingSticker, setDraggingSticker] = useState(false)
  const [clearProgress, setClearProgress] = useState(0)
  const [burst, setBurst] = useState(false)
  const [, setTick] = useState(0)
  const [stageSize, setStageSize] = useState({ w: 0, h: 0 })
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [landscapeUI, setLandscapeUI] = useState(
    typeof window !== 'undefined' ? window.innerWidth >= window.innerHeight : true,
  )

  const stageRef = useRef<HTMLDivElement>(null)
  const paintRef = useRef<HTMLCanvasElement>(null)
  const lineRef = useRef<HTMLCanvasElement>(null)
  const scratchRef = useRef<HTMLCanvasElement | null>(null)
  const mirrorRef = useRef<ImageData | null>(null)
  const regionsRef = useRef<RegionData | null>(null)
  const historyRef = useRef(new History())
  const strokeRef = useRef<StrokeRenderer | null>(null)
  const strokePointerRef = useRef<number | null>(null)
  const strokeMaskRef = useRef<RegionMask | null>(null)
  const maskCacheRef = useRef(new Map<number, RegionMask>())
  const rafRef = useRef(0)
  const lastPenRef = useRef(0)
  const artIdRef = useRef(artworkId ?? uuid())
  const createdAtRef = useRef(Date.now())
  const dirtyRef = useRef(false)
  const everTouchedRef = useRef(false)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const savingRef = useRef<Promise<void>>(Promise.resolve())
  const stickersRef = useRef<StickerInstance[]>([])
  stickersRef.current = stickers
  const clearTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const trashRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ id: string; mode: 'move' | 'resize' } | null>(null)
  const stageBoxRef = useRef<HTMLDivElement>(null)
  const pointersRef = useRef(new Map<number, { x: number; y: number }>())
  const gestureRef = useRef<{ d: number; mx: number; my: number } | null>(null)
  const fillCandidateRef = useRef<{ x: number; y: number; cx: number; cy: number; pointerId: number } | null>(null)
  const zoomRef = useRef(1)
  zoomRef.current = zoom
  const panRef = useRef(pan)
  panRef.current = pan

  const reducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const paintCtx = () => paintRef.current!.getContext('2d', { willReadFrequently: true })!

  // ---------- init ----------
  useEffect(() => {
    if (!theme || !page) {
      setStatus('error')
      return
    }
    let cancelled = false
    const paint = paintRef.current!
    const line = lineRef.current!
    paint.width = W
    paint.height = H
    line.width = W
    line.height = H
    const scratch = document.createElement('canvas')
    scratch.width = W
    scratch.height = H
    scratchRef.current = scratch

    void (async () => {
      try {
        const img = await loadImage(themeAssetUrl(themeId, page.file))
        if (cancelled) return
        const lctx = line.getContext('2d', { willReadFrequently: true })!
        lctx.clearRect(0, 0, W, H)
        lctx.drawImage(img, 0, 0, W, H)
        const regions = await getRegionData(`${themeId}/${pageId}@${theme.contentVersion}`, line)
        if (cancelled) return
        // after labeling, strip the SVG's white fills so paint shows through
        toInkLayer(line)
        regionsRef.current = regions
        if (artworkId) {
          const rec = await getArtwork(artworkId)
          if (cancelled) return
          if (rec) {
            createdAtRef.current = rec.createdAt
            everTouchedRef.current = true
            const bmp = await createImageBitmap(rec.paint)
            if (cancelled) return
            paintCtx().drawImage(bmp, 0, 0, W, H)
            bmp.close()
            setStickers(rec.stickers)
          }
        }
        mirrorRef.current = paintCtx().getImageData(0, 0, W, H)
        setStatus('ready')
      } catch (err) {
        console.error(err)
        if (!cancelled) setStatus('error')
      }
    })()

    return () => {
      cancelled = true
      cancelAnimationFrame(rafRef.current)
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
      if (clearTimerRef.current) clearInterval(clearTimerRef.current)
      // free canvas memory (section 9)
      for (const c of [paint, line, scratch]) {
        c.width = 0
        c.height = 0
      }
      maskCacheRef.current.clear()
      mirrorRef.current = null
      regionsRef.current = null
      historyRef.current.clear()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [themeId, pageId, artworkId, W, H])

  // ---------- layout ----------
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const ro = new ResizeObserver((entries) => {
      const r = entries[0].contentRect
      setStageSize({ w: r.width, h: r.height })
    })
    ro.observe(el)
    const onResize = () => setLandscapeUI(window.innerWidth >= window.innerHeight)
    window.addEventListener('resize', onResize)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', onResize)
    }
  }, [])

  const scale = stageSize.w > 0 ? Math.min(stageSize.w / W, stageSize.h / H) : 0
  const cssW = W * scale
  const cssH = H * scale

  // ---------- saving ----------
  const doSave = useCallback(
    (markDone = false) => {
      if (!everTouchedRef.current) return savingRef.current
      if (!dirtyRef.current && !markDone) return savingRef.current
      dirtyRef.current = false
      const run = async () => {
        const paint = paintRef.current
        const line = lineRef.current
        if (!paint || !line || paint.width === 0 || !theme || !page) return
        try {
          const paintBlob = await toBlobAsync(paint, 'image/png')
          const thumbCanvas = await flatten(paint, line, stickersRef.current, W, H, theme.skin.paper, 400)
          const thumb = await toBlobAsync(thumbCanvas, 'image/jpeg', 0.85)
          await saveArtwork({
            id: artIdRef.current,
            pageId: `${themeId}/${pageId}`,
            themeId,
            contentVersion: theme.contentVersion,
            createdAt: createdAtRef.current,
            updatedAt: Date.now(),
            paint: paintBlob,
            stickers: stickersRef.current,
            thumb,
            done: markDone,
            orientation: page.orientation,
          })
          void requestPersistence()
        } catch (err) {
          console.error('save failed', err)
        }
      }
      savingRef.current = savingRef.current.then(run)
      return savingRef.current
    },
    [theme, page, themeId, pageId, W, H],
  )

  const markDirty = useCallback(() => {
    dirtyRef.current = true
    everTouchedRef.current = true
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(() => void doSave(), 1500)
  }, [doSave])

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') void doSave()
    }
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', onHide)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', onHide)
    }
  }, [doSave])

  // ---------- coordinate mapping ----------
  const toWorking = (clientX: number, clientY: number) => {
    const r = paintRef.current!.getBoundingClientRect()
    return { x: ((clientX - r.left) * W) / r.width, y: ((clientY - r.top) * H) / r.height }
  }

  // ---------- fill ----------
  const doFill = (x: number, y: number) => {
    const regions = regionsRef.current
    const mirror = mirrorRef.current
    if (!regions || !mirror) return
    const id = regionIdAt(regions, x, y, 8)
    if (!id) return
    const b = (id - 1) * 4
    const rect = clampRect(
      regions.bboxes[b] - 2,
      regions.bboxes[b + 1] - 2,
      regions.bboxes[b + 2] + 2,
      regions.bboxes[b + 3] + 2,
      W,
      H,
    )
    const before = copyRect(mirror, rect)
    const [r, g, bl] = hexToRgb(color)
    fillRegion(mirror, regions, id, [r, g, bl, 255])
    const after = copyRect(mirror, rect)
    paintCtx().putImageData(mirror, 0, 0, rect.x, rect.y, rect.w, rect.h)
    historyRef.current.push({ rect, before, after })
    play('fill')
    markDirty()
    setTick((t) => t + 1)
  }

  // ---------- masks ----------
  const getMask = (regionId: number): RegionMask | null => {
    const regions = regionsRef.current
    if (!regions || regionId === 0) return null
    const cached = maskCacheRef.current.get(regionId)
    if (cached) return cached
    const m = buildRegionMask(regions, regionId)
    const c = document.createElement('canvas')
    c.width = m.data.width
    c.height = m.data.height
    c.getContext('2d')!.putImageData(m.data, 0, 0)
    const mask = { canvas: c, x: m.x, y: m.y }
    maskCacheRef.current.set(regionId, mask)
    return mask
  }

  // ---------- strokes ----------
  const flushStroke = () => {
    const stroke = strokeRef.current
    const scratch = scratchRef.current
    if (!stroke || !scratch) return
    const sctx = scratch.getContext('2d')!
    const raw = stroke.drawPending(sctx)
    if (!raw) return
    const rect = clampRect(raw.x, raw.y, raw.x + raw.w - 1, raw.y + raw.h - 1, W, H)
    const mask = strokeMaskRef.current
    if (mask) {
      sctx.save()
      sctx.beginPath()
      sctx.rect(rect.x, rect.y, rect.w, rect.h)
      sctx.clip()
      sctx.globalCompositeOperation = 'destination-in'
      sctx.drawImage(mask.canvas, mask.x, mask.y)
      sctx.restore()
    }
    const pctx = paintCtx()
    pctx.globalCompositeOperation = stroke.tool === 'eraser' ? 'destination-out' : 'source-over'
    pctx.drawImage(scratch, rect.x, rect.y, rect.w, rect.h, rect.x, rect.y, rect.w, rect.h)
    pctx.globalCompositeOperation = 'source-over'
    sctx.clearRect(rect.x, rect.y, rect.w, rect.h)
  }

  const endStroke = () => {
    const stroke = strokeRef.current
    if (!stroke) return
    flushStroke()
    cancelAnimationFrame(rafRef.current)
    const mirror = mirrorRef.current
    if (mirror && stroke.minX !== Infinity) {
      const rect = clampRect(stroke.minX - 2, stroke.minY - 2, stroke.maxX + 2, stroke.maxY + 2, W, H)
      const before = copyRect(mirror, rect)
      const after = paintCtx().getImageData(rect.x, rect.y, rect.w, rect.h)
      writeRect(mirror, after, rect)
      historyRef.current.push({ rect, before, after })
      play('pop')
      markDirty()
      setTick((t) => t + 1)
    }
    strokeRef.current = null
    strokePointerRef.current = null
    strokeMaskRef.current = null
  }

  /** Abandon the in-progress stroke and restore its partial mark from the mirror (pinch start). */
  const cancelStroke = () => {
    const stroke = strokeRef.current
    if (!stroke) return
    cancelAnimationFrame(rafRef.current)
    const scratch = scratchRef.current
    if (scratch) scratch.getContext('2d')!.clearRect(0, 0, W, H)
    const mirror = mirrorRef.current
    if (mirror && stroke.minX !== Infinity) {
      const rect = clampRect(stroke.minX - 2, stroke.minY - 2, stroke.maxX + 2, stroke.maxY + 2, W, H)
      paintCtx().putImageData(mirror, 0, 0, rect.x, rect.y, rect.w, rect.h)
    }
    strokeRef.current = null
    strokePointerRef.current = null
    strokeMaskRef.current = null
  }

  // ---------- pinch zoom (FR-CANVAS-04) ----------
  const handlePinch = () => {
    const g = gestureRef.current
    const box = stageBoxRef.current
    if (!g || !box) return
    const pts = [...pointersRef.current.values()]
    if (pts.length < 2) return
    const [a, b] = pts
    const d1 = Math.hypot(a.x - b.x, a.y - b.y)
    const m1x = (a.x + b.x) / 2
    const m1y = (a.y + b.y) / 2
    const R = box.getBoundingClientRect()
    const next = pinchUpdate(
      { zoom: zoomRef.current, panX: panRef.current.x, panY: panRef.current.y },
      R.left,
      R.top,
      g.mx,
      g.my,
      m1x,
      m1y,
      g.d,
      d1,
      cssW * zoomRef.current,
      cssH * zoomRef.current,
    )
    setZoom(next.zoom)
    setPan({ x: next.panX, y: next.panY })
    gestureRef.current = { d: d1, mx: m1x, my: m1y }
  }

  const resetZoom = () => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }

  const onPointerDown = (e: React.PointerEvent) => {
    if (status !== 'ready') return
    if ((e.target as HTMLElement).dataset?.sticker) return
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointersRef.current.size === 2) {
      // two fingers = gesture mode: never draw (FR-CANVAS-04)
      cancelStroke()
      fillCandidateRef.current = null
      const [a, b] = [...pointersRef.current.values()]
      gestureRef.current = {
        d: Math.hypot(a.x - b.x, a.y - b.y),
        mx: (a.x + b.x) / 2,
        my: (a.y + b.y) / 2,
      }
      return
    }
    if (pointersRef.current.size > 2) return
    if (e.pointerType === 'pen') lastPenRef.current = Date.now()
    if (
      e.pointerType === 'touch' &&
      (settings.pencilOnly || Date.now() - lastPenRef.current < 5000)
    )
      return
    const { x, y } = toWorking(e.clientX, e.clientY)
    if (x < 0 || y < 0 || x >= W || y >= H) return
    setSelectedSticker(null)
    if (tool === 'fill') {
      // commit on pointer-up so a second finger can turn this into a pinch instead
      fillCandidateRef.current = { x, y, cx: e.clientX, cy: e.clientY, pointerId: e.pointerId }
      return
    }
    if (strokeRef.current) endStroke()
    const stroke = new StrokeRenderer(
      tool,
      tool === 'eraser' ? '#000000' : color,
      BRUSH_PX[brushSize],
      e.pointerType === 'pen',
    )
    strokeRef.current = stroke
    strokePointerRef.current = e.pointerId
    if (stayInLines && regionsRef.current) {
      const startRegion = regionIdAt(regionsRef.current, x, y, 8)
      strokeMaskRef.current = getMask(startRegion)
    } else {
      strokeMaskRef.current = null
    }
    stroke.addPoints([{ x, y, pressure: e.pressure }])
    const step = () => {
      if (!strokeRef.current) return
      flushStroke()
      rafRef.current = requestAnimationFrame(step)
    }
    rafRef.current = requestAnimationFrame(step)
  }

  const onPointerMove = (e: React.PointerEvent) => {
    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pointersRef.current.size === 2 && gestureRef.current) {
        handlePinch()
        return
      }
    }
    const fc = fillCandidateRef.current
    if (fc && fc.pointerId === e.pointerId && Math.hypot(e.clientX - fc.cx, e.clientY - fc.cy) > 8) {
      fillCandidateRef.current = null // drifted: it's a pan attempt or scribble, not a tap
    }
    const stroke = strokeRef.current
    if (!stroke || strokePointerRef.current !== e.pointerId) return
    const native = e.nativeEvent as PointerEvent
    const events = native.getCoalescedEvents?.() ?? [native]
    const pts: StrokePoint[] = []
    for (const ev of events) {
      const { x, y } = toWorking(ev.clientX, ev.clientY)
      pts.push({ x, y, pressure: ev.pressure })
    }
    stroke.addPoints(pts)
  }

  const onPointerUpOrCancel = (e: React.PointerEvent) => {
    pointersRef.current.delete(e.pointerId)
    if (pointersRef.current.size < 2) gestureRef.current = null
    const fc = fillCandidateRef.current
    if (fc && fc.pointerId === e.pointerId) {
      fillCandidateRef.current = null
      if (e.type !== 'pointercancel') doFill(fc.x, fc.y)
    }
    if (strokePointerRef.current === e.pointerId) endStroke()
  }

  // ---------- undo / redo / clear ----------
  const syncMirror = (rect: { x: number; y: number; w: number; h: number }) => {
    const mirror = mirrorRef.current
    if (!mirror) return
    const d = paintCtx().getImageData(rect.x, rect.y, rect.w, rect.h)
    writeRect(mirror, d, rect)
  }

  const undo = () => {
    const rect = historyRef.current.undo(paintCtx())
    if (rect) {
      syncMirror(rect)
      play('undo')
      markDirty()
      setTick((t) => t + 1)
    }
  }
  const redo = () => {
    const rect = historyRef.current.redo(paintCtx())
    if (rect) {
      syncMirror(rect)
      play('pop')
      markDirty()
      setTick((t) => t + 1)
    }
  }

  const startClearHold = () => {
    const started = Date.now()
    clearTimerRef.current = setInterval(() => {
      const p = Math.min(1, (Date.now() - started) / 1500)
      setClearProgress(p)
      if (p >= 1) {
        cancelClearHold()
        doClear()
      }
    }, 50)
  }
  const cancelClearHold = () => {
    if (clearTimerRef.current) clearInterval(clearTimerRef.current)
    clearTimerRef.current = null
    setClearProgress(0)
  }
  const doClear = () => {
    const mirror = mirrorRef.current
    if (!mirror) return
    const rect = { x: 0, y: 0, w: W, h: H }
    const before = copyRect(mirror, rect)
    const ctx = paintCtx()
    ctx.clearRect(0, 0, W, H)
    const after = ctx.getImageData(0, 0, W, H)
    writeRect(mirror, after, rect)
    historyRef.current.push({ rect, before, after })
    play('undo')
    markDirty()
    setTick((t) => t + 1)
  }

  // ---------- stickers ----------
  const addSticker = (stickerId: string, file: string) => {
    if (stickers.length >= 40) return
    const inst: StickerInstance = {
      id: uuid(),
      stickerId,
      file: themeAssetUrl(themeId, file),
      x: W / 2 + (Math.random() - 0.5) * 160,
      y: H / 2 + (Math.random() - 0.5) * 160,
      scale: 1,
      rotation: 0,
    }
    setStickers((s) => [...s, inst])
    setSelectedSticker(inst.id)
    play('sticker')
    markDirty()
  }

  const onStickerPointerDown = (e: React.PointerEvent, id: string, mode: 'move' | 'resize') => {
    e.stopPropagation()
    setSelectedSticker(id)
    dragRef.current = { id, mode }
    if (mode === 'move') setDraggingSticker(true)
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  const onStickerPointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current
    if (!drag) return
    e.stopPropagation()
    const { x, y } = toWorking(e.clientX, e.clientY)
    setStickers((list) =>
      list.map((s) => {
        if (s.id !== drag.id) return s
        if (drag.mode === 'move') return { ...s, x, y }
        const d = Math.hypot(x - s.x, y - s.y)
        const sc = Math.min(3, Math.max(0.4, d / (STICKER_BASE_PX / 2)))
        return { ...s, scale: sc }
      }),
    )
  }
  const onStickerPointerUp = (e: React.PointerEvent) => {
    const drag = dragRef.current
    if (!drag) return
    e.stopPropagation()
    if (drag.mode === 'move' && trashRef.current) {
      const t = trashRef.current.getBoundingClientRect()
      if (
        e.clientX >= t.left - 20 &&
        e.clientX <= t.right + 20 &&
        e.clientY >= t.top - 20 &&
        e.clientY <= t.bottom + 20
      ) {
        setStickers((list) => list.filter((s) => s.id !== drag.id))
        play('undo')
      }
    }
    dragRef.current = null
    setDraggingSticker(false)
    markDirty()
  }

  // ---------- color picking ----------
  const pickColor = (hex: string, commit = true) => {
    setColor(hex)
    if (tool === 'eraser') setTool('fill')
    if (commit) setRecent((r) => [hex, ...r.filter((c) => c !== hex)].slice(0, 8))
  }

  // ---------- done / back ----------
  const onDone = async () => {
    everTouchedRef.current = true
    dirtyRef.current = true
    setBurst(true)
    play('done')
    await doSave(true)
    setTimeout(() => navigate({ name: 'gallery' }), reducedMotion ? 0 : 800)
  }
  const onBack = async () => {
    await doSave()
    navigate({ name: 'picker', themeId })
  }

  if (!theme || !page || status === 'error') {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
        <span className="cp-label">Something went wrong</span>
        <button className="kid-btn" aria-label="Go home" onClick={() => navigate({ name: 'home' })}>
          <Icon name="home" size={30} />
        </button>
      </div>
    )
  }

  const toolbarVertical = landscapeUI
  const sizesVisible = tool !== 'fill'

  const toolbar = (
    <div
      className="cp-card"
      style={{
        display: 'flex',
        flexDirection: toolbarVertical ? 'column' : 'row',
        gap: 8,
        padding: 8,
        margin: toolbarVertical ? '0 10px' : '0 10px 6px',
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: 'center',
        flexWrap: 'wrap',
      }}
    >
      {TOOLS.map((t) => (
        <button
          key={t.id}
          className={'kid-btn' + (tool === t.id ? ' selected' : '')}
          aria-label={t.label}
          aria-pressed={tool === t.id}
          onClick={() => setTool(t.id)}
        >
          <Icon name={t.id} size={30} />
        </button>
      ))}
      {sizesVisible &&
        (['small', 'medium', 'large'] as BrushSize[]).map((s) => (
          <button
            key={s}
            className={'kid-btn' + (brushSize === s ? ' selected' : '')}
            aria-label={`${s} brush`}
            aria-pressed={brushSize === s}
            onClick={() => setBrushSize(s)}
          >
            <span
              style={{
                display: 'block',
                borderRadius: '50%',
                background: 'currentColor',
                width: s === 'small' ? 10 : s === 'medium' ? 20 : 32,
                height: s === 'small' ? 10 : s === 'medium' ? 20 : 32,
              }}
            />
          </button>
        ))}
      <button
        className={'kid-btn' + (stayInLines ? ' selected' : '')}
        aria-label="Stay in the lines"
        aria-pressed={stayInLines}
        onClick={() => setStayInLines((v) => !v)}
      >
        <StayInLinesIcon />
      </button>
      {theme.stickers.length > 0 && (
        <button
          className={'kid-btn' + (trayOpen ? ' selected' : '')}
          aria-label="Stickers"
          aria-pressed={trayOpen}
          onClick={() => setTrayOpen((v) => !v)}
        >
          <Icon name="sticker" size={28} />
        </button>
      )}
    </div>
  )

  return (
    <div
      style={
        {
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0,
          '--accent': theme.skin.accent,
          '--accent-text': theme.skin.accentText,
        } as React.CSSProperties
      }
    >
      {/* top bar */}
      <div style={{ display: 'flex', gap: 10, padding: 10, alignItems: 'center' }}>
        <button className="kid-btn" aria-label="Back" onClick={() => void onBack()}>
          <Icon name="back" size={30} />
        </button>
        <div style={{ flex: 1 }} />
        {zoom > 1.01 && (
          <button className="kid-btn" aria-label="Fit page" onClick={resetZoom}>
            <FitIcon />
          </button>
        )}
        <button
          className="kid-btn"
          aria-label="Undo"
          onClick={undo}
          disabled={!historyRef.current.canUndo}
          style={{ opacity: historyRef.current.canUndo ? 1 : 0.35 }}
        >
          <Icon name="undo" size={28} />
        </button>
        <button
          className="kid-btn"
          aria-label="Redo"
          onClick={redo}
          disabled={!historyRef.current.canRedo}
          style={{ opacity: historyRef.current.canRedo ? 1 : 0.35 }}
        >
          <Icon name="redo" size={28} />
        </button>
        <button
          className="kid-btn"
          aria-label="Clear page (press and hold)"
          onPointerDown={startClearHold}
          onPointerUp={cancelClearHold}
          onPointerLeave={cancelClearHold}
          onPointerCancel={cancelClearHold}
          style={{
            background:
              clearProgress > 0
                ? `conic-gradient(var(--accent) ${clearProgress * 360}deg, var(--paper) ${clearProgress * 360}deg)`
                : 'var(--paper)',
          }}
        >
          <Icon name="trash" size={28} />
        </button>
        <div style={{ flex: 1 }} />
        <button
          className="kid-btn selected"
          aria-label="Done"
          onClick={() => void onDone()}
          style={{ paddingInline: 24 }}
        >
          <Icon name="check" size={30} strokeWidth={2.6} />
        </button>
      </div>

      {/* middle: toolbar + stage */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          minHeight: 0,
          flexDirection: toolbarVertical ? (settings.leftHanded ? 'row-reverse' : 'row') : 'column',
        }}
      >
        {toolbar}
        <div
          ref={stageRef}
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 0,
            minWidth: 0,
            overflow: 'hidden', // clips the stage when zoomed (FR-CANVAS-04)
          }}
        >
          <div
            ref={stageBoxRef}
            className="canvas-stage"
            style={{
              width: cssW,
              height: cssH,
              background: theme.skin.paper,
              borderRadius: 6,
              boxShadow: '0 0 0 var(--line-w) var(--ink), var(--shadow-pop-lg)',
              transformOrigin: '0 0',
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUpOrCancel}
            onPointerCancel={onPointerUpOrCancel}
          >
            <canvas ref={paintRef} style={{ width: '100%', height: '100%' }} aria-label={page.alt} />
            <canvas ref={lineRef} style={{ width: '100%', height: '100%', pointerEvents: 'none' }} />
            {/* sticker overlay */}
            <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
              {stickers.map((s) => {
                const size = STICKER_BASE_PX * s.scale * scale
                return (
                  <div
                    key={s.id}
                    style={{
                      position: 'absolute',
                      left: s.x * scale - size / 2,
                      top: s.y * scale - size / 2,
                      width: size,
                      height: size,
                      pointerEvents: 'auto',
                      outline: selectedSticker === s.id ? '3px dashed var(--accent)' : 'none',
                      borderRadius: 8,
                      touchAction: 'none',
                    }}
                    data-sticker="1"
                    onPointerDown={(e) => onStickerPointerDown(e, s.id, 'move')}
                    onPointerMove={onStickerPointerMove}
                    onPointerUp={onStickerPointerUp}
                    onPointerCancel={onStickerPointerUp}
                  >
                    <img src={s.file} alt="" draggable={false} data-sticker="1" style={{ width: '100%', height: '100%' }} />
                    {selectedSticker === s.id && (
                      <div
                        data-sticker="1"
                        aria-label="Resize sticker"
                        style={{
                          position: 'absolute',
                          right: -14,
                          bottom: -14,
                          width: 36,
                          height: 36,
                          borderRadius: '50%',
                          background: 'var(--accent)',
                          border: '3px solid var(--paper)',
                          boxShadow: 'var(--shadow-pop)',
                          touchAction: 'none',
                        }}
                        onPointerDown={(e) => onStickerPointerDown(e, s.id, 'resize')}
                        onPointerMove={onStickerPointerMove}
                        onPointerUp={onStickerPointerUp}
                        onPointerCancel={onStickerPointerUp}
                      />
                    )}
                  </div>
                )
              })}
            </div>
            {status === 'loading' && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--ink-faint)',
                }}
              >
                <Icon name="palette" size={56} />
              </div>
            )}
            {burst && (
              <div
                aria-hidden
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--accent)',
                  animation: 'starburst 0.8s ease-out forwards',
                  pointerEvents: 'none',
                }}
              >
                <Icon name="star" size={120} filled />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* trash zone while dragging a sticker */}
      {draggingSticker && (
        <div
          ref={trashRef}
          aria-label="Sticker trash"
          style={{
            position: 'fixed',
            bottom: 110,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 90,
            height: 90,
            borderRadius: '50%',
            background: 'var(--paper)',
            border: 'var(--line-w) solid var(--ink)',
            boxShadow: 'var(--shadow-pop-lg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 30,
          }}
        >
          <Icon name="trash" size={40} />
        </div>
      )}

      {/* sticker tray */}
      {trayOpen && (
        <div
          className="cp-card"
          style={{ display: 'flex', gap: 8, padding: 8, margin: '0 10px 6px', overflowX: 'auto' }}
        >
          {theme.stickers.map((st) => (
            <button
              key={st.id}
              className="kid-btn"
              aria-label={st.alt}
              onClick={() => addSticker(st.id, st.file)}
              disabled={stickers.length >= 40}
            >
              <img src={themeAssetUrl(themeId, st.file)} alt="" style={{ width: 48, height: 48 }} draggable={false} />
            </button>
          ))}
        </div>
      )}

      {/* palette strip (fast path) */}
      <div
        style={{
          display: 'flex',
          gap: 10,
          padding: '8px 12px 12px',
          overflowX: 'auto',
          alignItems: 'center',
          position: 'relative',
        }}
      >
        {theme.palette.map((hex, i) => (
          <Swatch key={hex + i} hex={hex} size={56} selected={color === hex} onPick={() => pickColor(hex)} />
        ))}
        <button
          className={'kid-btn' + (moreColors ? ' selected' : '')}
          aria-label="More colors"
          aria-expanded={moreColors}
          onClick={() => setMoreColors((v) => !v)}
          style={{ minWidth: 56, minHeight: 56 }}
        >
          <Icon name="palette" size={28} />
        </button>
        {moreColors && (
          <div
            className="cp-card"
            style={{
              position: 'absolute',
              bottom: 86,
              right: 10,
              padding: 14,
              width: 'min(92vw, 452px)',
              zIndex: 40,
              maxHeight: 'min(68vh, 560px)',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span
                aria-hidden
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  background: color,
                  border: '2px solid var(--ink)',
                  flexShrink: 0,
                }}
              />
              <span className="cp-label">Colors</span>
              <div style={{ flex: 1 }} />
              <button
                aria-label="Close colors"
                onClick={() => setMoreColors(false)}
                style={{ minWidth: 44, minHeight: 44, color: 'var(--ink-soft)' }}
              >
                <Icon name="close" size={22} />
              </button>
            </div>
            {recent.length > 0 && (
              <>
                <span className="cp-label">Recent</span>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {recent.map((hex) => (
                    <Swatch key={hex} hex={hex} size={44} selected={color === hex} onPick={() => pickColor(hex)} />
                  ))}
                </div>
              </>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, 44px)', gap: 8, justifyContent: 'center' }}>
              {EXTRA_COLORS.map((c) => (
                <Swatch
                  key={c.hex}
                  hex={c.hex}
                  size={44}
                  label={c.name}
                  selected={color === c.hex}
                  onPick={() => pickColor(c.hex)}
                />
              ))}
            </div>
            <span className="cp-label">Custom</span>
            <ColorStudio color={color} onPick={pickColor} />
          </div>
        )}
      </div>
    </div>
  )
}

// ---------- color studio ----------

function Swatch({
  hex,
  size,
  selected,
  onPick,
  label,
}: {
  hex: string
  size: number
  selected: boolean
  onPick: () => void
  label?: string
}) {
  return (
    <button
      aria-label={label ?? `Color ${hex}`}
      aria-pressed={selected}
      onClick={onPick}
      style={{
        width: size,
        height: size,
        minWidth: size,
        borderRadius: 999,
        background: hex,
        border: '2px solid var(--ink)',
        boxShadow: selected ? '0 0 0 3px var(--paper), 0 0 0 5.5px var(--ink)' : 'var(--shadow-pop)',
        transform: selected ? 'scale(1.06)' : undefined,
        transition: 'transform 0.1s ease, box-shadow 0.1s ease',
        flexShrink: 0,
      }}
    />
  )
}

function clamp01(v: number) {
  return Math.min(1, Math.max(0, v))
}

function hsvToHex(h: number, s: number, v: number): string {
  const c = v * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = v - c
  let rgb: [number, number, number]
  if (h < 60) rgb = [c, x, 0]
  else if (h < 120) rgb = [x, c, 0]
  else if (h < 180) rgb = [0, c, x]
  else if (h < 240) rgb = [0, x, c]
  else if (h < 300) rgb = [x, 0, c]
  else rgb = [c, 0, x]
  const to2 = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0')
  return ('#' + to2(rgb[0]) + to2(rgb[1]) + to2(rgb[2])).toUpperCase()
}

function hexToHsv(hex: string): { h: number; s: number; v: number } {
  const [r8, g8, b8] = hexToRgb(hex)
  const r = r8 / 255
  const g = g8 / 255
  const b = b8 / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  let h = 0
  if (d > 0) {
    if (max === r) h = 60 * (((g - b) / d) % 6)
    else if (max === g) h = 60 * ((b - r) / d + 2)
    else h = 60 * ((r - g) / d + 4)
  }
  if (h < 0) h += 360
  return { h, s: max === 0 ? 0 : d / max, v: max }
}

const HUE_TRACK =
  'linear-gradient(90deg, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)'

/** Hue slider + saturation/value square. Live-updates the color; commits to recents on release. */
function ColorStudio({ color, onPick }: { color: string; onPick: (hex: string, commit?: boolean) => void }) {
  const init = hexToHsv(color)
  const [hue, setHue] = useState(init.h)
  const [sv, setSv] = useState({ s: init.s, v: init.v })
  const lastEmitted = useRef(color)
  const squareRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const dragging = useRef<'hue' | 'sv' | null>(null)

  // follow external picks (palette strip, grid, recent)
  useEffect(() => {
    if (color !== lastEmitted.current) {
      const hsv = hexToHsv(color)
      if (hsv.s > 0.001 && hsv.v > 0.001) setHue(hsv.h)
      setSv({ s: hsv.s, v: hsv.v })
      lastEmitted.current = color
    }
  }, [color])

  // repaint the SV square when hue changes
  useEffect(() => {
    const cv = canvasRef.current
    if (!cv) return
    const ctx = cv.getContext('2d')!
    const { width: w, height: h } = cv
    ctx.fillStyle = `hsl(${hue}, 100%, 50%)`
    ctx.fillRect(0, 0, w, h)
    const gw = ctx.createLinearGradient(0, 0, w, 0)
    gw.addColorStop(0, '#ffffff')
    gw.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = gw
    ctx.fillRect(0, 0, w, h)
    const gb = ctx.createLinearGradient(0, 0, 0, h)
    gb.addColorStop(0, 'rgba(0,0,0,0)')
    gb.addColorStop(1, '#000000')
    ctx.fillStyle = gb
    ctx.fillRect(0, 0, w, h)
  }, [hue])

  const emit = (h: number, s: number, v: number, commit: boolean) => {
    const hex = hsvToHex(h, s, v)
    lastEmitted.current = hex
    onPick(hex, commit)
  }

  const hueFromEvent = (clientX: number) => {
    const r = trackRef.current!.getBoundingClientRect()
    return clamp01((clientX - r.left) / r.width) * 360
  }
  const svFromEvent = (clientX: number, clientY: number) => {
    const r = squareRef.current!.getBoundingClientRect()
    return { s: clamp01((clientX - r.left) / r.width), v: 1 - clamp01((clientY - r.top) / r.height) }
  }

  const onHueDown = (e: React.PointerEvent) => {
    dragging.current = 'hue'
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    const h = hueFromEvent(e.clientX)
    setHue(h)
    emit(h, sv.s, sv.v, false)
  }
  const onSvDown = (e: React.PointerEvent) => {
    dragging.current = 'sv'
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    const p = svFromEvent(e.clientX, e.clientY)
    setSv(p)
    emit(hue, p.s, p.v, false)
  }
  const onMove = (e: React.PointerEvent) => {
    if (dragging.current === 'hue') {
      const h = hueFromEvent(e.clientX)
      setHue(h)
      emit(h, sv.s, sv.v, false)
    } else if (dragging.current === 'sv') {
      const p = svFromEvent(e.clientX, e.clientY)
      setSv(p)
      emit(hue, p.s, p.v, false)
    }
  }
  const onUp = () => {
    if (!dragging.current) return
    dragging.current = null
    emit(hue, sv.s, sv.v, true)
  }

  const current = hsvToHex(hue, sv.s, sv.v)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div
        ref={trackRef}
        role="slider"
        aria-label="Hue"
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(hue)}
        onPointerDown={onHueDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        style={{
          position: 'relative',
          height: 28,
          borderRadius: 999,
          border: '2px solid var(--ink)',
          background: HUE_TRACK,
          touchAction: 'none',
        }}
      >
        <div
          aria-hidden
          style={{
            position: 'absolute',
            left: `calc(${(hue / 360) * 100}% - 14px)`,
            top: -4,
            width: 28,
            height: 32,
            borderRadius: 999,
            background: `hsl(${hue}, 100%, 50%)`,
            border: '2px solid var(--paper)',
            boxShadow: '0 0 0 2px var(--ink), var(--shadow-pop)',
            pointerEvents: 'none',
          }}
        />
      </div>
      <div
        ref={squareRef}
        role="slider"
        aria-label="Shade"
        aria-valuetext={current}
        onPointerDown={onSvDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        style={{
          position: 'relative',
          height: 150,
          borderRadius: 'var(--radius-sm)',
          border: '2px solid var(--ink)',
          overflow: 'hidden',
          touchAction: 'none',
        }}
      >
        <canvas ref={canvasRef} width={256} height={150} style={{ width: '100%', height: '100%', display: 'block' }} />
        <div
          aria-hidden
          style={{
            position: 'absolute',
            left: `calc(${sv.s * 100}% - 12px)`,
            top: `calc(${(1 - sv.v) * 100}% - 12px)`,
            width: 24,
            height: 24,
            borderRadius: '50%',
            background: current,
            border: '2px solid var(--paper)',
            boxShadow: '0 0 0 2px var(--ink)',
            pointerEvents: 'none',
          }}
        />
      </div>
    </div>
  )
}
