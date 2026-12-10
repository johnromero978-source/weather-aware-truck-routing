import { useEffect, useRef } from 'react'
import { useMap } from 'react-leaflet'
import { useMapPane } from '../../hooks/useMapPane'
import { createHeatLayer, type HeatLayerHandle } from '../../lib/createHeatLayer'
import type { HeatPoint } from '../../lib/heat'

interface HeatLayerProps {
  /** One precomputed array of points per forecast hour. */
  frames: HeatPoint[][]
  hour: number
  visible: boolean
}

const HEAT_OPTIONS = {
  radius: 26,
  blur: 22,
  max: 1,
  maxZoom: 7, // full intensity from zoom 7 up, so the corridor stays visible when zoomed out
  minOpacity: 0.3,
  gradient: { 0.2: '#f2c230', 0.5: '#f08c2a', 0.8: '#d93a35', 1: '#7a1f5c' },
}

/**
 * Renders the weather heatmap. The leaflet.heat layer is created once; changing the
 * hour only swaps its points (at most once per animation frame), so the map and
 * the React tree are never rebuilt while the slider moves.
 */
export function HeatLayer({ frames, hour, visible }: HeatLayerProps) {
  const map = useMap()
  const pane = useMapPane('heat', 350, false) // below routes, ignores the mouse
  const layerRef = useRef<HeatLayerHandle | null>(null)

  useEffect(() => {
    const layer = createHeatLayer({ ...HEAT_OPTIONS, pane })
    layerRef.current = layer
    return () => {
      layer.remove()
      layerRef.current = null
    }
  }, [pane])

  useEffect(() => {
    const layer = layerRef.current
    if (!layer) return
    if (visible) layer.addTo(map)
    else layer.remove()
  }, [map, visible, pane])

  useEffect(() => {
    if (!visible) return
    const frame = requestAnimationFrame(() => layerRef.current?.setLatLngs(frames[hour] ?? []))
    return () => cancelAnimationFrame(frame)
  }, [frames, hour, visible])

  return null
}
