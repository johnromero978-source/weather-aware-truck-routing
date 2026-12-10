// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { RouteShield } from './Shield'

afterEach(cleanup)

describe('RouteShield', () => {
  it('holds the route letter in the route colour', () => {
    render(<RouteShield letter="C" color="#2563eb" label="Route C" />)
    const shield = screen.getByRole('img', { name: 'Route C' })
    expect(shield.textContent).toBe('C')
    expect(shield.querySelector('path')?.getAttribute('fill')).toBe('#2563eb')
  })
})
