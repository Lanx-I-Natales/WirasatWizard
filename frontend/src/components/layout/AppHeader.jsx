import { BrandMark } from '../ui/BrandMark.jsx'
import styles from './AppHeader.module.css'

const STATUS_TEXT = {
  loading: 'Connecting to engine',
  ready: 'Engine online',
  error: 'Engine offline',
}

/** Top bar: brand on the left, live backend status on the right. */
export function AppHeader({ status, version }) {
  return (
    <header className={styles.header} data-print="hide">
      <div className={styles.inner}>
        <a href="/" className={styles.brand} aria-label="WirasatWizard home">
          <BrandMark size={34} />
          <span className={styles.wordmark}>
            <span className={styles.name}>WirasatWizard</span>
            <span className={styles.tagline}>Islamic inheritance, explained</span>
          </span>
        </a>

        <p className={`${styles.status} ${styles[status]}`} role="status">
          <span className={styles.dot} aria-hidden="true" />
          {STATUS_TEXT[status]}
          {status === 'ready' && version && <span className={styles.version}>v{version}</span>}
        </p>
      </div>
    </header>
  )
}
