import { MAX_RISK_SCORE } from './risk'
import type { Heatmap } from '../types'

/** [lat, lon, intensity 0..1], the tuple shape leaflet.heat consumes. */
export type HeatPoint = [number, number, number]

/** Below this index (about 10 mph of wind, or a trace of rain) the weather is calm and not drawn. */
export const MIN_VISIBLE_INDEX = 0.4

/**
 * Precomputes one array of heat points per hour so that moving the slider only
 * swaps an array reference. Calm points are skipped: the heatmap shows where
 * weather builds up, and fewer points make each redraw cheaper.
 */
export function buildHourlyHeat(heatmap: Heatmap): HeatPoint[][] {
  const frames: HeatPoint[][] = []
  for (let hour = 0; hour < heatmap.hours; hour++) {
    const frame: HeatPoint[] = []
    heatmap.points.forEach(([lat, lon], i) => {
      const score = heatmap.scores[i]?.[hour] ?? 0
      if (score >= MIN_VISIBLE_INDEX) frame.push([lat, lon, score / MAX_RISK_SCORE])
    })
    frames.push(frame)
  }
  return frames
}
