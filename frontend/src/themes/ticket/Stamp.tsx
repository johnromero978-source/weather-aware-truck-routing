import { useId } from 'react'

export type StampKind = 'recommended' | 'void'

const STAMPS: Record<StampKind, { text: string; name: string; width: number }> = {
  recommended: { text: 'RECOMMENDED', name: 'Recommended', width: 176 },
  void: { text: 'VOID', name: 'Void', width: 88 },
}

/**
 * A rubber stamp in signal red. The uneven ink edge and the dry speckle come from an SVG turbulence filter
 * applied to the stamp's own outline and lettering; each stamp carries its own filter so ids never clash.
 */
export function Stamp({ kind }: { kind: StampKind }) {
  const { text, name, width } = STAMPS[kind]
  const filterId = `ink-${useId().replace(/\W/g, '')}`

  return (
    <svg
      className={`tk-stamp tk-stamp--${kind}`}
      viewBox={`0 0 ${width} 40`}
      role="img"
      aria-label={name}
      focusable="false"
    >
      <defs>
        <filter id={filterId} x="-4%" y="-8%" width="108%" height="116%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4" result="edge" />
          <feDisplacementMap in="SourceGraphic" in2="edge" scale="2.4" xChannelSelector="R" yChannelSelector="G" result="rough" />
          <feTurbulence type="fractalNoise" baseFrequency="0.5" numOctaves="3" seed="11" result="dry" />
          <feColorMatrix in="dry" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.8 1.7" result="speckle" />
          <feComposite in="rough" in2="speckle" operator="in" />
        </filter>
      </defs>
      <g filter={`url(#${filterId})`} fill="none" stroke="currentColor">
        <rect x="2" y="2" width={width - 4} height="36" rx="3" strokeWidth="2.6" />
        <rect x="6" y="6" width={width - 12} height="28" rx="1" strokeWidth="1" />
        <text x={width / 2} y="27" textAnchor="middle" fill="currentColor" stroke="none">
          {text}
        </text>
      </g>
    </svg>
  )
}
