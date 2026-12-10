import type { Route } from '../types'

const RANK_LETTERS = 'ABCDEFGH'

/** The letter in a route label ("Route C" -> "C"); a letter for the rank when the label has none. */
export function routeLetter(route: Route): string {
  const match = /(?:^|\s)([A-Za-z0-9])\s*$/.exec(route.label.trim())
  return match ? match[1].toUpperCase() : (RANK_LETTERS[route.rank - 1] ?? String(route.rank))
}
