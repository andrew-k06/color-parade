// Photo Magic pipeline worker (PRD 8.12). All processing stays on this device:
// no network I/O of any kind in this module.

import { LEVELS, type PbnResult, type PipelineRequest, type PipelineResponse } from '../types'
import { checkQuality } from './quality'
import { simplify } from './simplify'
import { quantize } from './quantize'
import { buildRegions } from './regions'
import { buildOutline } from './outline'
import { placeLabels } from './labels'

function toHex(rgb: [number, number, number]): string {
  return '#' + rgb.map((c) => c.toString(16).padStart(2, '0')).join('').toUpperCase()
}

self.onmessage = (e: MessageEvent<PipelineRequest>) => {
  const { pixels, width, height, level, force } = e.data
  try {
    if (!force) {
      const verdict = checkQuality(pixels, width, height)
      if (verdict !== 'ok') {
        const res: PipelineResponse = { ok: false, reason: verdict }
        ;(self as unknown as Worker).postMessage(res)
        return
      }
    }

    const cfg = LEVELS[level]
    const smooth = simplify(pixels, width, height)
    const { labels: pxLabels, palette } = quantize(smooth, width, height, cfg.colors)
    const minPixels = Math.max(16, Math.round(cfg.minShapeFrac * width * height))
    const regions = buildRegions(pxLabels, width, height, minPixels, cfg.maxShapes)
    const outline = buildOutline(regions.regionMap, width, height)
    const numberLabels = placeLabels(regions, regions.targets)

    const result: PbnResult = {
      width,
      height,
      regionMap: regions.regionMap,
      regionCount: regions.regionCount,
      bboxes: regions.bboxes,
      pixelCounts: regions.pixelCounts,
      outline,
      palette: palette.map(toHex),
      targets: regions.targets,
      labels: numberLabels,
      shapeCount: regions.regionCount,
    }
    const res: PipelineResponse = { ok: true, result }
    ;(self as unknown as Worker).postMessage(res, [
      result.regionMap.buffer,
      result.bboxes.buffer,
      result.pixelCounts.buffer,
      result.outline.buffer,
      result.targets.buffer,
    ])
  } catch (err) {
    // never leave the UI hanging; report as a generic failure the UI retries from
    ;(self as unknown as Worker).postMessage({ ok: false, reason: 'error', message: String(err) })
  }
}
