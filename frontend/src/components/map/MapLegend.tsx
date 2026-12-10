import { useRef } from 'react'
import { useStopMapEvents } from '../../hooks/useStopMapEvents'
import { RISK_COLORS, RISK_LABELS, RISK_LEVELS } from '../../lib/risk'

// Samples drawn like the map lines: the recommended route is risk-coloured on a dark casing, alternatives are dashed green.
const SAMPLE_LEVELS = RISK_LEVELS.slice(0, 4)

export function MapLegend() {
  const ref = useRef<HTMLDivElement>(null)
  useStopMapEvents(ref) // a click on the legend is not a click on the map background

  return (
    <div className="map-legend" ref={ref} aria-label="Map legend">
      <strong>Risk</strong>
      <ul>
        {RISK_LEVELS.map((level) => (
          <li key={level}>
            <span className="map-legend__dot" style={{ background: RISK_COLORS[level] }} />
            {RISK_LABELS[level]}
          </li>
        ))}
      </ul>
      <strong className="map-legend__next">Lines</strong>
      <ul>
        <li>
          <svg className="map-legend__line" width="40" height="14" viewBox="0 0 40 14" aria-hidden="true" focusable="false">
            <path d="M5 7H35" stroke="#0f1b17" strokeWidth="11" strokeLinecap="round" opacity="0.9" />
            {SAMPLE_LEVELS.map((level, index) => (
              <path key={level} d={`M${5 + index * 7.5} 7h7.5`} stroke={RISK_COLORS[level]} strokeWidth="7" />
            ))}
          </svg>
          Recommended
        </li>
        <li>
          <svg className="map-legend__line" width="40" height="14" viewBox="0 0 40 14" aria-hidden="true" focusable="false">
            <path d="M3 7H37" stroke="#5f7f72" strokeWidth="4" strokeDasharray="8 8" opacity="0.75" />
          </svg>
          Alternative
        </li>
      </ul>
    </div>
  )
}
