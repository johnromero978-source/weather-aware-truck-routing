import { describe, expect, it } from 'vitest'
import { route } from '../test/routeFixtures'
import { routeLetter } from './routeLetter'

describe('routeLetter', () => {
  it('uses the letter in the route label, not the rank', () => {
    expect(routeLetter(route('r3', 1, { label: 'Route C' }))).toBe('C')
    expect(routeLetter(route('r1', 3, { label: 'Route A' }))).toBe('A')
  })

  it('falls back to a letter for the rank when the label has none', () => {
    expect(routeLetter(route('x', 2, { label: 'Via the interstate' }))).toBe('B')
  })
})
