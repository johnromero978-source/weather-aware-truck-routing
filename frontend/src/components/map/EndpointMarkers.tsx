import { Marker, Tooltip } from 'react-leaflet'
import type { Place } from '../../types'
import { createPinIcon } from './pinIcon'

const originIcon = createPinIcon('A', 'origin')
const destinationIcon = createPinIcon('B', 'destination')

interface EndpointMarkersProps {
  origin: Place
  destination: Place
}

export function EndpointMarkers({ origin, destination }: EndpointMarkersProps) {
  return (
    <>
      <Marker position={[origin.lat, origin.lon]} icon={originIcon} zIndexOffset={1000}>
        <Tooltip direction="top">Origin: {origin.name}</Tooltip>
      </Marker>
      <Marker position={[destination.lat, destination.lon]} icon={destinationIcon} zIndexOffset={1000}>
        <Tooltip direction="top">Destination: {destination.name}</Tooltip>
      </Marker>
    </>
  )
}
