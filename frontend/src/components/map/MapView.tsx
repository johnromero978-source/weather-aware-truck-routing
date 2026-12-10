import 'leaflet/dist/leaflet.css'
import { memo, useMemo } from 'react'
import { MapContainer, useMapEvents } from 'react-leaflet'
import type { FocusedCheckpoint, LatLon, PlanResponse } from '../../types'
import { BaseMap } from './BaseMap'
import { CheckpointMarkers } from './CheckpointMarkers'
import { EndpointMarkers } from './EndpointMarkers'
import { FitBounds } from './FitBounds'
import { HeatmapOverlay } from './HeatmapOverlay'
import { MapLegend } from './MapLegend'
import { RouteLines } from './RoutePolyline'
import './MapView.css'

const US_CENTER: LatLon = [39.5, -98.35]

interface MapViewProps {
  plan: PlanResponse | null
  selectedRouteId: string | null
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
          <RouteLines routes={plan.routes} selectedRouteId={selectedRouteId} onSelect={onSelectRoute} />
          {selectedRoute && (
            <CheckpointMarkers
              key={selectedRoute.id}
              checkpoints={selectedRoute.checkpoints}
              focus={focusedCheckpoint?.routeId === selectedRoute.id ? focusedCheckpoint : null}
            />
          )}
          <EndpointMarkers origin={plan.origin} destination={plan.destination} />
          <HeatmapOverlay heatmap={plan.heatmap} />
          <MapLegend />
        </>
      )}
    </MapContainer>
  )
})
