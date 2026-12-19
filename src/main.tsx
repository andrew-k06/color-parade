import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './app/App'
import { useApp } from './state/store'
import './styles/global.css'

// FR-PWA-04: apply updates as soon as it's safe — immediately on browsing
// screens, deferred while a kid is coloring (never reload mid-session).
const safeToReload = () => !['canvas', 'pbn', 'photo'].includes(useApp.getState().screen.name)
const updateSW = registerSW({
  onNeedRefresh() {
    if (safeToReload()) {
      void updateSW(true)
    } else {
      const unsub = useApp.subscribe((s) => {
        if (!['canvas', 'pbn', 'photo'].includes(s.screen.name)) {
          unsub()
          void updateSW(true)
        }
      })
    }
  },
  onRegisteredSW(_url, registration) {
    // re-check for updates periodically while the app stays open
    if (registration) setInterval(() => void registration.update(), 30 * 60 * 1000)
  },
})

// Block Safari page pinch-zoom (Section 9); canvas handles its own gestures.
for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) {
  document.addEventListener(ev, (e) => e.preventDefault(), { passive: false })
}
// Block double-tap zoom leaks outside buttons
document.addEventListener(
  'touchmove',
  (e) => {
    if ((e.target as HTMLElement)?.closest?.('.canvas-stage')) e.preventDefault()
  },
  { passive: false },
)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
