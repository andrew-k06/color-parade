import type { ThemeManifest } from '../types'

interface Props {
  theme: ThemeManifest
  size?: 'large' | 'small'
  onTap: () => void
  badge?: string
}

/** Theme/collection tile: theme color field inside an ink-outlined card. */
export default function ThemeTile({ theme, size = 'small', onTap, badge }: Props) {
  const large = size === 'large'
  return (
    <button
      className="kid-btn"
      aria-label={`Open ${theme.name}`}
      onClick={onTap}
      style={{
        position: 'relative',
        width: large ? '100%' : 156,
        minWidth: large ? undefined : 156,
        height: large ? 200 : 156,
        borderRadius: 'var(--radius-lg)',
        boxShadow: large ? 'var(--shadow-pop-lg)' : 'var(--shadow-pop)',
        padding: 7,
        flexShrink: 0,
      }}
    >
      <span
        style={{
          width: '100%',
          height: '100%',
          borderRadius: 'calc(var(--radius-lg) - 9px)',
          background: theme.skin.tileBg,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          color: theme.skin.accentText,
        }}
      >
        <span aria-hidden="true" style={{ fontSize: large ? 72 : 48, lineHeight: 1 }}>
          {theme.skin.icon}
        </span>
        <span
          className="cp-display"
          style={{
            fontSize: large ? 28 : 17,
            textShadow: '0 1px 4px rgba(38,32,59,0.3)',
          }}
        >
          {theme.name}
        </span>
      </span>
      {badge && (
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: -8,
            right: -6,
            fontSize: large ? 28 : 22,
            filter: 'drop-shadow(0 1px 2px rgba(38,32,59,0.3))',
          }}
        >
          {badge}
        </span>
      )}
    </button>
  )
}
