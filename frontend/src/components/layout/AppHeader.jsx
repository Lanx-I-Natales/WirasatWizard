import { useEffect, useState } from 'react'
import { ArrowRight, Menu, X } from 'lucide-react'
import { usePageScroll } from '../../hooks/usePageScroll.js'
import { BrandMark } from '../ui/BrandMark.jsx'
import { NAV_LINKS } from './navLinks.js'
import styles from './AppHeader.module.css'

const STATUS_TEXT = {
  loading: 'Connecting',
  ready: 'Engine online',
  error: 'Engine offline',
}

/**
 * Fixed navigation. Transparent over the hero, then a dark glass bar once the page scrolls.
 * The link for the section in view is marked as current. Below 900px the links move into a sheet.
 */
export function AppHeader({ status, version }) {
  const { scrolled, active } = usePageScroll(NAV_LINKS.map((l) => l.id))
  const [open, setOpen] = useState(false)

  // Escape closes the sheet; the page behind does not scroll while it is open.
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open])

  return (
    <header className={`${styles.header} ${scrolled || open ? styles.solid : ''}`} data-print="hide">
      <div className={styles.inner}>
        <a href="#top" className={styles.brand} aria-label="WirasatWizard, back to top">
          <BrandMark size={36} />
          <span className={styles.wordmark}>
            <span className={styles.name}>WirasatWizard</span>
            <span className={styles.tagline}>Faraid expert system</span>
          </span>
        </a>

        <nav className={styles.nav} aria-label="Main">
          <ul className={styles.links}>
            {NAV_LINKS.map((link) => (
              <li key={link.id}>
                <a
                  href={`#${link.id}`}
                  className={styles.link}
                  aria-current={active === link.id ? 'location' : undefined}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.end}>
          <p className={`${styles.status} ${styles[status]}`} role="status" title={version ? `Engine v${version}` : undefined}>
            <span className={styles.dot} aria-hidden="true" />
            <span className={styles.statusText}>{STATUS_TEXT[status]}</span>
            {status === 'ready' && version && <span className={styles.version}>v{version}</span>}
          </p>
          <a href="#workspace" className={styles.cta}>
            Open calculator
            <ArrowRight aria-hidden="true" size={16} />
          </a>
          <button
            type="button"
            className={styles.menuButton}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div id="mobile-menu" className={styles.sheet} data-open={open || undefined} inert={!open}>
        <ul>
          {NAV_LINKS.map((link, i) => (
            <li key={link.id} style={{ '--i': i }}>
              <a href={`#${link.id}`} onClick={() => setOpen(false)} aria-current={active === link.id ? 'location' : undefined}>
                <span className={`${styles.sheetIndex} num`}>0{i + 1}</span>
                {link.label}
                <ArrowRight aria-hidden="true" size={18} />
              </a>
            </li>
          ))}
        </ul>
        <p className={styles.sheetNote}>
          An educational tool. Confirm any result with a qualified scholar before dividing an estate.
        </p>
      </div>
    </header>
  )
}
