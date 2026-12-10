import { describe, expect, it } from 'vitest'
import type { Checkpoint, HazardLevel, MilesByRisk, RiskLevel, Route } from '../types'
import {
  compareRoutes,
  explainRank,
  formatDeltaDuration,
  formatDeltaMiles,
  formatDeltaRisk,
  riskByFactor,
  riskSparkline,
  sparklinePath,
  worstSegment,
} from './routeInsights'

const SCORE: Record<RiskLevel, number> = { low: 0, moderate: 1, high: 2, severe: 3, no_travel: 4 }

function checkpoint(mile: number, over: Partial<Checkpoint> & { wind?: HazardLevel; rain?: HazardLevel; snow?: HazardLevel } = {}): Checkpoint {
  const { wind = 'low', rain = 'low', snow = 'low', ...rest } = over
  const risk = rest.risk ?? ([wind, rain, snow].sort((a, b) => SCORE[b] - SCORE[a])[0] as RiskLevel)
  return {
    mile,
    lat: 35,
    lon: -100,
    eta: '2026-12-12T14:00:00Z',
    wind_mph: 10,
    rain_in_hr: 0,
    snow_in_hr: 0,
    levels: { wind, rain, snow },
    load_rule: null,
    risk,
    score: SCORE[risk],
    ...rest,
  }
}

function route(id: string, rank: number, over: Partial<Route> & { miles?: Partial<MilesByRisk> } = {}): Route {
  const { miles, ...rest } = over
  return {
    id,
    label: `Route ${id.toUpperCase()}`,
    rank,
    recommended: rank === 1,
    distance_mi: 100,
    duration_h: 2,
    arrival: '2026-12-12T16:00:00Z',
    geometry: [],
    checkpoints: [],
    miles_by_risk: { low: 100, moderate: 0, high: 0, severe: 0, no_travel: 0, ...miles },
    avg_risk: 0,
    summary: '',
    ...rest,
  }
}

describe('explainRank', () => {
  it('praises a recommended route with no high-risk miles and the lowest average risk', () => {
    const a = route('a', 1, { avg_risk: 0.05 })
    const b = route('b', 2, { avg_risk: 0.1, miles: { low: 90, moderate: 10 } })
    expect(explainRank(a, [a, b])).toBe('Recommended: no high-risk miles and the lowest average risk.')
  })

  it('names the severe-mile criterion when it separates the first two routes', () => {
    const a = route('a', 1, { miles: { low: 90, moderate: 10 } })
    const b = route('b', 2, { miles: { low: 80, severe: 20 } })
    expect(explainRank(a, [b, a])).toBe('Recommended: no severe miles (Route B has 20 mi).')
  })

  it('says same risk but slower when only the duration differs', () => {
    const a = route('a', 1, { duration_h: 10 })
    const b = route('b', 2, { duration_h: 10 + 171 / 60 })
    expect(explainRank(b, [a, b])).toBe('Ranked 2nd: same risk as Route A but 2 h 51 min slower.')
    expect(explainRank(a, [a, b])).toBe('Recommended: same risk as Route B and 2 h 51 min faster.')
  })

  it('blames the dominant factor when average risk separates a route', () => {
    const a = route('a', 1, { avg_risk: 0.1 })
    const b = route('b', 2, { avg_risk: 0.1 })
    const c = route('c', 3, {
      avg_risk: 0.14,
      distance_mi: 100,
      checkpoints: [checkpoint(25), checkpoint(50, { wind: 'moderate' }), checkpoint(75, { wind: 'moderate' }), checkpoint(100, { wind: 'moderate' })],
    })
    expect(explainRank(c, [a, b, c])).toBe('Ranked 3rd: 75 mi of moderate wind raise its average risk to 0.14.')
  })

  it('compares against the route ranked just above, not the best one', () => {
    const a = route('a', 1)
    const b = route('b', 2, { miles: { low: 90, high: 10 } })
    const c = route('c', 3, { miles: { low: 80, high: 20 } })
    expect(explainRank(c, [a, b, c])).toBe('Ranked 3rd: 20 mi of high risk, 10 mi on Route B.')
  })

  it('handles ties and a single route', () => {
    const a = route('a', 1)
    const b = route('b', 2)
    expect(explainRank(b, [a, b])).toBe('Ranked 2nd: ties with Route A on every measure.')
    expect(explainRank(a, [a])).toBe('Recommended: the only route.')
  })
})

