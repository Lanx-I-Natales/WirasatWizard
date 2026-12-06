import { BookOpenText, TriangleAlert } from 'lucide-react'
import { formatRupees } from '../../utils/format.js'
import styles from './HeirCard.module.css'

const STATUS_LABEL = {
  fixed: 'Fixed share',
  residuary: 'Residuary',
  fixed_residuary: 'Fixed + residuary',
  nothing_left: 'Residuary, nothing left',
  blocked: 'Blocked',
  no_share: 'No share',
}

/** One heir group: what they receive and every reason the engine gave for it. */
export function HeirCard({ heir, color, showAmounts, index = 0 }) {
  const several = heir.count > 1
  const excluded = heir.share.numerator === 0
  return (
    <article
      id={`heir-${heir.key}`}
      className={`${styles.card} ${excluded ? styles.excluded : ''} enter`}
      style={{ '--i': index, '--heir': color ?? 'var(--color-border-strong)' }}
    >
      <header className={styles.header}>
        <div className={styles.identity}>
          {color && <span className={styles.swatch} style={{ background: color }} aria-hidden="true" />}
          <h4 className={styles.name}>
            {heir.label}
            {several && <span className={styles.count}> ×{heir.count}</span>}
          </h4>
        </div>
        <div className={styles.chips}>
          <span className={`${styles.chip} ${styles[heir.status_kind]}`}>{STATUS_LABEL[heir.status_kind]}</span>
          {heir.via_mflo && <span className={`${styles.chip} ${styles.mflo}`}>MFLO s.4</span>}
        </div>
      </header>

      {!excluded && (
        <div className={styles.figures}>
          <div>
            <span className={`${styles.fraction} num`}>{heir.share.fraction === '1' ? 'All' : heir.share.fraction}</span>
            <span className={`${styles.sub} num`}>
              {heir.share.percent.toFixed(2)}%{several && ` · ${heir.per_head.fraction} each`}
            </span>
          </div>
          {showAmounts && (
            <div className={styles.money}>
              <span className={`${styles.amount} num`}>{formatRupees(heir.amount)}</span>
              {several && <span className={`${styles.sub} num`}>{formatRupees(heir.per_head_amount)} each</span>}
            </div>
          )}
        </div>
      )}

      {heir.reasons.length > 0 && (
        <ul className={styles.reasons} aria-label={`Why: ${heir.label}`}>
          {heir.reasons.map((r, i) => (
            <li key={`${r.rule_id}-${i}`}>
              <p>{r.text}</p>
              <p className={styles.source}>
                <BookOpenText aria-hidden="true" size={13} />
                {r.source}
              </p>
              {r.needs_verification && (
                <p className={styles.verify}>
                  <TriangleAlert aria-hidden="true" size={13} />
                  This reference still needs checking by a scholar.
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}
