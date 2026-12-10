import type { Checkpoint, MilesByRisk, RiskLevel, Route } from '../types'
import { formatDuration } from './format'
import { MAX_RISK_SCORE, RISK_LABELS, RISK_LEVELS } from './risk'

export type Factor = 'wind' | 'rain' | 'snow' | 'load'

/** Display order of the factors; also the tie-break order when a stretch has several causes. */
export const FACTORS: readonly Factor[] = ['wind', 'rain', 'snow', 'load']

export interface FactorRisk {
  /** Miles where this factor sets the checkpoint's final risk at moderate or above. */
  miles: number
  /** Worst level reached on those miles; `low` when there are none. */
  worst: RiskLevel
}

export interface WorstSegment {
  fromMile: number
  toMile: number
  level: RiskLevel
  cause: Factor
}

export interface RouteComparison {
  distanceMi: number
  durationH: number
  avgRisk: number
  milesByLevel: MilesByRisk
}

const scoreOf = (level: RiskLevel): number => RISK_LEVELS.indexOf(level)

// Differences below these are rounding noise from the backend (miles to 0.1, risk to 0.01, time to the second).
const MILES_EPSILON = 0.05
const RISK_EPSILON = 0.005
const HOURS_EPSILON = 1 / 120

/** Miles a checkpoint covers: from the previous checkpoint (or the start) up to itself, as in the contract. */
function coveredMiles(checkpoints: Checkpoint[], index: number): number {
  return checkpoints[index].mile - (index > 0 ? checkpoints[index - 1].mile : 0)
}

/** The factors that set a checkpoint's final risk. A load rule is its own factor. */
function settingFactors(checkpoint: Checkpoint): Factor[] {
  if (checkpoint.load_rule !== null) return ['load']
  const factors = (['wind', 'rain', 'snow'] as const).filter((f) => checkpoint.levels[f] === checkpoint.risk)
  return factors.length > 0 ? factors : ['wind']
}

export function riskByFactor(route: Route): Record<Factor, FactorRisk> {
  const result: Record<Factor, FactorRisk> = {
    wind: { miles: 0, worst: 'low' },
    rain: { miles: 0, worst: 'low' },
    snow: { miles: 0, worst: 'low' },
    load: { miles: 0, worst: 'low' },
  }
  route.checkpoints.forEach((checkpoint, index) => {
    if (scoreOf(checkpoint.risk) < 1) return
    const miles = coveredMiles(route.checkpoints, index)
    for (const factor of settingFactors(checkpoint)) {
      result[factor].miles += miles
      if (scoreOf(checkpoint.risk) > scoreOf(result[factor].worst)) result[factor].worst = checkpoint.risk
    }
  })
  return result
}

/** The longest consecutive stretch at the route's worst level; null when the whole route is low. */
export function worstSegment(route: Route): WorstSegment | null {
  const { checkpoints } = route
  const worst = checkpoints.reduce((max, cp) => Math.max(max, scoreOf(cp.risk)), 0)
  if (worst === 0) return null

  let best: { start: number; end: number } | null = null
  for (let i = 0; i < checkpoints.length; i++) {
    if (scoreOf(checkpoints[i].risk) !== worst) continue
    let end = i
    while (end + 1 < checkpoints.length && scoreOf(checkpoints[end + 1].risk) === worst) end++
    const miles = (run: { start: number; end: number }) =>
      checkpoints[run.end].mile - (run.start > 0 ? checkpoints[run.start - 1].mile : 0)
    const candidate = { start: i, end }
    if (!best || miles(candidate) > miles(best)) best = candidate
    i = end
  }
  if (!best) return null

  const votes = new Map<Factor, number>()
  for (const cp of checkpoints.slice(best.start, best.end + 1)) {
    for (const factor of settingFactors(cp)) votes.set(factor, (votes.get(factor) ?? 0) + 1)
  }
  const cause = [...FACTORS].sort((a, b) => (votes.get(b) ?? 0) - (votes.get(a) ?? 0))[0]
  return {
    fromMile: best.start > 0 ? checkpoints[best.start - 1].mile : 0,
    toMile: checkpoints[best.end].mile,
    level: RISK_LEVELS[worst],
    cause,
  }
}

export const FACTOR_NOUNS: Record<Factor, string> = { wind: 'wind', rain: 'rain', snow: 'snow', load: 'load rules' }

function ordinal(n: number): string {
  const suffix = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'
  return `${n}${suffix}`
}

const fmtMiles = (miles: number): string => `${Math.round(miles)} mi`

type Criterion = 'no_travel' | 'severe' | 'high' | 'avg_risk' | 'duration'

/** The first ranking criterion on which `route` differs from `other`, following the backend's sort order. */
function separatingCriterion(route: Route, other: Route): Criterion | null {
  for (const level of ['no_travel', 'severe', 'high'] as const) {
    if (Math.abs(route.miles_by_risk[level] - other.miles_by_risk[level]) > MILES_EPSILON) return level
  }
  if (Math.abs(route.avg_risk - other.avg_risk) > RISK_EPSILON) return 'avg_risk'
  if (Math.abs(route.duration_h - other.duration_h) > HOURS_EPSILON) return 'duration'
  return null
}

const LEVEL_PHRASES: Record<'no_travel' | 'severe' | 'high', string> = {
  no_travel: 'no-travel',
  severe: 'severe',
  high: 'high-risk',
}

