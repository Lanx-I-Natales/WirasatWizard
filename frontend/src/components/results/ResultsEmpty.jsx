import { ChartPie } from 'lucide-react'
import { Rosette } from '../ui/Rosette.jsx'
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
      <div className={styles.visual} aria-hidden="true">
        <Rosette className={styles.rosette} size={220} draw strokeWidth={0.35} />
        <span className={styles.core}>
          <ChartPie size={26} strokeWidth={1.4} />
        </span>
      </div>

      <h3 className={styles.title}>Your distribution will appear here</h3>
      <p className={styles.text}>Results update as you enter details, so you can explore different situations freely.</p>

      <ol className={styles.steps}>
        {STEPS.map((step, i) => (
          <li key={step.title} className={`${styles.step} enter`} style={{ '--i': i + 2 }}>
            <span className={`${styles.stepNumber} num`}>0{i + 1}</span>
            <strong>{step.title}</strong>
            <span className={styles.stepText}>{step.text}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
