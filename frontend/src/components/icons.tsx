import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement> & { size?: number }

function Icon({ size = 16, children, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  )
}

export const CloseIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Icon>
)

export const ArrowRightIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Icon>
)

export const PlayIcon = (props: IconProps) => (
  <Icon {...props} fill="currentColor">
    <path d="M8 5.5v13l11-6.5z" />
  </Icon>
)

export const PauseIcon = (props: IconProps) => (
  <Icon {...props} fill="currentColor">
    <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
  </Icon>
)

/** A route line ending in a weather drop. */
export const BrandMark = ({ size = 28, ...rest }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" focusable="false" {...rest}>
    <rect width="32" height="32" rx="9" fill="currentColor" opacity="0.12" />
    <path d="M6 24c4 0 4-7 9-7s5-6 8-6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    <circle cx="6.5" cy="24" r="2" fill="currentColor" />
    <path d="M24.5 8c-1.9 2.4-3 3.9-3 5.2a3 3 0 006 0c0-1.3-1.1-2.8-3-5.2z" fill="currentColor" />
  </svg>
)
