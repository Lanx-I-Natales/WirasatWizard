import { ArrowRight, ArrowUp, ShieldCheck, Sparkles } from 'lucide-react'
import { requestExample } from '../../hooks/useCaseState.js'
import { BrandMark } from '../ui/BrandMark.jsx'
import { Button } from '../ui/Button.jsx'
import { Rosette } from '../ui/Rosette.jsx'
import { Reveal } from '../ui/Reveal.jsx'
import { NAV_LINKS } from './navLinks.js'
import styles from './AppFooter.module.css'

// Shown when the backend is unreachable, so the notice is never missing.
const FALLBACK_DISCLAIMER =
  'WirasatWizard is an educational tool. Confirm any result with a qualified scholar (Mufti) or a court.'

const SOURCES = [
  { label: 'Quran 4:11', href: 'https://quran.com/4/11', note: 'Children and parents' },
  { label: 'Quran 4:12', href: 'https://quran.com/4/12', note: 'Spouses and uterine siblings' },
  { label: 'Quran 4:176', href: 'https://quran.com/4/176', note: 'Full and consanguine siblings' },
  { label: 'MFLO 1961, s.4', note: 'Children of a predeceased child' },
]

const YEAR = new Date().getFullYear()

/** Closing band on deep ink: last call to action, links, sources and the scholar notice. */
export function AppFooter({ disclaimer, version, ready }) {
  return (
    <footer className={styles.footer}>
      <Rosette className={styles.ornament} size={640} />

      <div className={styles.inner}>
        <Reveal className={styles.cta} data-print="hide">
          <h2 className={styles.ctaTitle}>
            Start with the family. <em>The engine does the rest.</em>
          </h2>
          <div className={styles.ctaActions}>
            <a href="#workspace" className={styles.primary}>
              Open the calculator
              <ArrowRight aria-hidden="true" size={18} />
            </a>
            <Button variant="onInk" size="lg" icon={Sparkles} onClick={requestExample} disabled={!ready}>
              Load the example
            </Button>
          </div>
        </Reveal>

        <div className={styles.columns} data-print="hide">
          <div className={styles.about}>
            <div className={styles.brand}>
              <BrandMark size={40} />
              <span>WirasatWizard</span>
            </div>
            <p>
              A rule-based expert system for Islamic inheritance under the Hanafi school, with the option to
              apply Pakistani law. It shows every share as an exact fraction, in rupees, and with its reason.
            </p>
          </div>

          <nav aria-label="Footer">
            <h3 className={styles.colTitle}>Explore</h3>
            <ul className={styles.list}>
              {NAV_LINKS.map((l) => (
                <li key={l.id}><a href={`#${l.id}`}>{l.label}</a></li>
              ))}
            </ul>
          </nav>

          <div>
            <h3 className={styles.colTitle}>Main sources</h3>
            <ul className={styles.list}>
              {SOURCES.map((s) => (
                <li key={s.label}>
                  {s.href ? (
                    <a href={s.href} target="_blank" rel="noreferrer">{s.label}</a>
                  ) : (
                    <span className={styles.plain}>{s.label}</span>
                  )}
                  <span className={styles.note}>{s.note}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <aside className={styles.notice} aria-label="Important notice">
          <ShieldCheck aria-hidden="true" size={24} strokeWidth={1.6} className={styles.noticeIcon} />
          <div>
            <h2 className={styles.noticeTitle}>A guide for understanding, not a fatwa</h2>
            <p className={styles.noticeText}>{disclaimer ?? FALLBACK_DISCLAIMER}</p>
          </div>
        </aside>

        <div className={styles.bottom}>
          <p>
            © {YEAR} WirasatWizard{version ? ` · engine v${version}` : ''} · Hanafi school
          </p>
          <a href="#top" className={styles.top} data-print="hide">
            Back to top <ArrowUp aria-hidden="true" size={14} />
          </a>
        </div>
      </div>
    </footer>
  )
}
