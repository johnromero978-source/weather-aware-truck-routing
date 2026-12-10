import { RISK_LEVELS } from '../lib/risk'
import type { RiskLevel, Route } from '../types'

const RANK_LETTERS = 'ABCDEFGH'

/** The letter in a route label ("Route C" -> "C"); a letter for the rank when the label has none. */
export function routeLetter(route: Route): string {
  const match = /(?:^|\s)([A-Za-z0-9])\s*$/.exec(route.label.trim())
  return match ? match[1].toUpperCase() : (RANK_LETTERS[route.rank - 1] ?? String(route.rank))
}

/** The worst risk level a route reaches on any mile. */
export function peakRisk(route: Route): RiskLevel {
  return [...RISK_LEVELS].reverse().find((level) => route.miles_by_risk[level] > 0) ?? 'low'
}

/** "Dallas, Texas, US" -> "Dallas". */
export function shortPlace(name: string): string {
  return name.split(',')[0].trim()
}
