import { RotateCw, ServerOff } from 'lucide-react'
import { useBackend } from './hooks/useBackend.js'
import { AppHeader } from './components/layout/AppHeader.jsx'
import { Hero } from './components/layout/Hero.jsx'
import { AppFooter } from './components/layout/AppFooter.jsx'
import { Workspace } from './components/layout/Workspace.jsx'
import { HowItWorks } from './components/sections/HowItWorks.jsx'
import { EngineSection } from './components/sections/EngineSection.jsx'
import { Glossary } from './components/sections/Glossary.jsx'
import { Button } from './components/ui/Button.jsx'
import { StateMessage } from './components/ui/StateMessage.jsx'
import { CaseFormSkeleton } from './components/inputs/CaseForm.jsx'
import { ResultsEmpty } from './components/results/ResultsEmpty.jsx'
import { Calculator } from './components/Calculator.jsx'
import styles from './App.module.css'

/**
 * One page, in bands that alternate ink and paper:
 * hero (ink) → how it works → calculator → the engine (ink) → glossary → footer (ink).
 */
export default function App() {
  const backend = useBackend()

  let workspace
  if (backend.status === 'ready') {
    workspace = <Calculator meta={backend.meta} version={backend.version} />
  } else {
    const inputs =
      backend.status === 'loading' ? (
        <CaseFormSkeleton />
      ) : (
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
    workspace = <Workspace inputs={inputs} results={<ResultsEmpty />} />
  }

  return (
    <>
      <a href="#workspace" className={styles.skipLink} data-print="hide">Skip to calculator</a>
      <AppHeader status={backend.status} version={backend.version} />
      <main className={styles.main}>
        <Hero backend={backend} />
        <HowItWorks />
        {workspace}
        <EngineSection meta={backend.meta} />
        <Glossary />
      </main>
      <AppFooter disclaimer={backend.meta?.disclaimer} version={backend.version} ready={backend.status === 'ready'} />
    </>
  )
}
