import styles from './StateMessage.module.css'

/** A centred message for empty and error states, with an optional action. */
export function StateMessage({ icon: Icon, tone = 'neutral', title, children, action }) {
  return (
    <div className={`${styles.message} ${styles[tone]}`} role={tone === 'danger' ? 'alert' : undefined}>
      {Icon && (
        <span className={styles.icon} aria-hidden="true">
          <Icon size={22} strokeWidth={1.75} />
        </span>
      )}
      <h3 className={styles.title}>{title}</h3>
      {children && <div className={styles.body}>{children}</div>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  )
}
