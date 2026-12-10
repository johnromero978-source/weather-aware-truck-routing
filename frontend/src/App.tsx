import { useMemo, useState } from 'react'
import { isMockEnabled } from './api'
import { Notice } from './components/Notice'
import { PlanForm } from './components/PlanForm'
import { RouteList } from './components/RouteList'
import { MapView } from './components/map/MapView'
import { usePlan } from './hooks/usePlan'
import { assignRouteColors } from './lib/routeColors'
import type { PlanRequest } from './types'
import './App.css'

export default function App() {
  const { state, submit } = usePlan()
  const [pickedRouteId, setPickedRouteId] = useState<string | null>(null)

  // While loading or after an error, keep showing the last successful plan.
  const plan = state.status === 'success' ? state.plan : state.status === 'idle' ? null : state.previous
  const selectedRouteId = pickedRouteId ?? plan?.recommended_route_id ?? null

  const sortedRoutes = useMemo(() => (plan ? [...plan.routes].sort((a, b) => a.rank - b.rank) : []), [plan])
  const routeColors = useMemo(() => assignRouteColors(sortedRoutes), [sortedRoutes])

  function handleSubmit(request: PlanRequest) {
    setPickedRouteId(null)
    void submit(request)
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <header className="sidebar__header">
          <h1>Weather-Aware Truck Routing</h1>
          <p>Pick the safest route by weather, load weight and travel time.</p>
          {isMockEnabled() && <span className="sidebar__mock">Mock data</span>}
        </header>

        <PlanForm loading={state.status === 'loading'} onSubmit={handleSubmit} />

        <section className="sidebar__results" aria-live="polite">
          {state.status === 'error' && (
            <Notice kind="error" title="Could not plan the trip">
              {state.message}
            </Notice>
          )}
          {state.status === 'idle' && (
            <Notice kind="empty" title="No trip planned yet">
              Enter an origin, a destination and a departure time, then press Plan routes to compare the three
              route options.
            </Notice>
          )}
          {plan && selectedRouteId && (
            <>
              <h2>{sortedRoutes.length} routes, best first</h2>
              <RouteList
                routes={sortedRoutes}
                colors={routeColors}
                selectedRouteId={selectedRouteId}
                onSelect={setPickedRouteId}
              />
            </>
          )}
        </section>
      </aside>

      <main className="map-pane">
        <MapView
          plan={plan}
          selectedRouteId={selectedRouteId}
          routeColors={routeColors}
          onSelectRoute={setPickedRouteId}
        />
      </main>
    </div>
  )
}
