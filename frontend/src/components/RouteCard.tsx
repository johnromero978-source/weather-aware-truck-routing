import { formatDateTime, formatDuration, formatMiles } from '../lib/format'
import type { Route } from '../types'
import { ArrowRightIcon } from './icons'
import { RiskBar } from './RiskBar'
import { RiskSparkline } from './RiskSparkline'
import './RouteCard.css'

interface RouteCardProps {
  route: Route
  color: string
  selected: boolean
  onSelect: (routeId: string) => void
}

export function RouteCard({ route, color, selected, onSelect }: RouteCardProps) {
  return (
    <button
      type="button"
      className={`route-card${selected ? ' route-card--selected' : ''}`}
      aria-pressed={selected}
      onClick={() => onSelect(route.id)}
    >
      <span className="route-card__header">
        <span className="route-card__rank num">#{route.rank}</span>
        <span className="route-card__swatch" style={{ background: color }} aria-hidden="true" />
        <span className="route-card__label">{route.label}</span>
        {route.recommended && <span className="badge">Recommended</span>}
      </span>
      <span className="route-card__metrics">
        <span className="route-card__stats num">
          <strong>{formatMiles(route.distance_mi)}</strong>
          <span>{formatDuration(route.duration_h)}</span>
          <span>Avg risk {route.avg_risk.toFixed(2)} / 4</span>
          <span>Arrives {formatDateTime(route.arrival)}</span>
        </span>
        <RiskSparkline route={route} />
      </span>
      <RiskBar milesByRisk={route.miles_by_risk} />
      <span className="route-card__summary">{route.summary}</span>
      <span className="route-card__details">
        Details
        <ArrowRightIcon size={14} />
      </span>
    </button>
  )
}
