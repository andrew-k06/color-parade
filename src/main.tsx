import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './app/App'
import './styles/global.css'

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
