import { CircleAlert, Info, RotateCw, Scale, ServerOff, TriangleAlert } from 'lucide-react'
import { FamilyMap } from './FamilyMap.jsx'
import { formatRupees } from '../../utils/format.js'
import { Button } from '../ui/Button.jsx'
import { StateMessage } from '../ui/StateMessage.jsx'
import { ResultsEmpty } from './ResultsEmpty.jsx'
import { EstateFlow } from './EstateFlow.jsx'
import { ShareBar } from './ShareBar.jsx'
import { HeirCard } from './HeirCard.jsx'
import { Timeline } from './Timeline.jsx'
import { UNALLOCATED_COLOR, seriesColor } from './colors.js'
import styles from './ResultsView.module.css'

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
export function ResultsView({ result, meta, hasEstate, hasInputErrors, actions, comparison, printSummary }) {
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
  return (
    <Distribution
      data={data}
      meta={meta}
      hasEstate={hasEstate}
      updating={status === 'loading'}
      actions={actions}
      comparison={comparison}
      printSummary={printSummary}
    />
  )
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
      <span className="skeleton" style={{ height: 96 }} />
      <span className="skeleton" style={{ height: 14 }} />
      {[0, 1].map((i) => <span key={i} className="skeleton" style={{ height: 120 }} />)}
    </div>
  )
}

function Distribution({ data, meta, hasEstate, updating, actions, comparison, printSummary }) {
  const inheriting = data.heirs.filter((h) => h.share.numerator > 0)
  const excluded = data.heirs.filter((h) => h.share.numerator === 0)
  const hasUnallocated = data.unallocated_share.numerator > 0

  // Colour follows each heir group within this result, in the engine's order.
  const colored = inheriting.map((heir, i) => ({ heir, color: seriesColor(i) }))
  const colorByKey = new Map(colored.map(({ heir, color }) => [heir.key, color]))
  const groupByKey = new Map((meta?.heir_types ?? []).map((h) => [h.key, h.group]))
  const barParts = colored.map(({ heir, color }) => ({
    key: heir.key,
    label: heir.label,
    color,
    fraction: heir.share.fraction,
    percent: heir.share.percent,
    amount: hasEstate ? heir.amount : null,
  }))
  if (hasUnallocated) {
    barParts.push({
      key: 'unallocated',
      label: 'Not allocated',
      color: UNALLOCATED_COLOR,
      fraction: data.unallocated_share.fraction,
      percent: data.unallocated_share.percent,
      amount: hasEstate ? data.unallocated : null,
    })
  }

  return (
    <div className={`${styles.result} ${updating ? styles.updating : ''}`}>
      {printSummary}
      <div className={styles.topline}>
        <span className={styles.mode}>
          <Scale aria-hidden="true" size={16} />
          {data.mode_label}
        </span>
        <span className={styles.status} role="status" data-print="hide">{updating ? 'Updating…' : 'Up to date'}</span>
      </div>
      {actions}

      {hasEstate && (
        <section className={`${styles.hero} enter`} aria-label="Estate summary">
          <div className={styles.heroHead}>
            <p className={styles.heroLabel}>Shared among the heirs</p>
            <p key={data.distributable} className={`${styles.heroValue} num`}>{formatRupees(data.distributable)}</p>
            <p className={styles.heroMeta}>
              {inheriting.length} {inheriting.length === 1 ? 'heir group inherits' : 'heir groups inherit'}
              {excluded.length > 0 && ` · ${excluded.length} excluded`}
            </p>
          </div>
          <EstateFlow data={data} tone="ink" />
        </section>
      )}

      {(data.flags.length > 0 || data.notes.length > 0) && (
        <div className={styles.special}>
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
        </div>
      )}

      {comparison}

      <section aria-labelledby="map-title">
        <h3 id="map-title" className={styles.sectionTitle}>
          The family at a glance
          <span className={styles.sectionHint}>Select a relative to read why</span>
        </h3>
        <FamilyMap heirs={data.heirs} colorOf={(key) => colorByKey.get(key)} groupOf={(key) => groupByKey.get(key)} />
      </section>

      <section aria-labelledby="who-title">
        <h3 id="who-title" className={styles.sectionTitle}>Who receives what</h3>
        <ShareBar parts={barParts} />
        {!hasEstate && <p className={styles.hint}>Enter the total estate to see each share in rupees.</p>}
        <div className={styles.cards}>
          {colored.map(({ heir, color }, i) => (
            <HeirCard key={heir.key} heir={heir} color={color} showAmounts={hasEstate} index={i} />
          ))}
          {hasUnallocated && (
            <article className={styles.unallocated}>
              <span className={styles.swatch} style={{ background: UNALLOCATED_COLOR }} aria-hidden="true" />
              <div>
                <h4>Not allocated: <span className="num">{data.unallocated_share.fraction}</span>
                  {hasEstate && <span className="num"> · {formatRupees(data.unallocated)}</span>}
                </h4>
                <p>No heir entered here is entitled to this part.</p>
              </div>
            </article>
          )}
        </div>
      </section>

      {excluded.length > 0 && (
        <section aria-labelledby="excluded-title">
          <h3 id="excluded-title" className={styles.sectionTitle}>Not inheriting in this case</h3>
          <div className={styles.cards}>
            {excluded.map((heir, i) => <HeirCard key={heir.key} heir={heir} showAmounts={false} index={i} />)}
          </div>
        </section>
      )}

      <section aria-labelledby="steps-title">
        <h3 id="steps-title" className={styles.sectionTitle}>How it was calculated</h3>
        <Timeline data={data} />
      </section>
    </div>
  )
}
