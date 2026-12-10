import { DomEvent } from 'leaflet'
import { useEffect, type RefObject } from 'react'

/** Stops clicks, double clicks and wheel events on an overlay from reaching the map underneath. */
export function useStopMapEvents(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!ref.current) return
    DomEvent.disableClickPropagation(ref.current)
    DomEvent.disableScrollPropagation(ref.current)
  }, [ref])
}
