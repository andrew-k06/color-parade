#!/usr/bin/env node
// Content validator (PRD 10.3, placeholder-content subset). Exits 1 on any error.

import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const THEMES_DIR = join(ROOT, 'public', 'content', 'themes')

const errors = []
const err = (m) => errors.push(m)

const BAD_SVG = [/<script/i, /<foreignObject/i, /<image/i, /\son[a-z]+\s*=/i, /href\s*=\s*["']\s*https?:/i]

function checkSvg(path, maxBytes) {
  const size = statSync(path).size
  if (maxBytes && size > maxBytes) err(`${path}: ${size} bytes exceeds ${maxBytes}`)
  const text = readFileSync(path, 'utf8')
  for (const re of BAD_SVG) if (re.test(text)) err(`${path}: disallowed content matching ${re}`)
}

if (!existsSync(THEMES_DIR)) {
  console.error('No content directory. Run: npm run gen:content')
  process.exit(1)
}

const index = JSON.parse(readFileSync(join(THEMES_DIR, 'index.json'), 'utf8'))
if (!Array.isArray(index.themes) || index.themes.length === 0) err('index.json: themes must be a non-empty array')

const onDisk = readdirSync(THEMES_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
for (const id of index.themes) if (!onDisk.includes(id)) err(`index.json lists missing theme folder: ${id}`)
for (const id of onDisk) if (!index.themes.includes(id)) err(`theme folder not in index.json: ${id}`)

let totalBytes = 0
for (const id of index.themes) {
  const dir = join(THEMES_DIR, id)
  const manifestPath = join(dir, 'theme.json')
  if (!existsSync(manifestPath)) {
    err(`${id}: missing theme.json`)
    continue
  }
  let t
  try {
    t = JSON.parse(readFileSync(manifestPath, 'utf8'))
  } catch (e) {
    err(`${id}/theme.json: invalid JSON (${e.message})`)
    continue
  }
  for (const field of ['id', 'kind', 'name', 'contentVersion', 'priority', 'skin', 'palette', 'pages', 'stickers'])
    if (t[field] === undefined) err(`${id}: theme.json missing "${field}"`)
  if (t.id !== id) err(`${id}: manifest id "${t.id}" does not match folder`)
  if (t.kind === 'holiday' && !t.schedule) err(`${id}: holiday theme needs a schedule`)
  if (t.kind === 'collection' && t.schedule) err(`${id}: collection must not have a schedule`)
  if (t.kind === 'holiday' && t.schedule?.type === 'byYear') {
    // every byYear theme needs a window covering some date in the next 12 months
    const now = new Date()
    // ~13 months: movable holidays can fall slightly later next year (e.g. Hanukkah)
    const horizon = new Date(now.getTime() + 400 * 86400000)
    const ok = Object.values(t.schedule.windows ?? {}).some((w) => {
      const end = new Date(w.end)
      return end >= now && new Date(w.start) <= horizon
    })
    if (!ok) err(`${id}: byYear schedule has no window inside the next 12 months`)
  }
  for (const p of t.pages ?? []) {
    const f = join(dir, p.file)
    if (!existsSync(f)) err(`${id}: missing page file ${p.file}`)
    else {
      if (p.file.endsWith('.svg')) {
        checkSvg(f, 150 * 1024)
      } else {
        // raster pages (real illustrated art): size cap only
        const size = statSync(f).size
        if (size > 600 * 1024) err(`${f}: ${size} bytes exceeds ${600 * 1024}`)
      }
      totalBytes += statSync(f).size
    }
  }
  for (const s of t.stickers ?? []) {
    const f = join(dir, s.file)
    if (!existsSync(f)) err(`${id}: missing sticker file ${s.file}`)
    else {
      checkSvg(f)
      totalBytes += statSync(f).size
    }
  }
}

if (errors.length) {
  console.error(`Content validation FAILED (${errors.length} error${errors.length > 1 ? 's' : ''}):`)
  for (const e of errors) console.error('  - ' + e)
  process.exit(1)
}
console.log(`Content OK: ${index.themes.length} themes, ${(totalBytes / 1024).toFixed(0)} KB of pages+stickers`)
