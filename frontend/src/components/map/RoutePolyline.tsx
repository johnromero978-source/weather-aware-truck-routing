import type { Polyline as LeafletPolyline } from 'leaflet'
import { useEffect, useRef } from 'react'
import { Polyline } from 'react-leaflet'
import type { Route } from '../../types'

interface RoutePolylineProps {
  route: Route
  color: string
  selected: boolean
  onSelect: (routeId: string) => void
}

export function RoutePolyline({ route, color, selected, onSelect }: RoutePolylineProps) {
  const ref = useRef<LeafletPolyline>(null)

  // Keep the selected route drawn above the dimmed ones.
  useEffect(() => {
    if (selected) ref.current?.bringToFront()
  }, [selected])

  const thickness = route.recommended ? 7 : 5
  return (
    <Polyline
      ref={ref}
      positions={route.geometry}
      // A click on the line selects the route and must not reach the map, where it would close the drawer.
      bubblingMouseEvents={false}
      pathOptions={{
        color,
        weight: selected ? thickness + 1 : thickness - 2,
        opacity: selected ? 1 : 0.25,
        lineJoin: 'round',
      }}
      eventHandlers={{ click: () => onSelect(route.id) }}
    />
  )
}
