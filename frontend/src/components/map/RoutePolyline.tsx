import type { FeatureGroup as LeafletFeatureGroup, PathOptions } from 'leaflet'
import { Fragment, useEffect, useMemo, useRef, type RefObject } from 'react'
import { FeatureGroup, Polyline } from 'react-leaflet'
import { RISK_COLORS, RISK_LEVELS } from '../../lib/risk'
import { routeDrawOrder } from '../../lib/routeDrawOrder'
import { riskStretches } from '../../lib/routeStretches'
import { stretchLayers } from '../../lib/stretchLayers'
import type { RiskLevel, Route } from '../../types'

type Groups = RefObject<Map<string, LeafletFeatureGroup>>

const ROUND = { lineCap: 'round', lineJoin: 'round' } as const

// The recommended route is a dark casing with the risk-coloured stretches on top, selected or not.
const RECOMMENDED_CASING: PathOptions = { color: '#0f1b17', weight: 11, opacity: 0.9, ...ROUND }
// While an alternative is selected the recommended route steps back so the selected line dominates.
const RECOMMENDED_CASING_DIMMED: PathOptions = { ...RECOMMENDED_CASING, opacity: 0.55 }
// no_travel (#3b1d4f) vanishes on the dark casing, so its stretch sits on a white underlay.
const NO_TRAVEL_UNDERLAY: PathOptions = { color: '#ffffff', weight: 9, opacity: 1, ...ROUND }
const NO_TRAVEL_UNDERLAY_DIMMED: PathOptions = { ...NO_TRAVEL_UNDERLAY, opacity: 0.55 }
const STRETCH_STYLES = Object.fromEntries(
  RISK_LEVELS.map((level) => [level, { color: RISK_COLORS[level], weight: 7, opacity: 1, ...ROUND }]),
) as Record<RiskLevel, PathOptions>
const STRETCH_STYLES_DIMMED = Object.fromEntries(
  RISK_LEVELS.map((level) => [level, { ...STRETCH_STYLES[level], opacity: 0.55 }]),
) as Record<RiskLevel, PathOptions>

// Alternatives are neutral: muted and dashed (butt caps keep the gaps open), solid with a light casing when selected.
const ALTERNATIVE: PathOptions = { color: '#4a6b5d', weight: 4, opacity: 1, dashArray: '8 8', lineJoin: 'round' }
const ALTERNATIVE_SELECTED: PathOptions = { color: '#2f5d4c', weight: 8, opacity: 1, ...ROUND }
const ALTERNATIVE_SELECTED_CASING: PathOptions = { color: '#ffffff', weight: 12, opacity: 1, ...ROUND }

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

  const alternativeSelected = routes.some((route) => route.id === selectedRouteId && !route.recommended)
  return routes.map((route) => (
    <RoutePolyline
      key={route.id}
      route={route}
      selected={route.id === selectedRouteId}
      dimmed={alternativeSelected}
      groups={groups}
      onSelect={onSelect}
    />
  ))
}

interface RoutePolylineProps {
  route: Route
  selected: boolean
  /** The recommended route steps back while an alternative is selected. */
  dimmed: boolean
  groups: Groups
  onSelect: (routeId: string) => void
}

function RoutePolyline({ route, selected, dimmed, groups, onSelect }: RoutePolylineProps) {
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
        <RecommendedLines route={route} dimmed={dimmed} eventHandlers={eventHandlers} />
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
  dimmed: boolean
  eventHandlers: { click: () => void }
}

function RecommendedLines({ route, dimmed, eventHandlers }: RecommendedLinesProps) {
  // Computed once per route: slider ticks and drawer state never reach this component.
  const stretches = useMemo(() => riskStretches(route), [route])
  const stretchStyles = dimmed ? STRETCH_STYLES_DIMMED : STRETCH_STYLES
  return (
    <>
      <Polyline
        positions={route.geometry}
        bubblingMouseEvents={false}
        pathOptions={dimmed ? RECOMMENDED_CASING_DIMMED : RECOMMENDED_CASING}
        eventHandlers={eventHandlers}
      />
      {stretches.map((stretch, index) => (
        // Keyed with the layer so a stretch's underlay and stroke are created together, underlay first.
        <Fragment key={index}>
          {stretchLayers(stretch.level).map((layer) => (
            <Polyline
              key={layer}
              positions={stretch.positions}
              bubblingMouseEvents={false}
              pathOptions={layer === 'underlay' ? (dimmed ? NO_TRAVEL_UNDERLAY_DIMMED : NO_TRAVEL_UNDERLAY) : stretchStyles[stretch.level]}
              eventHandlers={eventHandlers}
            />
          ))}
        </Fragment>
      ))}
    </>
  )
}
