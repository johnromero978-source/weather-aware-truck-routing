import { CircleMarker, Popup } from 'react-leaflet'
import { formatDateTime } from '../../lib/format'
import { RISK_COLORS, RISK_LABELS } from '../../lib/risk'
import { useMapPane } from '../../hooks/useMapPane'
import type { Checkpoint } from '../../types'

interface CheckpointMarkersProps {
  checkpoints: Checkpoint[]
}

export function CheckpointMarkers({ checkpoints }: CheckpointMarkersProps) {
  const pane = useMapPane('checkpoints', 450)

  return (
    <>
      {checkpoints.map((checkpoint) => (
        <CircleMarker
          key={checkpoint.mile}
          pane={pane}
          center={[checkpoint.lat, checkpoint.lon]}
          radius={6}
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
      <span className="checkpoint-popup__risk" style={{ background: RISK_COLORS[checkpoint.risk] }}>
        {RISK_LABELS[checkpoint.risk]} risk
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
