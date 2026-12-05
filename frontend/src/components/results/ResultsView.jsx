import { CircleAlert, Info, RotateCw, Scale, ServerOff, TriangleAlert } from 'lucide-react'
import { formatRupees } from '../../utils/format.js'
import { Button } from '../ui/Button.jsx'
import { StateMessage } from '../ui/StateMessage.jsx'
import { ResultsEmpty } from './ResultsEmpty.jsx'
import styles from './ResultsView.module.css'

const STATUS_LABEL = {
  fixed: 'Fixed share',
  residuary: 'Residuary',
  fixed_residuary: 'Fixed + residuary',
  nothing_left: 'Residuary, nothing left',
  blocked: 'Blocked',
  no_share: 'No share',
}

const FLAG_LABEL = {
  mflo: 'MFLO s.4 applied',
  awl: 'Awl: shares reduced proportionally',
  radd: 'Radd: surplus returned',
  radd_spouse: 'Remainder returned to spouse',
  umariyyatayn: 'Umariyyatayn case',
  will_capped: 'Will capped at one third',
  bequest_to_heir_ignored: 'Bequest to heir not applied',
  insolvent: 'Debts exceed the estate',
  unallocated: 'Part of the estate not allocated',
}

/** The right-hand panel: empty, loading, error or the distribution itself. */
export function ResultsView({ result, hasEstate, hasInputErrors }) {
  const { status, data, error, retry } = result

  if (hasInputErrors) {
    return (
      <StateMessage icon={CircleAlert} title="Check the highlighted amount">
        <p>The distribution updates as soon as every amount is a valid number.</p>
      </StateMessage>
    )
  }
  if (status === 'idle') return <ResultsEmpty />
  if (status === 'error') return <ResultError error={error} retry={retry} />
  if (!data) return <ResultsSkeleton />
  return <Distribution data={data} hasEstate={hasEstate} updating={status === 'loading'} />
}

function ResultError({ error, retry }) {
  if (error.type === 'input') {
    return (
      <StateMessage icon={CircleAlert} title="Check the details">
        <p>{error.message}</p>
      </StateMessage>
    )
  }
  if (error.type === 'engine') {
    return (
      <StateMessage icon={TriangleAlert} tone="danger" title="The engine stopped this calculation">
        <p>{error.message}</p>
      </StateMessage>
    )
  }
  return (
    <StateMessage
      icon={ServerOff}
      tone="danger"
      title="Can't reach the calculation engine"
      action={<Button variant="secondary" icon={RotateCw} onClick={retry}>Try again</Button>}
    >
      <p>{error.message}</p>
    </StateMessage>
  )
}

function ResultsSkeleton() {
  return (
    <div className={styles.skeleton} aria-busy="true" aria-label="Calculating">
      <span className="skeleton" style={{ height: 72 }} />
      {[0, 1, 2].map((i) => <span key={i} className="skeleton" style={{ height: 52 }} />)}
    </div>
  )
}

