import { useEffect, useMemo, useState } from 'react'
import { useApp } from '../state/store'
import { featuredTheme, inWindow, today } from '../themes/schedule'
import { themeAssetUrl } from '../themes/loader'
import { listFavorites } from '../storage/artworks'
import { play } from '../audio/sfx'
import ThemeTile from '../ui/ThemeTile'
import { Icon } from '../ui/icons'
import type { PageDef, ThemeManifest } from '../types'

const DAY_MS = 86400000

function hasNewPages(theme: ThemeManifest): boolean {
  const cutoff = Date.now() - 30 * DAY_MS
  return theme.pages.some((p) => p.addedOn && new Date(p.addedOn + 'T00:00:00').getTime() >= cutoff)
}

export default function Home() {
  const themes = useApp((s) => s.themes)
  const settings = useApp((s) => s.settings)
  const navigate = useApp((s) => s.navigate)
  const [favorites, setFavorites] = useState<{ theme: ThemeManifest; page: PageDef }[]>([])

  const now = today()
  const featured = useMemo(() => featuredTheme(themes, now), [themes]) // eslint-disable-line react-hooks/exhaustive-deps

  // everything except the featured theme, with out-of-season holidays hidden per setting
  const rest = themes.filter(
    (t) =>
      t.id !== featured?.id &&
      (t.kind === 'collection' || settings.showOutOfSeason || inWindow(t, now)),
  )

  useEffect(() => {
    let alive = true
    void listFavorites().then((ids) => {
      if (!alive) return
      const resolved: { theme: ThemeManifest; page: PageDef }[] = []
      for (const id of ids) {
        const slash = id.indexOf('/')
        const theme = themes.find((t) => t.id === id.slice(0, slash))
        const page = theme?.pages.find((p) => p.id === id.slice(slash + 1))
        if (theme && page) resolved.push({ theme, page })
      }
      setFavorites(resolved)
    })
    return () => {
      alive = false
    }
  }, [themes])

  const surpriseMe = () => {
    play('pop')
    const last = Number(localStorage.getItem('cp-last-difficulty') ?? 0)
    const all = themes.flatMap((t) => t.pages.map((p) => ({ theme: t, page: p })))
    const preferred = last ? all.filter((e) => e.page.difficulty === last) : all
    const pool = preferred.length > 0 ? preferred : all
    const pick = pool[Math.floor(Math.random() * pool.length)]
    if (pick) navigate({ name: 'canvas', themeId: pick.theme.id, pageId: pick.page.id })
  }

  return (
    <div className="scroll-y" style={{ flex: 1 }}>
      <div style={{ maxWidth: 880, margin: '0 auto', padding: '14px 24px 110px' }}>
        <header style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0 26px' }}>
          <h1 className="cp-display" style={{ fontSize: 30 }}>
            Color Parade
          </h1>
          <div style={{ flex: 1 }} />
          <button className="cp-chip" aria-label="Surprise me with a random page" onClick={surpriseMe}>
            <Icon name="dice" size={20} /> Surprise me
          </button>
        </header>

        {featured && (
          <>
            <div className="cp-label" style={{ margin: '0 0 10px 2px' }}>
              Featured
            </div>
            <ThemeTile
              theme={featured}
              size="large"
              badge={hasNewPages(featured) ? 'New' : undefined}
              onTap={() => {
                play('pop')
                navigate({ name: 'picker', themeId: featured.id })
              }}
            />
          </>
        )}

        <div style={{ display: 'flex', gap: 16, marginTop: 24 }}>
          {settings.photoMagicEnabled && (
            <button
              className="kid-btn"
              aria-label="Photo Magic: turn a photo into a coloring page"
              style={{ flex: 1, height: 76, borderRadius: 'var(--radius-lg)', gap: 12 }}
              onClick={() => {
                play('pop')
                navigate({ name: 'photo' })
              }}
            >
              <Icon name="camera" size={26} />
              <span className="cp-display" style={{ fontSize: 19 }}>
                Photo Magic
              </span>
            </button>
          )}
          <button
            className="kid-btn"
            aria-label="Your art gallery"
            style={{ flex: 1, height: 76, borderRadius: 'var(--radius-lg)', gap: 12 }}
            onClick={() => {
              play('pop')
              navigate({ name: 'gallery' })
            }}
          >
            <Icon name="gallery" size={26} />
            <span className="cp-display" style={{ fontSize: 19 }}>
              Your art
            </span>
          </button>
        </div>

        {favorites.length > 0 && (
          <section style={{ marginTop: 32 }}>
            <h2 className="cp-label" style={{ margin: '0 0 12px 2px' }}>
              Your favorites
            </h2>
            <div style={{ display: 'flex', gap: 14, overflowX: 'auto', padding: '2px 2px 10px', WebkitOverflowScrolling: 'touch' }}>
              {favorites.map(({ theme, page }) => (
                <button
                  key={`${theme.id}/${page.id}`}
                  className="kid-btn"
                  aria-label={`Color ${page.alt}`}
                  onClick={() => {
                    play('pop')
                    navigate({ name: 'canvas', themeId: theme.id, pageId: page.id })
                  }}
                  style={{
                    width: 140,
                    height: 112,
                    minWidth: 140,
                    borderRadius: 'var(--radius)',
                    padding: 8,
                    flexShrink: 0,
                  }}
                >
                  <img
                    src={themeAssetUrl(theme.id, page.file)}
                    alt=""
                    style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }}
                  />
                </button>
              ))}
            </div>
          </section>
        )}

        {rest.length > 0 && (
          <section style={{ marginTop: 32 }}>
            <h2 className="cp-label" style={{ margin: '0 0 12px 2px' }}>
              Collections
            </h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                gap: 18,
              }}
            >
              {rest.map((t) => (
                <ThemeTile
                  key={t.id}
                  theme={t}
                  badge={hasNewPages(t) ? 'New' : undefined}
                  onTap={() => {
                    play('pop')
                    navigate({ name: 'picker', themeId: t.id })
                  }}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      <button
        className="cp-chip"
        aria-label="Parent corner"
        onClick={() => navigate({ name: 'parent' })}
        style={{
          position: 'fixed',
          bottom: 'calc(12px + env(safe-area-inset-bottom))',
          right: 16,
          borderColor: 'var(--ink-faint)',
          color: 'var(--ink-soft)',
          boxShadow: 'none',
        }}
      >
        <Icon name="gear" size={18} /> Parents
      </button>
    </div>
  )
}
