import { RISK_COLORS, RISK_LABELS, RISK_LEVELS } from '../lib/risk'
import type { MilesByRisk } from '../types'
import './RiskBar.css'

interface RiskBarProps {
  milesByRisk: MilesByRisk
}

/** Stacked bar showing how many miles of the route fall in each risk level. */
export function RiskBar({ milesByRisk }: RiskBarProps) {
  const total = RISK_LEVELS.reduce((sum, level) => sum + milesByRisk[level], 0)
  const description = RISK_LEVELS.filter((level) => milesByRisk[level] > 0)
    .map((level) => `${RISK_LABELS[level]} ${Math.round(milesByRisk[level])} mi`)
    .join(', ')

  return (
    <div className="risk-bar" role="img" aria-label={`Miles by risk: ${description}`} title={description}>
      {RISK_LEVELS.map((level) =>
        milesByRisk[level] > 0 ? (
          <span
            key={level}
            style={{ width: `${(milesByRisk[level] / total) * 100}%`, background: RISK_COLORS[level] }}
          />
        ) : null,
      )}
    </div>
  )
}
