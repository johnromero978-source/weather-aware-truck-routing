import { useCallback, useMemo, useRef, useState } from 'react'
import { isMockEnabled } from './api'
import { RouteDrawer } from './components/drawer/RouteDrawer'
import { EmptyState } from './components/EmptyState'
import { ErrorState } from './components/ErrorState'
import { PlanForm } from './components/PlanForm'
import { RouteList } from './components/RouteList'
import { RouteSkeletons } from './components/RouteSkeletons'
import { SidebarHeader } from './components/SidebarHeader'
import { MapView } from './components/map/MapView'
import { usePlan } from './hooks/usePlan'
import type { TripPreset } from './lib/examples'
import { assignRouteColors } from './lib/routeColors'
import { useThemeSlots } from './themes/slots'
import { ThemeSwitcher } from './themes/ThemeSwitcher'
import type { FocusedCheckpoint, PlanRequest } from './types'
import './App.css'

export default function App() {
  const { state, submit } = usePlan()
  const [pickedRouteId, setPickedRouteId] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [focusedCheckpoint, setFocusedCheckpoint] = useState<FocusedCheckpoint | null>(null)
  const [preset, setPreset] = useState<TripPreset | null>(null)
  const lastRequest = useRef<PlanRequest | null>(null)
  const { Header = SidebarHeader } = useThemeSlots()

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
    lastRequest.current = request
    setPickedRouteId(null)
    setDrawerOpen(false)
    setFocusedCheckpoint(null)
    void submit(request)
  }

  const retry = () => {
    if (lastRequest.current) handleSubmit(lastRequest.current)
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <Header
          departure={plan?.departure ?? null}
          origin={plan?.origin.name ?? null}
          destination={plan?.destination.name ?? null}
          mock={isMockEnabled()}
        />

        <PlanForm loading={state.status === 'loading'} preset={preset} onSubmit={handleSubmit} />

        <section className="sidebar__results" aria-live="polite">
          {state.status === 'idle' && <EmptyState onPick={setPreset} />}
          {state.status === 'error' && <ErrorState message={state.message} onRetry={retry} />}
          {state.status === 'loading' && <RouteSkeletons />}
          {state.status !== 'loading' && plan && selectedRouteId && (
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
      <ThemeSwitcher />
    </div>
  )
}
