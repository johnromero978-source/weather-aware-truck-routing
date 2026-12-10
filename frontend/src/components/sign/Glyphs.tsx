import './Glyphs.css'

/** The warning diamond used in yellow risk plates. Authored, one weight. */
export function HazardIcon() {
  return (
    <svg className="hazard-icon" width="30" height="30" viewBox="0 0 32 32" role="img" aria-label="Warning" focusable="false">
      <path d="M16 1.5 30.5 16 16 30.5 1.5 16z" fill="#ffcd00" stroke="#111" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M16 8.5v9" stroke="#111" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="16" cy="22.2" r="1.9" fill="#111" />
    </svg>
  )
}

/** The arrow on an overhead guide sign. */
export function SignArrow() {
  return (
    <svg className="sign-arrow" width="34" height="34" viewBox="0 0 34 34" aria-hidden="true" focusable="false">
      <path d="M3 13h16V6l12 11-12 11v-7H3z" fill="currentColor" />
    </svg>
  )
}
