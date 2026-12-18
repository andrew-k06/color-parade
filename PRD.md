# PRD: Kids Holiday Coloring Web App (iPad-First)

| Field | Value |
|---|---|
| Working name | Color Parade (placeholder) |
| Doc type | Product Requirements Document, build-ready |
| Version | 1.1 (adds Library and Photo Magic paint-by-numbers) |
| Date | 2026-12-18 |
| Owner | Andrew |
| Status | Draft for build |
| Target platform | Safari on iPad (iPadOS 17+), installable as a Home Screen web app |

---

## 1. Summary

Color Parade is a browser-based coloring app for kids ages 3 to 8. It runs in Safari on an iPad. There is nothing to download from the App Store. A parent opens a URL, taps Share, and adds it to the Home Screen. From then on it opens full screen and works offline.

Kids pick a holiday theme, pick a page, and color with their finger or an Apple Pencil. Each theme changes the pages, the color palette, the stickers, and the look of the app. The app features the current holiday automatically based on the date.

Beyond holidays, a year-round Library holds 150+ pages across kid favorites like dinosaurs, animals, space, vehicles, and ocean life.

Photo Magic lets a kid take a picture (the dog, a toy, a drawing, a sunset) and turn it into a paint-by-numbers page. The app simplifies the photo into numbered shapes and a matching palette. The kid fills each number with its color and watches the picture appear. All photo processing happens on the iPad. Photos never leave the device.

The app collects no personal data. All artwork stays on the device.

---

## 2. Goals and Non-Goals

### 2.1 Goals

1. A child of 4 can open the app and finish a page with no adult help and no reading.
2. Coloring feels instant on a base-model iPad. Tap-to-fill completes in under 100 ms. Brush strokes track the finger with no visible lag.
3. Holiday themes are data, not code. Adding a new theme means adding a folder of assets and a JSON file.
4. The app works fully offline after the first visit.
5. The app collects zero personal information and uses zero third-party services.
6. Kids always have something new to color. The Library launches with 150+ pages and grows each month.
7. A kid can turn any photo into a paint-by-numbers page in under 5 seconds, with no internet connection.

### 2.2 Non-Goals (v1)

- Native iOS app or App Store listing.
- Accounts, logins, or cloud sync.
- Social sharing, galleries of other kids' work, or chat.
- Ads or in-app purchases.
- Android tablet optimization (it should work, but we do not test or tune for it).
- Licensed characters of any kind.
- Cloud or AI-server image processing. Photo Magic runs fully on the device.
- Sharing Photo Magic pages with other users.

---

## 3. Users

| Persona | Age | Needs | Design implications |
|---|---|---|---|
| Little colorist | 3 to 5 | Big targets. No reading. Forgiving tools. | Tap-to-fill as default. "Stay in the lines" on by default. Simple pages with large regions. |
| Big colorist | 6 to 8 | More detail. More control. Pencil support. | Brush sizes. Detailed pages. Stickers. Pressure-sensitive Pencil strokes. |
| Parent | Adult | Setup, safety, saving and printing art. | Parent gate on settings and export. Clear "add to Home Screen" coaching. No data collection. |

---

## 4. Platform and Constraints

### 4.1 Supported environments

| Environment | Support level |
|---|---|
| Safari, iPadOS 17, 18, 26 | Primary. Fully tested. |
| Home Screen web app (standalone) on the same versions | Primary. Fully tested. |
| Chrome or Edge on iPad | Secondary. Same WebKit engine. Smoke tested. |
| Desktop Safari, Chrome | Works. Not tuned. |
| iPhone | Not a target. Show a "best on iPad" note below 700 px width but still allow use. |

### 4.2 Device matrix

| Device class | Screen | Notes |
|---|---|---|
| iPad mini | 8.3 in | Smallest layout. Test toolbar crowding. |
| iPad (10th/11th gen) | 10.9 to 11 in | Baseline performance target. |
| iPad Air | 11 or 13 in | Pencil support. |
| iPad Pro | 11 or 13 in | Pencil Pro, 120 Hz. |

### 4.3 Hard constraints

- No App Store. Distribution is a URL.
- Static hosting only. No backend in v1.
- Safari limits canvas memory. Keep working canvases at or under 2048 px on the long edge and free them when leaving a page.
- Safari may clear site storage for a browser tab that the user has not visited in a while. Home Screen web apps are not subject to this in the same way. We coach parents to install to the Home Screen.
- Safari does not show an automatic install prompt. We show our own instructions.

---

## 5. Experience Overview

### 5.1 Screen map

```
Launch
  └─ Home
       ├─ Featured holiday (big tile, auto-selected by date)
       ├─ Holidays row (all holiday themes)
       ├─ Library row (year-round collections: Dinosaurs, Animals, Space...)
       ├─ Photo Magic (camera button)
       │    ├─ Take photo / Pick from Photos
       │    ├─ Crop
       │    ├─ Pick a level (Easy / Medium / Tricky)
       │    ├─ Preview, then "Make my page"
       │    └─ Paint-by-numbers canvas
       ├─ My Art (gallery)
       └─ Parent corner (gated)
            ├─ Settings
            ├─ Install to Home Screen help
            ├─ Download all themes for offline
            └─ About / Privacy

Theme selected
  └─ Page Picker (grid of pages, filter by Easy / Medium / Detailed)
       └─ Coloring Canvas
            ├─ Toolbar (tools, colors, size, undo, redo)
            ├─ Sticker tray
            ├─ Done (saves, returns to gallery)
            └─ Share / Print (parent gated)
```

### 5.2 Core flow

1. Child taps the big featured theme tile.
2. The app re-skins to that theme. A short themed animation plays (skipped if Reduce Motion is on).
3. Child taps a page thumbnail.
4. The canvas opens with the Fill tool selected and the theme palette loaded.
5. Child colors. The app autosaves after every action.
6. Child taps Done. A star burst plays. The art appears in My Art.

### 5.2a Photo Magic flow

1. Child taps the big camera button on Home.
2. The iPad camera opens (or the photo picker, if the child picks that).
3. Child takes a picture of the family dog.
4. A crop frame appears. Child drags it or just taps the check mark.
5. Child picks a level: Easy (about 6 colors, big shapes), Medium (about 10), Tricky (about 16).
6. A short "magic" animation plays while the iPad builds the page.
7. A preview shows the numbered outline next to the photo. Child taps "Make my page" or "Try again."
8. The paint-by-numbers canvas opens. Numbered swatches sit along the bottom.
9. Child fills shapes. A progress bar fills as shapes match their numbers.
10. At 100%, a reveal animation plays and the finished picture goes to My Art.

### 5.3 Layout rules

- Landscape: toolbar on the left (or right if left-handed mode is on), palette along the bottom.
- Portrait: toolbar along the top, palette along the bottom.
- The canvas always fits the remaining space and keeps its aspect ratio.
- Respect safe-area insets on all edges.
- Minimum touch target: 64 x 64 CSS px for kid controls. 44 x 44 for parent controls.
- No text is required to use any kid-facing control. Every control has an icon and an accessible label.

---

## 6. Functional Requirements

Each requirement has an ID and acceptance criteria (AC). Priorities: P0 = launch blocker, P1 = launch target, P2 = post-launch.

### 6.1 Home and Theme Picker

