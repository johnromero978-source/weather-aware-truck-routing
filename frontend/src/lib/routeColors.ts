import type { Route } from '../types'

// Distinct from the risk colors so a route line is never mistaken for a risk level.
const ROUTE_PALETTE = ['#2563eb', '#0d9488', '#64748b']

/** Maps route id -> line color, assigned in rank order (the best route is blue). */
export function assignRouteColors(routes: Route[]): Record<string, string> {
  const ordered = [...routes].sort((a, b) => a.rank - b.rank)
  return Object.fromEntries(ordered.map((route, i) => [route.id, ROUTE_PALETTE[i % ROUTE_PALETTE.length]]))
}
