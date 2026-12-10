// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HeatControls } from './HeatControls'

afterEach(cleanup)

function setup(over: Partial<Parameters<typeof HeatControls>[0]> = {}) {
  const props = {
    start: '2026-12-12T14:00:00Z',
    hour: 12,
    maxHour: 48,
    visible: true,
    playing: false,
    onVisibleChange: vi.fn(),
    onHourChange: vi.fn(),
    onTogglePlaying: vi.fn(),
    ...over,
  }
  render(<HeatControls {...props} />)
  return props
}

describe('HeatControls', () => {
  it('uses an icon toggle whose label follows the playing state', async () => {
    const props = setup()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Play forecast animation' }))
    expect(props.onTogglePlaying).toHaveBeenCalledOnce()
    cleanup()
    setup({ playing: true })
    expect(screen.getByRole('button', { name: 'Pause forecast animation' })).toBeTruthy()
  })

  it('reports the hour the slider is moved to', () => {
    const props = setup()
    fireEvent.change(screen.getByRole('slider', { name: 'Forecast hour' }), { target: { value: '30' } })
    expect(props.onHourChange).toHaveBeenCalledWith(30)
  })

  it('marks 0, 12, 24, 36 and 48 h under the track', () => {
    setup()
    const ticks = screen.getByTestId('hour-ticks')
    expect(Array.from(ticks.children).map((tick) => tick.textContent)).toEqual(['0 h', '12 h', '24 h', '36 h', '48 h'])
  })

  it('disables the controls while the heatmap is hidden', () => {
    setup({ visible: false })
    expect(screen.getByRole('slider')).toHaveProperty('disabled', true)
    expect(screen.getByRole('button', { name: /forecast animation/ })).toHaveProperty('disabled', true)
  })
})