function Distribution({ data, hasEstate, updating }) {
  const inheriting = data.heirs.filter((h) => h.share.numerator > 0)
  const excluded = data.heirs.filter((h) => h.share.numerator === 0)
  const hasUnallocated = data.unallocated_share.numerator > 0

  return (
    <div className={`${styles.result} ${updating ? styles.updating : ''}`}>
      <div className={styles.topline}>
        <span className={styles.mode}>
          <Scale aria-hidden="true" size={16} />
          {data.mode_label}
        </span>
        <span className={styles.status} role="status">
          {updating ? 'Updating…' : 'Up to date'}
        </span>
      </div>

      {hasEstate && (
        <dl className={styles.summary}>
          <div>
            <dt>After funeral and debts</dt>
            <dd className="num">{formatRupees(data.net_estate)}</dd>
          </div>
          <div>
            <dt>Will applied</dt>
            <dd className="num">{formatRupees(data.will_applied)}</dd>
          </div>
          <div className={styles.highlight}>
            <dt>Shared among heirs</dt>
            <dd className="num">{formatRupees(data.distributable)}</dd>
          </div>
        </dl>
      )}

      {data.flags.length > 0 && (
        <ul className={styles.flags} aria-label="Special rules in this case">
          {data.flags.map((flag) => <li key={flag}>{FLAG_LABEL[flag] ?? flag}</li>)}
        </ul>
      )}

      {data.notes.map((note) => (
        <p key={note} className={styles.note}>
          <Info aria-hidden="true" size={16} />
          <span>{note}</span>
        </p>
      ))}

      <table className={styles.table}>
        <caption className="visually-hidden">Share of each heir</caption>
        <thead>
          <tr>
            <th scope="col">Heir</th>
            <th scope="col" className={styles.right}>Share</th>
            {hasEstate && <th scope="col" className={styles.right}>Amount</th>}
          </tr>
        </thead>
        <tbody>
          {inheriting.map((heir) => <HeirRow key={heir.key} heir={heir} hasEstate={hasEstate} />)}
          {hasUnallocated && (
            <tr className={styles.unallocated}>
              <th scope="row">
                <span className={styles.name}>Not allocated</span>
                <span className={styles.sub}>No heir is entitled to this part.</span>
              </th>
              <td className={styles.right}>
                <span className={`${styles.fraction} num`}>{data.unallocated_share.fraction}</span>
              </td>
              {hasEstate && <td className={`${styles.right} num`}>{formatRupees(data.unallocated)}</td>}
            </tr>
          )}
        </tbody>
      </table>

      {!hasEstate && (
        <p className={styles.hint}>Enter the total estate to see each share in rupees.</p>
      )}

      {excluded.length > 0 && (
        <section className={styles.excluded} aria-labelledby="excluded-title">
          <h4 id="excluded-title">Not inheriting in this case</h4>
          <ul>
            {excluded.map((heir) => (
              <li key={heir.key}>
                <div className={styles.excludedHead}>
                  <span className={styles.name}>
                    {heir.label}
                    {heir.count > 1 && <span className={styles.count}> ×{heir.count}</span>}
                  </span>
                  <span className={`${styles.chip} ${styles[heir.status_kind]}`}>{STATUS_LABEL[heir.status_kind]}</span>
                </div>
                {heir.reasons[0] && <p className={styles.sub}>{heir.reasons[0].text}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function HeirRow({ heir, hasEstate }) {
  const several = heir.count > 1
  const needsCheck = heir.reasons.some((r) => r.needs_verification)
  return (
    <tr>
      <th scope="row">
        <span className={styles.name}>
          {heir.label}
          {several && <span className={styles.count}> ×{heir.count}</span>}
        </span>
        <span className={styles.chips}>
          <span className={`${styles.chip} ${styles[heir.status_kind]}`}>{STATUS_LABEL[heir.status_kind]}</span>
          {heir.via_mflo && <span className={`${styles.chip} ${styles.mflo}`}>MFLO s.4</span>}
          {needsCheck && <span className={`${styles.chip} ${styles.verify}`}>Source to verify</span>}
        </span>
        {heir.reasons.length > 0 && (
          <details className={styles.why}>
            <summary>Why</summary>
            <ul>
              {heir.reasons.map((r, i) => (
                <li key={`${r.rule_id}-${i}`}>
                  {r.text}
                  <span className={styles.source}>{r.source}</span>
                </li>
              ))}
            </ul>
          </details>
        )}
      </th>
      <td className={styles.right}>
        <span className={`${styles.fraction} num`}>{heir.share.fraction === '1' ? 'All' : heir.share.fraction}</span>
        <span className={`${styles.sub} num`}>{heir.share.percent.toFixed(2)}%</span>
        {several && <span className={`${styles.sub} num`}>{heir.per_head.fraction} each</span>}
      </td>
      {hasEstate && (
        <td className={styles.right}>
          <span className={`${styles.amount} num`}>{formatRupees(heir.amount)}</span>
          {several && <span className={`${styles.sub} num`}>{formatRupees(heir.per_head_amount)} each</span>}
        </td>
      )}
    </tr>
  )
}