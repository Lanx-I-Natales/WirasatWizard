import { Reveal } from '../ui/Reveal.jsx'
import styles from './SectionHeading.module.css'

/** Eyebrow, large serif title and an optional lead, revealed together. tone: 'paper' | 'ink' */
export function SectionHeading({ id, eyebrow, title, lead, tone = 'paper', align = 'start' }) {
  return (
    <div className={`${styles.heading} ${styles[tone]} ${styles[align]}`}>
      <Reveal as="p" className={styles.eyebrow}>
        <span className={styles.mark} aria-hidden="true" />
        {eyebrow}
      </Reveal>
      <Reveal as="h2" id={id} className={styles.title} index={1}>
        {title}
      </Reveal>
      {lead && (
        <Reveal as="p" className={styles.lead} index={2}>
          {lead}
        </Reveal>
      )}
    </div>
  )
}
