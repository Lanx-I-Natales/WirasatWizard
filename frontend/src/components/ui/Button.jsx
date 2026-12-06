import styles from './Button.module.css'

/**
 * The one button used everywhere.
 * variant: 'primary' (main action) | 'secondary' (outlined) | 'ghost' (quiet)
 *          | 'gold' (call to action on ink) | 'onInk' (outlined, on ink)
 * size: 'sm' | 'md' | 'lg'; iconEnd: icon shown after the label (arrows)
 * icon: a lucide-react icon component, shown before the label
 */
export function Button({ variant = 'primary', size = 'md', icon: Icon, iconEnd: IconEnd, children, className = '', ...rest }) {
  return (
    <button
      type="button"
      className={`${styles.button} ${styles[variant]} ${styles[size]} ${className}`}
      {...rest}
    >
      {Icon && <Icon aria-hidden="true" size={size === 'sm' ? 16 : 18} strokeWidth={1.75} />}
      <span>{children}</span>
      {IconEnd && <IconEnd aria-hidden="true" size={size === 'sm' ? 16 : 18} strokeWidth={1.75} />}
    </button>
  )
}
