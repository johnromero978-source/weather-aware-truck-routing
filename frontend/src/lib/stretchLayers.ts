import type { RiskLevel } from '../types'

export type StretchLayer = 'underlay' | 'stroke'

/** Layers of one risk stretch above the casing, bottom first. no_travel is too dark for the casing, so it gets a white underlay. */
export function stretchLayers(level: RiskLevel): StretchLayer[] {
  return level === 'no_travel' ? ['underlay', 'stroke'] : ['stroke']
}
