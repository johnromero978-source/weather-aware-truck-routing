import { describe, expect, it } from 'vitest'
import { checkpoint, route } from '../test/routeFixtures'
import type { LatLon, RiskLevel } from '../types'
import { haversineMiles } from './geo'
import { riskStretches } from './routeStretches'

/** A straight line along the equator, one point per tenth of a degree (about 6.9 mi apart). */
const line: LatLon[] = Array.from({ length: 11 }, (_, i) => [0, i / 10])
const lineMiles = haversineMiles(line[0], line[10])

function withRisks(risks: [number, RiskLevel][], geometry: LatLon[] = line, distance_mi = lineMiles) {
  return route('a', 1, {
    geometry,
    distance_mi,
    checkpoints: risks.map(([mile, risk]) => checkpoint(mile, { risk })),
  })
}

describe('riskStretches', () => {
  it('gives one stretch with every point when the whole route has one level', () => {
    const stretches = riskStretches(withRisks([[lineMiles / 2, 'low'], [lineMiles, 'low']]))
    expect(stretches).toHaveLength(1)
    expect(stretches[0].level).toBe('low')
    expect(stretches[0].positions).toEqual(line)
  })

  it('splits into two stretches that share the boundary point', () => {
    // The cut at 40% of the route falls exactly on the vertex at lon 0.4.
    const stretches = riskStretches(withRisks([[lineMiles * 0.4, 'low'], [lineMiles, 'high']]))
    expect(stretches.map((s) => s.level)).toEqual(['low', 'high'])
    const [first, second] = stretches
    expect(first.positions.at(-1)).toEqual(second.positions[0])
    expect(first.positions[0]).toEqual(line[0])
    expect(second.positions.at(-1)).toEqual(line[10])
    expect(first.positions).toHaveLength(5)
    expect(second.positions).toHaveLength(7)
  })

  it('merges neighbouring stretches that have the same level', () => {
    const stretches = riskStretches(
      withRisks([[lineMiles * 0.25, 'low'], [lineMiles * 0.5, 'low'], [lineMiles * 0.75, 'severe'], [lineMiles, 'severe']]),
    )
    expect(stretches.map((s) => s.level)).toEqual(['low', 'severe'])
    expect(stretches[0].positions[0]).toEqual(line[0])
    expect(stretches[1].positions.at(-1)).toEqual(line[10])
  })

  it('keeps separate stretches when a level comes back later', () => {
    const stretches = riskStretches(
      withRisks([[lineMiles * 0.3, 'low'], [lineMiles * 0.6, 'moderate'], [lineMiles, 'low']]),
    )
    expect(stretches.map((s) => s.level)).toEqual(['low', 'moderate', 'low'])
  })

  it('interpolates the cut point between two vertices', () => {
    const segment: LatLon[] = [[0, 0], [0, 1]]
    const miles = haversineMiles(segment[0], segment[1])
    const stretches = riskStretches(withRisks([[miles / 2, 'moderate'], [miles, 'high']], segment, miles))
    expect(stretches).toHaveLength(2)
    const cut = stretches[0].positions[1]
    expect(cut[0]).toBeCloseTo(0, 9)
    expect(cut[1]).toBeCloseTo(0.5, 6)
    expect(stretches[0].positions).toHaveLength(2)
    expect(stretches[1].positions[0]).toEqual(cut)
  })

  it('scales checkpoint miles to the thinned geometry', () => {
    // The API distance is twice the geometry length: mile 100 of 200 is the middle of the line.
    const segment: LatLon[] = [[0, 0], [0, 1]]
    const miles = haversineMiles(segment[0], segment[1])
    const stretches = riskStretches(withRisks([[100, 'low'], [200, 'severe']], segment, 200))
    expect(stretches.map((s) => s.level)).toEqual(['low', 'severe'])
    expect(stretches[0].positions[1][1]).toBeCloseTo(0.5, 6)
    expect(haversineMiles(stretches[0].positions[0], stretches[0].positions[1])).toBeCloseTo(miles / 2, 4)
  })

  it('draws the whole route low when there are no checkpoints', () => {
    const stretches = riskStretches(withRisks([]))
    expect(stretches).toEqual([{ level: 'low', positions: line }])
  })

  it('runs the last checkpoint to the destination even if its mile falls short', () => {
    const stretches = riskStretches(withRisks([[lineMiles * 0.5, 'low'], [lineMiles * 0.9, 'high']]))
    expect(stretches.at(-1)?.level).toBe('high')
    expect(stretches.at(-1)?.positions.at(-1)).toEqual(line[10])
  })

  it('has contiguous positions from the first to the last geometry point', () => {
    const stretches = riskStretches(
      withRisks([[lineMiles * 0.13, 'low'], [lineMiles * 0.37, 'high'], [lineMiles * 0.66, 'moderate'], [lineMiles, 'severe']]),
    )
    const joined = stretches.flatMap((s, i) => (i === 0 ? s.positions : s.positions.slice(1)))
    expect(joined[0]).toEqual(line[0])
    expect(joined.at(-1)).toEqual(line[10])
    for (let i = 1; i < stretches.length; i++) {
      expect(stretches[i].positions[0]).toEqual(stretches[i - 1].positions.at(-1))
    }
    // Longitudes only ever grow along this line, so nothing is out of order or duplicated.
    for (let i = 1; i < joined.length; i++) expect(joined[i][1]).toBeGreaterThan(joined[i - 1][1])
  })

  it('returns nothing for a route without geometry', () => {
    expect(riskStretches(withRisks([[10, 'low']], [], 10))).toEqual([])
  })

  it('does not change the route it reads', () => {
    const r = withRisks([[lineMiles * 0.4, 'low'], [lineMiles, 'high']])
    const before = JSON.stringify(r)
    riskStretches(r)
    expect(JSON.stringify(r)).toBe(before)
  })
})
