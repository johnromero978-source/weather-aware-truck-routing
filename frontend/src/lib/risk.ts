import type { RiskLevel } from '../types'

/** Risk levels from best to worst; the index equals the contract's score. */
export const RISK_LEVELS: readonly RiskLevel[] = ['low', 'moderate', 'high', 'severe', 'no_travel']

export const RISK_COLORS: Record<RiskLevel, string> = {
  low: '#2e9e5b',
  moderate: '#f2c230',
  high: '#f08c2a',
  severe: '#d93a35',
  no_travel: '#3b1d4f',
}

export const RISK_LABELS: Record<RiskLevel, string> = {
  low: 'Low',
  moderate: 'Moderate',
  high: 'High',
  severe: 'Severe',
  no_travel: 'No travel',
}

/** Highest score in the contract (`no_travel`). */
export const MAX_RISK_SCORE = RISK_LEVELS.length - 1

/** Text colour for a chip filled with `RISK_COLORS[level]`; every pair passes WCAG AA (4.5:1). */
export const RISK_TEXT_COLORS: Record<RiskLevel, string> = {
  low: '#0f172a',
  moderate: '#0f172a',
  high: '#0f172a',
  severe: '#ffffff',
  no_travel: '#ffffff',
}
