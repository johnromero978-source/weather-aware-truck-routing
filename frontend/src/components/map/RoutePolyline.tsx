import type { FeatureGroup as LeafletFeatureGroup, PathOptions } from 'leaflet'
import { Fragment, useEffect, useMemo, useRef, type RefObject } from 'react'
import { FeatureGroup, Polyline } from 'react-leaflet'
import { RISK_COLORS, RISK_LEVELS } from '../../lib/risk'
import { routeDrawOrder } from '../../lib/routeDrawOrder'
import { riskStretches } from '../../lib/routeStretches'
import type { RiskLevel, Route } from '../../types'

type Groups = RefObject<Map<string, LeafletFeatureGroup>>

const ROUND = { lineCap: 'round', lineJoin: 'round' } as const

// The recommended route is a dark casing with the risk-coloured stretches on top, selected or not.
const RECOMMENDED_CASING: PathOptions = { color: '#0f1b17', weight: 11, opacity: 0.9, ...ROUND }
const STRETCH_STYLES = Object.fromEntries(
  RISK_LEVELS.map((level) => [level, { color: RISK_COLORS[level], weight: 7, opacity: 1, ...ROUND }]),
) as Record<RiskLevel, PathOptions>

// Alternatives are neutral: muted and dashed (butt caps keep the gaps open), solid with a light casing when selected.
const ALTERNATIVE: PathOptions = { color: '#5f7f72', weight: 4, opacity: 0.75, dashArray: '8 8', lineJoin: 'round' }
const ALTERNATIVE_SELECTED: PathOptions = { color: '#2f5d4c', weight: 6, opacity: 1, ...ROUND }
const ALTERNATIVE_SELECTED_CASING: PathOptions = { color: '#ffffff', weight: 9, opacity: 0.9, ...ROUND }

interface RouteLinesProps {
  routes: Route[]
  selectedRouteId: string | null
  onSelect: (routeId: string) => void
}

/** Every route line of the plan. After each render the selected route is brought above the others. */
export function RouteLines({ routes, selectedRouteId, onSelect }: RouteLinesProps) {
  const groups = useRef(new Map<string, LeafletFeatureGroup>())

  useEffect(() => {
    for (const id of routeDrawOrder(routes, selectedRouteId)) groups.current.get(id)?.bringToFront()
  }, [routes, selectedRouteId])

  return routes.map((route) => (
    <RoutePolyline key={route.id} route={route} selected={route.id === selectedRouteId} groups={groups} onSelect={onSelect} />
  ))
}

interface RoutePolylineProps {
  route: Route
  selected: boolean
  groups: Groups
  onSelect: (routeId: string) => void
}

function RoutePolyline({ route, selected, groups, onSelect }: RoutePolylineProps) {
  // A click on any line of the route selects it and must not reach the map, where it would close the drawer.
  const eventHandlers = useMemo(() => ({ click: () => onSelect(route.id) }), [route.id, onSelect])

  return (
    <FeatureGroup
      ref={(group) => {
        if (group) groups.current.set(route.id, group)
        else groups.current.delete(route.id)
      }}
    >
      {route.recommended ? (
        <RecommendedLines route={route} eventHandlers={eventHandlers} />
      ) : (
        // Keyed by selection so the casing and the line are created together, casing first (it draws below).
        <Fragment key={String(selected)}>
          {selected && (
            <Polyline
              positions={route.geometry}
              bubblingMouseEvents={false}
              pathOptions={ALTERNATIVE_SELECTED_CASING}
              eventHandlers={eventHandlers}
            />
          )}
          <Polyline
            positions={route.geometry}
            bubblingMouseEvents={false}
            pathOptions={selected ? ALTERNATIVE_SELECTED : ALTERNATIVE}
            eventHandlers={eventHandlers}
          />
        </Fragment>
      )}
    </FeatureGroup>
  )
}

interface RecommendedLinesProps {
  route: Route
  eventHandlers: { click: () => void }
}

function RecommendedLines({ route, eventHandlers }: RecommendedLinesProps) {
  // Computed once per route: slider ticks and drawer state never reach this component.
  const stretches = useMemo(() => riskStretches(route), [route])
  return (
    <>
      <Polyline
        positions={route.geometry}
        bubblingMouseEvents={false}
        pathOptions={RECOMMENDED_CASING}
        eventHandlers={eventHandlers}
      />
      {stretches.map((stretch, index) => (
        <Polyline
          key={index}
          positions={stretch.positions}
          bubblingMouseEvents={false}
          pathOptions={STRETCH_STYLES[stretch.level]}
          eventHandlers={eventHandlers}
        />
      ))}
    </>
  )
}
