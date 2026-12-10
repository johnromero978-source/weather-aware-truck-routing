import { formatDayTime, formatDuration, nextFullHour } from '../../lib/format'
import { ArrowRightIcon } from '../../components/icons'
import { RiskBar } from '../../components/RiskBar'
import { RiskChip } from '../../components/RiskChip'
import type { DrawerTitleProps, HeaderProps, RouteCardBodyProps, TimelineBodyProps } from '../slots'
import { shortPlace } from '../shared'
import { Stamp } from './Stamp'
import { barcodeBars, formatTicketDate, ticketSerial } from './serial'

function Barcode({ value }: { value: string }) {
  const widths = barcodeBars(value)
  const total = widths.reduce((sum, width) => sum + width, 0)
  const starts = widths.map((_, i) => widths.slice(0, i).reduce((sum, width) => sum + width, 0))
  return (
    <svg className="tk-barcode" viewBox={`0 0 ${total} 22`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
      {widths.map((width, i) => (i % 2 === 0 ? <rect key={i} x={starts[i]} y="0" width={width} height="22" /> : null))}
    </svg>
  )
}

/** The printed head of the ticket: title, serial from the real departure, date line and barcode. */
export function TicketHead({ departure, origin, destination, mock }: HeaderProps) {
  const draft = departure === null
  const when = departure ?? nextFullHour().toISOString()
  const serial = ticketSerial(when, origin, destination)
  const trip = origin && destination ? `${shortPlace(origin)} > ${shortPlace(destination)}` : 'NOT SET'

  return (
    <header className="sidebar__header tk-head">
      <h1>Weather-Aware Truck Routing</h1>
      <p className="tk-head__type">Trip plan ticket</p>
      <dl className="tk-head__meta num">
        <div>
          <dt>No.</dt>
          <dd>{draft ? 'DRAFT' : serial}</dd>
        </div>
        <div>
          <dt>Depart</dt>
          <dd>{formatTicketDate(when)}</dd>
        </div>
        <div>
          <dt>Trip</dt>
          <dd>{trip}</dd>
        </div>
      </dl>
      <Barcode value={serial} />
      <p className="tk-head__lead">Pick the safest route by weather, load weight and travel time.</p>
      {mock && <span className="sidebar__mock">Mock data</span>}
    </header>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <span className="tk-field">
      <span className="tk-field__label">{label}</span>
      <span className="tk-field__value num">{value}</span>
    </span>
  )
}

/** A route as a ticket stub: labelled print fields, printed risk blocks and, when it applies, the stamp. */
export function TicketStub({ route, color }: RouteCardBodyProps) {
  return (
    <>
      <span className="tk-stub__head">
        <span className="tk-stub__rank num">#{route.rank}</span>
        <span className="tk-stub__name">{route.label}</span>
        <span className="tk-stub__line" style={{ background: color }} aria-hidden="true" />
      </span>
      <span className="tk-stub__fields">
        <Field label="GROSS MI" value={Math.round(route.distance_mi).toLocaleString('en-US')} />
        <Field label="DRIVE TIME" value={formatDuration(route.duration_h)} />
        <Field label="ARRIVES" value={formatDayTime(route.arrival)} />
        <Field label="AVG RISK" value={`${route.avg_risk.toFixed(2)} / 4`} />
      </span>
      <RiskBar milesByRisk={route.miles_by_risk} />
      <span className="tk-stub__summary">{route.summary}</span>
      <span className="tk-stub__open">
        Open full ticket
        <ArrowRightIcon size={14} />
      </span>
      {route.recommended && <Stamp kind="recommended" />}
    </>
  )
}

export function TicketDrawerTitle({ route, color, titleId }: DrawerTitleProps) {
  return (
    <>
      <span className="tk-stub__line" style={{ background: color }} aria-hidden="true" />
      <h2 id={titleId}>{route.label}</h2>
      {route.recommended && <Stamp kind="recommended" />}
    </>
  )
}

/** One line of the printed log: mile, dotted leader, time and level; a no-travel checkpoint is voided. */
export function TicketLogLine({ checkpoint }: TimelineBodyProps) {
  return (
    <>
      <span className="tk-log__row">
        <strong className="num">Mile {checkpoint.mile}</strong>
        <i className="tk-leader" aria-hidden="true" />
        <span className="num">{formatDayTime(checkpoint.eta)}</span>
        <RiskChip level={checkpoint.risk} />
      </span>
      <span className="tk-log__values num">
        <span>Wind {checkpoint.wind_mph} mph</span>
        <span>Rain {checkpoint.rain_in_hr} in/hr</span>
        <span>Snow {checkpoint.snow_in_hr} in/hr</span>
      </span>
      {checkpoint.load_rule && <span className="timeline__rule">{checkpoint.load_rule}</span>}
      {checkpoint.risk === 'no_travel' && <Stamp kind="void" />}
    </>
  )
}
