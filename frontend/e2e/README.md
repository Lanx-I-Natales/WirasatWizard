# End-to-end checks

Browser tests that drive the real app against the real API. They check that what the
screen shows matches what the API returned, and that the interface behaves as designed.

| Suite | What it covers |
|---|---|
| `calculator.cjs` | Inputs, debounced live calculation, validation, both rule sets, MFLO rows, spouse remainder, API errors, retry, mobile |
| `results.cjs` | Every fraction and amount equals the API, bar tooltips (mouse and keyboard), timeline, blocked heirs, capped will, Awl, unallocated |
| `compare-report-print.cjs` | Save and compare, compare with the other rules, report download, print layout |
| `redesign.cjs` | Live hero data, navigation, family map, accordions, reduced motion, API offline, mobile menu |

## Run

Playwright is not a project dependency, so install it without saving it:

    npm install --no-save playwright
    npx playwright install chromium

Start the API (repository root, virtual environment active) and the dev server:

    uvicorn api.main:app --port 8000
    npm run dev

Then, from `frontend/`:

    node e2e/run-all.cjs

Each suite prints one `PASS` or `FAIL` line per check and exits with code 1 if any check
fails. Screenshots, the sample report and a print PDF go to `e2e/screenshots/` (ignored by git).

Other addresses: set `E2E_APP_URL` (default `http://localhost:5173`) and `E2E_API_URL`
(default `http://localhost:8000`).
