import { currentTheme, type ThemeName } from './index'

/** The active theme (null on the default design). It is fixed for the life of the page, a switch reloads. */
export function useTheme(): ThemeName | null {
  return currentTheme()
}
