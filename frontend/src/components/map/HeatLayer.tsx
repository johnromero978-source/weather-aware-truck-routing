import L from 'leaflet'
import { useEffect, useRef } from 'react'
import { useMap } from 'react-leaflet'
import { useMapPane } from '../../hooks/useMapPane'
import type { HeatGrid } from '../../lib/heatRaster'

interface HeatLayerProps {
  grid: HeatGrid
  /** One precomputed image (data URL) per forecast hour. */
  urls: string[]
  hour: number
  visible: boolean
}

/**
 * Renders the weather heatmap as a single image overlay stretched over the grid.
 * The grid is regular, so one pixel per cell is exact; the browser's smoothing
 * blends neighbouring cells instead of leaving blocks. Colour and transparency
 * live in the pixels (same colours as the legend), so the overlay itself is fully
 * opaque. Note: the image is aligned in lat/lon while the map is Web Mercator, so
 * it is stretched slightly towards the poles (negligible over a 0.25 degree grid).
 * Changing the hour only swaps the image URL, at most once per animation frame.
 */
export function HeatLayer({ grid, urls, hour, visible }: HeatLayerProps) {
  const map = useMap()
  const pane = useMapPane('heat', 350, false) // below routes, ignores the mouse
  const overlayRef = useRef<L.ImageOverlay | null>(null)

  useEffect(() => {
    const bounds = L.latLngBounds([grid.south, grid.west], [grid.north, grid.east])
    const overlay = L.imageOverlay(urls[0] ?? '', bounds, {
      pane,
      opacity: 1,
      interactive: false,
      className: 'heat-image',
    })
    overlayRef.current = overlay
    return () => {
      overlay.remove()
      overlayRef.current = null
    }
    // urls[0] only seeds the first image; later hours are applied by the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grid, pane])

  useEffect(() => {
    const overlay = overlayRef.current
    if (!overlay) return
    if (visible) overlay.addTo(map)
    else overlay.remove()
  }, [map, visible, grid, pane])

  useEffect(() => {
    if (!visible) return
    const frame = requestAnimationFrame(() => {
      const url = urls[hour]
      if (url) overlayRef.current?.setUrl(url)
    })
    return () => cancelAnimationFrame(frame)
  }, [urls, hour, visible, grid])

  return null
}
