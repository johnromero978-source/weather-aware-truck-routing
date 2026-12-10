// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { SidebarHeader } from './SidebarHeader'

afterEach(cleanup)

describe('SidebarHeader', () => {
  it('shows the product title and flags mock data', () => {
    const { rerender } = render(<SidebarHeader mock />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Weather-Aware Truck Routing')
    expect(screen.getByText('Mock data')).toBeTruthy()
    rerender(<SidebarHeader mock={false} />)
    expect(screen.queryByText('Mock data')).toBeNull()
  })
})
