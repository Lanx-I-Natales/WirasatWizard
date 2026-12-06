import { HeartHandshake, ReceiptText, ScrollText, UsersRound } from 'lucide-react'
import { Reveal } from '../ui/Reveal.jsx'
import { SectionHeading } from './SectionHeading.jsx'
import styles from './HowItWorks.module.css'

// The order the engine settles an estate in (engine/inference.py, "money" stage, then the shares).
const STEPS = [
  {
    icon: HeartHandshake,
    title: 'Funeral costs',
    text: 'Paid first, from the whole estate.',
    width: 6,
  },
  {
    icon: ReceiptText,
    title: 'Debts',
    text: 'Paid next. Debts always come before any bequest.',
    width: 14,
  },
  {
    icon: ScrollText,
    title: 'The will',
    text: 'Bequests to non-heirs, capped at one third of what remains. A bequest to an heir is flagged and not applied.',
    width: 18,
  },
  {
    icon: UsersRound,
    title: 'The heirs',
    text: 'Fixed shares first, then residuaries. Nearer relatives exclude farther ones, and Awl or Radd balance the total.',
    width: 62,
  },
]

/** Light band: the order of settlement, drawn as an estate that is paid out from left to right. */
export function HowItWorks() {
  return (
    <section className={styles.section} aria-labelledby="how-title" id="how" data-print="hide">
      <div className={styles.inner}>
        <SectionHeading
          id="how-title"
          eyebrow="How it works"
          title={<>An estate is settled <em>in a fixed order.</em></>}
          lead="The engine follows the same sequence a scholar would, and records each step so you can read it back."
        />

        <Reveal className={styles.estate} variant="fade" aria-hidden="true">
          {STEPS.map((step, i) => (
            <span key={step.title} className={styles.slice} style={{ '--w': step.width, '--i': i }}>
              <span className={`${styles.sliceIndex} num`}>0{i + 1}</span>
            </span>
          ))}
        </Reveal>
        <p className={styles.estateNote} aria-hidden="true">Illustration only. Proportions differ in every case.</p>

        <ol className={styles.steps}>
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <Reveal as="li" key={title} index={i} className={styles.step}>
              <span className={`${styles.number} num`} aria-hidden="true">0{i + 1}</span>
              <span className={styles.icon} aria-hidden="true">
                <Icon size={22} strokeWidth={1.5} />
              </span>
              <h3 className={styles.stepTitle}>{title}</h3>
              <p className={styles.stepText}>{text}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  )
}
