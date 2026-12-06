/**
 * Runs every end-to-end suite in turn and prints a summary.
 * Usage (API and dev server running): node e2e/run-all.cjs
 */
const { spawnSync } = require('child_process')
const path = require('path')

const SUITES = ['calculator.cjs', 'results.cjs', 'compare-report-print.cjs', 'redesign.cjs']
let failed = 0

for (const suite of SUITES) {
  console.log(`\n=== ${suite}`)
  const run = spawnSync(process.execPath, [path.join(__dirname, suite)], { stdio: 'inherit' })
  if (run.status !== 0) failed += 1
}

console.log(failed ? `\n${failed} suite(s) failed.` : '\nAll suites passed.')
process.exitCode = failed ? 1 : 0
