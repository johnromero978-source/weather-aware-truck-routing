import { divIcon } from 'leaflet'

const PIN_WIDTH = 28
const PIN_HEIGHT = 36

/** Teardrop pin; its bottom tip sits on the place, so the city label next to it stays readable. */
export function createPinIcon(letter: string, variant: 'origin' | 'destination') {
  return divIcon({
    className: `endpoint-pin endpoint-pin--${variant}`,
    html:
      `<svg width="${PIN_WIDTH}" height="${PIN_HEIGHT}" viewBox="0 0 28 36" aria-hidden="true">` +
      '<path d="M14 35C14 35 2 22.5 2 13.5a12 12 0 0 1 24 0C26 22.5 14 35 14 35z" />' +
      `<text x="14" y="18" text-anchor="middle">${letter}</text></svg>`,
    iconSize: [PIN_WIDTH, PIN_HEIGHT],
    iconAnchor: [PIN_WIDTH / 2, PIN_HEIGHT],
    tooltipAnchor: [0, -PIN_HEIGHT],
  })
}
