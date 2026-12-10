import type { ComponentType, ReactNode } from 'react'
import type { Checkpoint, Route } from '../types'
import type { ThemeName } from './index'
import { boardSlots } from './board'
import { interstateSlots } from './interstate'
import { ticketSlots } from './ticket'
import { useTheme } from './useTheme'

export interface HeaderProps {
  /** Departure of the current plan, or null before the first plan. */
  departure: string | null
  origin: string | null
  destination: string | null
  mock: boolean
}

export interface RouteCardBodyProps {
  route: Route
  color: string
}

export interface RouteListSlotProps {
  routes: Route[]
  colors: Record<string, string>
  selectedRouteId: string
  onSelect: (routeId: string) => void
}

export interface TimelineBodyProps {
  checkpoint: Checkpoint
}

export interface DrawerTitleProps {
  route: Route
  color: string
  titleId: string
}

/**
 * Per-theme replacements for the few places where a direction needs different markup.
 * A missing slot means "use the default design's markup"; behaviour (selection, focus, aria) stays in the shared components.
 */
export interface ThemeSlots {
  Header?: ComponentType<HeaderProps>
  /** Content of a route card button. */
  RouteCardBody?: ComponentType<RouteCardBodyProps>
  /** Replaces the whole list container (the departure board is a table). */
  RouteList?: ComponentType<RouteListSlotProps>
  /** Content of a checkpoint button in the drawer timeline. */
  TimelineBody?: ComponentType<TimelineBodyProps>
  /** Swatch, title and recommended mark in the drawer header. */
  DrawerTitle?: ComponentType<DrawerTitleProps>
  /** Renders a short figure (distance, time) in the drawer stats. */
  Figure?: ComponentType<{ children: string }>
  /** Icon shown inside the highest-risk callout. */
  CalloutIcon?: ComponentType<{ children?: ReactNode }>
}

const NO_SLOTS: ThemeSlots = {}

const SLOTS: Record<ThemeName, ThemeSlots> = {
  ticket: ticketSlots,
  interstate: interstateSlots,
  board: boardSlots,
}

export function useThemeSlots(): ThemeSlots {
  const theme = useTheme()
  return theme ? SLOTS[theme] : NO_SLOTS
}
