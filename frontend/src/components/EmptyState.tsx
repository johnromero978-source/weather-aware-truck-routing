import { EXAMPLE_TRIPS, type TripPreset } from '../lib/examples'
import './States.css'

interface EmptyStateProps {
  onPick: (trip: TripPreset) => void
}

/** Sidebar content before the first plan: explains the app and offers trips to start from. */
export function EmptyState({ onPick }: EmptyStateProps) {
  return (
    <section className="state-panel" aria-labelledby="empty-title">
      <h2 id="empty-title">No trip planned yet</h2>
      <p>Enter a trip above, or start from an example. You will get three routes ranked by weather risk.</p>
      <ul className="example-list">
        {EXAMPLE_TRIPS.map((trip) => (
          <li key={`${trip.origin}-${trip.destination}`}>
            <button type="button" className="example-button" onClick={() => onPick(trip)}>
              {trip.origin} → {trip.destination}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
