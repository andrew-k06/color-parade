import { useRef, useState, type ReactNode } from 'react'

interface Props {
  label: string
  onComplete: () => void
  duration?: number
  size?: number
  color?: string
  children: ReactNode
}

/**
 * Press-and-hold button with a filling ring (FR-TOOL-08 / FR-SAVE-03 pattern).
 * onComplete fires only after the full hold duration.
 */
export default function HoldButton({ label, onComplete, duration = 1500, size = 72, color = '#E8453C', children }: Props) {
  const [progress, setProgress] = useState(0)
  const raf = useRef<number | null>(null)
  const start = useRef(0)
  const done = useRef(false)

  const stop = () => {
    if (raf.current !== null) cancelAnimationFrame(raf.current)
    raf.current = null
    setProgress(0)
  }

  const tick = () => {
    const p = Math.min(1, (performance.now() - start.current) / duration)
    setProgress(p)
    if (p >= 1) {
      if (!done.current) {
        done.current = true
        stop()
        onComplete()
      }
      return
    }
    raf.current = requestAnimationFrame(tick)
  }

  const r = size / 2 - 4
  const circ = 2 * Math.PI * r

  return (
    <button
      aria-label={label}
      style={{
        position: 'relative',
        width: size,
        height: size,
        borderRadius: '50%',
        background: 'var(--paper)',
        border: 'var(--line-w) solid var(--ink)',
        boxShadow: 'var(--shadow-pop)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: size * 0.45,
        touchAction: 'none',
      }}
      onPointerDown={(e) => {
        e.preventDefault()
        done.current = false
        start.current = performance.now()
        raf.current = requestAnimationFrame(tick)
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
    >
      <svg
        width={size}
        height={size}
        style={{ position: 'absolute', inset: 0, transform: 'rotate(-90deg)', pointerEvents: 'none' }}
        aria-hidden="true"
      >
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(38,32,59,0.12)" strokeWidth={5} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={5}
          strokeDasharray={circ}
          strokeDashoffset={circ * (1 - progress)}
          strokeLinecap="round"
        />
      </svg>
      {children}
    </button>
  )
}
