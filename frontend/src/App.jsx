import { useState } from 'react'
import { ChartPie, RotateCw, ServerOff, Users } from 'lucide-react'
import { useBackend } from './hooks/useBackend.js'
import { AppHeader } from './components/layout/AppHeader.jsx'
import { Intro } from './components/layout/Intro.jsx'
import { AppFooter } from './components/layout/AppFooter.jsx'
import { Panel } from './components/ui/Panel.jsx'
import { Button } from './components/ui/Button.jsx'
import { StateMessage } from './components/ui/StateMessage.jsx'
import { FamilyOverview, FamilyOverviewSkeleton } from './components/inputs/FamilyOverview.jsx'
import { ResultsEmpty } from './components/results/ResultsEmpty.jsx'
import styles from './App.module.css'

export default function App() {
  const backend = useBackend()
  // On small screens only one pane is visible at a time; on wide screens both are.
  const [mobilePane, setMobilePane] = useState('inputs')

  let inputs
  if (backend.status === 'loading') {
    inputs = <FamilyOverviewSkeleton />
  } else if (backend.status === 'error') {
    inputs = (
      <StateMessage
        icon={ServerOff}
        tone="danger"
        title="Can't reach the calculation engine"
        action={<Button variant="secondary" icon={RotateCw} onClick={backend.retry}>Try again</Button>}
      >
        <p>{backend.error.message}</p>
        <code>uvicorn api.main:app --reload</code>
      </StateMessage>
    )
  } else {
    inputs = <FamilyOverview meta={backend.meta} />
  }

  return (
    <>
      <a href="#workspace" className={styles.skipLink}>Skip to calculator</a>
      <AppHeader status={backend.status} version={backend.version} />

      <main className={styles.main}>
        <Intro />

        <section id="workspace" className={styles.workspace} aria-label="Calculator" tabIndex={-1}>
          <div className={styles.paneSwitch} role="group" aria-label="Show">
            {[['inputs', 'Estate and family'], ['results', 'Distribution']].map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={mobilePane === key}
                className={styles.paneButton}
                onClick={() => setMobilePane(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className={styles.grid} data-pane={mobilePane}>
            <Panel
              className={styles.inputs}
              icon={Users}
              eyebrow="Step 1"
              title="Estate and family"
              description="Who survived the deceased, and what they left behind."
            >
              {inputs}
            </Panel>

            <Panel
              className={styles.results}
              icon={ChartPie}
              eyebrow="Step 2"
              title="Distribution"
              description="Each heir's share, amount and the rule behind it."
            >
              <ResultsEmpty />
            </Panel>
          </div>
        </section>
      </main>

      <AppFooter disclaimer={backend.meta?.disclaimer} version={backend.version} />
    </>
  )
}