import { Info, Plus, Trash2 } from 'lucide-react'
import { PREDECEASED_MODE } from '../../hooks/useCaseState.js'
import { tidyAmount } from '../../utils/format.js'
import { Button } from '../ui/Button.jsx'
import { CountRow, Disclosure, MoneyField, Segmented, TextField } from './Fields.jsx'
import styles from './CaseForm.module.css'

const MONEY = [
  { field: 'estate', label: 'Total estate', hint: 'Everything the deceased owned: property, savings, business share.' },
  { field: 'funeral', label: 'Funeral costs', hint: 'Paid first.' },
  { field: 'debts', label: 'Debts', hint: 'Paid after funeral costs.' },
  { field: 'will', label: 'Will to non-heirs', hint: 'Applied up to one third of what remains after funeral costs and debts.' },
  { field: 'willToHeir', label: 'Bequest to an heir', hint: 'Not applied: it needs the consent of the other heirs after the death.' },
]

const SPOUSE_OPTIONS = [
  { value: 'none', label: 'None' },
  { value: 'husband', label: 'Husband' },
  { value: 'wife', label: 'Wife or wives' },
]

/** All inputs for one case. Every change goes through `dispatch` (see hooks/useCaseState.js). */
export function CaseForm({ meta, state, dispatch, view }) {
  const visibleIn = (h) => !h.hidden_in_modes.includes(state.mode)
  const spouse = state.heirs.husband ? 'husband' : state.heirs.wife ? 'wife' : 'none'
  const wives = meta.heir_types.find((h) => h.key === 'wife')
  const labelOf = (key) => meta.heir_types.find((h) => h.key === key)?.label ?? key

  return (
    <div className={styles.form}>
      {/* ---- 1. Rules ---- */}
      <fieldset className={styles.section}>
        <legend className={styles.sectionTitle}>Rules to apply</legend>
        <div className={styles.modes}>
          {meta.modes.map((mode) => (
            <label key={mode.key} className={styles.mode}>
              <input
                type="radio"
                name="mode"
                value={mode.key}
                checked={state.mode === mode.key}
                onChange={() => dispatch({ type: 'mode', mode: mode.key })}
              />
              <span className={styles.modeText}>
                <span className={styles.modeLabel}>{mode.label}</span>
                <span className={styles.modeDescription}>{mode.description}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* ---- 2. Estate ---- */}
      <section className={styles.section} aria-labelledby="estate-title">
        <h3 id="estate-title" className={styles.sectionTitle}>Estate</h3>
        <div className={styles.moneyGrid}>
          {MONEY.map(({ field, label, hint }) => (
            <div key={field} className={field === 'estate' ? styles.wide : undefined}>
              <MoneyField
                label={label}
                hint={hint}
                value={state.money[field]}
                error={view.errors[field]}
                onChange={(value) => dispatch({ type: 'money', field, value })}
                onBlur={() => dispatch({ type: 'money', field, value: tidyAmount(state.money[field]) })}
              />
            </div>
          ))}
        </div>
      </section>

      {/* ---- 3. Family ---- */}
      <section className={styles.section} aria-labelledby="family-title">
        <h3 id="family-title" className={styles.sectionTitle}>Surviving family</h3>
        <p className={styles.sectionHint}>Count only relatives who were alive when the deceased died.</p>

        <div className={styles.spouse}>
          <Segmented
            label="Spouse"
            options={SPOUSE_OPTIONS}
            value={spouse}
            onChange={(kind) => dispatch({ type: 'spouse', kind })}
          />
          {spouse === 'wife' && (
            <CountRow
              label="Number of wives"
              hint={wives.hint}
              value={state.heirs.wife}
              max={wives.max}
              onChange={(count) => dispatch({ type: 'heir', key: 'wife', count: Math.max(1, count) })}
            />
          )}
          {view.onlySpouse && (
            <label className={styles.check}>
              <input
                type="checkbox"
                checked={state.spouseTakesRemainder}
                onChange={(e) => dispatch({ type: 'spouseRemainder', value: e.target.checked })}
              />
              <span>
                <span className={styles.checkLabel}>Give the remainder to the spouse</span>
                <span className={styles.checkHint}>
                  Only a spouse survives, so part of the estate is left after their fixed share. Many later
                  Hanafi jurists return it to the spouse. If left unticked, it is shown as not allocated.
                </span>
              </span>
            </label>
          )}
        </div>

        <div className={styles.groups}>
          {meta.groups
            .filter((g) => g.key !== 'spouse')
            .map((group) => {
              const types = meta.heir_types.filter((h) => h.group === group.key && visibleIn(h))
              const isChildren = group.key === 'children'
              const predeceased = isChildren && state.mode === PREDECEASED_MODE ? state.predeceased : []
              const total = types.reduce((n, h) => n + (state.heirs[h.key] ?? 0), 0) + predeceased.length
              const ignored = isChildren ? view.ignoredHeirs : []

              return (
                <Disclosure
                  key={group.key}
                  title={group.label}
                  summary={total > 0 ? `${total} added` : null}
                  defaultOpen={isChildren}
                >
                  {types.map((h) => (
                    <CountRow
                      key={h.key}
                      label={h.label}
                      hint={h.hint}
                      value={state.heirs[h.key] ?? 0}
                      max={h.max}
                      onChange={(count) => dispatch({ type: 'heir', key: h.key, count })}
                    />
                  ))}

                  {ignored.length > 0 && (
                    <p className={styles.notice}>
                      <Info aria-hidden="true" size={16} />
                      <span>
                        {ignored.map(labelOf).join(' and ')} entered under pure Hanafi rules are not used here.
                        Under Pakistan law, add grandchildren below with the parent who died first.
                      </span>
                    </p>
                  )}
                  {isChildren && view.ignoredPredeceased > 0 && (
                    <p className={styles.notice}>
                      <Info aria-hidden="true" size={16} />
                      <span>
                        {view.ignoredPredeceased} child(ren) who died first are only used under Pakistan law
                        (MFLO s.4). Under pure Hanafi rules, enter their children as son's son or son's daughter.
                      </span>
                    </p>
                  )}
                  {isChildren && state.mode === PREDECEASED_MODE && (
                    <PredeceasedList rows={state.predeceased} dispatch={dispatch} />
                  )}
                </Disclosure>
              )
            })}
        </div>
      </section>
    </div>
  )
}

/** Sons and daughters who died before the deceased, leaving children (MFLO 1961 s.4). */
function PredeceasedList({ rows, dispatch }) {
  const update = (id, patch) => dispatch({ type: 'updatePredeceased', id, patch })
  return (
    <div className={styles.predeceased}>
      <p className={styles.subheading}>Children who died before the deceased</p>
      <p className={styles.checkHint}>
        Under MFLO 1961 s.4, their living children inherit the share the parent would have received.
      </p>

      {rows.map((row, i) => (
        <div key={row.id} className={styles.preCard}>
          <div className={styles.preHeader}>
            <span className={styles.preTitle}>{row.name.trim() || `Child ${i + 1}`}</span>
            <Button
              variant="ghost"
              size="sm"
              icon={Trash2}
              onClick={() => dispatch({ type: 'removePredeceased', id: row.id })}
              aria-label={`Remove ${row.name.trim() || `child ${i + 1}`}`}
            >
              Remove
            </Button>
          </div>
          <div className={styles.preGrid}>
            <Segmented
              label="Was a"
              options={[{ value: 'son', label: 'Son' }, { value: 'daughter', label: 'Daughter' }]}
              value={row.gender}
              onChange={(gender) => update(row.id, { gender })}
            />
            <TextField
              label="Name (optional)"
              value={row.name}
              maxLength={60}
              placeholder="Shown in the results"
              onChange={(name) => update(row.id, { name })}
            />
          </div>
          <CountRow label="Their living sons" value={row.sons} max={50} onChange={(sons) => update(row.id, { sons })} />
          <CountRow
            label="Their living daughters"
            value={row.daughters}
            max={50}
            onChange={(daughters) => update(row.id, { daughters })}
          />
          {row.sons + row.daughters === 0 && (
            <p className={styles.preWarning}>Add at least one living child. Until then this entry is left out.</p>
          )}
        </div>
      ))}

      <Button
        variant="secondary"
        size="sm"
        icon={Plus}
        onClick={() => dispatch({ type: 'addPredeceased' })}
        disabled={rows.length >= 20}
      >
        Add a child who died first
      </Button>
    </div>
  )
}

/** Placeholder shown while the heir catalog loads. */
export function CaseFormSkeleton() {
  return (
    <div className={styles.skeleton} aria-busy="true" aria-label="Loading">
      {[60, 90, 75, 85, 70].map((w, i) => (
        <div key={i}>
          <span className="skeleton" style={{ width: `${w}%`, height: 14 }} />
          <span className="skeleton" style={{ width: '100%', height: 40, marginTop: 8 }} />
        </div>
      ))}
    </div>
  )
}
