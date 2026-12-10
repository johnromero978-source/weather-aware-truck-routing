import { describe, expect, it } from 'vitest'
import { buildHourFrames, gridOf, indexToRgba } from './heatRaster'
import { RISK_COLORS } from './risk'
import type { Heatmap } from '../types'

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

describe('gridOf', () => {
  const grid = gridOf([
    [33.0, -97.0],
    [33.25, -96.5],
    [32.75, -97.25],
  ], 0.25)

  it('bounds the outer cell edges', () => {
    expect(grid.south).toBeCloseTo(32.625)
    expect(grid.north).toBeCloseTo(33.375)
    expect(grid.west).toBeCloseTo(-97.375)
    expect(grid.east).toBeCloseTo(-96.375)
  })

  it('counts rows and columns', () => {
    expect(grid.rows).toBe(3)
    expect(grid.cols).toBe(4)
  })

  it('puts the northernmost row first and the westernmost column first', () => {
    expect(grid.cellIndex[1]).toBe(3) // north-east
    expect(grid.cellIndex[0]).toBe(1 * 4 + 1)
    expect(grid.cellIndex[2]).toBe(2 * 4 + 0) // south-west
  })

  it('tolerates coordinates rounded to two decimals', () => {
    const g = gridOf([[33.33, -97.17], [33.58, -96.92]].map(([a, b]) => [a, b] as [number, number]), 0.25)
    expect(g.rows).toBe(2)
    expect(g.cols).toBe(2)
  })
})

describe('indexToRgba', () => {
  it('is transparent below the visibility threshold', () => {
    expect(indexToRgba(0.3)[3]).toBe(0)
    expect(indexToRgba(0)[3]).toBe(0)
  })

  it('matches the legend colours at whole levels', () => {
    expect(indexToRgba(1).slice(0, 3)).toEqual(rgb(RISK_COLORS.moderate))
    expect(indexToRgba(2).slice(0, 3)).toEqual(rgb(RISK_COLORS.high))
    expect(indexToRgba(3).slice(0, 3)).toEqual(rgb(RISK_COLORS.severe))
    expect(indexToRgba(4).slice(0, 3)).toEqual(rgb(RISK_COLORS.no_travel))
  })

  it('uses the moderate colour while fading in', () => {
    expect(indexToRgba(0.7).slice(0, 3)).toEqual(rgb(RISK_COLORS.moderate))
  })

  it('interpolates between levels', () => {
    const [r] = indexToRgba(1.5)
    const lo = rgb(RISK_COLORS.moderate)[0]
    const hi = rgb(RISK_COLORS.high)[0]
    expect(r).toBe(Math.round((lo + hi) / 2))
  })

  it('has non-decreasing alpha, about 0.55 at 1 and 0.8 from 2', () => {
    let prev = -1
    for (let i = 0; i <= 40; i++) {
      const a = indexToRgba(i / 10)[3]
      expect(a).toBeGreaterThanOrEqual(prev)
      prev = a
    }
    expect(indexToRgba(1)[3]).toBe(Math.round(0.55 * 255))
    expect(indexToRgba(2)[3]).toBe(Math.round(0.8 * 255))
    expect(indexToRgba(4)[3]).toBe(Math.round(0.8 * 255))
  })
})

describe('buildHourFrames', () => {
  const heatmap: Heatmap = {
    start: '2026-12-12T14:00:00Z',
    hours: 2,
    cell_deg: 0.25,
    points: [
      [33.25, -97.0],
      [33.0, -97.25],
    ],
    scores: [
      [2, 0],
      [0.2, 4],
    ],
  }
  const { grid, frames } = buildHourFrames(heatmap, 1)

  it('builds one RGBA buffer per hour', () => {
    expect(frames).toHaveLength(2)
    expect(frames[0].length).toBe(grid.rows * grid.cols * 4)
  })

  it('writes each point into its pixel and leaves other pixels empty', () => {
    const p0 = grid.cellIndex[0] * 4
    expect(Array.from(frames[0].slice(p0, p0 + 4))).toEqual(indexToRgba(2))
    const p1 = grid.cellIndex[1] * 4
    expect(frames[0][p1 + 3]).toBe(0)
    expect(Array.from(frames[1].slice(p1, p1 + 4))).toEqual(indexToRgba(4))
    expect(frames[1][p0 + 3]).toBe(0)
  })
})

describe('buildHourFrames with interpolation', () => {
  // Two identical rows of two cells: index 2 in the west cells, 0 in the east cells.
  // Row 1 of the image lies between the two rows, so only the west-east blend shows.
  const heatmap: Heatmap = {
    start: '2026-12-12T14:00:00Z',
    hours: 1,
    cell_deg: 0.5,
    points: [
      [33.5, -97.0],
      [33.5, -96.5],
      [33.0, -97.0],
      [33.0, -96.5],
    ],
    scores: [[2], [0], [2], [0]],
  }
  const raster = buildHourFrames(heatmap, 2)
  const pixel = (x: number, y = 1) => {
    const p = (y * raster.width + x) * 4
    return Array.from(raster.frames[0].slice(p, p + 4))
  }

  it('scales the image by the given factor', () => {
    expect(raster.width).toBe(4)
    expect(raster.height).toBe(4)
    expect(raster.frames[0].length).toBe(4 * 4 * 4)
  })

  it('blends the index between neighbouring cell centres', () => {
    expect(pixel(1)).toEqual(indexToRgba(1.5)) // a quarter of the way from the west centre
    expect(pixel(2)).toEqual(indexToRgba(0.5)) // three quarters of the way
  })

  it('fades to calm past the outer cells', () => {
    expect(pixel(0)).toEqual(indexToRgba(1.5)) // a quarter cell beyond the west centre, towards nothing
  })

  it('uses the cell size sent by the backend', () => {
    expect(raster.grid.cols).toBe(2)
    expect(raster.grid.west).toBeCloseTo(-97.25)
  })
})
