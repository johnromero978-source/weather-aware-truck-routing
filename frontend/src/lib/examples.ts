/** Origin and destination typed into the form. */
export interface TripPreset {
  origin: string
  destination: string
}

/** Trips offered on the empty state; all within the 48-state weather coverage. */
export const EXAMPLE_TRIPS: readonly TripPreset[] = [
  { origin: 'Dallas, TX', destination: 'Denver, CO' },
  { origin: 'Denver, CO', destination: 'Salt Lake City, UT' },
  { origin: 'Chicago, IL', destination: 'Minneapolis, MN' },
]