describe('riskByFactor', () => {
  const r = route('a', 1, {
    checkpoints: [
      checkpoint(25), // low: not counted
      checkpoint(50, { wind: 'moderate' }), // 25 mi wind moderate
      checkpoint(75, { wind: 'high', rain: 'moderate' }), // 25 mi wind high (rain is not the setter)
      checkpoint(100, { rain: 'high', snow: 'high' }), // 25 mi rain and 25 mi snow
      checkpoint(125, { wind: 'high', load_rule: 'Wind 35-44 mph with a load over 40,000 lb', risk: 'severe' }), // load only
    ],
  })

  it('counts miles where a factor sets the checkpoint risk at moderate or above', () => {
    const result = riskByFactor(r)
    expect(result.wind.miles).toBe(50)
    expect(result.rain.miles).toBe(25)
    expect(result.snow.miles).toBe(25)
    expect(result.load.miles).toBe(25)
  })

  it('reports the worst level each factor reached', () => {
    const result = riskByFactor(r)
    expect(result.wind.worst).toBe('high')
    expect(result.rain.worst).toBe('high')
    expect(result.load.worst).toBe('severe')
  })

  it('is zero and low for a calm route', () => {
    const calm = riskByFactor(route('a', 1, { checkpoints: [checkpoint(25), checkpoint(50)] }))
    expect(calm.wind).toEqual({ miles: 0, worst: 'low' })
    expect(calm.load).toEqual({ miles: 0, worst: 'low' })
  })
})

describe('worstSegment', () => {
  it('returns null when the whole route is low', () => {
    expect(worstSegment(route('a', 1, { checkpoints: [checkpoint(25), checkpoint(50)] }))).toBeNull()
  })

  it('finds the longest consecutive run at the worst level', () => {
    const r = route('a', 1, {
      checkpoints: [
        checkpoint(25, { snow: 'high' }),
        checkpoint(50),
        checkpoint(75, { wind: 'high' }),
        checkpoint(100, { wind: 'high' }),
        checkpoint(125, { wind: 'high' }),
        checkpoint(150),
      ],
    })
    expect(worstSegment(r)).toEqual({ fromMile: 50, toMile: 125, level: 'high', cause: 'wind' })
  })

  it('does not mix lower levels into the run and attributes load rules', () => {
    const r = route('a', 1, {
      checkpoints: [
        checkpoint(25, { wind: 'high' }),
        checkpoint(50, { wind: 'high', risk: 'severe', load_rule: 'rule' }),
      ],
    })
    expect(worstSegment(r)).toEqual({ fromMile: 25, toMile: 50, level: 'severe', cause: 'load' })
  })
})

describe('compareRoutes and delta formatting', () => {
  const rec = route('a', 1, { distance_mi: 800, duration_h: 12, avg_risk: 0.1, miles: { low: 700, moderate: 100 } })
  const other = route('b', 2, { distance_mi: 842, duration_h: 12 + 171 / 60, avg_risk: 0.14, miles: { low: 700, moderate: 80, high: 62 } })

  it('computes signed deltas', () => {
    const d = compareRoutes(other, rec)
    expect(d.distanceMi).toBeCloseTo(42)
    expect(d.durationH).toBeCloseTo(171 / 60)
    expect(d.avgRisk).toBeCloseTo(0.04)
    expect(d.milesByLevel.moderate).toBe(-20)
    expect(d.milesByLevel.high).toBe(62)
  })

  it('formats deltas as text', () => {
    expect(formatDeltaMiles(42.2)).toBe('+42 mi')
    expect(formatDeltaMiles(-3.4)).toBe('-3 mi')
    expect(formatDeltaMiles(0.2)).toBe('same distance')
    expect(formatDeltaDuration(171 / 60)).toBe('+2 h 51 min')
    expect(formatDeltaDuration(-0.5)).toBe('-30 min')
    expect(formatDeltaDuration(0)).toBe('same time')
    expect(formatDeltaRisk(0.04)).toBe('+0.04')
    expect(formatDeltaRisk(-0.1)).toBe('-0.10')
    expect(formatDeltaRisk(0.001)).toBe('same risk')
  })
})

describe('riskSparkline', () => {
  const r = route('a', 1, { checkpoints: [checkpoint(25), checkpoint(50, { wind: 'high' }), checkpoint(75, { wind: 'moderate' })] })

  it('lists checkpoint scores along the route', () => {
    expect(riskSparkline(r)).toEqual([0, 2, 1])
  })

  it('turns scores into an SVG path with the top score at y=0', () => {
    expect(sparklinePath([0, 4], 100, 20)).toBe('M0 20 L100 0')
    expect(sparklinePath([2], 100, 20)).toBe('M0 10 L100 10')
    expect(sparklinePath([], 100, 20)).toBe('')
  })
})
