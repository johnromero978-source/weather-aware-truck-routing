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
 * Maps points that are centres of a regular grid onto pixels. The backend samples
 * a fixed 0.25 degree grid, so one pixel per cell is exact (no interpolation of
 * positions). Coordinates may be rounded to 2 decimals, hence the rounding of
 * the cell offsets instead of assuming exact multiples.
 */
export function gridOf(points: readonly LatLon[], cellDeg = 0.25): HeatGrid {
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

/**
 * One RGBA buffer (rows * cols * 4) per forecast hour. Building them up front
 * lets the slider swap a ready-made image instead of recomputing anything.
 */
export function buildHourFrames(heatmap: Heatmap): { grid: HeatGrid; frames: Uint8ClampedArray[] } {
  const grid = gridOf(heatmap.points)
  const frames: Uint8ClampedArray[] = []
  for (let hour = 0; hour < heatmap.hours; hour++) {
    const buffer = new Uint8ClampedArray(grid.rows * grid.cols * 4)
    grid.cellIndex.forEach((pixel, i) => {
      buffer.set(indexToRgba(heatmap.scores[i]?.[hour] ?? 0), pixel * 4)
    })
    frames.push(buffer)
  }
  return { grid, frames }
}
