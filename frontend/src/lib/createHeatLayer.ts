import type { Layer } from 'leaflet'
import { HeatLayer } from 'leaflet.heat'
import type { HeatPoint } from './heat'

/** The part of leaflet.heat's layer this app uses, typed on top of Leaflet's `Layer`. */
export type HeatLayerHandle = Layer & { setLatLngs(points: HeatPoint[]): unknown }

interface HeatLayerSettings {
  pane: string
  radius: number
  blur: number
  max: number
  maxZoom: number
  minOpacity: number
  gradient: Record<number, string>
}

/**
 * leaflet.heat ships its own types, but they extend a generic `Layer<...>` that
 * @types/leaflet 1.9 does not declare, so `addTo`/`remove` are lost. This wrapper
 * restores them in one place instead of casting at every call site.
 */
export function createHeatLayer(settings: HeatLayerSettings): HeatLayerHandle {
  return new HeatLayer([], settings) as unknown as HeatLayerHandle
}
