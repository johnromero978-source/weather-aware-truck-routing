import { useState, type FormEvent } from 'react'
import { nextFullHour, toIsoWithOffset, toLocalInputValue } from '../lib/format'
import type { IntervalMiles, PlanRequest } from '../types'
import './PlanForm.css'

const INTERVAL_OPTIONS: readonly IntervalMiles[] = [10, 25, 50]
const MAX_LOAD_LB = 80_000

interface PlanFormProps {
  loading: boolean
  onSubmit: (request: PlanRequest) => void
}

export function PlanForm({ loading, onSubmit }: PlanFormProps) {
  const [origin, setOrigin] = useState('Dallas, TX')
  const [destination, setDestination] = useState('Denver, CO')
  const [departure, setDeparture] = useState(() => toLocalInputValue(nextFullHour()))
  const [loadLb, setLoadLb] = useState(40_000)
  const [intervalMiles, setIntervalMiles] = useState<IntervalMiles>(25)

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
      <label className="field">
        <span>Origin</span>
        <input value={origin} onChange={(e) => setOrigin(e.target.value)} placeholder="City, State" required />
      </label>
      <label className="field">
        <span>Destination</span>
        <input value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="City, State" required />
      </label>
      <label className="field">
        <span>Departure</span>
        <input type="datetime-local" value={departure} onChange={(e) => setDeparture(e.target.value)} required />
      </label>
      <div className="field-row">
        <label className="field">
          <span>Load (lb)</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={MAX_LOAD_LB}
            step={500}
            value={loadLb}
            onChange={(e) => setLoadLb(Number(e.target.value))}
            required
          />
        </label>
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
      <button className="primary-button" type="submit" disabled={loading}>
        {loading ? 'Planning...' : 'Plan routes'}
      </button>
    </form>
  )
}