**FR-HOME-01 (P0): Featured theme.** The app picks one featured theme based on today's local date and the theme schedule (see 8.7). It shows that theme as a large tile at the top.
- AC: With the device date set inside a theme's window, that theme is featured.
- AC: Outside all windows, a Library collection is featured. It rotates weekly.
- AC: When two windows overlap, the theme with the higher `priority` wins.

**FR-HOME-02 (P0): All themes grid.** All installed themes appear in a scrollable grid below the featured tile. Each tile shows the theme icon and background art.
- AC: Tapping any tile opens that theme's Page Picker within 300 ms when cached.
- AC: A parent setting can hide out-of-season themes. Default: show all.

**FR-HOME-03 (P1): Theme skin.** Selecting a theme changes the app background, accent colors, button frames, and optional sound set. The skin persists until the child returns Home.
- AC: Skin values come only from the theme manifest. No theme-specific code paths.

**FR-HOME-04 (P0): My Art entry.** A large gallery button opens saved artwork.

**FR-HOME-05 (P0): Parent corner entry.** A small, low-contrast gear in a corner opens the parent gate.

### 6.2 Page Picker

**FR-PAGE-01 (P0): Page grid.** Shows thumbnails of every page in the selected theme.
- AC: Thumbnails load from cache and render in under 500 ms for a 12-page theme.

**FR-PAGE-02 (P1): Difficulty filter.** Three icon filters: Easy (one star), Medium (two), Detailed (three). Default: all.

**FR-PAGE-03 (P1): In-progress badge.** Pages with saved progress show a small paint-drop badge. Tapping resumes the latest save of that page.

**FR-PAGE-04 (P2): "Start fresh" option.** Long-press an in-progress page to start a new copy.

### 6.3 Coloring Canvas

**FR-CANVAS-01 (P0): Layer model.** The canvas renders four layers, bottom to top:
1. Paper (solid white or theme paper texture)
2. Paint layer (bitmap, all fills and brush strokes)
3. Line art layer (the page outlines, always on top of paint)
4. Sticker layer (movable objects)

- AC: Paint never covers the line art.

**FR-CANVAS-02 (P0): Fit and orientation.** The canvas scales to fit the screen in both orientations. Rotation never loses work or changes the working resolution.

**FR-CANVAS-03 (P0): No accidental page gestures.** Inside the canvas, the page must not scroll, zoom, select text, show a callout menu, or trigger back-swipe.

**FR-CANVAS-04 (P2): Pinch to zoom the canvas.** Two-finger pinch zooms and pans the artwork (not the page), from 1x to 4x. A "fit" button resets.

### 6.4 Tools

**FR-TOOL-01 (P0): Fill (default tool).** Tapping a region fills it with the selected color.
- AC: Fill completes in under 100 ms on the baseline iPad for pages up to 150 regions.
- AC: Tapping directly on a line fills the nearest region within 8 px.
- AC: Fills leave no white halo next to the lines.
- AC: Fill replaces whatever was in that region before (strokes included).

**FR-TOOL-02 (P0): Brushes.** At least three brush types:
| Brush | Feel | Implementation |
|---|---|---|
| Crayon | Textured, slightly broken edge | Stamp a grain texture along the path |
| Marker | Smooth, solid, round | Smoothed stroked path |
| Sparkle | Themed glitter pattern | Stamp the theme's pattern image along the path |

- AC: Strokes render within one frame of input on the baseline iPad.
- AC: Apple Pencil strokes vary width with pressure. Finger strokes use a fixed width.

**FR-TOOL-03 (P0): Brush sizes.** Three sizes shown as three dots: small, medium, large.

**FR-TOOL-04 (P0): Stay in the lines.** When on, a brush stroke is clipped to the region where it started.
- AC: Default on. Toggle lives in the toolbar as a simple icon.

**FR-TOOL-05 (P0): Eraser.** Erases paint only. Never erases line art. Respects "stay in the lines."

**FR-TOOL-06 (P0): Palette.** Shows the theme palette (12 to 16 swatches) plus a "more colors" button that opens a 48-color kid grid. No hex input, no sliders.
- AC: The selected color is clearly marked with a ring and slight scale-up.

**FR-TOOL-07 (P0): Undo and redo.** At least 25 steps. Large arrow icons.

**FR-TOOL-08 (P1): Clear page.** Trash icon. Requires a press-and-hold of 1.5 s with a filling ring so toddlers do not wipe work by accident. Clear is undoable.

**FR-TOOL-09 (P1): Stickers.** A tray of theme stickers. Drag a sticker onto the canvas. Pinch or use a handle to resize. Drag to the trash to remove.
- AC: Stickers stay editable until the child taps Done.
- AC: Max 40 stickers per page.

**FR-TOOL-10 (P2): Rainbow color.** A special swatch that cycles hue along a brush stroke.

### 6.5 Saving and Gallery

**FR-SAVE-01 (P0): Autosave.** Save after each completed action (debounced 1.5 s), on Done, and when the app goes to the background.
- AC: Force-quitting the app mid-session loses at most the last action.

**FR-SAVE-02 (P0): My Art gallery.** Grid of saved artwork thumbnails, newest first. Tap to reopen and keep coloring.

**FR-SAVE-03 (P1): Delete artwork.** Long-press, then confirm with a parent-gate-lite (hold 1.5 s).

**FR-SAVE-04 (P1): Storage health.** The parent corner shows how much space art uses and warns when near the browser quota.

### 6.6 Share and Print

**FR-SHARE-01 (P1): Share image.** Behind the parent gate. Creates a flattened PNG and opens the iPad share sheet (save to Photos, AirDrop, Messages, Print).
- AC: If the share sheet is unavailable, open the PNG full screen with a "press and hold to save" hint.

**FR-SHARE-02 (P2): Print blank page.** Parents can print an uncolored page for paper coloring.

### 6.7 Parent Corner

**FR-PARENT-01 (P0): Parent gate.** A challenge a pre-reader cannot pass. Example: "Tap the number seventeen" with four numbers shown in random positions. Three failures lock the gate for 30 s.

**FR-PARENT-02 (P0): Settings.**
| Setting | Default |
|---|---|
| Sounds | On |
| Music | Off |
| Left-handed layout | Off |
| Pencil-only drawing (finger taps still work for buttons and fill) | Off |
| Show out-of-season themes | On |
| Reduce motion | Follow system |
| Stay in the lines default | On |

**FR-PARENT-03 (P0): Install help.** Step-by-step visual guide: tap Share, tap "Add to Home Screen," tap Add. Detects standalone mode and shows "Installed" instead.

**FR-PARENT-04 (P1): Download all for offline.** Caches every theme. Shows progress and total size.

**FR-PARENT-05 (P0): Privacy page.** Plain-language statement: no accounts, no data collected, art stays on this iPad.

**FR-PARENT-06 (P1): Reset app.** Deletes all art and settings after a second confirmation.

### 6.8 Sound

**FR-SOUND-01 (P1): Feedback sounds.** Short sounds for fill, sticker drop, undo, and Done. Theme can override the set (for example, jingle bells for the winter theme).
- AC: Total sound payload per theme under 300 KB.
- AC: Audio unlocks on the first tap, per Safari rules.

### 6.9 Offline and Install

**FR-PWA-01 (P0): Offline app shell.** After the first load, the app opens and works with no network.

**FR-PWA-02 (P0): Theme caching.** The featured theme caches on first load. Other themes cache the first time they open.

**FR-PWA-03 (P0): Standalone mode.** When launched from the Home Screen, the app runs full screen with no browser chrome, a themed splash color, and a proper icon.

