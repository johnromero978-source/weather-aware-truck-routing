import type { CSSProperties } from 'react'
import { cascadeDelayMs } from './cascade'

interface FlapProps {
  text: string
  /** Fixed number of cells; shorter text is padded with blank cells. Omit to use one cell per character. */
  cells?: number
  align?: 'start' | 'end'
  /** Board row, and the index of this flap's first cell along the row; they set when the cells flip. */
  row?: number
  start?: number
  className?: string
}

/**
 * A line of split-flap cells. The real text stays in the page for assistive tech and search; the cells are
 * decoration. The flip cascade is pure CSS (transform and clip), its timing set per cell from `cascade.ts`.
 */
export function Flap({ text, cells, align = 'start', row = 0, start = 0, className }: FlapProps) {
  const chars = [...text.toUpperCase()]
  const total = Math.max(cells ?? chars.length, chars.length)
  const pad = total - chars.length
  const slots = align === 'end' ? [...Array<string>(pad).fill(''), ...chars] : [...chars, ...Array<string>(pad).fill('')]

  return (
    <span className={`bd-flap${className ? ` ${className}` : ''}`}>
      <span className="visually-hidden">{text}</span>
      <span className="bd-flap__cells" aria-hidden="true">
        {slots.map((char, i) => {
          const blank = char === '' || char === ' '
          return (
            <span
              key={i}
              className={`bd-flap__cell${blank ? ' bd-flap__cell--blank' : ''}`}
              style={blank ? undefined : ({ '--d': `${cascadeDelayMs(row, start + i)}ms` } as CSSProperties)}
            >
              {blank ? '' : char}
            </span>
          )
        })}
      </span>
    </span>
  )
}
