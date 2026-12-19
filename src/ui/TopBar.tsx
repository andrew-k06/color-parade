import type { ReactNode } from 'react'
import { useApp } from '../state/store'
import { play } from '../audio/sfx'

interface Props {
  title?: string
  emoji?: string
  onBack?: () => void
  right?: ReactNode
}

/** Top bar: outlined home button, display-face title, optional emoji badge accent. */
export default function TopBar({ title, emoji, onBack, right }: Props) {
  const navigate = useApp((s) => s.navigate)
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        padding: '12px 16px',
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
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M4 11.5 12 4l8 7.5M6.5 10.5V20h11v-9.5"
            stroke="var(--ink)"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      {emoji && (
        <span
          aria-hidden="true"
          style={{
            width: 48,
            height: 48,
            borderRadius: 'var(--radius-sm)',
            border: 'var(--line-w) solid var(--ink)',
            background: 'var(--paper)',
            boxShadow: 'var(--shadow-pop)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 26,
          }}
        >
          {emoji}
        </span>
      )}
      {title !== undefined && (
        <div className="cp-display" style={{ fontSize: 28 }}>
          {title}
        </div>
      )}
      <div style={{ flex: 1 }} />
      {right}
    </div>
  )
}
