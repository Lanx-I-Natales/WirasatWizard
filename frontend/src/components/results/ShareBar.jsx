import { useState } from 'react'
import { formatRupees } from '../../utils/format.js'
import styles from './ShareBar.module.css'

/**
 * One bar split into each heir's share. Widths use the API's `percent` (meant for charts);
 * the exact fraction is shown in the tooltip and on the cards below.
 * parts: [{ key, label, color, fraction, percent, amount|null }]
 */
export function ShareBar({ parts }) {
  const [active, setActive] = useState(null)
  const total = parts.reduce((sum, p) => sum + p.percent, 0)
  // Where each part's middle sits along the bar, in %, for placing the tooltip.
  const placed = parts.map((p, i) => {
    const start = parts.slice(0, i).reduce((sum, q) => sum + q.percent, 0)
    return { ...p, center: ((start + p.percent / 2) / total) * 100 }
  })
  const current = placed.find((p) => p.key === active)

  return (
    <div className={styles.wrap}>
      <div className={styles.bar} role="list" aria-label="Share of each heir">
        {placed.map((p) => (
          <span
            key={p.key}
            role="listitem"
            tabIndex={0}
            className={`${styles.segment} ${active === p.key ? styles.active : ''}`}
            style={{ flexGrow: p.percent, background: p.color }}
            aria-label={`${p.label}: ${p.fraction}, ${p.percent.toFixed(2)}%${p.amount ? `, ${formatRupees(p.amount)}` : ''}`}
            onPointerEnter={() => setActive(p.key)}
            onPointerLeave={() => setActive(null)}
            onFocus={() => setActive(p.key)}
            onBlur={() => setActive(null)}
          />
        ))}
      </div>

      {current && (
        <div
          className={styles.tooltip}
          style={{ left: `clamp(80px, ${current.center}%, calc(100% - 80px))` }}
          aria-hidden="true"
        >
          <span className={`${styles.value} num`}>
            {current.amount ? formatRupees(current.amount) : current.fraction}
          </span>
          <span className={styles.key}>
            <span className={styles.line} style={{ background: current.color }} />
            {current.label} · {current.fraction} · {current.percent.toFixed(2)}%
          </span>
        </div>
      )}
    </div>
  )
}
