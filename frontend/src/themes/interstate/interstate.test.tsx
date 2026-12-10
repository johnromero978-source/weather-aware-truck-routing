// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RouteCard } from '../../components/RouteCard'
import { CheckpointTimeline } from '../../components/drawer/CheckpointTimeline'
import { RouteDrawer } from '../../components/drawer/RouteDrawer'
import { checkpoint, route } from '../../test/routeFixtures'
import { RouteShield } from './Shield'
import { GuideSignHeader } from './slots'

beforeEach(() => {
  document.documentElement.dataset.theme = 'interstate'
})
afterEach(() => {
  cleanup()
  delete document.documentElement.dataset.theme
})

describe('RouteShield', () => {
  it('holds the route letter in the route colour', () => {
    render(<RouteShield letter="C" color="#2563eb" label="Route C" />)
    const shield = screen.getByRole('img', { name: 'Route C' })
    expect(shield.textContent).toBe('C')
    expect(shield.querySelector('path')?.getAttribute('fill')).toBe('#2563eb')
  })
})

describe('guide sign header', () => {
  it('keeps the product title and the mock flag', () => {
    render(<GuideSignHeader departure={null} origin={null} destination={null} mock />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Weather-Aware Truck Routing')
    expect(screen.getByText('Mock data')).toBeTruthy()
  })
})

describe('guide sign route card', () => {
  const sign = route('r3', 2, { label: 'Route C', distance_mi: 939.1, duration_h: 14.9, summary: '264 mi high risk near Oklahoma City.' })

  it('shows the shield, the name and distance and time as plates', () => {
    render(<RouteCard route={sign} color="#0d9488" selected={false} onSelect={vi.fn()} />)
    expect(screen.getByRole('img', { name: 'Route C' }).textContent).toBe('C')
    expect(screen.getByText('939 mi')).toBeTruthy()
    expect(screen.getByText('14 h 54 min')).toBeTruthy()
  })

  it('hangs the yellow supplemental plate only under the recommended route', () => {
    const { rerender } = render(<RouteCard route={route('a', 1)} color="#000" selected={false} onSelect={vi.fn()} />)
    expect(screen.getByText('Recommended')).toBeTruthy()
    rerender(<RouteCard route={sign} color="#000" selected={false} onSelect={vi.fn()} />)
    expect(screen.queryByText('Recommended')).toBeNull()
  })

  it('keeps the card behaviour', async () => {
    const onSelect = vi.fn()
    render(<RouteCard route={sign} color="#000" selected onSelect={onSelect} />)
    expect(screen.getByRole('button').getAttribute('aria-pressed')).toBe('true')
    await userEvent.setup().click(screen.getByRole('button'))
    expect(onSelect).toHaveBeenCalledWith('r3')
  })
})

describe('mile markers', () => {
  it('turns every checkpoint into a mile post with its number', async () => {
    const onSelect = vi.fn()
    render(<CheckpointTimeline checkpoints={[checkpoint(50), checkpoint(125)]} activeMile={125} onSelect={onSelect} />)
    const items = screen.getAllByRole('listitem')
    expect(within(items[1]).getByText('MILE')).toBeTruthy()
    expect(within(items[1]).getByText('125')).toBeTruthy()
    const button = within(items[1]).getByRole('button', { name: 'Show mile 125 on the map' })
    expect(button.getAttribute('aria-current')).toBe('true')
    await userEvent.setup().click(button)
    expect(onSelect).toHaveBeenCalledWith(125)
  })
})

describe('warning plate', () => {
  it('draws the hazard icon in the highest-risk callout', () => {
    const risky = route('a', 1, { checkpoints: [checkpoint(50), checkpoint(100, { wind: 'high' })] })
    render(
      <RouteDrawer route={risky} routes={[risky]} color="#2563eb" open activeMile={null} onClose={vi.fn()} onFocusCheckpoint={vi.fn()} />,
    )
    expect(screen.getByRole('img', { name: 'Warning' })).toBeTruthy()
    expect(screen.getByRole('dialog')).toBeTruthy()
  })
})
