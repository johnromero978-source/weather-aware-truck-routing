import type { Checkpoint, HazardLevel, MilesByRisk, RiskLevel, Route } from '../types'

const SCORE: Record<RiskLevel, number> = { low: 0, moderate: 1, high: 2, severe: 3, no_travel: 4 }

/** Builds a checkpoint; `risk` defaults to the worst hazard level. */
export function checkpoint(mile: number, over: Partial<Checkpoint> & { wind?: HazardLevel; rain?: HazardLevel; snow?: HazardLevel } = {}): Checkpoint {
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

/** Builds a route with sensible defaults; `miles` overrides parts of `miles_by_risk`. */
export function route(id: string, rank: number, over: Partial<Route> & { miles?: Partial<MilesByRisk> } = {}): Route {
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
