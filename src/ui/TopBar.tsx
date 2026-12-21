import type { ReactNode } from 'react'
import { useApp } from '../state/store'
import { play } from '../audio/sfx'
import { Icon } from './icons'

interface Props {
  title?: string
  onBack?: () => void
  right?: ReactNode
}

/** Top bar: outlined back button and a quiet display-face title. */
export default function TopBar({ title, onBack, right }: Props) {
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
        aria-label="Back"
        style={{ minWidth: 56, minHeight: 56 }}
        onClick={() => {
          play('pop')
          if (onBack) onBack()
          else navigate({ name: 'home' })
        }}
      >
        <Icon name="back" size={26} />
      </button>
      {title !== undefined && (
        <div className="cp-display" style={{ fontSize: 24 }}>
          {title}
        </div>
      )}
      <div style={{ flex: 1 }} />
      {right}
    </div>
  )
}
