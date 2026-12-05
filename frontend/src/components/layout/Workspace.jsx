import { useState } from 'react'
import { ChartPie, Users } from 'lucide-react'
import { Panel } from '../ui/Panel.jsx'
import styles from './Workspace.module.css'

/**
 * The two-pane calculator area: inputs on the left, results on the right.
 * Below 960px only one pane shows at a time, chosen with a toggle.
 */
export function Workspace({ inputs, results, resultsCount = null }) {
  const [pane, setPane] = useState('inputs')
  const panes = [
    ['inputs', 'Estate and family'],
    ['results', resultsCount ? `Distribution (${resultsCount})` : 'Distribution'],
  ]

  return (
    <section id="workspace" className={styles.workspace} aria-label="Calculator" tabIndex={-1}>
      <div className={styles.paneSwitch} role="group" aria-label="Show" data-print="hide">
        {panes.map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={pane === key}
            className={styles.paneButton}
            onClick={() => setPane(key)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className={styles.grid} data-pane={pane} data-print="stack">
        <Panel
          className={styles.inputs}
          data-print="hide"
          icon={Users}
          eyebrow="Step 1"
          title="Estate and family"
          description="Who survived the deceased, and what they left behind."
        >
          {inputs}
        </Panel>

        <Panel
          className={styles.results}
          data-print="full"
          icon={ChartPie}
          eyebrow="Step 2"
          title="Distribution"
          description="Each heir's share, amount and the rule behind it."
        >
          {results}
        </Panel>
      </div>
    </section>
  )
}
