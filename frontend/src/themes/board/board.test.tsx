// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RouteList } from '../../components/RouteList'
import { CheckpointTimeline } from '../../components/drawer/CheckpointTimeline'
import { checkpoint, route } from '../../test/routeFixtures'
import { CASCADE_BUDGET_MS, FLIP_MS, cascadeDelayMs } from './cascade'
import { Flap } from './Flap'
import { clockTime, dayOffset } from './format'

beforeEach(() => {
  document.documentElement.dataset.theme = 'board'
})
afterEach(() => {
  cleanup()
  delete document.documentElement.dataset.theme
})

describe('Flap', () => {
  it('reads as plain text to assistive tech and draws one cell per character', () => {
    const { container } = render(<Flap text="12:05" />)
    expect(screen.getByText('12:05')).toBeTruthy()
    const cells = container.querySelectorAll('.bd-flap__cell')
    expect(cells).toHaveLength(5)
    expect([...cells].map((c) => c.textContent).join('')).toBe('12:05')
    expect(container.querySelector('[aria-hidden="true"]')).toBeTruthy()
  })

  it('pads to a fixed number of cells so numbers keep their columns', () => {
    const { container } = render(<Flap text="42" cells={4} align="end" />)
    const cells = [...container.querySelectorAll('.bd-flap__cell')]
    expect(cells).toHaveLength(4)
    expect(cells.map((c) => c.textContent)).toEqual(['', '', '4', '2'])
    expect(cells[0].classList.contains('bd-flap__cell--blank')).toBe(true)
  })
})

describe('cascade timing', () => {
  it('finishes well under 600 ms for the longest board row', () => {
    const lastChar = 40
    const lastRow = 5
    expect(cascadeDelayMs(lastRow, lastChar) + FLIP_MS).toBeLessThan(600)
    expect(cascadeDelayMs(lastRow, lastChar)).toBeLessThanOrEqual(CASCADE_BUDGET_MS)
    expect(cascadeDelayMs(0, 0)).toBe(0)
    expect(cascadeDelayMs(1, 3)).toBeGreaterThan(cascadeDelayMs(0, 3))
  })
})

describe('clock helpers', () => {
  it('prints 24-hour local clock time', () => {
    expect(clockTime(new Date(2026, 11, 12, 20, 5).toISOString())).toBe('20:05')
  })

  it('counts calendar days after departure, for the +1 flag', () => {
    const dep = new Date(2026, 11, 12, 20, 0).toISOString()
    expect(dayOffset(dep, new Date(2026, 11, 12, 23, 30).toISOString())).toBe(0)
    expect(dayOffset(dep, new Date(2026, 11, 13, 2, 0).toISOString())).toBe(1)
    expect(dayOffset(dep, new Date(2026, 11, 14, 9, 0).toISOString())).toBe(2)
  })
})

describe('departure board', () => {
  const dep = new Date(2026, 11, 12, 20, 0)
  const arrive = (hours: number) => new Date(dep.getTime() + hours * 3_600_000).toISOString()
  const routes = [
    route('r3', 1, { label: 'Route C', distance_mi: 939.1, duration_h: 14.9, arrival: arrive(14.9), avg_risk: 0.83, miles: { low: 425, high: 264 }, summary: '264 mi high risk near Oklahoma City.' }),
    route('r2', 2, { label: 'Route B', distance_mi: 832.5, duration_h: 13.2, arrival: arrive(13.2), avg_risk: 1.19, miles: { low: 250, severe: 75 }, summary: '75 mi severe risk near Pueblo.' }),
  ]
  const colors = { r3: '#2563eb', r2: '#0d9488' }

  function setup(selectedRouteId = 'r3') {
    const onSelect = vi.fn()
    render(<RouteList routes={routes} colors={colors} selectedRouteId={selectedRouteId} onSelect={onSelect} />)
    return onSelect
  }

  it('is a table with the departure columns', () => {
    setup()
    const table = screen.getByRole('table', { name: /departures/i })
    const heads = within(table).getAllByRole('columnheader').map((h) => h.textContent)
    expect(heads).toEqual(['Rank', 'Route', 'Mi', 'Time', 'Arrives', 'Risk'])
  })

  it('renders each route as a row with its rank and name', () => {
    setup()
    expect(screen.getByRole('row', { name: /^1\s*Route C\s*939\s*14:54/ })).toBeTruthy()
    expect(screen.getByRole('row', { name: /^2\s*Route B\s*833\s*13:12/ })).toBeTruthy()
  })

  it('flags the recommended route in the status flap and the others as alternates', () => {
    setup()
    expect(screen.getAllByText('RECOMMENDED')).toHaveLength(1)
    expect(screen.getAllByText('ALTERNATE')).toHaveLength(1)
  })

  it('shows the peak risk as a lamp with a text name', () => {
    setup()
    expect(screen.getByRole('img', { name: /peak risk high.*0\.83/i })).toBeTruthy()
    expect(screen.getByRole('img', { name: /peak risk severe.*1\.19/i })).toBeTruthy()
  })

  it('selects a route from its button and from a click anywhere on the row', async () => {
    const onSelect = setup()
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /Route B/ }))
    expect(onSelect).toHaveBeenLastCalledWith('r2')
    onSelect.mockClear()
    await user.click(screen.getByText('833'))
    expect(onSelect).toHaveBeenCalledOnce()
    expect(onSelect).toHaveBeenCalledWith('r2')
  })

  it('reports the pressed state on the selected route only', () => {
    setup('r2')
    expect(screen.getByRole('button', { name: /Route B/ }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('button', { name: /Route C/ }).getAttribute('aria-pressed')).toBe('false')
  })
})

describe('flap timeline rows', () => {
  it('shows mile, time and risk as flap cells and keeps the button behaviour', async () => {
    const onSelect = vi.fn()
    render(<CheckpointTimeline checkpoints={[checkpoint(125, { wind: 'high', wind_mph: 41 })]} activeMile={null} onSelect={onSelect} />)
    const item = screen.getByRole('listitem')
    expect(within(item).getByText('125')).toBeTruthy()
    expect(within(item).getByText('High')).toBeTruthy()
    expect(within(item).getByText('41')).toBeTruthy()
    await userEvent.setup().click(within(item).getByRole('button', { name: 'Show mile 125 on the map' }))
    expect(onSelect).toHaveBeenCalledWith(125)
  })
})
