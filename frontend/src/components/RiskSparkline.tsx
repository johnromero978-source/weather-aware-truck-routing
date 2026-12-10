import { RISK_COLORS, RISK_LEVELS } from '../lib/risk'
import { riskSparkline, sparklinePath } from '../lib/routeInsights'
import type { Route } from '../types'

const WIDTH = 72
const HEIGHT = 28

/** Tiny line of the checkpoint risk scores along the route, coloured by the worst level reached. */
export function RiskSparkline({ route }: { route: Route }) {
  const scores = riskSparkline(route)
  const worst = RISK_LEVELS[Math.max(0, ...scores)]
  const line = sparklinePath(scores, WIDTH, HEIGHT)

  return (
    <svg
      className="risk-sparkline"
      width={WIDTH}
      height={HEIGHT}
      viewBox={`-2 -2 ${WIDTH + 4} ${HEIGHT + 4}`}
      role="img"
      aria-label="Risk along the route, start to destination"
    >
      <line x1="0" x2={WIDTH} y1={HEIGHT} y2={HEIGHT} stroke="var(--border)" strokeWidth="1" />
      {line && (
        <path d={line} fill="none" stroke={RISK_COLORS[worst]} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      )}
    </svg>
  )
}
