import { latLngBounds } from 'leaflet'
import { useEffect } from 'react'
import { useMap } from 'react-leaflet'
import { getDrawerInsets } from '../../lib/drawerInsets'
import type { LatLon } from '../../types'

const PADDING = 48

interface FitBoundsProps {
  /** Points to bring into view; the map refits whenever this array changes. */
  points: LatLon[]
}

export function FitBounds({ points }: FitBoundsProps) {
  const map = useMap()

  useEffect(() => {
    if (points.length === 0) return
    // Selecting a route also opens the drawer, so keep the route clear of it.
    const { right, bottom } = getDrawerInsets(map)
    map.fitBounds(latLngBounds(points), {
      paddingTopLeft: [PADDING, PADDING],
      paddingBottomRight: [PADDING + right, PADDING + bottom],
      maxZoom: 11,
    })
  }, [map, points])

  return null
}
