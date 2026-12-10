import { RiskChip } from '../../components/RiskChip'
import type { DrawerTitleProps, HeaderProps, TimelineBodyProps } from '../slots'
import { Flap } from './Flap'
import { clockTime, weekday } from './format'

/** The lit title row of the board. */
export function BoardHeader({ mock }: HeaderProps) {
  return (
    <header className="sidebar__header bd-head">
      <span className="bd-head__lamp" aria-hidden="true" />
      <div className="bd-head__text">
        <h1>Weather-Aware Truck Routing</h1>
        <p>Pick the safest route by weather, load weight and travel time.</p>
        {mock && <span className="sidebar__mock">Mock data</span>}
      </div>
    </header>
  )
}

export function BoardDrawerTitle({ route, color, titleId }: DrawerTitleProps) {
  return (
    <>
      <span className="bd-line" style={{ background: color }} aria-hidden="true" />
      <h2 id={titleId}>
        <Flap text={route.label} />
      </h2>
      {route.recommended && <Flap className="bd-flap--lit" text="RECOMMENDED" />}
    </>
  )
}

/** A figure in the detail board, drawn in flap cells. */
export function BoardFigure({ children }: { children: string }) {
  return <Flap text={children} />
}

/** A checkpoint as a flap row: mile and time on the first line, weather values on the second. */
export function FlapRow({ checkpoint }: TimelineBodyProps) {
  return (
    <>
      <span className="bd-t__row">
        <span className="bd-t__unit">Mile</span>
        <Flap text={String(checkpoint.mile)} cells={4} align="end" />
        <Flap className="bd-t__eta" text={`${weekday(checkpoint.eta)} ${clockTime(checkpoint.eta)}`} />
        <RiskChip level={checkpoint.risk} />
      </span>
      <span className="bd-t__vals">
        <span>
          <span className="bd-t__unit">Wind</span>
          <Flap text={String(checkpoint.wind_mph)} cells={4} align="end" />
          <span className="bd-t__unit">mph</span>
        </span>
        <span>
          <span className="bd-t__unit">Rain</span>
          <Flap text={String(checkpoint.rain_in_hr)} cells={4} align="end" />
          <span className="bd-t__unit">in/hr</span>
        </span>
        <span>
          <span className="bd-t__unit">Snow</span>
          <Flap text={String(checkpoint.snow_in_hr)} cells={4} align="end" />
          <span className="bd-t__unit">in/hr</span>
        </span>
      </span>
      {checkpoint.load_rule && <span className="timeline__rule">{checkpoint.load_rule}</span>}
    </>
  )
}
