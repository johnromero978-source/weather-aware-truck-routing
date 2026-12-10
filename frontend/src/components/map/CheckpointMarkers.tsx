import { svg, type CircleMarker as LeafletCircleMarker } from 'leaflet'
import { useEffect, useMemo, useRef } from 'react'
import { CircleMarker, Popup, useMap } from 'react-leaflet'
import { useMapPane } from '../../hooks/useMapPane'
import { getDrawerInsets } from '../../lib/drawerInsets'
import { formatDateTime } from '../../lib/format'
import { RISK_COLORS, RISK_LABELS } from '../../lib/risk'
import type { Checkpoint, FocusedCheckpoint } from '../../types'
import { RiskChip } from '../RiskChip'

const FOCUS_ZOOM = 9

interface CheckpointMarkersProps {
  checkpoints: Checkpoint[]
  /** Checkpoint to fly to and open; a new object (even for the same mile) repeats the move. */
  focus: FocusedCheckpoint | null
}

export function CheckpointMarkers({ checkpoints, focus }: CheckpointMarkersProps) {
  const pane = useMapPane('checkpoints', 450)
  // SVG, not the map's canvas: a canvas in this pane would cover the whole map and swallow clicks meant for the
  // route lines below, while an SVG layer only catches clicks on the dots themselves.
  const renderer = useMemo(() => svg({ pane }), [pane])
  const map = useMap()
  const markers = useRef(new Map<number, LeafletCircleMarker>())

  useEffect(() => {
    if (!focus) return
    const marker = markers.current.get(focus.mile)
    if (!marker) return

    // Aim the map centre so the marker lands in the middle of the part of the map the drawer leaves free.
    const zoom = Math.max(map.getZoom(), FOCUS_ZOOM)
    const { right, bottom } = getDrawerInsets(map)
    const centre = map.unproject(map.project(marker.getLatLng(), zoom).add([right / 2, bottom / 2]), zoom)
    const openPopup = () => marker.openPopup()
    map.once('moveend', openPopup)
    map.flyTo(centre, zoom, { duration: 0.8 })
    return () => {
      map.off('moveend', openPopup)
    }
  }, [map, focus])

  return (
    <>
      {checkpoints.map((checkpoint) => (
        <CircleMarker
          key={checkpoint.mile}
          ref={(marker) => {
            if (marker) markers.current.set(checkpoint.mile, marker)
            else markers.current.delete(checkpoint.mile)
          }}
          pane={pane}
          renderer={renderer}
          center={[checkpoint.lat, checkpoint.lon]}
          radius={6}
          bubblingMouseEvents={false}
          pathOptions={{
            color: '#ffffff',
            weight: 1.5,
            fillColor: RISK_COLORS[checkpoint.risk],
            fillOpacity: 1,
          }}
        >
          <Popup>
            <CheckpointPopup checkpoint={checkpoint} />
          </Popup>
        </CircleMarker>
      ))}
    </>
  )
}

function CheckpointPopup({ checkpoint }: { checkpoint: Checkpoint }) {
  return (
    <div className="checkpoint-popup">
      <strong>Mile {checkpoint.mile}</strong>
      <span className="checkpoint-popup__eta">ETA {formatDateTime(checkpoint.eta)}</span>
      <span>
        <RiskChip level={checkpoint.risk}>{`${RISK_LABELS[checkpoint.risk]} risk`}</RiskChip>
      </span>
      <dl>
        <dt>Wind</dt>
        <dd>
          {checkpoint.wind_mph} mph ({RISK_LABELS[checkpoint.levels.wind]})
        </dd>
        <dt>Rain</dt>
        <dd>
          {checkpoint.rain_in_hr} in/hr ({RISK_LABELS[checkpoint.levels.rain]})
        </dd>
        <dt>Snow</dt>
        <dd>
          {checkpoint.snow_in_hr} in/hr ({RISK_LABELS[checkpoint.levels.snow]})
        </dd>
      </dl>
      {checkpoint.load_rule && <p className="checkpoint-popup__rule">{checkpoint.load_rule}</p>}
    </div>
  )
}
