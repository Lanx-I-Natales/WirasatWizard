import styles from './ResultsEmpty.module.css'

const STEPS = [
  { title: 'Enter the estate', text: 'Total amount, funeral costs, debts and any will.' },
  { title: 'Add the surviving family', text: 'Spouse, children, parents, siblings and more.' },
  { title: 'Read the reasoning', text: 'Each share, its amount and the rule behind it.' },
]

/** What the results area shows before there is anything to calculate. */
export function ResultsEmpty() {
  return (
    <div className={styles.empty}>
      <div className={styles.preview} aria-hidden="true">
        <div className={styles.bar}>
          <span style={{ flex: 3 }} />
          <span style={{ flex: 13 }} />
          <span style={{ flex: 4 }} />
          <span style={{ flex: 4 }} />
        </div>
        <div className={styles.cards}>
          {[0, 1, 2].map((i) => (
            <div key={i} className={styles.card}>
              <span className={styles.fraction} />
              <span className={styles.line} />
              <span className={`${styles.line} ${styles.short}`} />
            </div>
          ))}
        </div>
      </div>

      <h3 className={styles.title}>Your distribution will appear here</h3>
      <p className={styles.text}>Results update as you enter details, so you can explore different situations freely.</p>

      <ol className={styles.steps}>
        {STEPS.map((step, i) => (
          <li key={step.title} className={styles.step}>
            <span className={`${styles.stepNumber} num`}>{i + 1}</span>
            <span>
              <strong>{step.title}</strong>
              <span className={styles.stepText}>{step.text}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}
