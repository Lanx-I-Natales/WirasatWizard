/** The WirasatWizard mark: an eight-point star, a motif from Islamic geometric art. */
export function BrandMark({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="8" fill="var(--color-primary)" />
      <g fill="none" stroke="#c9a56b" strokeWidth="1.6" strokeLinejoin="round">
        <rect x="9" y="9" width="14" height="14" />
        <rect x="9" y="9" width="14" height="14" transform="rotate(45 16 16)" />
      </g>
      <circle cx="16" cy="16" r="2" fill="#c9a56b" />
    </svg>
  )
}
