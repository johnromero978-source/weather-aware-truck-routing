import type { HeatRaster } from './heatRaster'

/**
 * Encodes each RGBA frame as a PNG data URL through one small canvas. Done once per heatmap so that moving the slider only swaps an
 * image URL, with no React re-render of the map and no per-frame drawing.
 */
export function framesToDataUrls({ width, height, frames }: HeatRaster): string[] {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return []
  return frames.map((buffer) => {
    ctx.putImageData(new ImageData(buffer as Uint8ClampedArray<ArrayBuffer>, width, height), 0, 0)
    return canvas.toDataURL()
  })
}
