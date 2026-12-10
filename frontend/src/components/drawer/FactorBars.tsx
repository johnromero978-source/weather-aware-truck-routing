import { RISK_COLORS, RISK_LABELS } from '../../lib/risk'
import { FACTORS, riskByFactor, type Factor } from '../../lib/routeInsights'
import type { Route } from '../../types'

const FACTOR_TITLES: Record<Factor, string> = { wind: 'Wind', rain: 'Rain', snow: 'Snow', load: 'Load rules' }

/** One row per weather factor: how many miles it sets the checkpoint risk at moderate or above. */
export function FactorBars({ route }: { route: Route }) {
  const byFactor = riskByFactor(route)

  return (
    <ul className="factor-bars">
      {FACTORS.map((factor) => {
        const { miles, worst } = byFactor[factor]
        const title = FACTOR_TITLES[factor]
        const share = route.distance_mi > 0 ? Math.min(100, (miles / route.distance_mi) * 100) : 0
        return (
          <li
            key={factor}
            className="factor-bars__row"
            aria-label={miles > 0 ? `${title}: ${Math.round(miles)} mi, worst ${RISK_LABELS[worst]}` : `${title}: no risk`}
          >
            <span className="factor-bars__name">{title}</span>
            <span className="factor-bars__track" aria-hidden="true">
              {miles > 0 && (
                <span
                  className="factor-bars__fill"
                  style={{ width: `${Math.max(share, 3)}%`, background: RISK_COLORS[worst] }}
                />
              )}
            </span>
            <span className="factor-bars__value num">{miles > 0 ? `${Math.round(miles)} mi` : 'No risk'}</span>
          </li>
        )
      })}
    </ul>
  )
}
