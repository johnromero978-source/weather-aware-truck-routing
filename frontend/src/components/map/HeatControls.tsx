import { DomEvent } from 'leaflet'
import { useEffect, useRef } from 'react'
import { addHours, formatDateTime } from '../../lib/format'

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

  // Stop mouse and wheel events from panning or zooming the map underneath.
  useEffect(() => {
    if (!ref.current) return
    DomEvent.disableClickPropagation(ref.current)
    DomEvent.disableScrollPropagation(ref.current)
  }, [])

  return (
    <div className="heat-controls" ref={ref}>
      <div className="heat-controls__row">
        <label className="heat-controls__toggle">
          <input type="checkbox" checked={visible} onChange={(e) => onVisibleChange(e.target.checked)} />
          Weather heatmap
        </label>
        <button type="button" onClick={onTogglePlaying} disabled={!visible}>
          {playing ? 'Pause' : 'Play'}
        </button>
        <output className="heat-controls__time" aria-live="off">
          {formatDateTime(addHours(start, hour))} (+{hour} h)
        </output>
      </div>
      <input
        type="range"
        min={0}
        max={maxHour}
        step={1}
        value={hour}
        disabled={!visible}
        onChange={(e) => onHourChange(Number(e.target.value))}
        aria-label="Forecast hour"
      />
    </div>
  )
}
