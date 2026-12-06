import { Bookmark, Download, GitCompareArrows, Printer } from 'lucide-react'
import { Button } from '../ui/Button.jsx'
import styles from './ResultsActions.module.css'

/** What a user can do with a finished result. Hidden when printing. */
export function ResultsActions({ otherMode, onSave, onCompareMode, onDownload, onPrint, busy, comparing }) {
  return (
    <div className={styles.actions} data-print="hide">
      <div className={styles.group} role="group" aria-label="Compare">
        <Button variant="secondary" size="sm" icon={Bookmark} onClick={onSave} disabled={busy}>
          {comparing ? 'Save as new baseline' : 'Save to compare'}
        </Button>
        {otherMode && (
          <Button variant="secondary" size="sm" icon={GitCompareArrows} onClick={onCompareMode} disabled={busy}>
            Compare with {otherMode.label}
          </Button>
        )}
      </div>
      <div className={styles.group} role="group" aria-label="Export">
        <Button variant="ghost" size="sm" icon={Download} onClick={onDownload} disabled={busy}>
          Download report
        </Button>
        <Button variant="ghost" size="sm" icon={Printer} onClick={onPrint} disabled={busy}>
          Print
        </Button>
      </div>
    </div>
  )
}
