// Types mirroring docs/api-contract.md (POST /api/plan).

export type RiskLevel = 'low' | 'moderate' | 'high' | 'severe' | 'no_travel'

/** Per-hazard level; a hazard on its own never reaches `no_travel`. */
export type HazardLevel = Exclude<RiskLevel, 'no_travel'>

export type IntervalMiles = 10 | 25 | 50

/** Request body of POST /api/plan. */
export interface PlanRequest {
  origin: string
  destination: string
  /** ISO 8601 with the browser's UTC offset. */
  departure: string
  load_lb: number
  interval_miles: IntervalMiles
}

export interface Place {
  name: string
  lat: number
  lon: number
}

/** A [latitude, longitude] pair. */
export type LatLon = [number, number]

export interface Checkpoint {
  mile: number
  lat: number
  lon: number
  /** ISO 8601, UTC. */
  eta: string
  wind_mph: number
  rain_in_hr: number
  snow_in_hr: number
  levels: { wind: HazardLevel; rain: HazardLevel; snow: HazardLevel }
  load_rule: string | null
  risk: RiskLevel
  score: number
}

export type MilesByRisk = Record<RiskLevel, number>

export interface Route {
  id: string
  label: string
  rank: number
  recommended: boolean
  distance_mi: number
  duration_h: number
  arrival: string
  geometry: LatLon[]
  checkpoints: Checkpoint[]
  miles_by_risk: MilesByRisk
  avg_risk: number
  summary: string
}

export interface Heatmap {
  /** ISO 8601, UTC. Hour 0 of the slider. */
  start: string
  /** Number of hourly frames (49 for hours 0..48). */
  hours: number
  /** Size in degrees of the regular grid whose cell centres are `points`. */
  cell_deg: number
  points: LatLon[]
  /**
   * scores[i][h] is the weather-only risk index (0-4, one decimal) at points[i], h hours after start.
   * Its whole part is the risk level score; the fraction is how far the weather is into that level.
   */
  scores: number[][]
}

export interface PlanResponse {
  origin: Place
  destination: Place
  departure: string
  load_lb: number
  interval_miles: IntervalMiles
  recommended_route_id: string
  routes: Route[]
  heatmap: Heatmap
}

/** Error body for 400 / 502 responses. */
export interface ApiErrorBody {
  error: string
}

// --- UI-only types (not part of the API contract) ---

/** A checkpoint the user asked to see on the map (from the drawer timeline). */
export interface FocusedCheckpoint {
  routeId: string
  mile: number
}
