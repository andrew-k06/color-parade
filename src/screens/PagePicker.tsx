import { useEffect, useState } from 'react'
import { useApp, themeById } from '../state/store'
import { themeAssetUrl } from '../themes/loader'
import { latestArtworkForPage, listFavorites, toggleFavorite } from '../storage/artworks'
import { play } from '../audio/sfx'
import TopBar from '../ui/TopBar'
import { Icon } from '../ui/icons'
import { useLongPress } from '../ui/useLongPress'
import type { PageDef } from '../types'

const STARS: Record<1 | 2 | 3, string> = { 1: '★', 2: '★★', 3: '★★★' }
const DIFF_NAME: Record<1 | 2 | 3, string> = { 1: 'easy', 2: 'medium', 3: 'detailed' }

function PageCard({
  themeId,
  page,
  inProgressId,
  favorite,
  onToggleFavorite,
}: {
  themeId: string
  page: PageDef
  inProgressId?: string
  favorite: boolean
  onToggleFavorite: () => void
}) {
  const navigate = useApp((s) => s.navigate)
  const [askFresh, setAskFresh] = useState(false)

  const open = (artworkId?: string) => {
    play('pop')
    localStorage.setItem('cp-last-difficulty', String(page.difficulty))
    navigate({ name: 'canvas', themeId, pageId: page.id, artworkId })
  }

  const press = useLongPress(
    () => {
      if (inProgressId) setAskFresh(true)
    },
    () => open(inProgressId),
  )

  return (
    <div style={{ position: 'relative' }}>
      <button
        className="kid-btn"
        aria-label={`Color ${page.alt}${inProgressId ? ', in progress' : ''}`}
        {...press}
        style={{
          width: '100%',
          aspectRatio: page.orientation === 'landscape' ? '4 / 3' : '3 / 4',
          borderRadius: 'var(--radius-lg)',
          padding: 10,
          display: 'block',
        }}
      >
        <img
          src={themeAssetUrl(themeId, page.file)}
          alt=""
          loading="lazy"
          style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }}
        />
      </button>
      {inProgressId && (
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: 12,
            left: 12,
            width: 14,
            height: 14,
            borderRadius: '50%',
            background: 'var(--accent)',
            border: '2px solid var(--ink)',
          }}
        />
      )}
      <button
        aria-label={favorite ? `Remove ${page.alt} from favorites` : `Add ${page.alt} to favorites`}
        onClick={(e) => {
          e.stopPropagation()
          play('pop')
          onToggleFavorite()
        }}
        style={{
          position: 'absolute',
          top: 6,
          right: 6,
          width: 44,
          height: 44,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: favorite ? 'var(--accent)' : 'var(--ink-faint)',
        }}
      >
        <Icon name="heart" size={24} filled={favorite} />
      </button>
      <span
        className="cp-label"
        aria-hidden="true"
        style={{ position: 'absolute', bottom: 10, right: 14, fontSize: 12, color: 'var(--ink-faint)' }}
      >
        {STARS[page.difficulty]}
      </span>
      {askFresh && (
        <div
          role="dialog"
          aria-label="Keep going or start fresh?"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 'var(--radius-lg)',
            border: 'var(--line-w) solid var(--ink)',
            background: 'var(--paper)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            zIndex: 2,
          }}
        >
          <button className="cp-chip" style={{ width: '82%', justifyContent: 'center' }} onClick={() => open(inProgressId)}>
            Keep going
          </button>
          <button className="cp-chip" style={{ width: '82%', justifyContent: 'center' }} onClick={() => open(undefined)}>
            Start fresh
          </button>
          <button
            aria-label="Cancel"
            style={{ minHeight: 44, minWidth: 44, color: 'var(--ink-soft)' }}
            onClick={() => setAskFresh(false)}
          >
            <Icon name="close" size={20} />
          </button>
        </div>
      )}
    </div>
  )
}

export default function PagePicker({ themeId }: { themeId: string }) {
  const theme = themeById(themeId)
  const [filter, setFilter] = useState<Set<number>>(new Set())
  const [inProgress, setInProgress] = useState<Record<string, string>>({})
  const [favs, setFavs] = useState<Set<string>>(new Set())

  useEffect(() => {
    let alive = true
    if (!theme) return
    void (async () => {
      const entries: Record<string, string> = {}
      for (const p of theme.pages) {
        const art = await latestArtworkForPage(`${theme.id}/${p.id}`)
        if (art && !art.done) entries[p.id] = art.id
      }
      if (alive) setInProgress(entries)
      const f = await listFavorites()
      if (alive) setFavs(new Set(f))
    })()
    return () => {
      alive = false
    }
  }, [theme])

  if (!theme) return null

  const toggle = (d: number) => {
    const next = new Set(filter)
    if (next.has(d)) next.delete(d)
    else next.add(d)
    setFilter(next)
  }

  const pages = theme.pages.filter((p) => filter.size === 0 || filter.has(p.difficulty))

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
      <TopBar title={theme.name} />
      <div style={{ display: 'flex', gap: 10, padding: '0 20px 14px' }}>
        {([1, 2, 3] as const).map((d) => (
          <button
            key={d}
            className={`cp-chip${filter.has(d) ? ' selected' : ''}`}
            aria-label={`Show ${DIFF_NAME[d]} pages`}
            aria-pressed={filter.has(d)}
            onClick={() => toggle(d)}
            style={{ minHeight: 56, fontSize: 16, letterSpacing: '0.1em' }}
          >
            {STARS[d]}
          </button>
        ))}
      </div>
      <div
        className="scroll-y"
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
          gap: 20,
          padding: '6px 20px 28px',
          alignContent: 'start',
        }}
      >
        {pages.map((p) => (
          <PageCard
            key={p.id}
            themeId={theme.id}
            page={p}
            inProgressId={inProgress[p.id]}
            favorite={favs.has(`${theme.id}/${p.id}`)}
            onToggleFavorite={() => {
              void toggleFavorite(`${theme.id}/${p.id}`).then((on) => {
                const next = new Set(favs)
                if (on) next.add(`${theme.id}/${p.id}`)
                else next.delete(`${theme.id}/${p.id}`)
                setFavs(next)
              })
            }}
          />
        ))}
      </div>
    </div>
  )
}
