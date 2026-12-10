import type { ThemeSlots } from '../slots'
import { HazardIcon } from './Glyphs'
import { GantryTitle, GuideSign, GuideSignHeader, MilePost } from './slots'

export const interstateSlots: ThemeSlots = {
  Header: GuideSignHeader,
  RouteCardBody: GuideSign,
  DrawerTitle: GantryTitle,
  TimelineBody: MilePost,
  CalloutIcon: HazardIcon,
}
