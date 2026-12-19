# Theme Authoring Guide

How to author a scene module for one theme (`scripts/gen/themes/<themeId>.mjs`).
Winter (`winter-holidays.mjs`) and dinosaurs (`dinosaurs.mjs`) are the exemplars —
read them before writing yours. The orchestrator (`scripts/gen-placeholder-pages.mjs`)
picks up a module automatically once it is imported there; themes without modules
fall back to the legacy generator.

## Module interface

```js
export default {
  id: '<themeId>',             // must match the folder/THEMES entry in legacy.mjs
  contentVersion: '2026.12.3', // bump when pages change
  geoMotifs: ['star', ...],    // motif keys for the <=20% geometric filler pages
  scenes: [ { id: 'scene-name', build(rng, d, v) => ({ els, boxes, alt }) }, ... ],
}
```

- 12–14 scenes per theme. The orchestrator makes 7 variants per scene
  (`v = 0..6`, difficulty `d = [1,2,3][v % 3]`) plus 18 geometric pages
  (mandala/burst/patchwork/bands from legacy) → 102 pages, E42/M30/D30.
- `build` must be **deterministic**: use only the passed `rng` (seeded per
  theme/scene/variant) and `v`. Never `Math.random()` or `Date`.
- Return `{ els, boxes, alt }` — easiest via `const ctx = makeCtx()` and
  `add(ctx, elements, [x, y, w, h])`, then `return { ...ctx, alt }`.
- Coverage: the union of your boxes must be ≥ 55% of the canvas or the build
  throws. `sky()` and `ground()` register their bands automatically; register a
  box for every figure you place.

## lib.mjs API (import from `../lib.mjs`)

- Canvas: `W` 2048 × `H` 1536, landscape only.
- RNG: `ri(rng, min, max)`, `rf`, `pick`, `chance`, `shuffled`.
- Primitives: `C/E/R/P/POLY/LN/TRI` (white-filled, closed), `OPEN` (stroke-only
  path), `DOT` (black dot — eyes, buttons), `el(tag, attrs, children)`.
- Organic curves: `BLOB(pts)` smooth closed silhouette through points,
  `CURVE(pts)` smooth open line, `pmap(unitPts, x, y, s, flip)` to scale
  unit-space control points, `blobD/curveD` for raw path data, `spiralD` (smoke).
- Scene scaffolding: `sky(ctx, rng, {mode:'sun'|'moon'|'none', clouds, stars,
  snow, maxY})`, `hills(ctx, rng, horizonY, n)`, `ground(ctx, rng, gy)` (wavy
  full-width line; the strip below is colorable), `cloudEl`, `sunEl`, `moonEl`,
  `starEl`, `grassTuft`, `rockEl`, `fenceRun`, `flowerEl`.
- Tilings/trim: `halfDiscRow` (scallops, shingles), `triRow` (icicles, teeth).
- Emit helpers (orchestrator uses these; you rarely need them): `pageSvg`,
  `estimateRegions`, `interleave`, `coverage`.

## The quality bar (learned the hard way)

**Do**
- Compose ONE coherent picture with depth: sky band → background (hills,
  distant trees/buildings) → 2–4 midground subjects (overlap is good; white
  fills handle occlusion) → foreground strip (tufts, rocks, drifts, flowers).
- Make figures from explicit `P()` paths with `Q` curves for anything with
  anatomy (see `trex`, `cottage`, `kid`). `BLOB` is great for soft masses
  (bodies, bushes, mounds) but smooths sharp features away — don't fight it
  for jaws, frills, horns; hand-path those.
- Bury attachment bases: draw plates/spikes/frill/legs BEFORE the body so the
  body's white fill covers their bases — they read as attached.
- Draw figures facing right; mirror with
  `el('g', {transform: 'translate(2x 0) scale(-1 1)'}, body)`.
- Give every figure a face (eye `C`+`DOT`, brow/smile `OPEN` arc) and interior
  detail lines that END ON the outline (that subdivides regions — the point of
  a coloring book). Scale detail with `d`: Easy ≈ 10–25 regions, Medium 25–60,
  Detailed 60–150 (add pattern work: shingles, scale rows, snow dots, stripes).
- Everything stands ON the ground line. Foreground larger than background.
- Vary variants meaningfully: `v` drives day/night, mirror, element counts and
  swaps, extra characters — not just jitter.
- RENDER AND LOOK AT YOUR PAGES: `qlmanage -t -s 700 -o /tmp/preview
  public/content/themes/<id>/pages/<page>.svg` and inspect the PNG. Iterate
  until it reads like a coloring book page. This is the step that matters.

**Don't**
- No circle-stack animals, no floating parts (fronds must touch the trunk,
  arms the torso), no sliver-thin mounds, no giant empty foreground.
- Never let one open stroke cross another (scribble). Open strokes may only
  be interior detail or full-width horizon lines.
- No text, no raster images, black strokes only, white fills only (the app
  owns color), all colorable shapes closed. Page budget < 150 KB (typically
  2–8 KB).

## Workflow

1. Write the module; import it in `scripts/gen-placeholder-pages.mjs` MODULES.
2. `node scripts/gen-placeholder-pages.mjs` — fix any coverage throws; check
   the printed per-scene region ranges against the difficulty targets.
3. `node scripts/validate-content.mjs && npx vitest run tests/unit/content.test.ts`
4. Render a contact sheet (one variant per scene) and LOOK at it. Fix what
   reads wrong. Repeat until shippable.
