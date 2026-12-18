# 🎨 Color Parade

A kids' coloring web app for ages 3–8, built iPad-first. Open it in Safari, add it to the
Home Screen, and it works like an app — full screen, offline, nothing to install from the
App Store.

**No accounts. No logins. No data collection.** Every iPad keeps its own artwork locally,
so any number of kids can use it at the same time.

## Features

- **Holiday themes** — the app automatically features the current holiday (Winter Holidays,
  Hanukkah, New Year, Valentine's, Halloween) and re-skins itself per theme.
- **Library** — year-round collections: Dinosaurs, Animals, Space, Things That Go,
  Under the Sea, On the Farm.
- **Tap-to-fill coloring** with a precomputed region map — no leaks, no white halos.
- **Brushes** — marker, crayon, sparkle, eraser, three sizes, Apple Pencil pressure,
  "stay in the lines" mode, stickers, undo/redo.
- **Photo Magic** 📸 — take a photo and the iPad turns it into a paint-by-numbers page,
  fully on-device. Photos never leave the iPad; EXIF (including location) is stripped.
- **My Art gallery** with autosave — force-quitting loses at most the last action.
- **Parent corner** behind a pre-reader-proof gate: settings, install help, storage meter,
  privacy page, reset.
- **Offline PWA** — after the first visit the whole app works with no network.

## Develop

```bash
npm install
npm run dev          # local dev server
npm test             # unit tests
npm run build        # production build
npm run validate     # content validator
```

Test on a real iPad: `npm run dev -- --host`, open the LAN URL in Safari.

## Deploy

Push to `main` → GitHub Actions builds and deploys to GitHub Pages.

## Content

Themes are pure data under `public/content/themes/<id>/` — a `theme.json` manifest plus
SVG pages and stickers. Adding a theme requires no code changes. Current art is
script-generated placeholder line art (`npm run gen:content`); swap in final illustrated
SVGs that follow the spec in PRD section 10.1.

See `PRD.md` for the full product spec.
