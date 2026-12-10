const pad = (n: number): string => String(n).padStart(2, '0')

/** Small stable hash (FNV-1a) as three base-36 characters. */
function checksum(text: string): string {
  let hash = 0x811c9dc5
  for (const char of text) {
    hash ^= char.charCodeAt(0)
    hash = Math.imul(hash, 0x01000193)
  }
  return ((hash >>> 0) % 46656).toString(36).toUpperCase().padStart(3, '0')
}

/** Ticket number from the real departure (local time) and the trip: YYMMDD-HHMM-XXX. */
export function ticketSerial(departureIso: string, origin: string | null, destination: string | null): string {
  const d = new Date(departureIso)
  const date = `${pad(d.getFullYear() % 100)}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
  const time = `${pad(d.getHours())}${pad(d.getMinutes())}`
  return `${date}-${time}-${checksum(`${origin ?? ''}|${destination ?? ''}|${departureIso}`)}`
}

const dateLine = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/** "SAT 12 DEC 2026 08:00" in the browser's time zone. */
export function formatTicketDate(iso: string): string {
  const part = (type: Intl.DateTimeFormatPartTypes) => dateLine.formatToParts(new Date(iso)).find((p) => p.type === type)?.value ?? ''
  return `${part('weekday')} ${part('day')} ${part('month')} ${part('year')} ${part('hour')}:${part('minute')}`.toUpperCase()
}

/** Bar widths (1-3 units) for a printed barcode of `text`; the same text always prints the same bars. */
export function barcodeBars(text: string): number[] {
  const bars: number[] = [2, 1, 2]
  for (const char of text) {
    const code = char.charCodeAt(0)
    bars.push((code % 3) + 1, ((code >> 2) % 3) + 1, ((code >> 4) % 2) + 1)
  }
  return [...bars, 2, 1, 2]
}
