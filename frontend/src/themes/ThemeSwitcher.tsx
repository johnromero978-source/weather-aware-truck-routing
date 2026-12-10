import { THEME_OPTIONS, hasThemeParam, resolveTheme, themeHref, type ThemeOption } from './index'
import './ThemeSwitcher.css'

interface ThemeSwitcherProps {
  /** Page URL; defaults to the current location. */
  href?: string
  /** Called with the URL to load; defaults to a full page load. */
  navigate?: (url: string) => void
}

/** Developer control, shown only while the URL has a `theme` param: picks a design and reloads. */
export function ThemeSwitcher({ href = window.location.href, navigate = (url) => window.location.assign(url) }: ThemeSwitcherProps) {
  const { search } = new URL(href)
  if (!hasThemeParam(search)) return null
  const active: ThemeOption = resolveTheme(search) ?? 'current'

  return (
    <label className="theme-switcher">
      <span>Design</span>
      <select
        aria-label="Design theme"
        value={active}
        onChange={(event) => navigate(themeHref(href, event.target.value as ThemeOption))}
      >
        {THEME_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}
