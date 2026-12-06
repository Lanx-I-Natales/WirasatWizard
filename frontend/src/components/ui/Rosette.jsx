/**
 * An eight-fold geometric rosette, drawn in thin lines: the brand mark's star, opened up.
 * Purely decorative. `draw` traces the lines in once on mount.
 */
export function Rosette({ size = 480, className = '', draw = false, strokeWidth = 0.14 }) {
  const rings = [46, 34, 22]
  const star = (r, rot) => {
    const pts = []
    for (let i = 0; i < 8; i++) {
      const a = ((i * 45 + rot) * Math.PI) / 180
      pts.push(`${(50 + r * Math.cos(a)).toFixed(2)},${(50 + r * Math.sin(a)).toFixed(2)}`)
    }
    return pts.join(' ')
  }
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      aria-hidden="true"
      focusable="false"
      data-draw={draw || undefined}
    >
      <circle cx="50" cy="50" r="49" pathLength="1000" />
      {rings.map((r) => (
        <g key={r}>
          {/* Two squares turned 45° make the eight-point star (khatam). */}
          <rect x={50 - r * 0.7071} y={50 - r * 0.7071} width={r * 1.4142} height={r * 1.4142} pathLength="1000" />
          <rect
            x={50 - r * 0.7071}
            y={50 - r * 0.7071}
            width={r * 1.4142}
            height={r * 1.4142}
            transform="rotate(45 50 50)"
            pathLength="1000"
          />
          <polygon points={star(r, 22.5)} pathLength="1000" opacity="0.55" />
          <circle cx="50" cy="50" r={r * 0.62} pathLength="1000" opacity="0.45" />
        </g>
      ))}
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i * 22.5 * Math.PI) / 180
        return (
          <line
            key={i}
            x1={50 + 10 * Math.cos(a)}
            y1={50 + 10 * Math.sin(a)}
            x2={50 + 49 * Math.cos(a)}
            y2={50 + 49 * Math.sin(a)}
            pathLength="1000"
            opacity="0.28"
          />
        )
      })}
    </svg>
  )
}
