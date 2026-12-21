import type { ThemeManifest } from '../types'
import { themeAssetUrl } from '../themes/loader'

interface Props {
  theme: ThemeManifest
  size?: 'large' | 'small'
  onTap: () => void
  badge?: string
}

/**
 * Theme tile: the collection's own line art on a paper card, name in a bottom
 * bar with a single accent edge — monochrome art + one accent color.
 */
export default function ThemeTile({ theme, size = 'small', onTap, badge }: Props) {
  const large = size === 'large'
  const cover = theme.pages[0]
  return (
    <button
      className="kid-btn"
      aria-label={`Open ${theme.name}`}
      onClick={onTap}
      style={{
        position: 'relative',
        width: '100%',
        height: large ? 300 : 230,
        borderRadius: 'var(--radius-lg)',
        boxShadow: large ? 'var(--shadow-pop-lg)' : 'var(--shadow-pop)',
        padding: 0,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
      }}
    >
      <span style={{ flex: 1, overflow: 'hidden', background: 'var(--paper)', display: 'block' }}>
        {cover && (
          <img
            src={themeAssetUrl(theme.id, cover.file)}
            alt=""
            loading="lazy"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center 22%',
              transform: 'scale(1.05)',
              pointerEvents: 'none',
            }}
          />
        )}
      </span>
      <span
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: large ? '12px 16px' : '10px 14px',
          borderTop: 'var(--line-w) solid var(--ink)',
          background: 'var(--paper)',
        }}
      >
        <span
          aria-hidden="true"
          style={{
            width: 4,
            alignSelf: 'stretch',
            borderRadius: 2,
            background: theme.skin.accent,
          }}
        />
        <span className="cp-display" style={{ fontSize: large ? 21 : 17 }}>
          {theme.name}
        </span>
      </span>
      {badge && (
        <span
          className="cp-label"
          style={{
            position: 'absolute',
            top: 10,
            right: 10,
            padding: '3px 10px',
            background: 'var(--paper)',
            border: 'var(--line-w) solid var(--ink)',
            borderRadius: 'var(--radius-sm)',
            fontSize: 11,
            color: 'var(--ink)',
          }}
        >
          {badge}
        </span>
      )}
    </button>
  )
}
