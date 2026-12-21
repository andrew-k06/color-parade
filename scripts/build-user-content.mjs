// Build app content from the real (hand-supplied) coloring pages.
// Letterboxes each PNG onto the app's working aspect (4:3 or 3:4) on white,
// recompresses, writes theme.json + index.json for the three live collections.
// Usage: node scripts/build-user-content.mjs <source-dir-with-pngs>
import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const SRC = process.argv[2]
if (!SRC || !existsSync(SRC)) {
  console.error('usage: node scripts/build-user-content.mjs <dir with black_and_white pngs>')
  process.exit(1)
}
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(ROOT, 'public', 'content', 'themes')

const CONTENT_VERSION = '2026.12.5'

// page registry: source file -> page def
const PAGES = [
  { src: '04_holiday_cabin_activity.png', id: 'holiday-cabin', theme: 'holiday-winter', d: 2, alt: 'A decorated holiday cabin with kids building a snowman, puzzles, and a snow globe to design' },
  { src: '05_elf_snowman_activity.png', id: 'elf-snowman', theme: 'holiday-winter', d: 2, alt: 'An elf and snowman winter activity scene' },
  { src: '06_holiday_skating_activity.png', id: 'holiday-skating', theme: 'holiday-winter', d: 2, alt: 'Ice skating holiday scene with activities' },
  { src: '07_winter_woodland.png', id: 'winter-woodland', theme: 'holiday-winter', d: 2, alt: 'Woodland animals in a snowy forest' },
  { src: '08_fox_reindeer_activity.png', id: 'fox-reindeer', theme: 'holiday-winter', d: 2, alt: 'A fox and reindeer in the winter woods' },
  { src: '09_winter_campfire_activity.png', id: 'winter-campfire', theme: 'holiday-winter', d: 2, alt: 'Friends warming up by a winter campfire' },
  { src: '12_gingerbread_activity.png', id: 'gingerbread', theme: 'holiday-winter', d: 2, alt: 'A gingerbread house scene with sweet treats' },
  { src: '10_puppy_kitten_activity.png', id: 'puppy-kitten', theme: 'holiday-winter', d: 2, alt: 'A puppy and kitten holiday scene with puzzles' },
  { src: '11_penguin_maze_activity.png', id: 'penguin-maze', theme: 'holiday-winter', d: 2, alt: 'A snowy holiday scene with a penguin maze and color-by-number' },
  { src: '13_dinosaurs.png', id: 'dinosaurs', theme: 'adventures', d: 1, alt: 'Dinosaurs roaming a prehistoric landscape' },
  { src: '14_woodland_treehouse.png', id: 'woodland-treehouse', theme: 'adventures', d: 2, alt: 'A woodland treehouse full of details' },
  { src: '15_space.png', id: 'space', theme: 'adventures', d: 1, alt: 'Astronauts and rockets exploring space' },
  { src: '16_construction.png', id: 'construction', theme: 'adventures', d: 3, alt: 'A busy construction site with big machines' },
  { src: '17_farm.png', id: 'farm', theme: 'adventures', d: 2, alt: 'A farm scene with animals and a barn' },
  { src: '18_teen_bedroom.png', id: 'teen-bedroom', theme: 'teen', d: 3, alt: 'A cozy detailed bedroom hangout scene' },
  { src: '19_teen_creative_loft.png', id: 'teen-creative-loft', theme: 'teen', d: 3, alt: 'Friends relaxing in a creative loft with art, music, and a sleepy dog' },
  { src: '20_teen_ski_lodge.png', id: 'teen-ski-lodge', theme: 'teen', d: 3, alt: 'A ski lodge hangout with cocoa and games' },
  { src: '21_teen_music_activity.png', id: 'teen-music', theme: 'teen', d: 3, alt: 'A music room scene with instruments and posters' },
  { src: '22_teen_camping_activity.png', id: 'teen-camping', theme: 'teen', d: 3, alt: 'A camping night scene with tents and a campfire' },
  { src: '23_teen_travel.png', id: 'teen-travel', theme: 'teen', d: 3, alt: 'A travel adventure scene with landmarks and a journal' },
]