**FR-PWA-04 (P1): Update flow.** When a new version is available, update silently on the next launch. Never reload while a child is coloring.

### 6.10 Library (year-round pages)

**FR-LIB-01 (P0): Library collections.** Home shows a Library row of year-round collections. Each collection uses the same manifest format as a holiday theme, with `"kind": "collection"` and no schedule.
- AC: Launch with at least 12 collections and 150 pages total (see 7.5).
- AC: Every collection has Easy, Medium, and Detailed pages.

**FR-LIB-02 (P1): New pages badge.** Collections with pages added in the last 30 days show a small "new" sparkle. Pages carry an `addedOn` date in the manifest.

**FR-LIB-03 (P1): Surprise me.** A dice button on Home opens a random page that fits the last difficulty the child chose.

**FR-LIB-04 (P1): Favorites.** Tapping a heart on a page thumbnail adds it to a Favorites row on Home. Stored locally.

**FR-LIB-05 (P2): Monthly content drops.** New pages ship as content updates with no code change. The service worker picks them up through `index.json`.

**FR-LIB-06 (P2): Ready-made paint-by-numbers pages.** Some Library pages ship as paint-by-numbers, built at build time from licensed photos with the same pipeline as Photo Magic (see 8.12).

### 6.11 Photo Magic (photo to coloring page)

**FR-PHOTO-01 (P0): Capture.** A big camera button on Home opens the iPad camera or the photo picker.
- AC: Use `<input type="file" accept="image/*" capture="environment">` for the camera and a second input without `capture` for the photo library. This uses the system camera screen, so the app never runs a live camera stream.
- AC: Works in a Safari tab and in the Home Screen app.

**FR-PHOTO-02 (P0): Crop.** After capture, show a crop frame locked to the page aspect ratio (4:3 or 3:4). Pinch and drag to adjust. A rotate button turns the frame. A check mark accepts.

**FR-PHOTO-03 (P0): Level picker.** Three big choices with picture previews:
| Level | Colors | Smallest shape | Target shape count |
|---|---|---|---|
| Easy | 6 | 1.5% of page | 15 to 40 |
| Medium | 10 | 0.5% of page | 40 to 120 |
| Tricky | 16 | 0.2% of page | 120 to 300 |

**FR-PHOTO-04 (P0): On-device conversion.** The iPad turns the photo into a page with numbered shapes, outlines, and a matching palette (pipeline in 8.12).
- AC: Conversion finishes in under 5 s on the baseline iPad for Medium. Under 8 s for Tricky.
- AC: A playful progress animation runs. The UI never freezes.
- AC: No network requests happen during or after conversion.

**FR-PHOTO-05 (P0): Preview.** Show the numbered outline. A "peek" button shows the original photo. Buttons: "Make my page" and "Try again" (back to level picker).

**FR-PHOTO-06 (P0): Two ways to color.** The child (or a parent setting) picks:
- **Paint by numbers:** Numbered shapes with a numbered palette. See 6.12.
- **Free coloring:** Same outlines, numbers hidden, any color, all normal tools.

**FR-PHOTO-07 (P1): Outline-only style.** A third style for older kids: clean outlines from edge detection with no numbers, like a traditional coloring page. Uses the same capture and crop flow.

**FR-PHOTO-08 (P0): Photo privacy.**
- AC: The original photo is never uploaded anywhere.
- AC: Re-encoding through canvas strips all EXIF data, including location.
- AC: The app keeps a downscaled copy (max 1024 px) only for the "peek" and reveal features. A parent setting can turn off keeping it.
- AC: Deleting a Photo Magic page deletes its photo copy too.

**FR-PHOTO-09 (P1): Parent control.** A parent setting turns Photo Magic on or off. Default: on.

**FR-PHOTO-10 (P1): Photo tips.** The first time, show a picture-only tip card: hold still, good light, one big subject. If the photo is very dark or very blurry, show a friendly "Let's try more light!" screen with a retake button.

**FR-PHOTO-11 (P2): Scan a drawing.** A "My drawing" mode that turns a child's paper drawing into a clean page. Uses threshold and line cleanup instead of color quantization.

### 6.12 Paint-by-Numbers Mode

**FR-PBN-01 (P0): Numbered shapes.** Each shape shows its number at its most open point. Numbers scale with shape size and hide when the shape is too small to fit one (a dot marks it instead).
- AC: Numbers never overlap outlines.
- AC: Numbers disappear once a shape is filled with its matching color.

**FR-PBN-02 (P0): Numbered palette.** The palette shows only the page's colors, each with a large number. Swatches with no shapes left show a check mark.

**FR-PBN-03 (P0): Matching modes.** Parent setting, default "Gentle":
| Mode | Wrong color behavior |
|---|---|
| Gentle | The fill happens. The shape gets a soft wiggle and the number stays visible. |
| Strict | The fill does not happen. The correct swatch pulses once. |
| Free | Any color is fine. No progress tracking. |

**FR-PBN-04 (P0): Progress.** A progress bar shows the share of shapes filled with their matching color.
- AC: Progress persists with autosave.

**FR-PBN-05 (P1): Helper glow.** Tapping a numbered swatch makes all remaining shapes with that number glow briefly. Helps kids find tiny shapes.

**FR-PBN-06 (P1): Reveal.** At 100%, play a short animation that smooths the shape edges and fades in a soft photo blend. The child then sees their picture next to the original.

**FR-PBN-07 (P1): Zoom for tiny shapes.** Pinch zoom (FR-CANVAS-04) is P0 for Tricky level pages, since shapes can be small.

**FR-PBN-08 (P0): Brushes still work.** In Gentle and Free modes, brushes work as normal. Progress counts a shape as done when at least 90% of its pixels match its color.

---

## 7. Theme and Library Content Plan

### 7.1 Launch set (P0/P1)

| Theme ID | Name | Window | Example pages | Notes |
|---|---|---|---|---|
| `winter-holidays` | Winter Holidays | Dec 1 to Dec 31 | Tree, gingerbread house, snowman, sleigh | P0 |
| `hanukkah` | Hanukkah | Set per year | Menorah, dreidel, latkes | P0. Date varies yearly |
| `new-year` | New Year | Dec 30 to Jan 3 | Fireworks, party hats, clock | P0 |
| `valentines` | Valentine's Day | Feb 1 to Feb 14 | Hearts, cards, love bugs | P0 |
| `st-patricks` | St. Patrick's Day | Mar 10 to Mar 17 | Shamrocks, rainbow, pot of gold | P1 |
| `spring-easter` | Spring and Easter | Set per year | Eggs, bunnies, flowers | P1. Date varies yearly |
| `july-4` | Fourth of July | Jun 27 to Jul 4 | Flag, fireworks, picnic | P1 |
| `halloween` | Halloween | Oct 1 to Oct 31 | Pumpkins, friendly ghosts, costumes | P0 |
| `thanksgiving` | Thanksgiving | Set per year | Turkey, harvest table, leaves | P1. Fourth Thursday of November |

### 7.2 Post-launch set (P2)

Lunar New Year, Diwali, Eid al-Fitr, Kwanzaa, Día de los Muertos, Mother's Day, Father's Day, Birthday, Back to School, Earth Day.

### 7.3 Per-theme content requirements

- 12 pages minimum: 4 Easy, 4 Medium, 4 Detailed.
- 12 to 16 palette colors chosen for that holiday.
- 12 to 20 stickers.
- 1 sparkle pattern image.
- Theme skin: background image, accent color, tile art, icon.
- Optional sound set.
- Region counts by difficulty: Easy 8 to 20, Medium 20 to 60, Detailed 60 to 150.

