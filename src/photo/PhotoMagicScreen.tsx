// Photo Magic capture flow (PRD 5.2a, 6.11): take/pick a photo, crop, pick a
// level, convert on-device, preview, save. Photos never leave the iPad —
// re-encoding through canvas strips all EXIF (including location) by design.

import { useCallback, useEffect, useRef, useState } from 'react'
import { useApp } from '../state/store'
import { savePhotoPage } from '../storage/artworks'
import { workingSize, uuid, LEVELS, type PhotoLevel, type PbnResult, type PhotoPageRecord, type PipelineResponse } from '../types'
import { play } from '../audio/sfx'
import { Icon } from '../ui/icons'

/** Abstract level preview: a rounded page subdivided into cells (4 / 9 / 16). */
function LevelPreview({ divisions }: { divisions: number }) {
  const lines = []
  for (let i = 1; i < divisions; i++) {
    const p = 4 + (i * 40) / divisions
    lines.push(<line key={`v${i}`} x1={p} y1={4} x2={p} y2={44} />)
    lines.push(<line key={`h${i}`} x1={4} y1={p} x2={44} y2={p} />)
  }
  return (
    <svg width={56} height={56} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
      <rect x={4} y={4} width={40} height={40} rx={6} />
      {lines}
    </svg>
  )
}

type Step = 'start' | 'crop' | 'level' | 'processing' | 'retake' | 'preview' | 'choose'
type WorkerMsg = PipelineResponse | { ok: false; reason: 'error'; message?: string }

const TIP_KEY = 'cp-photo-tip-seen'

function toBlobAsync(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), type, quality),
  )
}

