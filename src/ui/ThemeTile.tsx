import type { ThemeManifest } from '../types'

interface Props {
  theme: ThemeManifest
  size?: 'large' | 'small'
  onTap: () => void
  badge?: string
}

/** Theme/collection tile showing the icon and name on the theme's tile background. */
export default function ThemeTile({ theme, size = 'small', onTap, badge }: Props) {
  const large = size === 'large'
  return (
    <button
      aria-label={`Open ${theme.name}`}
      onClick={onTap}
      style={{
        position: 'relative',
        width: large ? '100%' : 150,
        minWidth: large ? undefined : 150,
        height: large ? 200 : 150,
        borderRadius: 'var(--radius)',
        background: theme.skin.tileBg,
        boxShadow: 'var(--shadow)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        color: theme.skin.accentText,
        flexShrink: 0,
        transition: 'transform 0.12s ease',
      }}
    >
      <span aria-hidden="true" style={{ fontSize: large ? 84 : 56, lineHeight: 1 }}>
        {theme.skin.icon}
      </span>
      <span
        style={{
          fontSize: large ? 30 : 18,
          fontWeight: 800,
          textShadow: '0 1px 4px rgba(0,0,0,0.25)',
        }}
      >
        {theme.name}
      </span>
      {badge && (
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: 8,
            right: 10,
            fontSize: large ? 32 : 24,
            filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.3))',
          }}
        >
          {badge}
        </span>
      )}
    </button>
  )
}
