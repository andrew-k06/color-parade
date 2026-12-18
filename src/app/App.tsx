import { lazy, Suspense, useEffect } from 'react'
import { useApp } from '../state/store'
import { loadAllThemes } from '../themes/loader'
import { loadSettings } from '../storage/settings'

const Home = lazy(() => import('../screens/Home'))
const PagePicker = lazy(() => import('../screens/PagePicker'))
const ColoringScreen = lazy(() => import('../canvas/ColoringScreen'))
const Gallery = lazy(() => import('../screens/Gallery'))
const ParentCorner = lazy(() => import('../screens/ParentCorner'))
const PhotoMagicScreen = lazy(() => import('../photo/PhotoMagicScreen'))
const PbnScreen = lazy(() => import('../photo/PbnScreen'))

function Loading() {
  return (
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 48 }}>
      🎨
    </div>
  )
}

export default function App() {
  const screen = useApp((s) => s.screen)
  const setThemes = useApp((s) => s.setThemes)
  const setSettings = useApp((s) => s.setSettings)
  const themes = useApp((s) => s.themes)
  const settingsLoaded = useApp((s) => s.settingsLoaded)

  useEffect(() => {
    void loadAllThemes().then(setThemes)
    void loadSettings().then((s) => setSettings(s))
  }, [setThemes, setSettings])

  if (themes.length === 0 || !settingsLoaded) return <Loading />

  return (
    <Suspense fallback={<Loading />}>
      {screen.name === 'home' && <Home />}
      {screen.name === 'picker' && <PagePicker themeId={screen.themeId} />}
      {screen.name === 'canvas' && (
        <ColoringScreen themeId={screen.themeId} pageId={screen.pageId} artworkId={screen.artworkId} />
      )}
      {screen.name === 'gallery' && <Gallery />}
      {screen.name === 'parent' && <ParentCorner />}
      {screen.name === 'photo' && <PhotoMagicScreen />}
      {screen.name === 'pbn' && (
        <PbnScreen photoPageId={screen.photoPageId} artworkId={screen.artworkId} free={screen.free} />
      )}
    </Suspense>
  )
}
