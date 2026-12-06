import { useId, useState } from 'react'
import { ChevronDown, Minus, Plus } from 'lucide-react'
import styles from './Fields.module.css'

/** Rupee amount. Accepts commas while typing; the parent decides what is valid. */
export function MoneyField({ label, hint, value, error, onChange, onBlur }) {
  const id = useId()
  const noteId = `${id}-note`
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
        <span className="visually-hidden"> in rupees</span>
      </label>
      <div className={`${styles.money} ${error ? styles.invalid : ''}`}>
        <span className={styles.prefix} aria-hidden="true">Rs</span>
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0"
          className="num"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? noteId : undefined}
        />
      </div>
      {(error || hint) && (
        <p id={noteId} className={error ? styles.error : styles.hint}>
          {error || hint}
        </p>
      )}
    </div>
  )
}

/** Plain text input (used for optional names). */
export function TextField({ label, value, onChange, placeholder, maxLength }) {
  const id = useId()
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>{label}</label>
      <input
        id={id}
        type="text"
        className={styles.text}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}

/** Whole-number counter with - and + buttons. Typing and arrow keys also work. */
export function Stepper({ label, value, max, min = 0, onChange, describedBy }) {
  const set = (n) => onChange(Math.min(max, Math.max(min, n)))
  return (
    <div className={styles.stepper}>
      <button
        type="button"
        className={styles.stepButton}
        onClick={() => set(value - 1)}
        disabled={value <= min}
        aria-label={`Decrease ${label}`}
      >
        <Minus aria-hidden="true" size={16} />
      </button>
      <input
        type="text"
        inputMode="numeric"
        className={`${styles.stepValue} num`}
        value={value}
        aria-label={label}
        aria-describedby={describedBy}
        onFocus={(e) => e.target.select()}
        onChange={(e) => set(parseInt(e.target.value.replace(/\D/g, '') || '0', 10))}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp') { e.preventDefault(); set(value + 1) }
          if (e.key === 'ArrowDown') { e.preventDefault(); set(value - 1) }
        }}
      />
      <button
        type="button"
        className={styles.stepButton}
        onClick={() => set(value + 1)}
        disabled={value >= max}
        aria-label={`Increase ${label}`}
      >
        <Plus aria-hidden="true" size={16} />
      </button>
    </div>
  )
}

/** One relation: its name and hint on the left, a counter on the right. */
export function CountRow({ label, hint, value, max, onChange }) {
  const hintId = useId()
  return (
    <div className={`${styles.countRow} ${value > 0 ? styles.countRowActive : ''}`}>
      <div className={styles.countText}>
        <span className={styles.countLabel}>{label}</span>
        {hint && <span id={hintId} className={styles.countHint}>{hint}</span>}
      </div>
      <Stepper label={label} value={value} max={max} onChange={onChange} describedBy={hint ? hintId : undefined} />
    </div>
  )
}

/** A row of mutually exclusive choices (radio buttons styled as a segmented control). */
export function Segmented({ label, options, value, onChange, hideLabel = false }) {
  const name = useId()
  const index = Math.max(0, options.findIndex((o) => o.value === value))
  return (
    <fieldset className={styles.segmentedField}>
      <legend className={hideLabel ? 'visually-hidden' : styles.label}>{label}</legend>
      <div className={styles.segmented} style={{ '--n': options.length, '--k': index }}>
        <span className={styles.indicator} aria-hidden="true" />
        {options.map((option) => (
          <label key={option.value} className={styles.segment}>
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** A section that opens and closes, with a short summary shown while closed. */
export function Disclosure({ title, summary, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen)
  const bodyId = useId()
  return (
    <div className={`${styles.disclosure} ${open ? styles.disclosureOpen : ''}`}>
      <h4 className={styles.disclosureHeading}>
        <button
          type="button"
          className={styles.disclosureButton}
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => setOpen((o) => !o)}
        >
          <span className={styles.disclosureTitle}>{title}</span>
          {summary && <span className={`${styles.badge} num`}>{summary}</span>}
          <ChevronDown aria-hidden="true" size={18} className={styles.chevron} />
        </button>
      </h4>
      {/* Always rendered so it can animate open; inert keeps closed content out of tab order and screen readers. */}
      <div id={bodyId} className={styles.disclosurePanel} inert={!open}>
        <div className={styles.disclosureInner}>
          <div className={styles.disclosureBody}>{children}</div>
        </div>
      </div>
    </div>
  )
}
