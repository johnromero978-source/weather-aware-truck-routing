import { latLngBounds } from 'leaflet'
import { useEffect } from 'react'
import { useMap } from 'react-leaflet'
import type { LatLon } from '../../types'

interface FitBoundsProps {
  /** Points to bring into view; the map refits whenever this array changes. */
  points: LatLon[]
}

export function FitBounds({ points }: FitBoundsProps) {
  const map = useMap()

  useEffect(() => {
    if (points.length === 0) return
    map.fitBounds(latLngBounds(points), { padding: [48, 48], maxZoom: 11 })
  }, [map, points])

  return null
}
