// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PlanForm } from './PlanForm'

afterEach(cleanup)

describe('PlanForm', () => {
  it('explains the load rule under the load field', () => {
    render(<PlanForm loading={false} preset={null} onSubmit={vi.fn()} />)
    expect(screen.getByText('Over 30,000 lb tightens the wind rules')).toBeTruthy()
  })

  it('shows a busy, disabled button while planning', () => {
    render(<PlanForm loading preset={null} onSubmit={vi.fn()} />)
    const button = screen.getByRole('button', { name: /planning routes/i })
    expect(button).toHaveProperty('disabled', true)
    expect(button.getAttribute('aria-busy')).toBe('true')
  })

  it('fills origin and destination from a preset', () => {
    const { rerender } = render(<PlanForm loading={false} preset={null} onSubmit={vi.fn()} />)
    rerender(<PlanForm loading={false} preset={{ origin: 'Chicago, IL', destination: 'Minneapolis, MN' }} onSubmit={vi.fn()} />)
    expect((screen.getByLabelText('Origin') as HTMLInputElement).value).toBe('Chicago, IL')
    expect((screen.getByLabelText('Destination') as HTMLInputElement).value).toBe('Minneapolis, MN')
  })

  it('submits the trimmed request', async () => {
    const onSubmit = vi.fn()
    render(<PlanForm loading={false} preset={null} onSubmit={onSubmit} />)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Plan routes' }))
    expect(onSubmit).toHaveBeenCalledOnce()
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ origin: 'Dallas, TX', destination: 'Denver, CO', load_lb: 40000 })
  })
})
