import { RISK_COLORS, RISK_LABELS, RISK_TEXT_COLORS } from '../lib/risk'
import type { RiskLevel } from '../types'
import './RiskChip.css'

interface RiskChipProps {
  level: RiskLevel
  /** Text shown instead of the level name, e.g. "High risk". */
  children?: string
}

/** Pill filled with the level's colour; the text colour is chosen for AA contrast. */
export function RiskChip({ level, children }: RiskChipProps) {
  return (
    <span className="risk-chip" style={{ background: RISK_COLORS[level], color: RISK_TEXT_COLORS[level] }}>
      {children ?? RISK_LABELS[level]}
    </span>
  )
}
