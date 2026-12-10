import 'leaflet/dist/leaflet.css'
import { memo, useMemo } from 'react'
import { MapContainer, TileLayer } from 'react-leaflet'
import type { LatLon, PlanResponse } from '../../types'
import { CheckpointMarkers } from './CheckpointMarkers'
import { EndpointMarkers } from './EndpointMarkers'
import { FitBounds } from './FitBounds'
import { HeatmapOverlay } from './HeatmapOverlay'
import { RiskLegend } from './RiskLegend'
import { RoutePolyline } from './RoutePolyline'
import './MapView.css'

// CARTO's light_all tiles ('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png') now answer with an
// "API key required" placeholder image, so the default is the standard OSM layer. Set VITE_TILE_URL to override.
const TILE_URL = import.meta.env.VITE_TILE_URL ?? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
const US_CENTER: LatLon = [39.5, -98.35]

interface MapViewProps {
  plan: PlanResponse | null
  selectedRouteId: string | null
  routeColors: Record<string, string>
  onSelectRoute: (routeId: string) => void
}

/** Memoized so it only re-renders when the plan or the selected route changes. */
export const MapView = memo(function MapView({ plan, selectedRouteId, routeColors, onSelectRoute }: MapViewProps) {
  const selectedRoute = plan?.routes.find((route) => route.id === selectedRouteId) ?? null
  const selectedGeometry = selectedRoute?.geometry
  const fitPoints = useMemo(() => selectedGeometry ?? [], [selectedGeometry])

  return (
    <MapContainer className="map" center={US_CENTER} zoom={4} preferCanvas>
      <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} maxZoom={19} />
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
          {selectedRoute && <CheckpointMarkers key={selectedRoute.id} checkpoints={selectedRoute.checkpoints} />}
          <EndpointMarkers origin={plan.origin} destination={plan.destination} />
          <HeatmapOverlay heatmap={plan.heatmap} />
          <RiskLegend />
        </>
      )}
    </MapContainer>
  )
})
