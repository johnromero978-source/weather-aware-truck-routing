import type { LatLon, RiskLevel, Route } from '../types'
import { haversineMiles } from './geo'

/** Distances closer than this (in miles) count as the same place, so a cut on a vertex does not add a point. */
const EPSILON_MI = 1e-6

export interface RiskStretch {
  level: RiskLevel
  positions: LatLon[]
}

/**
 * Splits the route line into consecutive stretches coloured by checkpoint risk. As in the API contract, a checkpoint
 * covers the miles from the previous checkpoint (or the start) up to its own `mile`; the last one ends at the destination.
 * The drawn geometry is thinned, so its length is a little shorter than `distance_mi`: checkpoint miles are scaled
 * to it. Neighbouring stretches share their boundary point (no gaps) and neighbours with the same level are merged.
 */
export function riskStretches(route: Pick<Route, 'geometry' | 'checkpoints' | 'distance_mi'>): RiskStretch[] {
  const { geometry, checkpoints, distance_mi } = route
  if (geometry.length === 0) return []

  const cumulative = cumulativeMiles(geometry)
  const total = cumulative[cumulative.length - 1]
  if (checkpoints.length === 0 || total <= 0 || distance_mi <= 0) return [{ level: 'low', positions: geometry.slice() }]

  const ordered = [...checkpoints].sort((a, b) => a.mile - b.mile)
  const stretches: RiskStretch[] = []
  let start = 0
  ordered.forEach((checkpoint, index) => {
    const isLast = index === ordered.length - 1
    const end = isLast ? total : Math.min(total, Math.max(start, (checkpoint.mile / distance_mi) * total))
    if (end - start <= EPSILON_MI && stretches.length > 0) return
    stretches.push({ level: checkpoint.risk, positions: slice(geometry, cumulative, start, end) })
    start = end
  })

  return mergeNeighbours(stretches)
}

/** Miles from the first point to each point along the line. */
function cumulativeMiles(geometry: LatLon[]): number[] {
  const miles = [0]
  for (let i = 1; i < geometry.length; i++) miles.push(miles[i - 1] + haversineMiles(geometry[i - 1], geometry[i]))
  return miles
}

/** The part of the line between two distances: the cut points plus every vertex strictly between them. */
function slice(geometry: LatLon[], cumulative: number[], from: number, to: number): LatLon[] {
  const positions = [pointAt(geometry, cumulative, from)]
  for (let i = 1; i < geometry.length - 1; i++) {
    if (cumulative[i] > from + EPSILON_MI && cumulative[i] < to - EPSILON_MI) positions.push([...geometry[i]])
  }
  positions.push(pointAt(geometry, cumulative, to))
  return positions
}

/** The point `distance` miles along the line, interpolated inside its segment. */
function pointAt(geometry: LatLon[], cumulative: number[], distance: number): LatLon {
  const last = geometry.length - 1
  if (distance <= EPSILON_MI) return [...geometry[0]]
  if (distance >= cumulative[last] - EPSILON_MI) return [...geometry[last]]

  // The segment whose end is the first vertex past `distance`.
  let low = 1
  let high = last
  while (low < high) {
    const mid = (low + high) >> 1
    if (cumulative[mid] < distance) low = mid + 1
    else high = mid
  }
  const before = cumulative[low - 1]
  const after = cumulative[low]
  if (distance - before <= EPSILON_MI) return [...geometry[low - 1]]
  if (after - distance <= EPSILON_MI) return [...geometry[low]]

  const t = (distance - before) / (after - before)
  const [lat1, lon1] = geometry[low - 1]
  const [lat2, lon2] = geometry[low]
  return [lat1 + (lat2 - lat1) * t, lon1 + (lon2 - lon1) * t]
}

function mergeNeighbours(stretches: RiskStretch[]): RiskStretch[] {
  const merged: RiskStretch[] = []
  for (const stretch of stretches) {
    const previous = merged[merged.length - 1]
    if (previous?.level === stretch.level) previous.positions.push(...stretch.positions.slice(1))
    else merged.push(stretch)
  }
  return merged
}
