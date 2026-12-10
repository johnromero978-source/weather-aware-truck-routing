import type { LatLon } from '../types'

const EARTH_RADIUS_MI = 3958.7613

const toRadians = (degrees: number): number => (degrees * Math.PI) / 180

/** Great-circle distance in miles between two [lat, lon] points. */
export function haversineMiles(a: LatLon, b: LatLon): number {
  const dLat = toRadians(b[0] - a[0])
  const dLon = toRadians(b[1] - a[1])
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(a[0])) * Math.cos(toRadians(b[0])) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS_MI * Math.asin(Math.min(1, Math.sqrt(h)))
}
