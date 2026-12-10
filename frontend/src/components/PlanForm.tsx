import { useState, type FormEvent } from 'react'
import { nextFullHour, toIsoWithOffset, toLocalInputValue } from '../lib/format'
import type { TripPreset } from '../lib/examples'
import type { IntervalMiles, PlanRequest } from '../types'
import './PlanForm.css'

const INTERVAL_OPTIONS: readonly IntervalMiles[] = [10, 25, 50]
const MAX_LOAD_LB = 80_000

interface PlanFormProps {
  loading: boolean
  /** Origin and destination to put in the form (an example trip); a new object replaces what was typed. */
  preset: TripPreset | null
  onSubmit: (request: PlanRequest) => void
}

export function PlanForm({ loading, preset, onSubmit }: PlanFormProps) {
  const [origin, setOrigin] = useState('Dallas, TX')
  const [destination, setDestination] = useState('Denver, CO')
  const [departure, setDeparture] = useState(() => toLocalInputValue(nextFullHour()))
  const [loadLb, setLoadLb] = useState(40_000)
  const [intervalMiles, setIntervalMiles] = useState<IntervalMiles>(25)
  const [appliedPreset, setAppliedPreset] = useState(preset)

  // Apply a new preset during render (React's pattern for state derived from a prop).
  if (preset !== appliedPreset) {
    setAppliedPreset(preset)
    if (preset) {
      setOrigin(preset.origin)
      setDestination(preset.destination)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit({
      origin: origin.trim(),
      destination: destination.trim(),
      departure: toIsoWithOffset(departure),
      load_lb: loadLb,
      interval_miles: intervalMiles,
    })
  }

  return (
    <form className="plan-form" onSubmit={handleSubmit}>
      <fieldset className="form-group">
        <legend>Route</legend>
        <label className="field">
          <span>Origin</span>
          <input value={origin} onChange={(e) => setOrigin(e.target.value)} placeholder="City, State" required />
        </label>
        <label className="field">
          <span>Destination</span>
          <input
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="City, State"
            required
          />
        </label>
      </fieldset>
      <fieldset className="form-group">
        <legend>Trip</legend>
        <label className="field">
          <span>Departure</span>
          <input type="datetime-local" value={departure} onChange={(e) => setDeparture(e.target.value)} required />
        </label>
        <div className="field-row">
          <div className="field">
            <label htmlFor="load-lb">Load (lb)</label>
            <input
              id="load-lb"
              type="number"
              inputMode="numeric"
              min={0}
              max={MAX_LOAD_LB}
              step={500}
              value={loadLb}
              aria-describedby="load-hint"
              onChange={(e) => setLoadLb(Number(e.target.value))}
              required
            />
          </div>
          <label className="field">
            <span>Checkpoint every</span>
            <select value={intervalMiles} onChange={(e) => setIntervalMiles(Number(e.target.value) as IntervalMiles)}>
              {INTERVAL_OPTIONS.map((miles) => (
                <option key={miles} value={miles}>
                  {miles} miles
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="field-hint" id="load-hint">
          Over 30,000 lb tightens the wind rules
        </p>
      </fieldset>
      <button className="primary-button" type="submit" disabled={loading} aria-busy={loading}>
        {loading && <span className="spinner" aria-hidden="true" />}
        {loading ? 'Planning routes…' : 'Plan routes'}
      </button>
    </form>
  )
}
