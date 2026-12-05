import { BookOpenText, Divide, Scale } from 'lucide-react'
import styles from './Intro.module.css'

const POINTS = [
  { icon: Divide, text: 'Exact fractions, never rounded shares' },
  { icon: BookOpenText, text: 'Every share explained with its source' },
  { icon: Scale, text: 'Hanafi fiqh, with a Pakistan law (MFLO 1961) option' },
]

/** Opening band: what the tool does, in one glance. */
export function Intro() {
  return (
    <section className={styles.intro} aria-labelledby="intro-title" data-print="hide">
      <div className={styles.inner}>
        <p className={styles.eyebrow}>Faraid · Hanafi school</p>
        <h1 id="intro-title" className={styles.title}>
          See who inherits, <em>how much</em>, and why.
        </h1>
        <p className={styles.lead}>
          Enter the estate and the surviving family. WirasatWizard applies the rules of inheritance step by
          step and shows the reasoning behind every share.
        </p>
        <ul className={styles.points}>
          {POINTS.map(({ icon: Icon, text }) => (
            <li key={text}>
              <Icon aria-hidden="true" size={18} strokeWidth={1.75} />
              {text}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
