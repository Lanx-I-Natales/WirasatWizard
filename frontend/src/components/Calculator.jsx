import { useEffect } from 'react'
import { RotateCcw, Sparkles, TriangleAlert } from 'lucide-react'
import { LOAD_EXAMPLE_EVENT, useCaseState } from '../hooks/useCaseState.js'
import { useDistribution } from '../hooks/useDistribution.js'
import { useComparison } from '../hooks/useComparison.js'
import { buildReportText, downloadText } from '../utils/report.js'
import { Workspace } from './layout/Workspace.jsx'
import { Button } from './ui/Button.jsx'
import { CaseForm } from './inputs/CaseForm.jsx'
import { ResultsView } from './results/ResultsView.jsx'
import { ResultsActions } from './results/ResultsActions.jsx'
import { Comparison } from './results/Comparison.jsx'
import { CaseSummary } from './results/CaseSummary.jsx'
import styles from './Calculator.module.css'

/** Connects the form to the engine: every valid change is recalculated by the API. */
export function Calculator({ meta, version }) {
  const [state, dispatch, view] = useCaseState(meta)
  const result = useDistribution(view.request)
  const comparison = useComparison()

  // "Try the example" buttons elsewhere on the page load the sample family here.
  useEffect(() => {
    const load = () => dispatch({ type: 'example' })
    window.addEventListener(LOAD_EXAMPLE_EVENT, load)
    return () => window.removeEventListener(LOAD_EXAMPLE_EVENT, load)
  }, [dispatch])

  const data = result.data
  const inheritingCount = data ? data.heirs.filter((h) => h.share.numerator > 0).length : null
  // Actions only apply to a result that matches the current inputs.
  const current = result.status === 'success' && data && view.request
  const otherMode = meta.modes.find((m) => m.key !== state.mode)

  const download = () => {
    const text = buildReportText({ request: view.request, data, meta, version })
    downloadText(`wirasatwizard-report-${new Date().toISOString().slice(0, 10)}.txt`, text)
  }

  return (
    <Workspace
      inputs={
        <>
          <div className={styles.toolbar} data-print="hide">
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
          meta={meta}
          hasEstate={view.hasEstate}
          hasInputErrors={view.hasHeirs && Object.keys(view.errors).length > 0}
          printSummary={view.request && <CaseSummary request={view.request} meta={meta} />}
          actions={
            <>
              <ResultsActions
                otherMode={otherMode}
                busy={!current || comparison.loading}
                comparing={Boolean(comparison.baseline)}
                onSave={() => comparison.save(view.request, data)}
                onCompareMode={() => comparison.compareMode(view.request, otherMode.key, otherMode.label)}
                onDownload={download}
                onPrint={() => window.print()}
              />
              {comparison.error && (
                <p className={styles.compareError} role="alert" data-print="hide">
                  <TriangleAlert aria-hidden="true" size={16} />
                  <span>{comparison.error}</span>
                </p>
              )}
            </>
          }
          comparison={
            comparison.baseline &&
            data && (
              <Comparison
                baseline={comparison.baseline}
                current={data}
                currentRequest={view.request}
                showAmounts={view.hasEstate}
                onClear={comparison.clear}
              />
            )
          }
        />
      }
      resultsCount={inheritingCount}
    />
  )
}
