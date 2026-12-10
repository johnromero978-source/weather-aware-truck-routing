import { MAX_RISK_SCORE } from './risk'
import type { Heatmap } from '../types'

/** [lat, lon, intensity 0..1], the tuple shape leaflet.heat consumes. */
export type HeatPoint = [number, number, number]

/**
 * Precomputes one array of heat points per hour so that moving the slider only
 * swaps an array reference. Points with no risk are skipped: the heatmap shows
 * where weather is a problem, and fewer points make each redraw cheaper.
 */
export function buildHourlyHeat(heatmap: Heatmap): HeatPoint[][] {
  const frames: HeatPoint[][] = []
  for (let hour = 0; hour < heatmap.hours; hour++) {
    const frame: HeatPoint[] = []
    heatmap.points.forEach(([lat, lon], i) => {
      const score = heatmap.scores[i]?.[hour] ?? 0
      if (score > 0) frame.push([lat, lon, score / MAX_RISK_SCORE])
    })
    frames.push(frame)
  }
  return frames
}
