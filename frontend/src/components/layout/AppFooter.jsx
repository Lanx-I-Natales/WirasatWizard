import { ShieldCheck } from 'lucide-react'
import styles from './AppFooter.module.css'

// Shown when the backend is unreachable, so the notice is never missing.
const FALLBACK_DISCLAIMER =
  'WirasatWizard is an educational tool. Confirm any result with a qualified scholar (Mufti) or a court.'

/** The scholar notice and product details. Always visible at the end of the page. */
export function AppFooter({ disclaimer, version }) {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <aside className={styles.notice} aria-label="Important notice">
          <ShieldCheck aria-hidden="true" size={22} strokeWidth={1.75} className={styles.noticeIcon} />
          <div>
            <h2 className={styles.noticeTitle}>A guide for understanding, not a fatwa</h2>
            <p className={styles.noticeText}>{disclaimer ?? FALLBACK_DISCLAIMER}</p>
          </div>
        </aside>
        <p className={styles.meta}>
          WirasatWizard{version ? ` · engine v${version}` : ''} · Hanafi school
        </p>
      </div>
    </footer>
  )
}
