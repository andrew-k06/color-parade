# Color Parade

Kids holiday coloring web app. iPad Safari first. Static site. No backend.

## Rules
- Read PRD.md before any feature work. Requirement IDs (FR-xxx) are the source of truth.
- Never add a network call, analytics, or third-party script. No off-origin requests, ever.
- Photos never leave the device. Photo Magic runs only in src/photo/pipeline.worker.ts. No OpenCV.js.
- Never add theme-specific code. Themes are data in public/content/themes/.
- All canvas work happens at the page working resolution (src/types.ts). CSS handles display scale.
- Pointer Events only on the canvas.
- Keep runtime dependencies to: react, react-dom, zustand, idb, zod.
- Every new algorithm gets a Vitest test.
- Shared contracts live in src/types.ts; fill/label/history engines in src/canvas/{fill,label,history}.ts are shared by outline pages and Photo Magic pages.

## Commands
- npm run dev            # local dev server
- npm run build          # production build (tsc + vite)
- npm test               # unit tests (Vitest)
- npm run validate       # content validator
- npm run gen:content    # regenerate placeholder themes/pages
- npm run gen:icons      # regenerate PWA icons

## Deploy
- Pushing to main deploys to GitHub Pages via .github/workflows/deploy.yml.
- Base path is /color-parade/ (vite.config.ts BASE). Override with VITE_BASE env for other hosts.

## Testing on a real iPad
- `npm run dev -- --host` and open the LAN URL in iPad Safari.
- For Home Screen testing use the deployed GitHub Pages URL (service workers need HTTPS).
