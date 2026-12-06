import { Star } from 'lucide-react'
import styles from './FamilyMap.module.css'

// Where each heir group sits around the deceased. Layout only: nothing here affects a share.
const TIER_OF_GROUP = {
  parents: 'above',
  spouse: 'beside',
  siblings: 'side',
  children: 'below',
  extended: 'wider',
}

/**
 * The family drawn around the deceased: parents above, children below, spouse and siblings
 * at the sides, wider family at the foot. Each relative shows the engine's share or "excluded".
 * Selecting one scrolls to its explanation card.
 * heirs: API heirs; colorOf: key -> colour used for the same heir in the bar and cards.
 */
export function FamilyMap({ heirs, colorOf, groupOf }) {
  const tiers = { above: [], side: [], beside: [], below: [], wider: [] }
  for (const heir of heirs) {
    // Grandchildren through a predeceased parent (MFLO s.4) are not in the catalogue: they sit with the children.
    const tier = heir.via_mflo ? 'below' : TIER_OF_GROUP[groupOf(heir.key)] ?? 'wider'
    tiers[tier].push(heir)
  }

  const show = (key) => {
    const card = document.getElementById(`heir-${key}`)
    if (!card) return
    card.scrollIntoView({ behavior: 'smooth', block: 'center' })
    card.setAttribute('data-flash', '')
    setTimeout(() => card.removeAttribute('data-flash'), 1400)
  }

  const node = (heir, i) => {
    const excluded = heir.share.numerator === 0
    const color = colorOf(heir.key)
    return (
      <li key={heir.key} className="enter" style={{ '--i': i }}>
        <button
          type="button"
          className={`${styles.node} ${excluded ? styles.excluded : ''}`}
          onClick={() => show(heir.key)}
          aria-label={`${heir.label}${heir.count > 1 ? `, ${heir.count}` : ''}: ${excluded ? 'excluded' : heir.share.fraction}. Show details`}
        >
          {color && <span className={styles.dot} style={{ background: color }} aria-hidden="true" />}
          <span className={styles.name}>
            {heir.label}
            {heir.count > 1 && <span className={styles.count}> ×{heir.count}</span>}
          </span>
          <span className={`${styles.share} num`}>
            {excluded ? 'Excluded' : heir.share.fraction === '1' ? 'All' : heir.share.fraction}
          </span>
        </button>
      </li>
    )
  }

  const row = (list, label, start) =>
    list.length > 0 && (
      <div className={styles.tier}>
        <p className={styles.tierLabel}>{label}</p>
        <ul className={styles.nodes}>{list.map((h, i) => node(h, start + i))}</ul>
      </div>
    )

  return (
    <div className={styles.map}>
      <span className={styles.spine} aria-hidden="true" />
      {row(tiers.above, 'Parents and grandparents', 0)}

      <div className={styles.middle}>
        <ul className={`${styles.nodes} ${styles.left}`}>{tiers.side.map((h, i) => node(h, 2 + i))}</ul>
        <div className={styles.deceased}>
          <span className={styles.deceasedMark} aria-hidden="true">
            <Star size={16} strokeWidth={1.5} />
          </span>
          The deceased
        </div>
        <ul className={`${styles.nodes} ${styles.right}`}>{tiers.beside.map((h, i) => node(h, 2 + i))}</ul>
      </div>

      {row(tiers.below, 'Children and grandchildren', 4)}
      {row(tiers.wider, 'Wider family', 6)}
    </div>
  )
}
