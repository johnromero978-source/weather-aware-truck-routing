import { useCallback, useMemo, useState } from 'react'
import { isMockEnabled } from './api'
import { Notice } from './components/Notice'
import { PlanForm } from './components/PlanForm'
import { RouteDrawer } from './components/drawer/RouteDrawer'
import { RouteList } from './components/RouteList'
import { MapView } from './components/map/MapView'
import { usePlan } from './hooks/usePlan'
import { assignRouteColors } from './lib/routeColors'
import type { FocusedCheckpoint, PlanRequest } from './types'
import './App.css'

export default function App() {
  const { state, submit } = usePlan()
  const [pickedRouteId, setPickedRouteId] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [focusedCheckpoint, setFocusedCheckpoint] = useState<FocusedCheckpoint | null>(null)

  // While loading or after an error, keep showing the last successful plan.
  const plan = state.status === 'success' ? state.plan : state.status === 'idle' ? null : state.previous
  const selectedRouteId = pickedRouteId ?? plan?.recommended_route_id ?? null

  const sortedRoutes = useMemo(() => (plan ? [...plan.routes].sort((a, b) => a.rank - b.rank) : []), [plan])
  const routeColors = useMemo(() => assignRouteColors(sortedRoutes), [sortedRoutes])

  // Selecting a route (card or line) also opens its details. These callbacks go to the memoized
  // map, so they must keep the same identity between renders.
  const openRoute = useCallback((routeId: string) => {
    setPickedRouteId(routeId)
    setFocusedCheckpoint(null)
    setDrawerOpen(true)
  }, [])
  const closeDrawer = useCallback(() => setDrawerOpen(false), [])

  const selectedRoute = sortedRoutes.find((route) => route.id === selectedRouteId) ?? null
  const focusCheckpoint = useCallback(
    (mile: number) => {
      if (selectedRouteId) setFocusedCheckpoint({ routeId: selectedRouteId, mile })
    },
    [selectedRouteId],
  )

  function handleSubmit(request: PlanRequest) {
    setPickedRouteId(null)
    setDrawerOpen(false)
    setFocusedCheckpoint(null)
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
                onSelect={openRoute}
              />
            </>
          )}
        </section>
      </aside>

      <main className={`map-pane${drawerOpen ? ' map-pane--drawer-open' : ''}`}>
        <MapView
          plan={plan}
          selectedRouteId={selectedRouteId}
          routeColors={routeColors}
          focusedCheckpoint={focusedCheckpoint}
          onSelectRoute={openRoute}
          onBackgroundClick={closeDrawer}
        />
        {selectedRoute && (
          <RouteDrawer
            route={selectedRoute}
            routes={sortedRoutes}
            color={routeColors[selectedRoute.id]}
            open={drawerOpen}
            activeMile={focusedCheckpoint?.routeId === selectedRoute.id ? focusedCheckpoint.mile : null}
            onClose={closeDrawer}
            onFocusCheckpoint={focusCheckpoint}
          />
        )}
      </main>
    </div>
  )
}
