import type { Map as LeafletMap } from 'leaflet'

export interface Insets {
  right: number
  bottom: number
}

const NONE: Insets = { right: 0, bottom: 0 }
// Keep at least this share of the map visible above a bottom sheet.
const MAX_SHEET_SHARE = 0.6

/**
 * Space the open route drawer takes from the map: a strip on the right on desktop, the bottom on narrow screens.
 * Read from the DOM so the CSS stays the single source of the drawer's size.
 */
export function getDrawerInsets(map: LeafletMap): Insets {
  const pane = map.getContainer().closest('.map-pane')
  if (!pane?.classList.contains('map-pane--drawer-open')) return NONE
  const drawer = pane.querySelector<HTMLElement>('.route-drawer')
  if (!drawer) return NONE

  if (window.matchMedia('(max-width: 760px)').matches) {
    return { right: 0, bottom: Math.min(drawer.offsetHeight, map.getSize().y * MAX_SHEET_SHARE) }
  }
  return { right: drawer.offsetWidth, bottom: 0 }
}
