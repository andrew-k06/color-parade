import { useRef } from 'react'

/** Pointer handlers distinguishing tap vs long-press (default 600 ms). */
export function useLongPress(onLongPress: () => void, onTap?: () => void, ms = 600) {
  const timer = useRef<number | null>(null)
  const longFired = useRef(false)

  const clear = () => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current)
      timer.current = null
    }
  }

  return {
    onPointerDown: () => {
      longFired.current = false
      clear()
      timer.current = window.setTimeout(() => {
        longFired.current = true
        timer.current = null
        onLongPress()
      }, ms)
    },
    onPointerUp: () => {
      clear()
      if (!longFired.current) onTap?.()
    },
    onPointerLeave: () => clear(),
    onPointerCancel: () => clear(),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  }
}
