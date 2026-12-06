import { BookOpenText, LoaderCircle, ServerOff } from 'lucide-react'
import { useSample } from '../../hooks/useSample.js'
import { formatRupees } from '../../utils/format.js'
import { seriesColor } from '../results/colors.js'
import styles from './HeroInstrument.module.css'

const whole = (amount) => formatRupees(amount).replace(/\.00$/, '')

const R = 42 // ring radius in viewBox units (100 x 100)
const GAP = 0.9 // gap between arcs, in percent of the ring

/**
 * The hero's focal point: the sample family's estate divided by the engine, drawn as a ring.
 * Every number on it comes from a real /api/distribute call; nothing here is computed or invented.
 */
export function HeroInstrument({ backend }) {
  const sample = useSample(backend.status === 'ready' ? backend.meta : null)
  const failed = backend.status === 'error' || sample.status === 'error'

  return (
    <figure className={`${styles.instrument} enter`} style={{ '--i': 4 }} aria-labelledby="instrument-caption">
      <div className={styles.frame}>
        <div className={styles.head}>
          <span className={styles.live}>
            <span className={styles.liveDot} aria-hidden="true" />
            {failed ? 'Engine offline' : 'Live from the engine'}
          </span>
          <span className={styles.mode}>{sample.data?.mode_label ?? 'Faraid'}</span>
        </div>

        {sample.status === 'ready' ? (
          <Ring data={sample.data} />
        ) : (
          <div className={styles.placeholder}>
            <div className={styles.ghostRing} aria-hidden="true" />
            <p>
              {failed ? (
                <>
                  <ServerOff aria-hidden="true" size={16} /> Start the API to see a live example.
                </>
              ) : (
                <>
                  <LoaderCircle aria-hidden="true" size={16} className={styles.spinner} /> Asking the engine…
                </>
              )}
            </p>
          </div>
        )}

        <figcaption id="instrument-caption" className={styles.caption}>
          {sample.data
            ? `A sample family. Estate ${whole(sample.data.estate)}, less ${whole(sample.data.funeral)} funeral costs and ${whole(sample.data.debts)} debts.`
            : 'A sample family, divided by the engine.'}
        </figcaption>
      </div>

      {sample.status === 'ready' && <Citations data={sample.data} />}
    </figure>
  )
}

function Ring({ data }) {
  const heirs = data.heirs.filter((h) => h.share.numerator > 0)
  // Where each arc begins: the sum of the API percents before it (geometry only).
  const arcs = heirs.map((heir, i) => ({
    heir,
    color: seriesColor(i),
    start: heirs.slice(0, i).reduce((sum, h) => sum + h.share.percent, 0),
    length: heir.share.percent,
  }))

  return (
    <div className={styles.body}>
      <div className={styles.ringWrap}>
        <svg viewBox="0 0 100 100" className={styles.ring} role="img" aria-label="Share of each heir in the sample family">
          <circle cx="50" cy="50" r={R} className={styles.track} />
          {arcs.map(({ heir, color, start: s, length }, i) => (
            <circle
              key={heir.key}
              cx="50"
              cy="50"
              r={R}
              pathLength="100"
              className={styles.arc}
              stroke={color}
              style={{
                '--len': Math.max(length - GAP, 0.2),
                strokeDashoffset: -s,
                animationDelay: `${500 + i * 160}ms`,
              }}
            />
          ))}
        </svg>
        <div className={styles.center}>
          <span className={styles.centerLabel}>Shared among heirs</span>
          <span className={`${styles.centerValue} num`}>{whole(data.distributable)}</span>
        </div>
      </div>

      <ul className={styles.legend}>
        {arcs.map(({ heir, color }, i) => (
          <li key={heir.key} style={{ '--i': i, animationDelay: `${700 + i * 120}ms` }}>
            <span className={styles.swatch} style={{ background: color }} aria-hidden="true" />
            <span className={styles.who}>
              {heir.label}
              {heir.count > 1 && <span className={styles.times}> ×{heir.count}</span>}
            </span>
            <span className={`${styles.fraction} num`}>{heir.share.fraction}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Two of the engine's own reasons, floating beside the ring. */
function Citations({ data }) {
  const pick = ['son', 'wife']
    .map((key) => data.heirs.find((h) => h.key === key))
    .filter((h) => h && h.reasons.length > 0)
  return (
    <div className={styles.citations} aria-hidden="true">
      {pick.map((heir, i) => (
        <div key={heir.key} className={`${styles.citation} ${styles[`citation${i}`]}`}>
          <span className={styles.citationSource}>
            <BookOpenText size={13} /> {heir.reasons[0].source}
          </span>
          <span className={styles.citationText}>{heir.reasons[0].text}</span>
        </div>
      ))}
    </div>
  )
}
