import { describe, expect, it } from 'vitest'
import { RISK_COLORS, RISK_LEVELS, RISK_TEXT_COLORS } from './risk'

function luminance(hex: string): number {
  const channel = (i: number) => {
    const v = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2)
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

describe('risk chip colours', () => {
  it.each(RISK_LEVELS)('keeps %s chip text at WCAG AA contrast (4.5:1)', (level) => {
    expect(contrast(RISK_TEXT_COLORS[level], RISK_COLORS[level])).toBeGreaterThanOrEqual(4.5)
  })

  it('uses dark text on the light moderate and high chips and white on severe and no travel', () => {
    expect(RISK_TEXT_COLORS.moderate).not.toBe('#ffffff')
    expect(RISK_TEXT_COLORS.high).not.toBe('#ffffff')
    expect(RISK_TEXT_COLORS.severe).toBe('#ffffff')
    expect(RISK_TEXT_COLORS.no_travel).toBe('#ffffff')
  })
})
