import { describe, expect, it } from 'vitest'
import { buildHourlyHeat } from './heat'
import type { Heatmap } from '../types'

const heatmap: Heatmap = {
  start: '2026-12-12T14:00:00Z',
  hours: 3,
  points: [
    [32.78, -96.8],
    [33.1, -97.2],
  ],
  scores: [
    [0, 1, 4],
    [2, 0, 3],
  ],
}

describe('buildHourlyHeat', () => {
  it('builds one frame per hour', () => {
    expect(buildHourlyHeat(heatmap)).toHaveLength(3)
  })

  it('skips zero scores and normalizes intensity to 0..1', () => {
    const frames = buildHourlyHeat(heatmap)
    expect(frames[0]).toEqual([[33.1, -97.2, 0.5]])
    expect(frames[1]).toEqual([[32.78, -96.8, 0.25]])
    expect(frames[2]).toEqual([
      [32.78, -96.8, 1],
      [33.1, -97.2, 0.75],
    ])
  })

  it('hides near-calm weather but keeps a fractional index', () => {
    const fractional: Heatmap = { ...heatmap, hours: 1, scores: [[0.3], [1.5]] }
    expect(buildHourlyHeat(fractional)[0]).toEqual([[33.1, -97.2, 0.375]])
  })

  it('treats missing score rows or hours as zero', () => {
    const sparse: Heatmap = { ...heatmap, scores: [[1]] }
    const frames = buildHourlyHeat(sparse)
    expect(frames[0]).toEqual([[32.78, -96.8, 0.25]])
    expect(frames[1]).toEqual([])
  })
})
