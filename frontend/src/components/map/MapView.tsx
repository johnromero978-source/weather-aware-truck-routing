import 'leaflet/dist/leaflet.css'
import { memo, useMemo } from 'react'
import { MapContainer, useMapEvents } from 'react-leaflet'
import type { FocusedCheckpoint, LatLon, PlanResponse } from '../../types'
import { BaseMap } from './BaseMap'
import { CheckpointMarkers } from './CheckpointMarkers'
import { EndpointMarkers } from './EndpointMarkers'
import { FitBounds } from './FitBounds'
import { HeatmapOverlay } from './HeatmapOverlay'
import { RiskLegend } from './RiskLegend'
import { RoutePolyline } from './RoutePolyline'
import './MapView.css'

const US_CENTER: LatLon = [39.5, -98.35]

interface MapViewProps {
  plan: PlanResponse | null
  selectedRouteId: string | null
  routeColors: Record<string, string>
  focusedCheckpoint: FocusedCheckpoint | null
  onSelectRoute: (routeId: string) => void
  /** A click on the map background (not on a route or marker). */
  onBackgroundClick: () => void
}

function BackgroundClick({ onClick }: { onClick: () => void }) {
  useMapEvents({ click: onClick })
  return null
}

/**
 * Memoized so it only re-renders when the plan, the selected route or the focused checkpoint changes.
 * Every prop must stay referentially stable between those events (the drawer opening must not touch the map).
 */
export const MapView = memo(function MapView({
  plan,
  selectedRouteId,
  routeColors,
  focusedCheckpoint,
  onSelectRoute,
  onBackgroundClick,
}: MapViewProps) {
  const selectedRoute = plan?.routes.find((route) => route.id === selectedRouteId) ?? null
  const selectedGeometry = selectedRoute?.geometry
  const fitPoints = useMemo(() => selectedGeometry ?? [], [selectedGeometry])

  return (
    <MapContainer className="map" center={US_CENTER} zoom={4} preferCanvas>
      <BaseMap />
      <BackgroundClick onClick={onBackgroundClick} />
      {plan && (
        <>
          <FitBounds points={fitPoints} />
          {plan.routes.map((route) => (
            <RoutePolyline
              key={route.id}
              route={route}
              color={routeColors[route.id]}
              selected={route.id === selectedRouteId}
              onSelect={onSelectRoute}
            />
          ))}
          {selectedRoute && (
            <CheckpointMarkers
              key={selectedRoute.id}
              checkpoints={selectedRoute.checkpoints}
              focus={focusedCheckpoint?.routeId === selectedRoute.id ? focusedCheckpoint : null}
            />
          )}
          <EndpointMarkers origin={plan.origin} destination={plan.destination} />
          <HeatmapOverlay heatmap={plan.heatmap} />
          <RiskLegend />
        </>
      )}
    </MapContainer>
  )
})
