import { useRef, type CSSProperties } from 'react'
import { useStopMapEvents } from '../../hooks/useStopMapEvents'
import { addHours, formatDateTime } from '../../lib/format'
import { PauseIcon, PlayIcon } from '../icons'

interface HeatControlsProps {
  start: string
  hour: number
  maxHour: number
  visible: boolean
  playing: boolean
  onVisibleChange: (visible: boolean) => void
  onHourChange: (hour: number) => void
  onTogglePlaying: () => void
}

const TICK_HOURS = [0, 12, 24, 36, 48]

/** Heatmap toggle, play/pause and the 0-48 h forecast slider. */
export function HeatControls({
  start,
  hour,
  maxHour,
  visible,
  playing,
  onVisibleChange,
  onHourChange,
  onTogglePlaying,
}: HeatControlsProps) {
  const ref = useRef<HTMLDivElement>(null)

  useStopMapEvents(ref)

  const fill = maxHour > 0 ? (hour / maxHour) * 100 : 0

  return (
    <div className="heat-controls" ref={ref}>
      <div className="heat-controls__row">
        <label className="heat-controls__toggle">
          <input type="checkbox" checked={visible} onChange={(e) => onVisibleChange(e.target.checked)} />
          Weather heatmap
        </label>
        <button
          type="button"
          className="heat-controls__play"
          onClick={onTogglePlaying}
          disabled={!visible}
          aria-label={playing ? 'Pause forecast animation' : 'Play forecast animation'}
        >
          {playing ? <PauseIcon /> : <PlayIcon />}
        </button>
        <output className="heat-controls__time num" aria-live="off">
          {formatDateTime(addHours(start, hour))} (+{hour} h)
        </output>
      </div>
      <div className="heat-controls__slider">
        <input
          type="range"
          min={0}
          max={maxHour}
          step={1}
          value={hour}
          disabled={!visible}
          style={{ '--fill': `${fill}%` } as CSSProperties}
          onChange={(e) => onHourChange(Number(e.target.value))}
          aria-label="Forecast hour"
        />
        <div
          className="heat-controls__ticks num"
          data-testid="hour-ticks"
          aria-hidden="true"
          style={{ '--max-hour': maxHour } as CSSProperties}
        >
          {TICK_HOURS.filter((tick) => tick <= maxHour).map((tick) => (
            <span key={tick} style={{ left: `${(tick / maxHour) * 100}%` }}>
              {tick} h
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
