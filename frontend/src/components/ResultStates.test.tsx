// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EmptyState } from './EmptyState'
import { ErrorState } from './ErrorState'
import { RouteSkeletons } from './RouteSkeletons'

afterEach(cleanup)

describe('EmptyState', () => {
  it('offers example trips that fill the form', async () => {
    const onPick = vi.fn()
    render(<EmptyState onPick={onPick} />)
    await userEvent.setup().click(screen.getByRole('button', { name: /Denver, CO → Salt Lake City, UT/ }))
    expect(onPick).toHaveBeenCalledWith({ origin: 'Denver, CO', destination: 'Salt Lake City, UT' })
    expect(screen.getAllByRole('button')).toHaveLength(3)
  })
})

describe('ErrorState', () => {
  it('shows the message as an alert with a retry button', async () => {
    const onRetry = vi.fn()
    render(<ErrorState message="Place not found." onRetry={onRetry} />)
    expect(screen.getByRole('alert').textContent).toContain('Place not found.')
    await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })
})

describe('RouteSkeletons', () => {
  it('announces loading once and renders three placeholder cards', () => {
    const { container } = render(<RouteSkeletons />)
    expect(screen.getByRole('status', { name: /planning routes/i })).toBeTruthy()
    expect(container.querySelectorAll('.skeleton-card')).toHaveLength(3)
  })
})
