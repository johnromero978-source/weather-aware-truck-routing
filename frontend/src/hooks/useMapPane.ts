import { useMap } from 'react-leaflet'

/** Returns the name of a map pane with the given stacking order, creating it once. */
export function useMapPane(name: string, zIndex: number, interactive = true): string {
  const map = useMap()
  const pane = map.getPane(name) ?? map.createPane(name)
  pane.style.zIndex = String(zIndex)
  pane.style.pointerEvents = interactive ? '' : 'none'
  return name
}