function explainWinner(route: Route, other: Route | undefined): string {
  if (!other) return 'Recommended: the only route.'
  const criterion = separatingCriterion(route, other)
  switch (criterion) {
    case null:
      return `Recommended: ties with ${other.label} on every measure and is listed first.`
    case 'avg_risk': {
      const noHigh = route.miles_by_risk.high + route.miles_by_risk.severe + route.miles_by_risk.no_travel < MILES_EPSILON
      return `Recommended: ${noHigh ? 'no high-risk miles and ' : ''}the lowest average risk.`
    }
    case 'duration':
      return `Recommended: same risk as ${other.label} and ${formatDuration(other.duration_h - route.duration_h)} faster.`
    default: {
      const mine = route.miles_by_risk[criterion]
      const theirs = other.miles_by_risk[criterion]
      const phrase = LEVEL_PHRASES[criterion]
      return mine < MILES_EPSILON
        ? `Recommended: no ${phrase} miles (${other.label} has ${fmtMiles(theirs)}).`
        : `Recommended: fewer ${phrase} miles (${fmtMiles(mine)} vs ${fmtMiles(theirs)} on ${other.label}).`
    }
  }
}

/** One plain-English sentence on why `route` sits at its rank, naming the first criterion that separates it from the route above. */
export function explainRank(route: Route, routes: Route[]): string {
  const sorted = [...routes].sort((a, b) => a.rank - b.rank)
  const index = sorted.findIndex((r) => r.id === route.id)
  if (route.rank === 1 || index <= 0) return explainWinner(route, sorted.find((r) => r.id !== route.id))

  const above = sorted[index - 1]
  const prefix = `Ranked ${ordinal(route.rank)}:`
  const criterion = separatingCriterion(route, above)
  switch (criterion) {
    case null:
      return `${prefix} ties with ${above.label} on every measure.`
    case 'duration':
      return `${prefix} same risk as ${above.label} but ${formatDuration(route.duration_h - above.duration_h)} slower.`
    case 'avg_risk': {
      const risk = riskByFactor(route)
      const factor = FACTORS.reduce((top, f) => (risk[f].miles > risk[top].miles ? f : top), FACTORS[0])
      if (risk[factor].miles < MILES_EPSILON) {
        return `${prefix} average risk of ${route.avg_risk.toFixed(2)} vs ${above.avg_risk.toFixed(2)} on ${above.label}.`
      }
      const level = RISK_LABELS[risk[factor].worst].toLowerCase()
      return `${prefix} ${fmtMiles(risk[factor].miles)} of ${level} ${FACTOR_NOUNS[factor]} raise its average risk to ${route.avg_risk.toFixed(2)}.`
    }
    default:
      return `${prefix} ${fmtMiles(route.miles_by_risk[criterion])} of ${LEVEL_PHRASES[criterion].replace('-risk', '')} risk, ${fmtMiles(above.miles_by_risk[criterion])} on ${above.label}.`
  }
}

/** Signed differences of `route` against the recommended route (positive = `route` has more). */
export function compareRoutes(route: Route, recommended: Route): RouteComparison {
  const milesByLevel = Object.fromEntries(
    RISK_LEVELS.map((level) => [level, route.miles_by_risk[level] - recommended.miles_by_risk[level]]),
  ) as MilesByRisk
  return {
    distanceMi: route.distance_mi - recommended.distance_mi,
    durationH: route.duration_h - recommended.duration_h,
    avgRisk: route.avg_risk - recommended.avg_risk,
    milesByLevel,
  }
}

const sign = (n: number): string => (n < 0 ? '-' : '+')

/** 42.2 -> "+42 mi". */
export function formatDeltaMiles(miles: number): string {
  const rounded = Math.round(Math.abs(miles))
  return rounded === 0 ? 'same distance' : `${sign(miles)}${rounded} mi`
}

/** 2.85 -> "+2 h 51 min". */
export function formatDeltaDuration(hours: number): string {
  const totalMin = Math.round(Math.abs(hours) * 60)
  if (totalMin === 0) return 'same time'
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  const text = h === 0 ? `${m} min` : formatDuration(totalMin / 60)
  return `${sign(hours)}${text}`
}

/** 0.04 -> "+0.04". */
export function formatDeltaRisk(delta: number): string {
  const rounded = Math.round(Math.abs(delta) * 100) / 100
  return rounded === 0 ? 'same risk' : `${sign(delta)}${rounded.toFixed(2)}`
}

/** Checkpoint scores (0-4) along the route. */
export function riskSparkline(route: Route): number[] {
  return route.checkpoints.map((checkpoint) => checkpoint.score)
}

const round1 = (n: number): number => Math.round(n * 10) / 10

/** SVG path for a sparkline of scores in a `width` x `height` box; the top score (4) sits at y = 0. */
export function sparklinePath(scores: number[], width: number, height: number): string {
  if (scores.length === 0) return ''
  const y = (score: number) => round1(height - (score / MAX_RISK_SCORE) * height)
  if (scores.length === 1) return `M0 ${y(scores[0])} L${width} ${y(scores[0])}`
  return scores
    .map((score, i) => `${i === 0 ? 'M' : 'L'}${round1((i / (scores.length - 1)) * width)} ${y(score)}`)
    .join(' ')
}
