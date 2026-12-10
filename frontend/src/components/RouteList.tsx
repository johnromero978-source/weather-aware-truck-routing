import type { CSSProperties } from 'react'
import type { Route } from '../types'
import { RouteCard } from './RouteCard'
import './RouteList.css'

interface RouteListProps {
  routes: Route[]
  colors: Record<string, string>
  selectedRouteId: string
  onSelect: (routeId: string) => void
}

export function RouteList({ routes, colors, selectedRouteId, onSelect }: RouteListProps) {
  return (
    <ul className="route-list">
      {routes.map((route, index) => (
        <li key={route.id} style={{ '--index': index } as CSSProperties}>
          <RouteCard
            route={route}
            color={colors[route.id]}
            selected={route.id === selectedRouteId}
            onSelect={onSelect}
          />
        </li>
      ))}
    </ul>
  )
}
