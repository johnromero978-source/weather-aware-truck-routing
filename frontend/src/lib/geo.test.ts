import { describe, expect, it } from 'vitest'
import { haversineMiles } from './geo'

describe('haversineMiles', () => {
  it('is zero between the same point', () => {
    expect(haversineMiles([35, -100], [35, -100])).toBe(0)
  })

  it('measures a degree of longitude on the equator as about 69 miles', () => {
    expect(haversineMiles([0, 0], [0, 1])).toBeCloseTo(69.09, 1)
  })

  it('measures Dallas to Denver as about 663 miles in a straight line', () => {
    expect(haversineMiles([32.7767, -96.797], [39.7392, -104.9903])).toBeCloseTo(663, -1)
  })

  it('does not depend on the direction', () => {
    expect(haversineMiles([10, 20], [30, 40])).toBeCloseTo(haversineMiles([30, 40], [10, 20]), 9)
  })
})
