import { useMemo, useState } from 'react'
import { useHourPlayback } from '../../hooks/useHourPlayback'
import { buildHourlyHeat } from '../../lib/heat'
import type { Heatmap } from '../../types'
import { HeatControls } from './HeatControls'
import { HeatLayer } from './HeatLayer'

interface HeatmapOverlayProps {
  heatmap: Heatmap
}

/**
 * Owns the fast-changing heatmap state (hour, playing, visible) so that a slider
 * tick re-renders only this component, never the routes or markers.
 */
export function HeatmapOverlay({ heatmap }: HeatmapOverlayProps) {
  const frames = useMemo(() => buildHourlyHeat(heatmap), [heatmap])
  const [visible, setVisible] = useState(true)
  const { hour, playing, togglePlaying, selectHour } = useHourPlayback(frames.length, heatmap)

  function handleVisibleChange(next: boolean) {
    setVisible(next)
    if (!next && playing) togglePlaying() // a hidden heatmap should not keep animating
  }

  return (
    <>
      <HeatLayer frames={frames} hour={hour} visible={visible} />
      <HeatControls
        start={heatmap.start}
        hour={hour}
        maxHour={frames.length - 1}
        visible={visible}
        playing={playing}
        onVisibleChange={handleVisibleChange}
        onHourChange={selectHour}
        onTogglePlaying={togglePlaying}
      />
    </>
  )
}
