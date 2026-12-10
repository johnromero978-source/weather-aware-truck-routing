const clock = new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
const day = new Intl.DateTimeFormat('en-US', { weekday: 'short' })

/** "20:05": 24-hour clock in the browser's time zone, as a departure board prints it. */
export function clockTime(iso: string): string {
  return clock.format(new Date(iso))
}

/** "SUN": the weekday in the browser's time zone. */
export function weekday(iso: string): string {
  return day.format(new Date(iso)).toUpperCase()
}

const startOfDay = (iso: string): number => {
  const d = new Date(iso)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}

/** Calendar days between the departure and the arrival (the "+1" next to a late arrival). */
export function dayOffset(departureIso: string, arrivalIso: string): number {
  return Math.max(0, Math.round((startOfDay(arrivalIso) - startOfDay(departureIso)) / 86_400_000))
}

/** "14:54" from a duration in hours. */
export function clockDuration(hours: number): string {
  const total = Math.round(hours * 60)
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}
