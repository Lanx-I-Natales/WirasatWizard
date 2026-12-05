import { RotateCcw, Sparkles } from 'lucide-react'
import { useCaseState } from '../hooks/useCaseState.js'
import { useDistribution } from '../hooks/useDistribution.js'
import { Workspace } from './layout/Workspace.jsx'
import { Button } from './ui/Button.jsx'
import { CaseForm } from './inputs/CaseForm.jsx'
import { ResultsView } from './results/ResultsView.jsx'
import styles from './Calculator.module.css'

/** Connects the form to the engine: every valid change is recalculated by the API. */
export function Calculator({ meta }) {
  const [state, dispatch, view] = useCaseState(meta)
  const result = useDistribution(view.request)
  const inheritingCount = result.data ? result.data.heirs.filter((h) => h.share.numerator > 0).length : null

  return (
    <Workspace
      inputs={
        <>
          <div className={styles.toolbar}>
            <span>New here? Load a sample family to see how it works.</span>
            <div className={styles.toolbarActions}>
              <Button variant="secondary" size="sm" icon={Sparkles} onClick={() => dispatch({ type: 'example' })}>
                Example
              </Button>
              <Button variant="ghost" size="sm" icon={RotateCcw} onClick={() => dispatch({ type: 'clear' })}>
                Clear
              </Button>
            </div>
          </div>
          <CaseForm meta={meta} state={state} dispatch={dispatch} view={view} />
        </>
      }
      results={
        <ResultsView
          result={result}
          hasEstate={view.hasEstate}
          hasInputErrors={view.hasHeirs && Object.keys(view.errors).length > 0}
        />
      }
      resultsCount={inheritingCount}
    />
  )
}
