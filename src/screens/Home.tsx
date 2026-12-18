import { useEffect, useMemo, useState } from 'react'
import { useApp } from '../state/store'
import { featuredTheme, inWindow, today } from '../themes/schedule'
import { themeAssetUrl } from '../themes/loader'
import { listFavorites } from '../storage/artworks'
import { play } from '../audio/sfx'
import ThemeTile from '../ui/ThemeTile'
import type { PageDef, ThemeManifest } from '../types'

const DAY_MS = 86400000

function hasNewPages(theme: ThemeManifest): boolean {
  const cutoff = Date.now() - 30 * DAY_MS
  return theme.pages.some((p) => p.addedOn && new Date(p.addedOn + 'T00:00:00').getTime() >= cutoff)
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section style={{ marginTop: 18 }}>
      <h2 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 10px 4px' }}>{label}</h2>
      <div style={{ display: 'flex', gap: 14, overflowX: 'auto', paddingBottom: 8, WebkitOverflowScrolling: 'touch' }}>
        {children}
      </div>
    </section>
  )
}

export default function Home() {
  const themes = useApp((s) => s.themes)
  const settings = useApp((s) => s.settings)
  const navigate = useApp((s) => s.navigate)
  const [favorites, setFavorites] = useState<{ theme: ThemeManifest; page: PageDef }[]>([])

  const now = today()
  const featured = useMemo(() => featuredTheme(themes, now), [themes]) // eslint-disable-line react-hooks/exhaustive-deps

  const holidays = themes.filter(
    (t) => t.kind === 'holiday' && (settings.showOutOfSeason || inWindow(t, now) || t.id === featured?.id),
  )
  const collections = themes.filter((t) => t.kind === 'collection')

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
    <div className="scroll-y" style={{ flex: 1, padding: '10px 18px 90px' }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0' }}>
        <h1 style={{ fontSize: 34, fontWeight: 900, letterSpacing: 0.5 }}>
          <span aria-hidden="true">🎨 </span>Color Parade
        </h1>
        <div style={{ flex: 1 }} />
        <button className="kid-btn" aria-label="Surprise me with a random page" onClick={surpriseMe}>
          🎲
        </button>
      </header>

      {featured && (
        <ThemeTile
          theme={featured}
          size="large"
          badge={featured.kind === 'collection' && hasNewPages(featured) ? '✨' : undefined}
          onTap={() => {
            play('pop')
            navigate({ name: 'picker', themeId: featured.id })
          }}
        />
      )}

      <div style={{ display: 'flex', gap: 14, marginTop: 18 }}>
        {settings.photoMagicEnabled && (
          <button
            className="kid-btn"
            aria-label="Photo Magic: turn a photo into a coloring page"
            style={{ flex: 1, height: 96, fontSize: 40, background: 'linear-gradient(135deg,#8E5CF7,#FF5C8A)', color: '#fff' }}
            onClick={() => {
              play('pop')
              navigate({ name: 'photo' })
            }}
          >
            📸 <span style={{ fontSize: 24, fontWeight: 800, marginLeft: 8 }}>Photo Magic</span>
          </button>
        )}
        <button
          className="kid-btn"
          aria-label="My Art gallery"
          style={{ flex: 1, height: 96, fontSize: 40, background: 'linear-gradient(135deg,#FFB347,#FF7A1A)', color: '#fff' }}
          onClick={() => {
            play('pop')
            navigate({ name: 'gallery' })
          }}
        >
          🖼️ <span style={{ fontSize: 24, fontWeight: 800, marginLeft: 8 }}>My Art</span>
        </button>
      </div>

      {favorites.length > 0 && (
        <Row label="❤️ Favorites">
          {favorites.map(({ theme, page }) => (
            <button
              key={`${theme.id}/${page.id}`}
              aria-label={`Color ${page.alt}`}
              onClick={() => {
                play('pop')
                navigate({ name: 'canvas', themeId: theme.id, pageId: page.id })
              }}
              style={{
                width: 130,
                height: 110,
                minWidth: 130,
                borderRadius: 18,
                background: '#fff',
                boxShadow: 'var(--shadow)',
                padding: 6,
                flexShrink: 0,
              }}
            >
              <img
                src={themeAssetUrl(theme.id, page.file)}
                alt=""
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </button>
          ))}
        </Row>
      )}

      <Row label="🎉 Holidays">
        {holidays.map((t) => (
          <ThemeTile
            key={t.id}
            theme={t}
            onTap={() => {
              play('pop')
              navigate({ name: 'picker', themeId: t.id })
            }}
          />
        ))}
      </Row>

      <Row label="📚 Library">
        {collections.map((t) => (
          <ThemeTile
            key={t.id}
            theme={t}
            badge={hasNewPages(t) ? '✨' : undefined}
            onTap={() => {
              play('pop')
              navigate({ name: 'picker', themeId: t.id })
            }}
          />
        ))}
      </Row>

      <button
        aria-label="Parent corner"
        onClick={() => navigate({ name: 'parent' })}
        style={{
          position: 'fixed',
          bottom: 'calc(10px + env(safe-area-inset-bottom))',
          right: 14,
          width: 44,
          height: 44,
          borderRadius: '50%',
          fontSize: 22,
          opacity: 0.4,
          background: '#fff',
          boxShadow: 'var(--shadow)',
        }}
      >
        ⚙️
      </button>
    </div>
  )
}
