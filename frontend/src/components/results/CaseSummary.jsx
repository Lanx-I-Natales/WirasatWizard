import { useEffect, useState } from 'react'
import { describeCase } from '../../utils/report.js'
import styles from './CaseSummary.module.css'

/** The case inputs, shown only on paper so a printout stands on its own. */
export function CaseSummary({ request, meta }) {
  const { modeLabel, money, family, predeceased } = describeCase(request, meta)
  // Stamped when the print dialog opens, so the date on paper is the date it was printed.
  const [printedAt, setPrintedAt] = useState(() => new Date().toLocaleString())
  useEffect(() => {
    const stamp = () => setPrintedAt(new Date().toLocaleString())
    window.addEventListener('beforeprint', stamp)
    return () => window.removeEventListener('beforeprint', stamp)
  }, [])
  return (
    <section className={styles.summary} data-print="only" aria-hidden="true">
      <p className={styles.kicker}>WirasatWizard · Inheritance distribution</p>
      <p className={styles.date}>Printed {printedAt}</p>
      <dl className={styles.grid}>
        <div><dt>Rules</dt><dd>{modeLabel}</dd></div>
        {money.map((m) => <div key={m.label}><dt>{m.label}</dt><dd>{m.value}</dd></div>)}
        {family.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}
        {predeceased.map((p) => <div key={p.label}><dt>{p.label}</dt><dd>{p.value}</dd></div>)}
      </dl>
    </section>
  )
}
