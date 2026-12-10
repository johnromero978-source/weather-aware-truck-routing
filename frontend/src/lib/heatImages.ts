import type { HeatGrid } from './heatRaster'

/**
 * Encodes each RGBA frame as a PNG data URL through one small canvas (one pixel
 * per grid cell). Done once per heatmap so that moving the slider only swaps an
 * image URL, with no React re-render of the map and no per-frame drawing.
 */
export function framesToDataUrls(grid: HeatGrid, frames: Uint8ClampedArray[]): string[] {
  const canvas = document.createElement('canvas')
  canvas.width = grid.cols
  canvas.height = grid.rows
  const ctx = canvas.getContext('2d')
  if (!ctx) return []
  return frames.map((buffer) => {
    ctx.putImageData(new ImageData(buffer as Uint8ClampedArray<ArrayBuffer>, grid.cols, grid.rows), 0, 0)
    return canvas.toDataURL()
  })
}
