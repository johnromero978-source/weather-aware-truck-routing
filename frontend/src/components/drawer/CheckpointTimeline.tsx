import { formatDayTime } from '../../lib/format'
import { useThemeSlots } from '../../themes/slots'
import type { Checkpoint } from '../../types'
import { RiskChip } from '../RiskChip'

interface CheckpointTimelineProps {
  checkpoints: Checkpoint[]
  /** Mile of the checkpoint the map is focused on, if any. */
  activeMile: number | null
  onSelect: (mile: number) => void
}

/** Vertical timeline; every item is a button that flies the map to its checkpoint. */
export function CheckpointTimeline({ checkpoints, activeMile, onSelect }: CheckpointTimelineProps) {
  const { TimelineBody = DefaultBody } = useThemeSlots()
  return (
    <ol className="timeline">
      {checkpoints.map((checkpoint) => (
        <li key={checkpoint.mile} className="timeline__item">
          <button
            type="button"
            className="timeline__button"
            aria-label={`Show mile ${checkpoint.mile} on the map`}
            aria-current={checkpoint.mile === activeMile ? 'true' : undefined}
            onClick={() => onSelect(checkpoint.mile)}
          >
            <TimelineBody checkpoint={checkpoint} />
          </button>
        </li>
      ))}
    </ol>
  )
}

function DefaultBody({ checkpoint }: { checkpoint: Checkpoint }) {
  return (
    <>
      <span className="timeline__head">
        <strong className="num">Mile {checkpoint.mile}</strong>
        <span className="timeline__eta num">{formatDayTime(checkpoint.eta)}</span>
        <RiskChip level={checkpoint.risk} />
      </span>
      <span className="timeline__values num">
        <span>Wind {checkpoint.wind_mph} mph</span>
        <span>Rain {checkpoint.rain_in_hr} in/hr</span>
        <span>Snow {checkpoint.snow_in_hr} in/hr</span>
      </span>
      {checkpoint.load_rule && <span className="timeline__rule">{checkpoint.load_rule}</span>}
    </>
  )
}
