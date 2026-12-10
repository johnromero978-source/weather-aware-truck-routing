import { formatDayTime, formatDuration, formatMiles } from '../lib/format'
import { routeLetter } from '../lib/routeLetter'
import type { Route } from '../types'
import { ArrowRightIcon } from './icons'
import { RiskBar } from './RiskBar'
import { RouteShield } from './sign/Shield'
import './RouteCard.css'

interface RouteCardProps {
  route: Route
  selected: boolean
  onSelect: (routeId: string) => void
}

/** A route as a guide sign: shield, name, distance and time plates; the recommended one carries a yellow plate. */
export function RouteCard({ route, selected, onSelect }: RouteCardProps) {
  return (
    <button
      type="button"
      className={`route-card${selected ? ' route-card--selected' : ''}`}
      aria-pressed={selected}
      onClick={() => onSelect(route.id)}
    >
      <span className="route-card__sign">
        <span className="route-card__top">
          <RouteShield letter={routeLetter(route)} label={route.label} />
          <span className="route-card__name">{route.label}</span>
          <span className="route-card__rank num">#{route.rank}</span>
        </span>
        <span className="route-card__plates num">
          <span className="route-card__plate">{formatMiles(route.distance_mi)}</span>
          <span className="route-card__plate">{formatDuration(route.duration_h)}</span>
        </span>
        <span className="route-card__meta num">
          Arrives {formatDayTime(route.arrival)} · Avg risk {route.avg_risk.toFixed(2)} / 4
        </span>
        <RiskBar milesByRisk={route.miles_by_risk} />
        <span className="route-card__summary">{route.summary}</span>
        <span className="route-card__go">
          Details
          <ArrowRightIcon size={16} />
        </span>
      </span>
      {route.recommended && (
        <span className="route-card__supplement">
          <span className="route-card__supplement-plate">Recommended</span>
        </span>
      )}
    </button>
  )
}
