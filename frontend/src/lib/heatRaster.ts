import { MIN_VISIBLE_INDEX } from './heat'
import { RISK_COLORS, RISK_LEVELS } from './risk'
import type { Heatmap, LatLon } from '../types'

/** Pixel grid of the heatmap: the bounds of its outer cell edges and where each point lands. */
export interface HeatGrid {
  south: number
  west: number
  north: number
  east: number
  rows: number
  cols: number
  /** For each input point, its pixel index `row * cols + col`; row 0 is the northernmost. */
  cellIndex: number[]
}

type Rgba = [number, number, number, number]

/**
 * Maps points that are centres of a regular grid (`cellDeg` degrees, sent by the
 * backend) onto grid cells. Coordinates may be rounded to 2 decimals, hence the
 * rounding of the cell offsets instead of assuming exact multiples.
 */
export function gridOf(points: readonly LatLon[], cellDeg: number): HeatGrid {
  const lats = points.map(([lat]) => lat)
  const lons = points.map(([, lon]) => lon)
  const minLat = Math.min(...lats)
  const maxLat = Math.max(...lats)
  const minLon = Math.min(...lons)
  const maxLon = Math.max(...lons)
  const rows = Math.round((maxLat - minLat) / cellDeg) + 1
  const cols = Math.round((maxLon - minLon) / cellDeg) + 1
  const cellIndex = points.map(([lat, lon]) => {
    const row = Math.round((maxLat - lat) / cellDeg)
    const col = Math.round((lon - minLon) / cellDeg)
    return row * cols + col
  })
  const half = cellDeg / 2
  return { south: minLat - half, west: minLon - half, north: maxLat + half, east: maxLon + half, rows, cols, cellIndex }
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

// Colour stops for index 1..4 (moderate..no_travel), read from the legend's own palette.
const STOPS = RISK_LEVELS.slice(1).map((level) => hexToRgb(RISK_COLORS[level]))

const ALPHA_AT_MODERATE = 0.55
const ALPHA_FROM_HIGH = 0.8

/**
 * Colour of one weather index, using the legend's colours so the map and the
 * legend always agree:
 * - below MIN_VISIBLE_INDEX: transparent (calm);
 * - 0.4..1: the moderate colour, fading in from alpha 0 to 0.55, so weak weather
 *   reads as a faint yellow instead of the orange/red of High;
 * - 1..4: linear blend between consecutive level colours, alpha 0.55 -> 0.8 by index 2.
 */
export function indexToRgba(index: number): Rgba {
  if (!(index >= MIN_VISIBLE_INDEX)) return [0, 0, 0, 0]
  const [mr, mg, mb] = STOPS[0]
  if (index < 1) {
    const t = (index - MIN_VISIBLE_INDEX) / (1 - MIN_VISIBLE_INDEX)
    return [mr, mg, mb, Math.round(t * ALPHA_AT_MODERATE * 255)]
  }
  const x = Math.min(index, STOPS.length) - 1 // 0..3
  const lower = Math.min(Math.floor(x), STOPS.length - 2)
  const t = x - lower
  const [r0, g0, b0] = STOPS[lower]
  const [r1, g1, b1] = STOPS[lower + 1]
  const alpha = ALPHA_AT_MODERATE + (ALPHA_FROM_HIGH - ALPHA_AT_MODERATE) * Math.min(index - 1, 1)
  return [
    Math.round(r0 + (r1 - r0) * t),
    Math.round(g0 + (g1 - g0) * t),
    Math.round(b0 + (b1 - b0) * t),
    Math.round(alpha * 255),
  ]
}

/** Image pixels per grid cell. Enough for smooth gradients while the 49 images stay small. */
export const RASTER_SCALE = 8

export interface HeatRaster {
  grid: HeatGrid
  /** Image size in pixels: `cols * scale` by `rows * scale`. */
  width: number
  height: number
  /** One RGBA buffer (width * height * 4) per forecast hour. */
  frames: Uint8ClampedArray[]
}

/**
 * For every image pixel, the four surrounding cell centres and their bilinear weights.
 * It depends only on the grid, so it is computed once and reused for all 49 hours.
 * Cells outside the grid get index -1 and count as calm, so the corridor fades out at its edges.
 */
function bilinearTaps(grid: HeatGrid, scale: number) {
  const width = grid.cols * scale
  const height = grid.rows * scale
  const cells = new Int32Array(width * height * 4)
  const weights = new Float32Array(width * height * 4)
  const cellAt = (row: number, col: number) =>
    row < 0 || col < 0 || row >= grid.rows || col >= grid.cols ? -1 : row * grid.cols + col
  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / scale - 0.5 // position in cell units; integers are cell centres
    const r0 = Math.floor(v)
    const fy = v - r0
    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / scale - 0.5
      const c0 = Math.floor(u)
      const fx = u - c0
      const k = (y * width + x) * 4
      cells.set([cellAt(r0, c0), cellAt(r0, c0 + 1), cellAt(r0 + 1, c0), cellAt(r0 + 1, c0 + 1)], k)
      weights.set([(1 - fx) * (1 - fy), fx * (1 - fy), (1 - fx) * fy, fx * fy], k)
    }
  }
  return { width, height, cells, weights }
}

/**
 * Builds one image per forecast hour. The weather index is interpolated between cell centres
 * before it is coloured, so the gradient is smooth and every pixel still uses the legend's
 * colour for its own value (blending colours instead would invent shades the legend lacks).
 * Building all hours up front lets the slider swap a ready-made image instead of computing.
 */
export function buildHourFrames(heatmap: Heatmap, scale = RASTER_SCALE): HeatRaster {
  const grid = gridOf(heatmap.points, heatmap.cell_deg)
  const { width, height, cells, weights } = bilinearTaps(grid, scale)
  const values = new Float32Array(grid.rows * grid.cols)
  const frames: Uint8ClampedArray[] = []
  for (let hour = 0; hour < heatmap.hours; hour++) {
    values.fill(0)
    grid.cellIndex.forEach((cell, i) => {
      values[cell] = heatmap.scores[i]?.[hour] ?? 0
    })
    const buffer = new Uint8ClampedArray(width * height * 4)
    for (let p = 0; p < width * height; p++) {
      let index = 0
      for (let t = p * 4; t < p * 4 + 4; t++) {
        if (cells[t] >= 0) index += values[cells[t]] * weights[t]
      }
      if (index >= MIN_VISIBLE_INDEX) buffer.set(indexToRgba(index), p * 4)
    }
    frames.push(buffer)
  }
  return { grid, width, height, frames }
}
