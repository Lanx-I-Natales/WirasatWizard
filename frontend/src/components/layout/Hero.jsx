import { ArrowDown, ArrowRight, Sparkles } from 'lucide-react'
import { requestExample } from '../../hooks/useCaseState.js'
import { Button } from '../ui/Button.jsx'
import { Rosette } from '../ui/Rosette.jsx'
import { HeroInstrument } from './HeroInstrument.jsx'
import styles from './Hero.module.css'

/**
 * Opening band on ink. Left: the promise and the two ways in. Right: the engine itself,
 * dividing the sample family's estate live (see HeroInstrument).
 */
export function Hero({ backend }) {
  const heirTypes = backend.meta?.heir_types.length
  const ruleSets = backend.meta?.modes.length
  const ready = backend.status === 'ready'

  return (
    <section id="top" className={styles.hero} aria-labelledby="hero-title" data-print="hide">
      <div className={styles.backdrop} aria-hidden="true">
        <div className={styles.lattice} />
        <Rosette className={styles.rosette} size={920} draw />
        <div className={styles.glow} />
      </div>

      <div className={styles.inner}>
        <div className={styles.copy}>
          <p className={`${styles.eyebrow} enter`} style={{ '--i': 1 }}>
            <span className={styles.rule} aria-hidden="true" />
            Islamic inheritance · Hanafi school
          </p>
          <h1 id="hero-title" className={styles.title}>
            <span className="enter" style={{ '--i': 2 }}>See who inherits,</span>
            <span className="enter" style={{ '--i': 3 }}><em>how much,</em> and why.</span>
          </h1>
          <p className={`${styles.lead} enter`} style={{ '--i': 4 }}>
            Enter the estate and the surviving family. The engine pays funeral costs, debts and the will in
            the order the law sets, divides the rest by the rules of Faraid, and shows the reason and the
            source behind every share.
          </p>
          <div className={`${styles.actions} enter`} style={{ '--i': 5 }}>
            <a href="#workspace" className={styles.primary}>
              Start a calculation
              <ArrowRight aria-hidden="true" size={18} />
            </a>
            <Button variant="onInk" size="lg" icon={Sparkles} onClick={requestExample} disabled={!ready}>
              Try the example family
            </Button>
          </div>

          <dl className={`${styles.facts} enter`} style={{ '--i': 6 }}>
            <div>
              <dt>Relatives covered</dt>
              <dd className="num">{heirTypes ?? '—'}</dd>
            </div>
            <div>
              <dt>Rule sets</dt>
              <dd className="num">{ruleSets ?? '—'}</dd>
            </div>
            <div>
              <dt>Arithmetic</dt>
              <dd>Exact fractions</dd>
            </div>
          </dl>
        </div>

        <HeroInstrument backend={backend} />
      </div>

      <a href="#how" className={styles.scrollCue}>
        <span>How it works</span>
        <ArrowDown aria-hidden="true" size={16} />
      </a>
    </section>
  )
}
