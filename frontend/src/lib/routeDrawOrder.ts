import type { Route } from '../types'

/**
 * Route ids from the bottom layer to the top on the map: alternatives first (the worst rank lowest),
 * then the recommended route, and the selected route last so it is never hidden by another line.
 */
export function routeDrawOrder(routes: Pick<Route, 'id' | 'recommended' | 'rank'>[], selectedId: string | null): string[] {
  const layer = (route: Pick<Route, 'id' | 'recommended'>) => (route.id === selectedId ? 2 : route.recommended ? 1 : 0)
  return [...routes].sort((a, b) => layer(a) - layer(b) || b.rank - a.rank).map((route) => route.id)
}
