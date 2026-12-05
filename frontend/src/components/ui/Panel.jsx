import styles from './Panel.module.css'

/**
 * A titled card that holds one area of the workspace.
 * icon: lucide-react icon component; eyebrow: small label above the title.
 */
export function Panel({ icon: Icon, eyebrow, title, description, actions, children, className = '', ...rest }) {
  return (
    <section className={`${styles.panel} ${className}`} {...rest}>
      <header className={styles.header}>
        {Icon && (
          <span className={styles.icon} aria-hidden="true">
            <Icon size={20} strokeWidth={1.75} />
          </span>
        )}
        <div className={styles.heading}>
          {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
          <h2 className={styles.title}>{title}</h2>
          {description && <p className={styles.description}>{description}</p>}
        </div>
        {actions && <div className={styles.actions}>{actions}</div>}
      </header>
      <div className={styles.body}>{children}</div>
    </section>
  )
}
