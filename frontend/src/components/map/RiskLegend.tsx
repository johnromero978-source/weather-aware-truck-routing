import { useRef } from 'react'
import { useStopMapEvents } from '../../hooks/useStopMapEvents'
import { RISK_COLORS, RISK_LABELS, RISK_LEVELS } from '../../lib/risk'

export function RiskLegend() {
  const ref = useRef<HTMLDivElement>(null)
  useStopMapEvents(ref) // a click on the legend is not a click on the map background

  return (
    <div className="map-legend" ref={ref} aria-label="Risk legend">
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
