// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { THEMES, applyTheme, currentTheme, hasThemeParam, initTheme, resolveTheme, themeHref } from './index'

afterEach(() => {
  delete document.documentElement.dataset.theme
})

describe('resolveTheme', () => {
  it.each(THEMES)('maps ?theme=%s to that theme', (name) => {
    expect(resolveTheme(`?theme=${name}`)).toBe(name)
  })

  it('keeps the current design when the param is missing, empty or unknown', () => {
    expect(resolveTheme('')).toBeNull()
    expect(resolveTheme('?theme=')).toBeNull()
    expect(resolveTheme('?theme=neon')).toBeNull()
    expect(resolveTheme('?theme=current')).toBeNull()
    expect(resolveTheme('?other=ticket')).toBeNull()
  })

  it('reads the theme among other params and ignores case', () => {
    expect(resolveTheme('?mock=1&theme=Board')).toBe('board')
  })
})

describe('hasThemeParam', () => {
  it('is true for any theme param, even an unknown value (the switcher stays on screen)', () => {
    expect(hasThemeParam('?theme=current')).toBe(true)
    expect(hasThemeParam('?theme=neon')).toBe(true)
    expect(hasThemeParam('?mock=1')).toBe(false)
    expect(hasThemeParam('')).toBe(false)
  })
})

describe('applyTheme', () => {
  it('sets and clears data-theme on the root element', () => {
    applyTheme(document.documentElement, 'ticket')
    expect(document.documentElement.dataset.theme).toBe('ticket')
    expect(currentTheme()).toBe('ticket')
    applyTheme(document.documentElement, null)
    expect(document.documentElement.dataset.theme).toBeUndefined()
    expect(currentTheme()).toBeNull()
  })
})

describe('initTheme', () => {
  const loaders = () => ({ ticket: vi.fn(async () => {}), interstate: vi.fn(async () => {}), board: vi.fn(async () => {}) })

  it('sets the dataset and loads only the styles of the chosen theme', async () => {
    const load = loaders()
    const theme = await initTheme('?theme=interstate', document.documentElement, load)
    expect(theme).toBe('interstate')
    expect(document.documentElement.dataset.theme).toBe('interstate')
    expect(load.interstate).toHaveBeenCalledOnce()
    expect(load.ticket).not.toHaveBeenCalled()
    expect(load.board).not.toHaveBeenCalled()
  })

  it('loads nothing for the default design', async () => {
    const load = loaders()
    expect(await initTheme('?theme=nope', document.documentElement, load)).toBeNull()
    expect(document.documentElement.dataset.theme).toBeUndefined()
    expect(Object.values(load).every((fn) => fn.mock.calls.length === 0)).toBe(true)
  })

  it('still resolves when a stylesheet fails to load', async () => {
    const load = { ...loaders(), board: vi.fn(async () => Promise.reject(new Error('offline'))) }
    expect(await initTheme('?theme=board', document.documentElement, load)).toBe('board')
  })
})

describe('themeHref', () => {
  it('sets the theme param and keeps the rest of the URL', () => {
    expect(themeHref('http://localhost:5173/?mock=1', 'board')).toBe('http://localhost:5173/?mock=1&theme=board')
    expect(themeHref('http://localhost:5173/?theme=ticket#x', 'interstate')).toBe('http://localhost:5173/?theme=interstate#x')
  })

  it('uses theme=current for the default design so the switcher stays reachable', () => {
    expect(themeHref('http://localhost:5173/?theme=board', 'current')).toBe('http://localhost:5173/?theme=current')
  })
})
