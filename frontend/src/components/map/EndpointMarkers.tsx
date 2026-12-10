import { divIcon } from 'leaflet'
import { Marker, Tooltip } from 'react-leaflet'
import type { Place } from '../../types'

const originIcon = divIcon({ className: 'endpoint-marker endpoint-marker--origin', html: 'A', iconSize: [28, 28] })
const destinationIcon = divIcon({
  className: 'endpoint-marker endpoint-marker--destination',
  html: 'B',
  iconSize: [28, 28],
})

interface EndpointMarkersProps {
  origin: Place
  destination: Place
}

export function EndpointMarkers({ origin, destination }: EndpointMarkersProps) {
  return (
    <>
      <Marker position={[origin.lat, origin.lon]} icon={originIcon} zIndexOffset={1000}>
        <Tooltip direction="top" offset={[0, -14]}>
          Origin: {origin.name}
        </Tooltip>
      </Marker>
      <Marker position={[destination.lat, destination.lon]} icon={destinationIcon} zIndexOffset={1000}>
        <Tooltip direction="top" offset={[0, -14]}>
          Destination: {destination.name}
        </Tooltip>
      </Marker>
    </>
  )
}
