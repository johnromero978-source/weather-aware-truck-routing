import { describe, expect, it } from 'vitest'
import { route } from '../test/routeFixtures'
import { peakRisk, routeLetter, shortPlace } from './shared'

describe('routeLetter', () => {
  it('uses the letter in the route label, not the rank', () => {
    expect(routeLetter(route('r3', 1, { label: 'Route C' }))).toBe('C')
    expect(routeLetter(route('r1', 3, { label: 'Route A' }))).toBe('A')
  })

  it('falls back to a letter for the rank when the label has none', () => {
    expect(routeLetter(route('x', 2, { label: 'Via the interstate' }))).toBe('B')
  })
})

describe('peakRisk', () => {
  it('is the worst level that has miles', () => {
    expect(peakRisk(route('a', 1, { miles: { low: 50, moderate: 10, high: 5, severe: 0 } }))).toBe('high')
    expect(peakRisk(route('a', 1))).toBe('low')
    expect(peakRisk(route('a', 1, { miles: { no_travel: 2 } }))).toBe('no_travel')
  })
})

describe('shortPlace', () => {
  it('keeps the city only', () => {
    expect(shortPlace('Dallas, Texas, US')).toBe('Dallas')
    expect(shortPlace('Denver')).toBe('Denver')
  })
})