const REGIONS = {'holiday-cabin': 284, 'elf-snowman': 314, 'holiday-skating': 330, 'winter-woodland': 364, 'fox-reindeer': 287, 'winter-campfire': 292, 'gingerbread': 317, 'puppy-kitten': 295, 'penguin-maze': 353, 'dinosaurs': 163, 'woodland-treehouse': 353, 'space': 140, 'construction': 484, 'farm': 363, 'teen-bedroom': 440, 'teen-creative-loft': 655, 'teen-ski-lodge': 565, 'teen-music': 486, 'teen-camping': 558, 'teen-travel': 703}

const THEMES = {
  'holiday-winter': {
    name: 'Holiday & Winter',
    kind: 'holiday',
    priority: 60,
    schedule: { type: 'fixed', start: '11-25', end: '01-10' },
    skin: { accent: '#C9412E', accentText: '#FFFFFF', paper: '#FFFFFF', splashColor: '#F3F2F5', icon: '❄', tileBg: 'linear-gradient(160deg,#EEF3F8,#DCE8F2)' },
    palette: ['#C9412E', '#2E7D4F', '#F2B134', '#1D4E89', '#7FB2E5', '#FFFFFF', '#F4E3C1', '#8A5A3B', '#D9D9D9', '#5B2A86', '#F28CA6', '#26203B'],
    stickers: [
      ['snowflake', '<g stroke="#5B8FD9" stroke-width="22" stroke-linecap="round"><path d="M256 60v392M86 158l340 196M86 354 426 158"/><circle cx="256" cy="256" r="40" fill="#A9CBF2" stroke="#5B8FD9"/></g>'],
      ['holly', '<g><ellipse cx="180" cy="260" rx="110" ry="60" fill="#2E7D4F" transform="rotate(-25 180 260)"/><ellipse cx="330" cy="260" rx="110" ry="60" fill="#2E7D4F" transform="rotate(25 330 260)"/><circle cx="256" cy="300" r="34" fill="#C9412E"/><circle cx="216" cy="320" r="30" fill="#E05A47"/><circle cx="296" cy="320" r="30" fill="#A83224"/></g>'],
      ['gift', '<g><rect x="106" y="200" width="300" height="240" rx="18" fill="#F2B134"/><rect x="106" y="200" width="300" height="60" fill="#E09F22"/><rect x="236" y="140" width="40" height="300" fill="#C9412E"/><rect x="86" y="140" width="340" height="70" rx="16" fill="#C9412E"/></g>'],
      ['star', '<path d="m256 70 56 118 130 18-94 92 22 130-114-61-114 61 22-130-94-92 130-18Z" fill="#F2B134" stroke="#D99A1F" stroke-width="12"/>'],
      ['mitten', '<g fill="#C9412E"><path d="M170 300c-40-10-60-70-20-92l150-80c60-30 130 10 130 80v120c0 60-50 100-110 100h-60c-50 0-80-40-90-128Z"/><rect x="180" y="400" width="190" height="60" rx="22" fill="#FFFFFF"/></g>'],
      ['cocoa', '<g><rect x="130" y="180" width="240" height="220" rx="30" fill="#8A5A3B"/><path d="M370 220h40a50 50 0 0 1 0 100h-40" fill="none" stroke="#8A5A3B" stroke-width="26"/><ellipse cx="250" cy="180" rx="120" ry="34" fill="#F4E3C1"/><circle cx="210" cy="172" r="16" fill="#FFFFFF"/><circle cx="260" cy="168" r="16" fill="#FFFFFF"/><circle cx="300" cy="176" r="16" fill="#FFFFFF"/></g>'],
    ],
  },
  adventures: {
    name: 'Adventures',
    kind: 'collection',
    priority: 0,
    skin: { accent: '#2E7DD1', accentText: '#FFFFFF', paper: '#FFFFFF', splashColor: '#F3F2F5', icon: '🧭', tileBg: 'linear-gradient(160deg,#EDF4EC,#DCEDE0)' },
    palette: ['#2E7DD1', '#43A047', '#F2B134', '#E05A47', '#8A5A3B', '#90E0EF', '#5B2A86', '#F28CA6', '#26203B', '#A7C957', '#FF8C42', '#FFFFFF'],
    stickers: [
      ['rocket', '<g><path d="M256 60c70 60 90 160 60 260h-120c-30-100-10-200 60-260Z" fill="#D9D9D9"/><circle cx="256" cy="200" r="36" fill="#90E0EF"/><path d="M196 320 140 400l70-16M316 320l56 80-70-16" fill="#E05A47"/><path d="M226 330h60l-30 90Z" fill="#F2B134"/></g>'],
      ['paw', '<g fill="#8A5A3B"><ellipse cx="256" cy="330" rx="110" ry="90"/><circle cx="150" cy="210" r="42"/><circle cx="230" cy="160" r="42"/><circle cx="320" cy="170" r="42"/><circle cx="385" cy="240" r="38"/></g>'],
      ['dino', '<g fill="#43A047"><path d="M110 330c0-80 70-140 150-140 40 0 60-40 110-40 60 0 90 50 60 90-15 20-40 20-60 30v60c0 60-60 100-130 100s-130-40-130-100Z"/><circle cx="350" cy="190" r="10" fill="#26203B"/><path d="M180 420v40M260 420v40" stroke="#2E6B35" stroke-width="26" stroke-linecap="round"/></g>'],
      ['planet', '<g><circle cx="256" cy="256" r="130" fill="#F2B134"/><ellipse cx="256" cy="256" rx="210" ry="56" fill="none" stroke="#2E7DD1" stroke-width="24" transform="rotate(-18 256 256)"/></g>'],
      ['tractor', '<g><rect x="120" y="200" width="160" height="120" rx="20" fill="#E05A47"/><rect x="260" y="250" width="140" height="80" rx="16" fill="#C9412E"/><circle cx="180" cy="360" r="70" fill="#26203B"/><circle cx="180" cy="360" r="30" fill="#D9D9D9"/><circle cx="360" cy="370" r="50" fill="#26203B"/><circle cx="360" cy="370" r="20" fill="#D9D9D9"/></g>'],
      ['tree', '<g><path d="M256 70 150 240h60L130 380h252L302 240h60Z" fill="#43A047"/><rect x="232" y="380" width="48" height="70" fill="#8A5A3B"/></g>'],
    ],
  },
  teen: {
    name: 'Teen Lounge',
    kind: 'collection',
    priority: 0,
    skin: { accent: '#7C5CBF', accentText: '#FFFFFF', paper: '#FFFFFF', splashColor: '#F3F2F5', icon: '🎧', tileBg: 'linear-gradient(160deg,#F0EDF7,#E4DEF2)' },
    palette: ['#7C5CBF', '#1B998B', '#E07A5F', '#F2CC8F', '#3D405B', '#81B29A', '#F28CA6', '#5390D9', '#B388EB', '#8A5A3B', '#D9D9D9', '#26203B'],
    stickers: [
      ['headphones', '<g fill="none" stroke="#3D405B" stroke-width="28"><path d="M120 300v-40a136 136 0 0 1 272 0v40"/><rect x="90" y="290" width="70" height="120" rx="28" fill="#7C5CBF" stroke="none"/><rect x="352" y="290" width="70" height="120" rx="28" fill="#7C5CBF" stroke="none"/></g>'],
      ['note', '<g fill="#3D405B"><path d="M200 120h40v220h-40z"/><path d="M200 120c80 20 140 0 180 40v60c-40-40-100-20-180-40Z" fill="#7C5CBF"/><ellipse cx="180" cy="352" rx="60" ry="44"/></g>'],
      ['bolt', '<path d="M290 60 140 290h90l-60 170 190-250h-96l56-150Z" fill="#F2CC8F" stroke="#E07A5F" stroke-width="12"/>'],
      ['heart', '<path d="M256 430S96 330 96 218a88 88 0 0 1 160-50 88 88 0 0 1 160 50c0 112-160 212-160 212Z" fill="#E07A5F"/>'],
      ['camera', '<g><rect x="90" y="170" width="332" height="220" rx="30" fill="#3D405B"/><circle cx="256" cy="280" r="74" fill="#D9D9D9"/><circle cx="256" cy="280" r="44" fill="#5390D9"/><rect x="150" y="130" width="100" height="60" rx="16" fill="#3D405B"/></g>'],
      ['vinyl', '<g><circle cx="256" cy="256" r="170" fill="#26203B"/><circle cx="256" cy="256" r="110" fill="none" stroke="#4A4463" stroke-width="10"/><circle cx="256" cy="256" r="56" fill="#7C5CBF"/><circle cx="256" cy="256" r="12" fill="#FFFFFF"/></g>'],
    ],
  },
}

