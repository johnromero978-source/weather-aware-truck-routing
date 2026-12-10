import './RouteSkeletons.css'

const COUNT = 3

/** Shimmering placeholders for the route cards while a plan is being computed. */
export function RouteSkeletons() {
  return (
    <div role="status" aria-label="Planning routes" className="skeleton-list">
      {Array.from({ length: COUNT }, (_, i) => (
        <div key={i} className="skeleton-card" aria-hidden="true">
          <span className="skeleton-line skeleton-line--title" />
          <span className="skeleton-line" />
          <span className="skeleton-line skeleton-line--bar" />
          <span className="skeleton-line skeleton-line--short" />
        </div>
      ))}
    </div>
  )
}
