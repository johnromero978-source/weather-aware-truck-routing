import { RISK_COLORS, RISK_LABELS, RISK_LEVELS } from '../../lib/risk'

export function RiskLegend() {
  return (
    <div className="map-legend" aria-label="Risk legend">
      <strong>Risk</strong>
      <ul>
        {RISK_LEVELS.map((level) => (
          <li key={level}>
            <span className="map-legend__dot" style={{ background: RISK_COLORS[level] }} />
            {RISK_LABELS[level]}
          </li>
        ))}
      </ul>
    </div>
  )
}
