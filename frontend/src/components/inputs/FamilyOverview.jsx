import { ChevronRight } from 'lucide-react'
import styles from './FamilyOverview.module.css'

/**
 * Stage 2 preview of the input groups, built from the API's catalog (/api/meta).
 * In Stage 3 each row becomes an expandable section with real inputs.
 */
export function FamilyOverview({ meta }) {
  const groups = meta.groups.map((group) => ({
    ...group,
    relations: meta.heir_types.filter((h) => h.group === group.key),
  }))

  return (
    <div className={styles.wrap}>
      <ol className={styles.groups}>
        {groups.map((group) => (
          <li key={group.key} className={styles.group}>
            <div className={styles.text}>
              <span className={styles.label}>{group.label}</span>
              <span className={styles.relations}>
                {group.relations.map((r) => r.label.replace(/\s*\(.*\)$/, '')).join(' · ')}
              </span>
            </div>
            <span className={`${styles.count} num`}>{group.relations.length}</span>
            <ChevronRight aria-hidden="true" size={18} className={styles.chevron} />
          </li>
        ))}
      </ol>
      <p className={styles.footnote}>
        <span className="num">{meta.heir_types.length}</span> relation types across{' '}
        <span className="num">{meta.groups.length}</span> groups, loaded from the engine.
      </p>
    </div>
  )
}

/** Matching skeleton while the catalog loads. */
export function FamilyOverviewSkeleton() {
  return (
    <div className={styles.wrap} aria-busy="true" aria-label="Loading">
      {[72, 88, 64, 80, 70].map((w, i) => (
        <div key={i} className={styles.skeletonRow}>
          <span className="skeleton" style={{ width: `${w}%`, height: 14 }} />
          <span className="skeleton" style={{ width: `${w - 25}%`, height: 10, marginTop: 8 }} />
        </div>
      ))}
    </div>
  )
}