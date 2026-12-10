import { describe, expect, it } from 'vitest'
import { RISK_LEVELS } from './risk'
import { stretchLayers } from './stretchLayers'

describe('stretchLayers', () => {
  it('adds a white underlay only for no_travel, so the dark violet reads on the dark casing', () => {
    expect(stretchLayers('no_travel')).toEqual(['underlay', 'stroke'])
  })

  it('draws every other level as the coloured stroke alone', () => {
    for (const level of RISK_LEVELS.filter((l) => l !== 'no_travel')) expect(stretchLayers(level)).toEqual(['stroke'])
  })
})