export default function PhotoMagicScreen() {
  const navigate = useApp((s) => s.navigate)
  const settings = useApp((s) => s.settings)
  const [step, setStep] = useState<Step>('start')
  const [showTip, setShowTip] = useState(() => !localStorage.getItem(TIP_KEY))
  const [orientation, setOrientation] = useState<'landscape' | 'portrait'>('landscape')
  const [level, setLevel] = useState<PhotoLevel>('easy')
  const [retakeReason, setRetakeReason] = useState<'dark' | 'blurry' | 'error'>('dark')
  const [zoom, setZoom] = useState(1)
  const [rot, setRot] = useState(0)
  const [peek, setPeek] = useState(false)
  const [savedId, setSavedId] = useState<string | null>(null)

  const bitmapRef = useRef<ImageBitmap | null>(null)
  const panRef = useRef({ x: 0, y: 0 })
  const cropCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const croppedRef = useRef<HTMLCanvasElement | null>(null)
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const peekUrlRef = useRef<string | null>(null)
  const resultRef = useRef<PbnResult | null>(null)
  const workerRef = useRef<Worker | null>(null)
  const pointersRef = useRef(new Map<number, { x: number; y: number }>())
  const pinchDistRef = useRef(0)
  const zoomRef = useRef(1)
  const rotRef = useRef(0)
  zoomRef.current = zoom
  rotRef.current = rot

  useEffect(() => {
    return () => {
      workerRef.current?.terminate()
      bitmapRef.current?.close?.()
      if (peekUrlRef.current) URL.revokeObjectURL(peekUrlRef.current)
    }
  }, [])

  const drawCrop = useCallback(() => {
    const cv = cropCanvasRef.current
    const bmp = bitmapRef.current
    if (!cv || !bmp) return
    const dpr = window.devicePixelRatio || 1
    const cw = Math.round(cv.clientWidth * dpr)
    const ch = Math.round(cv.clientHeight * dpr)
    if (cv.width !== cw) cv.width = cw
    if (cv.height !== ch) cv.height = ch
    const ctx = cv.getContext('2d')!
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, cw, ch)
    const r = rotRef.current
    const rw = r % 2 === 1 ? bmp.height : bmp.width
    const rh = r % 2 === 1 ? bmp.width : bmp.height
    const cover = Math.max(cw / rw, ch / rh)
    const s = cover * zoomRef.current
    ctx.translate(cw / 2, ch / 2)
    ctx.rotate((r * Math.PI) / 2)
    ctx.scale(s, s)
    ctx.translate(panRef.current.x, panRef.current.y)
    ctx.drawImage(bmp, -bmp.width / 2, -bmp.height / 2)
  }, [])

  useEffect(() => {
    if (step === 'crop') drawCrop()
  }, [step, zoom, rot, orientation, drawCrop])

  async function onPick(file: File) {
    try {
      // imageOrientation honors EXIF rotation, then the re-encode drops EXIF entirely
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
      bitmapRef.current?.close?.()
      bitmapRef.current = bmp
      panRef.current = { x: 0, y: 0 }
      setZoom(1)
      setRot(0)
      setOrientation(bmp.width >= bmp.height ? 'landscape' : 'portrait')
      setStep('crop')
    } catch {
      setRetakeReason('error')
      setStep('retake')
    }
  }

  function renderCropped(): HTMLCanvasElement | null {
    const bmp = bitmapRef.current
    if (!bmp) return null
    const { w, h } = workingSize(orientation, true)
    const cv = document.createElement('canvas')
    cv.width = w
    cv.height = h
    const ctx = cv.getContext('2d')!
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, h)
    const r = rotRef.current
    const rw = r % 2 === 1 ? bmp.height : bmp.width
    const rh = r % 2 === 1 ? bmp.width : bmp.height
    const cover = Math.max(w / rw, h / rh)
    const s = cover * zoomRef.current
    ctx.translate(w / 2, h / 2)
    ctx.rotate((r * Math.PI) / 2)
    ctx.scale(s, s)
    ctx.translate(panRef.current.x, panRef.current.y)
    ctx.drawImage(bmp, -bmp.width / 2, -bmp.height / 2)
    return cv
  }

  function runPipeline(force: boolean) {
    const cropped = croppedRef.current
    if (!cropped) return
    setStep('processing')
    if (!workerRef.current) {
      workerRef.current = new Worker(new URL('./pipeline.worker.ts', import.meta.url), { type: 'module' })
    }
    const worker = workerRef.current
    worker.onmessage = (e: MessageEvent<WorkerMsg>) => {
      const msg = e.data
      if (msg.ok) {
        resultRef.current = msg.result
        setStep('preview')
        play('pop')
      } else {
        setRetakeReason(msg.reason)
        setStep('retake')
      }
    }
    const ctx = cropped.getContext('2d')!
    const img = ctx.getImageData(0, 0, cropped.width, cropped.height)
    worker.postMessage(
      { pixels: img.data, width: cropped.width, height: cropped.height, level, force },
      [img.data.buffer],
    )
  }

  function acceptCrop() {
    const cv = renderCropped()
    if (!cv) return
    croppedRef.current = cv
    if (peekUrlRef.current) URL.revokeObjectURL(peekUrlRef.current)
    peekUrlRef.current = cv.toDataURL('image/jpeg', 0.7)
    setStep('level')
  }

  // draw the preview (outline + numbers) when a result lands
  useEffect(() => {
    if (step !== 'preview') return
    const res = resultRef.current
    const cv = previewCanvasRef.current
    if (!res || !cv) return
    cv.width = res.width
    cv.height = res.height
    const ctx = cv.getContext('2d')!
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, res.width, res.height)
    const tmp = document.createElement('canvas')
    tmp.width = res.width
    tmp.height = res.height
    tmp.getContext('2d')!.putImageData(new ImageData(res.outline, res.width, res.height), 0, 0)
    ctx.drawImage(tmp, 0, 0)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (const l of res.labels) {
      if (l.size > 0) {
        ctx.font = `bold ${l.size}px -apple-system, sans-serif`
        ctx.lineWidth = Math.max(2, l.size / 6)
        ctx.strokeStyle = '#ffffff'
        ctx.strokeText(String(l.paletteIndex + 1), l.x, l.y)
        ctx.fillStyle = '#333333'
        ctx.fillText(String(l.paletteIndex + 1), l.x, l.y)
      } else {
        ctx.fillStyle = '#888888'
        ctx.beginPath()
        ctx.arc(l.x, l.y, 4, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }, [step])

  async function makeMyPage() {
    const res = resultRef.current
    const cropped = croppedRef.current
    if (!res || !cropped) return
    const outCv = document.createElement('canvas')
    outCv.width = res.width
    outCv.height = res.height
    outCv.getContext('2d')!.putImageData(new ImageData(res.outline, res.width, res.height), 0, 0)
    const outlineBlob = await toBlobAsync(outCv, 'image/png')

    let photoBlob: Blob | undefined
    if (settings.keepPhoto) {
      const scale = Math.min(1, 1024 / Math.max(cropped.width, cropped.height))
      const pc = document.createElement('canvas')
      pc.width = Math.round(cropped.width * scale)
      pc.height = Math.round(cropped.height * scale)
      pc.getContext('2d')!.drawImage(cropped, 0, 0, pc.width, pc.height)
      photoBlob = await toBlobAsync(pc, 'image/jpeg', 0.82)
    }

    const rec: PhotoPageRecord = {
      id: uuid(),
      createdAt: Date.now(),
      level,
      orientation,
      width: res.width,
      height: res.height,
      regionMap: new Blob([res.regionMap.buffer as ArrayBuffer]),
      regionCount: res.regionCount,
      bboxes: new Blob([res.bboxes.buffer as ArrayBuffer]),
      pixelCounts: new Blob([res.pixelCounts.buffer as ArrayBuffer]),
      outline: outlineBlob,
      palette: res.palette,
      targets: new Blob([res.targets.buffer as ArrayBuffer]),
      labels: res.labels,
      photo: photoBlob,
    }
    await savePhotoPage(rec)
    setSavedId(rec.id)
    setStep('choose')
    play('done')
  }

  // ---- crop gestures ----
  function cropPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId)
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointersRef.current.size === 2) {
      const [a, b] = [...pointersRef.current.values()]
      pinchDistRef.current = Math.hypot(a.x - b.x, a.y - b.y)
    }
  }
  function cropPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const prev = pointersRef.current.get(e.pointerId)
    if (!prev) return
    const cur = { x: e.clientX, y: e.clientY }
    pointersRef.current.set(e.pointerId, cur)
    const cv = cropCanvasRef.current
    const bmp = bitmapRef.current
    if (!cv || !bmp) return
    const dpr = window.devicePixelRatio || 1
    if (pointersRef.current.size === 1) {
      const r = rotRef.current
      const rw = r % 2 === 1 ? bmp.height : bmp.width
      const rh = r % 2 === 1 ? bmp.width : bmp.height
      const cover = Math.max((cv.clientWidth * dpr) / rw, (cv.clientHeight * dpr) / rh)
      const s = cover * zoomRef.current
      let dx = ((cur.x - prev.x) * dpr) / s
      let dy = ((cur.y - prev.y) * dpr) / s
      // rotate screen delta into image space
      for (let i = 0; i < ((4 - r) % 4); i++) {
        const t = dx
        dx = dy
        dy = -t
      }
      panRef.current.x += dx
      panRef.current.y += dy
      drawCrop()
    } else if (pointersRef.current.size === 2) {
      const [a, b] = [...pointersRef.current.values()]
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      if (pinchDistRef.current > 0) {
        setZoom((z) => Math.max(1, Math.min(6, (z * d) / pinchDistRef.current)))
      }
      pinchDistRef.current = d
    }
  }
  function cropPointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
    pointersRef.current.delete(e.pointerId)
    pinchDistRef.current = 0
  }

  const homeBtn = (
    <button className="kid-btn" aria-label="Home" onClick={() => navigate({ name: 'home' })} style={{ position: 'absolute', top: 12, left: 12, zIndex: 5 }}>
      <Icon name="home" />
    </button>
  )

  if (!settings.photoMagicEnabled) {
    return (
      <div style={wrap}>
        {homeBtn}
        <Icon name="lock" size={56} style={{ color: 'var(--ink-soft)' }} />
        <h2 className="cp-display" style={{ marginTop: 14 }}>Photo Magic is off</h2>
        <p style={{ color: 'var(--ink-soft)', marginTop: 6 }}>Turn it on in the Parent Corner.</p>
      </div>
    )
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden' }}>
      {homeBtn}

      {step === 'start' && (
        <div style={wrap}>
          <div className="cp-label">TURN A PHOTO INTO A COLORING PAGE</div>
          <h1 className="cp-display" style={{ margin: '6px 0 28px', fontSize: 40 }}>Photo Magic</h1>
          <label className="kid-btn" style={{ ...bigAction, background: 'var(--accent)', color: 'var(--accent-text)' }} aria-label="Take a photo">
            <Icon name="camera" /> <span style={{ fontSize: 21, fontFamily: 'var(--font-display)', fontWeight: 640 }}>Take a photo</span>
            <input type="file" accept="image/*" capture="environment" hidden onChange={(e) => e.target.files?.[0] && onPick(e.target.files[0])} />
          </label>
          <label className="kid-btn" style={bigAction} aria-label="Pick from photos">
            <Icon name="gallery" /> <span style={{ fontSize: 21, fontFamily: 'var(--font-display)', fontWeight: 640 }}>Pick a picture</span>
            <input type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && onPick(e.target.files[0])} />
          </label>
          {showTip && (
            <div role="dialog" aria-label="Photo tips" style={tipCard} onClick={() => { localStorage.setItem(TIP_KEY, '1'); setShowTip(false) }}>
              <div className="cp-card" style={{ padding: '28px 36px', textAlign: 'center' }}>
                <div style={{ display: 'flex', gap: 22, justifyContent: 'center', color: 'var(--ink-soft)' }}>
                  <Icon name="sparkle" size={34} />
                  <Icon name="camera" size={34} />
                  <Icon name="peek" size={34} />
                </div>
                <div className="cp-display" style={{ fontSize: 19, marginTop: 12 }}>Good light · Hold still · One subject</div>
                <div className="kid-btn" style={{ margin: '18px auto 0', width: 90 }}>
                  <Icon name="check" />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {step === 'crop' && (
        <div style={wrap}>
          <div className="cp-label" style={{ marginBottom: 10 }}>CROP</div>
          <div
            style={{
              width: orientation === 'landscape' ? 'min(70vw, 90vmin)' : 'min(52vw, 67vmin)',
              aspectRatio: orientation === 'landscape' ? '4 / 3' : '3 / 4',
              borderRadius: 'var(--radius-lg)',
              overflow: 'hidden',
              boxShadow: 'var(--shadow-pop-lg)',
              border: 'var(--line-w) solid var(--ink)',
            }}
          >
            <canvas
              ref={cropCanvasRef}
              className="canvas-stage"
              style={{ width: '100%', height: '100%', touchAction: 'none', display: 'block', position: 'relative' }}
              onPointerDown={cropPointerDown}
              onPointerMove={cropPointerMove}
              onPointerUp={cropPointerUp}
              onPointerCancel={cropPointerUp}
            />
          </div>
          <input
            type="range"
            min={1}
            max={4}
            step={0.01}
            value={zoom}
            aria-label="Zoom"
            onChange={(e) => setZoom(Number(e.target.value))}
            style={{ width: 280, marginTop: 16, height: 44 }}
          />
          <div style={{ display: 'flex', gap: 16, marginTop: 12 }}>
            <button className="kid-btn" aria-label="Cancel" onClick={() => setStep('start')}><Icon name="close" /></button>
            <button className="kid-btn" aria-label="Rotate" onClick={() => setRot((r) => (r + 1) % 4)}><Icon name="redo" /></button>
            <button
              className="kid-btn"
              aria-label="Switch tall or wide"
              onClick={() => setOrientation((o) => (o === 'landscape' ? 'portrait' : 'landscape'))}
            >
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                {orientation === 'landscape' ? (
                  <rect x="7" y="3.5" width="10" height="17" rx="2" />
                ) : (
                  <rect x="3.5" y="7" width="17" height="10" rx="2" />
                )}
              </svg>
            </button>
            <button className="kid-btn" aria-label="Use this crop" style={{ background: 'var(--accent)', color: 'var(--accent-text)' }} onClick={acceptCrop}>
              <Icon name="check" />
            </button>
          </div>
        </div>
      )}

      {step === 'level' && (
        <div style={wrap}>
          <div className="cp-label">PICK A LEVEL</div>
          <h2 className="cp-display" style={{ margin: '6px 0 22px', fontSize: 30 }}>How detailed?</h2>
          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', justifyContent: 'center' }}>
            {(['easy', 'medium', 'tricky'] as PhotoLevel[]).map((lv) => (
              <button
                key={lv}
                className="kid-btn cp-card"
                aria-label={`${lv} level, ${LEVELS[lv].colors} colors`}
                style={{ width: 170, height: 170, flexDirection: 'column', gap: 8, borderRadius: 'var(--radius-lg)' }}
                onClick={() => {
                  setLevel(lv)
                  // re-render with the chosen level, then run
                  setTimeout(() => runPipelineWith(lv), 0)
                }}
              >
                <LevelPreview divisions={lv === 'easy' ? 2 : lv === 'medium' ? 3 : 4} />
                <span className="cp-display" style={{ fontSize: 21, textTransform: 'capitalize' }}>{lv}</span>
                <span className="cp-label">{LEVELS[lv].colors} colors</span>
              </button>
            ))}
          </div>
          <button className="kid-btn" style={{ marginTop: 24 }} aria-label="Back" onClick={() => setStep('crop')}><Icon name="back" /></button>
        </div>
      )}

      {step === 'processing' && (
        <div style={wrap} aria-label="Making your page">
          <div style={{ display: 'flex', gap: 14 }}>
            {['var(--accent)', 'var(--ink)', 'var(--ink-soft)', 'var(--ink-faint)'].map((c, i) => (
              <div
                key={c}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: '50%',
                  background: c,
                  border: 'var(--line-w) solid var(--ink)',
                  animation: `pop-in 0.7s ease ${i * 0.15}s infinite alternate`,
                }}
              />
            ))}
          </div>
          <h2 className="cp-display" style={{ marginTop: 24, fontSize: 26 }}>Making your page…</h2>
        </div>
      )}

      {step === 'retake' && (
        <div style={wrap}>
          <Icon name="camera" size={52} style={{ color: 'var(--ink-soft)' }} />
          <h2 className="cp-display" style={{ margin: '14px 0 18px', fontSize: 28 }}>
            {retakeReason === 'dark' ? 'Too dark — try more light' : retakeReason === 'blurry' ? 'A bit blurry — hold steady' : 'That didn’t work — try another photo'}
          </h2>
          <div style={{ display: 'flex', gap: 16 }}>
            <button className="kid-btn" style={{ ...bigAction, background: 'var(--accent)', color: 'var(--accent-text)' }} onClick={() => setStep('start')}>
              <Icon name="back" /> <span style={{ fontSize: 19, fontFamily: 'var(--font-display)', fontWeight: 640 }}>Retake</span>
            </button>
            {retakeReason !== 'error' && (
              <button className="kid-btn" style={bigAction} onClick={() => runPipeline(true)}>
                <span style={{ fontSize: 19, fontFamily: 'var(--font-display)', fontWeight: 640 }}>Use it anyway</span>
              </button>
            )}
          </div>
        </div>
      )}

      {step === 'preview' && (
        <div style={wrap}>
          <div className="cp-label" style={{ marginBottom: 10 }}>PREVIEW</div>
          <div style={{ position: 'relative', maxWidth: '70vmin', borderRadius: 'var(--radius-lg)', overflow: 'hidden', border: 'var(--line-w) solid var(--ink)', boxShadow: 'var(--shadow-pop-lg)' }}>
            <canvas ref={previewCanvasRef} style={{ width: '100%', display: peek ? 'none' : 'block' }} />
            {peek && peekUrlRef.current && (
              <img src={peekUrlRef.current} alt="Your photo" style={{ width: '100%', display: 'block' }} />
            )}
          </div>
          <div style={{ display: 'flex', gap: 16, marginTop: 18, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button
              className="kid-btn"
              style={bigAction}
              aria-label="Peek at the photo"
              onPointerDown={() => setPeek(true)}
              onPointerUp={() => setPeek(false)}
              onPointerCancel={() => setPeek(false)}
            >
              <Icon name="peek" /> <span style={{ fontSize: 19, fontFamily: 'var(--font-display)', fontWeight: 640 }}>Peek</span>
            </button>
            <button className="kid-btn" style={bigAction} onClick={() => setStep('level')}>
              <Icon name="back" /> <span style={{ fontSize: 19, fontFamily: 'var(--font-display)', fontWeight: 640 }}>Try again</span>
            </button>
            <button className="kid-btn" style={{ ...bigAction, background: 'var(--accent)', color: 'var(--accent-text)' }} onClick={() => void makeMyPage()}>
              <Icon name="check" /> <span style={{ fontSize: 19, fontFamily: 'var(--font-display)', fontWeight: 640 }}>Make my page</span>
            </button>
          </div>
        </div>
      )}

      {step === 'choose' && savedId && (
        <div style={wrap}>
          <div className="cp-label">YOUR PAGE IS READY</div>
          <h2 className="cp-display" style={{ margin: '6px 0 22px', fontSize: 30 }}>How do you want to color it?</h2>
          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button className="kid-btn cp-card" style={{ width: 200, height: 170, flexDirection: 'column', gap: 10, borderRadius: 'var(--radius-lg)' }} onClick={() => navigate({ name: 'pbn', photoPageId: savedId })}>
              <svg width="52" height="52" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <rect x="4" y="4" width="40" height="40" rx="6" />
                <line x1="24" y1="4" x2="24" y2="44" />
                <line x1="4" y1="24" x2="44" y2="24" />
                <text x="14" y="18" textAnchor="middle" stroke="none" fill="currentColor" fontSize="10" fontFamily="var(--font-display)" fontWeight="640">1</text>
                <text x="34" y="18" textAnchor="middle" stroke="none" fill="currentColor" fontSize="10" fontFamily="var(--font-display)" fontWeight="640">2</text>
                <text x="14" y="38" textAnchor="middle" stroke="none" fill="currentColor" fontSize="10" fontFamily="var(--font-display)" fontWeight="640">3</text>
                <text x="34" y="38" textAnchor="middle" stroke="none" fill="currentColor" fontSize="10" fontFamily="var(--font-display)" fontWeight="640">1</text>
              </svg>
              <span className="cp-display" style={{ fontSize: 20 }}>Paint by numbers</span>
            </button>
            <button className="kid-btn cp-card" style={{ width: 200, height: 170, flexDirection: 'column', gap: 10, borderRadius: 'var(--radius-lg)' }} onClick={() => navigate({ name: 'pbn', photoPageId: savedId, free: true })}>
              <Icon name="marker" size={48} />
              <span className="cp-display" style={{ fontSize: 20 }}>Free coloring</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )

  // declared after return for readability; hoisted via function declaration
  function runPipelineWith(lv: PhotoLevel) {
    const cropped = croppedRef.current
    if (!cropped) return
    setStep('processing')
    if (!workerRef.current) {
      workerRef.current = new Worker(new URL('./pipeline.worker.ts', import.meta.url), { type: 'module' })
    }
    const worker = workerRef.current
    worker.onmessage = (e: MessageEvent<WorkerMsg>) => {
      const msg = e.data
      if (msg.ok) {
        resultRef.current = msg.result
        setStep('preview')
        play('pop')
      } else {
        setRetakeReason(msg.reason)
        setStep('retake')
      }
    }
    const ctx = cropped.getContext('2d')!
    const img = ctx.getImageData(0, 0, cropped.width, cropped.height)
    worker.postMessage({ pixels: img.data, width: cropped.width, height: cropped.height, level: lv, force: false }, [img.data.buffer])
  }
}

const wrap: React.CSSProperties = {
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 20,
  position: 'relative',
}

const bigAction: React.CSSProperties = {
  padding: '14px 26px',
  display: 'flex',
  gap: 12,
  alignItems: 'center',
  fontSize: 34,
  marginTop: 10,
}

const tipCard: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  background: 'rgba(241, 239, 246, 0.94)',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  textAlign: 'center',
  zIndex: 10,
}
