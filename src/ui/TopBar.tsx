import type { ReactNode } from 'react'
import { useApp } from '../state/store'
import { play } from '../audio/sfx'

interface Props {
  title?: string
  emoji?: string
  onBack?: () => void
  right?: ReactNode
}

/** Big kid-friendly top bar with a home/back button. */
export default function TopBar({ title, emoji, onBack, right }: Props) {
  const navigate = useApp((s) => s.navigate)
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        padding: '10px 14px',
        flexShrink: 0,
      }}
    >
      <button
        className="kid-btn"
        aria-label="Go back home"
        onClick={() => {
          play('pop')
          if (onBack) onBack()
          else navigate({ name: 'home' })
        }}
      >
        🏠
      </button>
      {title !== undefined && (
        <div style={{ fontSize: 30, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
          {emoji && <span aria-hidden="true">{emoji}</span>}
          <span>{title}</span>
        </div>
      )}
      <div style={{ flex: 1 }} />
      {right}
    </div>
  )
}
