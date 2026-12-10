import { TileLayer } from 'react-leaflet'
import { useMapPane } from '../../hooks/useMapPane'

// Esri's Light Gray Canvas: keyless raster tiles that do not depend on the Referer header (OpenStreetMap's
// volunteer tile servers block browsers that send none), and a quiet grey base that keeps the risk colours
// readable. The labels come as a separate layer so they can sit above the heatmap. VITE_TILE_URL overrides the base.
const ESRI = 'https://services.arcgisonline.com/ArcGIS/rest/services/Canvas'
const BASE_URL = import.meta.env.VITE_TILE_URL ?? `${ESRI}/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`
const LABELS_URL = `${ESRI}/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}`
const ATTRIBUTION =
  'Tiles &copy; <a href="https://www.esri.com">Esri</a> &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors, and the GIS user community'
const TILE_OPTIONS = { maxZoom: 16, referrerPolicy: 'strict-origin-when-cross-origin' } as const

/** Base map plus a labels layer above the heatmap (pane 380: heat is 350, routes 400). */
export function BaseMap() {
  const labelsPane = useMapPane('labels', 380, false)
  return (
    <>
      <TileLayer url={BASE_URL} attribution={ATTRIBUTION} {...TILE_OPTIONS} />
      <TileLayer url={LABELS_URL} pane={labelsPane} {...TILE_OPTIONS} />
    </>
  )
}
