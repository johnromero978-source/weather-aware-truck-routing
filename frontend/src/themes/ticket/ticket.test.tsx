// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RouteCard } from '../../components/RouteCard'
import { CheckpointTimeline } from '../../components/drawer/CheckpointTimeline'
import { checkpoint, route } from '../../test/routeFixtures'
import { Stamp } from './Stamp'
import { formatTicketDate, ticketSerial } from './serial'
import { TicketHead } from './slots'

beforeEach(() => {
  document.documentElement.dataset.theme = 'ticket'
})
afterEach(() => {
  cleanup()
  delete document.documentElement.dataset.theme
})

describe('Stamp', () => {
  it('prints the recommendation and the void mark as images with text names', () => {
    render(
      <>
        <Stamp kind="recommended" />
        <Stamp kind="void" />
      </>,
    )
    expect(screen.getByRole('img', { name: 'Recommended' })).toBeTruthy()
    expect(screen.getByRole('img', { name: 'Void' })).toBeTruthy()
  })
})

describe('ticket route stub', () => {
  const stub = route('b', 2, {
    label: 'Route B',
    distance_mi: 832.5,
    duration_h: 13.2,
    avg_risk: 1.19,
    summary: '75 mi severe risk near Pueblo.',
  })

  it('shows labelled fields instead of the card stats', () => {
    render(<RouteCard route={stub} color="#0d9488" selected={false} onSelect={vi.fn()} />)
    for (const label of ['GROSS MI', 'DRIVE TIME', 'ARRIVES', 'AVG RISK']) expect(screen.getByText(label)).toBeTruthy()
    expect(screen.getByText('833')).toBeTruthy()
    expect(screen.getByText('1.19 / 4')).toBeTruthy()
    expect(screen.queryByText('Details')).toBeNull()
  })

  it('stamps only the recommended route', () => {
    const { rerender } = render(<RouteCard route={route('a', 1)} color="#000" selected={false} onSelect={vi.fn()} />)
    expect(screen.getByRole('img', { name: 'Recommended' })).toBeTruthy()
    rerender(<RouteCard route={stub} color="#000" selected={false} onSelect={vi.fn()} />)
    expect(screen.queryByRole('img', { name: 'Recommended' })).toBeNull()
  })

  it('keeps the card behaviour: pressed state and selection', async () => {
    const onSelect = vi.fn()
    render(<RouteCard route={stub} color="#000" selected onSelect={onSelect} />)
    const button = screen.getByRole('button')
    expect(button.getAttribute('aria-pressed')).toBe('true')
    await userEvent.setup().click(button)
    expect(onSelect).toHaveBeenCalledWith('b')
  })
})

describe('ticket log', () => {
  it('voids a no-travel checkpoint and nothing else', () => {
    render(
      <CheckpointTimeline
        checkpoints={[checkpoint(50), checkpoint(100, { risk: 'no_travel' })]}
        activeMile={null}
        onSelect={vi.fn()}
      />,
    )
    const rows = screen.getAllByRole('listitem')
    expect(within(rows[0]).queryByRole('img', { name: 'Void' })).toBeNull()
    expect(within(rows[1]).getByRole('img', { name: 'Void' })).toBeTruthy()
  })
})

describe('ticket head and serial', () => {
  it('builds the serial from the departure time and the trip', () => {
    const serial = ticketSerial('2026-12-12T14:00:00Z', 'Dallas', 'Denver')
    expect(serial).toMatch(/^\d{6}-\d{4}-[A-Z0-9]{3}$/)
    expect(ticketSerial('2026-12-12T14:00:00Z', 'Dallas', 'Denver')).toBe(serial)
    expect(ticketSerial('2026-12-12T15:00:00Z', 'Dallas', 'Denver')).not.toBe(serial)
  })

  it('prints the departure as a ticket date line', () => {
    expect(formatTicketDate('2026-12-12T14:00:00Z')).toMatch(/^[A-Z]{3} \d{2} [A-Z]{3} 2026 \d{2}:\d{2}$/)
  })

  it('shows the serial and the trip for a real plan and a draft before one', () => {
    const { rerender } = render(
      <TicketHead departure="2026-12-12T14:00:00Z" origin="Dallas, Texas, US" destination="Denver, Colorado, US" mock={false} />,
    )
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Weather-Aware Truck Routing')
    expect(screen.getByText(/^\d{6}-\d{4}-[A-Z0-9]{3}$/)).toBeTruthy()
    expect(screen.getByText('Dallas > Denver')).toBeTruthy()
    rerender(<TicketHead departure={null} origin={null} destination={null} mock />)
    expect(screen.getByText('DRAFT')).toBeTruthy()
    expect(screen.getByText('Mock data')).toBeTruthy()
  })
})
