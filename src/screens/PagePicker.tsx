import { useEffect, useState } from 'react'
import { useApp, themeById } from '../state/store'
import { themeAssetUrl } from '../themes/loader'
import { latestArtworkForPage, listFavorites, toggleFavorite } from '../storage/artworks'
import { play } from '../audio/sfx'
import TopBar from '../ui/TopBar'
import { useLongPress } from '../ui/useLongPress'
import type { PageDef } from '../types'

const STARS: Record<1 | 2 | 3, string> = { 1: '⭐', 2: '⭐⭐', 3: '⭐⭐⭐' }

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
        aria-label={`Color ${page.alt}${inProgressId ? ', in progress' : ''}`}
        {...press}
        style={{
          width: '100%',
          aspectRatio: page.orientation === 'landscape' ? '4 / 3' : '3 / 4',
          borderRadius: 18,
          background: '#fff',
          boxShadow: 'var(--shadow)',
          padding: 8,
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
        <span aria-hidden="true" style={{ position: 'absolute', top: 6, left: 8, fontSize: 26 }}>
          💧
        </span>
      )}
      <button
        aria-label={favorite ? `Remove ${page.alt} from favorites` : `Add ${page.alt} to favorites`}
        onClick={(e) => {
          e.stopPropagation()
          play('pop')
          onToggleFavorite()
        }}
        style={{ position: 'absolute', top: 2, right: 2, width: 44, height: 44, fontSize: 24 }}
      >
        {favorite ? '❤️' : '🤍'}
      </button>
      <span aria-hidden="true" style={{ position: 'absolute', bottom: 6, right: 10, fontSize: 13 }}>
        {STARS[page.difficulty]}
      </span>
      {askFresh && (
        <div
          role="dialog"
          aria-label="Keep coloring or start fresh?"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 18,
            background: 'rgba(255,255,255,0.95)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            zIndex: 2,
          }}
        >
          <button className="kid-btn" style={{ width: '85%', fontSize: 18, fontWeight: 800 }} onClick={() => open(inProgressId)}>
            💧 Keep coloring
          </button>
          <button className="kid-btn" style={{ width: '85%', fontSize: 18, fontWeight: 800 }} onClick={() => open(undefined)}>
            ✨ Start fresh
          </button>
          <button aria-label="Cancel" style={{ fontSize: 16, opacity: 0.6, minHeight: 44 }} onClick={() => setAskFresh(false)}>
            ✕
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
          background: theme.skin.tileBg,
          '--accent': theme.skin.accent,
          '--accent-text': theme.skin.accentText,
        } as React.CSSProperties
      }
    >
      <TopBar title={theme.name} emoji={theme.skin.icon} />
      <div style={{ display: 'flex', gap: 10, padding: '0 16px 10px' }}>
        {([1, 2, 3] as const).map((d) => (
          <button
            key={d}
            aria-label={`Show ${d === 1 ? 'easy' : d === 2 ? 'medium' : 'detailed'} pages`}
            aria-pressed={filter.has(d)}
            onClick={() => toggle(d)}
            style={{
              minHeight: 64,
              padding: '0 20px',
              borderRadius: 32,
              fontSize: 20,
              background: filter.has(d) ? 'var(--accent)' : 'rgba(255,255,255,0.85)',
              color: filter.has(d) ? 'var(--accent-text)' : 'var(--ink)',
              boxShadow: 'var(--shadow)',
            }}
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
          gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
          gap: 16,
          padding: '4px 16px 24px',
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
