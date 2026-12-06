import { formatRupees } from '../../utils/format.js'
import { ESTATE_COLORS, ESTATE_COLORS_INK } from './colors.js'
import styles from './EstateFlow.module.css'

/**
 * How the estate is used: funeral costs, then debts, then the will, then the heirs.
 * Amounts come from the API; numbers are converted only to size the bar.
 */
export function EstateFlow({ data, tone = 'paper' }) {
  const colors = tone === 'ink' ? ESTATE_COLORS_INK : ESTATE_COLORS
  const estate = Number(data.estate)
  const funeral = Math.min(Number(data.funeral), estate)
  const debts = Math.min(Number(data.debts), estate - funeral)

  const parts = [
    { key: 'funeral', label: 'Funeral costs', value: funeral, text: formatRupees(data.funeral) },
    { key: 'debts', label: 'Debts', value: debts, text: formatRupees(data.debts) },
    { key: 'will', label: 'Will (bequests)', value: Number(data.will_applied), text: formatRupees(data.will_applied) },
    { key: 'heirs', label: 'For the heirs', value: Number(data.distributable), text: formatRupees(data.distributable) },
  ]
  const total = parts.reduce((sum, p) => sum + p.value, 0)
  const shown = parts.filter((p) => p.value > 0 || p.key === 'heirs')

  return (
    <figure className={`${styles.flow} ${tone === 'ink' ? styles.ink : ''}`}>
      <figcaption className="visually-hidden">How the estate of {formatRupees(data.estate)} is used</figcaption>
      {total > 0 && (
        <div className={styles.bar} aria-hidden="true">
          {shown
            .filter((p) => p.value > 0)
            .map((p) => (
              <span key={p.key} style={{ flexGrow: p.value / total, background: colors[p.key] }} />
            ))}
        </div>
      )}
      <dl className={styles.rows}>
        <div className={styles.row}>
          <dt>Estate</dt>
          <dd className="num">{formatRupees(data.estate)}</dd>
        </div>
        {shown.map((p) => (
          <div key={p.key} className={`${styles.row} ${p.key === 'heirs' ? styles.total : ''}`}>
            <dt>
              <span className={styles.swatch} style={{ background: colors[p.key] }} aria-hidden="true" />
              {p.label}
            </dt>
            <dd className="num">{p.key === 'heirs' ? p.text : `− ${p.text}`}</dd>
          </div>
        ))}
      </dl>
    </figure>
  )
}
