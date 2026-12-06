import { Reveal } from '../ui/Reveal.jsx'
import { SectionHeading } from './SectionHeading.jsx'
import styles from './Glossary.module.css'

// The words the results use. Kept short and plain; the engine's reasons give the detail.
const TERMS = [
  {
    term: 'Faraid',
    native: 'فرائض',
    text: 'The Islamic law of inheritance. Its fixed shares are set out mainly in Surah an-Nisa, verses 11, 12 and 176.',
  },
  {
    term: 'Fixed share',
    native: 'fard',
    text: 'A set fraction, such as 1/2, 1/4, 1/8, 2/3, 1/3 or 1/6, given to particular relatives like a spouse, a parent or a daughter.',
  },
  {
    term: 'Residuary',
    native: 'asaba',
    text: 'A relative who takes what is left after the fixed shares. A son is a residuary, and takes twice a daughter’s share.',
  },
  {
    term: 'Blocking',
    native: 'hajb',
    text: 'A nearer relative excludes a farther one. For example, a son excludes the deceased’s brothers.',
  },
  {
    term: 'Awl',
    native: 'عول',
    text: 'When the fixed shares add up to more than the whole estate, every share is reduced in proportion.',
  },
  {
    term: 'Radd',
    native: 'رد',
    text: 'When fixed shares leave a surplus and no residuary exists, the surplus returns in proportion to the fixed-share heirs other than the spouse.',
  },
  {
    term: 'MFLO 1961, s.4',
    native: 'Pakistan',
    text: 'Pakistani law under which the children of a son or daughter who died before the deceased take that parent’s share.',
  },
]

/** Light band: the terms a reader meets in the results, explained once. */
export function Glossary() {
  return (
    <section className={styles.section} aria-labelledby="glossary-title" id="glossary" data-print="hide">
      <div className={styles.inner}>
        <div className={styles.side}>
          <SectionHeading
            id="glossary-title"
            eyebrow="Glossary"
            title={<>The words behind <em>every share.</em></>}
            lead="The results use a handful of terms from fiqh. Here is what each one means."
          />
        </div>

        <dl className={styles.list}>
          {TERMS.map(({ term, native, text }, i) => (
            <Reveal key={term} className={styles.item} index={i % 3}>
              <dt>
                <span className={styles.term}>{term}</span>
                <span className={styles.native} lang={/[؀-ۿ]/.test(native) ? 'ar' : undefined}>
                  {native}
                </span>
              </dt>
              <dd>{text}</dd>
            </Reveal>
          ))}
        </dl>
      </div>
    </section>
  )
}
