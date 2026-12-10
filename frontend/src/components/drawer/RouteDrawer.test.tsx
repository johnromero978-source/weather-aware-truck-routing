// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { checkpoint, route } from '../../test/routeFixtures'
import { RouteDrawer } from './RouteDrawer'

afterEach(cleanup)

const best = route('a', 1, {
  avg_risk: 0.05,
  distance_mi: 100,
  checkpoints: [checkpoint(50), checkpoint(100)],
})
const other = route('b', 2, {
  avg_risk: 0.14,
  distance_mi: 142,
  duration_h: 4.85,
  miles: { low: 60, moderate: 82 },
  checkpoints: [checkpoint(50, { wind: 'moderate', wind_mph: 31 }), checkpoint(100, { wind: 'moderate' }), checkpoint(142)],
})
const routes = [best, other]

function setup(target = other, props: Partial<Parameters<typeof RouteDrawer>[0]> = {}) {
  const onClose = vi.fn()
  const onFocusCheckpoint = vi.fn()
  const utils = render(
    <RouteDrawer
      route={target}
      routes={routes}
      color="#0d9488"
      open
      activeMile={null}
      onClose={onClose}
      onFocusCheckpoint={onFocusCheckpoint}
      {...props}
    />,
  )
  return { onClose, onFocusCheckpoint, ...utils }
}

describe('RouteDrawer', () => {
  it('is a dialog labelled by the route name', () => {
    setup()
    const dialog = screen.getByRole('dialog', { name: 'Route B' })
    expect(within(dialog).getByRole('heading', { name: 'Route B' })).toBeTruthy()
    expect(within(dialog).getByText('142 mi')).toBeTruthy()
  })

  it('closes with the X button and with Escape', async () => {
    const user = userEvent.setup()
    const { onClose } = setup()
    await user.click(screen.getByRole('button', { name: 'Close route details' }))
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('ignores Escape while closed', async () => {
    const user = userEvent.setup()
    const { onClose } = setup(other, { open: false })
    await user.keyboard('{Escape}')
    expect(onClose).not.toHaveBeenCalled()
  })

  it('moves focus into the drawer on open and back to the trigger on close', () => {
    const trigger = document.createElement('button')
    document.body.append(trigger)
    trigger.focus()
    const props = { route: other, routes, color: '#000', activeMile: null, onClose: vi.fn(), onFocusCheckpoint: vi.fn() }
    const { rerender } = render(<RouteDrawer {...props} open />)
    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true)
    rerender(<RouteDrawer {...props} open={false} />)
    expect(document.activeElement).toBe(trigger)
    trigger.remove()
  })

  it('shows a row per factor and says "No risk" when a factor adds none', () => {
    setup()
    const wind = screen.getByRole('listitem', { name: /wind/i })
    expect(within(wind).getByText('100 mi')).toBeTruthy()
    expect(within(screen.getByRole('listitem', { name: /rain/i })).getByText('No risk')).toBeTruthy()
    expect(screen.getAllByText('No risk')).toHaveLength(3)
  })

  it('explains the rank and the highest-risk stretch', () => {
    setup()
    expect(screen.getByText(/^Ranked 2nd:/)).toBeTruthy()
    expect(screen.getByText(/moderate wind/i, { selector: '.drawer-callout *' })).toBeTruthy()
  })

  it('says the route is low risk all the way when nothing is above low', () => {
    setup(best)
    expect(screen.getByText('Low risk all the way')).toBeTruthy()
  })

  it('compares with the recommended route, except for the recommended route itself', () => {
    const { unmount } = setup()
    expect(screen.getByRole('heading', { name: 'Compared with the recommended route' })).toBeTruthy()
    expect(screen.getByText('+42 mi')).toBeTruthy()
    unmount()
    setup(best)
    expect(screen.queryByRole('heading', { name: /compared with/i })).toBeNull()
  })

  it('draws the hazard icon in the highest-risk callout', () => {
    setup()
    expect(screen.getByRole('img', { name: 'Warning' })).toBeTruthy()
  })

  it('shows a mile post for every checkpoint', () => {
    setup(other, { activeMile: 100 })
    const post = within(screen.getByRole('button', { name: 'Show mile 100 on the map' }))
    expect(post.getByText('MILE')).toBeTruthy()
    expect(post.getByText('100')).toBeTruthy()
  })

  it('lists checkpoints and flies to the one that is clicked', async () => {
    const user = userEvent.setup()
    const { onFocusCheckpoint } = setup(other, { activeMile: 100 })
    const items = screen.getAllByRole('button', { name: /^Show mile/ })
    expect(items).toHaveLength(3)
    expect(items[1].getAttribute('aria-current')).toBe('true')
    await user.click(items[0])
    expect(onFocusCheckpoint).toHaveBeenCalledWith(50)
  })
})
