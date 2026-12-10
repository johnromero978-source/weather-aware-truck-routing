// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ThemeSwitcher } from './ThemeSwitcher'

afterEach(cleanup)

describe('ThemeSwitcher', () => {
  it('renders nothing without a theme param', () => {
    const { container } = render(<ThemeSwitcher href="http://localhost/?mock=1" navigate={vi.fn()} />)
    expect(container.firstChild).toBeNull()
  })

  it('offers the four designs and marks the active one', () => {
    render(<ThemeSwitcher href="http://localhost/?theme=board" navigate={vi.fn()} />)
    const options = screen.getAllByRole('option').map((o) => o.textContent)
    expect(options).toEqual(['Current', 'Ticket', 'Interstate', 'Board'])
    expect((screen.getByRole('combobox', { name: /design/i }) as HTMLSelectElement).value).toBe('board')
  })

  it('shows Current for theme=current', () => {
    render(<ThemeSwitcher href="http://localhost/?theme=current" navigate={vi.fn()} />)
    expect((screen.getByRole('combobox') as HTMLSelectElement).value).toBe('current')
  })

  it('navigates to the same page with the chosen theme', async () => {
    const navigate = vi.fn()
    render(<ThemeSwitcher href="http://localhost/?theme=ticket" navigate={navigate} />)
    await userEvent.setup().selectOptions(screen.getByRole('combobox'), 'Interstate')
    expect(navigate).toHaveBeenCalledWith('http://localhost/?theme=interstate')
  })
})
