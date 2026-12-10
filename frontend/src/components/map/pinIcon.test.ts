// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { createPinIcon } from './pinIcon'

describe('createPinIcon', () => {
  const icon = createPinIcon('B', 'destination')

  it('anchors the bottom tip of a 28x36 pin on the place, so the city label stays visible', () => {
    expect(icon.options.iconSize).toEqual([28, 36])
    expect(icon.options.iconAnchor).toEqual([14, 36])
  })

  it('puts the tooltip above the pin head', () => {
    expect(icon.options.tooltipAnchor).toEqual([0, -36])
  })

  it('draws the letter and a variant class', () => {
    expect(icon.options.className).toContain('endpoint-pin--destination')
    expect(icon.options.html).toContain('>B<')
  })
})
