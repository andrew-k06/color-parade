import { useEffect, useState } from 'react'
import { useApp } from '../state/store'
import { deleteArtwork, listArtworks } from '../storage/artworks'
import { play } from '../audio/sfx'
import TopBar from '../ui/TopBar'
import HoldButton from '../ui/HoldButton'
import { useLongPress } from '../ui/useLongPress'
import type { ArtworkRecord } from '../types'

function ArtCard({
  rec,
  url,
  armed,
  onArm,
  onDisarm,
  onDeleted,
}: {
  rec: ArtworkRecord
  url: string
  armed: boolean
  onArm: () => void
  onDisarm: () => void
  onDeleted: () => void
}) {
  const navigate = useApp((s) => s.navigate)

  const open = () => {
    play('pop')
    if (rec.themeId === 'photo') {
      navigate({
        name: 'pbn',
        photoPageId: rec.pageId.slice('photo:'.length),
        artworkId: rec.id,
        free: rec.pbnMode === 'free',
      })
    } else {
      const slash = rec.pageId.indexOf('/')
      navigate({
        name: 'canvas',
        themeId: rec.pageId.slice(0, slash),
        pageId: rec.pageId.slice(slash + 1),
        artworkId: rec.id,
      })
    }
  }

  const press = useLongPress(onArm, () => (armed ? onDisarm() : open()))

  return (
    <div style={{ position: 'relative', animation: armed ? 'wiggle 0.4s ease-in-out infinite' : undefined }}>
      <button
        aria-label={armed ? 'Artwork selected for deleting, tap to cancel' : 'Open artwork to keep coloring'}
        {...press}
        style={{
          width: '100%',
          aspectRatio: rec.orientation === 'landscape' ? '4 / 3' : '3 / 4',
          borderRadius: 18,
          background: '#fff',
          boxShadow: 'var(--shadow)',
          padding: 6,
          display: 'block',
        }}
      >
        <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }} />
      </button>
      {rec.done && (
        <span aria-hidden="true" style={{ position: 'absolute', top: 6, right: 8, fontSize: 24 }}>
          ⭐
        </span>
      )}
      {armed && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <HoldButton
            label="Hold to delete this artwork"
            onComplete={() => {
              void deleteArtwork(rec.id).then(() => {
                play('undo')
                onDeleted()
              })
            }}
          >
            🗑️
          </HoldButton>
        </div>
      )}
    </div>
  )
}

export default function Gallery() {
  const navigate = useApp((s) => s.navigate)
  const [arts, setArts] = useState<ArtworkRecord[] | null>(null)
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [armedId, setArmedId] = useState<string | null>(null)

  const reload = () => {
    void listArtworks().then((list) => {
      setArts(list)
      setUrls((old) => {
        for (const u of Object.values(old)) URL.revokeObjectURL(u)
        const next: Record<string, string> = {}
        for (const a of list) next[a.id] = URL.createObjectURL(a.thumb)
        return next
      })
    })
  }

  useEffect(() => {
    reload()
    return () => {
      setUrls((old) => {
        for (const u of Object.values(old)) URL.revokeObjectURL(u)
        return {}
      })
    }
  }, [])

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <TopBar title="My Art" emoji="🖼️" />
      {arts && arts.length === 0 && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 18 }}>
          <div aria-hidden="true" style={{ fontSize: 80 }}>🎨</div>
          <div style={{ fontSize: 26, fontWeight: 800 }}>No art yet!</div>
          <button
            className="kid-btn"
            style={{ padding: '0 26px', fontSize: 22, fontWeight: 800 }}
            onClick={() => {
              play('pop')
              navigate({ name: 'home' })
            }}
          >
            Let's color something! 🖍️
          </button>
        </div>
      )}
      <div
        className="scroll-y"
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
          gap: 16,
          padding: '4px 16px 24px',
          alignContent: 'start',
        }}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) setArmedId(null)
        }}
      >
        {arts?.map((rec) => (
          <ArtCard
            key={rec.id}
            rec={rec}
            url={urls[rec.id] ?? ''}
            armed={armedId === rec.id}
            onArm={() => setArmedId(rec.id)}
            onDisarm={() => setArmedId(null)}
            onDeleted={() => {
              setArmedId(null)
              reload()
            }}
          />
        ))}
      </div>
    </div>
  )
}
