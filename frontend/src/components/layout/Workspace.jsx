import { useState } from 'react'
import { ChartPie, UsersRound } from 'lucide-react'
import { Panel } from '../ui/Panel.jsx'
import { SectionHeading } from '../sections/SectionHeading.jsx'
import styles from './Workspace.module.css'

/**
 * The calculator band: inputs on the left, the results instrument on the right.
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
      <div className={styles.inner}>
        <div className={styles.intro} data-print="hide">
          <SectionHeading
            eyebrow="The calculator"
            title={<>Describe the family. <em>Watch the estate divide.</em></>}
            lead="Every change goes to the engine and the distribution redraws as you type. Nothing is stored or sent anywhere else."
          />
        </div>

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

        <div id="calculator-panels" className={styles.grid} data-pane={pane} data-print="stack">
          <Panel
            className={styles.inputs}
            data-print="hide"
            icon={UsersRound}
            eyebrow="Step 1 · Inputs"
            title="Estate and family"
            description="Who survived the deceased, and what they left."
          >
            {inputs}
          </Panel>

          <Panel
            className={styles.results}
            data-print="full"
            tone="ink"
            icon={ChartPie}
            eyebrow="Step 2 · Result"
            title="Distribution"
            description="Each heir's share, amount and the rule behind it."
          >
            {results}
          </Panel>
        </div>
      </div>
    </section>
  )
}
