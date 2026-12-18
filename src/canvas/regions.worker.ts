// Region labeling worker (PRD 8.4): rasterized line art RGBA -> region map.

import { boundaryFromLineArt, labelRegions } from './label'

interface RegionsRequest {
  pixels: Uint8ClampedArray
  width: number
  height: number
}

self.onmessage = (e: MessageEvent<RegionsRequest>) => {
  const { pixels, width, height } = e.data
  const boundary = boundaryFromLineArt(pixels, width, height)
  const r = labelRegions(boundary, width, height)
  ;(self as unknown as Worker).postMessage(
    {
      regionMap: r.regionMap,
      regionCount: r.regionCount,
      bboxes: r.bboxes,
      pixelCounts: r.pixelCounts,
      width,
      height,
    },
    [r.regionMap.buffer, r.bboxes.buffer, r.pixelCounts.buffer],
  )
}
