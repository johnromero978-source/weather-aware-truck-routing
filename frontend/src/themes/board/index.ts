import type { ThemeSlots } from '../slots'
import { DepartureBoard } from './DepartureBoard'
import { BoardDrawerTitle, BoardFigure, BoardHeader, FlapRow } from './slots'

export const boardSlots: ThemeSlots = {
  Header: BoardHeader,
  RouteList: DepartureBoard,
  DrawerTitle: BoardDrawerTitle,
  Figure: BoardFigure,
  TimelineBody: FlapRow,
}
