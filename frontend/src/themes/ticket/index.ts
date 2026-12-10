import type { ThemeSlots } from '../slots'
import { TicketDrawerTitle, TicketHead, TicketLogLine, TicketStub } from './slots'

export const ticketSlots: ThemeSlots = {
  Header: TicketHead,
  RouteCardBody: TicketStub,
  DrawerTitle: TicketDrawerTitle,
  TimelineBody: TicketLogLine,
}