### 7.4 Content rules

- All art is original or licensed for commercial use. No trademarked or licensed characters.
- Religious and cultural themes get a cultural review before launch.
- Friendly tone only. No scary imagery, even for Halloween.

### 7.5 Library collections (launch)

| Collection ID | Name | Example pages | Launch pages |
|---|---|---|---|
| `dinosaurs` | Dinosaurs | T. rex, triceratops, volcano, eggs hatching | 15 |
| `animals` | Animals | Lion, elephant, giraffe, panda, owl | 15 |
| `pets` | Pets | Puppy, kitten, bunny, fish bowl, hamster | 12 |
| `ocean` | Under the Sea | Whale, octopus, coral reef, sea turtle | 12 |
| `space` | Space | Rocket, astronaut, planets, moon base | 12 |
| `vehicles` | Things That Go | Fire truck, train, digger, airplane, tractor | 15 |
| `farm` | On the Farm | Barn, cow, pig, chickens, tractor | 12 |
| `bugs` | Bugs and Garden | Butterfly, ladybug, bee, flowers | 12 |
| `fantasy` | Fairy Tale | Castle, dragon, unicorn, knight, treehouse | 15 |
| `food` | Yummy Food | Pizza, ice cream, cupcakes, fruit faces | 12 |
| `sports` | Sports and Play | Soccer, baseball, playground, swimming | 12 |
| `robots` | Robots and Machines | Friendly robots, gears, inventor lab | 10 |
| `patterns` | Patterns (older kids) | Mandalas, geometric tiles, zentangle animals | 12 |
| **Total** | | | **166** |

Library rules:
- Same art spec and difficulty mix as holiday themes.
- Each collection has its own palette and sticker pack.
- Grow by about 20 pages per month after launch.
- Track a "most colored" signal only through play tests. No in-app tracking.

### 7.6 Photo Magic sample gallery

Ship 6 sample paint-by-numbers pages made from licensed stock photos (a puppy, a beach, a fruit bowl, a race car, a flower, a city skyline). They show kids what Photo Magic does before they try it.

---

## 8. Technical Architecture

### 8.1 Stack

| Layer | Choice | Why |
|---|---|---|
| Build | Vite | Fast, simple static output |
| Language | TypeScript (strict) | Safety for canvas math and data schemas |
| UI | React 19 | Familiar, well supported by Claude Code |
| State | Zustand | Small, no boilerplate |
| Rendering | Canvas 2D + OffscreenCanvas in a Web Worker where supported | Fast pixel work on iPad |
| Storage | IndexedDB via `idb` | Blobs and structured data |
| PWA | `vite-plugin-pwa` (Workbox) | Service worker and manifest |
| Schema validation | Zod | Validate theme manifests at load and at build |
| Unit tests | Vitest | Logic and algorithms |
| E2E tests | Playwright (WebKit, iPad descriptors, touch enabled) | Closest automated match to iPad Safari |
| Lint/format | ESLint + Prettier | Consistency |
| Hosting | Any static host with custom headers (Cloudflare Pages, Netlify, or Vercel) | No backend needed |

### 8.2 Repository layout

```
color-parade/
├─ CLAUDE.md
├─ package.json
├─ vite.config.ts
├─ public/
│  ├─ icons/                     # app icons, apple-touch-icon
│  └─ _headers                   # security headers for the static host
├─ content/
│  └─ themes/
│     ├─ index.json              # list of theme IDs and schedule
│     └─ halloween/
│        ├─ theme.json           # manifest (see 8.6)
│        ├─ skin/                # background.webp, tile.webp, icon.svg
│        ├─ pages/               # pumpkin-patch.svg, ...
│        ├─ thumbs/              # generated at build
│        ├─ stickers/            # *.svg
│        ├─ patterns/            # sparkle.png
│        └─ sounds/              # *.m4a (optional)
├─ scripts/
│  ├─ validate-content.ts        # schema + line art checks (see 10.3)
│  ├─ build-pbn-samples.ts       # runs the photo pipeline on licensed photos at build time
│  ├─ build-thumbs.ts            # renders page thumbnails
│  └─ gen-placeholder-pages.ts   # simple SVG pages for dev
├─ src/
│  ├─ main.tsx
│  ├─ app/                       # routes, layout, theme provider
│  ├─ screens/                   # Home, PagePicker, Canvas, Gallery, Parent
│  ├─ canvas/
│  │  ├─ CanvasStage.tsx         # layer stack, sizing, input wiring
│  │  ├─ input.ts                # pointer handling, palm rejection
│  │  ├─ brushes/                # crayon.ts, marker.ts, sparkle.ts
│  │  ├─ fill.ts                 # region fill
│  │  ├─ regions.worker.ts       # line art -> region map
│  │  ├─ history.ts              # undo/redo
│  │  ├─ stickers.ts
│  │  └─ export.ts               # flatten to PNG
│  ├─ photo/
│  │  ├─ capture.tsx             # file inputs, crop UI, level picker
│  │  ├─ pipeline.worker.ts      # photo -> regions, outlines, palette, numbers
│  │  ├─ quantize.ts             # k-means in Lab color space
│  │  ├─ regions.ts              # labeling, small-region merge (union-find)
│  │  ├─ labels.ts               # number placement (distance transform)
│  │  ├─ quality.ts              # dark / blur checks
│  │  └─ pbn.ts                  # paint-by-numbers progress and matching
│  ├─ themes/
│  │  ├─ schema.ts               # Zod schemas
│  │  ├─ loader.ts
│  │  └─ schedule.ts             # featured-theme logic
│  ├─ storage/
│  │  ├─ db.ts                   # IndexedDB setup and migrations
│  │  ├─ artworks.ts
│  │  └─ settings.ts
│  ├─ parent/                    # gate, settings, install help
│  ├─ audio/
│  ├─ ui/                        # shared kid-sized components
│  └─ styles/
└─ tests/
   ├─ unit/
   └─ e2e/
```

### 8.3 Rendering model

- **Working resolution.** Every page has a fixed working size: 2048 x 1536 (landscape) or 1536 x 2048 (portrait), set in page metadata. All drawing happens at this size. CSS scales the display. Rotation and resize change only the display scale.
- **Layers.** Paint and line art are separate `<canvas>` elements stacked with CSS. Line art draws once per page load. Stickers render in an SVG overlay so they stay crisp and easy to move.
- **Coordinate mapping.** Convert pointer coordinates from CSS px to working px using the canvas bounding rect and scale. Account for zoom and pan when FR-CANVAS-04 ships.
- **Memory.** On page exit, set canvas width and height to 0 and drop references to `ImageData` buffers.

### 8.4 Fill algorithm (region map)

We fill from a precomputed region map. This is faster and cleaner than a live flood fill on the composite image.

1. **Rasterize line art.** Draw the page SVG to an offscreen canvas at working resolution.
2. **Build the boundary mask.** A pixel is a boundary if alpha > 128 and luminance < 0.5.
3. **Close small gaps.** Dilate the mask by 1 px. This seals hairline gaps in the art.
4. **Label regions.** Run two-pass connected-component labeling (4-connectivity) over non-boundary pixels. Output: `Uint16Array` or `Uint32Array` region map, plus per-region bounding boxes and pixel counts.
5. **Run in a worker.** Steps 1 to 4 run in `regions.worker.ts`. Cache the result in memory per page and in IndexedDB keyed by `pageId@contentVersion`.
6. **Fill on tap.**
   - Look up the region ID at the tap point.
   - If the tap lands on a boundary pixel, search outward up to 8 px for the nearest region.
   - Loop only over the region's bounding box. Write the color into the paint layer `ImageData` for matching pixels.
   - Also color boundary pixels that touch the region (within 2 px). The line art layer covers them, so no white halo shows.
   - `putImageData` only the dirty rectangle.
