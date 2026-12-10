import { formatDayTime, formatDuration, formatMiles } from '../../lib/format'
import { ArrowRightIcon } from '../../components/icons'
import { RiskBar } from '../../components/RiskBar'
import { RiskChip } from '../../components/RiskChip'
import type { CSSProperties } from 'react'
import { routeLetter } from '../shared'
import type { DrawerTitleProps, HeaderProps, RouteCardBodyProps, TimelineBodyProps } from '../slots'
import { SignArrow } from './Glyphs'
import { RouteShield } from './Shield'

/** The header is an overhead guide sign hanging from the top of the sidebar. */
export function GuideSignHeader({ mock }: HeaderProps) {
  return (
    <header className="sidebar__header is-head">
      <div className="is-head__sign">
        <div className="is-head__text">
          <h1>Weather-Aware Truck Routing</h1>
          <p>Pick the safest route by weather, load weight and travel time.</p>
        </div>
        <SignArrow />
      </div>
      {mock && <span className="sidebar__mock">Mock data</span>}
    </header>
  )
}

/** A route as a guide sign: shield, name, distance and time plates; the recommended one carries a yellow plate. */
export function GuideSign({ route, color }: RouteCardBodyProps) {
  return (
    <>
      <span className="is-sign" style={{ '--route': color } as CSSProperties}>
        <span className="is-sign__top">
          <RouteShield letter={routeLetter(route)} color={color} label={route.label} />
          <span className="is-sign__name">{route.label}</span>
          <span className="is-sign__rank num">#{route.rank}</span>
        </span>
        <span className="is-sign__plates num">
          <span className="is-plate">{formatMiles(route.distance_mi)}</span>
          <span className="is-plate">{formatDuration(route.duration_h)}</span>
        </span>
        <span className="is-sign__meta num">
          Arrives {formatDayTime(route.arrival)} · Avg risk {route.avg_risk.toFixed(2)} / 4
        </span>
        <RiskBar milesByRisk={route.miles_by_risk} />
        <span className="is-sign__summary">{route.summary}</span>
        <span className="is-sign__go">
          Details
          <ArrowRightIcon size={16} />
        </span>
      </span>
      {route.recommended && <span className="is-plate-sup">Recommended</span>}
    </>
  )
}

export function GantryTitle({ route, color, titleId }: DrawerTitleProps) {
  return (
    <>
      <RouteShield letter={routeLetter(route)} color={color} label={route.label} size={34} />
      <h2 id={titleId}>{route.label}</h2>
      {route.recommended && <span className="is-plate-sup is-plate-sup--inline">Recommended</span>}
    </>
  )
}

/** A checkpoint as a mile-marker post with its time and weather beside it. */
export function MilePost({ checkpoint }: TimelineBodyProps) {
  return (
    <>
      <span className="is-post" aria-hidden="true">
        <span>MILE</span>
        <b className="num">{checkpoint.mile}</b>
      </span>
      <span className="is-mile">
        <span className="is-mile__head">
          <span className="is-mile__eta num">{formatDayTime(checkpoint.eta)}</span>
          <RiskChip level={checkpoint.risk} />
        </span>
        <span className="is-mile__values num">
          <span>Wind {checkpoint.wind_mph} mph</span>
          <span>Rain {checkpoint.rain_in_hr} in/hr</span>
          <span>Snow {checkpoint.snow_in_hr} in/hr</span>
        </span>
        {checkpoint.load_rule && <span className="timeline__rule">{checkpoint.load_rule}</span>}
      </span>
    </>
  )
}
