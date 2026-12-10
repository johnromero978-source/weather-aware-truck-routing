import type { Route } from '../../types'
import { RISK_COLORS, RISK_LABELS } from '../../lib/risk'
import type { RouteListSlotProps } from '../slots'
import { peakRisk } from '../shared'
import { Flap } from './Flap'
import { clockDuration, clockTime, dayOffset } from './format'

const COLUMNS = ['Rank', 'Route', 'Mi', 'Time', 'Arrives', 'Risk'] as const

/**
 * The route list as a departures table. Every route is one table body (a main row and a status row) and
 * the whole body is clickable; the route name is the real button, so the keyboard and screen readers get
 * a normal pressable control. The body remounts when a new plan arrives, which replays the flap cascade.
 */
export function DepartureBoard({ routes, colors, selectedRouteId, onSelect }: RouteListSlotProps) {
  const plan = routes.map((r) => `${r.id}:${r.distance_mi}:${r.arrival}`).join('|')
  return (
    <table className="bd-board" aria-label="Departures, best route first">
      <colgroup>
        <col className="bd-col bd-col--rank" />
        <col />
        <col className="bd-col bd-col--mi" />
        <col className="bd-col bd-col--time" />
        <col className="bd-col bd-col--arr" />
        <col className="bd-col bd-col--risk" />
      </colgroup>
      <thead>
        <tr>
          {COLUMNS.map((name) => (
            <th key={name} scope="col">
              {name}
            </th>
          ))}
        </tr>
      </thead>
      {routes.map((route, row) => (
        <BoardRoute
          key={`${plan}#${route.id}`}
          route={route}
          color={colors[route.id]}
          row={row}
          selected={route.id === selectedRouteId}
          onSelect={onSelect}
        />
      ))}
    </table>
  )
}

interface BoardRouteProps {
  route: Route
  color: string
  row: number
  selected: boolean
  onSelect: (routeId: string) => void
}

function BoardRoute({ route, color, row, selected, onSelect }: BoardRouteProps) {
  const peak = peakRisk(route)
  const departure = new Date(new Date(route.arrival).getTime() - route.duration_h * 3_600_000).toISOString()
  const late = dayOffset(departure, route.arrival)

  return (
    <tbody className={`bd-route${selected ? ' bd-route--selected' : ''}`} onClick={() => onSelect(route.id)}>
      <tr className="bd-row">
        <td className="bd-rank">
          <Flap text={String(route.rank)} cells={1} row={row} start={0} />
        </td>
        <th scope="row" className="bd-name">
          <button
            type="button"
            aria-pressed={selected}
            onClick={(event) => {
              event.stopPropagation()
              onSelect(route.id)
            }}
          >
            <span className="bd-line" style={{ background: color }} aria-hidden="true" />
            <Flap text={route.label} row={row} start={1} />
          </button>
        </th>
        <td>
          <Flap text={String(Math.round(route.distance_mi))} cells={4} align="end" row={row} start={8} />
        </td>
        <td>
          <Flap text={clockDuration(route.duration_h)} row={row} start={12} />
        </td>
        <td>
          <Flap text={`${clockTime(route.arrival)}${late > 0 ? `+${late}` : ''}`} cells={7} row={row} start={17} />
        </td>
        <td className="bd-risk">
          <span
            className="bd-lamp"
            style={{ background: RISK_COLORS[peak] }}
            role="img"
            aria-label={`Peak risk ${RISK_LABELS[peak]}, average ${route.avg_risk.toFixed(2)} of 4`}
          />
        </td>
      </tr>
      <tr className="bd-status">
        <td colSpan={6}>
          <Flap
            className={route.recommended ? 'bd-flap--lit' : undefined}
            text={route.recommended ? 'RECOMMENDED' : 'ALTERNATE'}
            row={row}
            start={24}
          />
          <span className="bd-avg num">Avg risk {route.avg_risk.toFixed(2)} / 4</span>
          <span className="bd-summary">{route.summary}</span>
        </td>
      </tr>
    </tbody>
  )
}
