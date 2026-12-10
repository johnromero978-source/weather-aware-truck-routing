// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { checkpoint, route } from '../test/routeFixtures'
import { RouteCard } from './RouteCard'

afterEach(cleanup)

const sample = route('b', 2, {
  avg_risk: 0.14,
  summary: 'Moderate wind near Amarillo.',
  checkpoints: [checkpoint(50), checkpoint(100, { wind: 'moderate' })],
})

describe('RouteCard', () => {
  it('shows the rank, the stats, a risk sparkline and the details affordance', () => {
    render(<RouteCard route={sample} color="#0d9488" selected={false} onSelect={vi.fn()} />)
    expect(screen.getByText('#2')).toBeTruthy()
    expect(screen.getByText('Moderate wind near Amarillo.')).toBeTruthy()
    expect(screen.getByText('Details')).toBeTruthy()
    expect(screen.getByRole('img', { name: /risk along the route/i })).toBeTruthy()
  })

  it('selects the route on click and reports the pressed state', async () => {
    const onSelect = vi.fn()
    const { rerender } = render(<RouteCard route={sample} color="#000" selected={false} onSelect={onSelect} />)
    const card = screen.getByRole('button')
    expect(card.getAttribute('aria-pressed')).toBe('false')
    await userEvent.setup().click(card)
    expect(onSelect).toHaveBeenCalledWith('b')
    rerender(<RouteCard route={sample} color="#000" selected onSelect={onSelect} />)
    expect(screen.getByRole('button').getAttribute('aria-pressed')).toBe('true')
  })

  it('flags the recommended route', () => {
    render(<RouteCard route={route('a', 1)} color="#000" selected={false} onSelect={vi.fn()} />)
    expect(screen.getByText('Recommended')).toBeTruthy()
  })
})
