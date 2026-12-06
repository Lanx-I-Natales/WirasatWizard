import { Ban, BookOpenText, Divide, GitBranch, Layers, UsersRound } from 'lucide-react'
import { Reveal } from '../ui/Reveal.jsx'
import { Rosette } from '../ui/Rosette.jsx'
import { SectionHeading } from './SectionHeading.jsx'
import styles from './EngineSection.module.css'

const SPECIAL_CASES = ['Awl', 'Radd', 'Umariyyatayn', 'Minbariyya', 'Mushtaraka', 'Sisters with daughters']

/**
 * Ink band: what the expert system knows. Counts, groups and rule sets come from /api/meta;
 * the rest restates the scope documented in the repository README.
 */
export function EngineSection({ meta }) {
  const groups = meta?.groups ?? []
  const modes = meta?.modes ?? []

  return (
    <section className={styles.section} aria-labelledby="engine-title" id="engine" data-print="hide">
      <Rosette className={styles.ornament} size={760} />
      <div className={styles.inner}>
        <SectionHeading
          id="engine-title"
          tone="ink"
          eyebrow="The engine"
          title={<>A rule base, not a guess. <em>Every step can be traced.</em></>}
          lead="WirasatWizard is a forward-chaining expert system. The rules are stored as data, fire in a fixed order, and leave a written trace you can check against a textbook."
        />

        <div className={styles.grid}>
          <Reveal className={`${styles.tile} ${styles.wide}`} index={0}>
            <TileHead icon={UsersRound} title="Every close relative" />
            <p className={styles.big}>
              <span className="num">{meta ? meta.heir_types.length : '—'}</span> kinds of heir
            </p>
            <ul className={styles.chips}>
              {groups.map((g) => <li key={g.key}>{g.label}</li>)}
            </ul>
          </Reveal>

          <Reveal className={styles.tile} index={1}>
            <TileHead icon={Ban} title="Blocking (hajb)" />
            <div className={styles.block} aria-label="Example: a son excludes brothers">
              <span className={styles.near}>Son</span>
              <span className={styles.arrow} aria-hidden="true" />
              <span className={styles.far}>Brothers</span>
            </div>
            <p className={styles.text}>
              Nearer heirs exclude farther ones, including Hanafi positions such as the grandfather excluding
              siblings.
            </p>
          </Reveal>

          <Reveal className={styles.tile} index={2}>
            <TileHead icon={Divide} title="Exact arithmetic" />
            <p className={styles.fractionDemo} aria-hidden="true">
              <span>1/8</span>
              <span>13/30</span>
              <span>1/6</span>
            </p>
            <p className={styles.text}>
              Shares are kept as exact fractions throughout. Rupees are rounded once, at the very end.
            </p>
          </Reveal>

          <Reveal className={styles.tile} index={3}>
            <TileHead icon={Layers} title="Special cases" />
            <ul className={styles.chips}>
              {SPECIAL_CASES.map((c) => <li key={c}>{c}</li>)}
            </ul>
            <p className={styles.text}>Recognised automatically and flagged on the result.</p>
          </Reveal>

          <Reveal className={styles.tile} index={4}>
            <TileHead icon={GitBranch} title={`${modes.length || 'Two'} rule sets`} />
            <ul className={styles.modes}>
              {modes.map((m) => (
                <li key={m.key}>
                  <strong>{m.label}</strong>
                  <span>{m.description}</span>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal className={`${styles.tile} ${styles.full}`} index={2}>
            <div>
              <TileHead icon={BookOpenText} title="Reasons with sources" />
              <p className={styles.text}>
                Each share names the rule that produced it and its Quran or legal reference. References that
                still need a scholar&rsquo;s check are marked as such on the result.
              </p>
            </div>
            <blockquote className={styles.quote}>
              “Son is a residuary heir; he takes twice a daughter&rsquo;s share.”
              <cite>Quran 4:11 · as written by the engine</cite>
            </blockquote>
          </Reveal>
        </div>

        <Reveal as="p" className={styles.scope} variant="fade">
          <strong>Not covered yet:</strong> distant relatives (dhawu al-arham), more than one level of
          grandchildren, and missing-person or unborn-child cases.
        </Reveal>
      </div>
    </section>
  )
}

function TileHead({ icon: Icon, title }) {
  return (
    <div className={styles.tileHead}>
      <span className={styles.tileIcon} aria-hidden="true">
        <Icon size={18} strokeWidth={1.6} />
      </span>
      <h3>{title}</h3>
    </div>
  )
}
