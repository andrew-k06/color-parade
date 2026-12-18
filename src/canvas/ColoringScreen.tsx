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
  STICKER_BASE_PX,
  toBlobAsync,
  writeRect,
} from './engine'
import { getArtwork, saveArtwork } from '../storage/artworks'
import { requestPersistence } from '../storage/db'
import { play } from '../audio/sfx'
import { EXTRA_COLORS } from '../ui/colors'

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

const TOOLS: { id: ToolId; icon: string; label: string }[] = [
  { id: 'fill', icon: '🪣', label: 'Fill' },
  { id: 'marker', icon: '🖊️', label: 'Marker' },
  { id: 'crayon', icon: '🖍️', label: 'Crayon' },
  { id: 'sparkle', icon: '✨', label: 'Sparkle' },
  { id: 'eraser', icon: '🧼', label: 'Eraser' },
]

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
  const [trayOpen, setTrayOpen] = useState(false)
  const [stickers, setStickers] = useState<StickerInstance[]>([])
  const [selectedSticker, setSelectedSticker] = useState<string | null>(null)
  const [draggingSticker, setDraggingSticker] = useState(false)
  const [clearProgress, setClearProgress] = useState(0)
  const [burst, setBurst] = useState(false)
  const [, setTick] = useState(0)
  const [stageSize, setStageSize] = useState({ w: 0, h: 0 })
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

  const onPointerDown = (e: React.PointerEvent) => {
    if (status !== 'ready') return
    if ((e.target as HTMLElement).dataset?.sticker) return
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
      doFill(x, y)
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
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    const step = () => {
      if (!strokeRef.current) return
      flushStroke()
      rafRef.current = requestAnimationFrame(step)
    }
    rafRef.current = requestAnimationFrame(step)
  }

  const onPointerMove = (e: React.PointerEvent) => {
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
        <div style={{ fontSize: 60 }}>😢</div>
        <button className="kid-btn" aria-label="Go home" onClick={() => navigate({ name: 'home' })}>
          🏠
        </button>
      </div>
    )
  }

  const toolbarVertical = landscapeUI
  const sizesVisible = tool !== 'fill'

  const toolbar = (
    <div
      style={{
        display: 'flex',
        flexDirection: toolbarVertical ? 'column' : 'row',
        gap: 10,
        padding: 10,
        alignItems: 'center',
        justifyContent: 'center',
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
          {t.icon}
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
        style={{ opacity: stayInLines ? 1 : 0.5 }}
      >
        🛟
      </button>
      {theme.stickers.length > 0 && (
        <button
          className={'kid-btn' + (trayOpen ? ' selected' : '')}
          aria-label="Stickers"
          aria-pressed={trayOpen}
          onClick={() => setTrayOpen((v) => !v)}
        >
          🧸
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
          🏠
        </button>
        <div style={{ flex: 1 }} />
        <button
          className="kid-btn"
          aria-label="Undo"
          onClick={undo}
          disabled={!historyRef.current.canUndo}
          style={{ opacity: historyRef.current.canUndo ? 1 : 0.35, fontSize: 36 }}
        >
          ↶
        </button>
        <button
          className="kid-btn"
          aria-label="Redo"
          onClick={redo}
          disabled={!historyRef.current.canRedo}
          style={{ opacity: historyRef.current.canRedo ? 1 : 0.35, fontSize: 36 }}
        >
          ↷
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
                ? `conic-gradient(var(--accent) ${clearProgress * 360}deg, #fff ${clearProgress * 360}deg)`
                : '#fff',
          }}
        >
          🗑️
        </button>
        <div style={{ flex: 1 }} />
        <button
          className="kid-btn"
          aria-label="Done"
          onClick={() => void onDone()}
          style={{ background: 'var(--accent)', color: 'var(--accent-text)', paddingInline: 24 }}
        >
          ⭐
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
          style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 0, minWidth: 0 }}
        >
          <div
            className="canvas-stage"
            style={{ width: cssW, height: cssH, background: theme.skin.paper, borderRadius: 8, boxShadow: 'var(--shadow)' }}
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
                          border: '3px solid #fff',
                          boxShadow: 'var(--shadow)',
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
                  fontSize: 56,
                }}
              >
                🎨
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
                  fontSize: 120,
                  animation: 'starburst 0.8s ease-out forwards',
                  pointerEvents: 'none',
                }}
              >
                ⭐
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
            background: '#fff',
            boxShadow: 'var(--shadow)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 44,
            zIndex: 30,
          }}
        >
          🗑️
        </div>
      )}

      {/* sticker tray */}
      {trayOpen && (
        <div style={{ display: 'flex', gap: 8, padding: '4px 10px', overflowX: 'auto' }}>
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

      {/* palette */}
      <div style={{ display: 'flex', gap: 8, padding: 10, overflowX: 'auto', alignItems: 'center', position: 'relative' }}>
        {theme.palette.map((hex, i) => (
          <button
            key={hex + i}
            className={'kid-btn' + (color === hex ? ' selected' : '')}
            aria-label={`Color ${hex}`}
            aria-pressed={color === hex}
            onClick={() => {
              setColor(hex)
              if (tool === 'eraser') setTool('fill')
            }}
            style={{
              background: hex,
              minWidth: 64,
              transform: color === hex ? 'scale(1.1)' : undefined,
              border: hex.toUpperCase() === '#FFFFFF' ? '2px solid #ddd' : 'none',
            }}
          />
        ))}
        <button className="kid-btn" aria-label="More colors" onClick={() => setMoreColors((v) => !v)}>
          🌈
        </button>
        {moreColors && (
          <div
            style={{
              position: 'absolute',
              bottom: 86,
              right: 10,
              background: '#fff',
              borderRadius: 16,
              boxShadow: 'var(--shadow)',
              padding: 12,
              display: 'grid',
              gridTemplateColumns: 'repeat(8, 52px)',
              gap: 8,
              zIndex: 40,
              maxHeight: '50vh',
              overflowY: 'auto',
            }}
          >
            {EXTRA_COLORS.map((c) => (
              <button
                key={c.hex}
                aria-label={c.name}
                onClick={() => {
                  setColor(c.hex)
                  setMoreColors(false)
                  if (tool === 'eraser') setTool('fill')
                }}
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 12,
                  background: c.hex,
                  border: c.hex.toUpperCase() === '#FFFFFF' ? '2px solid #ddd' : 'none',
                  outline: color === c.hex ? '4px solid var(--accent)' : 'none',
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
