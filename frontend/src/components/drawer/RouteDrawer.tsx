import { useEffect, useId, useRef } from 'react'
import { formatDateTime, formatDuration, formatMiles } from '../../lib/format'
import { RISK_COLORS, RISK_LABELS, RISK_LEVELS } from '../../lib/risk'
import {
  FACTOR_NOUNS,
  compareRoutes,
  explainRank,
  formatDeltaDuration,
  formatDeltaMiles,
  formatDeltaRisk,
  worstSegment,
} from '../../lib/routeInsights'
import { useThemeSlots, type DrawerTitleProps } from '../../themes/slots'
import type { Route } from '../../types'
import { CloseIcon } from '../icons'
import { RiskChip } from '../RiskChip'
import { CheckpointTimeline } from './CheckpointTimeline'
import { FactorBars } from './FactorBars'
import './RouteDrawer.css'

interface RouteDrawerProps {
  route: Route
  /** All routes of the plan, used to explain the rank. */
  routes: Route[]
  color: string
  open: boolean
  activeMile: number | null
  onClose: () => void
  onFocusCheckpoint: (mile: number) => void
}

/**
 * Route details: a right-side slide-over on desktop and a bottom sheet on narrow screens.
 * It is always mounted so it can animate; while closed it is inert and hidden from assistive tech.
 */
export function RouteDrawer({ route, routes, color, open, activeMile, onClose, onFocusCheckpoint }: RouteDrawerProps) {
  const titleId = useId()
  const { DrawerTitle = DefaultTitle, Figure = PlainFigure, CalloutIcon } = useThemeSlots()
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const triggerRef = useRef<HTMLElement | null>(null)

  // Move focus into the drawer when it opens or swaps to another route, remembering what opened it.
  useEffect(() => {
    if (!open) return
    const active = document.activeElement
    if (active instanceof HTMLElement && !dialogRef.current?.contains(active)) triggerRef.current = active
    closeRef.current?.focus()
  }, [open, route.id])

  // Give focus back to the card that opened the drawer.
  useEffect(() => {
    if (open) return
    if (triggerRef.current?.isConnected) triggerRef.current.focus()
    triggerRef.current = null
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  const recommended = routes.find((r) => r.recommended)
  const segment = worstSegment(route)

  return (
    <>
      <div className={`route-drawer__backdrop${open ? ' route-drawer__backdrop--open' : ''}`} onClick={onClose} />
      <div
        ref={dialogRef}
        className={`route-drawer${open ? ' route-drawer--open' : ''}`}
        role="dialog"
        aria-labelledby={titleId}
        inert={!open}
      >
        <header className="route-drawer__header">
          <DrawerTitle route={route} color={color} titleId={titleId} />
          <button
            ref={closeRef}
            type="button"
            className="icon-button route-drawer__close"
            aria-label="Close route details"
            onClick={onClose}
          >
            <CloseIcon />
          </button>
        </header>

        <div className="route-drawer__body">
          <dl className="drawer-stats num">
            <div>
              <dt>Distance</dt>
              <dd>
                <Figure>{formatMiles(route.distance_mi)}</Figure>
              </dd>
            </div>
            <div>
              <dt>Duration</dt>
              <dd>
                <Figure>{formatDuration(route.duration_h)}</Figure>
              </dd>
            </div>
            <div>
              <dt>Arrival</dt>
              <dd>
                <Figure>{formatDateTime(route.arrival)}</Figure>
              </dd>
            </div>
          </dl>

          <section aria-labelledby={`${titleId}-rank`}>
            <h3 id={`${titleId}-rank`}>Why this rank</h3>
            <p className="drawer-text">{explainRank(route, routes)}</p>
          </section>

          <section aria-labelledby={`${titleId}-factors`}>
            <h3 id={`${titleId}-factors`}>Risk by factor</h3>
            <FactorBars route={route} />
          </section>

          <section aria-labelledby={`${titleId}-worst`}>
            <h3 id={`${titleId}-worst`}>Highest-risk stretch</h3>
            {segment ? (
              <div className="drawer-callout" style={{ borderLeftColor: RISK_COLORS[segment.level] }}>
                {CalloutIcon && <CalloutIcon />}
                <RiskChip level={segment.level} />
                <p className="num">
                  {segment.cause === 'load'
                    ? `${RISK_LABELS[segment.level]} risk from load rules`
                    : `${RISK_LABELS[segment.level]} ${FACTOR_NOUNS[segment.cause]}`}{' '}
                  from mile {segment.fromMile} to mile {segment.toMile} ({Math.round(segment.toMile - segment.fromMile)} mi)
                </p>
              </div>
            ) : (
              <p className="drawer-callout drawer-callout--calm" style={{ borderLeftColor: RISK_COLORS.low }}>
                Low risk all the way
              </p>
            )}
          </section>

          {recommended && recommended.id !== route.id && <Comparison id={`${titleId}-compare`} route={route} recommended={recommended} />}

          <section aria-labelledby={`${titleId}-checkpoints`}>
            <h3 id={`${titleId}-checkpoints`}>Checkpoints</h3>
            <CheckpointTimeline checkpoints={route.checkpoints} activeMile={activeMile} onSelect={onFocusCheckpoint} />
          </section>
        </div>
      </div>
    </>
  )
}

function DefaultTitle({ route, color, titleId }: DrawerTitleProps) {
  return (
    <>
      <span className="route-drawer__swatch" style={{ background: color }} aria-hidden="true" />
      <h2 id={titleId}>{route.label}</h2>
      {route.recommended && <span className="badge">Recommended</span>}
    </>
  )
}

function PlainFigure({ children }: { children: string }) {
  return <>{children}</>
}

function Comparison({ id, route, recommended }: { id: string; route: Route; recommended: Route }) {
  const delta = compareRoutes(route, recommended)
  const levels = RISK_LEVELS.filter((level) => Math.round(Math.abs(delta.milesByLevel[level])) > 0)
  return (
    <section aria-labelledby={id}>
      <h3 id={id}>Compared with the recommended route</h3>
      <ul className="compare num">
        <li>
          <span>Distance</span>
          <strong>{formatDeltaMiles(delta.distanceMi)}</strong>
        </li>
        <li>
          <span>Duration</span>
          <strong>{formatDeltaDuration(delta.durationH)}</strong>
        </li>
        <li>
          <span>Average risk</span>
          <strong>{formatDeltaRisk(delta.avgRisk)}</strong>
        </li>
        {levels.map((level) => (
          <li key={level}>
            <span>{RISK_LABELS[level]} miles</span>
            <strong>{formatDeltaMiles(delta.milesByLevel[level])}</strong>
          </li>
        ))}
      </ul>
    </section>
  )
}
