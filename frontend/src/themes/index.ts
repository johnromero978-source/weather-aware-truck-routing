/**
 * Design themes: `?theme=ticket|interstate|board` switches the look of the real app.
 * The default design (no param, or `theme=current`) is untouched. Each theme lives in its own folder
 * and loads its stylesheet (and fonts) only when selected, so a theme can be deleted by removing
 * its folder and its line in this file and in `slots.tsx`.
 */
export const THEMES = ['ticket', 'interstate', 'board'] as const
export type ThemeName = (typeof THEMES)[number]

export const THEME_PARAM = 'theme'

export type ThemeOption = ThemeName | 'current'

export const THEME_OPTIONS: readonly { value: ThemeOption; label: string }[] = [
  { value: 'current', label: 'Current' },
  { value: 'ticket', label: 'Ticket' },
  { value: 'interstate', label: 'Interstate' },
  { value: 'board', label: 'Board' },
]

type StyleLoaders = Record<ThemeName, () => Promise<unknown>>

const STYLE_LOADERS: StyleLoaders = {
  ticket: () => import('./ticket/theme.css'),
  interstate: () => import('./interstate/theme.css'),
  board: () => import('./board/theme.css'),
}

/** The theme named by the query string, or null for the default design (missing, empty or unknown value). */
export function resolveTheme(search: string): ThemeName | null {
  const value = new URLSearchParams(search).get(THEME_PARAM)?.trim().toLowerCase()
  return THEMES.find((name) => name === value) ?? null
}

/** True when the URL carries a `theme` param at all; that is what shows the dev switcher. */
export function hasThemeParam(search: string): boolean {
  return new URLSearchParams(search).has(THEME_PARAM)
}

export function applyTheme(root: HTMLElement, theme: ThemeName | null): void {
  if (theme) root.dataset.theme = theme
  else delete root.dataset.theme
}

/** The theme currently applied to the page (null on the default design or outside a browser). */
export function currentTheme(root: HTMLElement | undefined = typeof document === 'undefined' ? undefined : document.documentElement): ThemeName | null {
  const value = root?.dataset.theme
  return THEMES.find((name) => name === value) ?? null
}

/**
 * Resolves the theme, sets `data-theme` and loads that theme's stylesheet. Call it before the first render.
 * A stylesheet that fails to load leaves the attribute set (the app still works, just unstyled by the theme).
 */
export async function initTheme(
  search: string = window.location.search,
  root: HTMLElement = document.documentElement,
  loaders: StyleLoaders = STYLE_LOADERS,
): Promise<ThemeName | null> {
  const theme = resolveTheme(search)
  applyTheme(root, theme)
  if (theme) {
    try {
      await loaders[theme]()
    } catch (error) {
      console.error(`Could not load the "${theme}" theme styles`, error)
    }
  }
  return theme
}

/** The same page with another theme chosen; `current` keeps a param so the switcher stays reachable. */
export function themeHref(href: string, option: ThemeOption): string {
  const url = new URL(href)
  url.searchParams.set(THEME_PARAM, option)
  return url.toString()
}