const browser = await chromium.launch()
const page = await browser.newPage()
await page.goto('about:blank')

// letterbox a PNG onto the working aspect, return data url
async function processImage(buf, portrait) {
  const dataUrl = 'data:image/png;base64,' + buf.toString('base64')
  return page.evaluate(
    async ({ url, tw, th }) => {
      const img = new Image()
      await new Promise((res, rej) => {
        img.onload = res
        img.onerror = () => rej(new Error('decode failed'))
        img.src = url
      })
      const c = document.createElement('canvas')
      c.width = tw
      c.height = th
      const ctx = c.getContext('2d')
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, tw, th)
      const s = Math.min(tw / img.width, th / img.height)
      const w = img.width * s
      const h = img.height * s
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(img, (tw - w) / 2, (th - h) / 2, w, h)
      // binarize: pure black lines on pure white — cleans source noise and
      // lets PNG run-length collapse the flat areas (5-10x smaller files)
      const im = ctx.getImageData(0, 0, tw, th)
      const d = im.data
      for (let i = 0; i < d.length; i += 4) {
        const lum = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]
        const v = lum < 160 ? 0 : 255
        d[i] = d[i + 1] = d[i + 2] = v
        d[i + 3] = 255
      }
      ctx.putImageData(im, 0, 0)
      return c.toDataURL('image/png')
    },
    { url: dataUrl, tw: portrait ? 1200 : 1600, th: portrait ? 1600 : 1200 },
  )
}

