import { describe, expect, it } from 'vitest'
import { addHours, formatDayTime, formatDuration, formatMiles, nextFullHour, toIsoWithOffset, toLocalInputValue } from './format'

describe('format helpers', () => {
  it('rounds up to the next full hour', () => {
    const next = nextFullHour(new Date(2026, 11, 12, 14, 20, 30))
    expect(toLocalInputValue(next)).toBe('2026-12-12T15:00')
  })

  it('moves to the next hour even when already on the hour', () => {
    const next = nextFullHour(new Date(2026, 11, 12, 23, 0, 0))
    expect(toLocalInputValue(next)).toBe('2026-12-13T00:00')
  })

  it('keeps the same instant when adding the UTC offset', () => {
    const local = '2026-12-12T08:00'
    const iso = toIsoWithOffset(local)
    expect(iso).toMatch(/^2026-12-12T08:00:00[+-]\d{2}:\d{2}$/)
    expect(Date.parse(iso)).toBe(new Date(local).getTime())
  })

  it('formats durations and distances', () => {
    expect(formatDuration(12.4)).toBe('12 h 24 min')
    expect(formatDuration(3)).toBe('3 h')
    expect(formatMiles(795.2)).toBe('795 mi')
    expect(formatMiles(1234.6)).toBe('1,235 mi')
  })

  it('adds hours to an ISO timestamp', () => {
    expect(addHours('2026-12-12T14:00:00Z', 10)).toBe('2026-12-13T00:00:00.000Z')
  })
})

describe('formatDayTime', () => {
  it('shows a short weekday and the time', () => {
    expect(formatDayTime('2026-12-12T14:30:00Z')).toMatch(/^[A-Z][a-z]{2},? \d{1,2}:\d{2}\s?(AM|PM)$/)
  })
})
