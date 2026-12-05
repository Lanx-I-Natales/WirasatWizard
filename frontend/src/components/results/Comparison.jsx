import { ArrowDown, ArrowUp, Equal, X } from 'lucide-react'
import { formatPaisaChange, formatRupees, toPaisa } from '../../utils/format.js'
import { Button } from '../ui/Button.jsx'
import styles from './Comparison.module.css'

/**
 * The current result next to a saved one, heir by heir.
 * Both sides come from the API; the only arithmetic here is the difference between two amounts.
 */
export function Comparison({ baseline, current, currentRequest, showAmounts, onClear }) {
  const before = new Map(baseline.data.heirs.map((h) => [h.key, h]))
  const after = new Map(current.heirs.map((h) => [h.key, h]))
  const keys = [...new Set([...current.heirs.map((h) => h.key), ...baseline.data.heirs.map((h) => h.key)])]
  const rows = keys
    .map((key) => ({ key, before: before.get(key), after: after.get(key) }))
    .filter((r) => (r.before?.share.numerator ?? 0) > 0 || (r.after?.share.numerator ?? 0) > 0)

  const sameRequest = JSON.stringify(baseline.request) === JSON.stringify(currentRequest)
  const total = toPaisa(current.distributable) - toPaisa(baseline.data.distributable)

  return (
    <section className={styles.comparison} aria-labelledby="compare-title">
      <div className={styles.head}>
        <div>
          <h3 id="compare-title" className={styles.title}>Comparison</h3>
          <p className={styles.subtitle}>
            Now, compared with <strong>{baseline.label}</strong>
            {baseline.label !== baseline.data.mode_label && ` (${baseline.data.mode_label})`}
          </p>
        </div>
        <Button variant="ghost" size="sm" icon={X} onClick={onClear} data-print="hide">Stop comparing</Button>
      </div>

      {sameRequest && (
        <p className={styles.hint} data-print="hide">Change any input, or the rules, to see what moves.</p>
      )}

      <div className={styles.scroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">Heir</th>
              <th scope="col">{baseline.label}</th>
              <th scope="col">Now</th>
              {showAmounts && <th scope="col">Change</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ key, before: b, after: a }) => (
              <tr key={key}>
                <th scope="row">{(a ?? b).label}</th>
                <td><Cell heir={b} showAmounts={showAmounts} /></td>
                <td><Cell heir={a} showAmounts={showAmounts} /></td>
                {showAmounts && (
                  <td><Change paisa={toPaisa(a?.amount ?? '0') - toPaisa(b?.amount ?? '0')} /></td>
                )}
              </tr>
            ))}
          </tbody>
          {showAmounts && (
            <tfoot>
              <tr>
                <th scope="row">Shared among heirs</th>
                <td className="num">{formatRupees(baseline.data.distributable)}</td>
                <td className="num">{formatRupees(current.distributable)}</td>
                <td><Change paisa={total} /></td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </section>
  )
}

function Cell({ heir, showAmounts }) {
  if (!heir || heir.share.numerator === 0) {
    return <span className={styles.none}>{heir ? 'Excluded' : 'Not entered'}</span>
  }
  return (
    <>
      <span className={`${styles.fraction} num`}>{heir.share.fraction}</span>
      {showAmounts && <span className={`${styles.amount} num`}>{formatRupees(heir.amount)}</span>}
    </>
  )
}

function Change({ paisa }) {
  if (paisa === 0n) {
    return (
      <span className={`${styles.change} ${styles.same}`}>
        <Equal aria-hidden="true" size={14} /> No change
      </span>
    )
  }
  const Icon = paisa > 0n ? ArrowUp : ArrowDown
  return (
    <span className={`${styles.change} ${paisa > 0n ? styles.up : styles.down} num`}>
      <Icon aria-hidden="true" size={14} /> {formatPaisaChange(paisa)}
    </span>
  )
}
