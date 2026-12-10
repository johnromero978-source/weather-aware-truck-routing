import './Shield.css'

interface RouteShieldProps {
  letter: string
  label: string
  size?: number
}

/** A route shield: white with a black rim, the route letter in black. */
export function RouteShield({ letter, label, size = 40 }: RouteShieldProps) {
  return (
    <svg
      className="shield"
      width={size}
      height={size * 1.1}
      viewBox="0 0 40 44"
      role="img"
      aria-label={label}
      focusable="false"
    >
      <path
        d="M20 1.8c-4.2 2.3-9.6 3.4-17.2 3.2.2 14.6 1.6 27 17.2 37.2C35.6 32 37 19.6 37.2 5 29.6 5.2 24.2 4.1 20 1.8z"
        fill="#fff"
        stroke="#111"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <text x="20" y="28.5" textAnchor="middle" fill="#111">
        {letter}
      </text>
    </svg>
  )
}
