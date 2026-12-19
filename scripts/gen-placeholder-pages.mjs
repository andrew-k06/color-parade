#!/usr/bin/env node
// Content orchestrator. Themes with a module in scripts/gen/themes/<id>.mjs
// are built from hand-authored scenes (the quality bar); the rest fall back to
// the legacy generator until they are ported. See scripts/gen/THEME_AUTHORING.md.

import { mkdirSync, writeFileSync, rmSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { pageSvg, estimateRegions, interleave, coverage, rngFor } from './gen/lib.mjs'
import { THEMES, THEME_GEN, GENERIC, buildThemePages as buildLegacyPages, stickerSvg } from './gen/legacy.mjs'

// Theme modules are discovered dynamically so adding a theme never requires
// touching this orchestrator (authors own only their scripts/gen/themes/<id>.mjs).
const themesDir = join(dirname(fileURLToPath(import.meta.url)), 'gen', 'themes')
const MODULES = {}
for (const f of readdirSync(themesDir).filter((f) => f.endsWith('.mjs'))) {
  const mod = (await import(pathToFileURL(join(themesDir, f)).href)).default
  MODULES[mod.id] = mod
}

// --themes=a,b,c builds only those themes (and leaves the others' output
// untouched) so parallel authoring runs cannot clobber each other.
const onlyArg = process.argv.find((a) => a.startsWith('--themes='))
const only = onlyArg ? new Set(onlyArg.slice('--themes='.length).split(',')) : null

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(ROOT, 'public', 'content', 'themes')

const VARIANTS_PER_SCENE = 7
const GEO_PAGES = 18 // <= 20% of a module theme's pages
const GEO_FAMILIES = ['mandala', 'burst', 'patchwork', 'bands']
const MIN_COVERAGE = 0.55

const sceneStats = {} // themeId -> sceneId -> {min,max} regions

function buildModulePages(mod) {
  const pages = []
  for (const scene of mod.scenes) {
    for (let v = 0; v < VARIANTS_PER_SCENE; v++) {
      const d = [1, 2, 3][v % 3]
      const rng = rngFor(mod.id, scene.id, String(v))
      const res = scene.build(rng, d, v)
      const cov = coverage(res.boxes)
      if (cov < MIN_COVERAGE)
        throw new Error(`coverage ${(cov * 100).toFixed(1)}% < 55% on ${mod.id}/${scene.id}-${v + 1} (d${d})`)
      pages.push({ id: `${scene.id}-${String(v + 1).padStart(2, '0')}`, els: res.els, d, alt: res.alt, group: scene.id })
    }
  }
  const cfg = THEME_GEN[mod.id]
  for (let i = 0; i < GEO_PAGES; i++) {
    const family = GEO_FAMILIES[i % GEO_FAMILIES.length]
    const d = [1, 2, 3][i % 3]
    const rng = rngFor(mod.id, 'geo-' + family, String(i))
    const res = GENERIC[family](cfg, rng, d)
    pages.push({ id: `geo-${family}-${String(i + 1).padStart(2, '0')}`, els: res.els, d, alt: res.alt, group: 'geo-' + family })
  }
  return pages
}

if (!only) rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT, { recursive: true })

let pageCount = 0
const ids = []
const counts = {}
for (const t of THEMES) {
  ids.push(t.id)
  if (only && !only.has(t.id)) continue
  const dir = join(OUT, t.id)
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(join(dir, 'pages'), { recursive: true })
  mkdirSync(join(dir, 'stickers'), { recursive: true })
  const mod = MODULES[t.id]
  let pages = mod ? buildModulePages(mod) : buildLegacyPages(t.id)
  // round-robin so variants of one scene never sit next to each other
  pages = interleave(pages, (p) => p.group ?? p.id.replace(/-\d+$/, ''))
  const byD = { 1: 0, 2: 0, 3: 0 }
  const pageDefs = []
  for (const p of pages) {
    writeFileSync(join(dir, 'pages', `${p.id}.svg`), pageSvg(p.els, p.d))
    byD[p.d]++
    const regions = estimateRegions(p.els)
    if (mod) {
      const g = p.group ?? p.id
      const st = ((sceneStats[t.id] ??= {})[g] ??= { min: Infinity, max: 0 })
      st.min = Math.min(st.min, regions)
      st.max = Math.max(st.max, regions)
    }
    pageDefs.push({
      id: p.id,
      file: `pages/${p.id}.svg`,
      difficulty: p.d,
      orientation: 'landscape',
      regionCount: regions,
      alt: p.alt,
      addedOn: '2026-12-19',
    })
    pageCount++
  }
  const stickerDefs = []
  for (const [sid, body] of t.stickers) {
    writeFileSync(join(dir, 'stickers', `${sid}.svg`), stickerSvg(body))
    stickerDefs.push({ id: sid, file: `stickers/${sid}.svg`, alt: sid })
  }
  const manifest = {
    schemaVersion: 1,
    id: t.id,
    kind: t.kind,
    name: t.name,
    contentVersion: mod?.contentVersion ?? '2026.12.2',
    priority: t.priority,
    ...(t.schedule ? { schedule: t.schedule } : {}),
    skin: t.skin,
    palette: t.palette,
    pages: pageDefs,
    stickers: stickerDefs,
  }
  writeFileSync(join(dir, 'theme.json'), JSON.stringify(manifest, null, 2))
  counts[t.id] = { total: pages.length, easy: byD[1], medium: byD[2], detailed: byD[3], scenes: !!mod }
}

writeFileSync(join(OUT, 'index.json'), JSON.stringify({ themes: ids }, null, 2))
console.log(`Generated ${ids.length} themes, ${pageCount} pages -> ${OUT}`)
for (const [id, c] of Object.entries(counts))
  console.log(`  ${id}: ${c.total} pages (E${c.easy}/M${c.medium}/D${c.detailed})${c.scenes ? ' [scene module]' : ' [legacy]'}`)
for (const [themeId, scenes] of Object.entries(sceneStats)) {
  console.log(`Region-count ranges for ${themeId}:`)
  for (const [sid, st] of Object.entries(scenes)) console.log(`  ${sid}: ${st.min}-${st.max}`)
}
