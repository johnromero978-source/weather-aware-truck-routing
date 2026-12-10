/** Time one character takes to flip. */
export const FLIP_MS = 140
/** Extra delay per board row, and per character along a row. */
const ROW_STEP_MS = 36
const CHAR_STEP_MS = 9
/** The latest any flap may start, so the whole cascade stays under 600 ms (this plus FLIP_MS). */
export const CASCADE_BUDGET_MS = 420

/** Start delay of the character at `charIndex` in board row `row`; the cascade sweeps down and right. */
export function cascadeDelayMs(row: number, charIndex: number): number {
  return Math.min(CASCADE_BUDGET_MS, row * ROW_STEP_MS + charIndex * CHAR_STEP_MS)
}
