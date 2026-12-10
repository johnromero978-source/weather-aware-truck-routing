import { describe, expect, it } from 'vitest'
import { route } from '../test/routeFixtures'
import { routeDrawOrder } from './routeDrawOrder'

const routes = [route('a', 1), route('b', 2), route('c', 3)]

describe('routeDrawOrder', () => {
  it('draws alternatives first, worst rank at the bottom, and the recommended route above them', () => {
    expect(routeDrawOrder(routes, null)).toEqual(['c', 'b', 'a'])
    expect(routeDrawOrder(routes, 'a')).toEqual(['c', 'b', 'a'])
  })

  it('draws the selected alternative on top, above the recommended route', () => {
    expect(routeDrawOrder(routes, 'b')).toEqual(['c', 'a', 'b'])
    expect(routeDrawOrder(routes, 'c')).toEqual(['b', 'a', 'c'])
  })

  it('ignores a selected id that is not in the plan', () => {
    expect(routeDrawOrder(routes, 'zzz')).toEqual(['c', 'b', 'a'])
  })

  it('does not reorder the list it is given', () => {
    const input = [...routes]
    routeDrawOrder(input, 'b')
    expect(input.map((r) => r.id)).toEqual(['a', 'b', 'c'])
  })
})
