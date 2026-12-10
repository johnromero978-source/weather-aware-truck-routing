import { useRef } from 'react'
import { useStopMapEvents } from '../../hooks/useStopMapEvents'
import { RISK_COLORS, RISK_LABELS, RISK_LEVELS } from '../../lib/risk'
import { stretchLayers } from '../../lib/stretchLayers'

// Samples drawn like the map lines: the recommended route is risk-coloured on a dark casing, alternatives are dashed green.
const SEGMENT = 6 // five risk levels across the 30 px sample

export function MapLegend() {
  const ref = useRef<HTMLDivElement>(null)
  useStopMapEvents(ref) // a click on the legend is not a click on the map background

  return (
    <div className="map-legend" ref={ref} aria-label="Map legend">
      <strong>Risk</strong>
      <ul>
        {RISK_LEVELS.map((level) => (
          <li key={level}>
            <span className="map-legend__dot" style={{ background: RISK_COLORS[level] }} aria-hidden="true" />
            <span className="map-legend__label">{RISK_LABELS[level]}</span>
          </li>
        ))}
      </ul>
      <strong className="map-legend__next">Lines</strong>
      <ul className="map-legend__lines">
        <li>
          <svg className="map-legend__line" width="40" height="14" viewBox="0 0 40 14" aria-hidden="true" focusable="false">
            <path d="M5 7H35" stroke="#0f1b17" strokeWidth="11" strokeLinecap="round" opacity="0.9" />
            {RISK_LEVELS.map((level, index) => (
              <g key={level}>
                {/* no_travel gets the white underlay so it reads on the dark casing */}
                {stretchLayers(level).includes('underlay') && (
                  <path d={`M${5 + index * SEGMENT} 7h${SEGMENT}`} stroke="#ffffff" strokeWidth="9" />
                )}
                <path d={`M${5 + index * SEGMENT} 7h${SEGMENT}`} stroke={RISK_COLORS[level]} strokeWidth="7" />
              </g>
            ))}
          </svg>
          Recommended
        </li>
        <li>
          <svg className="map-legend__line" width="40" height="14" viewBox="0 0 40 14" aria-hidden="true" focusable="false">
            <path d="M3 7H37" stroke="#4a6b5d" strokeWidth="4" strokeDasharray="8 8" />
          </svg>
          Alternative
        </li>
        <li className="map-legend__selected">
          <svg className="map-legend__line" width="40" height="14" viewBox="0 0 40 14" aria-hidden="true" focusable="false">
            <path d="M4 7H36" stroke="#ffffff" strokeWidth="12" strokeLinecap="round" />
            <path d="M4 7H36" stroke="#2f5d4c" strokeWidth="8" strokeLinecap="round" />
          </svg>
          Selected
        </li>
      </ul>
    </div>
  )
}