function stickerSvg(body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${body}</svg>`
}

// fresh output: these three collections ARE the app content for now
rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT, { recursive: true })

const sizeOf = {}
const byTheme = {}
for (const p of PAGES) (byTheme[p.theme] ??= []).push(p)

for (const [themeId, def] of Object.entries(THEMES)) {
  const dir = join(OUT, themeId)
  mkdirSync(join(dir, 'pages'), { recursive: true })
  mkdirSync(join(dir, 'stickers'), { recursive: true })
  const pageDefs = []
  for (const p of byTheme[themeId]) {
    const buf = readFileSync(join(SRC, p.src))
    // decode dims from IHDR to pick orientation
    const w = buf.readUInt32BE(16)
    const h = buf.readUInt32BE(20)
    const portrait = h >= w
    const out = await processImage(buf, portrait)
    const outBuf = Buffer.from(out.split(',')[1], 'base64')
    writeFileSync(join(dir, 'pages', `${p.id}.png`), outBuf)
    sizeOf[p.id] = outBuf.length
    pageDefs.push({
      id: p.id,
      file: `pages/${p.id}.png`,
      difficulty: p.d,
      orientation: portrait ? 'portrait' : 'landscape',
      regionCount: REGIONS[p.id],
      alt: p.alt,
      addedOn: '2026-12-20',
    })
  }
  const stickerDefs = []
  for (const [sid, body] of def.stickers) {
    writeFileSync(join(dir, 'stickers', `${sid}.svg`), stickerSvg(body))
    stickerDefs.push({ id: sid, file: `stickers/${sid}.svg`, alt: sid })
  }
  writeFileSync(
    join(dir, 'theme.json'),
    JSON.stringify(
      {
        schemaVersion: 1,
        id: themeId,
        kind: def.kind,
        name: def.name,
        contentVersion: CONTENT_VERSION,
        priority: def.priority,
        ...(def.schedule ? { schedule: def.schedule } : {}),
        skin: def.skin,
        palette: def.palette,
        pages: pageDefs,
        stickers: stickerDefs,
      },
      null,
      2,
    ),
  )
}
writeFileSync(join(OUT, 'index.json'), JSON.stringify({ themes: Object.keys(THEMES) }, null, 2))
await browser.close()

let total = 0
for (const [id, s] of Object.entries(sizeOf)) {
  total += s
  console.log(`${id}: ${(s / 1024).toFixed(0)} KB`)
}
console.log(`\n${PAGES.length} pages, ${(total / 1024 / 1024).toFixed(1)} MB total`)
