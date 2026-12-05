import { formatRupees } from '../../utils/format.js'
import styles from './Timeline.module.css'

// What each kind of engine step means, in plain words.
const STAGES = {
  mflo: { title: 'Children who died first', text: 'Under MFLO 1961 s.4 they are counted as alive, and their children take their place.' },
  money: { title: 'Estate prepared', text: 'Funeral costs and debts are paid first, then the will, up to one third.' },
  block: { title: 'Exclusion (hajb)', text: 'Closer relatives exclude more distant ones.' },
  fixed: { title: 'Fixed shares (furud)', text: 'Heirs with shares fixed in the Quran are given them first.' },
  residuary: { title: 'Residuaries (asaba)', text: 'What remains goes to the residuary heirs.' },
  awl: { title: 'Awl', text: 'The fixed shares added up to more than the whole, so every share was reduced in proportion.' },
  radd: { title: 'Radd', text: 'A surplus remained, so it was returned to the fixed-share heirs in proportion.' },
  radd_spouse: { title: 'Remainder to the spouse', text: 'With no other heir, the remainder was returned to the spouse, as chosen.' },
  other: { title: 'Further step', text: '' },
}

// Engine lines like "WIFE_1_8: wife = 1/8" or "HAJB_X: full_brother excluded".
const RULE_LINE = /^([A-Z0-9_]+):\s*(\S+)\s*(?:=\s*(.+)|(excluded))$/

/** Groups the engine's trace into steps, in the order the engine ran them. */
function groupSteps(trace) {
  const groups = []
  for (const step of trace) {
    const last = groups.at(-1)
    if (last && last.stage === step.stage) last.lines.push(step.text)
    else groups.push({ stage: step.stage, lines: [step.text] })
  }
  return groups
}

/** The calculation, step by step, from the engine's own trace. */
export function Timeline({ data }) {
  const labelOf = (key) => data.heirs.find((h) => h.key === key)?.label ?? key.replace(/_/g, ' ')

  const renderLine = (line, stage) => {
    if (stage === 'money') {
      return (
        <span className="num">
          {formatRupees(data.estate)} − funeral {formatRupees(data.funeral)} − debts {formatRupees(data.debts)} ={' '}
          {formatRupees(data.net_estate)}. Will applied: {formatRupees(data.will_applied)}. Left for the heirs:{' '}
          <strong>{formatRupees(data.distributable)}</strong>.
        </span>
      )
    }
    const m = RULE_LINE.exec(line)
    if (!m) return <span>{line}</span>
    const [, ruleId, key, value, excluded] = m
    return (
      <span className={styles.rule}>
        <span>
          {labelOf(key)}{' '}
          {excluded ? <em>excluded</em> : <strong className="num">{value}</strong>}
        </span>
        <code className={styles.ruleId}>{ruleId}</code>
      </span>
    )
  }

  return (
    <ol className={styles.timeline}>
      {groupSteps(data.trace).map((group, i) => {
        const info = STAGES[group.stage] ?? STAGES.other
        return (
          <li key={`${group.stage}-${i}`} className={styles.step}>
            <span className={`${styles.marker} num`} aria-hidden="true">{i + 1}</span>
            <div className={styles.body}>
              <h5 className={styles.title}>{info.title}</h5>
              {info.text && <p className={styles.text}>{info.text}</p>}
              <ul className={styles.lines}>
                {group.lines.map((line, j) => <li key={j}>{renderLine(line, group.stage)}</li>)}
              </ul>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
