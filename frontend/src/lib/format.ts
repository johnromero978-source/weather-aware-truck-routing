const pad = (n: number): string => String(n).padStart(2, '0')

/** Value for an `<input type="datetime-local">` in the browser's local time. */
export function toLocalInputValue(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** The next full hour after `now`, e.g. 14:20 -> 15:00. */
export function nextFullHour(now: Date = new Date()): Date {
  const next = new Date(now)
  next.setMinutes(0, 0, 0)
  next.setHours(next.getHours() + 1)
  return next
}

/** Converts a datetime-local value into ISO 8601 carrying the browser's UTC offset. */
export function toIsoWithOffset(localValue: string): string {
  const date = new Date(localValue)
  const offsetMin = -date.getTimezoneOffset()
  const sign = offsetMin >= 0 ? '+' : '-'
  const abs = Math.abs(offsetMin)
  const offset = `${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`
  return `${toLocalInputValue(date)}:00${offset}`
}

const dateTimeFormat = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

/** "Sat, Dec 12, 8:00 AM" in the browser's time zone. */
export function formatDateTime(iso: string): string {
  return dateTimeFormat.format(new Date(iso))
}

const dayTimeFormat = new Intl.DateTimeFormat('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' })

/** "Sat 8:00 AM" in the browser's time zone; compact enough for a timeline. */
export function formatDayTime(iso: string): string {
  return dayTimeFormat.format(new Date(iso))
}

/** 12.4 -> "12 h 24 min". */
export function formatDuration(hours: number): string {
  const totalMin = Math.round(hours * 60)
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  return m === 0 ? `${h} h` : `${h} h ${m} min`
}

export function formatMiles(miles: number): string {
  return `${Math.round(miles).toLocaleString('en-US')} mi`
}

/** Timestamp `hours` after an ISO start time, as ISO. */
export function addHours(iso: string, hours: number): string {
  return new Date(new Date(iso).getTime() + hours * 3_600_000).toISOString()
}