7. **Background region.** The region touching the canvas edge is the background. It is fillable like any other region.

Target: label a 2048 x 1536 page in under 300 ms in the worker on the baseline iPad. Fill in under 100 ms.

### 8.5 Brush engine

- **Input.** Use Pointer Events on the paint canvas. Set `touch-action: none`. Call `setPointerCapture` on `pointerdown`.
- **Event density.** Use `getCoalescedEvents()` when available. Fall back to the single event.
- **Pressure.** Use `event.pressure` only when `pointerType === "pen"`. Touch and mouse use a fixed width.
- **Smoothing.** Quadratic curves through midpoints of sampled points.
- **Rendering per frame.** Collect points in the event handler. Draw in a `requestAnimationFrame` loop.
- **Crayon.** Stamp a grayscale grain texture tinted with the current color, spaced at 25% of brush width.
- **Sparkle.** Stamp the theme pattern image, rotated randomly per stamp.
- **Stay in the lines.** On `pointerdown`, find the start region. Draw the stroke to a scratch canvas. Composite it onto the paint layer through that region's mask (`destination-in`). Cache region masks per page as `ImageBitmap`s on first use.
- **Palm rejection.** If a `pen` pointer was seen in the last 5 s, ignore `touch` pointers for drawing. Touch still works for buttons. "Pencil-only" setting makes this permanent.

### 8.6 Theme manifest schema

`content/themes/<id>/theme.json`, validated with Zod at build and at runtime.

```json
{
  "schemaVersion": 1,
  "id": "halloween",
  "kind": "holiday",
  "name": "Halloween",
  "contentVersion": "2026.10.1",
  "priority": 50,
  "schedule": {
    "type": "fixed",
    "start": "10-01",
    "end": "10-31"
  },
  "skin": {
    "background": "skin/background.webp",
    "tile": "skin/tile.webp",
    "icon": "skin/icon.svg",
    "accent": "#FF7A1A",
    "accentText": "#1E1030",
    "paper": "#FFFFFF",
    "splashColor": "#2B1640"
  },
  "palette": [
    "#FF7A1A", "#FFB347", "#FFE066", "#7BD389",
    "#2E8B57", "#8E5CF7", "#5B2A86", "#1E1030",
    "#FFFFFF", "#B0B0B0", "#7A4A2A", "#FF5C8A"
  ],
  "pages": [
    {
      "id": "pumpkin-patch",
      "file": "pages/pumpkin-patch.svg",
      "difficulty": 1,
      "orientation": "landscape",
      "regionCount": 14,
      "alt": "Three smiling pumpkins in a patch"
    }
  ],
  "stickers": [
    { "id": "bat", "file": "stickers/bat.svg", "alt": "Friendly bat" }
  ],
  "sparklePattern": "patterns/sparkle.png",
  "sounds": {
    "fill": "sounds/pop.m4a",
    "done": "sounds/done.m4a"
  }
}
```

`kind` is `"holiday"` or `"collection"`. Collections omit `schedule`. Every page may also carry `"addedOn": "YYYY-MM-DD"` (for the "new" badge) and `"mode": "outline" | "pbn"`. A `pbn` page points to a prebuilt data file instead of an SVG (see 8.12).

Schedule types:
- `fixed`: same month-day window every year (`"start": "10-01"`).
- `byYear`: explicit windows per year for movable holidays.

```json
"schedule": {
  "type": "byYear",
  "windows": {
    "2027": { "start": "2027-MM-DD", "end": "2027-MM-DD" },
    "2028": { "start": "2028-MM-DD", "end": "2028-MM-DD" }
  }
}
```

- `computed` (P2): rule-based, such as `"rule": "nthWeekday", "month": 11, "weekday": 4, "n": 4, "leadDays": 10` for Thanksgiving.

The content team fills in `byYear` dates for Hanukkah, Easter, Lunar New Year, Diwali, and Eid each year. The validator fails the build if any `byYear` theme lacks a window for the next 12 months.

### 8.7 Featured theme logic

```
featuredTheme(today):
  candidates = themes where window(today.year) contains today (local date)
  handle windows that cross Dec 31 -> Jan 1
  if candidates is empty: return collections[weekNumber(today) mod collections.length]
  return candidate with highest priority, tie-break by earliest end date
```

Unit-test every launch theme against boundary dates.

### 8.8 Undo and redo

- Each action stores the minimum needed to reverse it:
  - Paint actions: dirty rectangle plus the "before" `ImageData` for that rectangle.
  - Sticker actions: the object operation (add, move, resize, delete) and prior state.
- Cap at 25 steps or 120 MB of stored pixels, whichever comes first. Drop the oldest.
- Redo stack clears on any new action.

### 8.9 Persistence schema (IndexedDB)

Database: `color-parade`, version 1.

| Store | Key | Fields |
|---|---|---|
| `artworks` | `id` (UUID) | `pageId`, `themeId`, `contentVersion`, `createdAt`, `updatedAt`, `paint` (PNG Blob at working res), `stickers` (array), `thumb` (WebP Blob, 400 px), `done` (bool) |
| `settings` | `key` | `value` |
| `regionCache` | `pageId@contentVersion` | `regionMap` (compressed), `bboxes` |
| `photoPages` | `id` (UUID) | `createdAt`, `level`, `orientation`, `regionMap` (compressed), `outline` (PNG Blob), `palette` (array of colors), `targets` (region ID to palette index), `labels` (number positions and sizes), `photo` (JPEG Blob, max 1024 px, optional) |
| `favorites` | `pageId` | `addedAt` |

A Photo Magic artwork is an `artworks` record whose `pageId` is `photo:<photoPages.id>`. It also stores `pbnMode` and `matchedCount`.

- Request `navigator.storage.persist()` after the first saved artwork.
- Check `navigator.storage.estimate()` for the Parent Corner storage meter.
- Write paint PNGs with `canvas.convertToBlob` or `toBlob` off the main interaction path.
- Version and migrate the schema in `db.ts`.

The UUID is a local record key only. It never leaves the device.

### 8.10 Service worker strategy

| Asset | Strategy |
|---|---|
| App shell (HTML, JS, CSS, icons, fonts) | Precache at install |
| `content/themes/index.json` | Stale-while-revalidate |
| Featured theme assets | Precache after first load |
| Other theme assets | Cache-first, fetched on first open |
| "Download all" | Fetch and cache every theme listed in `index.json` |

- Bump `contentVersion` to invalidate a theme's cache.
- Never call `skipWaiting` while the canvas screen is open. Apply updates on next cold launch.
- Keep the full content library under 100 MB. Monitor with `storage.estimate()`.

### 8.11 Web app manifest

```json
{
  "name": "Color Parade",
  "short_name": "Color Parade",
  "display": "standalone",
  "orientation": "any",
  "start_url": "/",
  "scope": "/",
  "background_color": "#FFFFFF",
  "theme_color": "#FFFFFF",
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "/icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
```

Also include `<link rel="apple-touch-icon" href="/icons/apple-touch-icon-180.png">`. Safari uses it for the Home Screen icon.

### 8.12 Photo Magic pipeline

All steps run in `pipeline.worker.ts` on an `OffscreenCanvas` or raw pixel buffers. Write it in plain TypeScript with typed arrays. Do not pull in OpenCV.js (it adds megabytes and slows the first load). If profiling shows a step is too slow, port that step to a small WebAssembly module.

**Inputs:** cropped image, level settings from FR-PHOTO-03, orientation.

**Working size:** 1600 x 1200 (or 1200 x 1600). Smaller than outline pages because photo pages have more shapes and need speed.

**Steps:**

1. **Decode and normalize.** `createImageBitmap` with `imageOrientation: "from-image"` so iPad photos are upright. Draw to working size. This also drops EXIF.
2. **Quality check.** Mean luminance under 0.15 means "too dark." Variance of the Laplacian below a tuned threshold means "too blurry." Either one triggers the retake screen from FR-PHOTO-10, with a "use it anyway" option.
3. **Simplify.** Downscale by 2, apply 2 to 3 passes of a 5 x 5 median filter (or a fast bilateral approximation), then upscale. This flattens texture and noise so shapes come out clean.
4. **Convert to Lab color.** Perceptual distance makes the color groups look right to people.
5. **Quantize.** K-means with k = level colors. Seed with k-means++. Train on a random sample of 20,000 pixels for at most 12 iterations. Then assign every pixel to its nearest center.
6. **Make colors kid-friendly.** Nudge each center slightly toward higher saturation. Keep at least a minimum Lab distance between any two colors so swatches are easy to tell apart. Merge centers that are too close.
7. **Label regions.** Connected components (4-connectivity) over the quantized image. Each region gets its palette index.
8. **Merge small regions.** Use union-find. Any region below the level's smallest shape size merges into the neighbor it shares the longest border with. Repeat until no small regions remain. Also merge long thin slivers (area to perimeter ratio below a threshold).
9. **Smooth edges (optional).** A 3 x 3 majority filter on the label map, run twice, removes jagged stair steps. Re-run step 8 after.
10. **Draw outlines.** A pixel is an outline pixel if any 4-neighbor has a different region ID. Draw outlines in dark gray (#3A3A3A) at 2 working px. Save as the line art layer.
11. **Place numbers.** For each region, run a distance transform inside the region and pick the pixel farthest from any edge. Font size = clamp(distance x 1.2, 14 px, 48 px). If the max distance is under 7 px, place a small dot instead of a number.
12. **Package.** Return the region map, outline bitmap, palette, region-to-palette targets, label positions, and shape count.

**Reuse with the coloring engine:** The output region map plugs straight into the fill system from 8.4. The labeling step from 8.4 is skipped for photo pages.

**Paint-by-numbers progress:** On each fill, compare the fill color to the region's target palette color. On each brush stroke, sample the touched regions and count matching pixels (incremental, dirty-rect only). A region counts as done at 90% match.

**Outline-only style (FR-PHOTO-07):** Grayscale, light blur, Canny-style edge detection, thin the edges, drop edge fragments under 40 px, then thicken to 4 px. Run the standard region labeler from 8.4 on the result.

**Build-time reuse:** `scripts/build-pbn-samples.ts` runs the same pipeline in Node on licensed photos. It writes the packaged output to `content/themes/<collection>/pbn/<page>.bin` for Library pbn pages and the sample gallery.

**Determinism:** Seed the k-means random number generator from a hash of the image so "Try again" at the same level gives the same result. Changing the level gives a new result.

---

## 9. iPad Implementation Checklist

Treat each item as a P0 requirement.

**Viewport and gestures**
- [ ] `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`
- [ ] Safari ignores `user-scalable=no`. Block page pinch-zoom by calling `preventDefault()` on `gesturestart`, `gesturechange`, and `gestureend` at the document level.
- [ ] `touch-action: none` on the canvas stack. `touch-action: manipulation` on all buttons (kills double-tap zoom).
- [ ] `user-select: none`, `-webkit-user-select: none`, `-webkit-touch-callout: none` on the whole app.
- [ ] `overscroll-behavior: none` on `html` and `body`. Body never scrolls on the canvas screen.
- [ ] Use `100dvh` for full-height layouts. Pad with `env(safe-area-inset-*)`.

**Input**
- [ ] Pointer Events only on the canvas. No mixed touch and mouse handlers.
- [ ] Handle `pointercancel` as stroke end.
- [ ] Test Apple Pencil and finger in the same session. Pencil contact can block touch input until lifted. Do not depend on simultaneous pen and touch.
- [ ] Test with a Magic Keyboard trackpad. Pointer type `mouse` must draw too.

**Lifecycle**
- [ ] Save on `visibilitychange` to `hidden` and on `pagehide`.
- [ ] On resume, re-create canvases if Safari discarded them. Restore from IndexedDB.
- [ ] Detect standalone mode with `matchMedia('(display-mode: standalone)')` and `navigator.standalone`.

**Audio**
- [ ] Create the `AudioContext` on the first user tap. Resume it on every `visibilitychange` to visible.
- [ ] Use AAC (`.m4a`) for sound files.

**Memory and performance**
- [ ] One active page in memory at a time.
- [ ] Free canvases on exit (width and height to 0).
- [ ] Decode images with `createImageBitmap` off the main thread where possible.

**Photo Magic**
- [ ] Test `capture="environment"` in a Safari tab and in the Home Screen app. Confirm the camera opens and returns a file in both.
- [ ] Test HEIC photos from the photo library. Safari hands back a decodable image, but confirm on device.
- [ ] Decode large photos (48 MP) with `createImageBitmap` and resize immediately. Never keep the full-size bitmap.
- [ ] Confirm the camera still opens with the Permissions-Policy header in 13.3. The file input uses the system camera, not `getUserMedia`, so `camera=()` should not block it. Verify on a real device.

**Multitasking**
- [ ] Layout works in Split View and Slide Over widths down to 320 px. Below 600 px, collapse the palette into a pop-up.

---

## 10. Content and Asset Pipeline

### 10.1 Line art spec (SVG)

- ViewBox matches the working resolution (2048 x 1536 or 1536 x 2048).
- Black (#000000) strokes only. No fills except black.
- Stroke width: 10 to 14 working px for Easy, 7 to 10 for Medium, 5 to 7 for Detailed.
- All regions meant to be colored are fully closed. No gaps wider than 1 px.
- No text in the art.
- No embedded raster images. No external references.
- File size under 150 KB per page after SVGO.

### 10.2 Sticker spec

- SVG, full color, max 60 KB each.
- Square viewBox, 512 x 512.
- Clear silhouette that reads at 64 px.

### 10.3 Content validator (`scripts/validate-content.ts`)

Runs in CI. Fails the build on any error.

1. Validate every `theme.json` against the Zod schema.
2. Check every referenced file exists.
3. Check every SVG for disallowed elements (`<script>`, `<foreignObject>`, `<image>`, external `href`, event attributes).
4. Rasterize each page at working resolution and run the region labeler.
   - Region count must fall in the difficulty's range.
   - The declared `regionCount` must match within 10%.
   - Flag any non-background region larger than 40% of the canvas. This usually means a leak through a gap.
5. Check each schedule has a valid window for the next 12 months.
6. Report total size per theme. Warn above 8 MB.

### 10.4 Thumbnails

`scripts/build-thumbs.ts` renders 400 px WebP thumbnails for every page at build time.

### 10.5 Placeholder content

`scripts/gen-placeholder-pages.ts` generates simple geometric SVG pages (circles, stars, houses) per theme so the full app can be built and tested before final art arrives.

### 10.6 Art sourcing

Choose one per theme: commission an illustrator, use licensed stock line art, or generate and then hand-clean vectors. Any AI-assisted art must be vectorized, cleaned to spec, and checked for resemblance to existing characters. Keep a license record per asset in `content/LICENSES.md`.

---

## 11. Performance Budgets

Measured on iPad 10th gen, Safari, cold cache unless noted.

| Metric | Budget |
|---|---|
| First load, app shell (gzip) | Under 250 KB JS, under 50 KB CSS |
| Time to interactive, first visit on 4G | Under 3 s |
| Time to interactive, Home Screen launch, warm | Under 1 s |
| Theme open (cached) | Under 300 ms |
| Page open, including region map (uncached) | Under 800 ms |
| Page open (region map cached) | Under 300 ms |
| Tap-to-fill | Under 100 ms |
| Brush input latency | One frame (16 ms at 60 Hz) |
| Autosave write | Off main thread, no dropped frames |
| Peak memory on canvas screen | Under 300 MB |
| Photo Magic conversion, Medium | Under 5 s |
| Photo Magic conversion, Tricky | Under 8 s |
| Peak memory during photo conversion | Under 350 MB |
| Photo Magic code (lazy-loaded chunk, gzip) | Under 60 KB |
| Full Library content (all collections) | Under 120 MB |

---

## 12. Accessibility

- Every kid control has an icon, an `aria-label`, and a 64 px target.
- Color swatches carry names in `aria-label` ("Pumpkin orange").
- Honor `prefers-reduced-motion`. Replace animations with fades.
- Contrast for parent-facing text meets WCAG 2.2 AA.
- VoiceOver can reach every control in a logical order.
- Left-handed layout mirrors the toolbar.
- No time limits on any kid task.
- No flashing content faster than 3 times per second.

---

## 13. Privacy, Safety, and Security

### 13.1 Privacy posture

- No accounts, names, emails, photos, voice, or location.
- No analytics SDKs, ad SDKs, or third-party scripts of any kind.
- No cookies. No persistent identifiers sent off the device.
- Artwork and settings live only in the iPad's browser storage.
- Photos taken in Photo Magic are processed and stored only on the iPad. They are never uploaded. EXIF data (including location) is stripped on import.
- No external links reachable by a child. Any outbound link sits behind the parent gate.

### 13.2 COPPA

The app targets children under 13, so COPPA applies to anything it collects. The FTC amended the COPPA Rule in 2025, and the compliance deadline was April 22, 2026. Our design avoids collecting personal information entirely, which keeps us out of the consent and notice requirements. Two traps to avoid:

1. Persistent identifiers (including IP addresses and device IDs) count as personal information. Configure the static host to disable or truncate IP logging, or confirm its default retention in writing.
2. Adding any analytics, crash reporting, or cloud sync later changes the analysis. Each needs a fresh COPPA review before it ships.
3. Photos can show a child's face, which COPPA treats as personal information if an operator collects it. Photo Magic stays clear of this only because photos never leave the device. Any future feature that uploads a photo (cloud processing, sharing, AI generation) needs parental consent and a full review first. The network assertion test in 15.2 must cover the Photo Magic flow.

Get a privacy attorney to review the privacy page and hosting setup before launch. This PRD is not legal advice.

### 13.3 Security headers (`public/_headers`)

```
/*
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' blob: data:; media-src 'self'; font-src 'self'; connect-src 'self'; worker-src 'self' blob:; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'
  Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()
  Cross-Origin-Opener-Policy: same-origin
```

Notes:
- If a library needs inline styles, prefer moving them to CSS files over adding `'unsafe-inline'`.
- Serve SVG content from the same origin. Sanitize at build (see 10.3). Render page SVGs to canvas, never inject them as raw HTML.

### 13.4 Supply chain

- Pin dependency versions with a lockfile.
- Enable Dependabot or Renovate.
- Run `npm audit --audit-level=high` in CI.
- Keep runtime dependencies to the short list in 8.1.

---

## 14. Measurement

v1 ships with no analytics. We measure success through:

- Moderated play tests with 6 to 10 kids across both age bands.
- A short parent survey shared directly (outside the app).
- Static host request counts for theme JSON files (aggregate, no IP retention) as a rough signal of theme popularity.

Success targets for play tests:
| Metric | Target |
|---|---|
| Kids 3 to 5 who finish a page unaided | 80% |
| Kids 6 to 8 who use 3+ tools on one page | 70% |
| Accidental exits from the canvas per session | Under 1 |
| Parents who install to Home Screen after seeing the guide | 60% |

---

## 15. Testing Plan

### 15.1 Unit (Vitest)

- Region labeling on synthetic masks (known region counts, gaps, edge-touching background).
- Fill correctness and halo coverage.
- History caps and redo clearing.
- Featured theme logic across all boundaries, including the Dec 31 to Jan 1 crossover.
- Theme schema validation (good and bad fixtures).
- Storage migrations.
- Photo pipeline on a fixed set of test photos (pet, face, landscape, low light, busy pattern, nearly blank):
  - Shape count falls in the level's range.
  - No region is smaller than the level's minimum after merging.
  - Palette colors stay at least the minimum Lab distance apart.
  - Every region has a number or a dot, and no label crosses an outline.
  - Same image and level give the same output (determinism).
- Paint-by-numbers progress for fills, partial brush coverage, and undo.

### 15.2 End to end (Playwright, WebKit)

Use Playwright's iPad device descriptors with `hasTouch: true`, both orientations.

- Launch, pick featured theme, pick page, fill three regions, undo, redo, Done, see artwork in gallery.
- Reload mid-session and confirm the artwork restores.
- Offline mode: load once, go offline, relaunch, color a cached page.
- Parent gate: wrong answers lock, right answer opens.
- Confirm no requests leave the origin (assert on all network requests).
- Photo Magic: upload a test photo through the file input, pick Medium, make the page, fill every shape with the right color, and see the reveal. Assert zero network requests during the whole flow.
- Library: open each collection, open a random page, use Surprise me and Favorites.

### 15.3 Manual device testing

Run before every release on real hardware:

| Device | OS | Browser modes |
|---|---|---|
| iPad (10th or 11th gen) | Latest iPadOS 26 | Safari tab, Home Screen app |
| iPad mini | iPadOS 18 | Safari tab, Home Screen app |
| iPad Pro + Apple Pencil | Latest iPadOS 26 | Home Screen app, Chrome |
| Any iPad | iPadOS 17 | Safari tab |

Manual script: Pencil pressure, palm rest while drawing, rotate mid-stroke, Split View, background for 10 minutes and resume, low storage behavior, sound after resume.

Photo Magic manual script: take 10 real photos (pet, sibling, toy, food, outdoors, indoors at night, a kid's drawing). Check conversion time, page quality at each level, retake prompts for dark and blurry shots, and memory on the iPad mini.

---

## 16. Build Plan for Claude Code

Each phase ends with a working, deployable app. Do not start a phase until the previous exit criteria pass.

### Phase 0: Scaffold
- Vite + React + TS strict, ESLint, Prettier, Vitest, Playwright.
- `vite-plugin-pwa` with manifest and icons.
- `_headers` file with the CSP in 13.3.
- CI: lint, typecheck, unit tests, build.
- Deploy a preview to the static host.
- **Exit:** Blank app installs to an iPad Home Screen and opens full screen.

### Phase 1: Canvas core
- Layer stack, sizing, orientation handling.
- Region worker and Fill tool.
- Marker brush with pressure.
- Undo and redo.
- Three placeholder pages from `gen-placeholder-pages.ts`.
- All iPad gesture blocking from Section 9.
- **Exit:** Fill under 100 ms and smooth strokes on a real iPad. No page zoom or scroll.

### Phase 2: Theme system
- Zod schema, loader, featured-theme logic with tests.
- Home, Page Picker, theme skinning.
- Two placeholder holiday themes plus two placeholder Library collections.
- **Exit:** Changing the device date changes the featured theme. Adding a theme folder needs no code change.

### Phase 3: Persistence and gallery
- IndexedDB layer, autosave, resume, My Art, delete.
- `storage.persist()` request.
- **Exit:** Force-quit mid-page loses at most one action.

### Phase 4: Full toolset
- Crayon and Sparkle brushes, sizes, eraser, Stay in the lines, palette and extra colors, clear page, stickers.
- Sounds and audio unlock.
- **Exit:** All P0 and P1 tool requirements pass on device.

### Phase 5: Parent corner
- Parent gate, settings, install guide, privacy page, storage meter, reset.
- Share and print flow.
- **Exit:** A 4-year-old cannot pass the gate in a play test. A parent can export a PNG to Photos.

### Phase 6: Offline
- Service worker caching per 8.10, "Download all," update flow.
- **Exit:** Airplane mode test passes on the Home Screen app.

### Phase 7: Content and Library
- `validate-content.ts` and `build-thumbs.ts` in CI.
- Load the launch holiday themes and the 13 Library collections with final art.
- Library row, Surprise me, Favorites, "new" badges.
- **Exit:** Validator passes for every theme and collection. 166+ Library pages live. Total content under 120 MB.

### Phase 8: Photo Magic
- Capture, crop, and level picker screens.
- `pipeline.worker.ts` with quantize, region merge, outlines, and number placement. Lazy-load the chunk.
- Paint-by-numbers mode: numbered palette, matching modes, progress, helper glow, reveal.
- Free coloring and outline-only styles.
- Photo quality checks and retake screen.
- Parent toggle and "keep photo" setting.
- `build-pbn-samples.ts` and the 6-page sample gallery.
- **Exit:** Medium conversion under 5 s on the baseline iPad. A 6-year-old completes an Easy photo page in a play test. Network test shows zero requests in the whole flow.

### Phase 9: Hardening
- Performance budgets checked on the baseline iPad.
- Accessibility pass with VoiceOver.
- Network assertion test (no off-origin requests).
- Security header check with a header scanner.
- Kid play tests.
- **Exit:** All P0 requirements pass. No open P0 bugs.

---

## 17. Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Safari clears storage for a site used only in a tab | Kids lose art | Coach Home Screen install. Request persistent storage. Offer PNG export. |
| Canvas memory crash on older iPads | App reloads mid-page | Cap working resolution. One page in memory. Free canvases on exit. Autosave each action. |
| Gaps in line art cause fills to leak | Frustrating fills | 1 px dilation. Validator checks region sizes. Art spec enforces closed shapes. |
| Kids exit the app by accident | Lost focus, not lost work | No edge controls that leave the canvas. Recommend Guided Access in the parent guide. |
| Movable holiday dates go stale | Wrong featured theme | `byYear` windows with a CI check for the next 12 months. |
| Cultural missteps in holiday art | Reputation | Cultural review before each religious or cultural theme ships. |
| Future feature adds data collection | COPPA exposure | Mandatory privacy review gate for any network feature. |
| Photo Magic pages look muddy or unrecognizable | Kids lose interest | Simplify step, kid-friendly color nudging, level-based shape limits, preview with "Try again." Tune on a fixed test photo set. |
| Photo conversion too slow or crashes on older iPads | Frozen or reloaded app | Fixed working size, worker thread, sampled k-means, release the full-size bitmap right away. Port hot steps to WebAssembly if needed. |
| Kids photograph people or private spaces | Privacy concern for parents | On-device only, EXIF stripped, optional photo copy, parent toggle, clear privacy page. |
| Tricky pages have shapes too small for fingers | Frustration | Minimum shape size per level, dots for tiny shapes, helper glow, pinch zoom. |
| Library art volume (166+ pages) delays launch | Schedule slip | Launch with placeholder-free collections first. Ship the rest in monthly drops. |

---

## 18. Open Questions

1. Final product name and domain.
2. Who produces the art: illustrator, stock license, or in-house?
3. Is this free forever, or will a paid theme pack come later? (Payment changes the parent gate and privacy design.)
4. Do we need multiple kid profiles on one iPad in v1? Suggestion: P2, with avatar-only profiles stored locally.
5. Languages beyond English for parent-facing text?
6. Should outline Library pages also get a paint-by-numbers version? Suggestion: P2, using the build-time pipeline.
7. Should Photo Magic sit behind the parent gate, or stay open to kids? Current draft: open to kids, with a parent toggle to turn it off.
8. Should the reveal blend in the original photo? Some parents may prefer the child's coloring stand alone. Current draft: yes, with a setting.

---

## Appendix A: Starter `CLAUDE.md` for the repo

```markdown
# Color Parade

Kids holiday coloring web app. iPad Safari first. Static site. No backend.

## Rules
- Read PRD.md before any feature work. Requirement IDs (FR-xxx) are the source of truth.
- Never add a network call, analytics, or third-party script. No off-origin requests, ever.
- Photos never leave the device. Photo Magic runs only in pipeline.worker.ts. No OpenCV.js.
- Never add theme-specific code. Themes are data in content/themes/.
- All canvas work happens at the page working resolution. CSS handles display scale.
- Pointer Events only on the canvas.
- Keep runtime dependencies to: react, react-dom, zustand, idb, zod.
- Every new algorithm gets a Vitest test.

## Commands
- npm run dev            # local dev server
- npm run build          # production build
- npm run test           # unit tests
- npm run e2e            # Playwright WebKit iPad tests
- npm run validate       # content validator
- npm run thumbs         # build page thumbnails

## Testing on a real iPad
- Run `npm run dev -- --host` and open the LAN URL in iPad Safari.
- For Home Screen testing, deploy a preview to the static host (service workers need HTTPS).
```

## Appendix B: Page metadata example

```json
{
  "id": "gingerbread-house",
  "file": "pages/gingerbread-house.svg",
  "difficulty": 2,
  "orientation": "portrait",
  "regionCount": 42,
  "alt": "A gingerbread house with candy on the roof"
}
```

## Appendix C: Glossary

| Term | Meaning |
|---|---|
| Region map | Array that labels every pixel with the ID of the closed shape it belongs to |
| Working resolution | Fixed pixel size of a page's drawing surface, independent of screen size |
| Parent gate | A challenge that adults pass easily and pre-readers cannot |
| Standalone mode | The app running from the Home Screen with no browser UI |
| Theme window | The date range when a theme is featured on Home |
| Collection | A year-round Library group of pages, with no date window |
| Photo Magic | The feature that turns a photo into a coloring page on the device |
| Paint by numbers (PBN) | Page where each shape has a number that matches a palette color |
| Quantization | Reducing a photo to a small set of colors |
| Distance transform | Map of each pixel's distance to the nearest edge, used to place numbers |
